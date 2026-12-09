'use strict'
/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file This Module supports the creation and use of workoutSegment
 * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/blob/main/docs/Architecture.md#session-interval-and-split-boundaries-in-sessionmanagerjs|the description of the concepts used}
 */
/* eslint-disable max-lines -- This contains a lot of checks on individual metrics, so it is long */
import { createWLSLinearSeries } from './WLSLinearSeries.ts'
import { createInfiniteSeriesMetrics } from './InfiniteSeriesMetrics.ts'
import loglevel from 'loglevel'

const log = loglevel.getLogger('RowingEngine')

// ---------------------------------------------------------------------------
// Public domain types
// ---------------------------------------------------------------------------

export type SegmentType = 'justrow' | 'distance' | 'time' | 'calories' | 'rest'

export interface MetricsContext {
  isDriveStart: boolean
  isRecoveryStart: boolean
  isSessionStart: boolean
  isIntervalEnd: boolean
  isSplitEnd: boolean
  isPauseStart: boolean
  isPauseEnd: boolean
  isSessionStop: boolean
}

/**
 * Not marked readonly: interpolateEnd spreads and mutates a shallow copy,
 * including metricsContext fields on the same object reference.
 */
export interface BaseMetrics {
  totalMovingTime: number
  totalLinearDistance: number
  timestamp: Date
  totalWork: number
  totalCalories: number
  totalNumberOfStrokes: number
  cyclePower?: number
  driveAverageHandleForce?: number
  cycleLinearVelocity?: number
  cycleStrokeRate?: number
  cycleDistance?: number
  totalCaloriesPerHour?: number
  dragFactor?: number
  metricsContext: MetricsContext
}

/** Result of interpolateEnd — carries an extra `modified` flag. */
export interface ProjectedMetrics extends BaseMetrics {
  modified: boolean
}

export interface SplitSettings {
  readonly type: SegmentType
  readonly targetDistance?: number
  readonly targetTime?: number
  readonly targetCalories?: number
}

export interface IntervalSettings {
  readonly type: SegmentType
  readonly targetTime?: number
  readonly targetDistance?: number
  readonly targetCalories?: number
  readonly split?: SplitSettings
}

export interface UserSettings {
  readonly sex: 'male' | 'female'
}

export interface WorkoutSegmentConfig {
  readonly numOfPhasesForAveragingScreenData: number
  readonly userSettings: UserSettings
}

// ---------------------------------------------------------------------------
// Metrics return types
// ---------------------------------------------------------------------------

interface RangeMetrics {
  readonly average: number
  readonly minimum: number
  readonly maximum: number
}

interface DistanceSegmentMetrics {
  readonly absoluteStart: number
  readonly fromStart: number
  readonly target: number | undefined
  readonly toEnd: number | undefined
  readonly projectedEnd: number | undefined
}

interface MovingTimeSegmentMetrics {
  readonly absoluteStart: number
  readonly sinceStart: number
  readonly target: number | undefined
  readonly toEnd: number | undefined
  readonly projectedEnd: number | undefined
}

interface TimeSpentMetrics {
  readonly total: number
  readonly moving: number
  readonly rest: number
}

interface WorkSegmentMetrics {
  readonly absoluteStart: number
  readonly sinceStart: number
}

interface CaloriesSegmentMetrics {
  readonly absoluteStart: number
  readonly sinceStart: number
  readonly target: number | undefined
  readonly toEnd: number | undefined
  readonly totalSpent: number
  readonly averagePerHour: number
}

interface CaloriesSpentMetrics {
  readonly total: number
  readonly moving: number
  readonly rest: number
}

export interface SegmentMetrics {
  readonly number: number
  readonly type: SegmentType
  readonly numberOfIntervals?: number
  readonly numberOfStrokes: number
  readonly distance: DistanceSegmentMetrics
  readonly movingTime: MovingTimeSegmentMetrics
  readonly timeSpent: TimeSpentMetrics
  readonly linearVelocity: RangeMetrics
  readonly pace: RangeMetrics
  readonly power: RangeMetrics
  readonly averageForce: RangeMetrics
  readonly peakForce: RangeMetrics
  readonly peakForcePosition: RangeMetrics
  readonly work: WorkSegmentMetrics
  readonly calories: CaloriesSegmentMetrics
  readonly caloriesSpent: CaloriesSpentMetrics
  readonly driveLength: RangeMetrics
  readonly driveDuration: RangeMetrics
  readonly recoveryDuration: RangeMetrics
  readonly strokeDistance: RangeMetrics
  readonly strokerate: RangeMetrics
  readonly dragfactor: RangeMetrics
}

export interface RemainderMetrics {
  readonly type: SegmentType
  readonly targetDistance?: number
  readonly targetTime?: number
  readonly targetCalories?: number
}

// ---------------------------------------------------------------------------
// Public return type of the factory
// ---------------------------------------------------------------------------

export interface WorkoutSegment {
  setStart(baseMetrics: BaseMetrics): void
  setStartTimestamp(timestamp: Date): void
  getStartTimestamp(): Date | undefined
  summarize(intervals: IntervalSettings[]): void
  setEnd(intervalSettings: Readonly<IntervalSettings>, number: Readonly<number>): void
  isEndReached(baseMetrics: BaseMetrics): boolean
  interpolateEnd(prevMetrics: BaseMetrics, currMetrics: BaseMetrics): ProjectedMetrics
  metrics(baseMetrics: BaseMetrics): SegmentMetrics
  movingTimeSinceStart(baseMetrics: BaseMetrics): number
  timeToEnd(baseMetrics: BaseMetrics): number | undefined
  type(): SegmentType
  push(baseMetrics: BaseMetrics): void
  getSplit(): SplitSettings
  remainder(baseMetrics: BaseMetrics): SplitSettings
  reset(): void
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

/**
 * @description This function creates a workoutsegment
 */
export function createWorkoutSegment (config: WorkoutSegmentConfig): WorkoutSegment {
  const numOfDataPointsForAveraging: number = config.numOfPhasesForAveragingScreenData
  const distanceOverTime: WLSLinearSeries = createWLSLinearSeries(Math.min(4, numOfDataPointsForAveraging))
  const caloriesOverTime: WLSLinearSeries = createWLSLinearSeries(Math.min(4, numOfDataPointsForAveraging))
  const _averageForce: InfiniteSeriesMetrics = createInfiniteSeriesMetrics()
  const _peakForce: InfiniteSeriesMetrics = createInfiniteSeriesMetrics()
  const _peakForcePosition: InfiniteSeriesMetrics = createInfiniteSeriesMetrics()
  const _power: InfiniteSeriesMetrics = createInfiniteSeriesMetrics()
  const _linearVelocity: InfiniteSeriesMetrics = createInfiniteSeriesMetrics()
  const _strokerate: InfiniteSeriesMetrics = createInfiniteSeriesMetrics()
  const _driveLength: InfiniteSeriesMetrics = createInfiniteSeriesMetrics()
  const _driveDuration: InfiniteSeriesMetrics = createInfiniteSeriesMetrics()
  const _recoveryDuration: InfiniteSeriesMetrics = createInfiniteSeriesMetrics()
  const _strokedistance: InfiniteSeriesMetrics = createInfiniteSeriesMetrics()
  const _caloriesPerHour: InfiniteSeriesMetrics = createInfiniteSeriesMetrics()
  const _dragFactor: InfiniteSeriesMetrics = createInfiniteSeriesMetrics()
  let _number: number = 0
  let _type: SegmentType = 'justrow'
  let _startTimestamp: Date | undefined = undefined
  let _startMovingTime: number = 0
  let _startLinearDistance: number = 0
  let _startStrokeNumber: number = 0
  let _startWork: number = 0
  let _startCalories: number = 0
  let _targetTime: number = 0
  let _targetDistance: number = 0
  let _targetCalories: number = 0
  let _endMovingTime: number = 0
  let _endLinearDistance: number = 0
  let _endCalories: number = 0
  let _totalNumberIntervals: number = 0
  let _split: Split = {
    type: 'justrow',
    targetDistance: 0,
    targetTime: 0,
    targetCalories: 0
  }

  /**
   * @description This function sets the starting point of a workout segment
   */
  function setStart (baseMetrics: BaseMetrics): void {
    resetSegmentMetrics()
    _startMovingTime = (baseMetrics.totalMovingTime !== undefined && baseMetrics.totalMovingTime > 0 ? baseMetrics.totalMovingTime : 0)
    _startLinearDistance = (baseMetrics.totalLinearDistance !== undefined && baseMetrics.totalLinearDistance > 0 ? baseMetrics.totalLinearDistance : 0)
    // We keep our own copy, so the start can't move when the datapoint's timestamp is changed elsewhere
    _startTimestamp = (baseMetrics.timestamp !== undefined ? new Date(baseMetrics.timestamp.getTime()) : undefined)
    _startWork = baseMetrics.totalWork
    _startCalories = baseMetrics.totalCalories
    _startStrokeNumber = baseMetrics.totalNumberOfStrokes
  }

  /**
   * @description Sets the start timestamp. We keep our own copy, as the SessionManager hands the same Date to all three segments
   */
  function setStartTimestamp (timestamp: Date): void {
    _startTimestamp = new Date(timestamp.getTime())
  }

  /**
   * @returns a copy of the start timestamp, so the caller can't change the segment's start
   */
  function getStartTimestamp (): Date | undefined {
    if (_startTimestamp !== undefined) {
      return new Date(_startTimestamp.getTime())
    } else {
      return undefined
    }
  }

  /**
   * @description This function summarizes a group of intervals into a single workout
   */
  function summarize (intervals: IntervalSettings[]): void {
    let intervalNumber: number = 0
    let totalDistance: number = 0
    let totalTime: number = 0
    let totalCalories: number = 0
    let containsJustRow: boolean = false
    _totalNumberIntervals = Math.max(intervals.length, 1)
    switch (true) {
      case (intervals.length === 0):
        setEnd({ type: 'justrow' })
        break
      case (intervals.length === 1):
        setEnd(intervals[0])
        break
      case (intervals.length > 1):
        while (intervalNumber < intervals.length) {
          switch (true) {
            case (intervals[intervalNumber].type === 'rest'):
              // As a rest has no impact on the (target) total moving time and distance, there is nothing to do here
              break
            case (intervals[intervalNumber].type === 'distance' && (intervals[intervalNumber].targetDistance ?? 0) > 0):
              totalDistance = totalDistance + Number(intervals[intervalNumber].targetDistance)
              break
            case (intervals[intervalNumber].type === 'time' && (intervals[intervalNumber].targetTime ?? 0) > 0):
              totalTime = totalTime + Number(intervals[intervalNumber].targetTime)
              break
            case (intervals[intervalNumber].type === 'calories' && (intervals[intervalNumber].targetCalories ?? 0) > 0):
              totalCalories = totalCalories + (intervals[intervalNumber].targetCalories ?? 0)
              break
            case (intervals[intervalNumber].type === 'justrow'):
              containsJustRow = true
              break
            default:
              containsJustRow = true
          }
          intervalNumber++
        }
        switch (true) {
          case (containsJustRow):
            setEnd({ type: 'justrow' })
            break
          case (totalDistance > 0 && totalTime === 0 && totalCalories === 0):
            setEnd({ type: 'distance', targetDistance: totalDistance })
            break
          case (totalTime > 0 && totalDistance === 0 && totalCalories === 0):
            setEnd({ type: 'time', targetTime: totalTime })
            break
          case (totalCalories > 0 && totalTime === 0 && totalDistance === 0):
            setEnd({ type: 'calories', targetCalories: totalCalories })
            break
          default:
            setEnd({ type: 'justrow' })
        }
        break
      default:
        setEnd({ type: 'justrow' })
    }
  }

  /**
   * @description This function sets the segment parameters used
   */
  function setEnd (intervalSettings: Readonly<IntervalSettings>, number: Readonly<number>): void {
    _number = number
    // Set the primary parameters
    switch (true) {
      case (intervalSettings.type === 'rest' && Number(intervalSettings.targetTime) > 0):
        // A target time is set for a rest interval
        _type = 'rest'
        _targetTime = Number(intervalSettings.targetTime)
        _targetDistance = 0
        _targetCalories = 0
        _endMovingTime = _startMovingTime + Number(intervalSettings.targetTime)
        _endLinearDistance = 0
        _endCalories = 0
        log.debug(`  Workout parser, recognised ${_type} interval/split, ${_targetTime} seconds`)
        break
      case (intervalSettings.type === 'rest'):
        // An undefined rest interval
        _type = 'rest'
        _targetTime = 0
        _targetDistance = 0
        _targetCalories = 0
        _endMovingTime = _startMovingTime
        _endLinearDistance = 0
        _endCalories = 0
        log.debug(`  Workout parser, recognised undetermined ${_type} interval`)
        break
      case (intervalSettings.type === 'distance' && Number(intervalSettings.targetDistance) > 0):
        // A target distance is set
        _type = 'distance'
        _targetTime = 0
        _targetDistance = Number(intervalSettings.targetDistance)
        _targetCalories = 0
        _endMovingTime = 0
        _endLinearDistance = _startLinearDistance + Number(intervalSettings.targetDistance)
        _endCalories = 0
        log.debug(`  Workout parser, recognised ${_type} interval/split, ${_targetDistance} meters`)
        break
      case (intervalSettings.type === 'time' && Number(intervalSettings.targetTime) > 0):
        // A target time is set
        _type = 'time'
        _targetTime = Number(intervalSettings.targetTime)
        _targetDistance = 0
        _targetCalories = 0
        _endMovingTime = _startMovingTime + Number(intervalSettings.targetTime)
        _endLinearDistance = 0
        _endCalories = 0
        log.debug(`  Workout parser, recognised ${_type} interval/split, ${_targetTime} seconds`)
        break
      case (intervalSettings.type === 'calories' && Number(intervalSettings.targetCalories) > 0):
        // A target calories is set
        _type = 'calories'
        _targetTime = 0
        _targetDistance = 0
        _targetCalories = Number(intervalSettings.targetCalories)
        _endMovingTime = 0
        _endLinearDistance = 0
        _endCalories = _startCalories + Number(intervalSettings.targetCalories)
        log.debug(`  Workout parser, recognised ${_type} interval/split, ${_targetCalories} kCal`)
        break
      case (intervalSettings.type === 'justrow'):
        _type = 'justrow'
        _targetTime = 0
        _targetDistance = 0
        _targetCalories = 0
        _endMovingTime = 0
        _endLinearDistance = 0
        _endCalories = 0
        log.debug(`  Workout parser, recognised ${_type} interval/split`)
        break
      default:
        log.error(`Workout parser, unknown interval type '${intervalSettings.type}', defaulting to a 'justrow' interval`)
        _type = 'justrow'
        _targetTime = 0
        _targetDistance = 0
        _targetCalories = 0
        _endMovingTime = 0
        _endLinearDistance = 0
        _endCalories = 0
    }

    // Set the split parameters
    const split = intervalSettings.split
    switch (true) {
      case (intervalSettings.type === 'rest'):
        // A rest interval has no split defined
        _split = {
          type: 'rest',
          targetDistance: 0,
          targetTime: _targetTime,
          targetCalories: 0
        }
        break
      case (!!split && split.type === 'distance' && Number(split.targetDistance) > 0):
		// A target distance is set
        _split = {
          type: 'distance',
          targetDistance: Number(split!.targetDistance),
          targetTime: 0,
          targetCalories: 0
        }
        break
      case (!!split && split.type === 'time' && Number(split.targetTime) > 0):
		// A target time is set
        _split = {
          type: 'time',
          targetDistance: 0,
          targetTime: Number(split!.targetTime),
          targetCalories: 0
        }
        break
      case (!!split && split.type === 'calories' && Number(split.targetCalories) > 0):
		// A target time is set
        _split = {
          type: 'calories',
          targetDistance: 0,
          targetTime: 0,
          targetCalories: Number(split!.targetCalories)
        }
        break
      case (!!split && split.type === 'justrow'):
        _split = {
          type: _type,
          targetDistance: _targetDistance,
          targetTime: _targetTime,
          targetCalories: _targetCalories
        }
        break
      case (!split):
        // Split is left empty, we default to the entire interval
        _split = {
          type: _type,
          targetDistance: _targetDistance,
          targetTime: _targetTime,
          targetCalories: _targetCalories
        }
        break
      default:
        log.error(`Workout parser, unknown split type '${split!.type}', defaulting to copying interval type`)
        _split = {
          type: _type,
          targetDistance: _targetDistance,
          targetTime: _targetTime,
          targetCalories: _targetCalories
        }
    }
  }

  /**
   * @returns {string} the type of the workoutSegment
   */
  function type (): SegmentType {
    return _type
  }

  /**
   * @returns {object} a copy of the underlying split of a workoutsegment (typically an interval), so the caller can't change it
   */
  function getSplit (): SplitSettings {
    return { ..._split }
  }

  /**
   * @returns {boolean} whether the boundary of the planned segment has been reached
   */
  function isEndReached (baseMetrics: BaseMetrics): boolean {
    switch (_type) {
      case 'distance':
        return _endLinearDistance > 0 && baseMetrics.totalLinearDistance >= _endLinearDistance
      case 'time':
        return _endMovingTime > 0 && baseMetrics.totalMovingTime >= _endMovingTime
      case 'calories':
        return _endCalories > 0 && baseMetrics.totalCalories >= _endCalories
      default:
        return false
    }
  }

  /**
   * @returns {object} the remaining split (used for managing unplanned pauses)
   */
  function remainder (baseMetrics: BaseMetrics): SplitSettings {
    switch (_type) {
      case ('distance'):
        return {
          type: _type,
          targetDistance: distanceToEnd(baseMetrics)
        }
      case ('time'):
        return {
          type: _type,
          targetTime: timeToEnd(baseMetrics)
        }
      case ('calories'):
        return {
          type: _type,
          targetCalories: caloriesToEnd(baseMetrics)
        }
      default:
        return {
          type: _type,
          targetTime: 0
        }
    }
  }

  /**
   * @description Updates projection data and segment metrics
   */
  function push (baseMetrics: BaseMetrics): void {
    distanceOverTime.push(baseMetrics.totalMovingTime, baseMetrics.totalLinearDistance, 1)
    caloriesOverTime.push(baseMetrics.totalMovingTime, baseMetrics.totalCalories, 1)
    if (!!baseMetrics.cyclePower && !isNaN(baseMetrics.cyclePower) && baseMetrics.cyclePower > 0) { _power.push(baseMetrics.cyclePower) }
    if (!!baseMetrics.driveAverageHandleForce && !isNaN(baseMetrics.driveAverageHandleForce) && baseMetrics.driveAverageHandleForce > 0) { _averageForce.push(baseMetrics.driveAverageHandleForce) }
    if (!!baseMetrics.drivePeakHandleForce && !isNaN(baseMetrics.drivePeakHandleForce) && baseMetrics.drivePeakHandleForce > 0) { _peakForce.push(baseMetrics.drivePeakHandleForce) }
    if (!!baseMetrics.drivePeakHandleForceNormalizedPosition && !isNaN(baseMetrics.drivePeakHandleForceNormalizedPosition) && baseMetrics.drivePeakHandleForceNormalizedPosition > 0) { _peakForcePosition.push(baseMetrics.drivePeakHandleForceNormalizedPosition) }
    if (!!baseMetrics.cycleLinearVelocity && !isNaN(baseMetrics.cycleLinearVelocity) && baseMetrics.cycleLinearVelocity > 0) { _linearVelocity.push(baseMetrics.cycleLinearVelocity) }
    if (!!baseMetrics.driveDuration && !isNaN(baseMetrics.driveDuration) && baseMetrics.driveDuration > 0) { _driveDuration.push(baseMetrics.driveDuration) }
    if (!!baseMetrics.driveLength && !isNaN(baseMetrics.driveLength) && baseMetrics.driveLength > 0) { _driveLength.push(baseMetrics.driveLength) }
    if (!!baseMetrics.recoveryDuration && !isNaN(baseMetrics.recoveryDuration) && baseMetrics.recoveryDuration > 0) { _recoveryDuration.push(baseMetrics.recoveryDuration) }
    if (!!baseMetrics.cycleStrokeRate && !isNaN(baseMetrics.cycleStrokeRate) && baseMetrics.cycleStrokeRate > 0) { _strokerate.push(baseMetrics.cycleStrokeRate) }
    if (!!baseMetrics.cycleDistance && !isNaN(baseMetrics.cycleDistance) && baseMetrics.cycleDistance > 0) { _strokedistance.push(baseMetrics.cycleDistance) }
    if (!!baseMetrics.totalCaloriesPerHour && !isNaN(baseMetrics.totalCaloriesPerHour) && baseMetrics.totalCaloriesPerHour > 0) { _caloriesPerHour.push(baseMetrics.totalCaloriesPerHour) }
    if (!!baseMetrics.dragFactor && !isNaN(baseMetrics.dragFactor) && baseMetrics.dragFactor > 0) { _dragFactor.push(baseMetrics.dragFactor) }
  }

  /**
   * @description Precisely calculates the end of a workout segment after the sessionManager
   * concludes it has passed the workoutSegment's boundary
   */
  function interpolateEnd (prevMetrics: BaseMetrics, currMetrics: BaseMetrics): ProjectedMetrics {
    // The metricsContext must be copied as well, as its flags are changed below and prevMetrics may already have been sent
    const projectedMetrics: ProjectedMetrics = { ...prevMetrics, metricsContext: { ...prevMetrics.metricsContext }, modified: false }
    switch (true) {
      case (_type === 'distance' && _endLinearDistance > 0 && currMetrics.totalLinearDistance > _endLinearDistance):
        // We are in a distance based interval, and overshot the targetDistance
        projectedMetrics.totalMovingTime = interpolatedTime(prevMetrics, currMetrics, _endLinearDistance)
        projectedMetrics.totalLinearDistance = _endLinearDistance
        projectedMetrics.totalCalories = interpolatedCaloriesFromTime(prevMetrics, currMetrics, projectedMetrics.totalMovingTime)
        projectedMetrics.modified = true
        break
      case (_type === 'time' && _endMovingTime > 0 && currMetrics.totalMovingTime > _endMovingTime):
        // We are in a time based interval, and overshot the targetTime
        projectedMetrics.totalLinearDistance = interpolatedDistance(prevMetrics, currMetrics, _endMovingTime)
        projectedMetrics.totalMovingTime = _endMovingTime
        projectedMetrics.totalCalories = interpolatedCaloriesFromTime(prevMetrics, currMetrics, _endMovingTime)
        projectedMetrics.modified = true
        break
      case (_type === 'calories' && _endCalories > 0 && currMetrics.totalCalories > _endCalories):
        // We are in a calorie based interval, and overshot the targetCalories
        projectedMetrics.totalCalories = _endCalories
        projectedMetrics.totalMovingTime = interpolatedTimeFromCalories(prevMetrics, currMetrics, _endCalories)
        projectedMetrics.totalLinearDistance = interpolatedDistance(prevMetrics, currMetrics, projectedMetrics.totalMovingTime)
        projectedMetrics.modified = true
        break
      default:
        // Nothing to do
    }
    projectedMetrics.timestamp = new Date(currMetrics.timestamp.getTime() - ((currMetrics.totalMovingTime - projectedMetrics.totalMovingTime) * 1000))
    // Prevent the edge case where we trigger two strokes at milliseconds apart when using the interpolation function
    projectedMetrics.metricsContext.isDriveStart = false
    projectedMetrics.metricsContext.isRecoveryStart = false
    projectedMetrics.metricsContext.isSessionStart = false
    projectedMetrics.metricsContext.isIntervalEnd = false
    projectedMetrics.metricsContext.isSplitEnd = false
    projectedMetrics.metricsContext.isPauseStart = false
    projectedMetrics.metricsContext.isPauseEnd = false
    projectedMetrics.metricsContext.isSessionStop = false
    return projectedMetrics
  }

  /**
   * @description Precisely calculates the end time of a workout segment based on a target distance
   * @see {@link https://en.wikipedia.org/wiki/Linear_interpolation}
   * @returns {float} the exact time where the distance barrier was crossed
   */
  function interpolatedTime (prevMetrics: BaseMetrics, currMetrics: BaseMetrics, targetDistance: number): number {
    const distanceDelta: number = currMetrics.totalLinearDistance - prevMetrics.totalLinearDistance
    if (prevMetrics.totalLinearDistance < targetDistance && targetDistance < currMetrics.totalLinearDistance && distanceDelta !== 0) {
      return (prevMetrics.totalMovingTime + ((currMetrics.totalMovingTime - prevMetrics.totalMovingTime) * ((targetDistance - prevMetrics.totalLinearDistance) / distanceDelta)))
    } else {
      return currMetrics.totalMovingTime
    }
  }

  /**
   * @description Precisely calculates the end distance of a workout segment based on a target time
   * @see {@link https://en.wikipedia.org/wiki/Linear_interpolation}
   * @returns {float} the exact distance where the time barrier was crossed
   */
  function interpolatedDistance (prevMetrics: BaseMetrics, currMetrics: BaseMetrics, targetTime: number): number {
    const timeDelta: number = currMetrics.totalMovingTime - prevMetrics.totalMovingTime
    if (prevMetrics.totalMovingTime < targetTime && targetTime < currMetrics.totalMovingTime && timeDelta !== 0) {
      return (prevMetrics.totalLinearDistance + ((currMetrics.totalLinearDistance - prevMetrics.totalLinearDistance) * ((targetTime - prevMetrics.totalMovingTime) / timeDelta)))
    } else {
      return currMetrics.totalLinearDistance
    }
  }

  /**
   * @description Precisely calculates the end time of a workout segment based on target calories
   * @see {@link https://en.wikipedia.org/wiki/Linear_interpolation}
   * @returns {float} the exact time where the calorie barrier was crossed
   */
  function interpolatedTimeFromCalories (prevMetrics: BaseMetrics, currMetrics: BaseMetrics, targetCalories: number): number {
    const caloriesDelta: number = currMetrics.totalCalories - prevMetrics.totalCalories
    if (prevMetrics.totalCalories < targetCalories && targetCalories < currMetrics.totalCalories && caloriesDelta !== 0) {
      return (prevMetrics.totalMovingTime + ((currMetrics.totalMovingTime - prevMetrics.totalMovingTime) * ((targetCalories - prevMetrics.totalCalories) / caloriesDelta)))
    } else {
      return currMetrics.totalMovingTime
    }
  }

  /**
   * @description Precisely calculates the end calories of a workout segment based on a target time
   * @see {@link https://en.wikipedia.org/wiki/Linear_interpolation}
   * @returns {float} the exact calories where the time barrier was crossed
   */
  function interpolatedCaloriesFromTime (prevMetrics: BaseMetrics, currMetrics: BaseMetrics, targetTime: number): number {
    const timeDelta: number = currMetrics.totalMovingTime - prevMetrics.totalMovingTime
    if (prevMetrics.totalMovingTime < targetTime && targetTime < currMetrics.totalMovingTime && timeDelta !== 0) {
      return (prevMetrics.totalCalories + ((currMetrics.totalCalories - prevMetrics.totalCalories) * ((targetTime - prevMetrics.totalMovingTime) / timeDelta)))
    } else {
      return currMetrics.totalCalories
    }
  }

  /**
   * @returns {object} all the workoutSegment metrics for the current workoutSegment
   */
  function metrics (baseMetrics: BaseMetrics): SegmentMetrics {
    return {
      number: _number,
      type: _type,
      ...(_totalNumberIntervals > 0 ? { numberOfIntervals: _totalNumberIntervals } : {}),
      numberOfStrokes: numberOfStrokes(baseMetrics),
      distance: {
        absoluteStart: _startLinearDistance,
        fromStart: distanceFromStart(baseMetrics),
        target: targetDistance(),
        toEnd: distanceToEnd(baseMetrics),
        projectedEnd: projectedEndDistance()
      },
      movingTime: {
        absoluteStart: _startMovingTime,
        sinceStart: movingTimeSinceStart(baseMetrics),
        target: targetTime(),
        toEnd: timeToEnd(baseMetrics),
        projectedEnd: projectedEndTime()
      },
      timeSpent: {
        total: totalTime(baseMetrics),
        moving: movingTimeSinceStart(baseMetrics),
        rest: Math.max(restTime(baseMetrics), 0)
      },
      linearVelocity: {
        average: averageLinearVelocity(baseMetrics),
        minimum: _linearVelocity.minimum(),
        maximum: _linearVelocity.maximum()
      },
      pace: {
        average: linearVelocityToPace(averageLinearVelocity(baseMetrics)),
        minimum: linearVelocityToPace(_linearVelocity.minimum()),
        maximum: linearVelocityToPace(_linearVelocity.maximum())
      },
      power: {
        average: _power.average(),
        minimum: _power.minimum(),
        maximum: _power.maximum()
      },
      averageForce: {
        average: _averageForce.average(),
        minimum: _averageForce.minimum(),
        maximum: _averageForce.maximum()
      },
      peakForce: {
        average: _peakForce.average(),
        minimum: _peakForce.minimum(),
        maximum: _peakForce.maximum()
      },
      peakForcePosition: {
        average: _peakForcePosition.average(),
        minimum: _peakForcePosition.minimum(),
        maximum: _peakForcePosition.maximum()
      },
      work: {
        absoluteStart: _startWork,
        sinceStart: Math.max(baseMetrics.totalWork - _startWork, 0)
      },
      calories: {
        absoluteStart: _startCalories,
        sinceStart: spentCalories(baseMetrics),
        target: targetCalories(),
        toEnd: caloriesToEnd(baseMetrics),
        totalSpent: spentCalories(baseMetrics),
        averagePerHour: _caloriesPerHour.average()
      },
      caloriesSpent: {
        total: totalCalories(baseMetrics),
        moving: spentCalories(baseMetrics),
        rest: restCalories(baseMetrics)
      },
      driveDuration: {
        average: _driveDuration.average(),
        minimum: _driveDuration.minimum(),
        maximum: _driveDuration.maximum()
      },
      driveLength: {
        average: _driveLength.average(),
        minimum: _driveLength.minimum(),
        maximum: _driveLength.maximum()
      },
      recoveryDuration: {
        average: _recoveryDuration.average(),
        minimum: _recoveryDuration.minimum(),
        maximum: _recoveryDuration.maximum()
      },
      strokeDistance: {
        average: _strokedistance.average(),
        minimum: _strokedistance.minimum(),
        maximum: _strokedistance.maximum()
      },
      strokerate: {
        average: _strokerate.average(),
        minimum: _strokerate.minimum(),
        maximum: _strokerate.maximum()
      },
      dragfactor: {
        average: _dragFactor.average(),
        minimum: _dragFactor.minimum(),
        maximum: _dragFactor.maximum()
      }
    }
  }

  /**
   * @returns {number} the number of strokes since the start of the segment
   */
  function numberOfStrokes (baseMetrics: BaseMetrics): number {
    if (!isNaN(_startStrokeNumber) && _startStrokeNumber >= 0 && !isNaN(baseMetrics.totalNumberOfStrokes) && baseMetrics.totalNumberOfStrokes > _startStrokeNumber) {
      return baseMetrics.totalNumberOfStrokes - _startStrokeNumber
    } else {
      return 0
    }
  }

  /**
   * @returns {float} the distance from the start of the workoutsegment
   */
  function distanceFromStart (baseMetrics: BaseMetrics): number {
    if (!isNaN(_startLinearDistance) && _startLinearDistance >= 0 && !isNaN(baseMetrics.totalLinearDistance) && baseMetrics.totalLinearDistance > _startLinearDistance) {
      return baseMetrics.totalLinearDistance - _startLinearDistance
    } else {
      return 0
    }
  }

  /**
   * @returns {float} the target distance from the workout plan (only if type === 'distance'), otherwise undefined
   */
  function targetDistance (): number | undefined {
    if (_type === 'distance' && _endLinearDistance > 0) {
      return _targetDistance
    } else {
      return undefined
    }
  }

  /**
   * @returns {float} the remaining distance to the end of the workoutsegment, or undefined
   */
  function distanceToEnd (baseMetrics: BaseMetrics): number | undefined {
    if (_type === 'distance' && _endLinearDistance > 0) {
      // We have set a distance boundary
      return _endLinearDistance - baseMetrics.totalLinearDistance
    } else {
      return undefined
    }
  }

  /**
   * @returns {float} the projected distance at the end of the workoutsegment (if type !== 'distance'), or undefined
   */
  function projectedEndDistance (): number | undefined {
    switch (true) {
      case (_type === 'distance' && _endLinearDistance > 0):
        return _targetDistance
      case (_type === 'time' && _endMovingTime > 0 && distanceOverTime.reliable()):
        // We are in a time based interval, so we need to project
        return (distanceOverTime.projectX(_endMovingTime) - _startLinearDistance)
      case (_type === 'calories' && _endCalories > 0 && distanceOverTime.reliable() && caloriesOverTime.reliable()):
        return (distanceOverTime.projectX(caloriesOverTime.projectY(_endCalories)) - _startLinearDistance)
      default:
        return undefined
    }
  }

  /**
   * @returns {float} the moving time since the start of the workoutsegment
   */
  function movingTimeSinceStart (baseMetrics: BaseMetrics): number {
    if (!isNaN(_startMovingTime) && _startMovingTime >= 0 && !isNaN(baseMetrics.totalMovingTime) && baseMetrics.totalMovingTime > _startMovingTime) {
      return Math.max(baseMetrics.totalMovingTime - _startMovingTime, 0)
    } else {
      return 0
    }
  }

  /**
   * @returns {float} the target time for this workoutsegment from the workout plan (only if type === 'time')
   */
  function targetTime (): number | undefined {
    if (_type === 'time' && _endMovingTime > 0) {
      // We have a distance boundary
      return _targetTime
    } else {
      return undefined
    }
  }

  /**
   * @returns {float} the remaining time to the end of the workoutsegment, or undefined
   */
  function timeToEnd (baseMetrics: BaseMetrics): number | undefined {
    if ((_type === 'time' || _type === 'rest') && _endMovingTime > 0) {
      // We are in a time based interval
      return _endMovingTime - baseMetrics.totalMovingTime
    } else {
      return undefined
    }
  }

  /**
   * @returns {float} the projected time to the end of the workoutsegment (if type !== 'time'), or undefined
   */
  function projectedEndTime (): number | undefined {
    switch (true) {
      case (_type === 'distance' && _endLinearDistance > 0 && distanceOverTime.reliable()):
        // We are in a distance based interval, so we need to project
        return (distanceOverTime.projectY(_endLinearDistance) - _startMovingTime)
      case (_type === 'time' && _endMovingTime > 0):
        return _targetTime
      case (_type === 'calories' && _endCalories > 0 && caloriesOverTime.reliable()):
        return (caloriesOverTime.projectY(_endCalories) - _startMovingTime)
      default:
        return undefined
    }
  }

  /**
   * @returns {float} the total elapsed time (moving + rest) since the start of the workoutsegment
   */
  function totalTime (baseMetrics: BaseMetrics): number {
    if (_startTimestamp !== undefined && baseMetrics.timestamp >= _startTimestamp) {
      return Math.max(movingTimeSinceStart(baseMetrics), (baseMetrics.timestamp.getTime() - _startTimestamp.getTime()) / 1000)
    } else {
      return Math.max(movingTimeSinceStart(baseMetrics), 0)
    }
  }

  /**
   * @returns {float} the time spent not moving since the start of the workoutsegment
   */
  function restTime (baseMetrics: BaseMetrics): number {
    if (!isNaN(_startMovingTime) && _startTimestamp !== undefined && !isNaN(baseMetrics.totalMovingTime) && baseMetrics.timestamp > _startTimestamp) {
      return (Math.max(baseMetrics.timestamp.getTime() - _startTimestamp.getTime(), 0) / 1000) - Math.max(baseMetrics.totalMovingTime - _startMovingTime, 0)
    } else {
      return 0
    }
  }

  /**
   * @returns {float} average linear velocity since the start of the workoutsegment
   */
  function averageLinearVelocity (baseMetrics: BaseMetrics): number {
    const movingTime: number = movingTimeSinceStart(baseMetrics)
    if (movingTime > 0) {
      return Math.max(distanceFromStart(baseMetrics) / movingTime, 0)
    } else {
      return (_linearVelocity.average() > 0 ? _linearVelocity.average() : undefined)
    }
  }

  /**
   * @param linear velocity in m/s
   * @returns {float} pace per 500 meters in seconds, or Infinity when velocity is zero
   */
  function linearVelocityToPace (linearVel: number): number {
    if (!isNaN(linearVel) && linearVel > 0) {
      return (500.0 / linearVel)
    } else {
      return Infinity
    }
  }

  /**
   * @returns {float} the target calories for this workoutsegment from the workout plan (only if type === 'calories')
   */
  function targetCalories (): number | undefined {
    if (_type === 'calories' && _endCalories > 0) {
      return _targetCalories
    } else {
      return undefined
    }
  }

  /**
   * @returns {float} the calories spent moving since the start of the workoutsegment (active calories only)
   */
  function spentCalories (baseMetrics: BaseMetrics): number {
    if (!isNaN(_startCalories) && _startCalories >= 0 && !isNaN(baseMetrics.totalCalories) && baseMetrics.totalCalories > _startCalories) {
      return baseMetrics.totalCalories - _startCalories
    } else {
      return 0
    }
  }

  /**
   * @returns {float} the remaining calories to the end of the workoutsegment, or undefined
   */
  function caloriesToEnd (baseMetrics: BaseMetrics): number | undefined {
    if (_type === 'calories' && _endCalories > 0) {
      return _endCalories - baseMetrics.totalCalories
    } else {
      return undefined
    }
  }

  /**
   * @returns {float} the total calories since the start (active + rest) of the workoutSegment
   */
  function totalCalories (baseMetrics: BaseMetrics): number {
    return spentCalories(baseMetrics) + restCalories(baseMetrics)
  }

  /**
   * @returns {float} the rest calories since the start of the workoutSegment
   * Based on crude Basal Metabolic Rates, see https://my.clevelandclinic.org/health/body/basal-metabolic-rate-bmr
   */
  function restCalories (baseMetrics: BaseMetrics): number {
    if (config.userSettings.sex === 'male') {
      return 0.0196296296296296 * restTime(baseMetrics)
    } else {
      return 0.0163194444444444 * restTime(baseMetrics)
    }
  }

  /**
   * @description Resets the metrics of the segment; called after setting a new target
   */
  function resetSegmentMetrics (): void {
    _linearVelocity.reset()
    _strokerate.reset()
    _driveLength.reset()
    _driveDuration.reset()
    _recoveryDuration.reset()
    _strokedistance.reset()
    _caloriesPerHour.reset()
    _averageForce.reset()
    _peakForce.reset()
    _peakForcePosition.reset()
    _power.reset()
    _dragFactor.reset()
    _type = 'justrow'
    _startTimestamp = undefined
    _startMovingTime = 0
    _startLinearDistance = 0
    _startStrokeNumber = 0
    _startWork = 0
    _startCalories = 0
    _targetTime = 0
    _targetDistance = 0
    _endMovingTime = 0
    _endLinearDistance = 0
    _split = {
      type: 'justrow',
      targetDistance: 0,
      targetTime: 0,
      targetCalories: 0
    }
  }

  /**
   * @description Resets all data from a workoutsegment, including the regressors used for projections
   */
  function reset (): void {
    resetSegmentMetrics()
    distanceOverTime.reset()
    caloriesOverTime.reset()
  }

  return {
    setStart,
    setStartTimestamp,
    getStartTimestamp,
    summarize,
    setEnd,
    isEndReached,
    interpolateEnd,
    metrics,
    movingTimeSinceStart,
    timeToEnd,
    type,
    push,
    getSplit,
    remainder,
    reset
  }
}
