'use strict'
/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file The Rowing Engine models the physics of a real rowing boat. It takes impulses from the flywheel of a rowing machine
 * and calculates parameters such as work, stroke rates and linear movement.
 *
 * This implementation uses concepts that are described here:
 * - @see {@link https://github.com/JaapvanEkris/openrowingmonitor/blob/main/docs/physics_openrowingmonitor.md#relevant-linear-metrics|the description of our underlying physics model}
 * - @see {@link https://eodg.atm.ox.ac.uk/user/dudhia/rowing/physics/ergometer.html|Physics of Ergometers by Anu Dudhia}
 * - @see {@link https://dvernooy.github.io/projects/ergware|Dave Vernooy's good explanation of the physics involved}
 */
/* eslint-disable max-lines -- There is a lot of state machine dependent math going on here. Hard to keep short while maintaining readability */
import loglevel from 'loglevel'
import { createFlywheel } from './Flywheel.ts'

const log = loglevel.getLogger('RowingEngine')

// ---------------------------------------------------------------------------
// Domain types
// ---------------------------------------------------------------------------

export type StrokeState = 'WaitingForDrive' | 'Drive' | 'Recovery' | 'Stopped'

export type CurveData = number[]

// ---------------------------------------------------------------------------
// Not yet imported interfaces
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// Structural interfaces for injected dependencies
// ---------------------------------------------------------------------------

export interface CurveMetrics {
  reset(): void
  push(x: number, y: number): void
  average(): number | undefined
  peak(): number | undefined
  peakNormalizedPosition(): number | undefined
  curve(): CurveData
}

// ---------------------------------------------------------------------------
// Public interface of the rower
// ---------------------------------------------------------------------------

export interface Rower {
  handleRotationImpulse(currentDt: number): void
  allowMovement(): void
  pauseMoving(): void
  stopMoving(): void
  reset(): void
  strokeState(): StrokeState
  totalNumberOfStrokes(): number
  driveLastStartTime(): number
  totalMovingTimeSinceStart(): number
  totalLinearDistanceSinceStart(): number
  totalFlywheelWorkSinceStart(): number
  cycleDuration(): number | undefined
  cycleLinearDistance(): number | undefined
  cycleLinearVelocity(): number | undefined
  cyclePower(): number | undefined
  driveDuration(): number | undefined
  driveLinearDistance(): number | undefined
  driveLength(): number | undefined
  driveFlywheelWork(): number | undefined
  driveAverageHandleForce(): number | undefined
  drivePeakHandleForce(): number | undefined
  drivePeakHandleForceNormalizedPosition(): number | undefined
  driveHandleForceCurve(): CurveData | undefined
  driveHandleVelocityCurve(): CurveData | undefined
  driveHandlePowerCurve(): CurveData | undefined
  recoveryDuration(): number | undefined
  recoveryDragFactor(): number | undefined
  instantForceOnHandle(): number
  instantVelocityOfHandle(): number
  instantHandlePower(): number
}

// ---------------------------------------------------------------------------
// Implementatien
// ---------------------------------------------------------------------------

export function createRower (rowerSettings: Readonly<RowerEngineSettings>): Rower {
  const flywheel: Flywheel = createFlywheel(rowerSettings)
  const sprocketRadius: number = rowerSettings.sprocketRadius / 100
  const minimumCycleDuration: number = rowerSettings.minimumDriveTime + rowerSettings.minimumRecoveryTime
  let _strokeState: StrokeState = 'WaitingForDrive'
  let _totalNumberOfStrokes: number = -1.0
  let drivePhaseStartTime: number = 0.0
  let drivePhaseStartAngularPosition: number = 0.0
  let drivePhaseStartFlywheelWork: number = 0.0
  let drivePhaseAngularDisplacement: number = 0.0
  let recoveryPhaseStartTime: number = 0.0
  let recoveryPhaseStartAngularPosition: number = 0.0
  let recoveryPhaseAngularDisplacement: number = 0.0
  let _driveDuration: number = 0.0
  let _driveLinearDistance: number = 0.0
  let _driveFlywheelWork: number = 0.0
  let _driveLength: number = 0.0
  let _recoveryDuration: number = 0.0
  let _recoveryLinearDistance: number = 0.0
  let _cycleDuration: number | undefined
  let _cycleLinearVelocity: number | undefined
  let _cyclePower: number | undefined
  let totalLinearDistance: number = 0.0
  let preliminaryTotalLinearDistance: number = 0.0

  flywheel.maintainStateOnly()

  /**
   * The state machine deciding the stroke state and the appropriate metrics
   */
  function handleRotationImpulse (currentDt: number): void {
    flywheel.pushValue(currentDt)

    switch (true) {
      case (_strokeState === 'Stopped'):
        // We are in a stopped state, so don't do anything
        break
      case (_strokeState === 'WaitingForDrive' && flywheel.isAboveMinimumSpeed() && flywheel.isPowered()):
        // We are above the minimum speed, so we can leave the WaitingForDrive state
        // As we are not certain what caused the "WaitingForDrive", we explicitly start the flywheel maintaining metrics again
        flywheel.maintainStateAndMetrics()
        // We change into the "Drive" phase since were waiting for a drive phase, and we see a clear force exerted on the flywheel
        log.debug(`*** Rowing (re)started with a DRIVE phase at time: ${robustToFixed(flywheel.spinningTime(), 3)} sec`)
        _strokeState = 'Drive'
        startDrivePhase()
        break
      case (_strokeState === 'WaitingForDrive' && flywheel.isAboveMinimumSpeed() && flywheel.isUnpowered()):
        // We are above the minimum speed, so we can leave the WaitingForDrive state
        // As we are not certain what caused the "WaitingForDrive", we explicitly start the flywheel maintaining metrics again
        flywheel.maintainStateAndMetrics()
        // We change into the "Recovery" phase, as somehow there is a force exerted on the flywheel consistent with a dragforce
        // We need to update the _totalNumberOfStrokes manually as startDrivePhase() normally does this
        log.debug(`*** Rowing (re)started with a RECOVERY phase at time: ${robustToFixed(flywheel.spinningTime(), 3)} sec`)
        _totalNumberOfStrokes++
        _strokeState = 'Recovery'
        startRecoveryPhase()
        break
      case (_strokeState === 'WaitingForDrive'):
        // We can't change into the "Drive" phase since we are waiting for a drive phase, but there isn't a clear force exerted on the flywheel. So, there is nothing more to do
        break
      case (_strokeState === 'Drive' && ((flywheel.spinningTime() - drivePhaseStartTime) >= rowerSettings.minimumDriveTime || _totalNumberOfStrokes < 1) && flywheel.isUnpowered()):
        // We change into the "Recovery" phase since we have been long enough in the Drive phase, and we see a clear lack of power exerted on the flywheel
        // In the first stroke, we might not exceed the minimumdrivetime in the first stroke, so we shouldn't allow it to limit us.
        log.debug(`*** RECOVERY phase started at time: ${robustToFixed(flywheel.spinningTime(), 3)} sec`)
        _strokeState = 'Recovery'
        endDrivePhase()
        startRecoveryPhase()
        break
      case (_strokeState === 'Drive' && flywheel.isUnpowered()):
        // We seem to have lost power to the flywheel, but it is too early according to the settings. We stay in the Drive Phase
        log.debug(`Time: ${robustToFixed(flywheel.spinningTime(), 3)} sec: Delta Time trend is upwards, suggests no power, but waiting for drive phase length (${robustToFixed(flywheel.spinningTime() - drivePhaseStartTime, 3)} sec) to exceed minimumDriveTime (${rowerSettings.minimumDriveTime} sec)`)
        updateDrivePhase()
        break
      case (_strokeState === 'Drive'):
        // We stay in the "Drive" phase as the decceleration is lacking
        updateDrivePhase()
        break
      case (_strokeState === 'Recovery' && ((flywheel.spinningTime() - drivePhaseStartTime) >= rowerSettings.maximumStrokeTimeBeforePause) && flywheel.isDwelling()):
        // The Flywheel is spinning too slowly to create valid CurrentDt's and the last Drive started over maximumStrokeTime ago, we consider it a pause
        log.debug(`*** PAUSED rowing at time: ${robustToFixed(flywheel.spinningTime(), 3)} sec, rower hasn't moved in ${robustToFixed(flywheel.spinningTime() - drivePhaseStartTime, 3)} seconds and flywheel is dwelling`)
        flywheel.maintainStateOnly()
        _strokeState = 'WaitingForDrive'
        endRecoveryPhase()
        break
      case (_strokeState === 'Recovery' && ((flywheel.spinningTime() - recoveryPhaseStartTime) >= rowerSettings.minimumRecoveryTime) && flywheel.isPowered()):
        // We change into the "Drive" phase since we have been long enough in the Recovery phase, and we see a clear force exerted on the flywheel
        log.debug(`*** DRIVE phase started at time: ${robustToFixed(flywheel.spinningTime(), 3)} sec`)
        _strokeState = 'Drive'
        endRecoveryPhase()
        startDrivePhase()
        break
      case (_strokeState === 'Recovery' && flywheel.isPowered()):
        // We see a force, but the "Recovery" phase has been too short, we stay in the "Recovery" phase
        log.debug(`Time: ${robustToFixed(flywheel.spinningTime(), 3)} sec: Delta Time trend is downwards, suggesting power, but waiting for recovery phase length (${robustToFixed(flywheel.spinningTime() - recoveryPhaseStartTime, 3)} sec) to exceed minimumRecoveryTime (${rowerSettings.minimumRecoveryTime} sec)`)
        updateRecoveryPhase()
        break
      case (_strokeState === 'Recovery'):
        // No force on the flywheel, let's continue the "Recovery" phase of the stroke
        updateRecoveryPhase()
        break
      default:
        log.error(`Time: ${robustToFixed(flywheel.spinningTime(), 3)} sec, state ${_strokeState} found in the Rowing Engine, which is not captured by Finite State Machine`)
    }
  }

  // -------------------------------------------------------------------------
  // State transition handlers
  // -------------------------------------------------------------------------

  function startDrivePhase (): void {
    _totalNumberOfStrokes++
    drivePhaseStartTime = flywheel.spinningTime()
    drivePhaseStartAngularPosition = flywheel.angularPosition()
  }

  function updateDrivePhase (): void {
    drivePhaseAngularDisplacement = flywheel.angularPosition() - drivePhaseStartAngularPosition
    _driveLinearDistance = calculateLinearDistance(drivePhaseAngularDisplacement, flywheel.spinningTime() - drivePhaseStartTime)
    preliminaryTotalLinearDistance = totalLinearDistance + _driveLinearDistance
  }

  function endDrivePhase (): void {
    // The FSM guarantees that we have a credible driveDuration and cycletime in normal operation, but NOT at the start
    _driveDuration = flywheel.spinningTime() - drivePhaseStartTime
    _driveFlywheelWork = flywheel.totalWork() - drivePhaseStartFlywheelWork
    drivePhaseStartFlywheelWork = flywheel.totalWork()
    drivePhaseAngularDisplacement = flywheel.angularPosition() - drivePhaseStartAngularPosition
    _driveLength = drivePhaseAngularDisplacement * sprocketRadius
    _driveLinearDistance = calculateLinearDistance(drivePhaseAngularDisplacement, _driveDuration)
    totalLinearDistance += _driveLinearDistance
    preliminaryTotalLinearDistance = totalLinearDistance

    if (_driveDuration >= rowerSettings.minimumDriveTime && _recoveryDuration >= rowerSettings.minimumRecoveryTime) {
      _cycleDuration = _recoveryDuration + _driveDuration
      _cycleLinearVelocity = calculateLinearVelocity(drivePhaseAngularDisplacement + recoveryPhaseAngularDisplacement, _cycleDuration)
      _cyclePower = calculateCyclePower()
    } else {
      _cycleDuration = undefined
      _cycleLinearVelocity = undefined
      _cyclePower = undefined
    }
  }

  function startRecoveryPhase (): void {
    recoveryPhaseStartTime = flywheel.spinningTime()
    recoveryPhaseStartAngularPosition = flywheel.angularPosition()
    flywheel.markRecoveryPhaseStart()
  }

  function updateRecoveryPhase (): void {
    recoveryPhaseAngularDisplacement = flywheel.angularPosition() - recoveryPhaseStartAngularPosition
    _recoveryLinearDistance = calculateLinearDistance(recoveryPhaseAngularDisplacement, flywheel.spinningTime() - recoveryPhaseStartTime)
    preliminaryTotalLinearDistance = totalLinearDistance + _recoveryLinearDistance
  }

  function endRecoveryPhase (): void {
    // This MUST be executed before the dragfactor is used in any calculation here!
    flywheel.markRecoveryPhaseCompleted()

    // The FSM guarantees that we have a credible recoveryDuration and cycletime in normal operation, but NOT at the start
    _recoveryDuration = flywheel.spinningTime() - recoveryPhaseStartTime
    recoveryPhaseAngularDisplacement = flywheel.angularPosition() - recoveryPhaseStartAngularPosition
    _recoveryLinearDistance = calculateLinearDistance(recoveryPhaseAngularDisplacement, _recoveryDuration)
    totalLinearDistance += _recoveryLinearDistance
    preliminaryTotalLinearDistance = totalLinearDistance

    if (_driveDuration >= rowerSettings.minimumDriveTime && _recoveryDuration >= rowerSettings.minimumRecoveryTime) {
      _cycleDuration = _recoveryDuration + _driveDuration
      _cycleLinearVelocity = calculateLinearVelocity(drivePhaseAngularDisplacement + recoveryPhaseAngularDisplacement, _cycleDuration)
      _cyclePower = calculateCyclePower()
    } else {
      _cycleDuration = undefined
      _cycleLinearVelocity = undefined
      _cyclePower = undefined
    }
  }

  /**
   * @description Handles a pause or stop ordered by the SessionManager (watchdog, session plan or external command).
   * The flywheel stops maintaining metrics first, so the drag calculation can't use an interrupted recovery, as is done for a
   * pause detected by the state machine itself. Next, the open phase is closed, so its distance and work are booked and not carried
   * into the first stroke after the interruption. Last, the phase durations are invalidated, so no cycle is built from phases on
   * both sides of the interruption. When the state machine already detected the pause itself, there is no open phase to close.
   */
  function roundupStrokeCycle (): void {
    flywheel.maintainStateOnly()
    switch (_strokeState) {
      case ('Drive'):
        endDrivePhase()
        break
      case ('Recovery'):
        endRecoveryPhase()
        break
      default:
        // We are in WaitingForDrive or Stopped, so there is no open phase to close
    }
    // Only after closing the phase, as closing it still uses the dragfactor
    flywheel.softReset()
    _driveDuration = 0
    _recoveryDuration = 0
  }

  // -------------------------------------------------------------------------
  // Physics helpers
  // -------------------------------------------------------------------------

  function calculateLinearDistance (baseAngularDisplacement: number, baseTime: number): number {
    if (baseAngularDisplacement >= 0) {
      return Math.pow(flywheel.dragFactor() / rowerSettings.magicConstant, 1.0 / 3.0) * baseAngularDisplacement
    } else {
      log.error(`Time: ${robustToFixed(flywheel.spinningTime(), 3)} sec: calculateLinearDistance error: Angular Displacement of ${baseAngularDisplacement} was not credible, baseTime = ${baseTime}`)
      return 0
    }
  }

  function calculateLinearVelocity (baseAngularDisplacement: number, baseTime: number): number {
    // Here we calculate the AVERAGE speed for the displays, NOT the topspeed of the stroke
    const prevLinearVelocity: number | undefined = _cycleLinearVelocity
    if (baseAngularDisplacement > 0 && baseTime > 0) {
      const baseAngularVelocity: number = baseAngularDisplacement / baseTime
      return Math.pow(flywheel.dragFactor() / rowerSettings.magicConstant, 1.0 / 3.0) * baseAngularVelocity
    } else {
      log.error(`Time: ${robustToFixed(flywheel.spinningTime(), 3)} sec: calculateLinearVelocity error, Angular Displacement = ${baseAngularDisplacement}, baseTime = ${baseTime}`)
      return prevLinearVelocity ?? 0
    }
  }

  function calculateCyclePower (): number {
    // Here we calculate the AVERAGE power for the displays, NOT the top power of the stroke
    const prevCyclePower: number | undefined = _cyclePower
    if (_driveDuration >= rowerSettings.minimumDriveTime && _cycleDuration !== undefined && _cycleDuration >= minimumCycleDuration) {
      return flywheel.dragFactor() * Math.pow((recoveryPhaseAngularDisplacement + drivePhaseAngularDisplacement) / _cycleDuration, 3.0)
    } else {
      log.error(`Time: ${robustToFixed(flywheel.spinningTime(), 3)} sec: calculateCyclePower error: driveDuration = ${robustToFixed(_driveDuration, 3)} sec, _cycleDuration = ${robustToFixed(_cycleDuration, 3)} sec`)
      return prevCyclePower ?? 0
    }
  }

  // -------------------------------------------------------------------------
  // External state setters
  // -------------------------------------------------------------------------

  function allowMovement (): void {
    if (_strokeState === 'Stopped') {
      // We have to check whether there actually was a stop/pause, in order to prevent weird behaviour from the state machine
      log.debug(`*** ALLOW MOVEMENT command by RowingEngine recieved at time: ${robustToFixed(flywheel.spinningTime(), 3)} sec`)
      _strokeState = 'WaitingForDrive'
    }
  }

  function pauseMoving (): void {
    log.debug(`*** PAUSE MOVING command recieved by RowingEngine at time: ${robustToFixed(flywheel.spinningTime(), 3)} sec, distance: ${robustToFixed(preliminaryTotalLinearDistance, 2)} meters`)
    roundupStrokeCycle()
    _strokeState = 'WaitingForDrive'
  }

  function stopMoving (): void {
    log.debug(`*** STOP MOVING command recieved by RowingEngine at time: ${robustToFixed(flywheel.spinningTime(), 3)} sec, distance: ${robustToFixed(preliminaryTotalLinearDistance, 2)} meters`)
    roundupStrokeCycle()
    _strokeState = 'Stopped'
  }

  function reset (): void {
    _strokeState = 'WaitingForDrive'
    flywheel.reset()
    _totalNumberOfStrokes = -1.0
    drivePhaseStartTime = 0.0
    drivePhaseStartAngularPosition = 0.0
    _driveDuration = 0.0
    drivePhaseStartFlywheelWork = 0.0
    _driveFlywheelWork = 0.0
    drivePhaseAngularDisplacement = 0.0
    _driveLinearDistance = 0.0
    recoveryPhaseStartTime = 0.0
    _recoveryDuration = 0.0
    recoveryPhaseStartAngularPosition = 0.0
    recoveryPhaseAngularDisplacement = 0.0
    _recoveryLinearDistance = 0.0
    _cycleDuration = 0.0
    _cycleLinearVelocity = 0.0
    totalLinearDistance = 0.0
    preliminaryTotalLinearDistance = 0.0
    _cyclePower = 0.0
    _driveLength = 0.0
  }

  // -------------------------------------------------------------------------
  // Accessors
  // -------------------------------------------------------------------------

  function strokeState (): StrokeState {
    return _strokeState
  }

  function totalNumberOfStrokes (): number {
    return _totalNumberOfStrokes
  }

  function totalMovingTimeSinceStart (): number {
    return flywheel.spinningTime()
  }

  function totalFlywheelWorkSinceStart (): number {
    return flywheel.totalWork()
  }

  function driveLastStartTime (): number {
    return drivePhaseStartTime
  }

  function totalLinearDistanceSinceStart (): number {
    return Math.max(preliminaryTotalLinearDistance, totalLinearDistance)
  }

  function cycleDuration (): number | undefined {
    if (_driveDuration >= rowerSettings.minimumDriveTime && _recoveryDuration >= rowerSettings.minimumRecoveryTime) {
      return _cycleDuration
    } else {
      return undefined
    }
  }

  function cycleLinearDistance (): number | undefined {
    if (_driveDuration >= rowerSettings.minimumDriveTime && _recoveryDuration >= rowerSettings.minimumRecoveryTime) {
      return _driveLinearDistance + _recoveryLinearDistance
    } else {
      return undefined
    }
  }

  function cycleLinearVelocity (): number | undefined {
    if (_driveDuration >= rowerSettings.minimumDriveTime && _recoveryDuration >= rowerSettings.minimumRecoveryTime) {
      return _cycleLinearVelocity
    } else {
      return undefined
    }
  }

  function cyclePower (): number | undefined {
    if (_driveDuration >= rowerSettings.minimumDriveTime && _recoveryDuration >= rowerSettings.minimumRecoveryTime) {
      return _cyclePower
    } else {
      return undefined
    }
  }

  function driveDuration (): number | undefined {
    if (_driveDuration >= rowerSettings.minimumDriveTime) {
      return _driveDuration
    } else {
      return undefined
    }
  }

  function driveLinearDistance (): number | undefined {
    if (_driveDuration >= rowerSettings.minimumDriveTime) {
      return _driveLinearDistance
    } else {
      return undefined
    }
  }

  function driveLength (): number | undefined {
    if (_driveDuration >= rowerSettings.minimumDriveTime) {
      return _driveLength
    } else {
      return undefined
    }
  }

  function driveFlywheelWork (): number | undefined {
    if (_driveDuration >= rowerSettings.minimumDriveTime) {
      return _driveFlywheelWork
    } else {
      return undefined
    }
  }

  function recoveryDuration (): number | undefined {
    if (_recoveryDuration >= rowerSettings.minimumRecoveryTime) {
      return _recoveryDuration
    } else {
      return undefined
    }
  }

  function recoveryDragFactor (): number | undefined {
    if (flywheel.dragFactorIsReliable()) {
      return flywheel.dragFactor() * 1000000
    } else {
      return undefined
    }
  }

  function currentDeltaTime (): number {
    return flywheel.deltaTime()
  }

  function instantForceOnHandle (): number {
    if (_strokeState === 'Drive' && flywheel.torque() > 0) {
      return (flywheel.torque() / sprocketRadius)
    } else {
      return 0
    }
  }

  function instantVelocityOfHandle (): number {
    if (_strokeState === 'Drive' && flywheel.angularVelocity() > 0) {
      return (flywheel.angularVelocity() * sprocketRadius)
    } else {
      return 0
    }
  }

  function instantHandlePower (): number {
    if (_strokeState === 'Drive' && flywheel.torque() > 0) {
      return flywheel.torque() * flywheel.angularVelocity()
    } else {
      return 0
    }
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

  return {
    handleRotationImpulse,
    allowMovement,
    pauseMoving,
    stopMoving,
    strokeState,
    totalNumberOfStrokes,
    driveLastStartTime,
    totalMovingTimeSinceStart,
    totalLinearDistanceSinceStart,
    totalFlywheelWorkSinceStart,
    cycleDuration,
    cycleLinearDistance,
    cycleLinearVelocity,
    cyclePower,
    driveDuration,
    driveLinearDistance,
    driveLength,
    driveFlywheelWork,
    recoveryDuration,
    recoveryDragFactor,
    currentDeltaTime,
    instantForceOnHandle,
    instantVelocityOfHandle,
    instantHandlePower,
    reset
  }
}
