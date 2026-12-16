/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file Tests of the WLS Linear Series:
 * - Initialisation, pushes and pushing out of the series on y = 3x - 6, unweighted and with uniform weights
 * - Noisy data with uniform, non-uniform and halved weights, with the variances of the residuals, slope, y values and projections
 * - The Galton dataset, with OLS and with WLS
 * - Edge_01 to _07: horizontal, vertical, identical and weightless series, also after a valid series, and the recovery afterwards
 * - Edge_08: a single datapoint, for which rounding leaves the denominator above 0
 * - A reset, and the reuse of the series after a reset, against a fresh series
 * - Input_01: invalid datapoints, which are ignored without shifting the series, and a missing weight, which counts as 1
 * - Weights_01: a datapoint without weight, which leaves the fit unchanged
 * - Weights_02: an invalid or negative weight, which counts as 0.01
 * - ProjectY_01: projections of y values on noisy data, with uniform and non-uniform weights
 * - GoodnessOfFit_01: a poor fit, for which the goodness of fit stays at 0.01
 * - Rounding_01 to _05: a perfect line through non-dyadic values, horizontal lines through non-dyadic values, identical non-dyadic x values and
 *   perfect lines far from x = 0, where rounding leaves remainders instead of 0
 * - Rounding_06: a line far from x = 0 with exact sums, which stays reliable and exact
 * - STRESS_Theoretical_01 to _03: unlimited series of 10,000 datapoints, noisy and noiseless, with uniform and non-uniform weights
 * - STRESS_Theoretical_04 to _06: series of 200, 4 and 130 datapoints over 1,000,000 datapoints: noiseless, with x growing far from 0 (like
 *   workoutSegment.js) and with x around 0.02 and goodness of fit values as weights (like CyclicErrorFilter.js)
 * - STRESS_Theoretical_07: the absence of drift of the sums after 1,000,000 datapoints
 * - Unlimited_01: a series without a maximum length
 * - Reference_01 to _03: seeded sequences with invalid datapoints, compared after every push with a centred weighted least squares regression
 *   of the datapoints in the window: windows of 3 and 7 datapoints, and an unlimited series
 *
 * Test coverage:
 *  - Statement coverage: 97.22%
 *  - Branch coverage: 97.4%
 *  - Function coverage: 100%
 *  - Line coverage: 97.11%
 */
// @vitest-environment node
import { test, assert, describe } from 'vitest'
import { createWLSLinearSeries } from './WLSLinearSeries.ts'
import type { WLSLinearSeries } from './WLSLinearSeries.ts'

describe('Initialisation of the WLSLinearSeries', () => {
  test('Correct behaviour of a series after initialisation', () => {
    const dataSeries = createWLSLinearSeries(3)
    testLength(dataSeries, 0)
    testXLength(dataSeries, 0)
    testYLength(dataSeries, 0)
    testReliable(dataSeries, false)
    testGetX(dataSeries, 0, undefined)
    testGetY(dataSeries, 0, undefined)
    testXAtSeriesBegin(dataSeries, undefined)
    testYAtSeriesBegin(dataSeries, undefined)
    testXAtSeriesEnd(dataSeries, undefined)
    testYAtSeriesEnd(dataSeries, undefined)
    testNumberOfXValuesAbove(dataSeries, 0, undefined)
    testNumberOfYValuesAbove(dataSeries, 0, undefined)
    testNumberOfXValuesEqualOrBelow(dataSeries, 0, undefined)
    testNumberOfYValuesEqualOrBelow(dataSeries, 0, undefined)
    testNumberOfXValuesAbove(dataSeries, 10, undefined)
    testNumberOfYValuesAbove(dataSeries, 10, undefined)
    testNumberOfXValuesEqualOrBelow(dataSeries, 10, undefined)
    testNumberOfYValuesEqualOrBelow(dataSeries, 10, undefined)
    testXSum(dataSeries, undefined)
    testYSum(dataSeries, undefined)
    testAverageX(dataSeries, undefined)
    testAverageY(dataSeries, undefined)
    testMinimumX(dataSeries, undefined)
    testMinimumY(dataSeries, undefined)
    testMaximumX(dataSeries, undefined)
    testMaximumY(dataSeries, undefined)
    testMedianX(dataSeries, undefined)
    testMedianY(dataSeries, undefined)
    testXSeries(dataSeries, [])
    testYSeries(dataSeries, [])
    testSlopeEquals(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testResidualVarianceEquals(dataSeries, undefined)
    testSlopeVarianceEquals(dataSeries, undefined)
    testVarianceOfYEquals(dataSeries, undefined)
    testXProjectionVarianceEquals(dataSeries, 4, undefined)
  })
})

describe('Behaviour of the WLSLinearSeries after pushed data', () => {
  test('Correct behaviour of a series after several pushed values, function y = 3x - 6, noisefree, 1 datapoint', () => {
    const dataSeries = createWLSLinearSeries(3)
    testLength(dataSeries, 0)
    testXLength(dataSeries, 0)
    testYLength(dataSeries, 0)
    dataSeries.push(5, 9, 1)
    testLength(dataSeries, 1)
    testXLength(dataSeries, 1)
    testYLength(dataSeries, 1)
    testReliable(dataSeries, false)
    testGetX(dataSeries, 0, 5)
    testGetY(dataSeries, 0, 9)
    testXAtSeriesBegin(dataSeries, 5)
    testYAtSeriesBegin(dataSeries, 9)
    testXAtSeriesEnd(dataSeries, 5)
    testYAtSeriesEnd(dataSeries, 9)
    testNumberOfXValuesAbove(dataSeries, 0, 1)
    testNumberOfYValuesAbove(dataSeries, 0, 1)
    testNumberOfXValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfYValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfXValuesAbove(dataSeries, 10, 0)
    testNumberOfYValuesAbove(dataSeries, 10, 0)
    testNumberOfXValuesEqualOrBelow(dataSeries, 10, 1)
    testNumberOfYValuesEqualOrBelow(dataSeries, 10, 1)
    testXSum(dataSeries, 5)
    testYSum(dataSeries, 9)
    testAverageX(dataSeries, 5)
    testAverageY(dataSeries, 9)
    testMinimumX(dataSeries, 5)
    testMinimumY(dataSeries, 9)
    testMaximumX(dataSeries, 5)
    testMaximumY(dataSeries, 9)
    testMedianX(dataSeries, 5)
    testMedianY(dataSeries, 9)
    testXSeries(dataSeries, [5])
    testYSeries(dataSeries, [9])
    testSlopeEquals(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testResidualVarianceEquals(dataSeries, undefined)
    testSlopeVarianceEquals(dataSeries, undefined)
    testVarianceOfYEquals(dataSeries, undefined)
    testXProjectionVarianceEquals(dataSeries, 4, undefined)
  })

  test('Correct behaviour of a series after several pushed values, function y = 3x - 6, noisefree, 2 datapoints', () => {
    const dataSeries = createWLSLinearSeries(3)
    dataSeries.push(5, 9, 1)
    dataSeries.push(3, 3, 1)
    testLength(dataSeries, 2)
    testXLength(dataSeries, 2)
    testYLength(dataSeries, 2)
    testReliable(dataSeries, true)
    testGetX(dataSeries, 0, 5)
    testGetY(dataSeries, 0, 9)
    testGetX(dataSeries, 1, 3)
    testGetY(dataSeries, 1, 3)
    testXAtSeriesBegin(dataSeries, 5)
    testYAtSeriesBegin(dataSeries, 9)
    testXAtSeriesEnd(dataSeries, 3)
    testYAtSeriesEnd(dataSeries, 3)
    testNumberOfXValuesAbove(dataSeries, 0, 2)
    testNumberOfYValuesAbove(dataSeries, 0, 2)
    testNumberOfXValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfYValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfXValuesAbove(dataSeries, 10, 0)
    testNumberOfYValuesAbove(dataSeries, 10, 0)
    testNumberOfXValuesEqualOrBelow(dataSeries, 10, 2)
    testNumberOfYValuesEqualOrBelow(dataSeries, 10, 2)
    testXSum(dataSeries, 8)
    testYSum(dataSeries, 12)
    testAverageX(dataSeries, 4)
    testAverageY(dataSeries, 6)
    testMinimumX(dataSeries, 3)
    testMinimumY(dataSeries, 3)
    testMaximumX(dataSeries, 5)
    testMaximumY(dataSeries, 9)
    testMedianX(dataSeries, 4)
    testMedianY(dataSeries, 6)
    testXSeries(dataSeries, [5, 3])
    testYSeries(dataSeries, [9, 3])
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testResidualVarianceEquals(dataSeries, undefined)
    testSlopeVarianceEquals(dataSeries, undefined)
    testVarianceOfYEquals(dataSeries, 9)
    testXProjectionVarianceEquals(dataSeries, 4, undefined)
  })

  test('Correct behaviour of a series after several pushed values, function y = 3x - 6, noisefree, 3 datapoints', () => {
    const dataSeries = createWLSLinearSeries(3)
    dataSeries.push(5, 9, 1)
    dataSeries.push(3, 3, 1)
    dataSeries.push(4, 6, 1)
    testLength(dataSeries, 3)
    testXLength(dataSeries, 3)
    testYLength(dataSeries, 3)
    testReliable(dataSeries, true)
    testGetX(dataSeries, 0, 5)
    testGetY(dataSeries, 0, 9)
    testGetX(dataSeries, 1, 3)
    testGetY(dataSeries, 1, 3)
    testGetX(dataSeries, 2, 4)
    testGetY(dataSeries, 2, 6)
    testXAtSeriesBegin(dataSeries, 5)
    testYAtSeriesBegin(dataSeries, 9)
    testXAtSeriesEnd(dataSeries, 4)
    testYAtSeriesEnd(dataSeries, 6)
    testNumberOfXValuesAbove(dataSeries, 0, 3)
    testNumberOfYValuesAbove(dataSeries, 0, 3)
    testNumberOfXValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfYValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfXValuesAbove(dataSeries, 10, 0)
    testNumberOfYValuesAbove(dataSeries, 10, 0)
    testNumberOfXValuesEqualOrBelow(dataSeries, 10, 3)
    testNumberOfYValuesEqualOrBelow(dataSeries, 10, 3)
    testXSum(dataSeries, 12)
    testYSum(dataSeries, 18)
    testAverageX(dataSeries, 4)
    testAverageY(dataSeries, 6)
    testMinimumX(dataSeries, 3)
    testMinimumY(dataSeries, 3)
    testMaximumX(dataSeries, 5)
    testMaximumY(dataSeries, 9)
    testMedianX(dataSeries, 4)
    testMedianY(dataSeries, 6)
    testXSeries(dataSeries, [5, 3, 4])
    testYSeries(dataSeries, [9, 3, 6])
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testResidualVarianceEquals(dataSeries, 0)
    testSlopeVarianceEquals(dataSeries, 0)
    testVarianceOfYEquals(dataSeries, 6)
    testXProjectionVarianceEquals(dataSeries, 1, 0)
    testXProjectionVarianceEquals(dataSeries, 4, 0)
  })
})

describe('Behaviour of the WLSLinearSeries after pushed data with pushing out data', () => {
  test('Correct behaviour of a series after several pushed values, function y = 3x - 6, noisefree, 4 datapoints', () => {
    const dataSeries = createWLSLinearSeries(3)
    dataSeries.push(5, 9, 1)
    dataSeries.push(3, 3, 1)
    dataSeries.push(4, 6, 1)
    dataSeries.push(6, 12, 1)
    testLength(dataSeries, 3)
    testXLength(dataSeries, 3)
    testYLength(dataSeries, 3)
    testGetX(dataSeries, 0, 3)
    testGetY(dataSeries, 0, 3)
    testGetX(dataSeries, 1, 4)
    testGetY(dataSeries, 1, 6)
    testGetX(dataSeries, 2, 6)
    testGetY(dataSeries, 2, 12)
    testReliable(dataSeries, true)
    testXAtSeriesBegin(dataSeries, 3)
    testYAtSeriesBegin(dataSeries, 3)
    testXAtSeriesEnd(dataSeries, 6)
    testYAtSeriesEnd(dataSeries, 12)
    testNumberOfXValuesAbove(dataSeries, 0, 3)
    testNumberOfYValuesAbove(dataSeries, 0, 3)
    testNumberOfXValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfYValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfXValuesAbove(dataSeries, 10, 0)
    testNumberOfYValuesAbove(dataSeries, 10, 1)
    testNumberOfXValuesEqualOrBelow(dataSeries, 10, 3)
    testNumberOfYValuesEqualOrBelow(dataSeries, 10, 2)
    testXSum(dataSeries, 13)
    testYSum(dataSeries, 21)
    testAverageX(dataSeries, 4.333333333333333)
    testAverageY(dataSeries, 7)
    testMinimumX(dataSeries, 3)
    testMinimumY(dataSeries, 3)
    testMaximumX(dataSeries, 6)
    testMaximumY(dataSeries, 12)
    testMedianX(dataSeries, 4)
    testMedianY(dataSeries, 6)
    testXSeries(dataSeries, [3, 4, 6])
    testYSeries(dataSeries, [3, 6, 12])
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testResidualVarianceEquals(dataSeries, 0)
    testSlopeVarianceEquals(dataSeries, 0)
    testVarianceOfYEquals(dataSeries, 14)
    testXProjectionVarianceEquals(dataSeries, 4, 0)
  })

  test('Correct behaviour of an unweighted series after several pushed values, function y = 3x - 6, noisefree, 5 datapoints', () => {
    const dataSeries = createWLSLinearSeries(3)
    dataSeries.push(5, 9, 1)
    dataSeries.push(3, 3, 1)
    dataSeries.push(4, 6, 1)
    dataSeries.push(6, 12, 1)
    dataSeries.push(1, -3, 1)
    testLength(dataSeries, 3)
    testXLength(dataSeries, 3)
    testYLength(dataSeries, 3)
    testReliable(dataSeries, true)
    testGetX(dataSeries, 0, 4)
    testGetY(dataSeries, 0, 6)
    testGetX(dataSeries, 1, 6)
    testGetY(dataSeries, 1, 12)
    testGetX(dataSeries, 2, 1)
    testGetY(dataSeries, 2, -3)
    testXAtSeriesBegin(dataSeries, 4)
    testYAtSeriesBegin(dataSeries, 6)
    testXAtSeriesEnd(dataSeries, 1)
    testYAtSeriesEnd(dataSeries, -3)
    testNumberOfXValuesAbove(dataSeries, 0, 3)
    testNumberOfYValuesAbove(dataSeries, 0, 2)
    testNumberOfXValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfYValuesEqualOrBelow(dataSeries, 0, 1)
    testNumberOfXValuesAbove(dataSeries, 10, 0)
    testNumberOfYValuesAbove(dataSeries, 10, 1)
    testNumberOfXValuesEqualOrBelow(dataSeries, 10, 3)
    testNumberOfYValuesEqualOrBelow(dataSeries, 10, 2)
    testXSum(dataSeries, 11)
    testYSum(dataSeries, 15)
    testAverageX(dataSeries, 3.6666666666666665)
    testAverageY(dataSeries, 5)
    testMinimumX(dataSeries, 1)
    testMinimumY(dataSeries, -3)
    testMaximumX(dataSeries, 6)
    testMaximumY(dataSeries, 12)
    testMedianX(dataSeries, 4)
    testMedianY(dataSeries, 6)
    testXSeries(dataSeries, [4, 6, 1])
    testYSeries(dataSeries, [6, 12, -3])
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testResidualVarianceEquals(dataSeries, 0)
    testSlopeVarianceEquals(dataSeries, 0)
    testVarianceOfYEquals(dataSeries, 38)
    testXProjectionVarianceEquals(dataSeries, 4, 0)
  })

  test('Correct behaviour of a uniformly weighted series after several pushed values, function y = 3x - 6, noisefree, 5 datapoints', () => {
    const dataSeries = createWLSLinearSeries(3)
    dataSeries.push(5, 9, 0.5)
    dataSeries.push(3, 3, 0.5)
    dataSeries.push(4, 6, 0.5)
    dataSeries.push(6, 12, 0.5)
    dataSeries.push(1, -3, 0.5)
    testLength(dataSeries, 3)
    testXLength(dataSeries, 3)
    testYLength(dataSeries, 3)
    testReliable(dataSeries, true)
    testGetX(dataSeries, 0, 4)
    testGetY(dataSeries, 0, 6)
    testGetX(dataSeries, 1, 6)
    testGetY(dataSeries, 1, 12)
    testGetX(dataSeries, 2, 1)
    testGetY(dataSeries, 2, -3)
    testXAtSeriesBegin(dataSeries, 4)
    testYAtSeriesBegin(dataSeries, 6)
    testXAtSeriesEnd(dataSeries, 1)
    testYAtSeriesEnd(dataSeries, -3)
    testNumberOfXValuesAbove(dataSeries, 0, 3)
    testNumberOfYValuesAbove(dataSeries, 0, 2)
    testNumberOfXValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfYValuesEqualOrBelow(dataSeries, 0, 1)
    testNumberOfXValuesAbove(dataSeries, 10, 0)
    testNumberOfYValuesAbove(dataSeries, 10, 1)
    testNumberOfXValuesEqualOrBelow(dataSeries, 10, 3)
    testNumberOfYValuesEqualOrBelow(dataSeries, 10, 2)
    testXSum(dataSeries, 11)
    testYSum(dataSeries, 15)
    testAverageX(dataSeries, 3.6666666666666665)
    testAverageY(dataSeries, 5)
    testMinimumX(dataSeries, 1)
    testMinimumY(dataSeries, -3)
    testMaximumX(dataSeries, 6)
    testMaximumY(dataSeries, 12)
    testMedianX(dataSeries, 4)
    testMedianY(dataSeries, 6)
    testXSeries(dataSeries, [4, 6, 1])
    testYSeries(dataSeries, [6, 12, -3])
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testResidualVarianceEquals(dataSeries, 0)
    testSlopeVarianceEquals(dataSeries, 0)
    testVarianceOfYEquals(dataSeries, 38)
    testXProjectionVarianceEquals(dataSeries, 4, 0)
  })
})

describe('Behaviour of the WLSLinearSeries with noisy data', () => {
  test('Series with 5 elements, with 2 noisy datapoints, ideal function y = 3x - 6, uniform weights', () => {
    const dataSeries = createWLSLinearSeries(5)
    dataSeries.push(5, 9, 1)
    dataSeries.push(3, 2, 1)
    dataSeries.push(4, 7, 1)
    dataSeries.push(6, 12, 1)
    dataSeries.push(1, -3, 1)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3.0675675675675675) // Theoretical noisefree value 3
    testInterceptEquals(dataSeries, -6.256756756756756) // Theoretical noisefree value -6
    testGoodnessOfFitEquals(dataSeries, 0.9863142179006205) // Ideal value 1
    testXProjectionEquals(dataSeries, 1, -3.1891891891891886) // Theoretical noisefree value -3
    testXProjectionEquals(dataSeries, 3, 2.9459459459459456) // Theoretical noisefree value 3
    testXProjectionEquals(dataSeries, 4, 6.013513513513514) // Theoretical noisefree value 6
    testXProjectionEquals(dataSeries, 5, 9.081081081081082) // Theoretical noisefree value 9
    testXProjectionEquals(dataSeries, 6, 12.148648648648647) // Theoretical noisefree value 12
    testResidualVarianceEquals(dataSeries, 0.6441441441441308) // Theoretical value: 0.6441441441441441
    testSlopeVarianceEquals(dataSeries, 0.043523252982711536) // Theoretical value: 0.043523252982712445
    testVarianceOfYEquals(dataSeries, 28.24) // Theoretical value: 28.24
    testXProjectionVarianceEquals(dataSeries, 1, 0.47005113221328454) // Theoretical value: 0.47005113221329436
    testXProjectionVarianceEquals(dataSeries, 3.8, 0.12882882882882615) // Theoretical value: 0.12882882882882882
    testXProjectionVarianceEquals(dataSeries, 6, 0.33948137326515004) // Theoretical value: 0.33948137326515704
  })

  test('Series with 5 elements, with 2 noisy datapoints, ideal function y = 3x - 6, non-uniform weights', () => {
    const dataSeries = createWLSLinearSeries(5)
    dataSeries.push(5, 9, 1)
    dataSeries.push(3, 2, 0.5)
    dataSeries.push(4, 7, 0.5)
    dataSeries.push(6, 12, 1)
    dataSeries.push(1, -3, 1)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3.034632034632035) // Theoretical noisefree value 3
    testInterceptEquals(dataSeries, -6.134199134199134) // Theoretical noisefree value -6
    testGoodnessOfFitEquals(dataSeries, 0.9926631153882663) // Ideal value 1
    testXProjectionEquals(dataSeries, 1, -3.0995670995670994) // Theoretical noisefree value -3
    testXProjectionEquals(dataSeries, 3, 2.9696969696969706) // Theoretical noisefree value 3
    testXProjectionEquals(dataSeries, 4, 6.004329004329005) // Theoretical noisefree value 6
    testXProjectionEquals(dataSeries, 5, 9.03896103896104) // Theoretical noisefree value 9
    testXProjectionEquals(dataSeries, 6, 12.073593073593075) // Theoretical noisefree value 12
    testResidualVarianceEquals(dataSeries, 0.32756132756135986) // Theoretical value: 0.32756132756132755
    testSlopeVarianceEquals(dataSeries, 0.02268823048044051) // Theoretical value: 0.022688230480438273
    testVarianceOfYEquals(dataSeries, 33.484375) // Theoretical value: 33.484375
    testXProjectionVarianceEquals(dataSeries, 1, 0.26942273695523106) // Theoretical value: 0.26942273695520447
    testXProjectionVarianceEquals(dataSeries, 6, 0.18434187265357915) // Theoretical value: 0.18434187265356097
  })

  test('Series with 5 elements, with 2 noisy datapoints, ideal function y = 3x - 6, uniform weights of 0.5', () => {
    // A uniform weight changes the residual variance of a datapoint with weight 1, but not the variances of the slope and the projections
    const dataSeries = createWLSLinearSeries(5)
    dataSeries.push(5, 9, 0.5)
    dataSeries.push(3, 2, 0.5)
    dataSeries.push(4, 7, 0.5)
    dataSeries.push(6, 12, 0.5)
    dataSeries.push(1, -3, 0.5)
    testReliable(dataSeries, true)
    testResidualVarianceEquals(dataSeries, 0.3220720720720654) // Theoretical value: 0.32207207207207206
    testSlopeVarianceEquals(dataSeries, 0.043523252982711536) // Theoretical value: 0.043523252982712445
    testVarianceOfYEquals(dataSeries, 28.24) // Theoretical value: 28.24
    testXProjectionVarianceEquals(dataSeries, 1, 0.47005113221328454) // Theoretical value: 0.47005113221329436
    testXProjectionVarianceEquals(dataSeries, 3.8, 0.12882882882882615) // Theoretical value: 0.12882882882882882
    testXProjectionVarianceEquals(dataSeries, 6, 0.33948137326515004) // Theoretical value: 0.33948137326515704
  })
})

describe('Behaviour of the WLSLinearSeries with real-life data', () => {
  /**
   * @description Test based on the Galton dataset, using unweighted (OLS-)regression
   * Example found at https://online.stat.psu.edu/stat501/lesson/13/13.1
   */
  test('Unweighted series with 7 elements based on Galton dataset (OLS)', () => {
    const dataSeries = createWLSLinearSeries(7)
    dataSeries.push(0.21, 0.1726, 1)
    dataSeries.push(0.2, 0.1707, 1)
    dataSeries.push(0.19, 0.1637, 1)
    dataSeries.push(0.18, 0.164, 1)
    dataSeries.push(0.17, 0.1613, 1)
    dataSeries.push(0.16, 0.1617, 1)
    dataSeries.push(0.15, 0.1598, 1)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 0.2100000000000111)
    testInterceptEquals(dataSeries, 0.12702857142856944)
    testGoodnessOfFitEquals(dataSeries, 0.8553954556248868)
    testResidualVarianceEquals(dataSeries, 0.000004174857142863822) // Theoretical value: 0.0000041748571428571425
    testSlopeVarianceEquals(dataSeries, 0.001491020408165646) // Theoretical value: 0.0014910204081632654
    testVarianceOfYEquals(dataSeries, 0.000020622040816336324) // Theoretical value: 0.000020622040816326532
    testXProjectionVarianceEquals(dataSeries, 0.18, 5.964081632662602e-7) // Theoretical value: 5.964081632653062e-7
    testXProjectionVarianceEquals(dataSeries, 0.21, 0.0000019383265306153415) // Theoretical value: 0.0000019383265306122448
  })

  /**
   * @description Test based on the Galton dataset, using weighted (WLS-)regression
   * Example found at https://online.stat.psu.edu/stat501/lesson/13/13.1
   */
  test('Non-uniformly weighted series with 7 elements based on Galton dataset (WLS)', () => {
    const dataSeries = createWLSLinearSeries(7)
    dataSeries.push(0.21, 0.1726, 2530.272176)
    dataSeries.push(0.2, 0.1707, 2662.5174)
    dataSeries.push(0.19, 0.1637, 2781.783546)
    dataSeries.push(0.18, 0.164, 2410.004991)
    dataSeries.push(0.17, 0.1613, 3655.35019)
    dataSeries.push(0.16, 0.1617, 3935.712498)
    dataSeries.push(0.15, 0.1598, 3217.328273)
    testSlopeEquals(dataSeries, 0.20480116324222641)
    testInterceptEquals(dataSeries, 0.12796416521509518)
    testGoodnessOfFitEquals(dataSeries, 0.8521213232768868)
    testResidualVarianceEquals(dataSeries, 0.01210357201779999) // Theoretical value: 0.012103572017788802
    testSlopeVarianceEquals(dataSeries, 0.0014557907524625443) // Theoretical value: 0.0014557907524611969
    testVarianceOfYEquals(dataSeries, 0.000019310174701544606) // Theoretical value: 0.000019310174701541217
    testXProjectionVarianceEquals(dataSeries, 0.18, 5.808502803475016e-7) // Theoretical value: 5.808502803469647e-7
    testXProjectionVarianceEquals(dataSeries, 0.21, 0.0000021169681413817744) // Theoretical value: 0.000002116968141379818
  })
})

/**
 * @description Testing edge cases
 */
describe('Edge-cases', () => {
  test('Edge_01: Series with 5 elements, on the horizontal line y = 6', () => {
    const dataSeries = createWLSLinearSeries(5)
    dataSeries.push(1, 6)
    dataSeries.push(2, 6)
    dataSeries.push(3, 6)
    dataSeries.push(4, 6)
    dataSeries.push(5, 6)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 0)
    testInterceptEquals(dataSeries, 6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testXProjectionEquals(dataSeries, 3.5, 6)
    testYProjectionEquals(dataSeries, 6, undefined)
    testResidualVarianceEquals(dataSeries, 0)
    testSlopeVarianceEquals(dataSeries, 0)
    testVarianceOfYEquals(dataSeries, 0)
    testXProjectionVarianceEquals(dataSeries, 3.5, 0)
  })

  test('Edge_02: Series with 5 elements, vertical line x = 6', () => {
    const dataSeries = createWLSLinearSeries(5)
    dataSeries.push(6, 1)
    dataSeries.push(6, 2)
    dataSeries.push(6, 3)
    dataSeries.push(6, 4)
    dataSeries.push(6, 5)
    testReliable(dataSeries, false)
    testSlopeEquals(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    testYProjectionEquals(dataSeries, 6, undefined)
    testResidualVarianceEquals(dataSeries, undefined)
    testSlopeVarianceEquals(dataSeries, undefined)
    testVarianceOfYEquals(dataSeries, undefined)
    testXProjectionVarianceEquals(dataSeries, 3, undefined)
    // Recovery afterwards
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testResidualVarianceEquals(dataSeries, 0)
    testSlopeVarianceEquals(dataSeries, 0)
    testVarianceOfYEquals(dataSeries, 26.639999999999997) // Theoretical value: 26.64
    testXProjectionVarianceEquals(dataSeries, 3, 0)
  })

  test('Edge_03: Series with 5 elements, vertical line, x = 6, after pushing out a valid series', () => {
    const dataSeries = createWLSLinearSeries(5)
    // Push a valid series
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    // Inject a bad series
    dataSeries.push(6, 1)
    dataSeries.push(6, 2)
    dataSeries.push(6, 3)
    dataSeries.push(6, 4)
    dataSeries.push(6, 5)
    testReliable(dataSeries, false)
    testSlopeEquals(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    testYProjectionEquals(dataSeries, 6, undefined)
    testResidualVarianceEquals(dataSeries, undefined)
    testSlopeVarianceEquals(dataSeries, undefined)
    testVarianceOfYEquals(dataSeries, undefined)
    testXProjectionVarianceEquals(dataSeries, 3, undefined)
    // Recovery afterwards
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testResidualVarianceEquals(dataSeries, 0)
    testSlopeVarianceEquals(dataSeries, 0)
    testVarianceOfYEquals(dataSeries, 26.639999999999997) // Theoretical value: 26.64
    testXProjectionVarianceEquals(dataSeries, 3, 0)
  })

  test('Edge_04: Series with 5 identical elements (x,y) = (1,1)', () => {
    const dataSeries = createWLSLinearSeries(5)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    testReliable(dataSeries, false)
    testSlopeEquals(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    testYProjectionEquals(dataSeries, 6, undefined)
    testResidualVarianceEquals(dataSeries, undefined)
    testSlopeVarianceEquals(dataSeries, undefined)
    testVarianceOfYEquals(dataSeries, undefined)
    testXProjectionVarianceEquals(dataSeries, 3, undefined)
    // Recovery afterwards
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testResidualVarianceEquals(dataSeries, 0)
    testSlopeVarianceEquals(dataSeries, 0)
    testVarianceOfYEquals(dataSeries, 26.639999999999997) // Theoretical value: 26.64
    testXProjectionVarianceEquals(dataSeries, 3, 0)
  })

  test('Edge_05: Series with 5 identical datapoints (x,y) = (1,1), after pushing out a valid series', () => {
    const dataSeries = createWLSLinearSeries(5)
    // Push a valid series
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    // Inject a bad series
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    testReliable(dataSeries, false)
    testSlopeEquals(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    testYProjectionEquals(dataSeries, 6, undefined)
    testResidualVarianceEquals(dataSeries, undefined)
    testSlopeVarianceEquals(dataSeries, undefined)
    testVarianceOfYEquals(dataSeries, undefined)
    testXProjectionVarianceEquals(dataSeries, 3, undefined)
    // Recovery afterwards
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testResidualVarianceEquals(dataSeries, 0)
    testSlopeVarianceEquals(dataSeries, 0)
    testVarianceOfYEquals(dataSeries, 26.639999999999997) // Theoretical value: 26.64
    testXProjectionVarianceEquals(dataSeries, 3, 0)
  })

  test('Edge_06: Series with 5 elements, y = x, but no weight', () => {
    const dataSeries = createWLSLinearSeries(5)
    dataSeries.push(1, 1, 0)
    dataSeries.push(2, 2, 0)
    dataSeries.push(3, 3, 0)
    dataSeries.push(4, 4, 0)
    dataSeries.push(5, 5, 0)
    testReliable(dataSeries, false)
    testSlopeEquals(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    testYProjectionEquals(dataSeries, 6, undefined)
    testResidualVarianceEquals(dataSeries, undefined)
    testSlopeVarianceEquals(dataSeries, undefined)
    testVarianceOfYEquals(dataSeries, undefined)
    testXProjectionVarianceEquals(dataSeries, 3, undefined)
    // Recovery afterwards
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testResidualVarianceEquals(dataSeries, 0)
    testSlopeVarianceEquals(dataSeries, 0)
    testVarianceOfYEquals(dataSeries, 26.639999999999997) // Theoretical value: 26.64
    testXProjectionVarianceEquals(dataSeries, 3, 0)
  })

  test('Edge_07: Series with 5 elements, y = x, but no weight, after pushing out a valid series', () => {
    const dataSeries = createWLSLinearSeries(5)
    // Push a valid series
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    // Inject a bad series
    dataSeries.push(1, 1, 0)
    dataSeries.push(2, 2, 0)
    dataSeries.push(3, 3, 0)
    dataSeries.push(4, 4, 0)
    dataSeries.push(5, 5, 0)
    testReliable(dataSeries, false)
    testSlopeEquals(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    testYProjectionEquals(dataSeries, 6, undefined)
    testResidualVarianceEquals(dataSeries, undefined)
    testSlopeVarianceEquals(dataSeries, undefined)
    testVarianceOfYEquals(dataSeries, undefined)
    testXProjectionVarianceEquals(dataSeries, 3, undefined)
    // Recovery afterwards
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testResidualVarianceEquals(dataSeries, 0)
    testSlopeVarianceEquals(dataSeries, 0)
    testVarianceOfYEquals(dataSeries, 26.639999999999997) // Theoretical value: 26.64
    testXProjectionVarianceEquals(dataSeries, 3, 0)
  })

  // For this datapoint, 0.7 * ((0.7 * 2.9) * 2.9) - (0.7 * 2.9)^2 rounds to 8.9e-16 instead of 0, which is within the bound of its rounding error
  test('Edge_08: Series with a single datapoint with a non-dyadic weight', () => {
    const dataSeries = createWLSLinearSeries(5)
    dataSeries.push(2.9, 5, 0.7)
    testLength(dataSeries, 1)
    testReliable(dataSeries, false)
    testSlopeEquals(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    testYProjectionEquals(dataSeries, 6, undefined)
    testVarianceOfYEquals(dataSeries, undefined)
  })
})

describe('Behaviour of the WLSLinearSeries after reset', () => {
  test('Correct reset behaviour. Series with 4 datapoints and a reset', () => {
    const dataSeries = createWLSLinearSeries(3)
    dataSeries.push(5, 9, 1)
    dataSeries.push(3, 3, 1)
    dataSeries.push(4, 6, 1)
    dataSeries.push(6, 12, 1)
    testLength(dataSeries, 3)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.reset()
    testLength(dataSeries, 0)
    testReliable(dataSeries, false)
    testXAtSeriesBegin(dataSeries, undefined)
    testYAtSeriesBegin(dataSeries, undefined)
    testXAtSeriesEnd(dataSeries, undefined)
    testYAtSeriesEnd(dataSeries, undefined)
    testNumberOfXValuesAbove(dataSeries, 0, undefined)
    testNumberOfYValuesAbove(dataSeries, 0, undefined)
    testNumberOfXValuesEqualOrBelow(dataSeries, 0, undefined)
    testNumberOfYValuesEqualOrBelow(dataSeries, 0, undefined)
    testNumberOfXValuesAbove(dataSeries, 10, undefined)
    testNumberOfYValuesAbove(dataSeries, 10, undefined)
    testNumberOfXValuesEqualOrBelow(dataSeries, 10, undefined)
    testNumberOfYValuesEqualOrBelow(dataSeries, 10, undefined)
    testXSum(dataSeries, undefined)
    testYSum(dataSeries, undefined)
    testSlopeEquals(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testResidualVarianceEquals(dataSeries, undefined)
    testSlopeVarianceEquals(dataSeries, undefined)
    testVarianceOfYEquals(dataSeries, undefined)
    testXProjectionVarianceEquals(dataSeries, 4, undefined)
  })

  // After the reset, fewer datapoints are pushed than the series holds, so a sum left from before the reset would show up in every result
  test('Reuse after a reset, with weights, against a fresh series', () => {
    const dataSeries = createWLSLinearSeries(5)
    dataSeries.push(5, 9, 1)
    dataSeries.push(3, 2, 0.5)
    dataSeries.push(4, 7, 0.5)
    dataSeries.push(6, 12, 1)
    dataSeries.push(1, -3, 1)
    dataSeries.reset()
    dataSeries.push(2, 1, 2)
    dataSeries.push(4, 4, 1)
    dataSeries.push(7, 8, 0.5)
    dataSeries.push(9, 13, 1)
    const freshSeries = createWLSLinearSeries(5)
    freshSeries.push(2, 1, 2)
    freshSeries.push(4, 4, 1)
    freshSeries.push(7, 8, 0.5)
    freshSeries.push(9, 13, 1)
    testLength(dataSeries, 4)
    testSlopeEquals(dataSeries, freshSeries.slope())
    testInterceptEquals(dataSeries, freshSeries.intercept())
    testGoodnessOfFitEquals(dataSeries, freshSeries.goodnessOfFit())
    testResidualVarianceEquals(dataSeries, freshSeries.residualVariance())
    testSlopeVarianceEquals(dataSeries, freshSeries.slopeVariance())
    testVarianceOfYEquals(dataSeries, freshSeries.varianceOfY())
    testXProjectionVarianceEquals(dataSeries, 5, freshSeries.projectXVariance(5))
  })
})

describe('Test of invalid input to the WLSLinearSeries', () => {
  test('Input_01: Invalid datapoints are ignored and don\'t shift the series, and a missing weight counts as 1', () => {
    const dataSeries = createWLSLinearSeries(3)
    dataSeries.push(NaN, 1)
    dataSeries.push(1, NaN)
    dataSeries.push(undefined as unknown as number, 1)
    dataSeries.push(1, undefined as unknown as number)
    testLength(dataSeries, 0)
    dataSeries.push(5, 9)
    dataSeries.push(3, 2, undefined)
    dataSeries.push(4, 7)
    dataSeries.push(NaN, 12)
    dataSeries.push(6, NaN)
    dataSeries.push(undefined as unknown as number, 12)
    dataSeries.push(6, undefined as unknown as number)
    testLength(dataSeries, 3)
    testXSeries(dataSeries, [5, 3, 4])
    testYSeries(dataSeries, [9, 2, 7])
    const validSeries = createWLSLinearSeries(3)
    validSeries.push(5, 9, 1)
    validSeries.push(3, 2, 1)
    validSeries.push(4, 7, 1)
    testSlopeEquals(dataSeries, validSeries.slope())
    testInterceptEquals(dataSeries, validSeries.intercept())
    testGoodnessOfFitEquals(dataSeries, validSeries.goodnessOfFit())
    testResidualVarianceEquals(dataSeries, validSeries.residualVariance())
  })
})

describe('Test of the weights and projections of the WLSLinearSeries', () => {
  // A datapoint without weight adds 0 to every weighted sum, so the fit stays exactly the same, however far the datapoint is from the line
  test('Weights_01: A datapoint without weight leaves the fit unchanged', () => {
    const dataSeries = createWLSLinearSeries(5)
    dataSeries.push(5, 9, 1)
    dataSeries.push(3, 2, 1)
    dataSeries.push(4, 7, 1)
    dataSeries.push(6, 12, 1)
    dataSeries.push(1, -3, 1)
    const extendedSeries = createWLSLinearSeries(6)
    extendedSeries.push(5, 9, 1)
    extendedSeries.push(3, 2, 1)
    extendedSeries.push(2, 40, 0)
    extendedSeries.push(4, 7, 1)
    extendedSeries.push(6, 12, 1)
    extendedSeries.push(1, -3, 1)
    testSlopeEquals(extendedSeries, dataSeries.slope())
    testInterceptEquals(extendedSeries, dataSeries.intercept())
    testGoodnessOfFitEquals(extendedSeries, dataSeries.goodnessOfFit())
    testVarianceOfYEquals(extendedSeries, dataSeries.varianceOfY())
    testXProjectionEquals(extendedSeries, 2, dataSeries.projectX(2))
  })

  test('Weights_02: An invalid or negative weight counts as 0.01', () => {
    const dataSeries = createWLSLinearSeries(5)
    dataSeries.push(5, 9, NaN)
    dataSeries.push(3, 2, -1)
    dataSeries.push(4, 7)
    dataSeries.push(6, 12, 1)
    dataSeries.push(1, -3, 1)
    const referenceSeries = createWLSLinearSeries(5)
    referenceSeries.push(5, 9, 0.01)
    referenceSeries.push(3, 2, 0.01)
    referenceSeries.push(4, 7, 1)
    referenceSeries.push(6, 12, 1)
    referenceSeries.push(1, -3, 1)
    testWeightSeries(dataSeries, [0.01, 0.01, 1, 1, 1])
    testSlopeEquals(dataSeries, referenceSeries.slope())
    testInterceptEquals(dataSeries, referenceSeries.intercept())
    testGoodnessOfFitEquals(dataSeries, referenceSeries.goodnessOfFit())
    testResidualVarianceEquals(dataSeries, referenceSeries.residualVariance())
    testVarianceOfYEquals(dataSeries, referenceSeries.varianceOfY())
  })

  // x = (y - intercept) / slope, with the exact slope 227/74 and intercept -463/74 (uniform weights) and 701/231 and -1417/231 (non-uniform)
  test('ProjectY_01: Projections of y values on the noisy series, with uniform and non-uniform weights', () => {
    const uniformSeries = createWLSLinearSeries(5)
    uniformSeries.push(5, 9, 1)
    uniformSeries.push(3, 2, 1)
    uniformSeries.push(4, 7, 1)
    uniformSeries.push(6, 12, 1)
    uniformSeries.push(1, -3, 1)
    testYProjectionEquals(uniformSeries, 6, 3.9955947136563874) // Theoretical value: 3.995594713656388 (907/227), error: -1.1e-14%
    testYProjectionEquals(uniformSeries, -3, 1.0616740088105725) // Theoretical value: 1.0616740088105727 (241/227), error: -2.1e-14%
    const weightedSeries = createWLSLinearSeries(5)
    weightedSeries.push(5, 9, 1)
    weightedSeries.push(3, 2, 0.5)
    weightedSeries.push(4, 7, 0.5)
    weightedSeries.push(6, 12, 1)
    weightedSeries.push(1, -3, 1)
    testYProjectionEquals(weightedSeries, 6, 3.998573466476462) // Theoretical value: 3.9985734664764623 (2803/701), error: -1.1e-14%
    testYProjectionEquals(weightedSeries, -3, 1.0328102710413694) // Theoretical value: 1.0328102710413696 (724/701), error: -2.1e-14%
  })

  test('Unlimited_01: A series without a maximum length, on y = 2x + 1', () => {
    const dataSeries = createWLSLinearSeries()
    let xValue = 0
    while (xValue < 100) {
      dataSeries.push(xValue, (2 * xValue) + 1)
      xValue++
    }
    testLength(dataSeries, 100)
    testSlopeEquals(dataSeries, 2)
    testInterceptEquals(dataSeries, 1)
    testGoodnessOfFitEquals(dataSeries, 1)
    testXProjectionEquals(dataSeries, 150, 301)
    testYProjectionEquals(dataSeries, 301, 150)
  })
})

describe('Test of the goodness of fit and of rounding in the WLSLinearSeries', () => {
  // Here R^2 = 1/108, which is below the lower limit of 0.01
  test('GoodnessOfFit_01: A poor fit keeps a goodness of fit of 0.01', () => {
    const dataSeries = createWLSLinearSeries(5)
    dataSeries.push(1, 2)
    dataSeries.push(2, 1)
    dataSeries.push(3, -2)
    dataSeries.push(4, 2)
    dataSeries.push(5, 1)
    testReliable(dataSeries, true)
    testGoodnessOfFitEquals(dataSeries, 0.01)
  })

  // The sums of squares subtract terms far larger than the sum of squared errors, so the remainder of rounding counts as 0
  test('Rounding_01: A perfect line y = 0.3x - 0.7 through non-dyadic values', () => {
    const dataSeries = createWLSLinearSeries(5)
    dataSeries.push(0.1, (0.3 * 0.1) - 0.7)
    dataSeries.push(0.2, (0.3 * 0.2) - 0.7)
    dataSeries.push(0.3, (0.3 * 0.3) - 0.7)
    dataSeries.push(0.7, (0.3 * 0.7) - 0.7)
    dataSeries.push(1.1, (0.3 * 1.1) - 0.7)
    testSlopeEquals(dataSeries, 0.30000000000000054) // Theoretical value: 0.3, error: 1.9e-13%
    testInterceptEquals(dataSeries, -0.7000000000000004) // Theoretical value: -0.7, error: 6.3e-14%
    testGoodnessOfFitEquals(dataSeries, 1)
    testResidualVarianceEquals(dataSeries, 0)
    testSlopeVarianceEquals(dataSeries, 0)
    testVarianceOfYEquals(dataSeries, 0.012383999999999906) // Theoretical value: 0.012384, error: -7.6e-13%
    testXProjectionEquals(dataSeries, 2, -0.09999999999999931) // Theoretical value: -0.1, error: -6.9e-13%
    testXProjectionVarianceEquals(dataSeries, 2, 0)
  })

  // The sums of squares of y subtract terms far larger than their result, so the remainders of rounding count as 0. A line through identical
  // y values fits perfectly
  test('Rounding_02: Horizontal lines y = 0.1 and y = 7.7', () => {
    const dataSeries = createWLSLinearSeries(5)
    dataSeries.push(1, 0.1)
    dataSeries.push(2, 0.1)
    dataSeries.push(3, 0.1)
    dataSeries.push(4, 0.1)
    dataSeries.push(5, 0.1)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 0)
    testInterceptEquals(dataSeries, 0.1)
    testGoodnessOfFitEquals(dataSeries, 1)
    testResidualVarianceEquals(dataSeries, 0)
    testVarianceOfYEquals(dataSeries, 0)
    testXProjectionVarianceEquals(dataSeries, 6, 0)
    const secondSeries = createWLSLinearSeries(5)
    secondSeries.push(1.3, 7.7)
    secondSeries.push(2.9, 7.7)
    secondSeries.push(3.1, 7.7)
    secondSeries.push(4.7, 7.7)
    secondSeries.push(5.3, 7.7)
    testReliable(secondSeries, true)
    testSlopeEquals(secondSeries, 0)
    testInterceptEquals(secondSeries, 7.7)
    testGoodnessOfFitEquals(secondSeries, 1)
    testResidualVarianceEquals(secondSeries, 0)
    testVarianceOfYEquals(secondSeries, 0)
    // Here rounding leaves both the SSE and SST at 7.1e-15 instead of 0
    const thirdSeries = createWLSLinearSeries(5)
    thirdSeries.push(1, 3.3)
    thirdSeries.push(2, 3.3)
    thirdSeries.push(3, 3.3)
    testReliable(thirdSeries, true)
    testSlopeEquals(thirdSeries, 0)
    testInterceptEquals(thirdSeries, 3.2999999999999994) // Theoretical value: 3.3, error: -1.3e-14%
    testGoodnessOfFitEquals(thirdSeries, 1)
    testResidualVarianceEquals(thirdSeries, 0)
    testVarianceOfYEquals(thirdSeries, 0)
  })

  // Rounding leaves a denominator slightly above 0 for these identical x values, which counts as 0
  test('Rounding_03: Vertical lines x = 0.1 and x = 2.9 (with weight 0.7)', () => {
    const dataSeries = createWLSLinearSeries(5)
    dataSeries.push(0.1, 1)
    dataSeries.push(0.1, 2)
    dataSeries.push(0.1, 3)
    dataSeries.push(0.1, 4)
    dataSeries.push(0.1, 5)
    testReliable(dataSeries, false)
    testSlopeEquals(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testSlopeVarianceEquals(dataSeries, undefined)
    testXProjectionEquals(dataSeries, 6, undefined)
    const secondSeries = createWLSLinearSeries(5)
    secondSeries.push(2.9, 1, 0.7)
    secondSeries.push(2.9, 2, 0.7)
    testReliable(secondSeries, false)
    testSlopeEquals(secondSeries, undefined)
    testGoodnessOfFitEquals(secondSeries, undefined)
    testXProjectionEquals(secondSeries, 6, undefined)
  })

  // Far from x = 0, the denominator subtracts terms about 10^7 times larger than its result, which costs the slope and intercept precision. The
  // sum of squared errors loses all its precision, so it counts as 0
  test('Rounding_04: A perfect line y = 4.1x + 12.3 around x = 3600', () => {
    const dataSeries = createWLSLinearSeries(4)
    let step = 0
    while (step < 4) {
      const xValue = 3600.123 + (step * 2.37)
      dataSeries.push(xValue, (4.1 * xValue) + 12.3)
      step++
    }
    testSlopeEquals(dataSeries, 4.099999999389829) // Theoretical value: 4.1, error: -1.5e-8%
    testInterceptEquals(dataSeries, 12.300002198859147) // Theoretical value: 12.3, error: 0.000018%
    testGoodnessOfFitEquals(dataSeries, 1)
    testResidualVarianceEquals(dataSeries, 0)
    testSlopeVarianceEquals(dataSeries, 0)
    testVarianceOfYEquals(dataSeries, 118.02511122822762) // Theoretical value: 118.02511125, error: -1.8e-8%
    testXProjectionEquals(dataSeries, 3610, 14813.299999996141) // Theoretical value: 14813.3, error: -2.6e-11%
  })

  // The remainder of rounding in the SSE scales with the terms of the intercept and slope, which are far larger than the y values here
  test('Rounding_05: A perfect line y = 4.1(x - 3600) around x = 3600', () => {
    const dataSeries = createWLSLinearSeries(4)
    let step = 0
    while (step < 4) {
      const xValue = 3600.123 + (step * 2.37)
      dataSeries.push(xValue, 4.1 * (xValue - 3600))
      step++
    }
    testSlopeEquals(dataSeries, 4.0999999989297145) // Theoretical value: 4.1, error: -2.6e-8%
    testInterceptEquals(dataSeries, -14759.999996143035) // Theoretical value: -14760, error: -2.6e-8%
    testGoodnessOfFitEquals(dataSeries, 1)
    testResidualVarianceEquals(dataSeries, 0)
    testSlopeVarianceEquals(dataSeries, 0)
    testVarianceOfYEquals(dataSeries, 118.02511125000274) // Theoretical value: 118.02511125, error: 2.3e-12%
    testXProjectionEquals(dataSeries, 3610, 40.99999999323518) // Theoretical value: 41, error: -1.6e-8%
  })

  // All sums are exact here, so the denominator and SST are exact, although they are about 10^-10 times the terms they are calculated from
  test('Rounding_06: A line y = 0.125x - 2500 around x = 100000, with exact sums', () => {
    const dataSeries = createWLSLinearSeries(4)
    dataSeries.push(100000, 10000)
    dataSeries.push(100001, 10000.125)
    dataSeries.push(100002, 10000.25)
    dataSeries.push(100003, 10000.375)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 0.125)
    testInterceptEquals(dataSeries, -2500)
    testGoodnessOfFitEquals(dataSeries, 1)
    testResidualVarianceEquals(dataSeries, 0)
    testVarianceOfYEquals(dataSeries, 0.01953125)
    testXProjectionEquals(dataSeries, 100004, 10000.5)
  })
})

/**
 * These compare the series after every push with a weighted least squares regression of the datapoints in the window, calculated here around the
 * weighted averages of x and y (see referenceFit). About 1 in 10 datapoints has an invalid x or y, which the series has to ignore. The x values are
 * multiples of 1/8 and the weights are 0, 0.5, 1 or 2, so all sums of x and weights are exact and reliable() can be compared exactly. The sequences
 * are seeded, so a failure reproduces
 */
describe('Test behaviour of the WLSLinearSeries against a centred regression', () => {
  test('Reference_01: Series of 3 datapoints over 300 datapoints around y = 2 - 0.5x, with weights including 0', () => {
    runReferenceSequence(3, 300, [0, 0.5, 1, 2], 1)
  })

  test('Reference_02: Series of 7 datapoints over 300 datapoints around y = 2 - 0.5x, with weights', () => {
    runReferenceSequence(7, 300, [0.5, 1, 2], 2)
  })

  test('Reference_03: Unlimited series of 60 datapoints around y = 2 - 0.5x, with weights including 0', () => {
    runReferenceSequence(0, 60, [0, 0.5, 1, 2], 3)
  })
})

/**
 * These push far more datapoints than the callers do: their windows hold up to 520 datapoints and their unlimited series get about 2 datapoints per
 * stroke. At checkpoints, the series is compared with the centred regression of the datapoints in its window. The sequences are seeded, so a
 * failure reproduces
 */
describe('Test behaviour of the WLSLinearSeries with high volumes of data', () => {
  test('STRESS_Theoretical_01: Unlimited series with 10,000 noisy datapoints around y = 3x - 6, uniform weights', () => {
    const dataSeries = createWLSLinearSeries()
    const points: ReferencePoint[] = []
    const random = createSeededRandom(11)
    let x = 0
    let step = 0
    while (step < 10000) {
      x += (1 + Math.floor(random.next() * 8)) / 8
      pushToSeriesAndReference(dataSeries, points, 0, { x, y: (3 * x) - 6 + (random.next() * 2) - 1, weight: 1 })
      if (step % 1000 === 999) { testAgainstReference(dataSeries, points, step) }
      step++
    }
  }, 60000) // Timeout in ms

  test('STRESS_Theoretical_02: Unlimited series with 10,000 noiseless datapoints on y = 3x - 6, uniform weights', () => {
    const dataSeries = createWLSLinearSeries()
    let x = 0
    while (x < 10000) {
      dataSeries.push(x, (3 * x) - 6)
      x++
    }
    testLength(dataSeries, 10000)
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testResidualVarianceEquals(dataSeries, 0)
    testXProjectionEquals(dataSeries, 20000, 59994)
  }, 60000) // Timeout in ms

  test('STRESS_Theoretical_03: Unlimited series with 10,000 noisy datapoints around y = 3x - 6, non-uniform weights', () => {
    const dataSeries = createWLSLinearSeries()
    const points: ReferencePoint[] = []
    const random = createSeededRandom(13)
    let x = 0
    let step = 0
    while (step < 10000) {
      x += (1 + Math.floor(random.next() * 8)) / 8
      pushToSeriesAndReference(dataSeries, points, 0, { x, y: (3 * x) - 6 + (random.next() * 2) - 1, weight: 0.01 + (random.next() * 1.99) })
      if (step % 1000 === 999) { testAgainstReference(dataSeries, points, step) }
      step++
    }
  }, 60000) // Timeout in ms

  test('STRESS_Theoretical_04: Series of 200 datapoints over 1,000,000 noiseless datapoints on y = 3x - 6, uniform weights', () => {
    const dataSeries = createWLSLinearSeries(200)
    let x = 0
    while (x < 1000000) {
      dataSeries.push(x, (3 * x) - 6)
      x++
    }
    testLength(dataSeries, 200)
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testResidualVarianceEquals(dataSeries, 0)
    testXProjectionEquals(dataSeries, 1000000, 2999994)
  }, 60000) // Timeout in ms

  // Like the distance and calories over time in workoutSegment.js: x grows by 1 to 3 seconds per datapoint, here up to about 2,000,000 seconds. The
  // further from 0, the more the sums cancel out: around x = 2,000,000 the slope has a relative error of about 2e-4 and the sum of squared errors
  // of the noise lies below the rounding bound of the series, so the variances count as 0. Both stay within the tolerances
  test('STRESS_Theoretical_05: Series of 4 datapoints over 1,000,000 noisy datapoints around y = 4x, with x growing far from 0', () => {
    const dataSeries = createWLSLinearSeries(4)
    const points: ReferencePoint[] = []
    const random = createSeededRandom(17)
    let x = 0
    let step = 0
    while (step < 1000000) {
      x += 1 + (random.next() * 2)
      pushToSeriesAndReference(dataSeries, points, 4, { x, y: (4 * x) + random.next() - 0.5, weight: 1 })
      if (step % 10000 === 9999) { testAgainstReference(dataSeries, points, step) }
      step++
    }
  }, 60000) // Timeout in ms

  // Like the filters in CyclicErrorFilter.js: x and y are the time between impulses and the weights are goodness of fit values
  test('STRESS_Theoretical_06: Series of 130 datapoints over 1,000,000 noisy datapoints around y = 0.98x + 0.0003, with x around 0.02', () => {
    const dataSeries = createWLSLinearSeries(130)
    const points: ReferencePoint[] = []
    const random = createSeededRandom(19)
    let step = 0
    while (step < 1000000) {
      const x = 0.015 + (random.next() * 0.01)
      pushToSeriesAndReference(dataSeries, points, 130, { x, y: (0.98 * x) + 0.0003 + ((random.next() - 0.5) * 0.00002), weight: 0.01 + (random.next() * 0.99) })
      if (step % 10000 === 9999) { testAgainstReference(dataSeries, points, step) }
      step++
    }
  }, 60000) // Timeout in ms

  // The sums are calculated anew after every push, so after many pushes they can't have drifted from those of the same datapoints in a fresh series
  test('STRESS_Theoretical_07: After 1,000,000 noisy datapoints, a series of 100 datapoints gives exactly the results of a fresh series with them', () => {
    const dataSeries = createWLSLinearSeries(100)
    const points: ReferencePoint[] = []
    const random = createSeededRandom(23)
    let x = 0
    let step = 0
    while (step < 1000000) {
      x += 0.1 + random.next()
      pushToSeriesAndReference(dataSeries, points, 100, { x, y: (2.7 * x) + 1.3 + random.next(), weight: 0.1 + random.next() })
      step++
    }
    const freshSeries = createWLSLinearSeries(100)
    let index = 0
    while (index < points.length) {
      freshSeries.push(points[index].x, points[index].y, points[index].weight)
      index++
    }
    testSlopeEquals(dataSeries, freshSeries.slope())
    testInterceptEquals(dataSeries, freshSeries.intercept())
    testGoodnessOfFitEquals(dataSeries, freshSeries.goodnessOfFit())
    testResidualVarianceEquals(dataSeries, freshSeries.residualVariance())
    testSlopeVarianceEquals(dataSeries, freshSeries.slopeVariance())
    testVarianceOfYEquals(dataSeries, freshSeries.varianceOfY())
    testXProjectionVarianceEquals(dataSeries, x + 1, freshSeries.projectXVariance(x + 1))
  }, 60000) // Timeout in ms
})

interface ReferencePoint {
  readonly x: number
  readonly y: number
  readonly weight: number
}

interface ReferenceFit {
  readonly numberOfPoints: number
  readonly reliable: boolean
  readonly slope: number
  readonly intercept: number
  readonly sumOfSquaredErrors: number
  readonly sumOfSquaredDeviationsOfX: number
  readonly sumOfSquaredDeviationsOfY: number
  readonly weightSum: number
  readonly weighedXSum: number
  readonly weighedYSum: number
  readonly weighedXXSum: number
  readonly weighedYYSum: number
}

interface ReferenceTolerances {
  readonly precision: number
  readonly relativeDenominator: number
  readonly slope: number
  readonly intercept: number
  readonly sumOfSquaredErrors: number
  readonly sumOfSquaredDeviationsOfY: number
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
 * @description The weighted least squares fit of the datapoints, calculated from the deviations of the weighted averages of x and y
 */
function referenceFit (points: Readonly<ReferencePoint[]>): ReferenceFit {
  let weightSum = 0
  let weighedXSum = 0
  let weighedYSum = 0
  let weighedXXSum = 0
  let weighedYYSum = 0
  let index = 0
  while (index < points.length) {
    weightSum += points[index].weight
    weighedXSum += points[index].weight * points[index].x
    weighedYSum += points[index].weight * points[index].y
    weighedXXSum += points[index].weight * points[index].x * points[index].x
    weighedYYSum += points[index].weight * points[index].y * points[index].y
    index++
  }
  const averageX = weighedXSum / weightSum
  const averageY = weighedYSum / weightSum
  let sumOfSquaredDeviationsOfX = 0
  let sumOfProductsOfDeviations = 0
  let sumOfSquaredDeviationsOfY = 0
  index = 0
  while (index < points.length) {
    sumOfSquaredDeviationsOfX += points[index].weight * Math.pow(points[index].x - averageX, 2)
    sumOfProductsOfDeviations += points[index].weight * (points[index].x - averageX) * (points[index].y - averageY)
    sumOfSquaredDeviationsOfY += points[index].weight * Math.pow(points[index].y - averageY, 2)
    index++
  }
  const slope = sumOfProductsOfDeviations / sumOfSquaredDeviationsOfX
  const intercept = averageY - (slope * averageX)
  let sumOfSquaredErrors = 0
  index = 0
  while (index < points.length) {
    sumOfSquaredErrors += points[index].weight * Math.pow(points[index].y - ((slope * points[index].x) + intercept), 2)
    index++
  }
  return {
    numberOfPoints: points.length,
    reliable: points.length >= 2 && weightSum > 0 && sumOfSquaredDeviationsOfX > 0,
    slope,
    intercept,
    sumOfSquaredErrors,
    sumOfSquaredDeviationsOfX,
    sumOfSquaredDeviationsOfY,
    weightSum,
    weighedXSum,
    weighedYSum,
    weighedXXSum,
    weighedYYSum
  }
}

/**
 * @description The rounding error of the series, from the sizes of the terms it subtracts. The series calculates from sums around 0 instead of
 * around the averages, where terms that are much larger than the result cancel out. Its rounding error therefore scales with those terms instead of
 * with the result (a datapoint at x = 170 next to one at x = 170.125 makes the sum of the x values squared about 10^7 times larger than its
 * deviation from the average). The series sets a result within 8 * (n + 2) times the machine precision of those terms to 0, so the precision here
 * is twice that: a result may differ by the bound of the series plus its own rounding error, while a mistake in a formula still shows as an error
 * of the size of the result. The denominator subtracts (Σwx)² from Σw·Σwx², the
 * numerator Σwx·Σwy from Σw·Σwxy (at most Σw·sqrt(Σwx²·Σwy²) each), and the sum of squared errors adds terms up to twice
 * Σwy² + intercept²·Σw + slope²·Σwx² in size
 */
function referenceTolerances (reference: Readonly<ReferenceFit>): ReferenceTolerances {
  const precision = 16 * (reference.numberOfPoints + 2) * Number.EPSILON
  const denominator = reference.weightSum * reference.sumOfSquaredDeviationsOfX
  const denominatorError = precision * reference.weightSum * reference.weighedXXSum
  const numeratorError = precision * 2 * reference.weightSum * Math.sqrt(reference.weighedXXSum * reference.weighedYYSum)
  const slope = (numeratorError + (Math.abs(reference.slope) * denominatorError)) / denominator
  const intercept = ((slope * Math.abs(reference.weighedXSum)) + (precision * (Math.abs(reference.weighedYSum) + Math.abs(reference.slope * reference.weighedXSum)))) / reference.weightSum
  const termsOfSumOfSquaredErrors = reference.weighedYYSum + (reference.intercept * reference.intercept * reference.weightSum) + (reference.slope * reference.slope * reference.weighedXXSum)
  return {
    precision,
    relativeDenominator: denominatorError / denominator,
    slope,
    intercept,
    sumOfSquaredErrors: precision * 2 * termsOfSumOfSquaredErrors,
    sumOfSquaredDeviationsOfY: precision * 2 * reference.weighedYYSum
  }
}

function runReferenceSequence (maxSeriesLength: number, numberOfPushes: number, weights: Readonly<number[]>, seed: number): void {
  const dataSeries = createWLSLinearSeries(maxSeriesLength)
  const points: ReferencePoint[] = []
  const random = createSeededRandom(seed)
  let x = 0
  let step = 0
  while (step < numberOfPushes) {
    x += (1 + Math.floor(random.next() * 8)) / 8
    const y = 2 - (0.5 * x) + (random.next() * 2) - 1
    const weight = weights[Math.floor(random.next() * weights.length)]
    switch (Math.floor(random.next() * 20)) {
      case 0:
        dataSeries.push(NaN, y, weight)
        break
      case 1:
        dataSeries.push(x, NaN, weight)
        break
      default:
        dataSeries.push(x, y, weight)
        points.push({ x, y, weight })
        if (maxSeriesLength > 0 && points.length > maxSeriesLength) { points.shift() }
    }
    testAgainstReference(dataSeries, points, step)
    step++
  }
}

/**
 * @description Pushes the datapoint into the series and into the window of datapoints of the reference, which is unlimited for a maxSeriesLength of 0
 */
function pushToSeriesAndReference (series: WLSLinearSeries, points: ReferencePoint[], maxSeriesLength: number, point: Readonly<ReferencePoint>): void {
  series.push(point.x, point.y, point.weight)
  points.push(point)
  if (maxSeriesLength > 0 && points.length > maxSeriesLength) { points.shift() }
}

function testWithinTolerance (actual: number | undefined, expected: number, tolerance: number, label: string, step: number): void {
  assert.isDefined(actual, `Step ${step}: ${label} should be ${expected}, encountered undefined`)
  assert.closeTo(actual as number, expected, tolerance, `Step ${step}: ${label} should be ${expected} +/- ${tolerance}, encountered ${actual}`)
}

function testAgainstReference (series: Readonly<WLSLinearSeries>, points: Readonly<ReferencePoint[]>, step: number): void {
  const reference = referenceFit(points)
  assert.strictEqual(series.length(), points.length, `Step ${step}: length should be ${points.length}, encountered ${series.length()}`)
  assert.strictEqual(series.reliable(), reference.reliable, `Step ${step}: reliable should be ${reference.reliable}, encountered ${series.reliable()}`)
  if (!reference.reliable) {
    assert.strictEqual(series.slope(), undefined, `Step ${step}: slope should be undefined, encountered ${series.slope()}`)
    assert.strictEqual(series.goodnessOfFit(), undefined, `Step ${step}: goodnessOfFit should be undefined, encountered ${series.goodnessOfFit()}`)
    assert.strictEqual(series.projectX(1), undefined, `Step ${step}: projectX(1) should be undefined, encountered ${series.projectX(1)}`)
    return
  }
  const tolerances = referenceTolerances(reference)
  const xValue = points[points.length - 1].x + 1
  const projectedY = (reference.slope * xValue) + reference.intercept
  const projectedX = (1 - reference.intercept) / reference.slope
  const relativeSumOfSquaredErrors = reference.sumOfSquaredErrors / reference.sumOfSquaredDeviationsOfY
  testWithinTolerance(series.slope(), reference.slope, tolerances.slope, 'slope', step)
  testWithinTolerance(series.intercept(), reference.intercept, tolerances.intercept, 'intercept', step)
  testWithinTolerance(series.projectX(xValue), projectedY, (tolerances.slope * xValue) + tolerances.intercept + (tolerances.precision * Math.abs(projectedY)), `projectX(${xValue})`, step)
  testWithinTolerance(series.projectY(1), projectedX, ((tolerances.intercept + (Math.abs(projectedX) * tolerances.slope)) / Math.abs(reference.slope)) + (tolerances.precision * Math.abs(projectedX)), 'projectY(1)', step)
  testWithinTolerance(series.goodnessOfFit(), Math.max(1 - relativeSumOfSquaredErrors, 0.01), (tolerances.sumOfSquaredErrors + (relativeSumOfSquaredErrors * tolerances.sumOfSquaredDeviationsOfY)) / reference.sumOfSquaredDeviationsOfY, 'goodnessOfFit', step)
  testWithinTolerance(series.varianceOfY(), reference.sumOfSquaredDeviationsOfY / reference.weightSum, tolerances.sumOfSquaredDeviationsOfY / reference.weightSum, 'varianceOfY', step)
  if (points.length >= 3) { testVariancesAgainstReference(series, reference, tolerances, xValue, step) }
}

/**
 * @description The residual variance divides by the number of datapoints minus 2, as the series does, so datapoints without weight count too
 */
function testVariancesAgainstReference (series: Readonly<WLSLinearSeries>, reference: Readonly<ReferenceFit>, tolerances: Readonly<ReferenceTolerances>, xValue: number, step: number): void {
  const degreesOfFreedom = reference.numberOfPoints - 2
  const residualVariance = reference.sumOfSquaredErrors / degreesOfFreedom
  const residualVarianceTolerance = tolerances.sumOfSquaredErrors / degreesOfFreedom
  const averageX = reference.weighedXSum / reference.weightSum
  const distanceFactor = Math.pow(xValue - averageX, 2) / reference.sumOfSquaredDeviationsOfX
  const distanceError = tolerances.relativeDenominator + (tolerances.precision * 4 * (xValue + Math.abs(averageX)) / (xValue - averageX))
  testWithinTolerance(series.residualVariance(), residualVariance, residualVarianceTolerance, 'residualVariance', step)
  testWithinTolerance(series.slopeVariance(), residualVariance / reference.sumOfSquaredDeviationsOfX, (residualVarianceTolerance + (residualVariance * tolerances.relativeDenominator)) / reference.sumOfSquaredDeviationsOfX, 'slopeVariance', step)
  testWithinTolerance(series.projectXVariance(xValue), residualVariance * ((1 / reference.weightSum) + distanceFactor), (residualVarianceTolerance * ((1 / reference.weightSum) + distanceFactor)) + (residualVariance * distanceFactor * distanceError), `projectXVariance(${xValue})`, step)
}

function testLength (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.length(), expectedValue, `Expected length should be ${expectedValue}, encountered a ${series.length()}`)
}

function testXLength (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.length(), expectedValue, `Expected X.length to be ${expectedValue}, encountered a ${series.X.length()}`)
}

function testYLength (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.length(), expectedValue, `Expected Y.length to be ${expectedValue}, encountered a ${series.Y.length()}`)
}

function testGetX (series: Readonly<WLSLinearSeries>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.get(position), expectedValue, `Expected X.get(${position}) to be ${expectedValue}, encountered a ${series.X.get(position)}`)
}

function testGetY (series: Readonly<WLSLinearSeries>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.get(position), expectedValue, `Expected Y.get(${position}) to be ${expectedValue}, encountered a ${series.Y.get(position)}`)
}

function testXAtSeriesBegin (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.atSeriesBegin(), expectedValue, `Expected X.atSeriesBegin to be ${expectedValue}, encountered a ${series.X.atSeriesBegin()}`)
}

function testYAtSeriesBegin (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.atSeriesBegin(), expectedValue, `Expected Y.atSeriesBegin to be ${expectedValue}, encountered a ${series.Y.atSeriesBegin()}`)
}

function testXAtSeriesEnd (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.atSeriesEnd(), expectedValue, `Expected X.atSeriesEnd to be ${expectedValue}, encountered a ${series.X.atSeriesEnd()}`)
}

function testYAtSeriesEnd (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.atSeriesEnd(), expectedValue, `Expected Y.atSeriesEnd to be ${expectedValue}, encountered a ${series.Y.atSeriesEnd()}`)
}

function testNumberOfXValuesAbove (series: Readonly<WLSLinearSeries>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.numberOfValuesAbove(cutoff), expectedValue, `Expected X.numberOfValuesAbove(${cutoff}) to be ${expectedValue}, encountered a ${series.X.numberOfValuesAbove(cutoff)}`)
}

function testNumberOfYValuesAbove (series: Readonly<WLSLinearSeries>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.numberOfValuesAbove(cutoff), expectedValue, `Expected Y.numberOfValuesAbove(${cutoff}) to be ${expectedValue}, encountered a ${series.Y.numberOfValuesAbove(cutoff)}`)
}

function testNumberOfXValuesEqualOrBelow (series: Readonly<WLSLinearSeries>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.numberOfValuesEqualOrBelow(cutoff), expectedValue, `Expected X.numberOfValuesEqualOrBelow(${cutoff}) to be ${expectedValue}, encountered a ${series.X.numberOfValuesEqualOrBelow(cutoff)}`)
}

function testNumberOfYValuesEqualOrBelow (series: Readonly<WLSLinearSeries>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.numberOfValuesEqualOrBelow(cutoff), expectedValue, `Expected Y.numberOfValuesEqualOrBelow(${cutoff}) to be ${expectedValue}, encountered a ${series.Y.numberOfValuesEqualOrBelow(cutoff)}`)
}

function testXSum (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.sum(), expectedValue, `Expected X.sum to be ${expectedValue}, encountered a ${series.X.sum()}`)
}

function testYSum (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.sum(), expectedValue, `Expected y.Sum to be ${expectedValue}, encountered a ${series.Y.sum()}`)
}

function testAverageX (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.average(), expectedValue, `Expected X.average to be ${expectedValue}, encountered a ${series.X.average()}`)
}

function testAverageY (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.average(), expectedValue, `Expected Y.average to be ${expectedValue}, encountered a ${series.Y.average()}`)
}

function testMinimumX (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.minimum(), expectedValue, `Expected X.minimum to be ${expectedValue}, encountered a ${series.X.minimum()}`)
}

function testMinimumY (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.minimum(), expectedValue, `Expected Y.minimum to be ${expectedValue}, encountered a ${series.Y.minimum()}`)
}

function testMaximumX (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.maximum(), expectedValue, `Expected X.maximum to be ${expectedValue}, encountered a ${series.X.maximum()}`)
}

function testMaximumY (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.maximum(), expectedValue, `Expected Y.maximum to be ${expectedValue}, encountered a ${series.Y.maximum()}`)
}

function testMedianX (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.median(), expectedValue, `Expected X.median to be ${expectedValue}, encountered a ${series.X.median()}`)
}

function testMedianY (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.median(), expectedValue, `Expected Y.median to be ${expectedValue}, encountered a ${series.Y.median()}`)
}

function testXSeries (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number[]>) {
  assert.strictEqual(series.X.series().toString(), expectedValue.toString(), `Expected X.series to be ${expectedValue}, encountered a ${series.X.series()}`)
}

function testWeightSeries (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number[]>) {
  assert.strictEqual(series.weight.series().toString(), expectedValue.toString(), `Expected weight.series to be ${expectedValue}, encountered a ${series.weight.series()}`)
}

function testYSeries (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number[]>) {
  assert.strictEqual(series.Y.series().toString(), expectedValue.toString(), `Expected Y.series to be ${expectedValue}, encountered a ${series.Y.series()}`)
}

function testSlopeEquals (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.slope(), expectedValue, `Expected slope to be ${expectedValue}, encountered a ${series.slope()}`)
}

function testInterceptEquals (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.intercept(), expectedValue, `Expected intercept to be ${expectedValue}, encountered ${series.intercept()}`)
}

function testGoodnessOfFitEquals (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.goodnessOfFit(), expectedValue, `Expected goodnessOfFit to be ${expectedValue}, encountered ${series.goodnessOfFit()}`)
}

function testXProjectionEquals (series: Readonly<WLSLinearSeries>, value: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.projectX(value), expectedValue, `Expected projectX at value ${value} to be ${expectedValue}, encountered ${series.projectX(value)}`)
}

function testResidualVarianceEquals (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.residualVariance(), expectedValue, `Expected residualVariance to be ${expectedValue}, encountered ${series.residualVariance()}`)
}

function testSlopeVarianceEquals (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.slopeVariance(), expectedValue, `Expected slopeVariance to be ${expectedValue}, encountered ${series.slopeVariance()}`)
}

function testVarianceOfYEquals (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.varianceOfY(), expectedValue, `Expected varianceOfY to be ${expectedValue}, encountered ${series.varianceOfY()}`)
}

function testXProjectionVarianceEquals (series: Readonly<WLSLinearSeries>, value: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.projectXVariance(value), expectedValue, `Expected projectXVariance at value ${value} to be ${expectedValue}, encountered ${series.projectXVariance(value)}`)
}

function testYProjectionEquals (series: Readonly<WLSLinearSeries>, value: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.projectY(value), expectedValue, `Expected projectY at value ${value} to be ${expectedValue}, encountered ${series.projectY(value)}`)
}

function testReliable (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<boolean>) {
  assert.strictEqual(series.reliable(), expectedValue, `Expected reliable to be ${expectedValue}, encountered ${series.reliable()}`)
}
