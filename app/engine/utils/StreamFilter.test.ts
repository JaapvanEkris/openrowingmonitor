'use strict'
/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file This test is a test of StreamFilter, which keeps the last maxLength values of a stream and gives their median. RowingStatistics.js uses
 * it with windows of numOfPhasesForAveragingScreenData and half of that, and with undefined as the default value.
 *
 * The tests, in order of appearance:
 * - Init_01 and _02: Behaviour at initialisation, with a default value and with undefined as default value
 * - Median_01 to _06: The median of one, two and three values, despite their order, of equal values and of negative values
 * - Raw_01: raw() gives the last value, not the median
 * - Input_01 and _02: undefined, NaN and infinite values are skipped
 * - Window_01 to _07: The window pushing out the oldest values, for windows of 1, 3 and 4, an unlimited window (0, NaN, negative and Infinity),
 *   and windows that aren't whole numbers, which are rounded
 * - Reset_01 and _02: Behaviour after reset(), and a filter that is reset in the middle of a stream compared with a new one
 * - STRESS_01: 100000 random values with outliers, undefined, NaN and infinite values, through windows of 1 to 12, checked after every push
 * - STRESS_02: An interval session of 2000 strokes with spikes, missing values and a reset at every rest, through windows of 6 and 3
 * - STRESS_03: Unlimited filters of 200000 increasing and 200000 decreasing values, and a window of 1000 over 20000 random values
 *
 * Test coverage:
 *  - Statement coverage: 100%
 *  - Branch coverge: 100%
 *  - Function coverage: 100%
 *  - Line coverage: 100%
 */
// @vitest-environment node
import { test, assert, describe } from 'vitest'
import { createStreamFilter, type StreamFilter } from './StreamFilter.ts'

describe('Initialisation of the StreamFilter object', () => {
  test('Init_01: clean() is the default value on an empty filter', () => {
    const datapoints = createStreamFilter(3, 5.5)
    testReliable(datapoints, false)
    testClean(datapoints, 5.5)
    testRaw(datapoints, 5.5)
  })

  // RowingStatistics.js creates its filters with undefined as default value
  test('Init_02: an empty filter with undefined as default value', () => {
    const datapoints = createStreamFilter(3, undefined)
    testReliable(datapoints, false)
    testClean(datapoints, undefined)
    testRaw(datapoints, undefined)
  })
})

describe('Median of the StreamFilter object', () => {
  test('Median_01: a single value is its own median', () => {
    const datapoints = createStreamFilter(3, 5.5)
    datapoints.push(9)
    testReliable(datapoints, true)
    testClean(datapoints, 9)
  })

  test('Median_02: the median of two values is their average', () => {
    const datapoints = createStreamFilter(3, 5.5)
    datapoints.push(9)
    datapoints.push(4)
    testReliable(datapoints, true)
    testClean(datapoints, 6.5)
  })

  test('Median_03: the median of three values is the middle one', () => {
    const datapoints = createStreamFilter(3, 5.5)
    datapoints.push(9)
    datapoints.push(4)
    datapoints.push(3)
    testReliable(datapoints, true)
    testClean(datapoints, 4)
  })

  test('Median_04: the median of three values is the middle one, despite their order', () => {
    const datapoints = createStreamFilter(3, 5.5)
    datapoints.push(4)
    datapoints.push(9)
    datapoints.push(3)
    testReliable(datapoints, true)
    testClean(datapoints, 4)
  })

  test('Median_05: equal values', () => {
    const datapoints = createStreamFilter(3, 5.5)
    testCleanAfterEveryPush(datapoints, [2, 2, 2, 5, 5], [2, 2, 2, 2, 5])
  })

  test('Median_06: negative values', () => {
    const datapoints = createStreamFilter(3, 5.5)
    testCleanAfterEveryPush(datapoints, [-5, -1, -3], [-5, -3, -3])
  })
})

describe('Raw value of the StreamFilter object', () => {
  test('Raw_01: raw() gives the last value pushed, not the median', () => {
    const datapoints = createStreamFilter(3, 5.5)
    datapoints.push(9)
    datapoints.push(4)
    datapoints.push(3)
    testRaw(datapoints, 3)
    testClean(datapoints, 4)
  })
})

describe('Input handling of the StreamFilter object', () => {
  test('Input_01: undefined and NaN are skipped', () => {
    const datapoints = createStreamFilter(3, 5.5)
    datapoints.push(undefined)
    datapoints.push(NaN)
    testReliable(datapoints, false)
    testClean(datapoints, 5.5)
    testRaw(datapoints, 5.5)

    datapoints.push(4)
    datapoints.push(undefined)
    datapoints.push(NaN)
    testReliable(datapoints, true)
    testClean(datapoints, 4)
    testRaw(datapoints, 4)
  })

  test('Input_02: infinite values are skipped', () => {
    const datapoints = createStreamFilter(2, 5.5)
    datapoints.push(Infinity)
    datapoints.push(-Infinity)
    testReliable(datapoints, false)
    testClean(datapoints, 5.5)
    testRaw(datapoints, 5.5)

    testCleanAfterEveryPush(datapoints, [1, Infinity, -Infinity, 3], [1, 1, 1, 2])
    testRaw(datapoints, 3)
  })
})

describe('Push out behaviour of the StreamFilter object', () => {
  test('Window_01: the oldest value is pushed out', () => {
    const datapoints = createStreamFilter(3, 5.5)
    datapoints.push(9)
    datapoints.push(4)
    datapoints.push(3)
    datapoints.push(1)
    testReliable(datapoints, true)
    testClean(datapoints, 3)
  })

  test('Window_02: a window of 1 gives the last value', () => {
    const datapoints = createStreamFilter(1, 5.5)
    testCleanAfterEveryPush(datapoints, [4, 7, 2], [4, 7, 2])
  })

  test('Window_03: a window of 3 sliding over ten values', () => {
    const datapoints = createStreamFilter(3, 5.5)
    testCleanAfterEveryPush(datapoints, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [1, 1.5, 2, 3, 4, 5, 6, 7, 8, 9])
  })

  test('Window_04: a window of 4 gives the average of the two middle values', () => {
    const datapoints = createStreamFilter(4, 5.5)
    testCleanAfterEveryPush(datapoints, [10, 1, 7, 3, 20, 2], [10, 5.5, 7, 5, 5, 5])
  })

  test('Window_05: a window of 0 keeps all values', () => {
    const datapoints = createStreamFilter(0, 5.5)
    testCleanAfterEveryPush(datapoints, [5, 1, 9, 3, 7], [5, 3, 5, 4, 5])
  })

  // A window length that isn't a positive number keeps all values, like 0. Infinity never wraps, so it keeps all values as well
  test('Window_06: windows of NaN, -2 and Infinity keep all values', () => {
    testCleanAfterEveryPush(createStreamFilter(NaN, 5.5), [5, 1, 9, 3, 7], [5, 3, 5, 4, 5])
    testCleanAfterEveryPush(createStreamFilter(-2, 5.5), [5, 1, 9, 3, 7], [5, 3, 5, 4, 5])
    testCleanAfterEveryPush(createStreamFilter(Infinity, 5.5), [5, 1, 9, 3, 7], [5, 3, 5, 4, 5])
  })

  test('Window_07: windows that are not whole numbers are rounded', () => {
    testCleanAfterEveryPush(createStreamFilter(2.5, 5.5), [1, 2, 3, 4, 5, 100, 100], [1, 1.5, 2, 3, 4, 5, 100])
    testCleanAfterEveryPush(createStreamFilter(1.5, 5.5), [1, 2, 3, 4], [1, 1.5, 2.5, 3.5])
    testCleanAfterEveryPush(createStreamFilter(0.4, 5.5), [5, 1, 9, 3, 7], [5, 3, 5, 4, 5])
  })
})

describe('Reset behaviour of the StreamFilter object', () => {
  test('Reset_01: after a reset the filter is empty', () => {
    const datapoints = createStreamFilter(3, 5.5)
    datapoints.push(9)
    datapoints.push(4)
    datapoints.push(3)
    datapoints.push(1)
    datapoints.reset()
    testReliable(datapoints, false)
    testClean(datapoints, 5.5)
    testRaw(datapoints, 5.5)
  })

  test('Reset_02: a filter reset in the middle of a stream behaves as a new one', () => {
    const datapoints = createStreamFilter(4, 5.5)
    const reference = createStreamFilter(4, 5.5)
    const values = [10, 1, 7, 3, 20, 2, 8, 5, 11, 6, 4]
    for (let index = 0; index < values.length; index++) {
      datapoints.push(values[index])
      if (index === 4) { datapoints.reset() }
      if (index > 4) {
        reference.push(values[index])
        testClean(datapoints, reference.clean())
        testRaw(datapoints, reference.raw())
      }
    }
    testReliable(datapoints, true)
  })
})

/**
 * Every push is checked against a reference median of the last values of the stream, kept in a sorted array. Both take the average of the two
 * middle values in the same order, so they have to agree exactly. A seed makes every run test the same stream
 */
describe('Stress test of the StreamFilter object in long streams', () => {
  // 5% of the values is an outlier of up to ten times the normal range, 2% undefined, 2% NaN, 1% Infinity and 1% -Infinity
  test('STRESS_01: 100000 random values with outliers, undefined, NaN and infinite values, through windows of 1 to 12', () => {
    const random: randomState = { seed: 20261215 }
    const values: Array<number | undefined> = []
    for (let index = 0; index < 100000; index++) {
      const draw = nextRandom(random)
      if (draw < 0.02) {
        values.push(undefined)
      } else if (draw < 0.04) {
        values.push(NaN)
      } else if (draw < 0.05) {
        values.push(Infinity)
      } else if (draw < 0.06) {
        values.push(-Infinity)
      } else if (draw < 0.11) {
        values.push(1000 * (nextRandom(random) - 0.5))
      } else {
        values.push(100 * (nextRandom(random) - 0.5))
      }
    }

    for (let windowLength = 1; windowLength <= 12; windowLength++) {
      testAgainstReference(createStreamFilter(windowLength, undefined), windowLength, values, [], `window ${windowLength}`)
    }
  }, 600000)

  /**
   * Cycle durations of 2.3 s with noise of +/- 0.05 s, as RowingStatistics.js pushes them once per stroke, with a reset at the rest after every
   * 400 strokes. A spike of 4.6 s (a missed catch) comes at every 37th stroke and at the 2nd stroke after the start and every reset, and every
   * 53rd stroke is undefined. Once a window holds three values its median rejects an isolated spike; at the 2nd stroke after a reset it is the
   * average of a normal stroke and the spike
   */
  test('STRESS_02: An interval session of 2000 strokes with spikes, missing values and resets, through windows of 6 and 3', () => {
    const random: randomState = { seed: 1203 }
    const values: Array<number | undefined> = []
    const resets: number[] = []
    for (let stroke = 1; stroke <= 2000; stroke++) {
      const noise = 0.1 * (nextRandom(random) - 0.5)
      if (stroke % 53 === 0) {
        values.push(undefined)
      } else if (stroke % 37 === 0 || stroke % 400 === 2) {
        values.push(4.6 + noise)
      } else {
        values.push(2.3 + noise)
      }
      if (stroke % 400 === 0) { resets.push(stroke - 1) }
    }

    const sixStrokeFilter = createStreamFilter(6, undefined)
    const threeStrokeFilter = createStreamFilter(3, undefined)
    testAgainstReference(sixStrokeFilter, 6, values, resets, 'window 6')
    testAgainstReference(threeStrokeFilter, 3, values, resets, 'window 3')
    testSpikeRejection(createStreamFilter(6, undefined), values, resets, 'window 6')
    testSpikeRejection(createStreamFilter(3, undefined), values, resets, 'window 3')
  }, 600000)

  // Sorted input is the worst case for the balance of the tree: an unbalanced tree would be a list of 200000 nodes, and overflow the stack
  test('STRESS_03: Unlimited filters of 200000 increasing and decreasing values, and a window of 1000 over 20000 random values', () => {
    const increasing = createStreamFilter(0, undefined)
    const decreasing = createStreamFilter(0, undefined)
    let mismatches = 0
    for (let value = 1; value <= 200000; value++) {
      increasing.push(value)
      decreasing.push(200001 - value)
      // The median of 1 to n, and of 200000 down to 200001 - n, is the middle of that range
      if (increasing.clean() !== (1 + value) / 2 || decreasing.clean() !== (200001 - value + 200000) / 2) { mismatches++ }
    }
    assert.strictEqual(mismatches, 0, 'Expected the median of the sorted streams to be the middle of the range after every push')
    testRaw(increasing, 200000)
    testRaw(decreasing, 1)

    const random: randomState = { seed: 42 }
    const values: Array<number | undefined> = []
    for (let index = 0; index < 20000; index++) {
      values.push(nextRandom(random))
    }
    testAgainstReference(createStreamFilter(1000, undefined), 1000, values, [], 'window 1000')
  }, 600000)
})

/**
 * @description Pushes the values one by one and checks clean() after every push
 */
function testCleanAfterEveryPush (series: Readonly<StreamFilter>, values: Readonly<number[]>, expectedValues: Readonly<number[]>): void {
  for (let index = 0; index < values.length; index++) {
    series.push(values[index])
    testClean(series, expectedValues[index])
  }
}

/**
 * @description Pushes the values one by one, resets the filter after the values at the positions in resets, and checks clean(), raw() and
 * reliable() after every push against the reference
 */
function testAgainstReference (series: Readonly<StreamFilter>, windowLength: number, values: Readonly<Array<number | undefined>>, resets: Readonly<number[]>, label: string): void {
  const reference: referenceWindow = { windowLength, values: [], sorted: [], raw: undefined }
  let mismatches = 0
  let firstMismatch = ''
  let resetIndex = 0
  for (let index = 0; index < values.length; index++) {
    series.push(values[index])
    pushReference(reference, values[index])
    const expectedClean = referenceMedian(reference)
    const isReliable = reference.values.length > 0
    if (series.clean() !== expectedClean || series.raw() !== reference.raw || series.reliable() !== isReliable) {
      if (mismatches === 0) { firstMismatch = `at value ${index}: clean ${series.clean()} instead of ${expectedClean}, raw ${series.raw()} instead of ${reference.raw}` }
      mismatches++
    }
    if (resetIndex < resets.length && resets[resetIndex] === index) {
      series.reset()
      reference.values = []
      reference.sorted = []
      reference.raw = undefined
      resetIndex++
    }
  }
  assert.strictEqual(mismatches, 0, `Expected the ${label} to agree with the reference after every push, first difference ${firstMismatch}`)
}

/**
 * @description Counts the strokes where clean() lies outside the noise of the 2.3 s cycle, before and from the 3rd stroke after the start and
 * every reset
 */
function testSpikeRejection (series: Readonly<StreamFilter>, values: Readonly<Array<number | undefined>>, resets: Readonly<number[]>, label: string): void {
  let strokesSinceReset = 0
  let resetIndex = 0
  let outsideNoiseEarly = 0
  let outsideNoiseLater = 0
  let spikes = 0
  for (let index = 0; index < values.length; index++) {
    series.push(values[index])
    strokesSinceReset++
    const value = values[index]
    if (value !== undefined && value > 3) { spikes++ }
    const clean = series.clean()
    if (clean === undefined || clean < 2.25 || clean > 2.35) {
      if (strokesSinceReset < 3) {
        outsideNoiseEarly++
      } else {
        outsideNoiseLater++
      }
    }
    if (resetIndex < resets.length && resets[resetIndex] === index) {
      series.reset()
      strokesSinceReset = 0
      resetIndex++
    }
  }
  // 54 multiples of 37 up to 2000, of which 1961 is also a multiple of 53, and the 2nd stroke after the start and the four resets within the session
  assert.strictEqual(spikes, 58, 'Expected the session to hold 58 spikes')
  assert.strictEqual(outsideNoiseEarly, 5, `Expected the clean cycle of the ${label} to be outside the noise at the 2nd stroke after the start and every reset`)
  assert.strictEqual(outsideNoiseLater, 0, `Expected the clean cycle of the ${label} to stay between 2.25 and 2.35 s from the 3rd stroke after a reset`)
}

interface referenceWindow {
  windowLength: number
  values: number[]
  sorted: number[]
  raw: number | undefined
}

/**
 * @description Keeps the last windowLength values (all values for a window of 0) in order of arrival and sorted, skipping values that aren't finite
 */
function pushReference (reference: referenceWindow, value: number | undefined): void {
  if (value === undefined || !Number.isFinite(value)) { return }
  reference.raw = value
  if (reference.windowLength > 0 && reference.values.length === reference.windowLength) {
    const oldest = reference.values.shift() as number
    let position = 0
    while (reference.sorted[position] !== oldest) { position++ }
    reference.sorted.splice(position, 1)
  }
  reference.values.push(value)
  let position = 0
  while (position < reference.sorted.length && reference.sorted[position] < value) { position++ }
  reference.sorted.splice(position, 0, value)
}

function referenceMedian (reference: Readonly<referenceWindow>): number | undefined {
  const length = reference.sorted.length
  if (length === 0) { return undefined }
  const middle = Math.floor(length / 2)
  return length % 2 !== 0 ? reference.sorted[middle] : (reference.sorted[middle - 1] + reference.sorted[middle]) / 2
}

interface randomState {
  seed: number
}

/**
 * @description Mulberry32, a seeded generator of numbers between 0 and 1
 */
function nextRandom (state: randomState): number {
  state.seed = (state.seed + 0x6D2B79F5) | 0
  let result = state.seed
  result = Math.imul(result ^ (result >>> 15), result | 1)
  result ^= result + Math.imul(result ^ (result >>> 7), result | 61)
  return ((result ^ (result >>> 14)) >>> 0) / 4294967296
}

function testClean (series: Readonly<StreamFilter>, expectedValue: Readonly<number | undefined>): void {
  assert.strictEqual(series.clean(), expectedValue, `Expected clean datapoint should be ${expectedValue}, encountered ${series.clean()}`)
}

function testRaw (series: Readonly<StreamFilter>, expectedValue: Readonly<number | undefined>): void {
  assert.strictEqual(series.raw(), expectedValue, `Expected raw datapoint should be ${expectedValue}, encountered ${series.raw()}`)
}

function testReliable (series: Readonly<StreamFilter>, expectedValue: Readonly<boolean>): void {
  assert.strictEqual(series.reliable(), expectedValue, `Expected reliable should be ${expectedValue}, encountered ${series.reliable()}`)
}
