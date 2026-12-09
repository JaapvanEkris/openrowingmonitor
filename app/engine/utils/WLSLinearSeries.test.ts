/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file This constains all tests for the WLS Linear Series
 */
import { test, assert, describe } from 'vitest'
import { createWLSLinearSeries } from './WLSLinearSeries.ts'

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
  test('Correct behaviour of a series after several puhed values, function y = 3x - 6, noisefree, 1 datapoint', () => {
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

  test('Correct behaviour of a series after several puhed values, function y = 3x - 6, noisefree, 2 datapoints', () => {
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

  test('Correct behaviour of a series after several puhed values, function y = 3x - 6, noisefree, 3 datapoints', () => {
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
  test('Correct behaviour of a series after several puhed values, function y = 3x - 6, noisefree, 4 datapoints', () => {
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

  test('Correct behaviour of an unweighted series after several puhed values, function y = 3x - 6, noisefree, 5 datapoints', () => {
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

  test('Correct behaviour of a uniformly weighted series after several puhed values, function y = 3x - 6, noisefree, 5 datapoints', () => {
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
})

function testLength (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.length(), expectedValue, `Expected length should be ${expectedValue}, encountered a ${series.length()}`)
}

function testXLength (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.X.length(), expectedValue, `Expected X.length to be ${expectedValue}, encountered a ${series.X.length()}`)
}

function testYLength (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.Y.length(), expectedValue, `Expected Y.length to be ${expectedValue}, encountered a ${series.Y.length()}`)
}

function testGetX (series: Readonly<WLSLinearSeries>, position: Readonly<number>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.X.get(position), expectedValue, `Expected X.get(${position}) to be ${expectedValue}, encountered a ${series.X.get(position)}`)
}

function testGetY (series: Readonly<WLSLinearSeries>, position: Readonly<number>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.Y.get(position), expectedValue, `Expected X.get(${position}) to be ${expectedValue}, encountered a ${series.Y.get(position)}`)
}

function testXAtSeriesBegin (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.X.atSeriesBegin(), expectedValue, `Expected X.atSeriesBegin to be ${expectedValue}, encountered a ${series.X.atSeriesBegin()}`)
}

function testYAtSeriesBegin (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.Y.atSeriesBegin(), expectedValue, `Expected Y.atSeriesBegin to be ${expectedValue}, encountered a ${series.Y.atSeriesBegin()}`)
}

function testXAtSeriesEnd (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.X.atSeriesEnd(), expectedValue, `Expected X.atSeriesEnd to be ${expectedValue}, encountered a ${series.X.atSeriesEnd()}`)
}

function testYAtSeriesEnd (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.Y.atSeriesEnd(), expectedValue, `Expected Y.atSeriesEnd to be ${expectedValue}, encountered a ${series.Y.atSeriesEnd()}`)
}

function testNumberOfXValuesAbove (series: Readonly<WLSLinearSeries>, cutoff: Readonly<number>, expectedValue) {
  assert.strictEqual(series.X.numberOfValuesAbove(cutoff), expectedValue, `Expected X.numberOfValuesAbove(${cutoff}) to be ${expectedValue}, encountered a ${series.X.numberOfValuesAbove(cutoff)}`)
}

function testNumberOfYValuesAbove (series: Readonly<WLSLinearSeries>, cutoff: Readonly<number>, expectedValue) {
  assert.strictEqual(series.Y.numberOfValuesAbove(cutoff), expectedValue, `Expected Y.numberOfValuesAbove(${cutoff}) to be ${expectedValue}, encountered a ${series.Y.numberOfValuesAbove(cutoff)}`)
}

function testNumberOfXValuesEqualOrBelow (series: Readonly<WLSLinearSeries>, cutoff, expectedValue) {
  assert.strictEqual(series.X.numberOfValuesEqualOrBelow(cutoff), expectedValue, `Expected X.numberOfValuesEqualOrBelow(${cutoff}) to be ${expectedValue}, encountered a ${series.X.numberOfValuesEqualOrBelow(cutoff)}`)
}

function testNumberOfYValuesEqualOrBelow (series: Readonly<WLSLinearSeries>, cutoff: Readonly<number>, expectedValue) {
  assert.strictEqual(series.Y.numberOfValuesEqualOrBelow(cutoff), expectedValue, `Expected Y.numberOfValuesEqualOrBelow(${cutoff}) to be ${expectedValue}, encountered a ${series.Y.numberOfValuesEqualOrBelow(cutoff)}`)
}

function testXSum (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.X.sum(), expectedValue, `Expected X.sum to be ${expectedValue}, encountered a ${series.X.sum()}`)
}

function testYSum (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.Y.sum(), expectedValue, `Expected y.Sum to be ${expectedValue}, encountered a ${series.Y.sum()}`)
}

function testAverageX (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.X.average(), expectedValue, `Expected X.average to be ${expectedValue}, encountered a ${series.X.average()}`)
}

function testAverageY (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.Y.average(), expectedValue, `Expected Y.average to be ${expectedValue}, encountered a ${series.Y.average()}`)
}

function testMinimumX (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.X.minimum(), expectedValue, `Expected X.minimum to be ${expectedValue}, encountered a ${series.X.minimum()}`)
}

function testMinimumY (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.Y.minimum(), expectedValue, `Expected Y.minimum to be ${expectedValue}, encountered a ${series.Y.minimum()}`)
}

function testMaximumX (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.X.maximum(), expectedValue, `Expected X.maximum to be ${expectedValue}, encountered a ${series.X.maximum()}`)
}

function testMaximumY (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.Y.maximum(), expectedValue, `Expected Y.maximum to be ${expectedValue}, encountered a ${series.Y.maximum()}`)
}
function testMedianX (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.X.median(), expectedValue, `Expected X.median to be ${expectedValue}, encountered a ${series.X.median()}`)
}

function testMedianY (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.Y.median(), expectedValue, `Expected Y.median to be ${expectedValue}, encountered a ${series.Y.median()}`)
}
function testXSeries (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number[]>) {
  assert.strictEqual(series.X.series().toString(), expectedValue.toString(), `Expected X.series to be ${expectedValue}, encountered a ${series.X.series()}`)
}

function testYSeries (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number[]>) {
  assert.strictEqual(series.Y.series().toString(), expectedValue.toString(), `Expected Y.series to be ${expectedValue}, encountered a ${series.Y.series()}`)
}

function testSlopeEquals (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.slope(), expectedValue, `Expected slope to be ${expectedValue}, encountered a ${series.slope()}`)
}

function testInterceptEquals (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.intercept(), expectedValue, `Expected intercept to be ${expectedValue}, encountered ${series.intercept()}`)
}

function testGoodnessOfFitEquals (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.goodnessOfFit(), expectedValue, `Expected goodnessOfFit to be ${expectedValue}, encountered ${series.goodnessOfFit()}`)
}

function testXProjectionEquals (series: Readonly<WLSLinearSeries>, value: Readonly<number>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.projectX(value), expectedValue, `Expected projectX at value ${value} to be ${expectedValue}, encountered ${series.projectX(value)}`)
}

function testResidualVarianceEquals (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.residualVariance(), expectedValue, `Expected residualVariance to be ${expectedValue}, encountered ${series.residualVariance()}`)
}

function testSlopeVarianceEquals (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.slopeVariance(), expectedValue, `Expected slopeVariance to be ${expectedValue}, encountered ${series.slopeVariance()}`)
}

function testVarianceOfYEquals (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.varianceOfY(), expectedValue, `Expected varianceOfY to be ${expectedValue}, encountered ${series.varianceOfY()}`)
}

function testXProjectionVarianceEquals (series: Readonly<WLSLinearSeries>, value: Readonly<number>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.projectXVariance(value), expectedValue, `Expected projectXVariance at value ${value} to be ${expectedValue}, encountered ${series.projectXVariance(value)}`)
}

function testYProjectionEquals (series: Readonly<WLSLinearSeries>, value: Readonly<number>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.projectY(value), expectedValue, `Expected projectY at value ${value} to be ${expectedValue}, encountered ${series.projectY(value)}`)
}

function testReliable (series: Readonly<WLSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.reliable(), expectedValue, `Expected reliable to be ${expectedValue}, encountered ${series.reliable()}`)
}
