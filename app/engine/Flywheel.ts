'use strict'
/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file This models the flywheel with all of its attributes, which we can also test for being powered
 *
 * All times and distances are defined as being before the beginning of the flank, as RowingEngine's metrics
 * solely depend on times and angular positions before the flank (as they are to be certain to belong to a specific
 * drive or recovery phase).
 *
 * The calculation of angular velocity and acceleration is based on regression analysis, as the second derivative tends to be
 * quite fragile when small errors are thrown in the mix. The physics behind this approach can be found in https://physics.info/motion-equations/
 * which is intended for simple linear motion, but the formula are identical when applied to angular distances, velocities and
 * accelerations.
 * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/blob/main/docs/physics_openrowingmonitor.md#determining-the-angular-velocity-and-angular-acceleration-of-the-flywheel|this approach}
 *
 * Please note: The array contains a buffer of flankLenght measured currentDt's, BEFORE they are actually processed
 *
 * Please note2: This implements Linear regression to obtain the drag factor. We deliberatly DO NOT include the flank data
 * as we don't know wether they will belong to a Drive or Recovery phase. So we include things which we know for certain that
 * are part of a specific phase, i.e. dirtyDataPoints[flankLength], which will be eliminated from the flank
 * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/blob/main/docs/physics_openrowingmonitor.md#determining-the-drag-factor-of-the-flywheel|the drag calculation}
 */
import loglevel from 'loglevel'
import { createCyclicErrorFilter } from './utils/CyclicErrorFilter.ts'
import { createTSLinearSeries } from './utils/TSLinearSeries.ts'
import { createWeighedSeries } from './utils/WeighedSeries.ts'
import { createMovingRegressor } from './utils/MovingWindowRegressor.ts'

const log = loglevel.getLogger('RowingEngine')

// ---------------------------------------------------------------------------
// Public interfaces
// ---------------------------------------------------------------------------
export interface Flywheel {
  pushValue(dataPoint: Readonly<number>): void
  maintainStateOnly(): void
  maintainStateAndMetrics(): void
  softReset(): void
  markRecoveryPhaseStart(): void
  markRecoveryPhaseCompleted(): void
  spinningTime(): number
  totalWork(): number
  deltaTime(): number
  angularPosition(): number
  angularVelocity(): number
  angularAcceleration(): number
  torque(): number
  dragFactor(): number
  dragFactorIsReliable(): boolean
  dragFactorGoodnessOfFit(): number | undefined
  isDwelling(): boolean
  isAboveMinimumSpeed(): boolean
  isUnpowered(): boolean
  isPowered(): boolean
  reset(): void
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

export function createFlywheel (rowerSettings: Readonly<RowerEngineSettings>): Flywheel {
  const angularDisplacementPerImpulse: number = (2.0 * Math.PI) / rowerSettings.numOfImpulsesPerRevolution
  const flankLength: number = rowerSettings.flankLength
  const minimumDragFactorSamples: number = Math.floor(rowerSettings.minimumRecoveryTime / rowerSettings.maximumTimeBetweenImpulses)
  const minimumAngularVelocity: number = angularDisplacementPerImpulse / rowerSettings.maximumTimeBetweenImpulses
  const minimumTorqueBeforeStroke: number = rowerSettings.minimumForceBeforeStroke * (rowerSettings.sprocketRadius / 100)
  const strokedetectionMinimalGoodnessOfFit: number = rowerSettings.minimumStrokeQuality
  const _angularDistance: MovingRegressor = createMovingRegressor(flankLength)
  const _deltaTime: TSLinearSeries = createTSLinearSeries(flankLength)
  // Both weighed series have a default value, so their weighedAverage() always returns a number
  const drag: WeighedSeries = createWeighedSeries(rowerSettings.dragFactorSmoothing, (rowerSettings.dragFactor / 1000000))
  const recoveryDeltaTime: TSLinearSeries = createTSLinearSeries()
  const cyclicErrorFilter: CyclicErrorFilter = createCyclicErrorFilter(rowerSettings, recoveryDeltaTime)
  const minimumRecoverySlope: WeighedSeries = createWeighedSeries(rowerSettings.dragFactorSmoothing, rowerSettings.minimumRecoverySlope)
  let rawTime: number = 0
  let rawNumberOfImpulses: number = 0
  let totalTimeSpinning: number = 0
  let totalNumberOfImpulses: number = 0
  let _totalWork: number = 0
  let _deltaTimeBeforeFlank: number = 0
  // The regressions have no estimate until their flank is complete
  let _angularVelocityAtBeginFlank: number | undefined = 0
  let _angularVelocityBeforeFlank: number | undefined = 0
  let _angularAccelerationAtBeginFlank: number | undefined = 0
  let _angularAccelerationBeforeFlank: number | undefined = 0
  let _torqueAtBeginFlank: number | undefined = 0
  let _torqueBeforeFlank: number | undefined = 0
  let inRecoveryPhase: boolean = false
  let maintainMetrics: boolean = false

  reset()

  /**
   * @param {float} dataPoint - The lenght of the impuls (currentDt) in seconds
   * @description This function is called from Rower.js each time the sensor detects an impulse. It transforms this (via the buffers) into a robust flywheel position, speed and acceleration.
   * It also calculates dragfactor and provides the indicators for stroke detection.
   */
  /* eslint-disable max-statements -- we need to maintain a lot of metrics in the main loop, nothing we can do about that */
  function pushValue (dataPoint: Readonly<number>): void {
    if (isNaN(dataPoint) || dataPoint <= 0) {
      log.debug(`*** WARNING: currentDt of ${dataPoint} sec isn't a positive number, value skipped`)
      return
    }

    if (dataPoint > rowerSettings.maximumStrokeTimeBeforePause) {
      // A currentDt this long spans a standstill, so it doesn't describe the flywheel's movement
      log.debug(`*** WARNING: currentDt of ${robustToFixed(dataPoint, 3)} sec exceeds maximumStrokeTimeBeforePause (${rowerSettings.maximumStrokeTimeBeforePause} sec), value skipped`)
      return
    }

    if (dataPoint > rowerSettings.maximumTimeBetweenImpulses && maintainMetrics) {
      // This shouldn't happen, but let's log it to clarify there is some issue going on here
      log.debug(`*** WARNING: currentDt of ${dataPoint} sec is above maximumTimeBetweenImpulses (${rowerSettings.maximumTimeBetweenImpulses} sec)`)
    }

    if (dataPoint < rowerSettings.minimumTimeBetweenImpulses) {
      if (_deltaTime.length() >= flankLength && maintainMetrics) {
        // We are in a normal operational mode, so this shouldn't happen, but let's log it to clarify there is some issue going on here, but accept the value as the TS estimator can handle it
        log.debug(`*** WARNING: currentDt of ${dataPoint} sec is below minimumTimeBetweenImpulses (${rowerSettings.minimumTimeBetweenImpulses} sec)`)
      } else {
        // This is probably due to the start-up noise of a slow but accelerating flywheel as the flink isn't filled or we aren't maintaining metrics
        log.debug(`*** WARNING: currentDt of ${dataPoint} sec is below minimumTimeBetweenImpulses (${rowerSettings.minimumTimeBetweenImpulses} sec) in a startup phase, value skipped, consider udjusting the gpio debounce filter`)
        return
      }
    }

    // The datapoint at 0 that softReset() adds marks the start of the movement and isn't an impulse. The flankLength-th push after the softReset()
    // hands it over, so only the pushes after it hand over impulses
    if (maintainMetrics && (rawNumberOfImpulses >= flankLength)) {
      // If we maintain metrics, update the angular position, spinning time of the flywheel and the associated metrics,
      // Also we nend feed the Drag calculation. We need to do this, BEFORE the array shifts, as the valueAtSeriesBeginvalue
      // value before the shift is certain to be part of a specific rowing phase (i.e. Drive or Recovery), once the buffer is filled completely
      totalNumberOfImpulses += 1

      // The filter holds the same datapoints as the flank, so it has a value at its begin
      const datapointBeforeFlank: CECFilteredValue = cyclicErrorFilter.atSeriesBegin()
      _deltaTimeBeforeFlank = datapointBeforeFlank.clean as number
      totalTimeSpinning += _deltaTimeBeforeFlank
      _angularVelocityBeforeFlank = _angularVelocityAtBeginFlank
      _angularAccelerationBeforeFlank = _angularAccelerationAtBeginFlank
      // As drag is recalculated at the begin of the drive, we need to recalculate the torque
      _torqueBeforeFlank = calculateTorque(_angularVelocityBeforeFlank, _angularAccelerationBeforeFlank)

      if (inRecoveryPhase) {
        // Feed the drag calculation, as we didn't reset the Semaphore in the previous cycle based on the current flank
        recoveryDeltaTime.push(totalTimeSpinning, _deltaTimeBeforeFlank, datapointBeforeFlank.goodnessOfFit)
        // Feed the systematic error filter buffer
        cyclicErrorFilter.recordRawDatapoint(totalNumberOfImpulses, totalTimeSpinning, datapointBeforeFlank.raw as number)
      } else {
        // Accumulate the energy total as we are in the drive phase. A torque without a valid estimate would make the total NaN for the
        // rest of the session, so that impulse's work is skipped instead
        if (_torqueBeforeFlank !== undefined && Number.isFinite(_torqueBeforeFlank)) { _totalWork += Math.max(_torqueBeforeFlank * angularDisplacementPerImpulse, 0) }
        // Process a value in the systematic error filter buffer. We need to do this slowly to prevent radical changes which might disturbe the force curve etc.
        cyclicErrorFilter.processNextRawDatapoint()
      }
    } else {
      _deltaTimeBeforeFlank = 0
      _angularVelocityBeforeFlank = 0
      _angularAccelerationBeforeFlank = 0
      _torqueBeforeFlank = 0
    }

    // The datapoint is valid and the position a whole number, so the filter returns a value
    const cleanCurrentDt: CECFilteredValue = cyclicErrorFilter.applyFilter(dataPoint, totalNumberOfImpulses + flankLength)
    const cleanDeltaTime: number = cleanCurrentDt.clean as number
    rawTime += cleanDeltaTime
    rawNumberOfImpulses++
    const currentAngularDistance: number = rawNumberOfImpulses * angularDisplacementPerImpulse

    // Let's feed the stroke detection algorithm
    _deltaTime.push(rawTime, cleanDeltaTime, cleanCurrentDt.goodnessOfFit)

    // Calculate the metrics that are needed for more advanced metrics, like the foce curve
    _angularDistance.push(rawTime, currentAngularDistance, cleanCurrentDt.goodnessOfFit)
    _angularVelocityAtBeginFlank = _angularDistance.firstDerivative(0)
    _angularAccelerationAtBeginFlank = _angularDistance.secondDerivative(0)
    _torqueAtBeginFlank = calculateTorque(_angularVelocityAtBeginFlank, _angularAccelerationAtBeginFlank)
  }
  /* eslint-enable max-statements */

  /**
   * @description Function to handle the start of a pause/stop based on a trigger from Rower.js
   * As we are in a (forced) spindown, the drag calculation can't be trusted here as it might develop a long tail where mechanical friction dominates
   */
  function maintainStateOnly (): void {
    maintainMetrics = false
    recoveryDeltaTime.reset()
    cyclicErrorFilter.clearDatapointBuffer()
  }

  /**
   * @description Function to handle the end of a pause/stop based on a trigger from Rower.js
   * The cyclic error filter needs no reset here: the soft reset at the start of the pause already did that, and it isn't trained during a pause
   */
  function maintainStateAndMetrics (): void {
    maintainMetrics = true
  }

  /**
   * @description Function to handle the start of the recovery phase based on a trigger from Rower.js
   */
  function markRecoveryPhaseStart (): void {
    inRecoveryPhase = true
    recoveryDeltaTime.reset()
    cyclicErrorFilter.clearDatapointBuffer()
  }

  /**
   * @description Function to handle the completion of the recovery phase based on a trigger from Rower.js
   * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/blob/main/docs/physics_openrowingmonitor.md#determining-the-drag-factor-of-the-flywheel|the conditions for accepting a drag factor}
   */
  function markRecoveryPhaseCompleted (): void {
    inRecoveryPhase = false
    // Both are undefined for a recovery with less than two datapoints
    const recoverySlope: number | undefined = recoveryDeltaTime.slope()
    const recoveryGoodnessOfFit: number | undefined = recoveryDeltaTime.goodnessOfFit()

    // Calculation of the drag-factor. The slope must lie between 0 and 1: at or below 0 the flywheel isn't decelerating, and at or above 1
    // the logarithm in slopeToDrag isn't defined (a decelerating flywheel can't produce such a slope)
    if (rowerSettings.autoAdjustDragFactor && recoveryDeltaTime.reliable() && recoveryDeltaTime.length() > minimumDragFactorSamples && recoverySlope !== undefined && recoverySlope > 0 && recoverySlope < 1 && recoveryGoodnessOfFit !== undefined && (!drag.reliable() || recoveryGoodnessOfFit >= rowerSettings.minimumDragQuality)) {
      drag.push(slopeToDrag(recoverySlope), recoveryGoodnessOfFit)

      log.debug(`*** Calculated drag factor: ${robustToFixed(slopeToDrag(recoverySlope) * 1000000, 4)}, no. samples: ${recoveryDeltaTime.length()}, Goodness of Fit: ${robustToFixed(recoveryGoodnessOfFit, 4)}`)
      if (rowerSettings.autoAdjustRecoverySlope) {
        // We are allowed to autoadjust stroke detection slope as well, so let's do that
        minimumRecoverySlope.push((1 - rowerSettings.autoAdjustRecoverySlopeMargin) * recoverySlope, recoveryGoodnessOfFit)
        log.info(`*** Calculated recovery slope: ${robustToFixed(recoverySlope, 6)}, Goodness of Fit: ${robustToFixed(recoveryGoodnessOfFit, 4)}`)
      } else {
        // We aren't allowed to adjust the slope, let's report the slope to help help the user configure it
        log.info(`*** Calculated recovery slope: ${robustToFixed(recoverySlope, 6)}, Goodness of Fit: ${robustToFixed(recoveryGoodnessOfFit, 4)}, not used as autoAdjustRecoverySlope isn't set to true`)
      }
    } else {
      // As the drag calculation is considered unreliable, we must skip updating the systematic error filter that depends on it
      const rejectedDragFactor: number | undefined = (recoverySlope !== undefined ? slopeToDrag(recoverySlope) * 1000000 : undefined)
      if (!rowerSettings.autoAdjustDragFactor) {
        // autoAdjustDampingConstant = false, thus the update is skipped, but let's log the dragfactor anyway
        log.debug(`*** Calculated drag factor: ${robustToFixed(rejectedDragFactor, 4)}, slope: ${robustToFixed(recoverySlope, 8)}, not used because autoAdjustDragFactor is not true`)
      } else {
        log.debug(`*** Calculated drag factor: ${robustToFixed(rejectedDragFactor, 4)}, not used because reliability was too low. no. samples: ${recoveryDeltaTime.length()}, fit: ${robustToFixed(recoveryGoodnessOfFit, 4)}`)
        cyclicErrorFilter.forceFlushDatapointBuffer()
      }
    }
  }

  /**
   * @returns {float} the time the flywheel is spinning in seconds BEFORE the beginning of the flank
   */
  function spinningTime (): number {
    return totalTimeSpinning
  }

  /**
   * @returns {float} the total energy produced onto the flywheel in Joules BEFORE the beginning of the flank
   */
  function totalWork (): number {
    return Math.max(_totalWork, 0)
  }

  /**
   * @returns {float} the current DeltaTime BEFORE the flank
   */
  function deltaTime (): number {
    return _deltaTimeBeforeFlank
  }

  /**
   * @returns {float} the absolute angular position of the flywheel in Radians BEFORE the beginning of the flank
   * It counts from the start of the first datapoint, so the position belongs to the end of the time that spinningTime() counts
   */
  function angularPosition (): number {
    return (totalNumberOfImpulses * angularDisplacementPerImpulse)
  }

  /**
   * @returns {float} the angular velocity of the flywheel in Radians/sec BEFORE the flank, 0 without an estimate, like when the metrics aren't maintained
   */
  function angularVelocity (): number {
    if (maintainMetrics && (_deltaTime.length() >= flankLength) && _angularVelocityBeforeFlank !== undefined) {
      return Math.max(0, _angularVelocityBeforeFlank)
    } else {
      return 0
    }
  }

  /**
   * @returns {float} the angular acceleration of the flywheel in Radians/sec^2 BEFORE the flank, 0 without an estimate
   */
  function angularAcceleration (): number {
    if (maintainMetrics && (_deltaTime.length() >= flankLength) && _angularAccelerationBeforeFlank !== undefined) {
      return _angularAccelerationBeforeFlank
    } else {
      return 0
    }
  }

  /**
   * @returns {float} the torque on the flywheel in N/m BEFORE the flank, 0 without an estimate
   */
  function torque (): number {
    if (maintainMetrics && (_deltaTime.length() >= flankLength) && _torqueBeforeFlank !== undefined) {
      return _torqueBeforeFlank
    } else {
      return 0
    }
  }

  /**
   * @returns {float} the current dragfactor of the flywheel
   */
  function dragFactor (): number {
    return drag.weighedAverage() as number
  }

  /**
   * @returns {boolean} whether the dragfactor is considered reliable, based on measurements instead of a default value
   * We can't use reliable() as a filter on the dragFactor() function as Rower.js always needs some dragfactor for most calculations
   */
  function dragFactorIsReliable (): boolean {
    if (rowerSettings.autoAdjustDragFactor) {
      return drag.reliable()
    } else {
      return true
    }
  }

  /**
   * @returns {number} the goodnessOfFit of the calculation, undefined when the drag factor isn't calculated
   * FOR TESTING AND DIAGNOSTIC PURPOSSES ONLY!
   */
  function dragFactorGoodnessOfFit (): number | undefined {
    if (rowerSettings.autoAdjustDragFactor && drag.reliable()) {
      return drag.averageWeight()
    } else {
      return undefined
    }
  }

  /**
   * @returns {boolean} indicator of the flywheel is spinning down beyond a recovery phase indicating that the rower has stopped rowing
   * We conclude this based on
   * - The angular velocity at the begin of the flank is above the minimum angular velocity (dependent on maximumTimeBetweenImpulses)
   * - The entire flank has a positive trend, i.e. the flywheel is decelerating consistent with the dragforce being present
   */
  function isDwelling (): boolean {
    if (_angularVelocityAtBeginFlank !== undefined && _angularVelocityAtBeginFlank < minimumAngularVelocity && deltaTimeSlopeAbove(minimumRecoverySlope.weighedAverage() as number)) {
      return true
    } else {
      return false
    }
  }

  /**
   * @returns {boolean} indicator if the flywheel has reached its minimum speed, and that it isn't flywheel noise. We conclude this based on the first element in the flank
   * as this angular velocity is created by all curves that are in that flank and having an acceleration in the rest of the flank
   */
  function isAboveMinimumSpeed (): boolean {
    // The flank always holds at least the datapoint at 0
    const deltaTimeAtBeginFlank: number = _deltaTime.Y.atSeriesBegin() as number
    if (_angularVelocityAtBeginFlank !== undefined && (_angularVelocityAtBeginFlank >= minimumAngularVelocity) && (deltaTimeAtBeginFlank <= rowerSettings.maximumTimeBetweenImpulses) && (deltaTimeAtBeginFlank > rowerSettings.minimumTimeBetweenImpulses)) {
      return true
    } else {
      return false
    }
  }

  /**
   * @returns {boolean} indicator if the flywheel is unpowered
   * We consider the flywheel unpowered when there is an acceleration consistent with the drag being the only forces AND no torque being seen
   * As in the first stroke drag is unreliable for automatic drag updating machines, torque can't be used when drag indicates it is unreliable for these machines
   */
  function isUnpowered (): boolean {
    if (deltaTimeSlopeAbove(minimumRecoverySlope.weighedAverage() as number) && (torqueAbsent() || (rowerSettings.autoAdjustDragFactor && !drag.reliable()))) {
      return true
    } else {
      return false
    }
  }

  /**
   * @returns {boolean} indicator if the flywheel is powered
   */
  function isPowered (): boolean {
    if (deltaTimeSlopeBelow(minimumRecoverySlope.weighedAverage() as number) && torquePresent()) {
      return true
    } else {
      return false
    }
  }

  /**
   * @param {float} threshold - Maximum slope
   * @returns {boolean} indicator if the currentDt slope is below the specified slope
   * This is a typical indication that the flywheel is accelerating. We use the slope of successive currentDt's
   * A (more) negative slope indicates a powered flywheel. When set to 0, it determines whether the DeltaT's are decreasing
   * When set to a value below 0, it will become more stringent. In automatic, a percentage of the current slope (i.e. dragfactor) is used
   * Please note, as this acceleration isn't linear, _deltaTime.goodnessOfFit() will not be good by definition, so we need omit it
   */
  function deltaTimeSlopeBelow (threshold: Readonly<number>): boolean {
    const slope: number | undefined = _deltaTime.slope()
    if (slope !== undefined && slope < threshold && _deltaTime.length() >= flankLength) {
      return true
    } else {
      return false
    }
  }

  /**
   * @param {float} threshold - Maximum slope
   * @returns {boolean} indicator if the currentDt slope is above the specified slope
   * This is a typical indication that the flywheel is deccelerating. We use the slope of successive currentDt's
   * A (more) positive slope indicates a unpowered flywheel. When set to 0,  it determines whether the DeltaT's are increasing
   * When set to a value below 0, it will become more stringent as it will detect a power inconsistent with the drag
   * Typically, a percentage of the current slope (i.e. dragfactor) is use
   */
  function deltaTimeSlopeAbove (threshold: Readonly<number>): boolean {
    const slope: number | undefined = _deltaTime.slope()
    const goodnessOfFit: number | undefined = _deltaTime.goodnessOfFit()
    if (slope !== undefined && slope >= threshold && goodnessOfFit !== undefined && goodnessOfFit >= strokedetectionMinimalGoodnessOfFit && _deltaTime.length() >= flankLength) {
      return true
    } else {
      return false
    }
  }

  /**
   * @returns {boolean} indicator if there is a torque present at the beginning of the flank above the minimum torque
   * This is a typical indication that the flywheel is accelerating: the torque is above a certain threshold (so a force is present on the handle)
   */
  function torquePresent (): boolean {
    if (_torqueAtBeginFlank !== undefined && _torqueAtBeginFlank >= minimumTorqueBeforeStroke) {
      return true
    } else {
      return false
    }
  }

  /**
   * @returns {boolean} indicator if there is a torque present at the beginning of the flank below the minimum torque
   * This is a typical indication that the flywheel is decelerating: the torque is below a certain threshold (so a force is absent on the handle)
   * We need to consider the situation rowerSettings.autoAdjustDragFactor && !drag.reliable() as a high default dragfactor (as set via config) blocks the
   * detection of the first recovery based on Torque, and thus the calculation of the true dragfactor in that setting.
   * This let the recovery detection fall back onto slope-based stroke detection only for the first stroke (until drag is calculated reliably)
   */
  function torqueAbsent (): boolean {
    if (_torqueAtBeginFlank !== undefined && _torqueAtBeginFlank < minimumTorqueBeforeStroke) {
      return true
    } else {
      return false
    }
  }

  /**
   * @returns the torque that the angular velocity and acceleration give with the current drag factor, undefined without an estimate of either
   */
  function calculateTorque (velocity: Readonly<number | undefined>, acceleration: Readonly<number | undefined>): number | undefined {
    if (velocity === undefined || acceleration === undefined) { return undefined }
    return (rowerSettings.flywheelInertia * acceleration + dragFactor() * Math.pow(velocity, 2))
  }

  /**
   * @param {float} slope - Recovery slope to be converted
   * @returns {float} Dragfactor to be used in all calculations
   * @description Helper function to convert a recovery slope into a dragfactor. With drag as the only torque, I * d(omega)/dt = -k * omega^2, each
   * currentDt, recorded at the time since start at the end of its interval, lies on a straight line with slope 1 - e^(-k * dTheta / I), where dTheta
   * is the angular displacement per impulse. Solving this for k gives k = -(I / dTheta) * ln(1 - slope). The linear relation k = slope * I / dTheta is
   * only the first term of this logarithm's series expansion, as it treats the average angular velocity across an interval as the angular velocity
   * at its end, and underestimates k by about k * dTheta / (2 * I). As that error depends on the damper setting, a calibration can't compensate for it
   * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/blob/main/docs/physics_openrowingmonitor.md#determining-the-drag-factor-of-the-flywheel|the derivation}
   * @see {@link http://eodg.atm.ox.ac.uk/user/dudhia/rowing/physics/ergometer.html|Anu Dudhia, "The Physics of ErgoMeters", formulas 3.4 and 7.1 for the drag and the equation of motion}
   * @see {@link https://people.goshen.edu/~paulmr/physix/302/gco/2.4.php|Goshen College, "Quadratic resistance", for its solution}
   * @see {@link https://doi.org/10.4271/970408|Petrushov (1997), "Coast Down Method in Time-Distance Variables", for determining a resistance from the times at fixed positions}
   * @see {@link https://doi.org/10.1109/41.121906|Brown, Schneider and Mulligan (1992), "Analysis of algorithms for velocity estimation from discrete position versus time data", for the delay of the linear relation}
   */
  function slopeToDrag (slope: Readonly<number>): number {
    // log1p keeps the full precision of ln(1 - slope) for the small slopes of a recovery, which computing 1 - slope first would partly lose
    return (-1 * (rowerSettings.flywheelInertia / angularDisplacementPerImpulse) * Math.log1p(-slope))
  }

  /**
   * @param value - the value to be formatted, may be undefined, null, NaN or Infinity
   * @param trim - the number of decimals
   * @returns the formatted value, or the value as text when it isn't a finite number (e.g. 'undefined', 'null', 'NaN')
   */
  function robustToFixed (value: number | null | undefined, trim: Readonly<number>): string {
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value.toFixed(trim)
    } else {
      return String(value)
    }
  }

  /**
   * @description This function is used for clearing all data, returning the flywheel.js to its initial state
   */
  function reset (): void {
    maintainMetrics = false
    inRecoveryPhase = false
    totalTimeSpinning = 0
    totalNumberOfImpulses = 0
    _totalWork = 0
    drag.reset()
    softReset()
  }

  /**
   * @description Called by Rower.js when rowing is paused or stopped. From then on, the flywheel can come to a standstill at any moment, and its
   * state no longer describes the flywheel. The flank would still hold the impulses from before the standstill, and as the currentDt that ends
   * the standstill is skipped, the restart would be regressed together with them across a standstill that is missing from the time axis.
   * The damper setting may also be changed during the pause. The session's dragfactor remains a better estimate than the profile's, so it is kept
   * and the next recoveries adjust it. The recovery slope derived from it returns to the profile's value, as a slope above that of the changed
   * damper setting would block the detection of the restart. So everything except the session's totals and the dragfactor is returned to its
   * session start state.
   */
  function softReset (): void {
    rawTime = 0
    rawNumberOfImpulses = 0
    minimumRecoverySlope.reset()
    recoveryDeltaTime.reset()
    cyclicErrorFilter.reset()
    cyclicErrorFilter.applyFilter(0, totalNumberOfImpulses + flankLength)
    _deltaTime.reset()
    _angularDistance.reset()
    _deltaTime.push(0, 0, 0)
    _angularDistance.push(0, 0, 0)
    _deltaTimeBeforeFlank = 0
    _angularVelocityAtBeginFlank = 0
    _angularVelocityBeforeFlank = 0
    _angularAccelerationAtBeginFlank = 0
    _angularAccelerationBeforeFlank = 0
    _torqueAtBeginFlank = 0
    _torqueBeforeFlank = 0
  }

  return {
    pushValue,
    maintainStateOnly,
    maintainStateAndMetrics,
    softReset,
    markRecoveryPhaseStart,
    markRecoveryPhaseCompleted,
    spinningTime,
    totalWork,
    deltaTime,
    angularPosition,
    angularVelocity,
    angularAcceleration,
    torque,
    dragFactor,
    dragFactorIsReliable,
    dragFactorGoodnessOfFit,
    isDwelling,
    isAboveMinimumSpeed,
    isUnpowered,
    isPowered,
    reset
  }
}
