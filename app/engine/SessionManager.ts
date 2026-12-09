'use strict'
/**
 * @copyright [OpenRowingMonitor]{@link https://github.com/JaapvanEkris/openrowingmonitor}
 *
 * @file This Module calculates the workout, interval and split specific metrics, as well as guards their boundaries
 * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/blob/main/docs/Architecture.md#sessionmanagerjs|the description}
 */
/* eslint-disable max-lines -- This handles quite a complex state machine with three levels of workout segments, not much we can do about it */
import { EventEmitter } from 'events'
import { createRowingStatistics } from './RowingStatistics.ts'
import { createWorkoutSegment } from './utils/workoutSegment.ts'

import loglevel from 'loglevel'
const log = loglevel.getLogger('RowingEngine')

// ---------------------------------------------------------------------------
// Domain types
// ---------------------------------------------------------------------------

export type SessionState = 'WaitingForStart' | 'Rowing' | 'Paused' | 'Stopped'

export type StrokeState = 'WaitingForDrive' | 'Stopped' | 'Drive' | 'Recovery'

export type IntervalType = 'justrow' | 'rest' | 'time' | 'distance'

export type IntervalSetting = {
  readonly type: IntervalType
  readonly duration?: number
  readonly distance?: number
}

export interface ExtendedMetrics extends RowingMetrics {
  timestamp: Date
  sessionState: SessionState
  pauseCountdownTime: number
  workout: SegmentMetrics
  interval: SegmentMetrics
  split: SegmentMetrics
}

// ---------------------------------------------------------------------------
// Interfaces for injected collaborators
// ---------------------------------------------------------------------------

export type RowerSettings = {
  readonly maximumStrokeTimeBeforePause: number
}

export type Config = {
  readonly rowerSettings: RowerSettings
}

// ---------------------------------------------------------------------------
// Command types
// ---------------------------------------------------------------------------

export type CommandName =
  'updateIntervalSettings' |
  'start' |
  'startOrResume' |
  'pause' |
  'stop' |
  'reset' |
  'switchBlePeripheralMode' |
  'switchAntPeripheralMode' |
  'switchHrmMode' |
  'refreshPeripheralConfig' |
  'upload' |
  'shutdown'

// ---------------------------------------------------------------------------
// Public interface of the session manager
// ---------------------------------------------------------------------------

export type SessionManager = EventEmitter & {
  handleCommand(commandName: Readonly<CommandName>, data: unknown): void
  handleRotationImpulse(currentDt: Readonly<number>): void
  getMetrics(): Metrics
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

export function createSessionManager (config: Config): SessionManager {
  const emitter = new EventEmitter()
  const rowingStatistics: RowingStatistics = createRowingStatistics(config)
  const session: WorkoutSegment = createWorkoutSegment(config)
  const interval: WorkoutSegment = createWorkoutSegment(config)
  const split: WorkoutSegment = createWorkoutSegment(config)
  let metrics: Metrics
  let lastBroadcastedMetrics: Metrics
  let pauseTimer: ReturnType<typeof setTimeout> | undefined
  let pauseCountdownTimer = 0
  let watchdogTimer: ReturnType<typeof setTimeout> | undefined
  const watchdogTimout: number = 1000 * config.rowerSettings.maximumStrokeTimeBeforePause
  let sessionState: SessionState = 'WaitingForStart'
  let intervalSettings: IntervalSetting[] = []
  let currentIntervalNumber = -1
  let splitNumber = -1
  let isUnplannedPause = false
  let splitRemainder: IntervalSetting | null = null

  metrics = refreshMetrics()
  setIntervalParameters([{ type: 'justrow' }])
  emitMetrics(metrics)
  lastBroadcastedMetrics = copyDatapoint(metrics)

  /**
   * This function handles all incomming commands. As all commands are broadasted to all managers, we need to filter here what is relevant
   * for the RowingEngine and what is not
   *
   * @param commandName - Name of the command to be executed by the commandhandler
   * @param data - Data for executing the command
   *
   * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/blob/main/docs/Architecture.md#command-flow|The command flow documentation}
   */
  function handleCommand (commandName: Readonly<CommandName>, data: unknown): void {
    resetMetricsSessionContext(lastBroadcastedMetrics)
    switch (commandName) {
      case ('updateIntervalSettings'):
        if (sessionState !== 'Rowing') {
          setIntervalParameters(data as IntervalSetting[])
        } else {
          log.debug(`SessionManager, time: ${metrics.totalMovingTime}, rejected new interval settings as session was already in progress`)
        }
        emitMetrics(lastBroadcastedMetrics)
        break
      case ('start'):
        if (sessionState !== 'Rowing') {
          clearTimeout(pauseTimer)
          pauseCountdownTimer = 0
          StartOrResumeTraining()
          sessionState = 'WaitingForStart'
          emitMetrics(lastBroadcastedMetrics)
        }
        break
      case ('startOrResume'):
        if (sessionState !== 'Rowing' && sessionState !== 'WaitingForStart') {
          clearTimeout(pauseTimer)
          pauseCountdownTimer = 0
          StartOrResumeTraining()
          sessionState = 'Paused'
          emitMetrics(lastBroadcastedMetrics)
        }
        break
      case ('pause'):
        if (sessionState === 'Rowing') {
          pauseTraining()
          lastBroadcastedMetrics = refreshMetrics()
          startUnplannedPause(lastBroadcastedMetrics)
        }
        break
      case ('stop'):
        if (sessionState === 'Rowing') {
          clearTimeout(pauseTimer)
          stopTraining()
          lastBroadcastedMetrics.metricsContext.isSessionStop = true
          sessionState = 'Stopped'
          emitMetrics(lastBroadcastedMetrics)
        }
        break
      case ('reset'):
        clearTimeout(pauseTimer)
        if (sessionState === 'Rowing') {
          sessionState = 'Stopped'
          lastBroadcastedMetrics.metricsContext.isSessionStop = true
          emitMetrics(lastBroadcastedMetrics)
        }
        resetTraining()
        lastBroadcastedMetrics = refreshMetrics()
        sessionState = 'WaitingForStart'
        emitMetrics(lastBroadcastedMetrics)
        break
      case 'switchBlePeripheralMode':
        break
      case 'switchAntPeripheralMode':
        break
      case 'switchHrmMode':
        break
      case 'refreshPeripheralConfig':
        break
      case 'upload':
        break
      case 'shutdown':
        clearTimeout(pauseTimer)
        stopTraining()
        if (sessionState === 'Rowing') {
          lastBroadcastedMetrics.metricsContext.isSessionStop = true
          sessionState = 'Stopped'
          emitMetrics(lastBroadcastedMetrics)
        }
        break
      default:
        log.error(`Recieved unknown command: ${commandName}`)
    }
  }

  /**
   * This function processes the currentDt and guards the session, interval and split boundaries
   *
   * @param currentDt - Time between two impulses in seconds
   *
   * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/blob/main/docs/Architecture.md#session-interval-and-split-boundaries-in-sessionmanagerjs|The session, interval and split setup}
   * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/blob/main/docs/Architecture.md#sessionstates-in-sessionmanagerjs|The states maintained}
   * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/blob/main/docs/Architecture.md#rowing-metrics-flow|the flags set}
   */
  /* eslint-disable max-statements, complexity -- This handles quite a complex state machine with three levels of workout segments, not much we can do about it */
  function handleRotationImpulse (currentDt: Readonly<number>): void {
    let temporaryDatapoint: ExtendedMetrics

    clearTimeout(watchdogTimer)

    metrics = rowingStatistics.handleRotationImpulse(currentDt)
    resetMetricsSessionContext(metrics)
    const splitStartTimestamp: Date | undefined = split.getStartTimestamp()
    if (sessionState === 'Rowing' && splitStartTimestamp !== undefined && split.movingTimeSinceStart(metrics) >= 0) {
      metrics.timestamp = new Date(splitStartTimestamp.getTime() + (split.movingTimeSinceStart(metrics) * 1000))
    } else {
      metrics.timestamp = new Date()
    }

    if (metrics.metricsContext.isMoving && (metrics.metricsContext.isDriveStart || metrics.metricsContext.isRecoveryStart)) {
      session.push(metrics)
      interval.push(metrics)
      split.push(metrics)
    }

    switch (true) {
      case (sessionState === 'WaitingForStart' && metrics.metricsContext.isMoving === true):
        StartOrResumeTraining()
        sessionState = 'Rowing'
        metrics.metricsContext.isSessionStart = true
        // eslint-disable-next-line no-case-declarations -- Code clarity outweighs lint rules
        const startTimestamp = new Date(metrics.timestamp.getTime() - metrics.totalMovingTime * 1000)
        session.setStartTimestamp(startTimestamp)
        interval.setStartTimestamp(startTimestamp)
        split.setStartTimestamp(startTimestamp)
        emitMetrics(metrics)
        break
      case (sessionState === 'WaitingForStart'):
        emitMetrics(metrics)
        break
      case (sessionState === 'Paused' && metrics.metricsContext.isMoving === true && isUnplannedPause):
        StartOrResumeTraining()
        sessionState = 'Rowing'
        metrics.metricsContext.isPauseEnd = true
        emitMetrics(metrics)
        isUnplannedPause = false
        activateNextSplitParameters(metrics)
        break
      case (sessionState === 'Paused' && metrics.metricsContext.isMoving === true):
        StartOrResumeTraining()
        sessionState = 'Rowing'
        metrics.metricsContext.isPauseEnd = true
        metrics.metricsContext.isIntervalEnd = true
        emitMetrics(metrics)
        activateNextIntervalParameters(metrics)
        break
      case (sessionState === 'Paused'):
        emitMetrics(metrics)
        break
      case (sessionState !== 'Stopped' && metrics.strokeState === 'Stopped'):
        stopTraining()
        sessionState = 'Stopped'
        metrics.metricsContext.isSessionStop = true
        emitMetrics(metrics)
        break
      case (sessionState === 'Stopped'):
        sessionState = 'Stopped'
        emitMetrics(metrics)
        break
      case (sessionState === 'Rowing' && metrics.strokeState === 'WaitingForDrive'):
        pauseTraining()
        startUnplannedPause(metrics)
        break
      case (sessionState === 'Rowing' && metrics.metricsContext.isMoving && interval.isEndReached(metrics) && isNextIntervalActive()):
        temporaryDatapoint = interval.interpolateEnd(lastBroadcastedMetrics, metrics)
        sessionState = 'Rowing'
        if (temporaryDatapoint.modified) {
          temporaryDatapoint.metricsContext.isIntervalEnd = true
          temporaryDatapoint.metricsContext.isSplitEnd = true
          emitMetrics(temporaryDatapoint)
          activateNextIntervalParameters(temporaryDatapoint)
          emitMetrics(metrics)
        } else {
          metrics.metricsContext.isIntervalEnd = true
          metrics.metricsContext.isSplitEnd = true
          emitMetrics(metrics)
          activateNextIntervalParameters(metrics)
        }
        break
      case (sessionState === 'Rowing' && metrics.metricsContext.isMoving && interval.isEndReached(metrics) && isNextIntervalAvailable()):
        sessionState = 'Paused'
        isUnplannedPause = false
        temporaryDatapoint = interval.interpolateEnd(lastBroadcastedMetrics, metrics)
        if (temporaryDatapoint.modified) {
          temporaryDatapoint.metricsContext.isIntervalEnd = true
          temporaryDatapoint.metricsContext.isSplitEnd = true
          temporaryDatapoint.metricsContext.isPauseStart = true
          emitMetrics(temporaryDatapoint)
          activateNextIntervalParameters(temporaryDatapoint)
        } else {
          metrics.metricsContext.isIntervalEnd = true
          metrics.metricsContext.isSplitEnd = true
          metrics.metricsContext.isPauseStart = true
          emitMetrics(metrics)
          activateNextIntervalParameters(metrics)
        }

        if (interval.timeToEnd(metrics) > 0) {
          pauseCountdownTimer = interval.timeToEnd(temporaryDatapoint)
          stopTraining()
          pauseTimer = setTimeout(onPauseTimer, 100)
        } else {
          pauseCountdownTimer = 0
          pauseTraining()
        }
        metrics = refreshMetrics()
        break
      case (sessionState === 'Rowing' && metrics.metricsContext.isMoving && interval.isEndReached(metrics)):
        stopTraining()
        sessionState = 'Stopped'
        temporaryDatapoint = interval.interpolateEnd(lastBroadcastedMetrics, metrics)
        if (temporaryDatapoint.modified) {
          temporaryDatapoint.metricsContext.isSessionStop = true
          emitMetrics(temporaryDatapoint)
        } else {
          metrics.metricsContext.isSessionStop = true
          emitMetrics(metrics)
        }
        break
      case (sessionState === 'Rowing' && metrics.metricsContext.isMoving && split.isEndReached(metrics)):
        sessionState = 'Rowing'
        temporaryDatapoint = split.interpolateEnd(lastBroadcastedMetrics, metrics)
        if (temporaryDatapoint.modified) {
          temporaryDatapoint.metricsContext.isSplitEnd = true
          emitMetrics(temporaryDatapoint)
          activateNextSplitParameters(temporaryDatapoint)
          emitMetrics(metrics)
        } else {
          metrics.metricsContext.isSplitEnd = true
          emitMetrics(metrics)
          activateNextSplitParameters(metrics)
        }
        break
      case (sessionState === 'Rowing' && metrics.metricsContext.isMoving):
        sessionState = 'Rowing'
        emitMetrics(metrics)
        break
      default:
        log.error(`SessionManager: Time: ${metrics.totalMovingTime}, combination of ${sessionState} and state ${metrics.strokeState} is not captured by Finite State Machine`)
    }

    if (sessionState === 'Rowing' && metrics.metricsContext.isMoving) {
      watchdogTimer = setTimeout(onWatchdogTimeout, watchdogTimout)
    }
    lastBroadcastedMetrics = copyDatapoint(metrics)
  }
  /* eslint-enable max-statements, complexity */

  function refreshMetrics (): Metrics {
    const baseMetrics = rowingStatistics.getMetrics()
    resetMetricsSessionContext(baseMetrics)
    baseMetrics.timestamp = new Date()
    return baseMetrics
  }

  function StartOrResumeTraining (): void {
    rowingStatistics.allowStartOrResumeTraining()
  }

  function stopTraining (): void {
    clearTimeout(watchdogTimer)
    // No segment push here: the summaries take the boundary from the datapoint they are given, a push would only add the last stroke again
    rowingStatistics.stopTraining()
  }

  function pauseTraining (): void {
    clearTimeout(watchdogTimer)
    // No segment push here: the summaries take the boundary from the datapoint they are given, a push would only add the last stroke again
    rowingStatistics.pauseTraining()
  }

  function resetTraining (): void {
    stopTraining()
    rowingStatistics.resetTraining()
    rowingStatistics.allowStartOrResumeTraining()
    intervalSettings = []
    currentIntervalNumber = -1
    pauseCountdownTimer = 0
    splitNumber = -1
    metrics = refreshMetrics()
    lastBroadcastedMetrics = copyDatapoint(metrics)
    sessionState = 'WaitingForStart'
    session.reset()
    interval.reset()
    split.reset()
    setIntervalParameters([{ type: 'justrow' }])
    isUnplannedPause = false
    splitRemainder = null
    emitMetrics(metrics)
  }

  function resetMetricsSessionContext (metricsToReset: Metrics): void {
    metricsToReset.metricsContext.isSessionStart = false
    metricsToReset.metricsContext.isIntervalEnd = false
    metricsToReset.metricsContext.isSplitEnd = false
    metricsToReset.metricsContext.isPauseStart = false
    metricsToReset.metricsContext.isPauseEnd = false
    metricsToReset.metricsContext.isSessionStop = false
  }

  function setIntervalParameters (intervalParameters: Readonly<IntervalSetting[]>): void {
    intervalSettings = copyIntervalSettings(intervalParameters)
    currentIntervalNumber = -1
    splitNumber = -1
    splitRemainder = null
    if (intervalSettings.length > 0) {
      log.info(`SessionManager: Workout plan recieved with ${intervalSettings.length} interval(s)`)
      metrics = refreshMetrics()

      session.setStart(metrics)
      session.summarize(intervalSettings)

      activateNextIntervalParameters(metrics)
      emitMetrics(metrics)
    } else {
      log.error('SessionManager: Recieved workout plan containing no intervals')
    }
  }

  /**
   * @description Copies a workout plan on receipt, so later changes by the sender can't alter the plan in use
   * @returns the copied plan, or an empty plan when the received plan isn't an array
   */
  function copyIntervalSettings (intervalParameters: Readonly<IntervalSetting[]>): IntervalSetting[] {
    const copiedSettings: IntervalSetting[] = []
    if (!Array.isArray(intervalParameters)) { return copiedSettings }
    let i: number = 0
    while (i < intervalParameters.length) {
      if (intervalParameters[i].split !== undefined && intervalParameters[i].split !== null) {
        copiedSettings.push({ ...intervalParameters[i], split: { ...intervalParameters[i].split } })
      } else {
        copiedSettings.push({ ...intervalParameters[i] })
      }
      i++
    }
    return copiedSettings
  }

  function isNextIntervalAvailable (): boolean {
    return currentIntervalNumber > -1 && intervalSettings.length > 0 && intervalSettings.length > (currentIntervalNumber + 1)
  }

  function isNextIntervalActive (): boolean {
    if (currentIntervalNumber > -1 && intervalSettings.length > 0 && intervalSettings.length > (currentIntervalNumber + 1)) {
      return intervalSettings[currentIntervalNumber + 1].type !== 'rest'
    }
    return false
  }

  function activateNextIntervalParameters (baseMetrics: Readonly<Metrics>): void {
    if (intervalSettings.length > 0 && intervalSettings.length > (currentIntervalNumber + 1)) {
      currentIntervalNumber++
      log.info(`Activating interval settings for interval ${currentIntervalNumber + 1} of ${intervalSettings.length}`)
      interval.setStart(baseMetrics)
      interval.setEnd(intervalSettings[currentIntervalNumber], currentIntervalNumber)

      splitRemainder = null
      activateNextSplitParameters(baseMetrics)
    } else {
      log.error('SessionManager: expected a next interval, but did not find one!')
    }
  }

  function activateNextSplitParameters (baseMetrics: Readonly<Metrics>): void {
    splitNumber++
    log.debug(`Activating split settings for split ${splitNumber + 1}`)
    split.setStart(baseMetrics)
    if (splitRemainder !== null && sessionState === 'Rowing') {
      split.setEnd(splitRemainder, splitNumber)
      splitRemainder = null
    } else {
      split.setEnd(interval.getSplit(), splitNumber)
    }
  }

  /**
   * @description Every unplanned pause must leave the session in the same state, whatever triggered it, as the resume continues the
   * interrupted split with its remainder
   */
  function startUnplannedPause (pauseStartMetrics: Metrics): void {
    sessionState = 'Paused'
    isUnplannedPause = true
    splitRemainder = split.remainder(pauseStartMetrics)
    pauseStartMetrics.metricsContext.isPauseStart = true
    pauseStartMetrics.metricsContext.isSplitEnd = true
    emitMetrics(pauseStartMetrics)
    addUnplannedRestSplit(pauseStartMetrics)
  }

  function addUnplannedRestSplit (baseMetrics: Readonly<Metrics>): void {
    splitNumber++
    log.info(`Adding unplanned rest split, split number ${splitNumber + 1}`)
    split.setStart(baseMetrics)
    split.setEnd({ type: 'rest' }, splitNumber)
  }

  function onPauseTimer (): void {
    pauseCountdownTimer = pauseCountdownTimer - 0.1
    if (pauseCountdownTimer > 0) {
      pauseTimer = setTimeout(onPauseTimer, 100)
      lastBroadcastedMetrics.timestamp = new Date()
    } else {
      pauseTraining()
      sessionState = 'Paused'
      lastBroadcastedMetrics = refreshMetrics()
      pauseCountdownTimer = 0
      log.debug(`Time: ${lastBroadcastedMetrics.totalMovingTime}, rest interval ended`)
    }
    emitMetrics(lastBroadcastedMetrics)
  }

  /**
   * @description Sends a datapoint. Each send is a new object that is never changed afterwards, so recorders and peripherals
   * can safely keep it, even when the same metrics are sent again (e.g. by a command or the pause countdown)
   */
  function emitMetrics (metricsToEmit: Readonly<Metrics>): void {
    const datapoint: Metrics = copyDatapoint(metricsToEmit)
    enrichMetrics(datapoint)
    emitter.emit('metricsUpdate', datapoint)
  }

  /**
   * @description Creates an independent copy of a datapoint. Only the top level and the metricsContext are copied, as these are the
   * only parts that are ever changed after creation: all other objects in a datapoint (curves, segment summaries, timestamps) are
   * replaced, never changed in place
   */
  function copyDatapoint (source: Readonly<Metrics>): Metrics {
    return { ...source, metricsContext: { ...source.metricsContext } }
  }

  function enrichMetrics (metricsToEnrich: Readonly<Metrics>): void {
    metricsToEnrich.sessionState = sessionState
    metricsToEnrich.pauseCountdownTime = Math.max(pauseCountdownTimer, 0) // Time left on the countdown timer
    metricsToEnrich.metricsContext.isUnplannedPause = isUnplannedPause // Indication for the PM5 emulator and fit-recorder to distinguish between planned and unplanned pauses
    metricsToEnrich.workout = session.metrics(metricsToEnrich)
    metricsToEnrich.interval = interval.metrics(metricsToEnrich)
    metricsToEnrich.split = split.metrics(metricsToEnrich)
  }

  function onWatchdogTimeout (): void {
    pauseTraining()
    metrics = refreshMetrics()
    // The flywheel stopped at the last impulse, not when the watchdog noticed it, so the pause has to start there
    metrics.timestamp = new Date(lastBroadcastedMetrics.timestamp.getTime())
    log.error(`Time: ${metrics.totalMovingTime}, Forced a session pause due to unexpeted flywheel stop, exceeding the maximumStrokeTimeBeforePause (i.e. ${watchdogTimout / 1000} seconds) without new datapoints`)
    startUnplannedPause(metrics)
    lastBroadcastedMetrics = copyDatapoint(metrics)
  }

  /**
   * @returns all metrics in the session manager
   * @remark FOR TESTING PURPOSES ONLY!
   */
  function getMetrics (): Metrics {
    clearTimeout(watchdogTimer)
    enrichMetrics(metrics)
    return metrics
  }

  return Object.assign(emitter, {
    handleCommand,
    handleRotationImpulse,
    getMetrics
  })
}
