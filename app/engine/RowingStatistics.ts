'use strict'
/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file  This Module creates a persistent, consistent and user presentable set of metrics.
 * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/blob/main/docs/Architecture.md#rowingstatisticsjs|the architecture description}
 */
import { createRower } from './Rower.ts'
import { createWLSLinearSeries } from './utils/WLSLinearSeries.ts'
import { createStreamFilter } from './utils/StreamFilter.ts'
import { createCurveMetrics } from './utils/CurveMetrics.ts'

import loglevel from 'loglevel'
const log = loglevel.getLogger('RowingEngine')

// ---------------------------------------------------------------------------
// Interfaces for imported utility modules (derived from usage)
// ---------------------------------------------------------------------------

export interface UserSettings {
  readonly sex: 'male' | 'female'
}

/**
 * @param {object} rowerSettings - The rower settings configuration object
 * @param {integer} rowerSettings.numOfImpulsesPerRevolution - Number of impulses per flywheel revolution
 * @param {integer} rowerSettings.flankLength - Length of the flank used
 * @param {float} rowerSettings.minimumRecoveryTime - Minimum time a recovery should last (seconds)
 * @param {float} rowerSettings.maximumStrokeTimeBeforePause - Minimum time that has to pass after the last drive for a pause to kick in (seconds)
 * @param {float} rowerSettings.flywheelInertia - Inertia of the flywheel
 * @param {float} rowerSettings.dragFactor - (initial) Dragfactor
 * @param {boolean} rowerSettings.autoAdjustDragFactor - Indicates if the Flywheel.js is allowed to automatically adjust dragfactor (false turns the filter off)
 * @param {float} rowerSettings.minimumDragQuality - Minimum Goodness Of Fit before the calculated dragfactor is accepted
 * @param {integer} rowerSettings.dragFactorSmoothing - Number of recoveries to be weighed in the current dragfactor
 * @param {boolean} rowerSettings.autoAdjustRecoverySlope - Allow OpenRowingMonitor to adjust the recoverySlope based on the previous recoveries (and thus dragfactor)
 * @param {float} rowerSettings.minimumRecoverySlope - (initial) recovery slope
 * @param {float} rowerSettings.autoAdjustRecoverySlopeMargin - Margin to be maintained for the automatically adjusted recovery slope
 * @param {float} rowerSettings.minimumStrokeQuality - Minimum Goodness Of Fit for a slope to be considered reliable for stroke detection
 * @param {float} rowerSettings.sprocketRadius - Radius of the driving sprocket (centimeters)
 * @param {float} rowerSettings.minimumForceBeforeStroke - Minimum force for the flywheel to be considered powered (Newton)
 * @param {float} rowerSettings.systematicErrorAgressiveness - Agressiveness of the systematic error correction algorithm (0 turns the filter off)
 * @param {float} rowerSettings.systematicErrorNumberOfDatapoints - Number of datapoints for the systematic error correction algorithm to consider (typically two complete recov>
 * @param {float} rowerSettings.minimumTimeBetweenImpulses - minimum expected time between impulses (in seconds)
 * @param {float} rowerSettings.maximumTimeBetweenImpulses - maximum expected time between impulses (in seconds)
 */
export interface RowerEngineSettings {
  readonly numOfImpulsesPerRevolution: number
  readonly flankLength: number
  readonly sprocketRadius: number
  readonly maximumStrokeTimeBeforePause: number
  readonly flywheelInertia: number
  readonly dragFactor: number
  readonly autoAdjustDragFactor: boolean
  readonly minimumDragQuality: number
  readonly dragFactorSmoothing: number
  readonly autoAdjustRecoverySlope: boolean
  readonly minimumRecoverySlope: number
  readonly autoAdjustRecoverySlopeMargin: number
  readonly minimumStrokeQuality: number
  readonly sprocketRadius: number
  readonly minimumForceBeforeStroke: number
  readonly systematicErrorAgressiveness: number
  readonly systematicErrorNumberOfDatapoints: number
  readonly minimumDriveTime: number
  readonly minimumRecoveryTime: number
  readonly minimumTimeBetweenImpulses: number
  readonly maximumTimeBetweenImpulses: number
  readonly magicConstant: number
}

export interface Config {
  readonly numOfPhasesForAveragingScreenData: number
  readonly userSettings: UserSettings
  readonly rowerSettings: RowerEngineSettings
}

// ---------------------------------------------------------------------------
// Imported
// ---------------------------------------------------------------------------

export interface MetricsContext {
  readonly isMoving: boolean
  readonly isDriveStart: boolean
  readonly isRecoveryStart: boolean
  isSessionStart?: boolean
  isIntervalEnd?: boolean
  isSplitEnd?: boolean
  isPauseStart?: boolean
  isUnplannedPause?: boolean
  isPauseEnd?: boolean
  isSessionStop?: boolean
}

/**
 * In terms of variable naming:
 * - total-* named metrics are updated on each recieved datapoint
 * - cycle-* named metrics are updated twice per full stroke (once at the end of the drive, and once at the end of the recovery)
 * - drive-* named metrics are updated once per stroke, at the completion of the drive
 * - recovery-* named metrics are updated once per stroke, at the completion of the recovery
 */
export interface RowingMetrics {
  metricsContext: MetricsContext
  readonly strokeState: StrokeState
  readonly totalMovingTime: number
  readonly totalNumberOfStrokes: number
  readonly totalLinearDistance: number
  readonly totalWork: number
  readonly strokeCalories: number | undefined
  readonly strokeWork: number | undefined
  readonly totalCalories: number
  readonly totalCaloriesPerMinute: number
  readonly totalCaloriesPerHour: number
  readonly cycleDuration: number | undefined
  readonly cycleStrokeRate: number | undefined
  readonly cycleDistance: number | undefined
  readonly cycleLinearVelocity: number | undefined
  readonly cyclePace: number
  readonly cyclePower: number | undefined
  readonly driveLastStartTime: number
  readonly driveDuration: number | undefined
  readonly driveLength: number | undefined
  readonly driveDistance: number | undefined
  readonly driveAverageHandleForce: number | undefined
  readonly drivePeakHandleForce: number | undefined
  readonly drivePeakHandleForceNormalizedPosition: number | undefined
  readonly driveHandleForceCurve: number[]
  readonly driveHandleVelocityCurve: number[]
  readonly driveHandlePowerCurve: number[]
  readonly recoveryDuration: number | undefined
  readonly dragFactor: number | undefined
  modified?: boolean
}

export interface RowingStatistics {
  handleRotationImpulse(currentDt: Readonly<number>): RowingMetrics
  getMetrics(): RowingMetrics
  allowStartOrResumeTraining(): void
  stopTraining(): void
  pauseTraining(): void
  resetTraining(): void
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

/**
 * Generates a continuous stream of rowing metrics based onan individual currentDt input
 */
export function createRowingStatistics (config: Readonly<Config>): RowingStatistics {
  const numOfDataPointsForAveraging: number = config.numOfPhasesForAveragingScreenData
  const halfNumOfDataPointsForAveraging: number = Math.round(numOfDataPointsForAveraging / 2)
  const rower: Rower = createRower(config.rowerSettings)
  const minimumStrokeTime: number = config.rowerSettings.minimumRecoveryTime + config.rowerSettings.minimumDriveTime
  const maximumStrokeTime: number = config.rowerSettings.maximumStrokeTimeBeforePause
  const cycleDuration: StreamFilter = createStreamFilter(numOfDataPointsForAveraging, undefined)
  const cycleDistance: StreamFilter = createStreamFilter(numOfDataPointsForAveraging, undefined)
  const cyclePower: StreamFilter = createStreamFilter(numOfDataPointsForAveraging, undefined)
  const cycleLinearVelocity: StreamFilter = createStreamFilter(numOfDataPointsForAveraging, undefined)
  const driveDuration: StreamFilter = createStreamFilter(halfNumOfDataPointsForAveraging, undefined)
  const driveLength: StreamFilter = createStreamFilter(halfNumOfDataPointsForAveraging, undefined)
  const driveDistance: StreamFilter = createStreamFilter(halfNumOfDataPointsForAveraging, undefined)
  const recoveryDuration: StreamFilter = createStreamFilter(halfNumOfDataPointsForAveraging, undefined)
  const driveAverageHandleForce: StreamFilter = createStreamFilter(halfNumOfDataPointsForAveraging, undefined)
  const drivePeakHandleForce: StreamFilter = createStreamFilter(halfNumOfDataPointsForAveraging, undefined)
  const drivePeakHandleForceNormalizedPosition: StreamFilter = createStreamFilter(halfNumOfDataPointsForAveraging, undefined)
  const driveHandleForceCurve: CurveMetrics = createCurveMetrics(config.rowerSettings.minimumForceBeforeStroke)
  const driveHandleVelocityCurve: CurveMetrics = createCurveMetrics(0.1)
  const driveHandlePowerCurve: CurveMetrics = createCurveMetrics(1)
  const calories: WLSLinearSeries = createWLSLinearSeries()
  let metricsContext: MetricsContext
  let totalLinearDistance: number = 0.0
  let totalMovingTime: number = 0
  let totalNumberOfStrokes: number = -1
  let driveLastStartTime: number = 0
  let strokeCalories: number = 0
  let totalCalories: number = 0
  let strokeWork: number = 0
  let totalWork: number = 0
  let dragFactor: number | undefined = undefined
  let lastKnownHandleForceCurve = { curve: [], peak: 0, peakNormalizedPosition: 0, average: 0, length: 0 }
  let lastKnownHandleVelocityCurve = { curve: [], peak: 0, peakNormalizedPosition: 0, average: 0, length: 0 }
  let lastKnownHandlePowerCurve = { curve: [], peak: 0, peakNormalizedPosition: 0, average: 0, length: 0 }
  let lastStrokeState: StrokeState = 'WaitingForDrive'

  resetMetricsContext()

  // ---------------------------------------------------------------------------
  // Exposed API
  // ---------------------------------------------------------------------------

  /**
   * Calculates the linear metrics based on a currentDt.
   *
   * @param currentDt - time between two impulses in seconds
   *
   * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/blob/new-ble-api/docs/Architecture.md#rowingstatisticsjs|the architecture description}
   */
  function handleRotationImpulse (currentDt: Readonly<number>): RowingMetrics {
    rower.handleRotationImpulse(currentDt)

    resetMetricsContext()

    // Core finite state machine: defines all state transitions
    switch (true) {
      case (lastStrokeState === 'WaitingForDrive' && rower.strokeState() === 'Drive'):
        updateContinousMetrics()
        metricsContext.isMoving = true
        metricsContext.isDriveStart = true
        break
      case (lastStrokeState === 'WaitingForDrive' && rower.strokeState() === 'Recovery'):
        updateContinousMetrics()
        metricsContext.isMoving = true
        metricsContext.isRecoveryStart = true
        break
      case (lastStrokeState === 'WaitingForDrive'):
        // We can't change into the "Rowing" state since we are waiting for a drive phase that didn't come
        // Setting isMoving to false has the disired side-effect that the many of the reported instanous metrics are zero-ed
        metricsContext.isMoving = false
        break
      case (lastStrokeState !== 'Stopped' && rower.strokeState() === 'Stopped'):
        // Setting isMoving to false has the disired side-effect that the many of the reported instanous metrics are zero-ed
        // This is intended behaviour, as the rower/flywheel indicate the rower has stopped somehow. So zero-ing all metrics fits that state better then a last know good state
        metricsContext.isMoving = false
        break
      case (lastStrokeState === 'Stopped'):
        // We are in a stopped state (typically forced by the sessionManager) , so we won't update any metrics
        // This is a permanent state, regardless of current action of the flywheel
        metricsContext.isMoving = false
        break
      case (lastStrokeState !== 'WaitingForDrive' && rower.strokeState() === 'WaitingForDrive'):
        // The flywheel seems to have stopped moving somehow (an unplanned stop or pause)
        // Setting isMoving to false has the disired side-effect that the many of the reported instanous metrics are zero-ed
        // Please note, the sessionmanager will trigger a pause based on this condition, potentially changing the state here as well as a response
        metricsContext.isMoving = false
        break
      case (lastStrokeState === 'Recovery' && rower.strokeState() === 'Drive'):
        updateContinousMetrics()
        updateCycleMetrics()
        handleRecoveryEnd()
        metricsContext.isMoving = true
        metricsContext.isDriveStart = true
        break
      case (lastStrokeState === 'Recovery' && rower.strokeState() === 'Recovery'):
        updateContinousMetrics()
        metricsContext.isMoving = true
        break
      case (lastStrokeState === 'Drive' && rower.strokeState() === 'Recovery'):
        updateContinousMetrics()
        updateCycleMetrics()
        handleDriveEnd()
        metricsContext.isMoving = true
        metricsContext.isRecoveryStart = true
        break
      case (lastStrokeState === 'Drive' && rower.strokeState() === 'Drive'):
        updateContinousMetrics()
        metricsContext.isMoving = true
        break
      default:
        log.error(`Time: ${rower.totalMovingTimeSinceStart()}, combination of last stroke state ${lastStrokeState} and state ${rower.strokeState()} found in the Rowing Statistics, which is not captured by Finite State Machine`)
    }

    lastStrokeState = rower.strokeState()
    return allMetrics()
  }

  /* eslint-disable complexity -- Central metric delivery point: defensive coding requires many guard conditions */
  function allMetrics (): RowingMetrics {
    const cleanVelocity: number = cycleLinearVelocity.clean()
    const rawVelocity: number = cycleLinearVelocity.raw()
    const cyclePace: number = cleanVelocity !== 0 && rawVelocity > 0 && metricsContext.isMoving === true ? (500.0 / cleanVelocity) : Infinity
    const cycleValid: boolean = cycleDuration.reliable() && cycleDuration.clean() > minimumStrokeTime && cycleDuration.clean() < maximumStrokeTime && rawVelocity > 0 && totalNumberOfStrokes > 0 && metricsContext.isMoving === true

    return {
      // Each datapoint gets its own copy, as the SessionManager adds its flags to it and the internal context changes after a pause or stop
      metricsContext: { ...metricsContext },
      strokeState: rower.strokeState(),
      totalMovingTime: totalMovingTime > 0 ? totalMovingTime : 0,
      totalNumberOfStrokes: totalNumberOfStrokes > 0 ? totalNumberOfStrokes : 0,
      totalLinearDistance: totalLinearDistance > 0 ? totalLinearDistance : 0,
      totalWork: totalWork > 0 ? totalWork : 0,
      strokeCalories: strokeCalories > 0 && metricsContext.isMoving === true ? strokeCalories : undefined,
      strokeWork: strokeWork > 0 && metricsContext.isMoving === true ? strokeWork : undefined,
      totalCalories: totalCalories > 0 ? totalCalories : 0,
      totalCaloriesPerMinute: totalMovingTime > 60 ? caloriesPerPeriod(totalMovingTime - 60, totalMovingTime) : caloriesPerPeriod(0, 60),
      totalCaloriesPerHour: totalMovingTime > 3600 ? caloriesPerPeriod(totalMovingTime - 3600, totalMovingTime) : caloriesPerPeriod(0, 3600),
      cycleDuration: cycleValid ? cycleDuration.clean() : undefined,
      cycleStrokeRate: cycleValid ? (60.0 / cycleDuration.clean()) : undefined,
      cycleDistance: cycleDistance.reliable() && cycleDistance.raw() > 0 && rawVelocity > 0 && metricsContext.isMoving === true ? cycleDistance.clean() : undefined,
      cycleLinearVelocity: cycleLinearVelocity.reliable() && cleanVelocity > 0 && rawVelocity > 0 && metricsContext.isMoving === true ? cleanVelocity : undefined,
      cyclePace: cycleLinearVelocity.reliable() && cleanVelocity > 0 && metricsContext.isMoving === true ? cyclePace : Infinity,
      cyclePower: cyclePower.reliable() && cyclePower.clean() > 0 && rawVelocity > 0 && metricsContext.isMoving === true ? cyclePower.clean() : undefined,
      driveLastStartTime: driveLastStartTime > 0 ? driveLastStartTime : 0,
      driveDuration: driveDuration.reliable() && driveDuration.clean() >= config.rowerSettings.minimumDriveTime && totalNumberOfStrokes > 0 && metricsContext.isMoving === true ? driveDuration.clean() : undefined,
      driveLength: driveLength.reliable() && driveLength.clean() > 0 && metricsContext.isMoving === true ? driveLength.clean() : undefined,
      driveDistance: driveDistance.reliable() && driveDistance.clean() >= 0 && metricsContext.isMoving === true ? driveDistance.clean() : undefined,
      driveHandleForceCurve: lastKnownHandleForceCurve.peak > 0 && metricsContext.isMoving === true ? lastKnownHandleForceCurve.curve : [],
      driveAverageHandleForce: driveAverageHandleForce.clean() > 0 && metricsContext.isMoving === true ? driveAverageHandleForce.clean() : undefined,
      drivePeakHandleForce: drivePeakHandleForce.clean() > 0 && metricsContext.isMoving === true ? drivePeakHandleForce.clean() : undefined,
      drivePeakHandleForceNormalizedPosition: drivePeakHandleForceNormalizedPosition.clean() > 0 && metricsContext.isMoving === true ? drivePeakHandleForceNormalizedPosition.clean() : undefined,
      driveHandleVelocityCurve: drivePeakHandleForce.clean() > 0 && metricsContext.isMoving === true ? lastKnownHandleVelocityCurve.curve : [],
      driveHandlePowerCurve: drivePeakHandleForce.clean() > 0 && metricsContext.isMoving === true ? lastKnownHandlePowerCurve.curve : [],
      recoveryDuration: recoveryDuration.reliable() && recoveryDuration.clean() >= config.rowerSettings.minimumRecoveryTime && totalNumberOfStrokes > 0 && metricsContext.isMoving === true ? recoveryDuration.clean() : undefined,
      dragFactor: dragFactor !== undefined && dragFactor > 0 ? dragFactor : undefined
    }
  }
  /* eslint-enable complexity */

  function allowStartOrResumeTraining (): void {
    rower.allowMovement()
  }

  /**
   * @description Stops the training. The closing datapoint the SessionManager sends is built before this is called, so it keeps the
   * last stroke's metrics. All datapoints built after this have isMoving = false and no per-stroke metrics
   */
  function stopTraining (): void {
    rower.stopMoving()
    metricsContext.isMoving = false
    resetStrokeMetrics()
    lastStrokeState = 'Stopped'
  }

  /**
   * @description Pauses the training. All datapoints built after this have isMoving = false and no per-stroke metrics,
   * and the first strokes after the resume don't include strokes from before the pause
   */
  function pauseTraining (): void {
    rower.pauseMoving()
    metricsContext.isMoving = false
    resetStrokeMetrics()
    lastStrokeState = 'WaitingForDrive'
  }

  function resetTraining (): void {
    // stopTraining() also resets all per-stroke metrics
    stopTraining()
    rower.reset()
    calories.reset()
    rower.allowMovement()
    totalMovingTime = 0
    totalLinearDistance = 0.0
    totalNumberOfStrokes = -1
    driveLastStartTime = 0
    totalCalories = 0
    totalWork = 0
    dragFactor = undefined
    lastStrokeState = 'WaitingForDrive'
    resetMetricsContext()
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  /**
   * @description Resets all metrics that describe individual strokes, so a pause or stop isn't followed by strokes that are
   * (partially) based on strokes from before it. The totals and the dragfactor are kept.
   * Each object is replaced, not emptied, as datapoints that were already sent may still refer to the previous one
   */
  function resetStrokeMetrics (): void {
    cycleDuration.reset()
    cycleDistance.reset()
    cyclePower.reset()
    cycleLinearVelocity.reset()
    driveDuration.reset()
    driveLength.reset()
    driveDistance.reset()
    driveAverageHandleForce.reset()
    drivePeakHandleForce.reset()
    drivePeakHandleForceNormalizedPosition.reset()
    recoveryDuration.reset()
    driveHandleForceCurve.reset()
    driveHandleVelocityCurve.reset()
    driveHandlePowerCurve.reset()
    lastKnownHandleForceCurve = { curve: [], peak: 0, peakNormalizedPosition: 0, average: 0, length: 0 }
    lastKnownHandleVelocityCurve = { curve: [], peak: 0, peakNormalizedPosition: 0, average: 0, length: 0 }
    lastKnownHandlePowerCurve = { curve: [], peak: 0, peakNormalizedPosition: 0, average: 0, length: 0 }
    strokeCalories = 0
    strokeWork = 0
  }

  function resetMetricsContext (): void {
    metricsContext = {
      isMoving: false,
      isDriveStart: false,
      isRecoveryStart: false
    }
  }

  function updateContinousMetrics (): void {
    // A value that isn't a finite number would stick in these running maxima for the rest of the session, so it is ignored
    const rowerMovingTime: number = rower.totalMovingTimeSinceStart()
    const rowerLinearDistance: number = rower.totalLinearDistanceSinceStart()
    const rowerWork: number = rower.totalFlywheelWorkSinceStart()
    if (Number.isFinite(rowerMovingTime)) { totalMovingTime = Math.max(totalMovingTime, rowerMovingTime) }
    if (Number.isFinite(rowerLinearDistance)) { totalLinearDistance = Math.max(totalLinearDistance, rowerLinearDistance) }
    if (Number.isFinite(rowerWork)) { totalWork = Math.max(totalWork, rowerWork) }
    totalCalories = ((4 * totalWork) + (350 * totalMovingTime)) / 4200
    if (rower.strokeState() === 'Drive') {
      driveHandleForceCurve.push(rower.instantForceOnHandle())
      driveHandleVelocityCurve.push(rower.instantVelocityOfHandle())
      driveHandlePowerCurve.push(rower.instantHandlePower())
    }
  }

  function updateCycleMetrics (): void {
    const currentCycleDuration: number | undefined = rower.cycleDuration()
    if (currentCycleDuration !== undefined && currentCycleDuration < maximumStrokeTime && currentCycleDuration > minimumStrokeTime && totalNumberOfStrokes > 0) {
      cycleDuration.push(currentCycleDuration)
      cycleDistance.push(rower.cycleLinearDistance())
      cycleLinearVelocity.push(rower.cycleLinearVelocity())
      cyclePower.push(rower.cyclePower())
    } else {
      log.debug(`*** Stroke duration of ${currentCycleDuration} sec is considered unreliable, skipped update cycle statistics`)
    }
  }

  function handleDriveEnd (): void {
    if (rower.driveDuration() !== undefined) {
      driveDuration.push(rower.driveDuration() as number)
      driveLength.push(rower.driveLength())
      driveDistance.push(rower.driveLinearDistance())
      lastKnownHandleVelocityCurve = driveHandleVelocityCurve.completeCurveAndMetrics()
      lastKnownHandlePowerCurve = driveHandlePowerCurve.completeCurveAndMetrics()
      lastKnownHandleForceCurve = driveHandleForceCurve.completeCurveAndMetrics()
      driveAverageHandleForce.push(lastKnownHandleForceCurve.average)
      drivePeakHandleForce.push(lastKnownHandleForceCurve.peak)
      drivePeakHandleForceNormalizedPosition.push(lastKnownHandleForceCurve.peakNormalizedPosition)
      strokeWork = rower.driveFlywheelWork()
      // based on: http://eodg.atm.ox.ac.uk/user/dudhia/rowing/physics/ergometer.html#section11
      strokeCalories = ((4 * rower.driveFlywheelWork()) + (350 * cycleDuration.clean())) / 4200
      if (cyclePower.reliable() && cycleDuration.reliable()) {
        calories.push(totalMovingTime, totalCalories, 1)
      }
    }
    // Reset the drive metrics to prepare for the next drive
    driveHandleForceCurve.reset()
    driveHandleVelocityCurve.reset()
    driveHandlePowerCurve.reset()
  }

  function handleRecoveryEnd (): void {
    totalNumberOfStrokes = rower.totalNumberOfStrokes()
    driveLastStartTime = rower.driveLastStartTime()

    if (rower.recoveryDuration() !== undefined) {
      recoveryDuration.push(rower.recoveryDuration())
    }
    if (rower.recoveryDuration() !== undefined && rower.recoveryDragFactor() !== undefined) {
      dragFactor = rower.recoveryDragFactor()
    } else {
      dragFactor = undefined
    }

    if (cyclePower.reliable() && cycleDuration.reliable()) {
      calories.push(totalMovingTime, totalCalories, 1)
    }
  }

  function caloriesPerPeriod (periodBegin: number, periodEnd: number): number {
    const beginCalories: number = calories.projectX(periodBegin)
    const endCalories: number = calories.projectX(periodEnd)
    if (beginCalories !== undefined && endCalories !== undefined) {
      return endCalories - beginCalories
    } else {
      return undefined
    }
  }

  return {
    handleRotationImpulse,
    allowStartOrResumeTraining,
    stopTraining,
    pauseTraining,
    resetTraining,
    getMetrics: allMetrics
  }
}
