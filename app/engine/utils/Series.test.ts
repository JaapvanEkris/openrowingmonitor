/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file Tests of the Series object. As this object is fundamental for most other utility objects, we must test its behaviour quite thoroughly:
 * - Initialisation, pushes, pushing out (including the minimum and maximum), and a reset
 * - Counts_01 and _02: zero and negative values pushed out of the series, and cutoffs that equal stored (duplicate) values
 * - Edge_01 to _06: invalid values, positions outside the series, a series of one value, the sum asked between pushes, the minimum and
 *   maximum of a long unlimited series, and changes to the array that series() returns
 * - Reference_01 to _04: long seeded sequences of whole numbers between -5 and 5, compared with a plain array after the pushes, for series of
 *   1, 3 and 7 values and an unlimited series, asked at random moments so the minimum, maximum and sum are also tested when they weren't asked
 *   for a while
 * - STRESS tests of the length(), sum() and average() functions, to detect any issues with numerical stability, with random data and with the
 *   recorded sessions, for a finite and an infinite series
 *
 * Test coverage:
 *  - Statement coverage: 99.11%
 *  - Branch coverge: 97.18%
 *  - Function coverage: 100%
 *  - Line coverage: 99.04%
 */
// @vitest-environment node
import { test, assert, describe } from 'vitest'
import { replayRowingSession } from '../../recorders/RowingReplayer.js'
import rowerProfiles from '../../../config/rowerProfiles.js'
import { createSeries } from './Series.ts'
import type { Series } from './Series.ts'

describe('Initialisation of the Series object', () => {
/**
 * @description Test behaviour for no datapoints
 */
  test('Series behaviour with an empty series', () => {
    const dataSeries = createSeries(3)
    testLength(dataSeries, 0)
    testSeries(dataSeries, [])
    testGet(dataSeries, 0, undefined)
    testAtSeriesBegin(dataSeries, undefined)
    testAtSeriesEnd(dataSeries, undefined)
    testNumberOfValuesAbove(dataSeries, 0, undefined)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, undefined)
    testNumberOfValuesAbove(dataSeries, 10, undefined)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, undefined)
    testSum(dataSeries, undefined)
    testAverage(dataSeries, undefined)
    testMedian(dataSeries, undefined)
    testMinimum(dataSeries, undefined)
    testMaximum(dataSeries, undefined)
  })
})

describe('Test behaviour of the Series object when data is pushed', () => {
  /**
   * @description Test behaviour for a single datapoint
   */
  test('Series behaviour with a single pushed value. Series = [9]', () => {
    const dataSeries = createSeries(3)
    dataSeries.push(9)
    testLength(dataSeries, 1)
    testSeries(dataSeries, [9])
    testGet(dataSeries, 0, 9)
    testGet(dataSeries, 1, undefined) // Overshooting the Series length
    testAtSeriesBegin(dataSeries, 9)
    testAtSeriesEnd(dataSeries, 9)
    testNumberOfValuesAbove(dataSeries, 0, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 1)
    testSum(dataSeries, 9)
    testAverage(dataSeries, 9)
    testMedian(dataSeries, 9)
    testMinimum(dataSeries, 9)
    testMaximum(dataSeries, 9)
  })

  /**
   * @description Test behaviour for two datapoints
   */
  test('Series behaviour with a second pushed value. Series = [9, 3]', () => {
    const dataSeries = createSeries(3)
    dataSeries.push(9)
    dataSeries.push(3)
    testLength(dataSeries, 2)
    testSeries(dataSeries, [9, 3])
    testGet(dataSeries, 0, 9)
    testGet(dataSeries, 1, 3)
    testAtSeriesBegin(dataSeries, 9)
    testAtSeriesEnd(dataSeries, 3)
    testNumberOfValuesAbove(dataSeries, 0, 2)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 2)
    testSum(dataSeries, 12)
    testAverage(dataSeries, 6)
    testMedian(dataSeries, 6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 9)
  })

  /**
   * @description Test behaviour for three datapoints
   */
  test('Series behaviour with a third pushed value. Series = [9, 3, 6]', () => {
    const dataSeries = createSeries(3)
    dataSeries.push(9)
    dataSeries.push(3)
    dataSeries.push(6)
    testLength(dataSeries, 3)
    testSeries(dataSeries, [9, 3, 6])
    testGet(dataSeries, 0, 9)
    testGet(dataSeries, 1, 3)
    testGet(dataSeries, 2, 6)
    testAtSeriesBegin(dataSeries, 9)
    testAtSeriesEnd(dataSeries, 6)
    testNumberOfValuesAbove(dataSeries, 0, 3)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 3)
    testSum(dataSeries, 18)
    testAverage(dataSeries, 6)
    testMedian(dataSeries, 6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 9)
  })
})

describe('Test behaviour of the Series object when data is pushed out again', () => {
  /**
   * @description Test behaviour for four datapoints
   */
  test('Series behaviour with a fourth pushed value. Series = [3, 6, 12]', () => {
    const dataSeries = createSeries(3)
    dataSeries.push(9)
    dataSeries.push(3)
    dataSeries.push(6)
    testSeries(dataSeries, [9, 3, 6])
    dataSeries.push(12)
    testLength(dataSeries, 3)
    testSeries(dataSeries, [3, 6, 12])
    testGet(dataSeries, 0, 3)
    testGet(dataSeries, 1, 6)
    testGet(dataSeries, 2, 12)
    testAtSeriesBegin(dataSeries, 3)
    testAtSeriesEnd(dataSeries, 12)
    testNumberOfValuesAbove(dataSeries, 0, 3)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 2)
    testSum(dataSeries, 21)
    testAverage(dataSeries, 7)
    testMedian(dataSeries, 6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 12)
  })

  /**
   * @description Test behaviour for five datapoints
   */
  test('Series behaviour with a fifth pushed value. Series = [6, 12, -3]', () => {
    const dataSeries = createSeries(3)
    dataSeries.push(9)
    dataSeries.push(3)
    dataSeries.push(6)
    testSeries(dataSeries, [9, 3, 6])
    dataSeries.push(12)
    testSeries(dataSeries, [3, 6, 12])
    dataSeries.push(-3)
    testLength(dataSeries, 3)
    testSeries(dataSeries, [6, 12, -3])
    testGet(dataSeries, 0, 6)
    testGet(dataSeries, 1, 12)
    testGet(dataSeries, 2, -3)
    testAtSeriesBegin(dataSeries, 6)
    testAtSeriesEnd(dataSeries, -3)
    testNumberOfValuesAbove(dataSeries, 0, 2)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 1)
    testNumberOfValuesAbove(dataSeries, 10, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 2)
    testSum(dataSeries, 15)
    testAverage(dataSeries, 5)
    testMedian(dataSeries, 6)
    testMinimum(dataSeries, -3)
    testMaximum(dataSeries, 12)
  })

  /**
   * @description Test behaviour for recalculations of the min/max values
   */
  test('Series behaviour pushing out the min and max value and forcing a recalculate of min/max via the array.', () => {
    const dataSeries = createSeries(3)
    dataSeries.push(9)
    dataSeries.push(3)
    dataSeries.push(6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 9)
    dataSeries.push(6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 6)
    dataSeries.push(6)
    testMinimum(dataSeries, 6)
    testMaximum(dataSeries, 6)
  })

  /**
   * @description Test behaviour for recalculations of the min/max values
   */
  test('Series behaviour pushing out the min and max value, replacing them just in time.', () => {
    const dataSeries = createSeries(3)
    dataSeries.push(9)
    dataSeries.push(3)
    dataSeries.push(6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 9)
    dataSeries.push(12)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 12)
    dataSeries.push(1)
    testMinimum(dataSeries, 1)
    testMaximum(dataSeries, 12)
  })
})

describe('Test behaviour of the Series object with zero and negative values', () => {
  // Zero counts as equal or below 0, and the counts at 0 come from counters that are updated when a value is pushed out
  test('Counts_01: Zero and negative values pushed out of a series of 3. Series = [7, 0, -2]', () => {
    const dataSeries = createSeries(3)
    dataSeries.push(-1)
    dataSeries.push(0)
    dataSeries.push(2)
    testNumberOfValuesAbove(dataSeries, 0, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 2)
    dataSeries.push(5)
    testSeries(dataSeries, [0, 2, 5])
    testNumberOfValuesAbove(dataSeries, 0, 2)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 1)
    dataSeries.push(7)
    testSeries(dataSeries, [2, 5, 7])
    testNumberOfValuesAbove(dataSeries, 0, 3)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    dataSeries.push(0)
    dataSeries.push(-2)
    testSeries(dataSeries, [7, 0, -2])
    testNumberOfValuesAbove(dataSeries, 0, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 2)
    testNumberOfValuesAbove(dataSeries, -2, 2)
    testNumberOfValuesEqualOrBelow(dataSeries, -2, 1)
    testNumberOfValuesAbove(dataSeries, 7, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 7, 3)
    testSum(dataSeries, 5)
    testMedian(dataSeries, 0)
    testMinimum(dataSeries, -2)
    testMaximum(dataSeries, 7)
  })

  test('Counts_02: Cutoffs that equal stored values, with duplicates. Series = [6, 3, 6, 9, 6]', () => {
    const dataSeries = createSeries(5)
    dataSeries.push(6)
    dataSeries.push(3)
    dataSeries.push(6)
    dataSeries.push(9)
    dataSeries.push(6)
    testNumberOfValuesAbove(dataSeries, 6, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 6, 4)
    testNumberOfValuesAbove(dataSeries, 5.9, 4)
    testNumberOfValuesEqualOrBelow(dataSeries, 5.9, 1)
    testNumberOfValuesAbove(dataSeries, 3, 4)
    testNumberOfValuesEqualOrBelow(dataSeries, 3, 1)
    testNumberOfValuesAbove(dataSeries, 9, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 9, 5)
    testMedian(dataSeries, 6)
  })
})

describe('Test behaviour of the Series object in edge cases', () => {
  test('Edge_01: Invalid values, which are ignored and don\'t push out a value. Series = [1, 2, 3]', () => {
    const dataSeries = createSeries(3)
    dataSeries.push(NaN)
    dataSeries.push(undefined as unknown as number)
    testLength(dataSeries, 0)
    testSeries(dataSeries, [])
    dataSeries.push(1)
    dataSeries.push(2)
    dataSeries.push(3)
    dataSeries.push(NaN)
    testLength(dataSeries, 3)
    testSeries(dataSeries, [1, 2, 3])
    testSum(dataSeries, 6)
    testNumberOfValuesAbove(dataSeries, 0, 3)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
  })

  test('Edge_02: Positions outside the series. Series = [9, 3]', () => {
    const dataSeries = createSeries(3)
    dataSeries.push(9)
    dataSeries.push(3)
    testGet(dataSeries, -1, undefined)
    testGet(dataSeries, 2, undefined)
  })

  test('Edge_03: A series of one value. Series = [-2]', () => {
    const dataSeries = createSeries(1)
    dataSeries.push(4)
    testSeries(dataSeries, [4])
    testMinimum(dataSeries, 4)
    testMaximum(dataSeries, 4)
    dataSeries.push(-2)
    testLength(dataSeries, 1)
    testSeries(dataSeries, [-2])
    testAtSeriesBegin(dataSeries, -2)
    testAtSeriesEnd(dataSeries, -2)
    testNumberOfValuesAbove(dataSeries, 0, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 1)
    testSum(dataSeries, -2)
    testAverage(dataSeries, -2)
    testMedian(dataSeries, -2)
    testMinimum(dataSeries, -2)
    testMaximum(dataSeries, -2)
  })

  // Asking the sum keeps it until the next push, which pushes the oldest value out of it
  test('Edge_04: The sum asked between pushes on a full series. Series = [3, 4, 5]', () => {
    const dataSeries = createSeries(3)
    dataSeries.push(1)
    dataSeries.push(2)
    dataSeries.push(3)
    testSum(dataSeries, 6)
    dataSeries.push(4)
    testSum(dataSeries, 9)
    testAverage(dataSeries, 3)
    dataSeries.push(5)
    testSum(dataSeries, 12)
    testAverage(dataSeries, 4)
  })

  // The minimum and maximum are asked for after the pushes, so they are determined from the whole array at once
  test('Edge_05: The minimum and maximum of an unlimited series of 200.000 values', () => {
    const dataSeries = createSeries()
    let value = 0
    while (value < 200000) {
      dataSeries.push(value)
      value++
    }
    testLength(dataSeries, 200000)
    testMinimum(dataSeries, 0)
    testMaximum(dataSeries, 199999)
    testSum(dataSeries, 19999900000)
  })

  test('Edge_06: Changes to the array that series() returns, which leave the series unchanged. Series = [1, 2]', () => {
    const dataSeries = createSeries(3)
    dataSeries.push(1)
    dataSeries.push(2)
    const returnedArray = dataSeries.series()
    returnedArray.push(99)
    returnedArray[0] = -50
    testLength(dataSeries, 2)
    testSeries(dataSeries, [1, 2])
    testGet(dataSeries, 0, 1)
    testSum(dataSeries, 3)
    testMinimum(dataSeries, 1)
    testMaximum(dataSeries, 2)
    testNumberOfValuesAbove(dataSeries, 0, 2)
  })
})

describe('Test behaviour of the Series object after a reset', () => {
  /**
   * @description Test behaviour after a reset()
   */
  test('Series behaviour with a five pushed values followed by a reset, Series = []', () => {
    const dataSeries = createSeries(3)
    dataSeries.push(9)
    dataSeries.push(3)
    dataSeries.push(6)
    dataSeries.push(12)
    dataSeries.push(-3)
    testSeries(dataSeries, [6, 12, -3])
    dataSeries.reset()
    testLength(dataSeries, 0)
    testSeries(dataSeries, [])
    testAtSeriesBegin(dataSeries, undefined)
    testAtSeriesEnd(dataSeries, undefined)
    testNumberOfValuesAbove(dataSeries, 0, undefined)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, undefined)
    testNumberOfValuesAbove(dataSeries, 10, undefined)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, undefined)
    testSum(dataSeries, undefined)
    testAverage(dataSeries, undefined)
    testMedian(dataSeries, undefined)
  })

  // The new values lie between the old minimum and maximum, so a minimum, maximum or count that survived the reset shows
  test('Series behaviour after its minimum, maximum and sum were asked, a reset and new pushes, Series = [2, 4]', () => {
    const dataSeries = createSeries(3)
    dataSeries.push(9)
    dataSeries.push(-3)
    dataSeries.push(6)
    testMinimum(dataSeries, -3)
    testMaximum(dataSeries, 9)
    testSum(dataSeries, 12)
    dataSeries.reset()
    testMinimum(dataSeries, undefined)
    testMaximum(dataSeries, undefined)
    dataSeries.push(2)
    dataSeries.push(4)
    testLength(dataSeries, 2)
    testSeries(dataSeries, [2, 4])
    testNumberOfValuesAbove(dataSeries, 0, 2)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testSum(dataSeries, 6)
    testAverage(dataSeries, 3)
    testMedian(dataSeries, 3)
    testMinimum(dataSeries, 2)
    testMaximum(dataSeries, 4)
  })
})

/**
 * These push long seeded sequences of whole numbers between -5 and 5, with an invalid value now and then, and compare the series with a plain
 * array of the same values (see testAgainstReference). The comparison runs after a random third of the pushes, so the minimum, maximum and sum
 * are also tested after pushes in which they weren't asked. Whole numbers add up exactly, so every result can be compared exactly
 */
describe('Test behaviour of the Series object against a plain array', () => {
  test('Reference_01: 2000 values in a series of 1', () => {
    testSequenceAgainstReference(createSeries(1), 1, 2000, 11)
  })

  test('Reference_02: 2000 values in a series of 3', () => {
    testSequenceAgainstReference(createSeries(3), 3, 2000, 12)
  })

  test('Reference_03: 2000 values in a series of 7', () => {
    testSequenceAgainstReference(createSeries(7), 7, 2000, 13)
  })

  test('Reference_04: 400 values in an unlimited series', () => {
    testSequenceAgainstReference(createSeries(), 0, 400, 14)
  })
})

describe('Test behaviour of the Series object accumulator in heavy update scenarios on a finite series', () => {
// These stress tests test the reliability of the sum(), average() and length() function after a huge number of updates
// Javascript maximum array length is 4294967295, as heap memory is limited, we stay with 2^25 datapoints
  test('STRESS_RAND_01: Stress test of the series object with random data, 67.108.864 datapoints, with a maxLength of 33.554.432 (2^25)', () => {
    const dataSeries = createSeries(10)
    let j = 0
    let randomvalue
    while (j < 33554432) {
      randomvalue = Math.random()
      dataSeries.push(randomvalue)
      dataSeries.push(1 - randomvalue)
      j++
    }
    testLength(dataSeries, 10)
    testSum(dataSeries, 5)
    testNumberOfValuesAbove(dataSeries, 0, 10)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testAverage(dataSeries, 0.5)
    testMedian(dataSeries, 0.5)
  }, 60000) // Timeout value in ms

  test('STRESS_Theoretical_01: Stress test of the series object with synthetic clean data', async () => {
    const seriesSize: number = rowerProfiles.Theoretical_Model.flankLength
    const dataSeries = createSeries(seriesSize)

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Theoretical_Simulation_Clean.csv', realtime: false, loop: false })

    // Effictively flush the series with zero's
    let j = 0
    while (j < seriesSize) {
      dataSeries.push(0)
      j++
    }

    // Test if the accumulators do not contain any residu
    testLength(dataSeries, seriesSize)
    testSum(dataSeries, 0)
    testAtSeriesBegin(dataSeries, 0)
    testAtSeriesEnd(dataSeries, 0)
    testNumberOfValuesAbove(dataSeries, 0, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, seriesSize)
    testAverage(dataSeries, 0)
    testMedian(dataSeries, 0)
    testMinimum(dataSeries, 0)
    testMaximum(dataSeries, 0)
  })

  test('STRESS_Theoretical_02: Stress test of the series object with synthetic random noisy data', async () => {
    const seriesSize: number = rowerProfiles.Theoretical_Model.flankLength
    const dataSeries = createSeries(seriesSize)

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Theoretical_Simulation_Random_Noise.csv', realtime: false, loop: false })

    // Effictively flush the series with zero's
    let j = 0
    while (j < seriesSize) {
      dataSeries.push(0)
      j++
    }

    // Test if the accumulators do not contain any residu
    testLength(dataSeries, seriesSize)
    testSum(dataSeries, 0)
    testAtSeriesBegin(dataSeries, 0)
    testAtSeriesEnd(dataSeries, 0)
    testNumberOfValuesAbove(dataSeries, 0, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, seriesSize)
    testAverage(dataSeries, 0)
    testMedian(dataSeries, 0)
    testMinimum(dataSeries, 0)
    testMaximum(dataSeries, 0)
  })

  test('STRESS_Theoretical_03: Stress test of the series object with synthetic systematic noisy data', async () => {
    const seriesSize: number = rowerProfiles.Theoretical_Model.flankLength
    const dataSeries = createSeries(seriesSize)

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Theoretical_Simulation_Systematic_Noise.csv', realtime: false, loop: false })

    // Effictively flush the series with zero's
    let j = 0
    while (j < seriesSize) {
      dataSeries.push(0)
      j++
    }

    // Test if the accumulators do not contain any residu
    testLength(dataSeries, seriesSize)
    testSum(dataSeries, 0)
    testAtSeriesBegin(dataSeries, 0)
    testAtSeriesEnd(dataSeries, 0)
    testNumberOfValuesAbove(dataSeries, 0, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, seriesSize)
    testAverage(dataSeries, 0)
    testMedian(dataSeries, 0)
    testMinimum(dataSeries, 0)
    testMaximum(dataSeries, 0)
  })

  test('STRESS_C2_ModelC_01: Stress test of the series object with recorded data from a C2 Model C', async () => {
    const seriesSize: number = rowerProfiles.Concept2_Model_C.flankLength
    const dataSeries = createSeries(seriesSize)

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Concept2_Model_C.csv', realtime: false, loop: false })

    // Effictively flush the series with zero's
    let j = 0
    while (j < seriesSize) {
      dataSeries.push(0)
      j++
    }

    // Test if the accumulators do not contain any residu
    testLength(dataSeries, seriesSize)
    testSum(dataSeries, 0)
    testAtSeriesBegin(dataSeries, 0)
    testAtSeriesEnd(dataSeries, 0)
    testNumberOfValuesAbove(dataSeries, 0, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, seriesSize)
    testAverage(dataSeries, 0)
    testMedian(dataSeries, 0)
    testMinimum(dataSeries, 0)
    testMaximum(dataSeries, 0)
  })

  test('STRESS_C2_RowErg_01: Stress test of the series object with recorded data from a C2 RowErg', async () => {
    const seriesSize: number = rowerProfiles.Concept2_RowErg.flankLength
    const dataSeries = createSeries(seriesSize)

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Concept2_RowErg_Session_2000meters.csv', realtime: false, loop: false })

    // Effictively flush the series with zero's
    let j = 0
    while (j < seriesSize) {
      dataSeries.push(0)
      j++
    }

    // Test if the accumulators do not contain any residu
    testLength(dataSeries, seriesSize)
    testSum(dataSeries, 0)
    testAtSeriesBegin(dataSeries, 0)
    testAtSeriesEnd(dataSeries, 0)
    testNumberOfValuesAbove(dataSeries, 0, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, seriesSize)
    testAverage(dataSeries, 0)
    testMedian(dataSeries, 0)
    testMinimum(dataSeries, 0)
    testMaximum(dataSeries, 0)
  })

  test('STRESS_DKN_R320_01: Stress test of the series object with recorded data from a DKN R-320', async () => {
    const seriesSize: number = rowerProfiles.DEFAULT.flankLength
    const dataSeries = createSeries(seriesSize)

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/DKNR320.csv', realtime: false, loop: false })

    // Effictively flush the series with zero's
    let j = 0
    while (j < seriesSize) {
      dataSeries.push(0)
      j++
    }

    // Test if the accumulators do not contain any residu
    testLength(dataSeries, seriesSize)
    testSum(dataSeries, 0)
    testAtSeriesBegin(dataSeries, 0)
    testAtSeriesEnd(dataSeries, 0)
    testNumberOfValuesAbove(dataSeries, 0, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, seriesSize)
    testAverage(dataSeries, 0)
    testMedian(dataSeries, 0)
    testMinimum(dataSeries, 0)
    testMaximum(dataSeries, 0)
  })

  test('STRESS_Merarch_R50_01: Stress test of the series object with recorded data from a Merarch R-50', async () => {
    const seriesSize: number = rowerProfiles.Merach_R50.flankLength
    const dataSeries = createSeries(seriesSize)

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Merach_R50_510m.csv', realtime: false, loop: false })

    // Effictively flush the series with zero's
    let j = 0
    while (j < seriesSize) {
      dataSeries.push(0)
      j++
    }

    // Test if the accumulators do not contain any residu
    testLength(dataSeries, seriesSize)
    testSum(dataSeries, 0)
    testAtSeriesBegin(dataSeries, 0)
    testAtSeriesEnd(dataSeries, 0)
    testNumberOfValuesAbove(dataSeries, 0, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, seriesSize)
    testAverage(dataSeries, 0)
    testMedian(dataSeries, 0)
    testMinimum(dataSeries, 0)
    testMaximum(dataSeries, 0)
  })

  test('STRESS_NordicT_RX800_01: Stress test of the series object with recorded data from a NordicTrack RX800', async () => {
    const seriesSize: number = rowerProfiles.NordicTrack_RX800.flankLength
    const dataSeries = createSeries(seriesSize)

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/RX800.csv', realtime: false, loop: false })

    // Effictively flush the series with zero's
    let j = 0
    while (j < seriesSize) {
      dataSeries.push(0)
      j++
    }

    // Test if the accumulators do not contain any residu
    testLength(dataSeries, seriesSize)
    testSum(dataSeries, 0)
    testAtSeriesBegin(dataSeries, 0)
    testAtSeriesEnd(dataSeries, 0)
    testNumberOfValuesAbove(dataSeries, 0, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, seriesSize)
    testAverage(dataSeries, 0)
    testMedian(dataSeries, 0)
    testMinimum(dataSeries, 0)
    testMaximum(dataSeries, 0)
  })

  test('STRESS_Oartec_Slider_01: Stress test of the series object with recorded data from a Oartec Slider', async () => {
    const seriesSize: number = rowerProfiles.Oartec_Slider.flankLength
    const dataSeries = createSeries(seriesSize)

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Oartec_Slider.csv', realtime: false, loop: false })

    // Effictively flush the series with zero's
    let j = 0
    while (j < seriesSize) {
      dataSeries.push(0)
      j++
    }

    // Test if the accumulators do not contain any residu
    testLength(dataSeries, seriesSize)
    testSum(dataSeries, 0)
    testAtSeriesBegin(dataSeries, 0)
    testAtSeriesEnd(dataSeries, 0)
    testNumberOfValuesAbove(dataSeries, 0, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, seriesSize)
    testAverage(dataSeries, 0)
    testMedian(dataSeries, 0)
    testMinimum(dataSeries, 0)
    testMaximum(dataSeries, 0)
  })

  test('STRESS_Schwinn_Wndrggr_01: Stress test of the series object with recorded data from a Schwinn Windrigger', async () => {
    const seriesSize: number = rowerProfiles.Schwinn_Windrigger.flankLength
    const dataSeries = createSeries(seriesSize)

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Schwinn_Windrigger.csv', realtime: false, loop: false })

    // Effictively flush the series with zero's
    let j = 0
    while (j < seriesSize) {
      dataSeries.push(0)
      j++
    }

    // Test if the accumulators do not contain any residu
    testLength(dataSeries, seriesSize)
    testSum(dataSeries, 0)
    testAtSeriesBegin(dataSeries, 0)
    testAtSeriesEnd(dataSeries, 0)
    testNumberOfValuesAbove(dataSeries, 0, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, seriesSize)
    testAverage(dataSeries, 0)
    testMedian(dataSeries, 0)
    testMinimum(dataSeries, 0)
    testMaximum(dataSeries, 0)
  })

  test('STRESS_Sportstech_WRX700_01: Stress test of the series object with recorded data from a SportsTech WRX700', async () => {
    const seriesSize: number = rowerProfiles.DEFAULT.flankLength
    const dataSeries = createSeries(seriesSize)

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/WRX700_2magnets.csv', realtime: false, loop: false })

    // Effictively flush the series with zero's
    let j = 0
    while (j < seriesSize) {
      dataSeries.push(0)
      j++
    }

    // Test if the accumulators do not contain any residu
    testLength(dataSeries, seriesSize)
    testSum(dataSeries, 0)
    testAtSeriesBegin(dataSeries, 0)
    testAtSeriesEnd(dataSeries, 0)
    testNumberOfValuesAbove(dataSeries, 0, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, seriesSize)
    testAverage(dataSeries, 0)
    testMedian(dataSeries, 0)
    testMinimum(dataSeries, 0)
    testMaximum(dataSeries, 0)
  })

  test('STRESS_Sportstech_WRX700_02: Stress test of the series object with recorded data of a complete session from a SportsTech WRX700', async () => {
    const seriesSize: number = rowerProfiles.DEFAULT.flankLength
    const dataSeries = createSeries(seriesSize)

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/WRX700_2magnets_session.csv', realtime: false, loop: false })

    // Effictively flush the series with zero's
    let j = 0
    while (j < seriesSize) {
      dataSeries.push(0)
      j++
    }

    // Test if the accumulators do not contain any residu
    testLength(dataSeries, seriesSize)
    testSum(dataSeries, 0)
    testAtSeriesBegin(dataSeries, 0)
    testAtSeriesEnd(dataSeries, 0)
    testNumberOfValuesAbove(dataSeries, 0, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, seriesSize)
    testAverage(dataSeries, 0)
    testMedian(dataSeries, 0)
    testMinimum(dataSeries, 0)
    testMaximum(dataSeries, 0)
  })

  test('STRESS_TopiomV2_01: Stress test of the series object with recorded data from a Topiom V2', async () => {
    const seriesSize: number = rowerProfiles.DEFAULT.flankLength
    const dataSeries = createSeries(seriesSize)

    // Inject the recorded datapoints
    await replayRowingSession(dataSeries.push, { filename: 'recordings/Topiom_V2_1magnet.csv', realtime: false, loop: false })

    // Effictively flush the series with zero's
    let j = 0
    while (j < seriesSize) {
      dataSeries.push(0)
      j++
    }

    // Test if the accumulators do not contain any residu
    testLength(dataSeries, seriesSize)
    testSum(dataSeries, 0)
    testAtSeriesBegin(dataSeries, 0)
    testAtSeriesEnd(dataSeries, 0)
    testNumberOfValuesAbove(dataSeries, 0, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, seriesSize)
    testAverage(dataSeries, 0)
    testMedian(dataSeries, 0)
    testMinimum(dataSeries, 0)
    testMaximum(dataSeries, 0)
  })
})

describe('Test behaviour of the Series object accumulator in heavy update scenarios on an infinite series (should match InfiniteSeries results)', () => {
/**
 * These stress tests test the reliability of the sum(), average() and length() function after a huge number of updates/
 * Javascript maximum array length is 4294967295, as heap memory is limited, we stay with 2^25 datapoints
 * This test takes several seconds due to the many large array shifts, so only run them manually when changing the series module
 */
  test('STRESS_RAND_01: Stress test of the series object, 67.108.864 datapoints, with a maxLength of 33.554.432 (2^25)', () => {
    const dataSeries = createSeries()
    let j = 0
    let randomvalue
    while (j < 33554432) {
      randomvalue = Math.random()
      dataSeries.push(randomvalue)
      dataSeries.push(1 - randomvalue)
      j++
    }
    testLength(dataSeries, 67108864)
    testSum(dataSeries, 33554432)
    testAverage(dataSeries, 0.5)
  }, 60000) // Timeout value in ms

  test('STRESS_Theoretical_01: Stress test of the series object with synthetic clean data', async () => {
    const dataSeries = createSeries()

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
    const dataSeries = createSeries()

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
    const dataSeries = createSeries()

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
    const dataSeries = createSeries()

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
    const dataSeries = createSeries()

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
    const dataSeries = createSeries()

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
    const dataSeries = createSeries()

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
    const dataSeries = createSeries()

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
    const dataSeries = createSeries()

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
    const dataSeries = createSeries()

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
    const dataSeries = createSeries()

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
    const dataSeries = createSeries()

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
    const dataSeries = createSeries()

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

/**
 * @description A deterministic sequence of numbers in [0, 1) (Mulberry32), so a failing test can be reproduced
 */
function createSeededRandom (seed: number) {
  let state = seed >>> 0

  function next (): number {
    state = (state + 0x6D2B79F5) >>> 0
    let mixed = state
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }

  return { next }
}

/**
 * @description Pushes a seeded sequence into the series and into a plain array that keeps the same window, and compares them after a random third
 * of the pushes and at the end
 */
function testSequenceAgainstReference (series: Series, maximumLength: number, numberOfPushes: number, seed: number): void {
  const values: number[] = []
  const random = createSeededRandom(seed)
  let step = 0
  while (step < numberOfPushes) {
    if (random.next() < 0.05) {
      series.push(NaN)
    } else {
      const value = Math.floor(random.next() * 11) - 5
      series.push(value)
      if (maximumLength > 0 && values.length >= maximumLength) { values.shift() }
      values.push(value)
    }
    if (random.next() < 1 / 3 || step === numberOfPushes - 1) { testAgainstReference(series, values, step) }
    step++
  }
}

/**
 * @description Compares every result of the series with the plain array. The counts are tested at 0, where the series keeps counters, and at
 * every value from -6 to 6, which includes the stored values and values between them
 */
function testAgainstReference (series: Readonly<Series>, values: Readonly<number[]>, step: number): void {
  const sortedValues: number[] = []
  let sum = 0
  let minimum = Infinity
  let maximum = -Infinity
  let index = 0
  while (index < values.length) {
    let position = 0
    while (position < sortedValues.length && sortedValues[position] <= values[index]) {
      position++
    }
    sortedValues.splice(position, 0, values[index])
    sum += values[index]
    minimum = Math.min(minimum, values[index])
    maximum = Math.max(maximum, values[index])
    index++
  }
  const isFilled = values.length > 0
  const middle = Math.floor(values.length / 2)
  const median = (values.length % 2 !== 0 ? sortedValues[middle] : (sortedValues[middle - 1] + sortedValues[middle]) / 2)
  assert.strictEqual(series.length(), values.length, `Step ${step}: length should be ${values.length}, encountered ${series.length()}`)
  assert.strictEqual(series.series().toString(), values.toString(), `Step ${step}: series should be ${values}, encountered ${series.series()}`)
  assert.strictEqual(series.atSeriesBegin(), values[0], `Step ${step}: atSeriesBegin should be ${values[0]}, encountered ${series.atSeriesBegin()}`)
  assert.strictEqual(series.atSeriesEnd(), values[values.length - 1], `Step ${step}: atSeriesEnd should be ${values[values.length - 1]}, encountered ${series.atSeriesEnd()}`)
  assert.strictEqual(series.sum(), (isFilled ? sum : undefined), `Step ${step}: sum should be ${sum}, encountered ${series.sum()}`)
  assert.strictEqual(series.average(), (isFilled ? sum / values.length : undefined), `Step ${step}: average should be ${sum / values.length}, encountered ${series.average()}`)
  assert.strictEqual(series.median(), (isFilled ? median : undefined), `Step ${step}: median should be ${median}, encountered ${series.median()}`)
  assert.strictEqual(series.minimum(), (isFilled ? minimum : undefined), `Step ${step}: minimum should be ${minimum}, encountered ${series.minimum()}`)
  assert.strictEqual(series.maximum(), (isFilled ? maximum : undefined), `Step ${step}: maximum should be ${maximum}, encountered ${series.maximum()}`)
  index = 0
  while (index < values.length) {
    assert.strictEqual(series.get(index), values[index], `Step ${step}: get(${index}) should be ${values[index]}, encountered ${series.get(index)}`)
    index++
  }
  let cutoff = -6
  while (cutoff <= 6) {
    let above = 0
    index = 0
    while (index < values.length) {
      if (values[index] > cutoff) { above++ }
      index++
    }
    assert.strictEqual(series.numberOfValuesAbove(cutoff), (isFilled ? above : undefined), `Step ${step}: numberOfValuesAbove(${cutoff}) should be ${above}, encountered ${series.numberOfValuesAbove(cutoff)}`)
    assert.strictEqual(series.numberOfValuesEqualOrBelow(cutoff), (isFilled ? values.length - above : undefined), `Step ${step}: numberOfValuesEqualOrBelow(${cutoff}) should be ${values.length - above}, encountered ${series.numberOfValuesEqualOrBelow(cutoff)}`)
    cutoff += 0.5
  }
}

function testLength (series: Readonly<Series>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.length(), expectedValue, `Expected length should be ${expectedValue}, encountered ${series.length()}`)
}

function testSeries (series: Readonly<Series>, expectedValue: Readonly<number[]>) {
  assert.strictEqual(series.series().toString(), expectedValue.toString(), `Expected series to be ${expectedValue}, encountered ${series.series()}`)
}

function testGet (series: Readonly<Series>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.get(position), expectedValue, `Expected get(${position}) to be ${expectedValue}, encountered ${series.get(position)}`)
}

function testAtSeriesBegin (series: Readonly<Series>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.atSeriesBegin(), expectedValue, `Expected atSeriesBegin to be ${expectedValue}, encountered ${series.atSeriesBegin()}`)
}

function testAtSeriesEnd (series: Readonly<Series>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.atSeriesEnd(), expectedValue, `Expected atSeriesEnd to be ${expectedValue}, encountered ${series.atSeriesEnd()}`)
}

function testNumberOfValuesAbove (series: Readonly<Series>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.numberOfValuesAbove(cutoff), expectedValue, `Expected numberOfValuesAbove(${cutoff}) to be ${expectedValue}, encountered ${series.numberOfValuesAbove(cutoff)}`)
}

function testNumberOfValuesEqualOrBelow (series: Readonly<Series>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.numberOfValuesEqualOrBelow(cutoff), expectedValue, `Expected numberOfValuesEqualOrBelow(${cutoff}) to be ${expectedValue}, encountered ${series.numberOfValuesEqualOrBelow(cutoff)}`)
}

function testSum (series: Readonly<Series>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.sum(), expectedValue, `Expected sum to be ${expectedValue}, encountered ${series.sum()}`)
}

function testAverage (series: Readonly<Series>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.average(), expectedValue, `Expected average to be ${expectedValue}, encountered ${series.average()}`)
}

function testMedian (series: Readonly<Series>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.median(), expectedValue, `Expected median to be ${expectedValue}, encountered ${series.median()}`)
}

function testMinimum (series: Readonly<Series>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.minimum(), expectedValue, `Expected minimum to be ${expectedValue}, encountered ${series.minimum()}`)
}

function testMaximum (series: Readonly<Series>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.maximum(), expectedValue, `Expected maximum to be ${expectedValue}, encountered ${series.maximum()}`)
}
