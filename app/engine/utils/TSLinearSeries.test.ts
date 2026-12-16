/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file Tests of the TSLinearSeries module:
 * - Initialisation, pushes and pushing out of the series on the line y = 3x - 6, with and without noise and weights
 * - Weights_01 and _02: weights that decide the slope and intercept, and the weights of invalid, negative and missing weight arguments
 * - GoodnessOfFit_01 to _05: a fit worse than the average (SSE > SST), the minimum of 0.01 just below SSE = SST and for single datapoints,
 *   the weighted geometric mean of the local goodness of fit, which equals the goodness of fit, and a datapoint without weight off a
 *   (nearly) perfect fit, with and without spread in the other datapoints
 * - Cache_01: the lazily calculated intercept and goodness of fit after a new push, against a fresh series
 * - DragCalculation_01 to _08: the spin-down of the recovery and the dwell of BasicCurves, with the four noise variants
 * - Edge_01 to _09: horizontal, vertical, identical and weightless series, invalid datapoints and positions outside the series
 * - Reference_01 to _03: long seeded sequences, compared after every push with a weighted Theil-Sen regression over all pairs: an unlimited
 *   series, a window of 12 datapoints (the flank of Flywheel.ts) and a window of 5 datapoints on coarse data with many equal slopes
 * - STRESS_Theoretical_01 to _04: series of 4000 datapoints
 * - A reset, and the reuse of the series after a reset
 *
 * Test coverage:
 *  - Statement coverage: 98.51%
 *  - Branch coverge: 94.49%
 *  - Function coverage: 100%
 *  - Line coverage: 98.47%
 */
// @vitest-environment node
import { test, assert, describe } from 'vitest'
import { createTSLinearSeries } from './TSLinearSeries.ts'
import type { TSLinearSeries } from './TSLinearSeries.ts'
import { cleanSimulatorDwell, cleanSimulatorRecovery, createImpulseStream, fuzzing } from './BasicCurves.ts'
import type { impulseStream } from './BasicCurves.ts'

describe('Initialisation of the TSLinearSeries object', () => {
/**
 * @description Test behaviour for no datapoints
 */
  test('Correct behaviour of a TSLinear series after initialisation', () => {
    const dataSeries = createTSLinearSeries(3)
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
    testCoefficientA(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 0, undefined)
    testXProjectionEquals(dataSeries, 1, undefined)
    testYProjectionEquals(dataSeries, 1, undefined)
  })
})

describe('Test behaviour of the TSLinearSeries object when data is pushed', () => {
  /**
   * @description Test behaviour for a single datapoint
   */
  test('Correct behaviour of a series after a pushed value, function y = 3x - 6, noisefree, 1 datapoint', () => {
    const dataSeries = createTSLinearSeries(3)
    testLength(dataSeries, 0)
    testReliable(dataSeries, false)
    dataSeries.push(5, 9)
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
    testCoefficientA(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 0, undefined)
    testXProjectionEquals(dataSeries, 1, undefined)
    testYProjectionEquals(dataSeries, 1, undefined)
  })

  test('Correct behaviour of a series after several pushed values, function y = 3x - 6, noisefree, 2 datapoints', () => {
    const dataSeries = createTSLinearSeries(3)
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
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
    testCoefficientA(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testCoefficientB(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 0, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 1, 1)
    testXProjectionEquals(dataSeries, 3, 3)
    testXProjectionEquals(dataSeries, 5, 9)
    testYProjectionEquals(dataSeries, 3, 3)
    testYProjectionEquals(dataSeries, 9, 5)
  })

  test('Correct behaviour of a series after several pushed values, function y = 3x - 6, noisefree, 3 datapoints', () => {
    const dataSeries = createTSLinearSeries(3)
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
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
    testCoefficientA(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testCoefficientB(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 0, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 1, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 2, 1)
    testXProjectionEquals(dataSeries, 3, 3)
    testXProjectionEquals(dataSeries, 5, 9)
    testXProjectionEquals(dataSeries, 4, 6)
    testYProjectionEquals(dataSeries, 3, 3)
    testYProjectionEquals(dataSeries, 9, 5)
    testYProjectionEquals(dataSeries, 6, 4)
    testLocalGoodnessOfFitEquals(dataSeries, 3, undefined) // Overshooting the length of the series
  })

  test('Correct behaviour of a series after several pushed values, function y = 3x - 6, noisefree, 3 datapoints, uniform (halved) weights', () => {
    const dataSeries = createTSLinearSeries(3)
    dataSeries.push(5, 9, 0.5)
    dataSeries.push(3, 3, 0.5)
    dataSeries.push(4, 6, 0.5)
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
    testCoefficientA(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testCoefficientB(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 0, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 1, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 2, 1)
  })
})

describe('Test behaviour of the TSLinearSeries object when data is pushed out', () => {
  /**
   * @description Test behaviour for a single datapoint
   */
  test('Correct behaviour of a series after several puhed values, function y = 3x - 6, noisefree, 4 datapoints', () => {
    const dataSeries = createTSLinearSeries(3)
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    testLength(dataSeries, 3)
    testXLength(dataSeries, 3)
    testYLength(dataSeries, 3)
    testReliable(dataSeries, true)
    testGetX(dataSeries, 0, 3)
    testGetY(dataSeries, 0, 3)
    testGetX(dataSeries, 1, 4)
    testGetY(dataSeries, 1, 6)
    testGetX(dataSeries, 2, 6)
    testGetY(dataSeries, 2, 12)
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
    testCoefficientA(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testCoefficientB(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 0, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 1, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 2, 1)
  })

  test('Correct behaviour of a series after several puhed values, function y = 3x - 6, noisefree, 5 datapoints', () => {
    const dataSeries = createTSLinearSeries(3)
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 3)
    testReliable(dataSeries, true)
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
    testSlopeEquals(dataSeries, 3)
    testCoefficientA(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testCoefficientB(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 0, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 1, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 2, 1)
  })

  test('Series with 5 elements, with 2 noisy datapoints, ideal function y = 3x - 6, uniform weights', () => {
    const dataSeries = createTSLinearSeries(5)
    dataSeries.push(5, 9)
    dataSeries.push(3, 2)
    dataSeries.push(4, 7)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3) // Theoretical noisefree value 3
    testCoefficientA(dataSeries, 3)
    testInterceptEquals(dataSeries, -6) // Theoretical noisefree value -6
    testCoefficientB(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 0.9858356940509915) // Ideal value 1
    testLocalGoodnessOfFitEquals(dataSeries, 0, 1)
    testXProjectionEquals(dataSeries, 1, -3) // Theoretical noisefree value -3
    testLocalGoodnessOfFitEquals(dataSeries, 1, 0.9649645221821612) // Theoretical value: 0.9649645221821612 ((348/353)^2.5), error: 0%
    testXProjectionEquals(dataSeries, 3, 3) // Theoretical noisefree value 3
    testLocalGoodnessOfFitEquals(dataSeries, 2, 0.9649645221821612) // Theoretical value: 0.9649645221821612 ((348/353)^2.5), error: 0%
    testXProjectionEquals(dataSeries, 4, 6) // Theoretical noisefree value 6
    testLocalGoodnessOfFitEquals(dataSeries, 3, 1)
    testXProjectionEquals(dataSeries, 5, 9) // Theoretical noisefree value 9
    testLocalGoodnessOfFitEquals(dataSeries, 4, 1)
    testXProjectionEquals(dataSeries, 6, 12) // Theoretical noisefree value 12
  })

  test('Series with 5 elements, with 2 noisy datapoints, ideal function y = 3x - 6, non-uniform weights', () => {
    const dataSeries = createTSLinearSeries(5)
    dataSeries.push(5, 9, 1)
    dataSeries.push(3, 2, 0.5)
    dataSeries.push(4, 7, 0.5)
    dataSeries.push(6, 12, 1)
    dataSeries.push(1, -3, 1)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3) // Theoretical noisefree value 3
    testCoefficientA(dataSeries, 3)
    testInterceptEquals(dataSeries, -6) // Theoretical noisefree value -6
    testCoefficientB(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 0.9925338310779281) // Ideal value 1
    testLocalGoodnessOfFitEquals(dataSeries, 0, 1)
    testXProjectionEquals(dataSeries, 1, -3) // Theoretical noisefree value -3
    testLocalGoodnessOfFitEquals(dataSeries, 1, 0.9704681247224314)
    testXProjectionEquals(dataSeries, 3, 3) // Theoretical noisefree value 3
    testLocalGoodnessOfFitEquals(dataSeries, 2, 0.9704681247224314)
    testXProjectionEquals(dataSeries, 4, 6) // Theoretical noisefree value 6
    testLocalGoodnessOfFitEquals(dataSeries, 3, 1)
    testXProjectionEquals(dataSeries, 5, 9) // Theoretical noisefree value 9
    testLocalGoodnessOfFitEquals(dataSeries, 4, 1)
    testXProjectionEquals(dataSeries, 6, 12) // Theoretical noisefree value 12
  })
})

describe('Test of the weights of the TSLinearSeries object', () => {
  // Slopes, with their combined weights: 1 (2), 2 (1), 2 (2), 2 (2), 2.5 (1), 3 (1), 3.25 (0.5), 11/3 (0.5), 4 (0.5) and 7 (1). Half of the total
  // weight of 11.5 falls within the slopes of 2, where the unweighted median is the average of the 5th and 6th slope, 2.5 and 3. With slope 2,
  // the residuals are 0, 0, 1, 0 and 5, so SSE = 13.5 and SST = 740/11, and the local goodness of fit is GoF^(5.5 * residual^2 / 13.5)
  test('Weights_01: Series with 5 datapoints, where the weights decide the slope and the intercept', () => {
    const uniformSeries = createTSLinearSeries(5)
    uniformSeries.push(1, -2)
    uniformSeries.push(2, 0)
    uniformSeries.push(3, 3)
    uniformSeries.push(4, 4)
    uniformSeries.push(5, 11)
    testSlopeEquals(uniformSeries, 2.75) // Theoretical value: 2.75, error: 0%
    testInterceptEquals(uniformSeries, -5.25) // Theoretical value: -5.25, error: 0%
    testGoodnessOfFitEquals(uniformSeries, 0.902580971659919) // Theoretical value: 0.902580971659919 (3567/3952), error: 0%
    const weightedSeries = createTSLinearSeries(5)
    weightedSeries.push(1, -2, 1)
    weightedSeries.push(2, 0, 1)
    weightedSeries.push(3, 3, 1)
    weightedSeries.push(4, 4, 2)
    weightedSeries.push(5, 11, 0.5)
    testReliable(weightedSeries, true)
    testSlopeEquals(weightedSeries, 2) // Theoretical value: 2, error: 0%
    testCoefficientA(weightedSeries, 2)
    testInterceptEquals(weightedSeries, -4) // Theoretical value: -4, error: 0%
    testCoefficientB(weightedSeries, -4)
    testGoodnessOfFitEquals(weightedSeries, 0.7993243243243243) // Theoretical value: 0.7993243243243243 (1183/1480), error: 0%
    testLocalGoodnessOfFitEquals(weightedSeries, 0, 1) // Theoretical value: 1, error: 0%
    testLocalGoodnessOfFitEquals(weightedSeries, 1, 1) // Theoretical value: 1, error: 0%
    testLocalGoodnessOfFitEquals(weightedSeries, 2, 0.9127853088100675) // Theoretical value: 0.9127853088100675, error: 0%
    testLocalGoodnessOfFitEquals(weightedSeries, 3, 1) // Theoretical value: 1, error: 0%
    testLocalGoodnessOfFitEquals(weightedSeries, 4, 0.10214474733220924) // Theoretical value: 0.10214474733220923, error: 1.4e-14%
    testXProjectionEquals(weightedSeries, 3, 2)
    testYProjectionEquals(weightedSeries, 2, 3)
  })

  test('Weights_02: Series with an invalid and a negative weight, which count as 0.01, and a missing weight, which counts as 1', () => {
    const dataSeries = createTSLinearSeries(5)
    dataSeries.push(1, 1, NaN)
    dataSeries.push(2, 3)
    dataSeries.push(3, 5, -2)
    testLength(dataSeries, 3)
    testWeight(dataSeries, 0, 0.01)
    testWeight(dataSeries, 1, 1)
    testWeight(dataSeries, 2, 0.01)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 2)
    testInterceptEquals(dataSeries, -1)
    testGoodnessOfFitEquals(dataSeries, 1)
  })
})

describe('Test of the goodness of fit of the TSLinearSeries object', () => {
  // The slopes are -2, 0 and 2, so the line is y = 4 with residuals 0, -2 and 0: SSE = 4 exceeds SST = 8/3. The middle datapoint's local
  // goodness of fit would be 0.01^(3 * 4 / 4) = 1e-6, so it is held at the minimum of 0.01
  test('GoodnessOfFit_01: Series with 3 datapoints, fitted worse than by their average', () => {
    const dataSeries = createTSLinearSeries(3)
    dataSeries.push(0, 4)
    dataSeries.push(1, 2)
    dataSeries.push(2, 4)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 0)
    testInterceptEquals(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 0.01)
    testLocalGoodnessOfFitEquals(dataSeries, 0, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 1, 0.01)
    testLocalGoodnessOfFitEquals(dataSeries, 2, 1)
  })

  // The slopes -5, -4, -1, 0.5, 1 and 6 give the line y = -0.25x + 3.875, with SSE = 22.5625 just below SST = 22.75: 1 - SSE / SST = 0.0082 is
  // held at 0.01. The residuals of the first and last datapoint give a local goodness of fit of 0.01^(4 * 1.265625 / 22.5625), the other two would
  // fall below 0.01
  test('GoodnessOfFit_02: Series with 4 datapoints, fitted just better than by their average', () => {
    const dataSeries = createTSLinearSeries(4)
    dataSeries.push(0, 5)
    dataSeries.push(1, 1)
    dataSeries.push(2, 7)
    dataSeries.push(3, 2)
    testSlopeEquals(dataSeries, -0.25)
    testInterceptEquals(dataSeries, 3.875)
    testGoodnessOfFitEquals(dataSeries, 0.01)
    testLocalGoodnessOfFitEquals(dataSeries, 0, 0.3558332582974555) // Theoretical value: 0.3558332582974555, error: 0%
    testLocalGoodnessOfFitEquals(dataSeries, 1, 0.01)
    testLocalGoodnessOfFitEquals(dataSeries, 2, 0.01)
    testLocalGoodnessOfFitEquals(dataSeries, 3, 0.3558332582974555) // Theoretical value: 0.3558332582974555, error: 0%
  })

  // The local goodness of fit is GoF^(sum of weights * residual^2 / SSE), so its geometric mean, weighted with the datapoint weights, is the
  // goodness of fit itself, as long as no datapoint is held at the minimum of 0.01
  test('GoodnessOfFit_03: The weighted geometric mean of the local goodness of fit equals the goodness of fit', () => {
    const dataSeries = createTSLinearSeries(5)
    dataSeries.push(1, -2, 1)
    dataSeries.push(2, 0, 1)
    dataSeries.push(3, 3, 1)
    dataSeries.push(4, 4, 2)
    dataSeries.push(5, 11, 0.5)
    testWeightedGeometricMeanOfLocalGoodnessOfFit(dataSeries, 0.7993243243243243)
    const noisySeries = createTSLinearSeries(5)
    noisySeries.push(5, 9, 1)
    noisySeries.push(3, 2, 0.5)
    noisySeries.push(4, 7, 0.5)
    noisySeries.push(6, 12, 1)
    noisySeries.push(1, -3, 1)
    testWeightedGeometricMeanOfLocalGoodnessOfFit(noisySeries, 0.9925338310779281)
  })

  // The weighted datapoints lie on y = 3x - 6, with SST = 154.8, and the datapoint (3, 10) without weight is 7 off the line. As SSE goes to 0, the
  // local goodness of fit GoF^(sum of weights * residual^2 / SSE) tends to exp(-(sum of weights) * residual^2 / SST), so a perfect fit gives that
  // limit, and a weighted datapoint 0.000001 off the line gives nearly the same
  test('GoodnessOfFit_04: Series with a datapoint without weight, off a (nearly) perfect fit', () => {
    const dataSeries = createTSLinearSeries(6)
    dataSeries.push(1, -3, 1)
    dataSeries.push(2, 0, 1)
    dataSeries.push(3, 10, 0)
    dataSeries.push(4, 6, 1)
    dataSeries.push(5, 9, 1)
    dataSeries.push(6, 12, 1)
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 0, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 2, 0.2054223164816466) // Theoretical value: 0.20542231648164658 (exp(-5 * 49 / 154.8)), error: 1.4e-14%
    testLocalGoodnessOfFitEquals(dataSeries, 5, 1)
    const nearlyPerfectSeries = createTSLinearSeries(6)
    nearlyPerfectSeries.push(1, -3, 1)
    nearlyPerfectSeries.push(2, 0.000001, 1)
    nearlyPerfectSeries.push(3, 10, 0)
    nearlyPerfectSeries.push(4, 6, 1)
    nearlyPerfectSeries.push(5, 9, 1)
    nearlyPerfectSeries.push(6, 12, 1)
    testSlopeEquals(nearlyPerfectSeries, 3)
    testInterceptEquals(nearlyPerfectSeries, -6)
    testGoodnessOfFitEquals(nearlyPerfectSeries, 0.9999999999999936)
    testLocalGoodnessOfFitEquals(nearlyPerfectSeries, 2, 0.20542229631920986) // Theoretical value: 0.2054222963192098, error: 2.7e-14%
  })

  // The weighted datapoints lie on the horizontal line y = 6, so SSE and SST are both 0, and the limit of the local goodness of fit is 0 for any
  // datapoint off the line
  test('GoodnessOfFit_05: Series with a datapoint without weight, off a perfect fit of datapoints without spread', () => {
    const dataSeries = createTSLinearSeries(3)
    dataSeries.push(1, 6, 1)
    dataSeries.push(2, 6, 1)
    dataSeries.push(3, 9, 0)
    testSlopeEquals(dataSeries, 0)
    testInterceptEquals(dataSeries, 6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 0, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 1, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 2, 0.01)
  })
})

describe('Test of the lazy calculations of the TSLinearSeries object', () => {
  test('Cache_01: The intercept and goodness of fit after a push, against a fresh series with the same datapoints', () => {
    const dataSeries = createTSLinearSeries(5)
    dataSeries.push(1, -3)
    dataSeries.push(2, 0)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    testInterceptEquals(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 3, 1)
    dataSeries.push(5, 11)
    dataSeries.push(6, 10)
    const freshSeries = createTSLinearSeries(5)
    freshSeries.push(2, 0)
    freshSeries.push(3, 3)
    freshSeries.push(4, 6)
    freshSeries.push(5, 11)
    freshSeries.push(6, 10)
    testSlopeEquals(dataSeries, freshSeries.slope())
    testLocalGoodnessOfFitEquals(dataSeries, 4, freshSeries.localGoodnessOfFit(4))
    testInterceptEquals(dataSeries, freshSeries.intercept())
    testGoodnessOfFitEquals(dataSeries, freshSeries.goodnessOfFit())
    testLocalGoodnessOfFitEquals(dataSeries, 0, freshSeries.localGoodnessOfFit(0))
    testLocalGoodnessOfFitEquals(dataSeries, 3, freshSeries.localGoodnessOfFit(3))
    testXProjectionEquals(dataSeries, 7, freshSeries.projectX(7))
  })
})

/**
 * During a spin-down under air drag alone, 1/ω rises linearly in time at k/I = 6/5005 rad^-1 (dragfactor 120, inertia 0.1001 kg m^2),
 * so currentDt is exactly linear in the time of the impulse, with slope 1 - e^(-2π/5005) for 6 impulses per revolution.
 * The dwell continues the recovery for 30 seconds, so it follows the same line while currentDt grows almost six-fold
 */
describe('Test of drag calculation capabilities', () => {
  test('DragCalculation_01: Spin-down of the recovery with dragfactor 120 on the Theoretical_Model, noisefree', () => {
    const dataSeries = createTSLinearSeries()

    simulateSpinDownOfImpulseStream(dataSeries, createImpulseStream(cleanSimulatorRecovery, 6, fuzzing.noNoise))

    testSlopeEquals(dataSeries, 0.001254594017815189) // Theoretical value: 0.0012545940178151631, error: 2.1e-12%
    testInterceptEquals(dataSeries, 0.007970095062827726) // Theoretical value: 0.00797009506282773, error: -6.5e-14%
    testGoodnessOfFitEquals(dataSeries, 1) // Theoretical value: 1, error: 0%
  })

  test('DragCalculation_02: Spin-down of the recovery with dragfactor 120 on the Theoretical_Model, with random noise', () => {
    const dataSeries = createTSLinearSeries()

    simulateSpinDownOfImpulseStream(dataSeries, createImpulseStream(cleanSimulatorRecovery, 6, fuzzing.randomNoise))

    testSlopeEquals(dataSeries, 0.001254749736022028) // Theoretical value: 0.0012545940178151631, error: 0.012%
    testInterceptEquals(dataSeries, 0.007969930415925612) // Theoretical value: 0.00797009506282773, error: -0.0021%
    testGoodnessOfFitEquals(dataSeries, 0.999734203980143) // Theoretical value: 1, error: -0.027%
  })

  test('DragCalculation_03: Spin-down of the recovery with dragfactor 120 on the Theoretical_Model, with systematic noise', () => {
    const dataSeries = createTSLinearSeries()

    simulateSpinDownOfImpulseStream(dataSeries, createImpulseStream(cleanSimulatorRecovery, 6, fuzzing.systematicNoise))

    testSlopeEquals(dataSeries, 0.0012668751159444504) // Theoretical value: 0.0012545940178151631, error: 0.98%
    testInterceptEquals(dataSeries, 0.00806945872670106) // Theoretical value: 0.00797009506282773, error: 1.25%
    testGoodnessOfFitEquals(dataSeries, 0.9406485727223571) // Theoretical value: 1, error: -5.94%
  })

  test('DragCalculation_04: Spin-down of the recovery with dragfactor 120 on the Theoretical_Model, with systematic and random noise', () => {
    const dataSeries = createTSLinearSeries()

    simulateSpinDownOfImpulseStream(dataSeries, createImpulseStream(cleanSimulatorRecovery, 6, fuzzing.systematicPlusRandomNoise))

    testSlopeEquals(dataSeries, 0.0012544605301355429) // Theoretical value: 0.0012545940178151631, error: -0.011%
    testInterceptEquals(dataSeries, 0.008057146396460482) // Theoretical value: 0.00797009506282773, error: 1.09%
    testGoodnessOfFitEquals(dataSeries, 0.9476601209692764) // Theoretical value: 1, error: -5.23%
  })

  test('DragCalculation_05: Spin-down of the dwell with dragfactor 120 on the Theoretical_Model, noisefree', () => {
    const dataSeries = createTSLinearSeries()

    simulateSpinDownOfImpulseStream(dataSeries, createImpulseStream(cleanSimulatorDwell, 6, fuzzing.noNoise))

    testSlopeEquals(dataSeries, 0.0012545940178151898) // Theoretical value: 0.0012545940178151631, error: 2.1e-12%
    testInterceptEquals(dataSeries, 0.007970095062827667) // Theoretical value: 0.00797009506282773, error: -8.1e-13%
    testGoodnessOfFitEquals(dataSeries, 1) // Theoretical value: 1, error: 0%
  }, 60000) // Timeout in ms

  test('DragCalculation_06: Spin-down of the dwell with dragfactor 120 on the Theoretical_Model, with random noise', () => {
    const dataSeries = createTSLinearSeries()

    simulateSpinDownOfImpulseStream(dataSeries, createImpulseStream(cleanSimulatorDwell, 6, fuzzing.randomNoise))

    testSlopeEquals(dataSeries, 0.001254541544811264) // Theoretical value: 0.0012545940178151631, error: -0.0042%
    testInterceptEquals(dataSeries, 0.007970631078730077) // Theoretical value: 0.00797009506282773, error: 0.0067%
    testGoodnessOfFitEquals(dataSeries, 0.9999893791322247) // Theoretical value: 1, error: -0.0011%
  }, 60000) // Timeout in ms

  test('DragCalculation_07: Spin-down of the dwell with dragfactor 120 on the Theoretical_Model, with systematic noise', () => {
    const dataSeries = createTSLinearSeries()

    simulateSpinDownOfImpulseStream(dataSeries, createImpulseStream(cleanSimulatorDwell, 6, fuzzing.systematicNoise))

    testSlopeEquals(dataSeries, 0.0012550299476317742) // Theoretical value: 0.0012545940178151631, error: 0.035%
    testInterceptEquals(dataSeries, 0.00806971772886156) // Theoretical value: 0.00797009506282773, error: 1.25%
    testGoodnessOfFitEquals(dataSeries, 0.9983027484748835) // Theoretical value: 1, error: -0.17%
  }, 60000) // Timeout in ms

  test('DragCalculation_08: Spin-down of the dwell with dragfactor 120 on the Theoretical_Model, with systematic and random noise', () => {
    const dataSeries = createTSLinearSeries()

    simulateSpinDownOfImpulseStream(dataSeries, createImpulseStream(cleanSimulatorDwell, 6, fuzzing.systematicPlusRandomNoise))

    testSlopeEquals(dataSeries, 0.0012547623400437093) // Theoretical value: 0.0012545940178151631, error: 0.013%
    testInterceptEquals(dataSeries, 0.008057095054784589) // Theoretical value: 0.00797009506282773, error: 1.09%
    testGoodnessOfFitEquals(dataSeries, 0.9983231680593428) // Theoretical value: 1, error: -0.17%
  }, 60000) // Timeout in ms
})

describe('Edge-cases', () => {
  test('Edge_01: Series with 5 elements, on the horizontal line y = 6', () => {
    const dataSeries = createTSLinearSeries(5)
    dataSeries.push(1, 6)
    dataSeries.push(2, 6)
    dataSeries.push(3, 6)
    dataSeries.push(4, 6)
    dataSeries.push(5, 6)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 0)
    testCoefficientA(dataSeries, 0)
    testInterceptEquals(dataSeries, 6)
    testCoefficientB(dataSeries, 6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 0, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 1, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 2, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 3, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 4, 1)
    testXProjectionEquals(dataSeries, 3.5, 6)
    testYProjectionEquals(dataSeries, 6, undefined)
  })

  test('Edge_02: Series with 5 elements, vertical line x = 6', () => {
    const dataSeries = createTSLinearSeries(5)
    dataSeries.push(6, 1)
    dataSeries.push(6, 2)
    dataSeries.push(6, 3)
    dataSeries.push(6, 4)
    dataSeries.push(6, 5)
    testReliable(dataSeries, false)
    testSlopeEquals(dataSeries, undefined)
    testCoefficientA(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 0, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 1, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 2, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 3, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 4, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 5, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    testYProjectionEquals(dataSeries, 6, undefined)
    // Recovery afterwards
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testCoefficientA(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testCoefficientB(dataSeries, -6)
  })

  test('Edge_03: Series with 5 elements, vertical line, x = 6, after pushing out a valid series', () => {
    const dataSeries = createTSLinearSeries(5)
    // Push a valid series
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testCoefficientA(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testCoefficientB(dataSeries, -6)
    // Inject a bad series
    dataSeries.push(6, 1)
    dataSeries.push(6, 2)
    dataSeries.push(6, 3)
    dataSeries.push(6, 4)
    dataSeries.push(6, 5)
    testReliable(dataSeries, false)
    testSlopeEquals(dataSeries, undefined)
    testCoefficientA(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 0, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 1, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 2, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 3, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 4, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 5, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    testYProjectionEquals(dataSeries, 6, undefined)
    // Recovery afterwards
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testCoefficientA(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testCoefficientB(dataSeries, -6)
  })

  test('Edge_04: Series with 5 identical elements (x,y) = (1,1)', () => {
    const dataSeries = createTSLinearSeries(5)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    testReliable(dataSeries, false)
    testSlopeEquals(dataSeries, undefined)
    testCoefficientA(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 0, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 1, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 2, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 3, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 4, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 5, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    testYProjectionEquals(dataSeries, 6, undefined)
    // Recovery afterwards
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testCoefficientA(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testCoefficientB(dataSeries, -6)
  })

  test('Edge_05: Series with 5 identical datapoints (x,y) = (1,1), after pushing out a valid series', () => {
    const dataSeries = createTSLinearSeries(5)
    // Push a valid series
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testCoefficientA(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testCoefficientB(dataSeries, -6)
    // Inject a bad series
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    testReliable(dataSeries, false)
    testSlopeEquals(dataSeries, undefined)
    testCoefficientA(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 0, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 1, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 2, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 3, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 4, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 5, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    testYProjectionEquals(dataSeries, 6, undefined)
    // Recovery afterwards
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testCoefficientA(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testCoefficientB(dataSeries, -6)
  })

  test('Edge_06: Series with 5 elements, y = x, but no weight', () => {
    const dataSeries = createTSLinearSeries(5)
    dataSeries.push(1, 1, 0)
    dataSeries.push(2, 2, 0)
    dataSeries.push(3, 3, 0)
    dataSeries.push(4, 4, 0)
    dataSeries.push(5, 5, 0)
    testReliable(dataSeries, false)
    testSlopeEquals(dataSeries, undefined)
    testCoefficientA(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 0, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 1, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 2, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 3, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 4, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 5, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    testYProjectionEquals(dataSeries, 6, undefined)
    // Recovery afterwards
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testCoefficientA(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testCoefficientB(dataSeries, -6)
  })

  test('Edge_07: Series with 5 elements, y = x, but no weight, after pushing out a valid series', () => {
    const dataSeries = createTSLinearSeries(5)
    // Push a valid series
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testCoefficientA(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testCoefficientB(dataSeries, -6)
    // Inject a bad series
    dataSeries.push(1, 1, 0)
    dataSeries.push(2, 2, 0)
    dataSeries.push(3, 3, 0)
    dataSeries.push(4, 4, 0)
    dataSeries.push(5, 5, 0)
    testReliable(dataSeries, false)
    testSlopeEquals(dataSeries, undefined)
    testCoefficientA(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 0, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 1, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 2, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 3, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 4, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 5, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    testYProjectionEquals(dataSeries, 6, undefined)
    // Recovery afterwards
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.push(1, -3)
    testLength(dataSeries, 5)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 3)
    testCoefficientA(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    testCoefficientB(dataSeries, -6)
  })

  test('Edge_08: Series with invalid datapoints, which are ignored and don\'t push out a datapoint', () => {
    const dataSeries = createTSLinearSeries(3)
    dataSeries.push(NaN, 1)
    dataSeries.push(1, NaN)
    dataSeries.push(undefined as unknown as number, 1)
    testLength(dataSeries, 0)
    dataSeries.push(1, -3)
    dataSeries.push(2, 0)
    dataSeries.push(3, 3)
    dataSeries.push(NaN, 6)
    dataSeries.push(4, NaN)
    testLength(dataSeries, 3)
    testXSeries(dataSeries, [1, 2, 3])
    testSlopeEquals(dataSeries, 3)
    testInterceptEquals(dataSeries, -6)
    dataSeries.push(4, 6)
    testXSeries(dataSeries, [2, 3, 4])
    testSlopeEquals(dataSeries, 3)
  })

  test('Edge_09: Series with 3 datapoints, asked for the local goodness of fit at a negative position', () => {
    const dataSeries = createTSLinearSeries(3)
    dataSeries.push(1, -3)
    dataSeries.push(2, 0)
    dataSeries.push(3, 3)
    testLocalGoodnessOfFitEquals(dataSeries, -1, undefined)
  })
})

/**
 * These compare the series after every push with a weighted Theil-Sen regression over all pairs of the datapoints in the window (see
 * referenceFit). All values and weights are multiples of 1/8, which add up exactly, so every result can be compared exactly. The sequences are
 * seeded, so a failure reproduces
 */
describe('Test behaviour of the TSLinearSeries object against a regression over all pairs', () => {
  test('Reference_01: Unlimited series with 80 datapoints around y = 2x - 3, with weights', () => {
    const dataSeries = createTSLinearSeries()
    const points: ReferencePoint[] = []
    const random = createSeededRandom(1)
    const weights = [0.5, 1, 2]
    let x = 0
    while (points.length < 80) {
      x += (1 + Math.floor(random.next() * 8)) / 4
      const point = { x, y: (2 * x) - 3 + (Math.floor(random.next() * 33) - 16) / 8, weight: weights[Math.floor(random.next() * weights.length)] }
      dataSeries.push(point.x, point.y, point.weight)
      points.push(point)
      testAgainstReference(dataSeries, points, points.length)
    }
  }, 60000) // Timeout in ms

  test('Reference_02: Series of 12 datapoints over 500 datapoints around y = 2x - 3, with weights', () => {
    const windowLength = 12
    const dataSeries = createTSLinearSeries(windowLength)
    const points: ReferencePoint[] = []
    const random = createSeededRandom(2)
    const weights = [0.5, 1, 2]
    let x = 0
    let step = 0
    while (step < 500) {
      x += (1 + Math.floor(random.next() * 8)) / 4
      const point = { x, y: (2 * x) - 3 + (Math.floor(random.next() * 33) - 16) / 8, weight: weights[Math.floor(random.next() * weights.length)] }
      dataSeries.push(point.x, point.y, point.weight)
      if (points.length >= windowLength) { points.shift() }
      points.push(point)
      testAgainstReference(dataSeries, points, step)
      step++
    }
  }, 60000) // Timeout in ms

  // Whole numbers on a line with slope 2 give many equal slopes and intercepts, so the weighted medians often fall between equal values
  test('Reference_03: Series of 5 datapoints over 500 coarse datapoints around y = 2x, with weights', () => {
    const windowLength = 5
    const dataSeries = createTSLinearSeries(windowLength)
    const points: ReferencePoint[] = []
    const random = createSeededRandom(3)
    const weights = [0.5, 1, 2]
    let x = 0
    let step = 0
    while (step < 500) {
      x += 1 + Math.floor(random.next() * 2)
      const point = { x, y: (2 * x) + Math.floor(random.next() * 3) - 1, weight: weights[Math.floor(random.next() * weights.length)] }
      dataSeries.push(point.x, point.y, point.weight)
      if (points.length >= windowLength) { points.shift() }
      points.push(point)
      testAgainstReference(dataSeries, points, step)
      step++
    }
  }, 60000) // Timeout in ms
})

describe('Test behaviour of the TSLinearSeries object in larger datasets', () => {
  test('STRESS_Theoretical_01: Infinite series with 4000 noisy datapoints, ideal function y = 3x - 6, uniform weights', () => {
    // Please note: the noise is needed as otherwise the datapoints result to identical slopes. This resulting in a lot of slopes close to each other
    const dataSeries = createTSLinearSeries()
    const random = createSeededRandom(1)

    let j = 0
    let randomvalue
    while (j < 2000) {
      randomvalue = random.next()
      dataSeries.push(j * 100, (j * 300) - (randomvalue + 6), 1)
      dataSeries.push((j * 100) + randomvalue, (j * 300) - 6, 1)
      j++
    }

    testLength(dataSeries, 4000)
    testSlopeEquals(dataSeries, 2.99999996446962) // Theoretical noisefree value: 3, error: -1.2e-6%
    testGoodnessOfFitEquals(dataSeries, 0.9999999999761165) // Theoretical noisefree value: 1, error: -2.4e-9%
  }, 180000) // Timeout in ms

  test('STRESS_Theoretical_02: Infinte series with 4000 noiseless datapoints, ideal function y = 3x - 6, uniform weights', () => {
    // Please note: this noiseless data results in 0.5 * (4000^2) identical slopes. This stress-tests the balancing of the trees (otherwise it will result in a heap overflow)
    const dataSeries = createTSLinearSeries()

    let j = 0
    while (j < 4000) {
      dataSeries.push(j * 100, (j * 300) - 6, 1)
      j++
    }

    testLength(dataSeries, 4000)
    testSlopeEquals(dataSeries, 3) // Theoretical noisefree value 3
    testCoefficientA(dataSeries, 3)
    testInterceptEquals(dataSeries, -6) // Theoretical noisefree value -6
    testCoefficientB(dataSeries, -6)
    testGoodnessOfFitEquals(dataSeries, 1) // Ideal value 1
  }, 180000) // Timeout in ms

  test('STRESS_Theoretical_03: Infinte series with 4000 noisy datapoints, ideal function y = 3x - 6, non-uniform weights', () => {
    // Please note: the noise is needed as otherwise the datapoints result to identical slopes. This resulting in a lot of slopes close to each other
    const dataSeries = createTSLinearSeries()

    const random = createSeededRandom(3)

    let j = 1
    let randomvalue
    let percentage
    while (j < 2001) {
      randomvalue = random.next()
      percentage = ((j * 100) - randomvalue) / (j * 100)
      dataSeries.push(j * 100, (j * 300) - (randomvalue + 6), percentage)
      dataSeries.push((j * 100) + randomvalue, (j * 300) - 6, percentage)
      j++
    }

    testLength(dataSeries, 4000)
    testSlopeEquals(dataSeries, 2.9999999479764976) // Theoretical noisefree value: 3, error: -1.7e-6%
    testGoodnessOfFitEquals(dataSeries, 0.9999999999757975) // Theoretical noisefree value: 1, error: -2.4e-9%
  }, 320000) // Timeout in ms

  /**
   * @description This noiseless data results in 0.5 * (4000^2) identical slopes. This stress-tests the balancing of the trees (otherwise it will result in a heap overflow)
   */
  test('STRESS_Theoretical_04: Limited Series(200) with 4000 noiseless datapoints, ideal function y = 3x - 6, uniform weights', () => {
    const dataSeries = createTSLinearSeries(200)

    let j = 0
    while (j < 4000) {
      dataSeries.push(j * 100, (j * 300) - 6, 1)
      j++
    }

    testLength(dataSeries, 200)
    testSlopeEquals(dataSeries, 3) // Theoretical noisefree value 3
    testInterceptEquals(dataSeries, -6) // Theoretical noisefree value -6
    testGoodnessOfFitEquals(dataSeries, 1) // Ideal value 1
  }, 90000) // Timeout in ms
})

describe('Test behaviour of the TSLinearSeries object after a reset', () => {
  /**
   * @description Test behaviour for a single datapoint
   */
  test('Correct behaviour of a series after several puhed values, function y = 3x - 6, noisefree, 4 datapoints and a reset', () => {
    const dataSeries = createTSLinearSeries(3)
    dataSeries.push(5, 9)
    dataSeries.push(3, 3)
    dataSeries.push(4, 6)
    dataSeries.push(6, 12)
    dataSeries.reset()
    testLength(dataSeries, 0)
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
    testCoefficientA(dataSeries, undefined)
    testInterceptEquals(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFitEquals(dataSeries, 0, undefined)
  })

  test('Correct behaviour of a series that is reset while empty, and used again after a reset, function y = 2x - 1', () => {
    const dataSeries = createTSLinearSeries(3)
    dataSeries.reset()
    testLength(dataSeries, 0)
    testReliable(dataSeries, false)
    dataSeries.push(5, 9, 2)
    dataSeries.push(3, 3, 2)
    dataSeries.push(4, 6, 2)
    dataSeries.push(6, 12, 2)
    dataSeries.reset()
    dataSeries.push(1, 1, 0.5)
    dataSeries.push(2, 3, 1)
    testLength(dataSeries, 2)
    testXSeries(dataSeries, [1, 2])
    testWeight(dataSeries, 0, 0.5)
    testWeight(dataSeries, 1, 1)
    testReliable(dataSeries, true)
    testSlopeEquals(dataSeries, 2)
    testInterceptEquals(dataSeries, -1)
    testGoodnessOfFitEquals(dataSeries, 1)
    testLocalGoodnessOfFitEquals(dataSeries, 1, 1)
  })
})

function simulateSpinDownOfImpulseStream (dataSeries: TSLinearSeries, stream: Readonly<impulseStream>) {
  let time = 0
  let i = 0
  while (i < stream.currentDt.length) {
    // The time is rebuilt from currentDt like the Flywheel does, so the timing noise enters both axes
    time += stream.currentDt[i]
    dataSeries.push(time, stream.currentDt[i], 1)
    i++
  }
}

interface ReferencePoint {
  readonly x: number
  readonly y: number
  readonly weight: number
}

interface ReferenceFit {
  readonly slope: number | undefined
  readonly intercept: number | undefined
  readonly goodnessOfFit: number | undefined
  readonly localGoodnessOfFit: Array<number | undefined>
}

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
 * @description The weighted median as BinarySearchTree.ts defines it: the first value at which the cumulative weight reaches half of the total
 * weight. When it reaches exactly half, the weighted median is the average of that value and the next value with weight
 */
function referenceWeightedMedian (values: Readonly<number[]>, weights: Readonly<number[]>): number | undefined {
  const sortedValues: number[] = []
  const sortedWeights: number[] = []
  let totalWeight = 0
  let index = 0
  while (index < values.length) {
    let position = 0
    while (position < sortedValues.length && sortedValues[position] <= values[index]) {
      position++
    }
    sortedValues.splice(position, 0, values[index])
    sortedWeights.splice(position, 0, weights[index])
    totalWeight += weights[index]
    index++
  }
  if (!(totalWeight > 0)) { return undefined }
  let cumulativeWeight = 0
  let position = 0
  while (cumulativeWeight + sortedWeights[position] < totalWeight / 2) {
    cumulativeWeight += sortedWeights[position]
    position++
  }
  if (cumulativeWeight + sortedWeights[position] > totalWeight / 2) { return sortedValues[position] }
  let nextPosition = position + 1
  while (sortedWeights[nextPosition] === 0) {
    nextPosition++
  }
  return (sortedValues[position] + sortedValues[nextPosition]) / 2
}

/**
 * @description The weighted Theil-Sen regression of the datapoints: the slope is the weighted median of the slopes of all pairs with different x,
 * weighted with the product of both weights, and the intercept the weighted median of y - slope * x. The goodness of fit and the local goodness of
 * fit follow the definitions in TSLinearSeries.ts
 */
function referenceFit (points: Readonly<ReferencePoint[]>): ReferenceFit {
  const slopes: number[] = []
  const slopeWeights: number[] = []
  let first = 0
  while (first < points.length) {
    let second = first + 1
    while (second < points.length) {
      if (points[first].x !== points[second].x) {
        slopes.push((points[second].y - points[first].y) / (points[second].x - points[first].x))
        slopeWeights.push(points[first].weight * points[second].weight)
      }
      second++
    }
    first++
  }
  const slope = (points.length >= 2 ? referenceWeightedMedian(slopes, slopeWeights) : undefined)
  const localGoodnessOfFit: Array<number | undefined> = []
  if (slope === undefined) { return { slope, intercept: undefined, goodnessOfFit: undefined, localGoodnessOfFit } }
  const intercepts: number[] = []
  const pointWeights: number[] = []
  let weightSum = 0
  let weightedYSum = 0
  let index = 0
  while (index < points.length) {
    intercepts.push(points[index].y - (slope * points[index].x))
    pointWeights.push(points[index].weight)
    weightSum += points[index].weight
    weightedYSum += points[index].weight * points[index].y
    index++
  }
  const intercept = referenceWeightedMedian(intercepts, pointWeights) as number
  const weightedAverageY = weightedYSum / weightSum
  let sse = 0
  let sst = 0
  index = 0
  while (index < points.length) {
    sse += points[index].weight * Math.pow(points[index].y - ((slope * points[index].x) + intercept), 2)
    sst += points[index].weight * Math.pow(points[index].y - weightedAverageY, 2)
    index++
  }
  let goodnessOfFit = 0.01
  if (sse === 0) {
    goodnessOfFit = 1
  } else if (sse <= sst && sst !== 0) {
    goodnessOfFit = Math.max(1 - (sse / sst), 0.01)
  }
  let localScale = -Infinity
  if (sse > 0 && goodnessOfFit > 0.01) {
    localScale = (weightSum * Math.log1p(-sse / sst)) / sse
  } else if (sse > 0) {
    localScale = (weightSum * Math.log(goodnessOfFit)) / sse
  } else if (sst > 0) {
    localScale = -weightSum / sst
  }
  index = 0
  while (index < points.length) {
    const squaredError = Math.pow(points[index].y - ((slope * points[index].x) + intercept), 2)
    localGoodnessOfFit.push(squaredError === 0 ? 1 : Math.max(Math.exp(squaredError * localScale), 0.01))
    index++
  }
  return { slope, intercept, goodnessOfFit, localGoodnessOfFit }
}

/**
 * @description Compares the series with the regression over all pairs of the same datapoints
 */
function testAgainstReference (series: Readonly<TSLinearSeries>, points: Readonly<ReferencePoint[]>, step: number): void {
  const reference = referenceFit(points)
  const isReliable = reference.slope !== undefined
  assert.strictEqual(series.length(), points.length, `Step ${step}: length should be ${points.length}, encountered ${series.length()}`)
  assert.strictEqual(series.reliable(), isReliable, `Step ${step}: reliable should be ${isReliable}, encountered ${series.reliable()}`)
  assert.strictEqual(series.slope(), reference.slope, `Step ${step}: slope should be ${reference.slope}, encountered ${series.slope()}`)
  assert.strictEqual(series.intercept(), reference.intercept, `Step ${step}: intercept should be ${reference.intercept}, encountered ${series.intercept()}`)
  assert.strictEqual(series.goodnessOfFit(), reference.goodnessOfFit, `Step ${step}: goodnessOfFit should be ${reference.goodnessOfFit}, encountered ${series.goodnessOfFit()}`)
  let position = 0
  while (position < reference.localGoodnessOfFit.length) {
    assert.strictEqual(series.localGoodnessOfFit(position), reference.localGoodnessOfFit[position], `Step ${step}: localGoodnessOfFit(${position}) should be ${reference.localGoodnessOfFit[position]}, encountered ${series.localGoodnessOfFit(position)}`)
    position++
  }
}

/**
 * @description The local goodness of fit's geometric mean, weighted with the datapoint weights, against the goodness of fit
 */
function testWeightedGeometricMeanOfLocalGoodnessOfFit (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number>) {
  let weightedLogSum = 0
  let weightSum = 0
  let position = 0
  while (position < series.length()) {
    weightedLogSum += series.weight.get(position) * Math.log(series.localGoodnessOfFit(position) as number)
    weightSum += series.weight.get(position)
    position++
  }
  const geometricMean = Math.exp(weightedLogSum / weightSum)
  testGoodnessOfFitEquals(series, expectedValue)
  assert.closeTo(geometricMean, expectedValue, expectedValue * 1e-12, `Expected the weighted geometric mean of the local goodness of fit to be ${expectedValue}, encountered ${geometricMean}`)
}

function testLength (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.length(), expectedValue, `Expected length should be ${expectedValue}, encountered a ${series.length()}`)
}

function testGetX (series: Readonly<TSLinearSeries>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.get(position), expectedValue, `Expected X.get(${position}) to be ${expectedValue}, encountered a ${series.X.get(position)}`)
}

function testGetY (series: Readonly<TSLinearSeries>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.get(position), expectedValue, `Expected Y.get(${position}) to be ${expectedValue}, encountered a ${series.Y.get(position)}`)
}

function testWeight (series: Readonly<TSLinearSeries>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.weight.get(position), expectedValue, `Expected weight.get(${position}) to be ${expectedValue}, encountered a ${series.weight.get(position)}`)
}

function testXAtSeriesBegin (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.atSeriesBegin(), expectedValue, `Expected X.atSeriesBegin to be ${expectedValue}, encountered a ${series.X.atSeriesBegin()}`)
}

function testYAtSeriesBegin (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.atSeriesBegin(), expectedValue, `Expected Y.atSeriesBegin to be ${expectedValue}, encountered a ${series.Y.atSeriesBegin()}`)
}

function testXAtSeriesEnd (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.atSeriesEnd(), expectedValue, `Expected X.atSeriesEnd to be ${expectedValue}, encountered a ${series.X.atSeriesEnd()}`)
}

function testYAtSeriesEnd (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.atSeriesEnd(), expectedValue, `Expected Y.atSeriesEnd to be ${expectedValue}, encountered a ${series.Y.atSeriesEnd()}`)
}

function testNumberOfXValuesAbove (series: Readonly<TSLinearSeries>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.numberOfValuesAbove(cutoff), expectedValue, `Expected X.numberOfValuesAbove(${cutoff}) to be ${expectedValue}, encountered a ${series.X.numberOfValuesAbove(cutoff)}`)
}

function testNumberOfYValuesAbove (series: Readonly<TSLinearSeries>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.numberOfValuesAbove(cutoff), expectedValue, `Expected Y.numberOfValuesAbove(${cutoff}) to be ${expectedValue}, encountered a ${series.Y.numberOfValuesAbove(cutoff)}`)
}

function testNumberOfXValuesEqualOrBelow (series: Readonly<TSLinearSeries>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.numberOfValuesEqualOrBelow(cutoff), expectedValue, `Expected X.numberOfValuesEqualOrBelow(${cutoff}) to be ${expectedValue}, encountered a ${series.X.numberOfValuesEqualOrBelow(cutoff)}`)
}

function testNumberOfYValuesEqualOrBelow (series: Readonly<TSLinearSeries>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.numberOfValuesEqualOrBelow(cutoff), expectedValue, `Expected Y.numberOfValuesEqualOrBelow(${cutoff}) to be ${expectedValue}, encountered a ${series.Y.numberOfValuesEqualOrBelow(cutoff)}`)
}

function testXSum (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.sum(), expectedValue, `Expected X.sum to be ${expectedValue}, encountered a ${series.X.sum()}`)
}

function testYSum (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.sum(), expectedValue, `Expected Y.sum to be ${expectedValue}, encountered a ${series.Y.sum()}`)
}

function testAverageX (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.average(), expectedValue, `Expected X.average to be ${expectedValue}, encountered a ${series.X.average()}`)
}

function testAverageY (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.average(), expectedValue, `Expected Y.average to be ${expectedValue}, encountered a ${series.Y.average()}`)
}

function testMinimumX (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.minimum(), expectedValue, `Expected X.minimum to be ${expectedValue}, encountered a ${series.X.minimum()}`)
}

function testMinimumY (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.minimum(), expectedValue, `Expected Y.minimum to be ${expectedValue}, encountered a ${series.Y.minimum()}`)
}

function testMaximumX (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.maximum(), expectedValue, `Expected X.maximum to be ${expectedValue}, encountered a ${series.X.maximum()}`)
}

function testMaximumY (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.maximum(), expectedValue, `Expected Y.maximum to be ${expectedValue}, encountered a ${series.Y.maximum()}`)
}

function testMedianX (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.median(), expectedValue, `Expected X.median to be ${expectedValue}, encountered a ${series.X.median()}`)
}

function testMedianY (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.median(), expectedValue, `Expected Y.median to be ${expectedValue}, encountered a ${series.Y.median()}`)
}

function testXSeries (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number[]>) {
  assert.strictEqual(series.X.series().toString(), expectedValue.toString(), `Expected X.series to be ${expectedValue}, encountered a ${series.X.series()}`)
}

function testYSeries (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number[]>) {
  assert.strictEqual(series.Y.series().toString(), expectedValue.toString(), `Expected Y.series to be ${expectedValue}, encountered a ${series.Y.series()}`)
}

function testXLength (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.X.length(), expectedValue, `Expected X.length to be ${expectedValue}, encountered a ${series.X.length()}`)
}

function testYLength (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.Y.length(), expectedValue, `Expected Y.length to be ${expectedValue}, encountered a ${series.Y.length()}`)
}

function testSlopeEquals (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.slope(), expectedValue, `Expected slope to be ${expectedValue}, encountered a ${series.slope()}`)
}

function testInterceptEquals (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.intercept(), expectedValue, `Expected intercept to be ${expectedValue}, encountered ${series.intercept()}`)
}

function testCoefficientA (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.coefficientA(), expectedValue, `Expected coefficientA to be ${expectedValue}, encountered a ${series.coefficientA()}`)
}

function testCoefficientB (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.coefficientB(), expectedValue, `Expected coefficientB to be ${expectedValue}, encountered ${series.coefficientB()}`)
}

function testGoodnessOfFitEquals (series: Readonly<TSLinearSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.goodnessOfFit(), expectedValue, `Expected goodnessOfFit to be ${expectedValue}, encountered ${series.goodnessOfFit()}`)
}

function testLocalGoodnessOfFitEquals (series: Readonly<TSLinearSeries>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.localGoodnessOfFit(position), expectedValue, `Expected localGoodnessOfFit at position ${position} to be ${expectedValue}, encountered ${series.localGoodnessOfFit(position)}`)
}

function testXProjectionEquals (series: Readonly<TSLinearSeries>, xValue: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.projectX(xValue), expectedValue, `Expected projectX for x value ${xValue} to be y = ${expectedValue}, encountered ${series.projectX(xValue)}`)
}

function testYProjectionEquals (series: Readonly<TSLinearSeries>, yValue: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.projectY(yValue), expectedValue, `Expected projectY for y value ${yValue} to be x = ${expectedValue}, encountered ${series.projectY(yValue)}`)
}

function testReliable (series: Readonly<TSLinearSeries>, expectedValue: Readonly<boolean>) {
  assert.strictEqual(series.reliable(), expectedValue, `Expected reliable to be ${expectedValue}, encountered ${series.reliable()}`)
}
