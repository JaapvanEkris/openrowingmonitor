/*
  Open Rowing Monitor, https://github.com/JaapvanEkris/openrowingmonitor

  Utility functions for the split bar: keeping track of the finished splits, and working out what the bar shows
*/

import { secondsToTimeString } from './helper'
import type { FinishedSplit, IntervalData, RowingMetrics, SplitHistory } from '../store/types'

export interface SplitBarData {
  // the finished splits before the last work split, oldest first
  older: ('work' | 'rest')[]
  // the average pace of the last finished work split
  lastPace?: string
  // true when there was a rest (or an unplanned pause) between the last work split and the current split
  restAfterLast: boolean
  // absent once the session has stopped
  current?: { progress: number, label: string, isPaused: boolean }
  // the number of splits after the current one, null if that can't be known
  upcoming: number | null
}

// Shown while retiling without a workout, as the bar takes up space that the tiles have to share
export const EXAMPLE_SPLITS: SplitBarData = {
  older: ['work', 'work'],
  lastPace: '2:00.0',
  restAfterLast: false,
  current: { progress: 0.4, label: 'Example', isPaused: false },
  upcoming: 2
}

/**
 * Updates the list of finished splits with a new metrics message.
 * The server doesn't send a message for every split end, and it repeats messages (including their metricsContext flags).
 * So this compares split numbers and starting points, where the start of a split is the exact end of the previous one.
 * @param history What was known before this message
 * @param metrics The metrics as received from the server
 * @returns The updated history
 */
export function trackSplits (history: SplitHistory, metrics: RowingMetrics): SplitHistory {
  const { split, interval, sessionState } = metrics
  if (!split) { return { finished: [] } }

  const isStopped = sessionState === 'Stopped'
  const current = {
    number: split.number ?? 0,
    type: split.type,
    startDistance: split.distance.absoluteStart ?? 0,
    startTime: split.movingTime.absoluteStart ?? 0,
    target: segmentProgress(split)?.target ?? 0
  }
  const step = interval?.workoutStepNumber ?? 0
  const previous = history.current

  if (previous === undefined || isNewSession(history, current, isStopped)) {
    return closeWhenStopped({ finished: [], current, step, ...splitPlan(current) }, metrics)
  }

  if (previous.number === current.number) { return closeWhenStopped(history, metrics) }

  return closeWhenStopped({
    finished: addSplit(history.finished, {
      type: previous.type === 'rest' ? 'rest' : 'work',
      distance: current.startDistance - previous.startDistance,
      movingTime: current.startTime - previous.startTime
    }),
    current,
    step,
    // After an unplanned pause the target of a split is only the remainder, so we hold on to the full size
    ...(step === history.step && (history.splitSize ?? 0) >= current.target ? { splitType: history.splitType, splitSize: history.splitSize } : splitPlan(current))
  }, metrics)
}

/**
 * Works out what the split bar shows.
 * @returns undefined when there are no splits to show: in a Just Row, or when a single split covers the entire workout
 */
export function splitBarData (metrics: RowingMetrics, history: SplitHistory): SplitBarData | undefined {
  if (!metrics.split || !metrics.interval || !history.current || !hasSplits(metrics, history)) { return undefined }

  const types = history.finished.map((split) => split.type)
  const lastWork = types.lastIndexOf('work')
  return {
    older: types.slice(0, Math.max(lastWork, 0)),
    lastPace: lastWork >= 0 ? formatPace(history.finished[lastWork]) : undefined,
    restAfterLast: lastWork >= 0 && lastWork < types.length - 1,
    current: history.isClosed ? undefined : currentSplit(metrics),
    upcoming: history.isClosed ? 0 : upcomingSplits(metrics, history)
  }
}

// Decided on the workout plan instead of the splits so far, as an unplanned pause always creates extra splits
function hasSplits ({ interval, workout }: RowingMetrics, history: SplitHistory): boolean {
  if ((workout?.numberOfIntervals ?? 1) > 1) { return true }
  const splitSize = history.splitSize ?? 0
  return splitSize > 0 && !(interval.type === history.splitType && splitSize >= (segmentProgress(interval)?.target ?? 0))
}

// The last split of an interval can be cut short by the end of that interval, but it does keep its full target
function splitToEnd ({ split, interval }: RowingMetrics): number {
  const toEnd = (split && segmentProgress(split)?.toEnd) ?? 0
  const intervalToEnd = split?.type === interval.type ? segmentProgress(interval)?.toEnd : undefined
  return Math.max(Math.min(toEnd, intervalToEnd ?? Infinity), 0)
}

function currentSplit (metrics: RowingMetrics): SplitBarData['current'] {
  const split = metrics.split as IntervalData
  const done = segmentProgress(split)?.done ?? 0
  const toEnd = splitToEnd(metrics)
  const isPaused = split.type === 'rest' || metrics.sessionState === 'Paused'
  return {
    progress: done + toEnd > 0 ? done / (done + toEnd) : 0,
    label: isPaused ? (metrics.metricsContext?.isUnplannedPause ? 'Paused' : 'Rest') : formatToEnd(split.type, toEnd),
    isPaused
  }
}

// We don't know the next intervals of a workout plan, and can't tell how many splits of another type fit in this one
function upcomingSplits (metrics: RowingMetrics, history: SplitHistory): number | null {
  const { interval, workout } = metrics
  const isLastInterval = (interval.workoutStepNumber ?? 0) + 1 >= (workout?.numberOfIntervals ?? 1)
  if (!isLastInterval || interval.type !== history.splitType || !history.splitSize) { return null }
  const toEnd = (segmentProgress(interval)?.toEnd ?? 0) - splitToEnd(metrics)
  // The margin prevents a rounding error in the distance from showing up as an extra split
  return Math.max(Math.ceil(toEnd / history.splitSize - 0.001), 0)
}

// The part of a split or interval that is done and still to do, in the unit of its target. Undefined if it has no target
function segmentProgress (segment: IntervalData): { done: number, toEnd: number, target: number } | undefined {
  switch (segment.type) {
    case 'distance':
      return { done: segment.distance.fromStart, toEnd: segment.distance.toEnd, target: segment.distance.target ?? 0 }
    case 'time':
      return { done: segment.movingTime.sinceStart, toEnd: segment.movingTime.toEnd, target: segment.movingTime.target ?? 0 }
    case 'calories':
      return { done: segment.calories?.sinceStart ?? 0, toEnd: segment.calories?.toEnd ?? 0, target: segment.calories?.target ?? 0 }
    default:
      return undefined
  }
}

function splitPlan (split: { type: string, target: number }) {
  return split.target > 0 ? { splitType: split.type, splitSize: split.target } : {}
}

function isNewSession (history: SplitHistory, current: NonNullable<SplitHistory['current']>, isStopped: boolean): boolean {
  const previous = history.current
  if (!previous || current.number < previous.number) { return true }
  if (history.isClosed && (!isStopped || current.number !== previous.number)) { return true }
  // Within a split these never change, so the split belongs to another workout
  return current.number === previous.number && (current.startTime !== previous.startTime ||
    current.startDistance !== previous.startDistance || current.type !== previous.type || current.target !== previous.target)
}

// The last split isn't followed by another one, so it ends when the session stops
function closeWhenStopped (history: SplitHistory, metrics: RowingMetrics): SplitHistory {
  const { split, sessionState } = metrics
  if (sessionState !== 'Stopped' || history.isClosed || !split) { return history }
  return {
    ...history,
    finished: addSplit(history.finished, { type: split.type === 'rest' ? 'rest' : 'work', distance: split.distance.fromStart, movingTime: split.movingTime.sinceStart }),
    isClosed: true
  }
}

// A pause can leave a work split without any distance, that isn't worth showing
function addSplit (finished: FinishedSplit[], split: FinishedSplit): FinishedSplit[] {
  return split.type === 'work' && split.distance <= 0 ? finished : [...finished, split]
}

function formatToEnd (type: string, toEnd: number): string {
  switch (type) {
    case 'distance':
      return `${Math.round(toEnd)} m left`
    case 'time':
      return `${secondsToTimeString(toEnd)} left`
    case 'calories':
      return `${Math.round(toEnd)} kcal left`
    default:
      return ''
  }
}

// Pace per 500 meters in tenths of a second, as whole seconds hide most differences between splits
function formatPace ({ distance, movingTime }: FinishedSplit): string {
  const tenths = Math.round(5000 * movingTime / distance)
  return `${Math.floor(tenths / 600)}:${((tenths % 600) / 10).toFixed(1).padStart(4, '0')}`
}
