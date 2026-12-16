/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file Tests of the Weighed Series object:
 * - Initialisation, pushes and pushing out of the series, with zero and varying weights
 * - Edge_01 to _06: only zero weights, zero weights after a valid start, another default value, undefined values, which are ignored, and undefined
 *   weights, which count as 1
 * - Input_01: NaN values, which are ignored without shifting the series, and NaN and negative weights, which count as 0.01
 * - Get_01: the values at every position, and at positions that don't exist
 * - AverageWeight_01: the average weight, before and after the series shifts
 * - Unlimited_01: a series without a maximum length and without a default value
 * - A reset, and the reuse of the series after a reset, against a fresh series
 * - Reference_01 to _04: seeded sequences with invalid values and weights, compared after every push with the last valid values: series of 1, 3
 *   and 7 values, and an unlimited series
 *
 * Test coverage:
 *  - Statement coverage: 100%
 *  - Branch coverage: 100%
 *  - Function coverage: 100%
 *  - Line coverage: 100%
 */
// @vitest-environment node
import { test, assert, describe } from 'vitest'
import { createWeighedSeries } from './WeighedSeries.ts'
import type { WeighedSeries } from './WeighedSeries.ts'

describe('Initialisation of the Weighed Series object', () => {
/**
 * @description Test behaviour for no datapoints
 */
  test('Series behaviour with an empty weighed series', () => {
    const dataSeries = createWeighedSeries(3, undefined)
    testReliable(dataSeries, false)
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
    testReliableWeighted(dataSeries, false)
    testWeighedAverage(dataSeries, undefined)
    testMedian(dataSeries, undefined)
    testMinimum(dataSeries, undefined)
    testMaximum(dataSeries, undefined)
  })
})

describe('Test behaviour of the Weighed Series object when data is pushed', () => {
  /**
   * @description Test behaviour for a single datapoint
   */
  test('Series behaviour with a single pushed value. Series = [9]', () => {
    const dataSeries = createWeighedSeries(3, undefined)
    dataSeries.push(9, 1)
    testReliable(dataSeries, true)
    testLength(dataSeries, 1)
    testSeries(dataSeries, [9])
    testAtSeriesBegin(dataSeries, 9)
    testAtSeriesEnd(dataSeries, 9)
    testNumberOfValuesAbove(dataSeries, 0, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 1)
    testSum(dataSeries, 9)
    testAverage(dataSeries, 9)
    testReliableWeighted(dataSeries, true)
    testWeighedAverage(dataSeries, 9)
    testMedian(dataSeries, 9)
    testMinimum(dataSeries, 9)
    testMaximum(dataSeries, 9)
  })

  test('Series behaviour with a second pushed value. Series = [9, 3]', () => {
    const dataSeries = createWeighedSeries(3, undefined)
    dataSeries.push(9, 1)
    dataSeries.push(3, 0)
    testReliable(dataSeries, true)
    testLength(dataSeries, 2)
    testSeries(dataSeries, [9, 3])
    testAtSeriesBegin(dataSeries, 9)
    testAtSeriesEnd(dataSeries, 3)
    testNumberOfValuesAbove(dataSeries, 0, 2)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 2)
    testSum(dataSeries, 12)
    testAverage(dataSeries, 6)
    testReliableWeighted(dataSeries, true)
    testWeighedAverage(dataSeries, 9)
    testMedian(dataSeries, 6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 9)
  })

  test('Series behaviour with a third pushed value. Series = [9, 3, 6]', () => {
    const dataSeries = createWeighedSeries(3, undefined)
    dataSeries.push(9, 1)
    dataSeries.push(3, 0)
    dataSeries.push(6, 1)
    testReliable(dataSeries, true)
    testLength(dataSeries, 3)
    testSeries(dataSeries, [9, 3, 6])
    testAtSeriesBegin(dataSeries, 9)
    testAtSeriesEnd(dataSeries, 6)
    testNumberOfValuesAbove(dataSeries, 0, 3)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 3)
    testSum(dataSeries, 18)
    testAverage(dataSeries, 6)
    testReliableWeighted(dataSeries, true)
    testWeighedAverage(dataSeries, 7.5)
    testMedian(dataSeries, 6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 9)
  })
})

describe('Test behaviour of the Weighed Series object when data is pushed out again', () => {
  test('Series behaviour with a fourth pushed value and varying weights. Series = [3, 6, 12]', () => {
    const dataSeries = createWeighedSeries(3, undefined)
    dataSeries.push(9, 0)
    dataSeries.push(3, 0)
    dataSeries.push(6, 1)
    dataSeries.push(12, 1)
    testReliable(dataSeries, true)
    testLength(dataSeries, 3)
    testSeries(dataSeries, [3, 6, 12])
    testAtSeriesBegin(dataSeries, 3)
    testAtSeriesEnd(dataSeries, 12)
    testNumberOfValuesAbove(dataSeries, 0, 3)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 2)
    testSum(dataSeries, 21)
    testAverage(dataSeries, 7)
    testReliableWeighted(dataSeries, true)
    testWeighedAverage(dataSeries, 9)
    testMedian(dataSeries, 6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 12)
  })

  test('Series behaviour with a fifth pushed value and different weights. Series = [6, 12, -3]', () => {
    const dataSeries = createWeighedSeries(3, undefined)
    dataSeries.push(9, 1)
    dataSeries.push(3, 1)
    dataSeries.push(6, 1)
    dataSeries.push(12, 1)
    dataSeries.push(-3, 0.5)
    testReliable(dataSeries, true)
    testLength(dataSeries, 3)
    testSeries(dataSeries, [6, 12, -3])
    testAtSeriesBegin(dataSeries, 6)
    testAtSeriesEnd(dataSeries, -3)
    testNumberOfValuesAbove(dataSeries, 0, 2)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 1)
    testNumberOfValuesAbove(dataSeries, 10, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 2)
    testSum(dataSeries, 15)
    testAverage(dataSeries, 5)
    testReliableWeighted(dataSeries, true)
    testWeighedAverage(dataSeries, 6.6)
    testMedian(dataSeries, 6)
    testMinimum(dataSeries, -3)
    testMaximum(dataSeries, 12)
  })

  test('Series behaviour pushing out the min and max value and forcing a recalculate of min/max via the array.', () => {
    const dataSeries = createWeighedSeries(3, undefined)
    dataSeries.push(9, 1)
    dataSeries.push(3, 1)
    dataSeries.push(6, 1)
    testReliable(dataSeries, true)
    testLength(dataSeries, 3)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 9)
    dataSeries.push(6, 1)
    testLength(dataSeries, 3)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 6)
    dataSeries.push(6, 1)
    testLength(dataSeries, 3)
    testMinimum(dataSeries, 6)
    testMaximum(dataSeries, 6)
  })

  test('Series behaviour pushing out the min and max value, replacing them just in time.', () => {
    const dataSeries = createWeighedSeries(3, undefined)
    dataSeries.push(9, 1)
    dataSeries.push(3, 1)
    dataSeries.push(6, 1)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 9)
    dataSeries.push(12, 1)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 12)
    dataSeries.push(1, 1)
    testMinimum(dataSeries, 1)
    testMaximum(dataSeries, 12)
  })
})

describe('Test Edge cases of the Weighed Series', () => {
  test('Edge_01: Series behaviour when only 0-weighted values are inserted', () => {
    const dataSeries = createWeighedSeries(3, undefined)
    dataSeries.push(9, 0)
    dataSeries.push(3, 0)
    dataSeries.push(6, 0)
    dataSeries.push(12, 0)
    testReliable(dataSeries, true)
    testLength(dataSeries, 3)
    testSeries(dataSeries, [3, 6, 12])
    testAtSeriesBegin(dataSeries, 3)
    testAtSeriesEnd(dataSeries, 12)
    testNumberOfValuesAbove(dataSeries, 0, 3)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 2)
    testSum(dataSeries, 21)
    testAverage(dataSeries, 7)
    testReliableWeighted(dataSeries, false)
    testWeighedAverage(dataSeries, undefined)
    testMedian(dataSeries, 6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 12)
  })

  test('Edge_02: Series behaviour when only 0-weighted values are inserted after a valid start', () => {
    const dataSeries = createWeighedSeries(3, undefined)
    dataSeries.push(9, 0)
    dataSeries.push(3, 0)
    dataSeries.push(6, 1)
    dataSeries.push(12, 1)
    testReliable(dataSeries, true)
    testLength(dataSeries, 3)
    testSeries(dataSeries, [3, 6, 12])
    testAtSeriesBegin(dataSeries, 3)
    testAtSeriesEnd(dataSeries, 12)
    testNumberOfValuesAbove(dataSeries, 0, 3)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 2)
    testSum(dataSeries, 21)
    testAverage(dataSeries, 7)
    testWeighedAverage(dataSeries, 9)
    testMedian(dataSeries, 6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 12)
    dataSeries.push(9, 0)
    dataSeries.push(3, 0)
    dataSeries.push(6, 0)
    dataSeries.push(12, 0)
    testReliable(dataSeries, true)
    testLength(dataSeries, 3)
    testSeries(dataSeries, [3, 6, 12])
    testAtSeriesBegin(dataSeries, 3)
    testAtSeriesEnd(dataSeries, 12)
    testNumberOfValuesAbove(dataSeries, 0, 3)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 2)
    testSum(dataSeries, 21)
    testAverage(dataSeries, 7)
    testReliableWeighted(dataSeries, false)
    testWeighedAverage(dataSeries, undefined)
    testMedian(dataSeries, 6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 12)
  })

  test('Edge_03: Series behaviour when only 0-weighted values are inserted after a valid start, with different default value', () => {
    const dataSeries = createWeighedSeries(3, 14)
    testReliable(dataSeries, false)
    testLength(dataSeries, 0)
    testSeries(dataSeries, [])
    testAtSeriesBegin(dataSeries, undefined)
    testAtSeriesEnd(dataSeries, undefined)
    testNumberOfValuesAbove(dataSeries, 0, undefined)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, undefined)
    testNumberOfValuesAbove(dataSeries, 10, undefined)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, undefined)
    testSum(dataSeries, undefined)
    testAverage(dataSeries, 14)
    testReliableWeighted(dataSeries, false)
    testWeighedAverage(dataSeries, 14)
    testMedian(dataSeries, undefined)
    testMinimum(dataSeries, undefined)
    testMaximum(dataSeries, undefined)
    dataSeries.push(9, 0)
    dataSeries.push(3, 0)
    dataSeries.push(6, 1)
    dataSeries.push(12, 1)
    testReliable(dataSeries, true)
    testLength(dataSeries, 3)
    testSeries(dataSeries, [3, 6, 12])
    testAtSeriesBegin(dataSeries, 3)
    testAtSeriesEnd(dataSeries, 12)
    testNumberOfValuesAbove(dataSeries, 0, 3)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 2)
    testSum(dataSeries, 21)
    testAverage(dataSeries, 7)
    testReliableWeighted(dataSeries, true)
    testWeighedAverage(dataSeries, 9)
    testMedian(dataSeries, 6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 12)
    dataSeries.push(9, 0)
    dataSeries.push(3, 0)
    dataSeries.push(6, 0)
    dataSeries.push(12, 0)
    testReliable(dataSeries, true)
    testLength(dataSeries, 3)
    testSeries(dataSeries, [3, 6, 12])
    testAtSeriesBegin(dataSeries, 3)
    testAtSeriesEnd(dataSeries, 12)
    testNumberOfValuesAbove(dataSeries, 0, 3)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 2)
    testSum(dataSeries, 21)
    testAverage(dataSeries, 7)
    testReliableWeighted(dataSeries, false)
    testWeighedAverage(dataSeries, 14)
    testMedian(dataSeries, 6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 12)
  })

  // Like in the other weighted series, an undefined value is ignored, but an undefined weight counts as the default weight of 1
  test('Edge_04: Series behaviour when undefined values and undefined weights are inserted at the start', () => {
    const dataSeries = createWeighedSeries(3, undefined)
    dataSeries.push(undefined as unknown as number, 1)
    dataSeries.push(3, undefined as unknown as number)
    dataSeries.push(undefined as unknown as number, 1)
    dataSeries.push(12, undefined as unknown as number)
    testReliable(dataSeries, true)
    testLength(dataSeries, 2)
    testSeries(dataSeries, [3, 12])
    testAtSeriesBegin(dataSeries, 3)
    testAtSeriesEnd(dataSeries, 12)
    testNumberOfValuesAbove(dataSeries, 0, 2)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 1)
    testSum(dataSeries, 15)
    testAverage(dataSeries, 7.5)
    testReliableWeighted(dataSeries, true)
    testWeighedAverage(dataSeries, 7.5)
    testAverageWeight(dataSeries, 1)
    testMedian(dataSeries, 7.5)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 12)
  })

  test('Edge_05: Series behaviour when undefined values are inserted after some valid points', () => {
    const dataSeries = createWeighedSeries(3, undefined)
    dataSeries.push(9, 1)
    dataSeries.push(3, 1)
    dataSeries.push(6, 1)
    dataSeries.push(12, 1)
    testReliable(dataSeries, true)
    testLength(dataSeries, 3)
    testSeries(dataSeries, [3, 6, 12])
    testAtSeriesBegin(dataSeries, 3)
    testAtSeriesEnd(dataSeries, 12)
    testNumberOfValuesAbove(dataSeries, 0, 3)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 2)
    testSum(dataSeries, 21)
    testAverage(dataSeries, 7)
    testWeighedAverage(dataSeries, 7)
    testMedian(dataSeries, 6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 12)
    dataSeries.push(undefined as unknown as number, 1)
    dataSeries.push(undefined as unknown as number, 1)
    dataSeries.push(undefined as unknown as number, 1)
    dataSeries.push(undefined as unknown as number, 1)
    testReliable(dataSeries, true)
    testLength(dataSeries, 3)
    testSeries(dataSeries, [3, 6, 12])
    testAtSeriesBegin(dataSeries, 3)
    testAtSeriesEnd(dataSeries, 12)
    testNumberOfValuesAbove(dataSeries, 0, 3)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 2)
    testSum(dataSeries, 21)
    testAverage(dataSeries, 7)
    testReliableWeighted(dataSeries, true)
    testWeighedAverage(dataSeries, 7)
    testMedian(dataSeries, 6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 12)
  })

  test('Edge_06: Series behaviour when undefined-weighted values are inserted, which count with the default weight of 1', () => {
    const dataSeries = createWeighedSeries(3, undefined)
    dataSeries.push(9, 1)
    dataSeries.push(3, 1)
    dataSeries.push(6, 1)
    dataSeries.push(12, 1)
    testReliable(dataSeries, true)
    testLength(dataSeries, 3)
    testSeries(dataSeries, [3, 6, 12])
    testAtSeriesBegin(dataSeries, 3)
    testAtSeriesEnd(dataSeries, 12)
    testNumberOfValuesAbove(dataSeries, 0, 3)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 1)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 2)
    testSum(dataSeries, 21)
    testAverage(dataSeries, 7)
    testReliableWeighted(dataSeries, true)
    testWeighedAverage(dataSeries, 7)
    testMedian(dataSeries, 6)
    testMinimum(dataSeries, 3)
    testMaximum(dataSeries, 12)
    dataSeries.push(1, undefined as unknown as number)
    dataSeries.push(2, undefined as unknown as number)
    dataSeries.push(4, undefined as unknown as number)
    dataSeries.push(8, undefined as unknown as number)
    testReliable(dataSeries, true)
    testLength(dataSeries, 3)
    testSeries(dataSeries, [2, 4, 8])
    testAtSeriesBegin(dataSeries, 2)
    testAtSeriesEnd(dataSeries, 8)
    testNumberOfValuesAbove(dataSeries, 0, 3)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfValuesAbove(dataSeries, 10, 0)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, 3)
    testSum(dataSeries, 14)
    testAverage(dataSeries, 4.666666666666667)
    testReliableWeighted(dataSeries, true)
    testWeighedAverage(dataSeries, 4.666666666666667)
    testAverageWeight(dataSeries, 1)
    testMedian(dataSeries, 4)
    testMinimum(dataSeries, 2)
    testMaximum(dataSeries, 8)
  })
})

describe('Test behaviour of the Weighed Series object when reset', () => {
  test('Series behaviour with five pushed values followed by a reset, Series = []', () => {
    const dataSeries = createWeighedSeries(3, undefined)
    dataSeries.push(9, 1)
    dataSeries.push(3, 1)
    dataSeries.push(6, 1)
    dataSeries.push(12, 1)
    dataSeries.push(-3, 1)
    testSeries(dataSeries, [6, 12, -3])
    dataSeries.reset()
    testLength(dataSeries, 0)
    testAtSeriesBegin(dataSeries, undefined)
    testAtSeriesEnd(dataSeries, undefined)
    testNumberOfValuesAbove(dataSeries, 0, undefined)
    testNumberOfValuesEqualOrBelow(dataSeries, 0, undefined)
    testNumberOfValuesAbove(dataSeries, 10, undefined)
    testNumberOfValuesEqualOrBelow(dataSeries, 10, undefined)
    testSum(dataSeries, undefined)
    testAverage(dataSeries, undefined)
    testWeighedAverage(dataSeries, undefined)
    testMedian(dataSeries, undefined)
    testReliable(dataSeries, false)
    testReliableWeighted(dataSeries, false)
    testAverageWeight(dataSeries, undefined)
  })

  // After the reset, fewer values are pushed than the series holds, so a weight or weighted value left from before the reset would show up
  test('Series behaviour after a reset, with new values and weights, against a fresh series', () => {
    const dataSeries = createWeighedSeries(3, 14)
    dataSeries.push(9, 1)
    dataSeries.push(3, 2)
    dataSeries.push(6, 0.5)
    dataSeries.push(12, 1)
    dataSeries.reset()
    testWeighedAverage(dataSeries, 14)
    dataSeries.push(4, 2)
    dataSeries.push(-2, 0.5)
    const freshSeries = createWeighedSeries(3, 14)
    freshSeries.push(4, 2)
    freshSeries.push(-2, 0.5)
    testSeries(dataSeries, [4, -2])
    testSum(dataSeries, freshSeries.sum())
    testAverage(dataSeries, freshSeries.average())
    testWeighedAverage(dataSeries, 2.8) // (4 * 2 - 2 * 0.5) / 2.5
    testWeighedAverage(freshSeries, 2.8)
    testAverageWeight(dataSeries, 1.25)
    testReliableWeighted(dataSeries, true)
  })
})

describe('Test of invalid input to the Weighed Series object', () => {
  // A NaN value is ignored, so it doesn't push out a value either. Like in the other weighted series, a NaN or negative weight counts as 0.01
  test('Input_01: NaN values are ignored without shifting the series, and NaN and negative weights count as 0.01', () => {
    const dataSeries = createWeighedSeries(3, undefined)
    dataSeries.push(9, 1)
    dataSeries.push(3, 2)
    dataSeries.push(6, 0.5)
    dataSeries.push(NaN, 1)
    dataSeries.push(NaN, NaN)
    testLength(dataSeries, 3)
    testSeries(dataSeries, [9, 3, 6])
    testWeighedAverage(dataSeries, 5.142857142857143) // (9 * 1 + 3 * 2 + 6 * 0.5) / 3.5 = 36 / 7
    testAverageWeight(dataSeries, 1.1666666666666667) // 3.5 / 3
    dataSeries.push(12, NaN)
    dataSeries.push(4, -2)
    testSeries(dataSeries, [6, 12, 4])
    testReliableWeighted(dataSeries, true)
    testWeighedAverage(dataSeries, 6.076923076923077) // (6 * 0.5 + 12 * 0.01 + 4 * 0.01) / 0.52
    testAverageWeight(dataSeries, 0.17333333333333334) // 0.52 / 3
  })
})

describe('Test of the positions and weights of the Weighed Series object', () => {
  test('Get_01: Values at every position of a series of 3 values, and at positions that don\'t exist', () => {
    const dataSeries = createWeighedSeries(3, undefined)
    dataSeries.push(9, 1)
    dataSeries.push(3, 1)
    dataSeries.push(6, 1)
    dataSeries.push(12, 1)
    testGet(dataSeries, 0, 3)
    testGet(dataSeries, 1, 6)
    testGet(dataSeries, 2, 12)
    testGet(dataSeries, 3, undefined)
    testGet(dataSeries, -1, undefined)
    testGet(dataSeries, 1.5, undefined)
  })

  test('AverageWeight_01: The average weight of an empty series, and before and after the series shifts', () => {
    const dataSeries = createWeighedSeries(3, 14)
    testAverageWeight(dataSeries, undefined)
    dataSeries.push(9, 1)
    testAverageWeight(dataSeries, 1)
    dataSeries.push(3, 0.5)
    dataSeries.push(6, 2)
    testAverageWeight(dataSeries, 1.1666666666666667) // 3.5 / 3
    dataSeries.push(12, 0)
    testAverageWeight(dataSeries, 0.8333333333333334) // 2.5 / 3
    testWeighedAverage(dataSeries, 5.4) // (3 * 0.5 + 6 * 2 + 12 * 0) / 2.5
  })

  test('Unlimited_01: A series without a maximum length and without a default value keeps every value', () => {
    const dataSeries = createWeighedSeries()
    testAverage(dataSeries, undefined)
    testWeighedAverage(dataSeries, undefined)
    let value = 1
    while (value <= 100) {
      dataSeries.push(value, value)
      value++
    }
    testLength(dataSeries, 100)
    testAtSeriesBegin(dataSeries, 1)
    testAtSeriesEnd(dataSeries, 100)
    testSum(dataSeries, 5050)
    testAverage(dataSeries, 50.5)
    testWeighedAverage(dataSeries, 67) // The sum of the squares, 338350, divided by 5050
    testAverageWeight(dataSeries, 50.5)
  })
})

/**
 * These compare the series after every push with the last valid values of a seeded sequence. About 1 in 6 datapoints has a NaN or undefined value,
 * which the series has to ignore, or a NaN, negative or missing weight, which counts as 0.01 or 1. The reference sums the values, weights and
 * weighted values in the same order as the series, so every result can be compared exactly
 */
describe('Test behaviour of the Weighed Series object against the last valid datapoints', () => {
  test('Reference_01: Series of 1 value over 300 datapoints, without a default value', () => {
    runReferenceSequence(1, undefined, 1)
  })

  test('Reference_02: Series of 3 values over 300 datapoints, with a default value of 14', () => {
    runReferenceSequence(3, 14, 2)
  })

  test('Reference_03: Series of 7 values over 300 datapoints, with a default value of 0', () => {
    runReferenceSequence(7, 0, 3)
  })

  test('Reference_04: Unlimited series over 300 datapoints, with a default value of 14', () => {
    runReferenceSequence(0, 14, 4)
  })
})

interface ReferencePoint {
  readonly value: number
  readonly weight: number
}

interface SeededRandom {
  next(): number
}

function createSeededRandom (seed: number): SeededRandom {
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
 * @description Pushes a seeded sequence into a series and compares it after every push with the last valid values. Weights include 0, so
 * a series of zero weights also occurs
 */
function runReferenceSequence (maxSeriesLength: number, defaultValue: number | undefined, seed: number): void {
  const dataSeries = createWeighedSeries(maxSeriesLength, defaultValue)
  const points: ReferencePoint[] = []
  const random = createSeededRandom(seed)
  const weights = [0, 0.5, 1, 2]
  let step = 0
  while (step < 300) {
    const value = (Math.floor(random.next() * 33) - 16) / 8
    const weight = weights[Math.floor(random.next() * weights.length)]
    let storedWeight: number | undefined
    switch (Math.floor(random.next() * 30)) {
      case 0:
        dataSeries.push(NaN, weight)
        break
      case 1:
        dataSeries.push(undefined as unknown as number, weight)
        break
      case 2:
        dataSeries.push(value, NaN)
        storedWeight = 0.01
        break
      case 3:
        dataSeries.push(value, -weight - 1)
        storedWeight = 0.01
        break
      case 4:
        dataSeries.push(value)
        storedWeight = 1
        break
      default:
        dataSeries.push(value, weight)
        storedWeight = weight
    }
    if (storedWeight !== undefined) {
      points.push({ value, weight: storedWeight })
      if (maxSeriesLength > 0 && points.length > maxSeriesLength) { points.shift() }
    }
    testAgainstReference(dataSeries, points, defaultValue, step)
    step++
  }
}

function testAgainstReference (series: Readonly<WeighedSeries>, points: Readonly<ReferencePoint[]>, defaultValue: number | undefined, step: number): void {
  const values: number[] = []
  let sum = 0
  let weightSum = 0
  let weightedSum = 0
  let minimum = Infinity
  let maximum = -Infinity
  let index = 0
  while (index < points.length) {
    values.push(points[index].value)
    sum += points[index].value
    weightSum += points[index].weight
    weightedSum += points[index].value * points[index].weight
    minimum = Math.min(minimum, points[index].value)
    maximum = Math.max(maximum, points[index].value)
    index++
  }
  const isFilled = points.length > 0
  const expectedSum = (isFilled ? sum : undefined)
  const expectedAverage = (isFilled ? sum / points.length : defaultValue)
  const expectedWeighedAverage = (isFilled && weightSum !== 0 ? weightedSum / weightSum : defaultValue)
  const expectedAverageWeight = (isFilled ? weightSum / points.length : undefined)
  assert.strictEqual(series.length(), points.length, `Step ${step}: length should be ${points.length}, encountered ${series.length()}`)
  assert.strictEqual(series.series().toString(), values.toString(), `Step ${step}: series should be ${values}, encountered ${series.series()}`)
  assert.strictEqual(series.atSeriesBegin(), values[0], `Step ${step}: atSeriesBegin should be ${values[0]}, encountered ${series.atSeriesBegin()}`)
  assert.strictEqual(series.atSeriesEnd(), values[values.length - 1], `Step ${step}: atSeriesEnd should be ${values[values.length - 1]}, encountered ${series.atSeriesEnd()}`)
  assert.strictEqual(series.sum(), expectedSum, `Step ${step}: sum should be ${expectedSum}, encountered ${series.sum()}`)
  assert.strictEqual(series.average(), expectedAverage, `Step ${step}: average should be ${expectedAverage}, encountered ${series.average()}`)
  assert.strictEqual(series.weighedAverage(), expectedWeighedAverage, `Step ${step}: weighedAverage should be ${expectedWeighedAverage}, encountered ${series.weighedAverage()}`)
  assert.strictEqual(series.averageWeight(), expectedAverageWeight, `Step ${step}: averageWeight should be ${expectedAverageWeight}, encountered ${series.averageWeight()}`)
  assert.strictEqual(series.minimum(), (isFilled ? minimum : undefined), `Step ${step}: minimum should be ${minimum}, encountered ${series.minimum()}`)
  assert.strictEqual(series.maximum(), (isFilled ? maximum : undefined), `Step ${step}: maximum should be ${maximum}, encountered ${series.maximum()}`)
  assert.strictEqual(series.reliable(), isFilled, `Step ${step}: reliable should be ${isFilled}, encountered ${series.reliable()}`)
  assert.strictEqual(series.reliableWeighted(), isFilled && weightSum > 0, `Step ${step}: reliableWeighted should be ${isFilled && weightSum > 0}, encountered ${series.reliableWeighted()}`)
  index = 0
  while (index <= points.length) {
    assert.strictEqual(series.get(index), values[index], `Step ${step}: get(${index}) should be ${values[index]}, encountered ${series.get(index)}`)
    index++
  }
}

function testLength (series: Readonly<WeighedSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.length(), expectedValue, `Expected length should be ${expectedValue}, encountered ${series.length()}`)
}

function testSeries (series: Readonly<WeighedSeries>, expectedValue: Readonly<number[]>) {
  assert.strictEqual(series.series().toString(), expectedValue.toString(), `Expected series to be ${expectedValue}, encountered ${series.series()}`)
}

function testGet (series: Readonly<WeighedSeries>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.get(position), expectedValue, `Expected get(${position}) to be ${expectedValue}, encountered ${series.get(position)}`)
}

function testAtSeriesBegin (series: Readonly<WeighedSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.atSeriesBegin(), expectedValue, `Expected atSeriesBegin to be ${expectedValue}, encountered ${series.atSeriesBegin()}`)
}

function testAtSeriesEnd (series: Readonly<WeighedSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.atSeriesEnd(), expectedValue, `Expected atSeriesEnd to be ${expectedValue}, encountered ${series.atSeriesEnd()}`)
}

function testNumberOfValuesAbove (series: Readonly<WeighedSeries>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.numberOfValuesAbove(cutoff), expectedValue, `Expected numberOfValuesAbove(${cutoff}) to be ${expectedValue}, encountered ${series.numberOfValuesAbove(cutoff)}`)
}

function testNumberOfValuesEqualOrBelow (series: Readonly<WeighedSeries>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.numberOfValuesEqualOrBelow(cutoff), expectedValue, `Expected numberOfValuesEqualOrBelow(${cutoff}) to be ${expectedValue}, encountered ${series.numberOfValuesEqualOrBelow(cutoff)}`)
}

function testSum (series: Readonly<WeighedSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.sum(), expectedValue, `Expected sum to be ${expectedValue}, encountered ${series.sum()}`)
}

function testAverage (series: Readonly<WeighedSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.average(), expectedValue, `Expected average to be ${expectedValue}, encountered ${series.average()}`)
}

function testWeighedAverage (series: Readonly<WeighedSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.weighedAverage(), expectedValue, `Expected weighedAverage to be ${expectedValue}, encountered ${series.weighedAverage()}`)
}

function testAverageWeight (series: Readonly<WeighedSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.averageWeight(), expectedValue, `Expected averageWeight to be ${expectedValue}, encountered ${series.averageWeight()}`)
}

function testMedian (series: Readonly<WeighedSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.median(), expectedValue, `Expected median to be ${expectedValue}, encountered ${series.median()}`)
}

function testMinimum (series: Readonly<WeighedSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.minimum(), expectedValue, `Expected minimum to be ${expectedValue}, encountered ${series.minimum()}`)
}

function testMaximum (series: Readonly<WeighedSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.maximum(), expectedValue, `Expected maximum to be ${expectedValue}, encountered ${series.maximum()}`)
}

function testReliable (series: Readonly<WeighedSeries>, expectedValue: Readonly<boolean>) {
  assert.strictEqual(series.reliable(), expectedValue, `Expected reliable to be ${expectedValue}, encountered ${series.reliable()}`)
}

function testReliableWeighted (series: Readonly<WeighedSeries>, expectedValue: Readonly<boolean>) {
  assert.strictEqual(series.reliableWeighted(), expectedValue, `Expected reliableWeighted to be ${expectedValue}, encountered ${series.reliableWeighted()}`)
}
