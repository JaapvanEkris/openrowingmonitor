'use strict'
/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file Tests of the InfiniteSeriesMetrics object.
 * Please note: this file contains a stress tests of the length(), sum() and average() functions, to detect any issues with numerical stability due to accumulator behaviour
 *
 * The tests, in order of appearance:
 * - Series behaviour with an empty series, and with one to five pushed values
 * - Series behaviour after a reset
 * - Push_01: Negative values, zero and a single value
 * - Input_01: Values that aren't a finite number are refused
 * - Reset_01: A series reused after a reset equals a new series
 * - STRESS_RAND_01: 2^25 pairs of a seeded random value and its complement, so the sum is known exactly
 * - STRESS_ACCURACY_01: The sum and average of a million values against their exact sum
 * - STRESS_SEGMENTS_01: Eleven series used as workoutSegment uses them during a session of four hours, reset at random split ends, with values that
 *   aren't a finite number in between, every split checked against the values pushed and against a new series
 * - STRESS_Theoretical_01 to _03, and STRESS_C2_ModelC_01 to STRESS_TopiomV2_01: The currentDt values of the recorded sessions
 *
 * Test coverage:
 *  - Statement coverage: 100%
 *  - Branch coverge: 91.66%
 *  - Function coverage: 100%
 *  - Line coverage: 100%
 */
// @vitest-environment node
import { test, assert, describe } from 'vitest'
import { replayRowingSession } from '../../recorders/RowingReplayer.js'
import { createInfiniteSeriesMetrics, type InfiniteSeriesMetrics } from './InfiniteSeriesMetrics.ts'

/**
 * @description Test behaviour for no datapoints
 */
describe('Test behaviour of the InfiniteSeries startup behaviour', () => {
  test('Series behaviour with an empty series', () => {
    const dataSeries = createInfiniteSeriesMetrics()
    testLength(dataSeries, 0)
    testSum(dataSeries, undefined)
    testAverage(dataSeries, undefined)
    testMinimum(dataSeries, undefined)
    testMaximum(dataSeries, undefined)
  })
})

describe('Test behaviour of the InfiniteSeries object when data is pushed', () => {
  /**
   * @description Test behaviour for a single datapoint
   */
  test('Series behaviour with a single pushed value. Series = [9]', () => {
    const dataSeries = createInfiniteSeriesMetrics()
    dataSeries.push(9)
    testLength(dataSeries, 1)
    testSum(dataSeries, 9)
    testAverage(dataSeries, 9)
    testMinimum(dataSeries, 9)
    testMaximum(dataSeries, 9)
  })

  /**
   * @description Test behaviour for two datapoints
   */
  test('Series behaviour with a second pushed value. Series = [9, 3]', () => {
    const dataSeries = createInfiniteSeriesMetrics()
    dataSeries.push(9)
    dataSeries.push(3)
    testLength(dataSeries, 2)
    testSum(dataSeries, 12)
    testAverage(dataSeries, 6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 9)
  })

  /**
   * @description Test behaviour for three datapoints
   */
  test('Series behaviour with a third pushed value. Series = [9, 3, 6]', () => {
    const dataSeries = createInfiniteSeriesMetrics()
    dataSeries.push(9)
    dataSeries.push(3)
    dataSeries.push(6)
    testLength(dataSeries, 3)
    testSum(dataSeries, 18)
    testAverage(dataSeries, 6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 9)
  })

  /**
   * @description Test behaviour for four datapoints
   */
  test('Series behaviour with a fourth pushed value. Series = [9, 3, 6, 12]', () => {
    const dataSeries = createInfiniteSeriesMetrics()
    dataSeries.push(9)
    dataSeries.push(3)
    dataSeries.push(6)
    dataSeries.push(12)
    testLength(dataSeries, 4)
    testSum(dataSeries, 30)
    testAverage(dataSeries, 7.5)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 12)
  })

  /**
   * @description Test behaviour for five datapoints
   */
  test('Series behaviour with a fifth pushed value. Series = [9, 3, 6, 12, -5]', () => {
    const dataSeries = createInfiniteSeriesMetrics()
    dataSeries.push(9)
    dataSeries.push(3)
    dataSeries.push(6)
    dataSeries.push(12)
    dataSeries.push(-5)
    testLength(dataSeries, 5)
    testSum(dataSeries, 25)
    testAverage(dataSeries, 5)
    testMinimum(dataSeries, -5)
    testMaximum(dataSeries, 12)
  })

  test('Push_01: Negative values, zero and a single value', () => {
    const negativeSeries = createInfiniteSeriesMetrics()
    negativeSeries.push(-2)
    negativeSeries.push(-8)
    negativeSeries.push(-5)
    testLength(negativeSeries, 3)
    testSum(negativeSeries, -15)
    testAverage(negativeSeries, -5)
    testMinimum(negativeSeries, -8)
    testMaximum(negativeSeries, -2)

    const zeroSeries = createInfiniteSeriesMetrics()
    zeroSeries.push(0)
    testLength(zeroSeries, 1)
    testSum(zeroSeries, 0)
    testAverage(zeroSeries, 0)
    testMinimum(zeroSeries, 0)
    testMaximum(zeroSeries, 0)

    // The first value sets both the minimum and the maximum, also when the next values only go one way
    const risingSeries = createInfiniteSeriesMetrics()
    risingSeries.push(4)
    risingSeries.push(5)
    risingSeries.push(6)
    testMinimum(risingSeries, 4)
    testMaximum(risingSeries, 6)
    const fallingSeries = createInfiniteSeriesMetrics()
    fallingSeries.push(6)
    fallingSeries.push(5)
    fallingSeries.push(4)
    testMinimum(fallingSeries, 4)
    testMaximum(fallingSeries, 6)
  })

  test('Input_01: Values that aren\'t a finite number are refused', () => {
    const dataSeries = createInfiniteSeriesMetrics()
    dataSeries.push(NaN)
    dataSeries.push(undefined)
    dataSeries.push(Infinity)
    dataSeries.push(-Infinity)
    testLength(dataSeries, 0)
    testSum(dataSeries, undefined)
    testAverage(dataSeries, undefined)
    testMinimum(dataSeries, undefined)
    testMaximum(dataSeries, undefined)

    dataSeries.push(9)
    dataSeries.push(NaN)
    dataSeries.push(Infinity)
    dataSeries.push(3)
    dataSeries.push(undefined)
    dataSeries.push(-Infinity)
    testLength(dataSeries, 2)
    testSum(dataSeries, 12)
    testAverage(dataSeries, 6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 9)
  })
})

describe('Test behaviour of the InfiniteSeries object after a reset', () => {
  /**
    * @description Test behaviour after a reset()
    */
  test('Series behaviour with a five pushed values followed by a reset, Series = []', () => {
    const dataSeries = createInfiniteSeriesMetrics()
    dataSeries.push(9)
    dataSeries.push(3)
    dataSeries.push(6)
    dataSeries.push(12)
    dataSeries.push(-5)
    dataSeries.reset()
    testLength(dataSeries, 0)
    testSum(dataSeries, undefined)
    testAverage(dataSeries, undefined)
    testMinimum(dataSeries, undefined)
    testMaximum(dataSeries, undefined)
  })

  test('Reset_01: A series reused after a reset equals a new series', () => {
    const dataSeries = createInfiniteSeriesMetrics()
    dataSeries.push(9)
    dataSeries.push(3)
    dataSeries.push(-5)
    dataSeries.reset()
    dataSeries.push(20)
    dataSeries.push(30)
    testLength(dataSeries, 2)
    testSum(dataSeries, 50)
    testAverage(dataSeries, 25)
    testMinimum(dataSeries, 20)
    testMaximum(dataSeries, 30)
  })
})

/**
 * These stress tests test the reliability of the sum(), average() and length() function after a huge number of updates/
 * Javascript maximum array length is 4294967295, as heap memory is limited, we stay with 2^25 datapoints
 * This test takes several seconds due to the many large array shifts, so only run them manually when changing the series module
 */
describe('Test behaviour of the InfiniteSeries accumulator in heavy update scenarios', () => {
  test('STRESS_RAND_01: 2^25 pairs of a seeded random value and its complement, so the sum is known exactly', () => {
    const dataSeries = createInfiniteSeriesMetrics()
    const random = createRandom(2026)
    let minimum = Infinity
    let maximum = -Infinity
    let j = 0
    while (j < 33554432) {
      const randomValue = random.next()
      dataSeries.push(randomValue)
      dataSeries.push(1 - randomValue)
      minimum = Math.min(minimum, randomValue, 1 - randomValue)
      maximum = Math.max(maximum, randomValue, 1 - randomValue)
      j++
    }
    testLength(dataSeries, 67108864)
    testSum(dataSeries, 33554432)
    testAverage(dataSeries, 0.5)
    testMinimum(dataSeries, minimum)
    testMaximum(dataSeries, maximum)
  }, 60000)

  /**
   * Recursive summation of n positive values has a relative error of at most (n - 1) * epsilon
   */
  test('STRESS_ACCURACY_01: The sum and average of a million values against their exact sum', () => {
    const dataSeries = createInfiniteSeriesMetrics()
    const random = createRandom(1000000)
    const values: number[] = []
    while (values.length < 1000000) {
      // Values like the currentDt of a flywheel
      const value = 0.008 + (0.1 * random.next())
      values.push(value)
      dataSeries.push(value)
    }
    const exact = exactSum(values)
    const bound = (values.length - 1) * Number.EPSILON
    assert.isAtMost(Math.abs(((dataSeries.sum() ?? NaN) - exact) / exact), bound, 'The relative error of the sum should be within the bound of recursive summation')
    assert.isAtMost(Math.abs(((dataSeries.average() ?? NaN) - (exact / values.length)) / (exact / values.length)), bound + Number.EPSILON, 'The relative error of the average should be within the bound of recursive summation')
  }, 60000)

  test('STRESS_SEGMENTS_01: Eleven series used as workoutSegment uses them during a session of four hours, reset at random split ends', () => {
    const random = createRandom(4)
    const series: InfiniteSeriesMetrics[] = []
    const truths: SeriesTruth[] = []
    while (series.length < 11) {
      series.push(createInfiniteSeriesMetrics())
      truths.push(createTruth())
    }
    let pushes = 0
    let splits = 0
    let splitEnd = random.integer(20, 200)
    while (pushes < 11520) {
      // Two pushes per stroke of 2.5 s, with a value that isn't a number now and then
      let index = 0
      while (index < series.length) {
        const value = (random.next() < 0.01) ? invalidValue(random.next()) : 100 * (index + 1) * (1 + random.next())
        series[index].push(value)
        addToTruth(truths[index], value)
        index++
      }
      pushes++
      if (pushes === splitEnd) {
        checkSplit(series, truths, splits)
        splits++
        splitEnd = pushes + random.integer(20, 200)
      }
    }
    checkSplit(series, truths, splits)
    assert.strictEqual(splits, 100, 'The session should have 100 splits')
  }, 60000)

  test('STRESS_Theoretical_01: Stress test of the series object with synthetic clean data', async () => {
    const dataSeries = createInfiniteSeriesMetrics()

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Theoretical_Simulation_Clean.csv', realtime: false, loop: false })

    // Test if the accumulator data
    testLength(dataSeries, 7625)
    testSum(dataSeries, 99.69316763863324)
    testAverage(dataSeries, 0.013074513788673211)
    testMinimum(dataSeries, 0.008003880727756041)
    testMaximum(dataSeries, 0.09902315934278767)
  })

  test('STRESS_Theoretical_02: Stress test of the series object with synthetic random noisy data', async () => {
    const dataSeries = createInfiniteSeriesMetrics()

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Theoretical_Simulation_Random_Noise.csv', realtime: false, loop: false })

    // Test if the accumulator data
    testLength(dataSeries, 20855)
    testSum(dataSeries, 249.71006725348755)
    testAverage(dataSeries, 0.011973630652289022)
    testMinimum(dataSeries, 0.008031826768808814)
    testMaximum(dataSeries, 0.09945491613002025)
  })

  test('STRESS_Theoretical_03: Stress test of the series object with synthetic systematic noisy data', async () => {
    const dataSeries = createInfiniteSeriesMetrics()

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Theoretical_Simulation_Systematic_Noise.csv', realtime: false, loop: false })

    // Test if the accumulator data
    testLength(dataSeries, 20855)
    testSum(dataSeries, 249.70942736205166)
    testAverage(dataSeries, 0.011973599969410293)
    testMinimum(dataSeries, 0.007986950731716291)
    testMaximum(dataSeries, 0.09963998201929716)
  })

  test('STRESS_C2_ModelC_01: Stress test of the series object with recorded data from a C2 Model C', async () => {
    const dataSeries = createInfiniteSeriesMetrics()

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Concept2_Model_C.csv', realtime: false, loop: false })

    // Test if the accumulator data
    testLength(dataSeries, 7471)
    testSum(dataSeries, 182.11881100000005)
    testAverage(dataSeries, 0.024376764957836975)
    testMinimum(dataSeries, 0.017295000000103755)
    testMaximum(dataSeries, 2.3263909999998305)
  })

  test('STRESS_C2_RowErg_01: Stress test of the series object with recorded data from a C2 RowErg', async () => {
    const dataSeries = createInfiniteSeriesMetrics()

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Concept2_RowErg_Session_2000meters.csv', realtime: false, loop: false })

    // Test if the accumulator data
    testLength(dataSeries, 63000)
    testSum(dataSeries, 591.1652090000008)
    testAverage(dataSeries, 0.00938357474603176)
    testMinimum(dataSeries, 0.008152)
    testMaximum(dataSeries, 0.080654)
  })

  test('STRESS_DKN_R320_01: Stress test of the series object with recorded data from a DKN R-320', async () => {
    const dataSeries = createInfiniteSeriesMetrics()

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/DKNR320.csv', realtime: false, loop: false })

    // Test if the accumulator data
    testLength(dataSeries, 81)
    testSum(dataSeries, 23.977433208000004)
    testAverage(dataSeries, 0.296017693925926)
    testMinimum(dataSeries, 0.158435164)
    testMaximum(dataSeries, 0.822650475)
  })

  test('STRESS_Merarch_R50_01: Stress test of the series object with recorded data from a Merarch R-50', async () => {
    const dataSeries = createInfiniteSeriesMetrics()

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Merach_R50_510m.csv', realtime: false, loop: false })

    // Test if the accumulator data
    testLength(dataSeries, 2408)
    testSum(dataSeries, 167.43930899999987)
    testAverage(dataSeries, 0.06953459676079729)
    testMinimum(dataSeries, 0.04789000000005217)
    testMaximum(dataSeries, 0.7071060000000671)
  })

  test('STRESS_NordicT_RX800_01: Stress test of the series object with recorded data from a NordicTrack RX800', async () => {
    const dataSeries = createInfiniteSeriesMetrics()

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/RX800.csv', realtime: false, loop: false })

    // Test if the accumulator data
    testLength(dataSeries, 931)
    testSum(dataSeries, 146.5437243100002)
    testAverage(dataSeries, 0.15740464480128913)
    testMinimum(dataSeries, 0.020203137)
    testMaximum(dataSeries, 115.678730412)
  })

  test('STRESS_Oartec_Slider_01: Stress test of the series object with recorded data from a Oartec Slider', async () => {
    const dataSeries = createInfiniteSeriesMetrics()

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Oartec_Slider.csv', realtime: false, loop: false })

    // Test if the accumulators do not contain any residu
    testLength(dataSeries, 2474)
    testSum(dataSeries, 67.8354139999999)
    testAverage(dataSeries, 0.02741932659660465)
    testMinimum(dataSeries, 0.017505000000028303)
    testMaximum(dataSeries, 0.9358429999999771)
  })

  test('STRESS_Schwinn_Wndrggr_01: Stress test of the series object with recorded data from a Schwinn Windrigger', async () => {
    const dataSeries = createInfiniteSeriesMetrics()

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Schwinn_Windrigger.csv', realtime: false, loop: false })

    // Test if the accumulator data
    testLength(dataSeries, 1626)
    testSum(dataSeries, 126.66266099999996)
    testAverage(dataSeries, 0.07789831549815496)
    testMinimum(dataSeries, 0.047105)
    testMaximum(dataSeries, 0.84465)
  })

  test('STRESS_Sportstech_WRX700_01: Stress test of the series object with recorded data from a SportsTech WRX700', async () => {
    const dataSeries = createInfiniteSeriesMetrics()

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/WRX700_2magnets.csv', realtime: false, loop: false })

    // Test if the accumulator data
    testLength(dataSeries, 238)
    testSum(dataSeries, 48.124197322)
    testAverage(dataSeries, 0.20220250975630252)
    testMinimum(dataSeries, 0.094474655)
    testMaximum(dataSeries, 0.792073624)
  })

  test('STRESS_Sportstech_WRX700_02: Stress test of the series object with recorded data of a complete session from a SportsTech WRX700', async () => {
    const dataSeries = createInfiniteSeriesMetrics()

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/WRX700_2magnets_session.csv', realtime: false, loop: false })

    // Test if the accumulator data
    testLength(dataSeries, 11887)
    testSum(dataSeries, 2445.128421582004)
    testAverage(dataSeries, 0.20569768836392732)
    testMinimum(dataSeries, 0.09661396)
    testMaximum(dataSeries, 75.470463061)
  })

  test('STRESS_TopiomV2_01: Stress test of the series object with recorded data from a Topiom V2', async () => {
    const dataSeries = createInfiniteSeriesMetrics()

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Topiom_V2_1magnet.csv', realtime: false, loop: false })

    // Test if the accumulator data
    testLength(dataSeries, 7732)
    testSum(dataSeries, 2460.304010999993)
    testAverage(dataSeries, 0.31819762170201665)
    testMinimum(dataSeries, 0.2231650000001082)
    testMaximum(dataSeries, 3.2078840000000355)
  })
})

// ---------------------------------------------------------------------------
// Helpers for the stress tests
// ---------------------------------------------------------------------------

interface RandomSource {
  next(): number
  integer(minimum: number, maximum: number): number
}

/**
 * @description A seeded pseudo random generator (mulberry32), so every run of a test pushes the same values
 */
function createRandom (seed: number): RandomSource {
  let state: number = seed >>> 0

  function next (): number {
    state = (state + 0x6D2B79F5) >>> 0
    let mixed: number = state
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }

  function integer (minimum: number, maximum: number): number {
    return minimum + Math.floor((maximum - minimum + 1) * next())
  }

  return { next, integer }
}

/**
 * @description The exact sum of a series of floating point values, rounded once at the end (Shewchuk's algorithm, as Python's math.fsum)
 */
function exactSum (values: number[]): number {
  const partials: number[] = []
  let index: number = 0
  while (index < values.length) {
    let value: number = values[index]
    let kept: number = 0
    let partialIndex: number = 0
    while (partialIndex < partials.length) {
      let partial: number = partials[partialIndex]
      if (Math.abs(value) < Math.abs(partial)) {
        const swap: number = value
        value = partial
        partial = swap
      }
      const high: number = value + partial
      const low: number = partial - (high - value)
      if (low !== 0) {
        partials[kept] = low
        kept++
      }
      value = high
      partialIndex++
    }
    partials.length = kept
    partials.push(value)
    index++
  }
  let total: number = 0
  let partialIndex: number = 0
  while (partialIndex < partials.length) {
    total += partials[partialIndex]
    partialIndex++
  }
  return total
}

/**
 * @description What a series should report, from the values pushed into it since its last reset
 */
interface SeriesTruth {
  values: number[]
  sum: number
  minimum: number | undefined
  maximum: number | undefined
}

function createTruth (): SeriesTruth {
  return { values: [], sum: 0, minimum: undefined, maximum: undefined }
}

function addToTruth (truth: SeriesTruth, value: number | undefined): void {
  if (value === undefined || !Number.isFinite(value)) { return }
  truth.values.push(value)
  truth.sum += value
  truth.minimum = truth.minimum === undefined ? value : Math.min(truth.minimum, value)
  truth.maximum = truth.maximum === undefined ? value : Math.max(truth.maximum, value)
}

function invalidValue (selector: number): number | undefined {
  if (selector < 0.25) { return NaN }
  if (selector < 0.5) { return undefined }
  return selector < 0.75 ? Infinity : -Infinity
}

/**
 * @description At a split end each series must report its values since the last reset, and after the reset it must equal a new series fed the
 * same values
 */
function checkSplit (series: InfiniteSeriesMetrics[], truths: SeriesTruth[], split: number): void {
  let index: number = 0
  while (index < series.length) {
    const truth: SeriesTruth = truths[index]
    const label: string = `Split ${split}, series ${index}`
    const hasValues: boolean = truth.values.length > 0
    assert.strictEqual(series[index].length(), truth.values.length, `${label}: length`)
    assert.strictEqual(series[index].sum(), hasValues ? truth.sum : undefined, `${label}: sum`)
    assert.strictEqual(series[index].average(), hasValues ? truth.sum / truth.values.length : undefined, `${label}: average`)
    assert.strictEqual(series[index].minimum(), truth.minimum, `${label}: minimum`)
    assert.strictEqual(series[index].maximum(), truth.maximum, `${label}: maximum`)
    assert.isAtMost(Math.abs(truth.sum - exactSum(truth.values)), (truth.values.length * Number.EPSILON * Math.abs(truth.sum)) + Number.MIN_VALUE, `${label}: the sum should be within the bound of recursive summation`)

    series[index].reset()
    const newSeries: InfiniteSeriesMetrics = createInfiniteSeriesMetrics()
    let valueIndex: number = 0
    while (valueIndex < 5) {
      series[index].push(truth.values[valueIndex] ?? 1)
      newSeries.push(truth.values[valueIndex] ?? 1)
      valueIndex++
    }
    assert.deepStrictEqual(seriesState(series[index]), seriesState(newSeries), `${label}: after a reset the series should equal a new series`)
    series[index].reset()
    truths[index] = createTruth()
    index++
  }
}

function seriesState (series: Readonly<InfiniteSeriesMetrics>): Array<number | undefined> {
  return [series.length(), series.sum(), series.average(), series.minimum(), series.maximum()]
}

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

function testLength (series: Readonly<InfiniteSeriesMetrics>, expectedValue: Readonly<number>): void {
  assert.strictEqual(series.length(), expectedValue, `Expected length should be ${expectedValue}, encountered ${series.length()}`)
}

function testSum (series: Readonly<InfiniteSeriesMetrics>, expectedValue: Readonly<number | undefined>): void {
  assert.strictEqual(series.sum(), expectedValue, `Expected sum to be ${expectedValue}, encountered ${series.sum()}`)
}

function testAverage (series: Readonly<InfiniteSeriesMetrics>, expectedValue: Readonly<number | undefined>): void {
  assert.strictEqual(series.average(), expectedValue, `Expected average to be ${expectedValue}, encountered ${series.average()}`)
}

function testMinimum (series: Readonly<InfiniteSeriesMetrics>, expectedValue: Readonly<number | undefined>): void {
  assert.strictEqual(series.minimum(), expectedValue, `Expected minimum to be ${expectedValue}, encountered ${series.minimum()}`)
}

function testMaximum (series: Readonly<InfiniteSeriesMetrics>, expectedValue: Readonly<number | undefined>): void {
  assert.strictEqual(series.maximum(), expectedValue, `Expected maximum to be ${expectedValue}, encountered ${series.maximum()}`)
}
