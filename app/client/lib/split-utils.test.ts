/*
  Open Rowing Monitor, https://github.com/JaapvanEkris/openrowingmonitor
*/
import { test, expect, describe } from 'vitest'

import { splitBarData, trackSplits } from './split-utils'
import type { IntervalData, RowingMetrics, SplitHistory } from '../store/types'

interface Position { distance: number, time: number }
interface Target { type: string, target?: number }

const START: Position = { distance: 0, time: 0 }
const at = (distance: number, time: number): Position => ({ distance, time })

function segment ({ type, target }: Target, start: Position, now: Position): IntervalData {
  const distance = now.distance - start.distance
  const time = now.time - start.time
  // For simplicity, these tests burn 1 kCal per 20 meters
  const calories = distance / 20
  return {
    type,
    distance: { absoluteStart: start.distance, fromStart: distance, ...(type === 'distance' ? { target } : {}), toEnd: (type === 'distance' ? target! - distance : undefined) as number },
    movingTime: { absoluteStart: start.time, sinceStart: time, ...(type === 'time' ? { target } : {}), toEnd: (type === 'time' ? target! - time : undefined) as number },
    calories: { sinceStart: calories, ...(type === 'calories' ? { target } : {}), toEnd: (type === 'calories' ? target! - calories : undefined) as number }
  }
}

interface MessageOptions {
  number?: number
  start?: Position
  state?: string
  step?: number
  intervals?: number
  intervalStart?: Position
  isUnplannedPause?: boolean
}

function message (interval: Target, split: Target, now: Position, options: MessageOptions = {}): RowingMetrics {
  const { number = 0, start = START, state = 'Rowing', step = 0, intervals = 1, intervalStart = START, isUnplannedPause = false } = options
  return {
    sessionState: state,
    metricsContext: { isUnplannedPause },
    interval: { ...segment(interval, intervalStart, now), workoutStepNumber: step },
    workout: { ...segment(interval, START, now), numberOfIntervals: intervals },
    split: { ...segment(split, start, now), number }
  } as RowingMetrics
}

const play = (messages: RowingMetrics[], history: SplitHistory = { finished: [] }) => messages.reduce(trackSplits, history)
const bar = (messages: RowingMetrics[]) => splitBarData(messages[messages.length - 1], play(messages))

const M2000 = { type: 'distance', target: 2000 }
const M500 = { type: 'distance', target: 500 }

describe('a distance workout with distance splits', () => {
  const messages = [
    message(M2000, M500, START, { state: 'WaitingForStart' }),
    message(M2000, M500, at(499, 124.5)),
    message(M2000, M500, at(502, 125.3), { number: 1, start: at(500, 124.8) }),
    message(M2000, M500, at(1180, 296), { number: 2, start: at(1000, 250) })
  ]

  test('should show the workout before the first stroke', () => {
    expect(bar(messages.slice(0, 1))).toEqual({ older: [], lastPace: undefined, restAfterLast: false, current: { progress: 0, label: '500 m left', isPaused: false }, upcoming: 3 })
  })

  test('should derive the finished splits from the start of the next split', () => {
    expect(play(messages).finished).toEqual([
      { type: 'work', distance: 500, movingTime: 124.8 },
      { type: 'work', distance: 500, movingTime: 250 - 124.8 }
    ])
  })

  test('should show the last pace, what is left of the current split and the number of splits to come', () => {
    expect(bar(messages)).toEqual({ older: ['work'], lastPace: '2:05.2', restAfterLast: false, current: { progress: 0.36, label: '320 m left', isPaused: false }, upcoming: 1 })
  })

  test('should not add splits when messages are repeated', () => {
    const repeated = messages.flatMap((m) => [m, m, m])
    expect(play(repeated)).toEqual(play(messages))
  })

  test('should close the last split once when the session stops', () => {
    const stopped = message(M2000, M500, at(2000, 498), { number: 3, start: at(1500, 374), state: 'Stopped' })
    const all = [...messages, message(M2000, M500, at(1510, 376), { number: 3, start: at(1500, 374) }), stopped, stopped]
    expect(play(all).finished).toHaveLength(4)
    expect(bar(all)).toEqual({ older: ['work', 'work', 'work'], lastPace: '2:04.0', restAfterLast: false, current: undefined, upcoming: 0 })
  })

  test('should start over with a new session after the previous one stopped', () => {
    const stopped = message(M2000, M500, at(400, 100), { state: 'Stopped' })
    expect(play([stopped, message(M2000, M500, START, { state: 'WaitingForStart' })]).finished).toEqual([])
  })

  test('should not add a split twice when another session has already stopped too', () => {
    const stopped = message(M2000, M500, at(400, 100), { state: 'Stopped' })
    const other = message(M2000, M500, at(900, 225), { number: 1, start: at(500, 125), state: 'Stopped' })
    expect(play([stopped, other]).finished).toEqual([{ type: 'work', distance: 400, movingTime: 100 }])
  })

  test('should forget the splits after a reset, when the server sends no split', () => {
    const withoutSplit = { ...messages[3], split: undefined }
    expect(play([...messages, withoutSplit]).finished).toEqual([])
    expect(bar([...messages, withoutSplit])).toBeUndefined()
  })

  test('should start over when a new workout is set while paused', () => {
    const newWorkout = message({ type: 'distance', target: 1000 }, { type: 'distance', target: 250 }, at(1200, 300), { start: at(1200, 300), intervalStart: at(1200, 300), state: 'Paused' })
    expect(play([...messages, newWorkout]).finished).toEqual([])
    expect(bar([...messages, newWorkout])?.upcoming).toBe(3)
  })

  test('should use the new split size when the workout is changed before the first stroke', () => {
    const larger = message(M2000, { type: 'distance', target: 1000 }, START, { state: 'WaitingForStart' })
    expect(bar([larger, messages[0]])?.upcoming).toBe(3)
  })

  test('should start with the current split when the page is opened during a session', () => {
    expect(bar(messages.slice(3))).toMatchObject({ older: [], lastPace: undefined, current: { label: '320 m left' }, upcoming: 1 })
  })
})

describe('splits that do not fit the workout exactly', () => {
  test('should count down to the end of the workout in a shorter last split', () => {
    const last = message({ type: 'distance', target: 1800 }, M500, at(1650, 412), { number: 3, start: at(1500, 375) })
    expect(bar([last])?.current).toEqual({ progress: 0.5, label: '150 m left', isPaused: false })
    expect(bar([last])?.upcoming).toBe(0)
  })

  test('should not count an extra split because of a rounding error', () => {
    const first = message(M2000, M500, at(0.0000001, 0.1))
    expect(bar([first])?.upcoming).toBe(3)
  })
})

describe('splits in another unit than the workout', () => {
  test.each([
    ['time', { type: 'time', target: 1800 }],
    ['calories', { type: 'calories', target: 100 }]
  ])('should not know the number of distance splits to come in a %s workout', (_name, interval) => {
    expect(bar([message(interval, M500, at(180, 45))])).toMatchObject({ current: { label: '320 m left' }, upcoming: null })
  })

  test('should show the time or calories left for such splits', () => {
    expect(bar([message(M2000, { type: 'time', target: 120 }, at(180, 45))])?.current).toEqual({ progress: 0.375, label: '1:15 left', isPaused: false })
    expect(bar([message(M2000, { type: 'calories', target: 25 }, at(180, 45))])?.current?.label).toBe('16 kcal left')
  })
})

describe('pauses', () => {
  const REST = { type: 'rest' }
  const rowed = [message(M2000, M500, at(400, 100)), message(M2000, M500, at(1190, 298), { number: 2, start: at(1000, 250) })]
  const paused = message(M2000, REST, at(1215, 306), { number: 3, start: at(1215, 306), state: 'Paused', isUnplannedPause: true })
  const resumed = message(M2000, { type: 'distance', target: 285 }, at(1300, 327), { number: 4, start: at(1215, 306) })

  test('should make the part before an unplanned pause the last split, and not the pause itself', () => {
    expect(bar([...rowed, paused])).toMatchObject({ lastPace: '2:10.2', restAfterLast: false, current: { label: 'Paused', isPaused: true } })
  })

  test('should mark the pause after the last split when rowing again', () => {
    expect(bar([...rowed, paused, resumed])).toMatchObject({ lastPace: '2:10.2', restAfterLast: true, current: { label: '200 m left' }, upcoming: 1 })
  })

  test('should keep using the full split size after the pause', () => {
    expect(play([...rowed, paused, resumed]).splitSize).toBe(500)
  })

  test('should skip the empty split that remains when the flywheel stopped unexpectedly', () => {
    const empty = message(M2000, M500, at(1200, 300), { number: 3, start: at(1200, 300), state: 'Paused', isUnplannedPause: true })
    const next = message(M2000, M500, at(1210, 303), { number: 4, start: at(1200, 300) })
    expect(play([...rowed, empty, next]).finished.map((split) => split.distance)).toEqual([1000, 200])
  })

  test('should name a rest from the workout plan differently', () => {
    const rest = message({ type: 'rest' }, REST, at(500, 125), { number: 1, start: at(500, 125), state: 'Paused', step: 1, intervals: 3 })
    expect(bar([message(M500, M500, at(400, 100), { intervals: 3 }), rest])).toMatchObject({ lastPace: '2:05.0', current: { label: 'Rest', isPaused: true }, upcoming: null })
  })
})

describe('workouts with several intervals', () => {
  test('should only know the splits to come in the last interval', () => {
    const interval = { intervals: 3, start: at(1000, 250), intervalStart: at(1000, 250) }
    expect(bar([message(M2000, M500, at(1100, 275), { ...interval, step: 1 })])?.upcoming).toBeNull()
    expect(bar([message(M2000, M500, at(1100, 275), { ...interval, step: 2 })])?.upcoming).toBe(3)
  })

  test('should use the split size of each interval', () => {
    const next = message(M2000, { type: 'distance', target: 250 }, at(2100, 525), { number: 4, start: at(2000, 500), intervalStart: at(2000, 500), step: 1, intervals: 2 })
    expect(bar([message(M2000, M500, at(100, 25), { intervals: 2 }), next])?.upcoming).toBe(7)
  })
})

describe('workouts without splits', () => {
  const JUSTROW = { type: 'justrow' }

  test('should show nothing in a Just Row, also after a pause', () => {
    const row = message(JUSTROW, JUSTROW, at(400, 100))
    const pause = message(JUSTROW, { type: 'rest' }, at(410, 103), { number: 1, start: at(410, 103), state: 'Paused', isUnplannedPause: true })
    expect(bar([row])).toBeUndefined()
    expect(bar([row, pause])).toBeUndefined()
  })

  test('should show nothing when a single split covers the workout, also after a pause', () => {
    const row = message(M2000, M2000, at(400, 100))
    const resumed = message(M2000, { type: 'distance', target: 1590 }, at(500, 125), { number: 2, start: at(410, 103) })
    expect(bar([row])).toBeUndefined()
    expect(bar([row, resumed])).toBeUndefined()
    expect(bar([message(M500, M500, at(100, 25))])).toBeUndefined()
  })
})
