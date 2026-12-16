/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file Tests of the TSQuadraticSeries module:
 * - Initialisation, pushes and pushing out of the series on parabolas, with and without noise and spikes
 * - External examples with reference results (MathBits, VarsityTutors, VTUPulse, Uni Berlin, Statology, StatsDirect)
 * - Input_01: invalid datapoints, which are ignored, and a missing weight, which counts as 1
 * - Weights_01 to _04: weights that decide the parabola and the coefficients, weights scaled to another level, a datapoint without weight,
 *   and the weights of invalid, negative and missing weight arguments
 * - GoodnessOfFit_01 to _05: a fit worse than the average (SSE > SST), the minimum of 0.01 just below SSE = SST and for single datapoints,
 *   the weighted geometric mean of the local goodness of fit, which equals the goodness of fit, and a datapoint without weight off a
 *   (nearly) perfect fit, with and without spread in the other datapoints
 * - Cache_01: each lazily calculated result as the first one asked for after a push, against a fresh series
 * - Position_01 and _02: positions within the series and just beyond it, and positions that don't exist
 * - The first and second derivatives of the basic curves of BasicCurves.ts and of the impulses of a flywheel sensor, with the four noise variants
 * - A reset, the reset of an empty series, and the reuse of the series after a reset
 * - Edge_01 to _08: straight, horizontal, vertical, identical and weightless series
 * - Reference_01 to _04: long seeded sequences, compared after every push with a weighted Theil-Sen regression over all triples: windows of
 *   3, 12 (the flank of the MovingWindowRegressor) and 5 datapoints (on coarse data with many equal coefficients), and an unlimited series
 * - STRESS_Theoretical_01 and _02: an unlimited series of 500 datapoints and a window of 12 over 64,000 datapoints
 *
 * Test coverage:
 *  - Statement coverage: 93.52%
 *  - Branch coverge: 90.9%
 *  - Function coverage: 100%
 *  - Line coverage: 93.93%
 */
// @vitest-environment node
import { test, assert, describe } from 'vitest'
import { alps, artificialStroke, camel, cleanSimulatorDrive, cleanSimulatorRecovery, createImpulseStream, createStrokeChain, dromedaryLeft, dromedaryRight, parabola, pyramid, fuzzing } from './BasicCurves.ts'
import type { curveSimulator, fuzzingFunction, impulseStream } from './BasicCurves.ts'
import { createCurveMetrics } from './CurveMetrics.ts'
import type { CurveAndMetrics, CurveMetrics } from './CurveMetrics.ts'
import { createTSQuadraticSeries } from './TSQuadraticSeries.ts'
import type { TSQuadraticSeries } from './TSQuadraticSeries.ts'

describe('Initialisation of the TSQuadraticSeries object', () => {
  /**
   * This series of tests focusses on testing the reliability of the quadratic estimator algorithm
   */
  test('Correct behaviour of a TSQuadratic series after initialisation', () => {
    const dataSeries = createTSQuadraticSeries(10)
    testLength(dataSeries, 0)
    testXLength(dataSeries, 0)
    testYLength(dataSeries, 0)
    testIsReliable(dataSeries, false)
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
    testCoefficientA(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testCoefficientC(dataSeries, undefined)
    testFirstDerivativeAtPosition(dataSeries, 0, undefined)
    testSecondDerivativeAtPosition(dataSeries, 0, undefined)
    testSlope(dataSeries, 0, undefined)
    testIntercept(dataSeries, 0, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFit(dataSeries, 0, undefined)
    testXProjectionEquals(dataSeries, 1, undefined)
  })

  test('TS Quadratic behaviour after one data push', () => {
    const dataSeries = createTSQuadraticSeries(10)
    dataSeries.push(-1, 2)
    testLength(dataSeries, 1)
    testXLength(dataSeries, 1)
    testYLength(dataSeries, 1)
    testIsReliable(dataSeries, false)
    testGetX(dataSeries, 0, -1)
    testGetY(dataSeries, 0, 2)
    testXAtSeriesBegin(dataSeries, -1)
    testYAtSeriesBegin(dataSeries, 2)
    testXAtSeriesEnd(dataSeries, -1)
    testYAtSeriesEnd(dataSeries, 2)
    testNumberOfXValuesAbove(dataSeries, 0, 0)
    testNumberOfYValuesAbove(dataSeries, 0, 1)
    testNumberOfXValuesEqualOrBelow(dataSeries, 0, 1)
    testNumberOfYValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfXValuesAbove(dataSeries, 10, 0)
    testNumberOfYValuesAbove(dataSeries, 10, 0)
    testNumberOfXValuesEqualOrBelow(dataSeries, 10, 1)
    testNumberOfYValuesEqualOrBelow(dataSeries, 10, 1)
    testXSum(dataSeries, -1)
    testYSum(dataSeries, 2)
    testAverageX(dataSeries, -1)
    testAverageY(dataSeries, 2)
    testMinimumX(dataSeries, -1)
    testMinimumY(dataSeries, 2)
    testMaximumX(dataSeries, -1)
    testMaximumY(dataSeries, 2)
    testMedianX(dataSeries, -1)
    testMedianY(dataSeries, 2)
    testXSeries(dataSeries, [-1])
    testYSeries(dataSeries, [2])
    testCoefficientA(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testCoefficientC(dataSeries, undefined)
    testFirstDerivativeAtPosition(dataSeries, 0, undefined)
    testSecondDerivativeAtPosition(dataSeries, 0, undefined)
    testSlope(dataSeries, 0, undefined)
    testIntercept(dataSeries, 0, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFit(dataSeries, 0, undefined)
    testXProjectionEquals(dataSeries, 0, undefined)
  })

  test('TS Quadratic behaviour after two data pushes', () => {
    const dataSeries = createTSQuadraticSeries(10)
    dataSeries.push(-1, 2)
    dataSeries.push(0, 2)
    testLength(dataSeries, 2)
    testXLength(dataSeries, 2)
    testYLength(dataSeries, 2)
    testIsReliable(dataSeries, false)
    testGetX(dataSeries, 0, -1)
    testGetY(dataSeries, 0, 2)
    testGetX(dataSeries, 1, 0)
    testGetY(dataSeries, 1, 2)
    testXAtSeriesBegin(dataSeries, -1)
    testYAtSeriesBegin(dataSeries, 2)
    testXAtSeriesEnd(dataSeries, 0)
    testYAtSeriesEnd(dataSeries, 2)
    testNumberOfXValuesAbove(dataSeries, 0, 0)
    testNumberOfYValuesAbove(dataSeries, 0, 2)
    testNumberOfXValuesEqualOrBelow(dataSeries, 0, 2)
    testNumberOfYValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfXValuesAbove(dataSeries, 10, 0)
    testNumberOfYValuesAbove(dataSeries, 10, 0)
    testNumberOfXValuesEqualOrBelow(dataSeries, 10, 2)
    testNumberOfYValuesEqualOrBelow(dataSeries, 10, 2)
    testXSum(dataSeries, -1)
    testYSum(dataSeries, 4)
    testAverageX(dataSeries, -0.5)
    testAverageY(dataSeries, 2)
    testMinimumX(dataSeries, -1)
    testMinimumY(dataSeries, 2)
    testMaximumX(dataSeries, 0)
    testMaximumY(dataSeries, 2)
    testMedianX(dataSeries, -0.5)
    testMedianY(dataSeries, 2)
    testXSeries(dataSeries, [-1, 0])
    testYSeries(dataSeries, [2, 2])
    testCoefficientA(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testCoefficientC(dataSeries, undefined)
    testFirstDerivativeAtPosition(dataSeries, 0, undefined)
    testSecondDerivativeAtPosition(dataSeries, 0, undefined)
    testSlope(dataSeries, 0, undefined)
    testIntercept(dataSeries, 0, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFit(dataSeries, 0, undefined)
    testXProjectionEquals(dataSeries, 0, undefined)
  })

  test('TS Quadratic behaviour after three data pushes', () => {
    const dataSeries = createTSQuadraticSeries(10)
    dataSeries.push(-1, 2)
    dataSeries.push(0, 2)
    dataSeries.push(1, 6)
    testLength(dataSeries, 3)
    testXLength(dataSeries, 3)
    testYLength(dataSeries, 3)
    testIsReliable(dataSeries, true)
    testGetX(dataSeries, 0, -1)
    testGetY(dataSeries, 0, 2)
    testGetX(dataSeries, 1, 0)
    testGetY(dataSeries, 1, 2)
    testGetX(dataSeries, 2, 1)
    testGetY(dataSeries, 2, 6)
    testXAtSeriesBegin(dataSeries, -1)
    testYAtSeriesBegin(dataSeries, 2)
    testXAtSeriesEnd(dataSeries, 1)
    testYAtSeriesEnd(dataSeries, 6)
    testNumberOfXValuesAbove(dataSeries, 0, 1)
    testNumberOfYValuesAbove(dataSeries, 0, 3)
    testNumberOfXValuesEqualOrBelow(dataSeries, 0, 2)
    testNumberOfYValuesEqualOrBelow(dataSeries, 0, 0)
    testNumberOfXValuesAbove(dataSeries, 10, 0)
    testNumberOfYValuesAbove(dataSeries, 10, 0)
    testNumberOfXValuesEqualOrBelow(dataSeries, 10, 3)
    testNumberOfYValuesEqualOrBelow(dataSeries, 10, 3)
    testXSum(dataSeries, 0)
    testYSum(dataSeries, 10)
    testAverageX(dataSeries, 0)
    testAverageY(dataSeries, 3.3333333333333335)
    testMinimumX(dataSeries, -1)
    testMinimumY(dataSeries, 2)
    testMaximumX(dataSeries, 1)
    testMaximumY(dataSeries, 6)
    testMedianX(dataSeries, 0)
    testMedianY(dataSeries, 2)
    testXSeries(dataSeries, [-1, 0, 1])
    testYSeries(dataSeries, [2, 2, 6])
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, 2)
    testCoefficientC(dataSeries, 2)
    testFirstDerivativeAtPosition(dataSeries, 0, -2)
    testSecondDerivativeAtPosition(dataSeries, 0, 4)
    testFirstDerivativeAtPosition(dataSeries, 1, 2)
    testSecondDerivativeAtPosition(dataSeries, 1, 4)
    testFirstDerivativeAtPosition(dataSeries, 2, 6)
    testSecondDerivativeAtPosition(dataSeries, 2, 4)
    testSlope(dataSeries, -1, -2)
    testIntercept(dataSeries, -1, 0)
    testSlope(dataSeries, 0, 2)
    testIntercept(dataSeries, 0, 2)
    testSlope(dataSeries, 1, 6)
    testIntercept(dataSeries, 1, 0)
    testGoodnessOfFitEquals(dataSeries, 1)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testXProjectionEquals(dataSeries, -1, 2)
    testXProjectionEquals(dataSeries, 0, 2)
    testXProjectionEquals(dataSeries, 1, 6)
  })
})

describe('Test behaviour of the TSQuadraticSeries object when data is pushed', () => {
  /**
   * @description Test behaviour for a series of datapoints
   * Data based on 2 x^2 + 2 x + 2
   */
  test('Quadratic Approximation on a perfect noisefree function y = 2 * Math.pow(x, 2) + 2 * x + 2, 21 datapoints', () => {
    const dataSeries = createTSQuadraticSeries(21)
    dataSeries.push(-10, 182)
    dataSeries.push(-9, 146)
    dataSeries.push(-8, 114)
    dataSeries.push(-7, 86)
    dataSeries.push(-6, 62)
    dataSeries.push(-5, 42)
    dataSeries.push(-4, 26)
    dataSeries.push(-3, 14) // Pi ;)
    dataSeries.push(-2, 6)
    dataSeries.push(-1, 2)
    dataSeries.push(0, 2)
    dataSeries.push(1, 6)
    dataSeries.push(2, 14)
    dataSeries.push(3, 26)
    dataSeries.push(4, 42)
    dataSeries.push(5, 62)
    dataSeries.push(6, 86)
    dataSeries.push(7, 114)
    dataSeries.push(8, 146)
    dataSeries.push(9, 182)
    dataSeries.push(10, 222)
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, 2)
    testCoefficientC(dataSeries, 2)
    testGoodnessOfFitEquals(dataSeries, 1)
  })
})

describe('Test behaviour of the TSQuadraticSeries object when data is pushed and pushed out again', () => {
  /**
   * @description Data based on 2 x^2 + 2 x + 2, split the dataset in two to see its behaviour when it is around the Vertex
   */
  test('Quadratic Approximation on a perfect noisefree function y = 2 * Math.pow(x, 2) + 2 * x + 2, with 10 datapoints and some shifting in the series', () => {
    const dataSeries = createTSQuadraticSeries(10)
    dataSeries.push(-10, 182)
    dataSeries.push(-9, 146)
    dataSeries.push(-8, 114)
    dataSeries.push(-7, 86)
    dataSeries.push(-6, 62)
    dataSeries.push(-5, 42)
    dataSeries.push(-4, 26)
    dataSeries.push(-3, 14) // Pi ;)
    dataSeries.push(-2, 6)
    dataSeries.push(-1, 2)
    dataSeries.push(0, 2)
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, 2)
    testCoefficientC(dataSeries, 2)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(1, 6)
    dataSeries.push(2, 14)
    dataSeries.push(3, 26)
    dataSeries.push(4, 42)
    dataSeries.push(5, 62)
    dataSeries.push(6, 86)
    dataSeries.push(7, 114)
    dataSeries.push(8, 146)
    dataSeries.push(9, 182)
    dataSeries.push(10, 222)
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, 2)
    testCoefficientC(dataSeries, 2)
    testGoodnessOfFitEquals(dataSeries, 1)
  })

  /**
   * @description Data based on 4 x^2 + 4 x + 4
   */
  test('Quadratic Approximation on function y = 4 * Math.pow(x, 2) + 4 * x + 4, noisefree', () => {
    const dataSeries = createTSQuadraticSeries(11)
    dataSeries.push(-11, 444)
    dataSeries.push(-10, 364)
    dataSeries.push(-9, 292)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(-8, 228)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(-7, 172)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(-6, 124)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(-5, 84)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(-4, 52)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(-3, 28)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(-2, 12)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(-1, 4)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(0, 4)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(1, 12)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(2, 28)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(3, 52)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(4, 84)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(5, 124)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(6, 172)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(7, 228)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(8, 292)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(9, 364)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(10, 444)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 1)
  })

  /**
   * @description Data based on 4 x^2 + 4 x + 4
   */
  test('Quadratic Approximation on function y = 4 * Math.pow(x, 2) + 4 * x + 4, with some noise (+/- 1)', () => {
    const dataSeries = createTSQuadraticSeries(11)
    dataSeries.push(-11, 443)
    dataSeries.push(-10, 365)
    dataSeries.push(-9, 291)
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, -36)
    testCoefficientC(dataSeries, -195)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(-8, 229)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4.333333333333334)
    testCoefficientC(dataSeries, 7.166666666666671)
    testGoodnessOfFitEquals(dataSeries, 0.9998746217034155)
    dataSeries.push(-7, 171)
    testCoefficientA(dataSeries, 3.3333333333333335)
    testCoefficientB(dataSeries, -7.999999999999991)
    testCoefficientC(dataSeries, -48.33333333333328)
    testGoodnessOfFitEquals(dataSeries, 0.9998468647471163)
    dataSeries.push(-6, 125)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 0.9999165499911914)
    dataSeries.push(-5, 83)
    testCoefficientA(dataSeries, 3.866666666666667)
    testCoefficientB(dataSeries, 1.8666666666666742)
    testCoefficientC(dataSeries, -4.333333333333314) // This is quite acceptable as ORM ignores the C
    testGoodnessOfFitEquals(dataSeries, 0.9999366117119067)
    dataSeries.push(-4, 53)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 0.9999402806808002)
    dataSeries.push(-3, 27)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 3)
    testGoodnessOfFitEquals(dataSeries, 0.9999042318865254)
    dataSeries.push(-2, 13)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 0.9999495097395712)
    dataSeries.push(-1, 3)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 3)
    testGoodnessOfFitEquals(dataSeries, 0.9999117149452151)
    dataSeries.push(0, 5)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 5)
    testGoodnessOfFitEquals(dataSeries, 0.9998721709098177)
    dataSeries.push(1, 11)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 3)
    testGoodnessOfFitEquals(dataSeries, 0.9997996371611135)
    dataSeries.push(2, 29)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 5)
    testGoodnessOfFitEquals(dataSeries, 0.9996545703483187)
    dataSeries.push(3, 51)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 3)
    testGoodnessOfFitEquals(dataSeries, 0.9993201651380683)
    dataSeries.push(4, 85)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 5)
    testGoodnessOfFitEquals(dataSeries, 0.9987227718173796)
    dataSeries.push(5, 123)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 3)
    testGoodnessOfFitEquals(dataSeries, 0.9986961263098004)
    dataSeries.push(6, 173)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 5)
    testGoodnessOfFitEquals(dataSeries, 0.9993274803746546)
    dataSeries.push(7, 227)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 3)
    testGoodnessOfFitEquals(dataSeries, 0.9996526505917571)
    dataSeries.push(8, 293)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 5)
    testGoodnessOfFitEquals(dataSeries, 0.9998002774328024)
    dataSeries.push(9, 363)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 3) // We get a 3 instead of 4, which is quite acceptable (especially since ORM ignores the C)
    testGoodnessOfFitEquals(dataSeries, 0.9998719089295779)
    dataSeries.push(10, 444)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 0.9999558104799866)
  })

  /**
   * @description Data based on 4 x^2 + 4 x + 4
   */
  test('Quadratic Approximation on function y = 4 * Math.pow(x, 2) + 4 * x + 4, with some noise (+/- 1) and spikes (+/- 9)', () => {
    const dataSeries = createTSQuadraticSeries(11)
    dataSeries.push(-11, 443)
    dataSeries.push(-10, 365)
    dataSeries.push(-9, 291)
    dataSeries.push(-8, 229)
    dataSeries.push(-7, 171)
    dataSeries.push(-6, 125)
    dataSeries.push(-5, 83)
    dataSeries.push(-4, 53)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 0.9999402806808002)
    dataSeries.push(-3, 37) // FIRST SPIKE +9
    testCoefficientA(dataSeries, 4.215277777777778)
    testCoefficientB(dataSeries, 7.694940476190471)
    testCoefficientC(dataSeries, 18.816964285714235)
    testGoodnessOfFitEquals(dataSeries, 0.9997971509015441)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testLocalGoodnessOfFit(dataSeries, 7, 0.9996614911416669)
    testLocalGoodnessOfFit(dataSeries, 8, 0.9993904451010894) // First spike
    dataSeries.push(-2, 3) // SECOND SPIKE -9
    testCoefficientA(dataSeries, 3.9714285714285715)
    testCoefficientB(dataSeries, 3.6000000000000036) // Coefficient B seems to take a hit anyway
    testCoefficientC(dataSeries, 2.842857142857163) // We get a 2.8 instead of 4, which is quite acceptable (especially since ORM ignores the C)
    testGoodnessOfFitEquals(dataSeries, 0.9991656951087963)
    testLocalGoodnessOfFit(dataSeries, 7, 0.999948162153887)
    testLocalGoodnessOfFit(dataSeries, 8, 0.9957309399005275) // First spike
    testLocalGoodnessOfFit(dataSeries, 9, 0.9963415717801759) // Second spike
    dataSeries.push(-1, 3)
    testCoefficientA(dataSeries, 3.9555555555555557)
    testCoefficientB(dataSeries, 3.37777777777778)
    testCoefficientC(dataSeries, 2.4222222222222243)
    testGoodnessOfFitEquals(dataSeries, 0.9992769580376006)
    dataSeries.push(0, 5)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 5)
    testGoodnessOfFitEquals(dataSeries, 0.9988530568930122)
    dataSeries.push(1, 11)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 3)
    testGoodnessOfFitEquals(dataSeries, 0.9982053643291688)
    dataSeries.push(2, 29)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 5)
    testGoodnessOfFitEquals(dataSeries, 0.9969166946967148)
    dataSeries.push(3, 51)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 3)
    testGoodnessOfFitEquals(dataSeries, 0.9939797134586851)
    dataSeries.push(4, 85)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 5)
    testGoodnessOfFitEquals(dataSeries, 0.9888468297958631)
    dataSeries.push(5, 123)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 3)
    testGoodnessOfFitEquals(dataSeries, 0.9886212128178015)
    dataSeries.push(6, 173)
    testCoefficientA(dataSeries, 4.044444444444444)
    testCoefficientB(dataSeries, 3.822222222222223)
    testCoefficientC(dataSeries, 3.577777777777783)
    testGoodnessOfFitEquals(dataSeries, 0.9945681627011398)
    dataSeries.push(7, 227)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 3)
    testGoodnessOfFitEquals(dataSeries, 0.9968997006175546)
    dataSeries.push(8, 293)
    testCoefficientA(dataSeries, 3.9047619047619047)
    testCoefficientB(dataSeries, 4.888888888888889)
    testCoefficientC(dataSeries, 2.9682539682539684) // This is quite acceptable as ORM ignores the C
    testGoodnessOfFitEquals(dataSeries, 0.9995034675221599)
    dataSeries.push(9, 363)
    testCoefficientA(dataSeries, 4) // These results match up 100% with the previous test, showing that a spike has no carry over effects
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 3)
    testGoodnessOfFitEquals(dataSeries, 0.9998719089295779)
    dataSeries.push(10, 444)
    testCoefficientA(dataSeries, 4)
    testCoefficientB(dataSeries, 4)
    testCoefficientC(dataSeries, 4)
    testGoodnessOfFitEquals(dataSeries, 0.9999558104799866)
  })
})

describe('Test behaviour of the TSQuadraticSeries object with external test cases with reference results', () => {
  /**
   * @description Data based on https://mathbits.com/MathBits/TISection/Statistics2/quadratic.html
   */
  test('Quadratic TS Estimation should be decent for standard real-life example from MathBits with some noise', () => {
    const dataSeries = createTSQuadraticSeries(13)
    dataSeries.push(10, 115.6)
    dataSeries.push(15, 157.2)
    dataSeries.push(20, 189.2)
    dataSeries.push(24, 220.8)
    dataSeries.push(30, 253.8)
    dataSeries.push(34, 269.2)
    dataSeries.push(40, 284.8)
    dataSeries.push(45, 285.0)
    dataSeries.push(48, 277.4)
    dataSeries.push(50, 269.2)
    dataSeries.push(58, 244.2)
    dataSeries.push(60, 231.4)
    dataSeries.push(64, 180.4)
    testCoefficientA(dataSeries, -0.17702838827838815) // In the example, the TI084 results in -0.1737141137, which we consider acceptably close
    testCoefficientB(dataSeries, 14.929144536019527) // In the example, the TI084 results in 14.52117133, which we consider acceptably close
    testCoefficientC(dataSeries, -31.325531135531037) // In the example, the TI084 results in -21.89774466, which we consider acceptably close
    testGoodnessOfFitEquals(dataSeries, 0.9781087883163964)
  })

  /**
   * @description Test based on https://www.varsitytutors.com/hotmath/hotmath_help/topics/quadratic-regression
   */
  test('Quadratic TS Estimation should be decent for standard real-life example from VarsityTutors with some noise', () => {
    const dataSeries = createTSQuadraticSeries(7)
    dataSeries.push(-3, 7.5)
    dataSeries.push(-2, 3)
    dataSeries.push(-1, 0.5)
    dataSeries.push(0, 1)
    dataSeries.push(1, 3)
    dataSeries.push(2, 6)
    dataSeries.push(3, 14)
    testCoefficientA(dataSeries, 1.0833333333333333) // The example results in 1.1071 for OLS, which we consider acceptably close
    testCoefficientB(dataSeries, 1.0833333333333333) // The example results in 1 for OLS, which we consider acceptably close
    testCoefficientC(dataSeries, 0.8333333333333335) // The example results in 0.5714 for OLS, which we consider acceptably close
    testGoodnessOfFitEquals(dataSeries, 0.9851153039832286)
  })

  /**
   * @description Test based on https://www.vtupulse.com/machine-learning/quadratic-polynomial-regression-model-solved-example/
   */
  test('Quadratic TS Estimation should be decent for standard example from VTUPulse with some noise, without the vertex being part of the dataset', () => {
    const dataSeries = createTSQuadraticSeries(5)
    dataSeries.push(3, 2.5)
    dataSeries.push(4, 3.3)
    dataSeries.push(5, 3.8)
    dataSeries.push(6, 6.5)
    dataSeries.push(7, 11.5)
    testCoefficientA(dataSeries, 0.8583333333333334) // The example results in 0.7642857 for OLS, which we consider acceptably close given the small sample size
    testCoefficientB(dataSeries, -6.420833333333334) // The example results in -5.5128571 for OLS, which we consider acceptably close given the small sample size
    testCoefficientC(dataSeries, 14.387500000000003) // The example results in 12.4285714 for OLS, which we consider acceptably close given the small sample size
    testGoodnessOfFitEquals(dataSeries, 0.9825283785404673)
  })

  /**
   * @description Test based on https://www.geo.fu-berlin.de/en/v/soga/Basics-of-statistics/Linear-Regression/Polynomial-Regression/Polynomial-Regression---An-example/index.html
   */
  test('Quadratic TS Estimation should be decent for standard real-life example from Uni Berlin with some noise without the vertex being part of the dataset', () => {
    const dataSeries = createTSQuadraticSeries(25)
    dataSeries.push(0.001399613, -0.23436656)
    dataSeries.push(0.971629779, 0.64689524)
    dataSeries.push(0.579119475, -0.92635765)
    dataSeries.push(0.335693937, 0.13000706)
    dataSeries.push(0.736736086, -0.89294863)
    dataSeries.push(0.492572335, 0.33854780)
    dataSeries.push(0.737133774, -1.24171910)
    dataSeries.push(0.563693769, -0.22523318)
    dataSeries.push(0.877603280, -0.12962722)
    dataSeries.push(0.141426545, 0.37632006)
    dataSeries.push(0.307203910, 0.30299077)
    dataSeries.push(0.024509308, -0.21162739)
    dataSeries.push(0.843665029, -0.76468719)
    dataSeries.push(0.771206067, -0.90455412)
    dataSeries.push(0.149670258, 0.77097952)
    dataSeries.push(0.359605608, 0.56466366)
    dataSeries.push(0.049612895, 0.18897607)
    dataSeries.push(0.409898906, 0.32531750)
    dataSeries.push(0.935457898, -0.78703491)
    dataSeries.push(0.149476207, 0.80585375)
    dataSeries.push(0.234315216, 0.62944986)
    dataSeries.push(0.455297119, 0.02353327)
    dataSeries.push(0.102696671, 0.27621694)
    dataSeries.push(0.715372314, -1.20379729)
    dataSeries.push(0.681745393, -0.83059624)
    testCoefficientA(dataSeries, -2.030477132951317)
    testCoefficientB(dataSeries, 0.5976858995201227)
    testCoefficientC(dataSeries, 0.17630021024409503)
    testGoodnessOfFitEquals(dataSeries, 0.23921110548689295)
    testLocalGoodnessOfFit(dataSeries, 1, 0.01) // Largest residual (1.807), at the minimum
    testLocalGoodnessOfFit(dataSeries, 23, 0.06457528771742212) // Residual -0.769
    testLocalGoodnessOfFit(dataSeries, 0, 0.4559062581104104) // Residual -0.411
    testLocalGoodnessOfFit(dataSeries, 3, 0.9984785779969801) // Residual -0.018
    testLocalGoodnessOfFit(dataSeries, 12, 1) // Residual 0
  })

  /**
   * @description Test based on https://www.statology.org/quadratic-regression-r/
   */
  test('Quadratic TS Estimation should be decent for standard real-life example from Statology.org with some noise and chaotic X values', () => {
    const dataSeries = createTSQuadraticSeries(11)
    dataSeries.push(6, 14)
    dataSeries.push(9, 28)
    dataSeries.push(12, 50)
    dataSeries.push(14, 70)
    dataSeries.push(30, 89)
    dataSeries.push(35, 94)
    dataSeries.push(40, 90)
    dataSeries.push(47, 75)
    dataSeries.push(51, 59)
    dataSeries.push(55, 44)
    dataSeries.push(60, 27)
    testCoefficientA(dataSeries, -0.10119047619047619) // The example results in -0.1012 for R after two rounds, which we consider acceptably close
    testCoefficientB(dataSeries, 6.801190476190477) // The example results in 6.7444 for R after two rounds, which we consider acceptably close
    testCoefficientC(dataSeries, -21.126190476190516) // The example results in 18.2536 for R after two rounds, but for ORM, this factor is irrelevant
    testGoodnessOfFitEquals(dataSeries, 0.9571127392718894)
  })

  /**
   * @description Test based on https://www.statsdirect.com/help/regression_and_correlation/polynomial.htm
   */
  test('Quadratic TS Estimation should be decent for standard real-life example from StatsDirect.com with some noise and chaotic X values', () => {
    const dataSeries = createTSQuadraticSeries(10)
    dataSeries.push(1290, 1182)
    dataSeries.push(1350, 1172)
    dataSeries.push(1470, 1264)
    dataSeries.push(1600, 1493)
    dataSeries.push(1710, 1571)
    dataSeries.push(1840, 1711)
    dataSeries.push(1980, 1804)
    dataSeries.push(2230, 1840)
    dataSeries.push(2400, 1956)
    dataSeries.push(2930, 1954)
    testCoefficientA(dataSeries, -0.00046251263566907596) // The example results in -0.00045 through QR decomposition by Givens rotations, which we consider acceptably close
    testCoefficientB(dataSeries, 2.4417987809342976) // The example results in 2.39893 for QR decomposition by Givens rotations, which we consider acceptably close
    testCoefficientC(dataSeries, -1235.044997485239) // The example results in -1216.143887 for QR decomposition by Givens rotations, but for ORM, this factor is irrelevant
    testGoodnessOfFitEquals(dataSeries, 0.9790379024208453)
  })
})

/**
 * This group tests the results of the functions actually used. Please note: these exact same tests are also used in Flywheel.test.js
 */
describe('Test of invalid input to the TSQuadraticSeries object', () => {
  test('Input_01: Series with invalid datapoints, which are ignored and don\'t push out a datapoint, and a missing weight, which counts as 1', () => {
    const dataSeries = createTSQuadraticSeries(4)
    dataSeries.push(NaN, 1)
    dataSeries.push(1, NaN)
    dataSeries.push(undefined as unknown as number, 1)
    dataSeries.push(1, undefined as unknown as number)
    testLength(dataSeries, 0)
    dataSeries.push(0, 1)
    dataSeries.push(1, 3, 2)
    dataSeries.push(2, 4, undefined)
    dataSeries.push(3, 11)
    dataSeries.push(NaN, 15)
    dataSeries.push(4, NaN)
    dataSeries.push(undefined as unknown as number, 15)
    dataSeries.push(4, undefined as unknown as number)
    testLength(dataSeries, 4)
    testXSeries(dataSeries, [0, 1, 2, 3])
    testYSeries(dataSeries, [1, 3, 4, 11])
    const explicitSeries = createTSQuadraticSeries(4)
    explicitSeries.push(0, 1, 1)
    explicitSeries.push(1, 3, 2)
    explicitSeries.push(2, 4, 1)
    explicitSeries.push(3, 11, 1)
    testGoodnessOfFitEquals(dataSeries, explicitSeries.goodnessOfFit())
    testCoefficientA(dataSeries, explicitSeries.coefficientA())
    testCoefficientB(dataSeries, explicitSeries.coefficientB())
    testCoefficientC(dataSeries, explicitSeries.coefficientC())
    testLocalGoodnessOfFit(dataSeries, 0, explicitSeries.localGoodnessOfFit(0))
    testLocalGoodnessOfFit(dataSeries, 3, explicitSeries.localGoodnessOfFit(3))
  })
})

describe('Test of the weights of the TSQuadraticSeries object', () => {
  // The datapoints lie on y = x^2 up to x = 2 and on y = -x^2 + 8x - 8 from x = 2. With uniform weights, the 10 coefficients A are -1, -2/3,
  // -1/3, -1/3, 0, 0, 1/3, 1/3, 2/3 and 1, so A = 0, and the slopes 1, 1, 2, 2, 2, 7/3, 7/3, 3, 3 and 3 give B = 13/6 and C = -1/3. With weight 0
  // on two datapoints, only the triple of the other three has weight, so the fit is the parabola through them. The weighted datapoints then have
  // SST = 26/3, and the two datapoints without weight score exp(-3 * residual^2 / SST), the limit of a perfect fit
  test('Weights_01: Series with 5 datapoints on two parabolas, where the weights decide the parabola', () => {
    const uniformSeries = createTSQuadraticSeries(5)
    uniformSeries.push(0, 0)
    uniformSeries.push(1, 1)
    uniformSeries.push(2, 4)
    uniformSeries.push(3, 7)
    uniformSeries.push(4, 8)
    testCoefficientA(uniformSeries, 0) // Theoretical value: 0, error: 0%
    testCoefficientB(uniformSeries, 2.166666666666667) // Theoretical value: 2.1666666666666665 (13/6), error: 2.0e-14%
    testCoefficientC(uniformSeries, -0.3333333333333339) // Theoretical value: -0.3333333333333333 (-1/3), error: 1.8e-13%
    testGoodnessOfFitEquals(uniformSeries, 0.9677777777777777) // Theoretical value: 0.9677777777777777 (871/900), error: 0%
    const leftSeries = createTSQuadraticSeries(5)
    leftSeries.push(0, 0, 1)
    leftSeries.push(1, 1, 1)
    leftSeries.push(2, 4, 1)
    leftSeries.push(3, 7, 0)
    leftSeries.push(4, 8, 0)
    testIsReliable(leftSeries, true)
    testCoefficientA(leftSeries, 1)
    testCoefficientB(leftSeries, 0)
    testCoefficientC(leftSeries, 0)
    testXProjectionEquals(leftSeries, 3, 9)
    testGoodnessOfFitEquals(leftSeries, 1)
    testLocalGoodnessOfFit(leftSeries, 0, 1)
    testLocalGoodnessOfFit(leftSeries, 2, 1)
    testLocalGoodnessOfFit(leftSeries, 3, 0.2504200966936792) // Theoretical value: 0.25042009669367926 (exp(-18 / 13)), error: -2.2e-14%
    testLocalGoodnessOfFit(leftSeries, 4, 0.01)
    const rightSeries = createTSQuadraticSeries(5)
    rightSeries.push(0, 0, 0)
    rightSeries.push(1, 1, 0)
    rightSeries.push(2, 4, 1)
    rightSeries.push(3, 7, 1)
    rightSeries.push(4, 8, 1)
    testIsReliable(rightSeries, true)
    testCoefficientA(rightSeries, -1)
    testCoefficientB(rightSeries, 8)
    testCoefficientC(rightSeries, -8)
    testXProjectionEquals(rightSeries, 1, -1)
    testGoodnessOfFitEquals(rightSeries, 1)
    testLocalGoodnessOfFit(rightSeries, 0, 0.01)
    testLocalGoodnessOfFit(rightSeries, 1, 0.2504200966936792) // Theoretical value: 0.25042009669367926 (exp(-18 / 13)), error: -2.2e-14%
    testLocalGoodnessOfFit(rightSeries, 4, 1)
  })

  // With the weights 1, 2, 1, 0.5, 1 and 2, half of the total weight of 34.5 among the 20 triples is reached at the coefficient 37/30 (unweighted:
  // 1). Multiplying all weights by 4 changes no result, as every sum and ratio of weights scales exactly
  test('Weights_02: Series with 6 noisy datapoints, where the weights decide the fit, but not their overall level', () => {
    const uniformSeries = createTSQuadraticSeries(6)
    uniformSeries.push(0, 1)
    uniformSeries.push(1, 3)
    uniformSeries.push(2, 4)
    uniformSeries.push(3, 11)
    uniformSeries.push(4, 15)
    uniformSeries.push(5, 27)
    testCoefficientA(uniformSeries, 1) // Theoretical value: 1, error: 0%
    testCoefficientB(uniformSeries, 0) // Theoretical value: 0, error: 0%
    testCoefficientC(uniformSeries, 1.5) // Theoretical value: 1.5, error: 0%
    testGoodnessOfFitEquals(uniformSeries, 0.9802426343154246) // Theoretical value: 0.9802426343154246 (2828/2885), error: 0%
    const weightedSeries = createTSQuadraticSeries(6)
    weightedSeries.push(0, 1, 1)
    weightedSeries.push(1, 3, 2)
    weightedSeries.push(2, 4, 1)
    weightedSeries.push(3, 11, 0.5)
    weightedSeries.push(4, 15, 1)
    weightedSeries.push(5, 27, 2)
    testCoefficientA(weightedSeries, 1.2333333333333334) // Theoretical value: 1.2333333333333334 (37/30), error: 0%
    testCoefficientB(weightedSeries, -1.4000000000000006) // Theoretical value: -1.4, error: 4.8e-14%
    testCoefficientC(weightedSeries, 3.166666666666667) // Theoretical value: 3.1666666666666665 (19/6), error: 1.4e-14%
    testGoodnessOfFitEquals(weightedSeries, 0.9849340631998009) // Theoretical value: 0.9849340631998009 (79169/80380), error: 0%
    testLocalGoodnessOfFit(weightedSeries, 0, 0.9568241370398262) // Theoretical value: 0.9568241370398262, error: 0%
    testLocalGoodnessOfFit(weightedSeries, 1, 1) // Theoretical value: 1, error: 0%
    testLocalGoodnessOfFit(weightedSeries, 2, 0.9842367208080739) // Theoretical value: 0.9842367208080739, error: 0%
    testLocalGoodnessOfFit(weightedSeries, 3, 0.9918435371288916) // Theoretical value: 0.9918435371288916, error: 0%
    testLocalGoodnessOfFit(weightedSeries, 4, 0.9514816358601158) // Theoretical value: 0.9514816358601158, error: 0%
    testLocalGoodnessOfFit(weightedSeries, 5, 1) // Theoretical value: 1, error: 0%
    const scaledSeries = createTSQuadraticSeries(6)
    scaledSeries.push(0, 1, 4)
    scaledSeries.push(1, 3, 8)
    scaledSeries.push(2, 4, 4)
    scaledSeries.push(3, 11, 2)
    scaledSeries.push(4, 15, 4)
    scaledSeries.push(5, 27, 8)
    testCoefficientA(scaledSeries, weightedSeries.coefficientA())
    testCoefficientB(scaledSeries, weightedSeries.coefficientB())
    testCoefficientC(scaledSeries, weightedSeries.coefficientC())
    testGoodnessOfFitEquals(scaledSeries, weightedSeries.goodnessOfFit())
    testLocalGoodnessOfFit(scaledSeries, 0, weightedSeries.localGoodnessOfFit(0))
    testLocalGoodnessOfFit(scaledSeries, 2, weightedSeries.localGoodnessOfFit(2))
    testLocalGoodnessOfFit(scaledSeries, 4, weightedSeries.localGoodnessOfFit(4))
  })

  // The datapoint (2.5, 40) is far off the curve. Without weight, its triples and pairs have weight 0 and its terms in SSE, SST and the sum of the
  // weights are 0, so every other result stays exactly the same. With weight 1, it changes the fit
  test('Weights_03: A datapoint without weight leaves the fit unchanged, whatever its distance to the curve', () => {
    const dataSeries = createTSQuadraticSeries(6)
    dataSeries.push(0, 1, 1)
    dataSeries.push(1, 3, 2)
    dataSeries.push(2, 4, 1)
    dataSeries.push(3, 11, 0.5)
    dataSeries.push(4, 15, 1)
    dataSeries.push(5, 27, 2)
    const extendedSeries = createTSQuadraticSeries(7)
    extendedSeries.push(0, 1, 1)
    extendedSeries.push(1, 3, 2)
    extendedSeries.push(2, 4, 1)
    extendedSeries.push(2.5, 40, 0)
    extendedSeries.push(3, 11, 0.5)
    extendedSeries.push(4, 15, 1)
    extendedSeries.push(5, 27, 2)
    testIsReliable(extendedSeries, true)
    testCoefficientA(extendedSeries, dataSeries.coefficientA())
    testCoefficientB(extendedSeries, dataSeries.coefficientB())
    testCoefficientC(extendedSeries, dataSeries.coefficientC())
    testGoodnessOfFitEquals(extendedSeries, dataSeries.goodnessOfFit())
    testLocalGoodnessOfFit(extendedSeries, 0, dataSeries.localGoodnessOfFit(0))
    testLocalGoodnessOfFit(extendedSeries, 2, dataSeries.localGoodnessOfFit(2))
    testLocalGoodnessOfFit(extendedSeries, 3, 0.01)
    testLocalGoodnessOfFit(extendedSeries, 4, dataSeries.localGoodnessOfFit(3))
    testLocalGoodnessOfFit(extendedSeries, 6, dataSeries.localGoodnessOfFit(5))
    const weightedSeries = createTSQuadraticSeries(7)
    weightedSeries.push(0, 1, 1)
    weightedSeries.push(1, 3, 2)
    weightedSeries.push(2, 4, 1)
    weightedSeries.push(2.5, 40, 1)
    weightedSeries.push(3, 11, 0.5)
    weightedSeries.push(4, 15, 1)
    weightedSeries.push(5, 27, 2)
    testCoefficientA(weightedSeries, 1) // Theoretical value: 1, error: 0%
    testCoefficientB(weightedSeries, 0) // Theoretical value: 0, error: 0%
    testCoefficientC(weightedSeries, 2) // Theoretical value: 2, error: 0%
    testGoodnessOfFitEquals(weightedSeries, 0.3300276663838977) // Theoretical value: 0.3300276663838976 (136943/414944), error: 3.4e-14%
  })
  // The datapoints with weight 1 lie on y = x^2, and the two with an invalid or a negative weight are off it. With a weight of 0.01, their
  // triples and pairs weigh too little to move the coefficients, but their residuals of 3 and -5 still enter SSE: 0.01 * 9 + 0.01 * 25 = 0.34
  test('Weights_04: Series with an invalid and a negative weight, which count as 0.01, and a missing weight, which counts as 1', () => {
    const dataSeries = createTSQuadraticSeries(6)
    dataSeries.push(0, 3, NaN)
    dataSeries.push(1, 1)
    dataSeries.push(2, 4, undefined)
    dataSeries.push(3, 4, -2)
    dataSeries.push(4, 16, 1)
    dataSeries.push(5, 25)
    testLength(dataSeries, 6)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 1)
    testCoefficientB(dataSeries, 0)
    testCoefficientC(dataSeries, 0)
    testGoodnessOfFitEquals(dataSeries, 0.9990817725605452) // Theoretical value: 0.9990817725605452 (14871533/14885201), error: 0%
    testLocalGoodnessOfFit(dataSeries, 0, 0.9068709785038577) // Theoretical value: 0.9068709785038577, error: 0%
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testLocalGoodnessOfFit(dataSeries, 3, 0.7622033341813217) // Theoretical value: 0.7622033341813216, error: 1.5e-14%
  })
})

describe('Test of the goodness of fit of the TSQuadraticSeries object', () => {
  // The coefficients A of the 4 triples are -5/2, -5/6, 5/6 and 5/2, so A = 0. The slopes give y = x / 12 - 13 / 8, with residuals 5/8, -35/24, 35/24 and
  // -5/8: SSE = 725/144 exceeds SST = 5. The outer datapoints score 0.01^(4 * (5/8)^2 / SSE) = 0.01^(9/29), the inner two would fall below 0.01
  test('GoodnessOfFit_01: Series with 4 datapoints, fitted worse than by their average', () => {
    const dataSeries = createTSQuadraticSeries(4)
    dataSeries.push(0, -1)
    dataSeries.push(1, -3)
    dataSeries.push(2, 0)
    dataSeries.push(3, -2)
    testCoefficientA(dataSeries, 0)
    testCoefficientB(dataSeries, 0.08333333333333334) // Theoretical value: 0.08333333333333333 (1/12), error: 1.7e-14%
    testCoefficientC(dataSeries, -1.625)
    testGoodnessOfFitEquals(dataSeries, 0.01)
    testLocalGoodnessOfFit(dataSeries, 0, 0.2395026619987485) // Theoretical value: 0.23950266199874853 (0.01^(9/29)), error: -1.2e-14%
    testLocalGoodnessOfFit(dataSeries, 1, 0.01)
    testLocalGoodnessOfFit(dataSeries, 2, 0.01)
    testLocalGoodnessOfFit(dataSeries, 3, 0.2395026619987485) // Theoretical value: 0.23950266199874853 (0.01^(9/29)), error: -1.2e-14%
  })

  // The fit y = -x / 3 has residuals -1, 7/3, -7/3 and 1, so SSE = 116/9 is just below SST = 13: 1 - SSE / SST = 1/117 is held at 0.01. The outer
  // datapoints score 0.01^(4 * 1 / SSE) = 0.01^(9/29), the inner two would fall below 0.01
  test('GoodnessOfFit_02: Series with 4 datapoints, fitted just better than by their average', () => {
    const dataSeries = createTSQuadraticSeries(4)
    dataSeries.push(0, -1)
    dataSeries.push(1, 2)
    dataSeries.push(2, -3)
    dataSeries.push(3, 0)
    testCoefficientA(dataSeries, 0)
    testCoefficientB(dataSeries, -0.33333333333333337) // Theoretical value: -0.3333333333333333 (-1/3), error: 1.7e-14%
    testCoefficientC(dataSeries, 0)
    testGoodnessOfFitEquals(dataSeries, 0.01)
    testLocalGoodnessOfFit(dataSeries, 0, 0.23950266199874856) // Theoretical value: 0.23950266199874853 (0.01^(9/29)), error: 1.2e-14%
    testLocalGoodnessOfFit(dataSeries, 1, 0.01)
    testLocalGoodnessOfFit(dataSeries, 2, 0.01)
    testLocalGoodnessOfFit(dataSeries, 3, 0.23950266199874856) // Theoretical value: 0.23950266199874853 (0.01^(9/29)), error: 1.2e-14%
  })

  // The local goodness of fit is GoF^(sum of weights * residual^2 / SSE), so its geometric mean, weighted with the datapoint weights, is the
  // goodness of fit itself, as long as no datapoint is held at the minimum of 0.01
  test('GoodnessOfFit_03: The weighted geometric mean of the local goodness of fit equals the goodness of fit', () => {
    const uniformSeries = createTSQuadraticSeries(5)
    uniformSeries.push(0, 0)
    uniformSeries.push(1, 1)
    uniformSeries.push(2, 4)
    uniformSeries.push(3, 7)
    uniformSeries.push(4, 8)
    testWeightedGeometricMeanOfLocalGoodnessOfFit(uniformSeries, [1, 1, 1, 1, 1], 0.9677777777777777)
    const weightedSeries = createTSQuadraticSeries(6)
    weightedSeries.push(0, 1, 1)
    weightedSeries.push(1, 3, 2)
    weightedSeries.push(2, 4, 1)
    weightedSeries.push(3, 11, 0.5)
    weightedSeries.push(4, 15, 1)
    weightedSeries.push(5, 27, 2)
    testWeightedGeometricMeanOfLocalGoodnessOfFit(weightedSeries, [1, 2, 1, 0.5, 1, 2], 0.9849340631998009)
  })

  // The weighted datapoints lie on y = x^2 - 2x + 3, with SST = 193.2, and the datapoint (3, 10) without weight is 4 off the curve. As SSE goes to
  // 0, the local goodness of fit GoF^(sum of weights * residual^2 / SSE) tends to exp(-(sum of weights) * residual^2 / SST), so a perfect fit gives
  // that limit, and a weighted datapoint 0.000001 off the curve gives nearly the same
  test('GoodnessOfFit_04: Series with a datapoint without weight, off a (nearly) perfect fit', () => {
    const dataSeries = createTSQuadraticSeries(6)
    dataSeries.push(0, 3, 1)
    dataSeries.push(1, 2, 1)
    dataSeries.push(2, 3, 1)
    dataSeries.push(3, 10, 0)
    dataSeries.push(4, 11, 1)
    dataSeries.push(5, 18, 1)
    testCoefficientA(dataSeries, 1)
    testCoefficientB(dataSeries, -2)
    testCoefficientC(dataSeries, 3)
    testGoodnessOfFitEquals(dataSeries, 1)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testLocalGoodnessOfFit(dataSeries, 3, 0.6609489490959457) // Theoretical value: 0.6609489490959457 (exp(-5 * 16 / 193.2)), error: 0%
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    const nearlyPerfectSeries = createTSQuadraticSeries(6)
    nearlyPerfectSeries.push(0, 3, 1)
    nearlyPerfectSeries.push(1, 2.000001, 1)
    nearlyPerfectSeries.push(2, 3, 1)
    nearlyPerfectSeries.push(3, 10, 0)
    nearlyPerfectSeries.push(4, 11, 1)
    nearlyPerfectSeries.push(5, 18, 1)
    testCoefficientA(nearlyPerfectSeries, 1)
    testCoefficientB(nearlyPerfectSeries, -2)
    testCoefficientC(nearlyPerfectSeries, 3)
    testGoodnessOfFitEquals(nearlyPerfectSeries, 0.9999999999999948) // Theoretical value: 0.9999999999999948, error: 0%
    testLocalGoodnessOfFit(nearlyPerfectSeries, 1, 0.9999999999999741) // Theoretical value: 0.9999999999999741, error: 0%
    testLocalGoodnessOfFit(nearlyPerfectSeries, 3, 0.6609489337967915) // Theoretical value: 0.6609489337967915, error: 0%
  })

  // The weighted datapoints lie on the horizontal line y = 6, so SSE and SST are both 0, and the limit of the local goodness of fit is 0 for any
  // datapoint off the line
  test('GoodnessOfFit_05: Series with a datapoint without weight, off a perfect fit of datapoints without spread', () => {
    const dataSeries = createTSQuadraticSeries(4)
    dataSeries.push(1, 6, 1)
    dataSeries.push(2, 6, 1)
    dataSeries.push(3, 6, 1)
    dataSeries.push(4, 9, 0)
    testCoefficientA(dataSeries, 0)
    testCoefficientB(dataSeries, 0)
    testCoefficientC(dataSeries, 6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testLocalGoodnessOfFit(dataSeries, 3, 0.01)
  })
})

describe('Test of the lazy calculations of the TSQuadraticSeries object', () => {
  // After every push, another function is the first to be asked for a result. The fresh series calculates its goodness of fit first, which
  // calculates every value the other functions use
  test('Cache_01: Each result, when it is the first to be asked for after a push, against a fresh series with the same datapoints', () => {
    const dataSeries = createTSQuadraticSeries(5)
    dataSeries.push(1, 2, 1)
    dataSeries.push(2, 3, 2)
    dataSeries.push(3, 7, 1)
    dataSeries.push(4, 12, 0.5)
    dataSeries.push(5, 24, 1)
    const firstSeries = createTSQuadraticSeries(5)
    firstSeries.push(1, 2, 1)
    firstSeries.push(2, 3, 2)
    firstSeries.push(3, 7, 1)
    firstSeries.push(4, 12, 0.5)
    firstSeries.push(5, 24, 1)
    const firstGoodnessOfFit = firstSeries.goodnessOfFit()
    testLocalGoodnessOfFit(dataSeries, 2, firstSeries.localGoodnessOfFit(2))
    testGoodnessOfFitEquals(dataSeries, firstGoodnessOfFit)
    dataSeries.push(6, 30, 2)
    const secondSeries = createTSQuadraticSeries(5)
    secondSeries.push(2, 3, 2)
    secondSeries.push(3, 7, 1)
    secondSeries.push(4, 12, 0.5)
    secondSeries.push(5, 24, 1)
    secondSeries.push(6, 30, 2)
    const secondGoodnessOfFit = secondSeries.goodnessOfFit()
    testXProjectionEquals(dataSeries, 6.5, secondSeries.projectX(6.5))
    testLocalGoodnessOfFit(dataSeries, 4, secondSeries.localGoodnessOfFit(4))
    testGoodnessOfFitEquals(dataSeries, secondGoodnessOfFit)
    dataSeries.push(7, 47, 1)
    const thirdSeries = createTSQuadraticSeries(5)
    thirdSeries.push(3, 7, 1)
    thirdSeries.push(4, 12, 0.5)
    thirdSeries.push(5, 24, 1)
    thirdSeries.push(6, 30, 2)
    thirdSeries.push(7, 47, 1)
    const thirdGoodnessOfFit = thirdSeries.goodnessOfFit()
    testIntercept(dataSeries, 7, thirdSeries.intercept(7))
    testSlope(dataSeries, 7, thirdSeries.slope(7))
    testCoefficientC(dataSeries, thirdSeries.coefficientC())
    testGoodnessOfFitEquals(dataSeries, thirdGoodnessOfFit)
    dataSeries.push(8, 60, 0.5)
    const fourthSeries = createTSQuadraticSeries(5)
    fourthSeries.push(4, 12, 0.5)
    fourthSeries.push(5, 24, 1)
    fourthSeries.push(6, 30, 2)
    fourthSeries.push(7, 47, 1)
    fourthSeries.push(8, 60, 0.5)
    const fourthGoodnessOfFit = fourthSeries.goodnessOfFit()
    testCoefficientC(dataSeries, fourthSeries.coefficientC())
    testFirstDerivativeAtPosition(dataSeries, 4, fourthSeries.firstDerivativeAtPosition(4))
    testCoefficientB(dataSeries, fourthSeries.coefficientB())
    testGoodnessOfFitEquals(dataSeries, fourthGoodnessOfFit)
    testLocalGoodnessOfFit(dataSeries, 0, fourthSeries.localGoodnessOfFit(0))
  })
})

describe('Test of the positions in the TSQuadraticSeries object', () => {
  test('Position_01: Series of 4 datapoints on y = x^2, asked for positions within the series and just beyond it', () => {
    const dataSeries = createTSQuadraticSeries(4)
    dataSeries.push(0, 0)
    dataSeries.push(1, 1)
    dataSeries.push(2, 4)
    dataSeries.push(3, 9)
    testFirstDerivativeAtPosition(dataSeries, 0, 0)
    testFirstDerivativeAtPosition(dataSeries, 3, 6)
    testFirstDerivativeAtPosition(dataSeries, 4, undefined)
    assert.strictEqual(dataSeries.firstDerivativeAtPosition(), 0, `Expected the first derivative without a position to be the one at position 0, encountered ${dataSeries.firstDerivativeAtPosition()}`)
    testSecondDerivativeAtPosition(dataSeries, 3, 2)
    testSecondDerivativeAtPosition(dataSeries, 4, undefined)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testLocalGoodnessOfFit(dataSeries, 4, undefined)
    testSlope(dataSeries, 1.5, 3)
    testIntercept(dataSeries, 1.5, -2.25)
    testXProjectionEquals(dataSeries, 1.5, 2.25)
  })

  test('Position_02: Series of 4 datapoints on y = x^2, asked for positions that don\'t exist', () => {
    const dataSeries = createTSQuadraticSeries(4)
    dataSeries.push(0, 0)
    dataSeries.push(1, 1)
    dataSeries.push(2, 4)
    dataSeries.push(3, 9)
    testFirstDerivativeAtPosition(dataSeries, -1, undefined)
    testSecondDerivativeAtPosition(dataSeries, -1, undefined)
    testLocalGoodnessOfFit(dataSeries, -1, undefined)
    testFirstDerivativeAtPosition(dataSeries, 1.5, undefined)
    testSecondDerivativeAtPosition(dataSeries, 1.5, undefined)
    testLocalGoodnessOfFit(dataSeries, 1.5, undefined)
    testFirstDerivativeAtPosition(dataSeries, NaN, undefined)
    testSecondDerivativeAtPosition(dataSeries, NaN, undefined)
    testLocalGoodnessOfFit(dataSeries, NaN, undefined)
  })
})

describe('Test of more realistic application of the TSQuadraticSeries object', () => {
  /**
   * The data of the underlying test is based on y = pow(x, 2) + 4 x, where we have a spacing in y of 1/3th pi (i.e. a 6 magnet flywheel)
   * and a flankLength of 12 (2 * magnets), as this is what Flywheel.test.js will use. CurrentDt's are mentioned in the comment behind the line
   * So the first derivative should follow y' = 4x + 4, and the second derivative  y'' = 4,
   */
  test('Quadratic Approximation on a perfect noisefree function y = 2 * x^2 + 4 * x + 2, 32 datapoints', () => {
    const dataSeries = createTSQuadraticSeries(12)
    testLength(dataSeries, 0)
    testIsReliable(dataSeries, false)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFit(dataSeries, 0, undefined)
    testFirstDerivativeAtPosition(dataSeries, 0, undefined)
    testSecondDerivativeAtPosition(dataSeries, 0, undefined)
    dataSeries.push(0.000000000000000, 0.000000000000000) // Datapoint 0, no currentDt
    testLength(dataSeries, 1)
    testIsReliable(dataSeries, false)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFit(dataSeries, 0, undefined)
    testFirstDerivativeAtPosition(dataSeries, 0, undefined)
    testSecondDerivativeAtPosition(dataSeries, 0, undefined)
    dataSeries.push(0.234341433963188, 1.047197551196600) // Datapoint 1, currentDt = 0,234341433963188
    testLength(dataSeries, 2)
    testIsReliable(dataSeries, false)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testFirstDerivativeAtPosition(dataSeries, 0, undefined)
    testSecondDerivativeAtPosition(dataSeries, 0, undefined)
    testLocalGoodnessOfFit(dataSeries, 0, undefined)
    testFirstDerivativeAtPosition(dataSeries, 1, undefined)
    testSecondDerivativeAtPosition(dataSeries, 1, undefined)
    testLocalGoodnessOfFit(dataSeries, 1, undefined)
    dataSeries.push(0.430803114057485, 2.094395102393200) // Datapoint 2, currentDt = 0,196461680094298
    testLength(dataSeries, 3)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2.000000000000049)
    testCoefficientB(dataSeries, 3.999999999999996)
    testCoefficientC(dataSeries, 0)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 3.999999999999996) // datapoint 0
    testSecondDerivativeAtPosition(dataSeries, 0, 4.000000000000098)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 4.9373657358527705) // datapoint 1
    testSecondDerivativeAtPosition(dataSeries, 1, 4.000000000000098)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 5.723212456229978) // datapoint 2
    testSecondDerivativeAtPosition(dataSeries, 2, 4.000000000000098)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    dataSeries.push(0.603370302455080, 3.141592653589790) // Datapoint 3, currentDt = 0,172567188397595
    testLength(dataSeries, 4)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 1.9999999999999427)
    testCoefficientB(dataSeries, 4.000000000000039)
    testCoefficientC(dataSeries, -1.1102230246251565e-15)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 4.000000000000039) // datapoint 0
    testSecondDerivativeAtPosition(dataSeries, 0, 3.9999999999998854)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 4.937365735852764) // datapoint 1
    testSecondDerivativeAtPosition(dataSeries, 1, 3.9999999999998854)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 5.72321245622993) // datapoint 2
    testSecondDerivativeAtPosition(dataSeries, 2, 3.9999999999998854)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 6.41348120982029) // datapoint 3
    testSecondDerivativeAtPosition(dataSeries, 3, 3.9999999999998854)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    dataSeries.push(0.759089282098323, 4.188790204786390) // Datapoint 4, currentDt = 0,155718979643243
    testLength(dataSeries, 5)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 1.999999999999986)
    testCoefficientB(dataSeries, 4.000000000000012)
    testCoefficientC(dataSeries, 0)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 4.000000000000012) // datapoint 0
    testSecondDerivativeAtPosition(dataSeries, 0, 3.999999999999972)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 4.937365735852758) // datapoint 1
    testSecondDerivativeAtPosition(dataSeries, 1, 3.999999999999972)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 5.72321245622994) // datapoint 2
    testSecondDerivativeAtPosition(dataSeries, 2, 3.999999999999972)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 6.413481209820316) // datapoint 3
    testSecondDerivativeAtPosition(dataSeries, 3, 3.999999999999972)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 7.036357128393283) // datapoint 4
    testSecondDerivativeAtPosition(dataSeries, 4, 3.999999999999972)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    dataSeries.push(0.902102488824273, 5.235987755982990) // Datapoint 5, currentDt = 0,143013206725950
    testLength(dataSeries, 6)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 1.9999999999999942)
    testCoefficientB(dataSeries, 4.000000000000008)
    testCoefficientC(dataSeries, 0)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 4.000000000000008) // datapoint 0
    testSecondDerivativeAtPosition(dataSeries, 0, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 4.937365735852757) // datapoint 1
    testSecondDerivativeAtPosition(dataSeries, 1, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 5.723212456229943) // datapoint 2
    testSecondDerivativeAtPosition(dataSeries, 2, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 6.413481209820321) // datapoint 3
    testSecondDerivativeAtPosition(dataSeries, 3, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 7.036357128393291) // datapoint 4
    testSecondDerivativeAtPosition(dataSeries, 4, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 7.608409955297089) // datapoint 5
    testSecondDerivativeAtPosition(dataSeries, 5, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    dataSeries.push(1.035090330572530, 6.283185307179590) // Datapoint 6, currentDt = 0,132987841748253
    testLength(dataSeries, 7)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 1.999999999999948)
    testCoefficientB(dataSeries, 4.000000000000039)
    testCoefficientC(dataSeries, 0)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 4.000000000000039) // datapoint 0
    testSecondDerivativeAtPosition(dataSeries, 0, 3.999999999999896)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 4.937365735852767) // datapoint 1
    testSecondDerivativeAtPosition(dataSeries, 1, 3.999999999999896)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 5.723212456229934) // datapoint 2
    testSecondDerivativeAtPosition(dataSeries, 2, 3.999999999999896)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 6.413481209820297) // datapoint 3
    testSecondDerivativeAtPosition(dataSeries, 3, 3.999999999999896)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 7.036357128393252) // datapoint 4
    testSecondDerivativeAtPosition(dataSeries, 4, 3.999999999999896)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 7.608409955297038) // datapoint 5
    testSecondDerivativeAtPosition(dataSeries, 5, 3.999999999999896)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 8.140361322290051) // datapoint 6
    testSecondDerivativeAtPosition(dataSeries, 6, 3.999999999999896)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    dataSeries.push(1.159905421352540, 7.330382858376180) // Datapoint 7, currentDt = 0,124815090780014
    testLength(dataSeries, 8)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 1.9999999999999698)
    testCoefficientB(dataSeries, 4.00000000000003)
    testCoefficientC(dataSeries, -1.887379141862766e-15)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 4.00000000000003) // datapoint 0
    testSecondDerivativeAtPosition(dataSeries, 0, 3.9999999999999396)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 4.937365735852768) // datapoint 1
    testSecondDerivativeAtPosition(dataSeries, 1, 3.9999999999999396)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 5.723212456229945) // datapoint 2
    testSecondDerivativeAtPosition(dataSeries, 2, 3.9999999999999396)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 6.413481209820314) // datapoint 3
    testSecondDerivativeAtPosition(dataSeries, 3, 3.9999999999999396)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 7.036357128393277) // datapoint 4
    testSecondDerivativeAtPosition(dataSeries, 4, 3.9999999999999396)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 7.608409955297068) // datapoint 5
    testSecondDerivativeAtPosition(dataSeries, 5, 3.9999999999999396)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 8.140361322290088) // datapoint 6
    testSecondDerivativeAtPosition(dataSeries, 6, 3.9999999999999396)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 8.63962168541012) // datapoint 7
    testSecondDerivativeAtPosition(dataSeries, 7, 3.9999999999999396)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    dataSeries.push(1.27789161392424, 8.37758040957278) // Datapoint 8, currentDt = 0,117986192571703
    testLength(dataSeries, 9)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 1.999999999999999)
    testCoefficientB(dataSeries, 4.000000000000003)
    testCoefficientC(dataSeries, 8.881784197001252e-16)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 4.000000000000003) // datapoint 0
    testSecondDerivativeAtPosition(dataSeries, 0, 3.999999999999998)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 4.9373657358527545) // datapoint 1
    testSecondDerivativeAtPosition(dataSeries, 1, 3.999999999999998)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 5.723212456229942) // datapoint 2
    testSecondDerivativeAtPosition(dataSeries, 2, 3.999999999999998)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 6.413481209820322) // datapoint 3
    testSecondDerivativeAtPosition(dataSeries, 3, 3.999999999999998)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 7.036357128393293) // datapoint 4
    testSecondDerivativeAtPosition(dataSeries, 4, 3.999999999999998)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 7.608409955297093) // datapoint 5
    testSecondDerivativeAtPosition(dataSeries, 5, 3.999999999999998)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 8.14036132229012) // datapoint 6
    testSecondDerivativeAtPosition(dataSeries, 6, 3.999999999999998)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 8.639621685410159) // datapoint 7
    testSecondDerivativeAtPosition(dataSeries, 7, 3.999999999999998)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 9.111566455696959) // datapoint 8
    testSecondDerivativeAtPosition(dataSeries, 8, 3.999999999999998)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    dataSeries.push(1.39006045538281, 9.42477796076938) // Datapoint 9, currentDt = 0,112168841458569
    testLength(dataSeries, 10)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2.000000000000009)
    testCoefficientB(dataSeries, 3.9999999999999925)
    testCoefficientC(dataSeries, 2.220446049250313e-15)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 3.9999999999999925) // datapoint 0
    testSecondDerivativeAtPosition(dataSeries, 0, 4.000000000000018)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 4.937365735852748) // datapoint 1
    testSecondDerivativeAtPosition(dataSeries, 1, 4.000000000000018)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 5.72321245622994) // datapoint 2
    testSecondDerivativeAtPosition(dataSeries, 2, 4.000000000000018)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 6.413481209820324) // datapoint 3
    testSecondDerivativeAtPosition(dataSeries, 3, 4.000000000000018)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 7.036357128393298) // datapoint 4
    testSecondDerivativeAtPosition(dataSeries, 4, 4.000000000000018)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 7.6084099552971) // datapoint 5
    testSecondDerivativeAtPosition(dataSeries, 5, 4.000000000000018)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 8.140361322290131) // datapoint 6
    testSecondDerivativeAtPosition(dataSeries, 6, 4.000000000000018)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 8.639621685410173) // datapoint 7
    testSecondDerivativeAtPosition(dataSeries, 7, 4.000000000000018)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 9.111566455696975) // datapoint 8
    testSecondDerivativeAtPosition(dataSeries, 8, 4.000000000000018)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 9.560241821531257) // datapoint 9
    testSecondDerivativeAtPosition(dataSeries, 9, 4.000000000000018)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    dataSeries.push(1.4971959786895, 10.471975511966) // Datapoint 10, currentDt = 0,107135523306685
    testLength(dataSeries, 11)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 1.9999999999999896)
    testCoefficientB(dataSeries, 4.00000000000001)
    testCoefficientC(dataSeries, 0)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 4.00000000000001) // datapoint 0
    testSecondDerivativeAtPosition(dataSeries, 0, 3.999999999999979)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 4.937365735852757) // datapoint 1
    testSecondDerivativeAtPosition(dataSeries, 1, 3.999999999999979)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 5.723212456229941) // datapoint 2
    testSecondDerivativeAtPosition(dataSeries, 2, 3.999999999999979)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 6.4134812098203176) // datapoint 3
    testSecondDerivativeAtPosition(dataSeries, 3, 3.999999999999979)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 7.036357128393286) // datapoint 4
    testSecondDerivativeAtPosition(dataSeries, 4, 3.999999999999979)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 7.608409955297083) // datapoint 5
    testSecondDerivativeAtPosition(dataSeries, 5, 3.999999999999979)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 8.140361322290108) // datapoint 6
    testSecondDerivativeAtPosition(dataSeries, 6, 3.999999999999979)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 8.639621685410145) // datapoint 7
    testSecondDerivativeAtPosition(dataSeries, 7, 3.999999999999979)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 9.111566455696943) // datapoint 8
    testSecondDerivativeAtPosition(dataSeries, 8, 3.999999999999979)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 9.560241821531221) // datapoint 9
    testSecondDerivativeAtPosition(dataSeries, 9, 3.999999999999979)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 9.988783914757978) // datapoint 10
    testSecondDerivativeAtPosition(dataSeries, 10, 3.999999999999979)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    dataSeries.push(1.59992048562668, 11.5191730631626) // Datapoint 11, currentDt = 0,102724506937187
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2.000000000000019)
    testCoefficientB(dataSeries, 3.9999999999999782)
    testCoefficientC(dataSeries, 5.995204332975845e-15)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 3.9999999999999782) // datapoint 0
    testSecondDerivativeAtPosition(dataSeries, 0, 4.000000000000038)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 4.937365735852739) // datapoint 1
    testSecondDerivativeAtPosition(dataSeries, 1, 4.000000000000038)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 5.723212456229935) // datapoint 2
    testSecondDerivativeAtPosition(dataSeries, 2, 4.000000000000038)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 6.413481209820322) // datapoint 3
    testSecondDerivativeAtPosition(dataSeries, 3, 4.000000000000038)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 7.036357128393299) // datapoint 4
    testSecondDerivativeAtPosition(dataSeries, 4, 4.000000000000038)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 7.608409955297105) // datapoint 5
    testSecondDerivativeAtPosition(dataSeries, 5, 4.000000000000038)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 8.140361322290138) // datapoint 6
    testSecondDerivativeAtPosition(dataSeries, 6, 4.000000000000038)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 8.639621685410182) // datapoint 7
    testSecondDerivativeAtPosition(dataSeries, 7, 4.000000000000038)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 9.111566455696988) // datapoint 8
    testSecondDerivativeAtPosition(dataSeries, 8, 4.000000000000038)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 9.560241821531271) // datapoint 9
    testSecondDerivativeAtPosition(dataSeries, 9, 4.000000000000038)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 9.988783914758034) // datapoint 10
    testSecondDerivativeAtPosition(dataSeries, 10, 4.000000000000038)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 10.39968194250676) // datapoint 11
    testSecondDerivativeAtPosition(dataSeries, 11, 4.000000000000038)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(1.69873772478535, 12.5663706143592) // Datapoint 12, currentDt = 0,098817239158663
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2.0000000000000115)
    testCoefficientB(dataSeries, 3.999999999999982)
    testCoefficientC(dataSeries, 8.215650382226158e-15)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 4.937365735852739) // datapoint 1, the series had shifted and pushed out datapoint 0
    testSecondDerivativeAtPosition(dataSeries, 0, 4.000000000000023)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 5.723212456229932) // datapoint 2
    testSecondDerivativeAtPosition(dataSeries, 1, 4.000000000000023)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 6.413481209820316) // datapoint 3
    testSecondDerivativeAtPosition(dataSeries, 2, 4.000000000000023)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 7.036357128393291) // datapoint 4
    testSecondDerivativeAtPosition(dataSeries, 3, 4.000000000000023)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 7.608409955297095) // datapoint 5
    testSecondDerivativeAtPosition(dataSeries, 4, 4.000000000000023)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 8.140361322290126) // datapoint 6
    testSecondDerivativeAtPosition(dataSeries, 5, 4.000000000000023)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 8.639621685410168) // datapoint 7
    testSecondDerivativeAtPosition(dataSeries, 6, 4.000000000000023)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 9.111566455696972) // datapoint 8
    testSecondDerivativeAtPosition(dataSeries, 7, 4.000000000000023)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 9.560241821531253) // datapoint 9
    testSecondDerivativeAtPosition(dataSeries, 8, 4.000000000000023)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 9.988783914758017) // datapoint 10
    testSecondDerivativeAtPosition(dataSeries, 9, 4.000000000000023)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 10.399681942506739) // datapoint 11
    testSecondDerivativeAtPosition(dataSeries, 10, 4.000000000000023)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 10.794950899141421) // datapoint 12
    testSecondDerivativeAtPosition(dataSeries, 11, 4.000000000000023)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(1.79406229042552, 13.6135681655558) // Datapoint 13, currentDt = 0,095324565640171
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2.000000000000023)
    testCoefficientB(dataSeries, 3.999999999999947)
    testCoefficientC(dataSeries, 2.4868995751603507e-14)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 5.723212456229907) // datapoint 2, as datapoint 1 was pushed out
    testSecondDerivativeAtPosition(dataSeries, 0, 4.000000000000046)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 6.413481209820295) // datapoint 3
    testSecondDerivativeAtPosition(dataSeries, 1, 4.000000000000046)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 7.036357128393274) // datapoint 4
    testSecondDerivativeAtPosition(dataSeries, 2, 4.000000000000046)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 7.6084099552970805) // datapoint 5
    testSecondDerivativeAtPosition(dataSeries, 3, 4.000000000000046)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 8.140361322290115) // datapoint 6
    testSecondDerivativeAtPosition(dataSeries, 4, 4.000000000000046)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 8.63962168541016) // datapoint 7
    testSecondDerivativeAtPosition(dataSeries, 5, 4.000000000000046)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 9.111566455696966) // datapoint 8
    testSecondDerivativeAtPosition(dataSeries, 6, 4.000000000000046)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 9.560241821531251) // datapoint 9
    testSecondDerivativeAtPosition(dataSeries, 7, 4.000000000000046)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 9.988783914758017) // datapoint 10
    testSecondDerivativeAtPosition(dataSeries, 8, 4.000000000000046)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 10.39968194250674) // datapoint 11
    testSecondDerivativeAtPosition(dataSeries, 9, 4.000000000000046)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 10.794950899141424) // datapoint 12
    testSecondDerivativeAtPosition(dataSeries, 10, 4.000000000000046)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 11.17624916170211) // datapoint 13
    testSecondDerivativeAtPosition(dataSeries, 11, 4.000000000000046)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(1.88624026345282, 14.6607657167524) // Datapoint 14, currentDt = 0,092177973027300
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2.000000000000001)
    testCoefficientB(dataSeries, 3.9999999999999947)
    testCoefficientC(dataSeries, 2.4424906541753444e-15)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 6.413481209820316) // datapoint 3, as datapoint 2 was pushed out
    testSecondDerivativeAtPosition(dataSeries, 0, 4.000000000000002)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 7.036357128393288) // datapoint 4
    testSecondDerivativeAtPosition(dataSeries, 1, 4.000000000000002)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 7.6084099552970885) // datapoint 5
    testSecondDerivativeAtPosition(dataSeries, 2, 4.000000000000002)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 8.140361322290117) // datapoint 6
    testSecondDerivativeAtPosition(dataSeries, 3, 4.000000000000002)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 8.639621685410155) // datapoint 7
    testSecondDerivativeAtPosition(dataSeries, 4, 4.000000000000002)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 9.111566455696957) // datapoint 8
    testSecondDerivativeAtPosition(dataSeries, 5, 4.000000000000002)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 9.560241821531237) // datapoint 9
    testSecondDerivativeAtPosition(dataSeries, 6, 4.000000000000002)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 9.988783914757997) // datapoint 10
    testSecondDerivativeAtPosition(dataSeries, 7, 4.000000000000002)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 10.399681942506717) // datapoint 11
    testSecondDerivativeAtPosition(dataSeries, 8, 4.000000000000002)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 10.794950899141398) // datapoint 12
    testSecondDerivativeAtPosition(dataSeries, 9, 4.000000000000002)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 11.176249161702078) // datapoint 13
    testSecondDerivativeAtPosition(dataSeries, 10, 4.000000000000002)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 11.544961053811278) // datapoint 14
    testSecondDerivativeAtPosition(dataSeries, 11, 4.000000000000002)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(1.97556408668583, 15.707963267949) // Datapoint 15, currentDt = 0,089323823233014
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2.0000000000000426)
    testCoefficientB(dataSeries, 3.999999999999896)
    testCoefficientC(dataSeries, 5.728750807065808e-14)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 7.036357128393253) // datapoint 4, as datapoint 3 was pushed out
    testSecondDerivativeAtPosition(dataSeries, 0, 4.000000000000085)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 7.6084099552970645) // datapoint 5
    testSecondDerivativeAtPosition(dataSeries, 1, 4.000000000000085)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 8.140361322290104) // datapoint 6
    testSecondDerivativeAtPosition(dataSeries, 2, 4.000000000000085)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 8.639621685410155) // datapoint 7
    testSecondDerivativeAtPosition(dataSeries, 3, 4.000000000000085)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 9.111566455696966) // datapoint 8
    testSecondDerivativeAtPosition(dataSeries, 4, 4.000000000000085)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 9.560241821531253) // datapoint 9
    testSecondDerivativeAtPosition(dataSeries, 5, 4.000000000000085)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 9.988783914758024) // datapoint 10
    testSecondDerivativeAtPosition(dataSeries, 6, 4.000000000000085)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 10.399681942506753) // datapoint 11
    testSecondDerivativeAtPosition(dataSeries, 7, 4.000000000000085)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 10.79495089914144) // datapoint 12
    testSecondDerivativeAtPosition(dataSeries, 8, 4.000000000000085)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 11.176249161702128) // datapoint 13
    testSecondDerivativeAtPosition(dataSeries, 9, 4.000000000000085)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 11.544961053811337) // datapoint 14
    testSecondDerivativeAtPosition(dataSeries, 10, 4.000000000000085)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 11.902256346743386) // datapoint 15
    testSecondDerivativeAtPosition(dataSeries, 11, 4.000000000000085)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(2.06228352860619, 16.7551608191456) // Datapoint 16, currentDt = 0,086719441920360
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2.0000000000000773)
    testCoefficientB(dataSeries, 3.9999999999997993)
    testCoefficientC(dataSeries, 1.2168044349891716e-13)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 7.608409955297031) // datapoint 5
    testSecondDerivativeAtPosition(dataSeries, 0, 4.0000000000001545)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 8.14036132229008) // datapoint 6
    testSecondDerivativeAtPosition(dataSeries, 1, 4.0000000000001545)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 8.639621685410138) // datapoint 7
    testSecondDerivativeAtPosition(dataSeries, 2, 4.0000000000001545)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 9.111566455696956) // datapoint 8
    testSecondDerivativeAtPosition(dataSeries, 3, 4.0000000000001545)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 9.560241821531253) // datapoint 9
    testSecondDerivativeAtPosition(dataSeries, 4, 4.0000000000001545)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 9.98878391475803) // datapoint 10
    testSecondDerivativeAtPosition(dataSeries, 5, 4.0000000000001545)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 10.399681942506767) // datapoint 11
    testSecondDerivativeAtPosition(dataSeries, 6, 4.0000000000001545)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 10.794950899141462) // datapoint 12
    testSecondDerivativeAtPosition(dataSeries, 7, 4.0000000000001545)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 11.176249161702156) // datapoint 13
    testSecondDerivativeAtPosition(dataSeries, 8, 4.0000000000001545)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 11.54496105381137) // datapoint 14
    testSecondDerivativeAtPosition(dataSeries, 9, 4.0000000000001545)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 11.902256346743425) // datapoint 15
    testSecondDerivativeAtPosition(dataSeries, 10, 4.0000000000001545)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 12.249134114424876) // datapoint 16
    testSecondDerivativeAtPosition(dataSeries, 11, 4.0000000000001545)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(2.14661392375536, 17.8023583703422) // Datapoint 17, currentDt = 0,084330395149166
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 1.9999999999999942)
    testCoefficientB(dataSeries, 4.000000000000041)
    testCoefficientC(dataSeries, -5.3290705182007514e-14)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 8.14036132229015) // datapoint 6
    testSecondDerivativeAtPosition(dataSeries, 0, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 8.639621685410187) // datapoint 7
    testSecondDerivativeAtPosition(dataSeries, 1, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 9.111566455696986) // datapoint 8
    testSecondDerivativeAtPosition(dataSeries, 2, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 9.560241821531264) // datapoint 9
    testSecondDerivativeAtPosition(dataSeries, 3, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 9.988783914758024) // datapoint 10
    testSecondDerivativeAtPosition(dataSeries, 4, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 10.399681942506742) // datapoint 11
    testSecondDerivativeAtPosition(dataSeries, 5, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 10.794950899141421) // datapoint 12
    testSecondDerivativeAtPosition(dataSeries, 6, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 11.1762491617021) // datapoint 13
    testSecondDerivativeAtPosition(dataSeries, 7, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 11.5449610538113) // datapoint 14
    testSecondDerivativeAtPosition(dataSeries, 8, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 11.902256346743338) // datapoint 15
    testSecondDerivativeAtPosition(dataSeries, 9, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 12.249134114424777) // datapoint 16
    testSecondDerivativeAtPosition(dataSeries, 10, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 12.586455695021456) // datapoint 17
    testSecondDerivativeAtPosition(dataSeries, 11, 3.9999999999999885)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(2.22874247359082, 18.8495559215388) // Datapoint 18, currentDt = 0,082128549835466
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2.0000000000001155)
    testCoefficientB(dataSeries, 3.999999999999648)
    testCoefficientC(dataSeries, 2.651212582804874e-13)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 8.639621685410075) // datapoint 7
    testSecondDerivativeAtPosition(dataSeries, 0, 4.000000000000231)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 9.111566455696902) // datapoint 8
    testSecondDerivativeAtPosition(dataSeries, 1, 4.000000000000231)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 9.560241821531209) // datapoint 9
    testSecondDerivativeAtPosition(dataSeries, 2, 4.000000000000231)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 9.988783914757994) // datapoint 10
    testSecondDerivativeAtPosition(dataSeries, 3, 4.000000000000231)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 10.399681942506737) // datapoint 11
    testSecondDerivativeAtPosition(dataSeries, 4, 4.000000000000231)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 10.79495089914144) // datapoint 12
    testSecondDerivativeAtPosition(dataSeries, 5, 4.000000000000231)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 11.176249161702142) // datapoint 13
    testSecondDerivativeAtPosition(dataSeries, 6, 4.000000000000231)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 11.544961053811363) // datapoint 14
    testSecondDerivativeAtPosition(dataSeries, 7, 4.000000000000231)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 11.902256346743425) // datapoint 15
    testSecondDerivativeAtPosition(dataSeries, 8, 4.000000000000231)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 12.249134114424884) // datapoint 16
    testSecondDerivativeAtPosition(dataSeries, 9, 4.000000000000231)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 12.586455695021584) // datapoint 17
    testSecondDerivativeAtPosition(dataSeries, 10, 4.000000000000231)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 12.914969894363443) // datapoint 18
    testSecondDerivativeAtPosition(dataSeries, 11, 4.000000000000231)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(2.30883313818749, 19.8967534727354) // Datapoint 19, currentDt = 0,080090664596669
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2.0000000000001634)
    testCoefficientB(dataSeries, 3.9999999999994484)
    testCoefficientC(dataSeries, 4.600764214046649e-13)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 9.111566455696826) // datapoint 8
    testSecondDerivativeAtPosition(dataSeries, 0, 4.000000000000327)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 9.560241821531143) // datapoint 9
    testSecondDerivativeAtPosition(dataSeries, 1, 4.000000000000327)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 9.988783914757938) // datapoint 10
    testSecondDerivativeAtPosition(dataSeries, 2, 4.000000000000327)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 10.399681942506692) // datapoint 11
    testSecondDerivativeAtPosition(dataSeries, 3, 4.000000000000327)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 10.794950899141403) // datapoint 12
    testSecondDerivativeAtPosition(dataSeries, 4, 4.000000000000327)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 11.176249161702113) // datapoint 13
    testSecondDerivativeAtPosition(dataSeries, 5, 4.000000000000327)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 11.544961053811345) // datapoint 14
    testSecondDerivativeAtPosition(dataSeries, 6, 4.000000000000327)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 11.902256346743414) // datapoint 15
    testSecondDerivativeAtPosition(dataSeries, 7, 4.000000000000327)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 12.24913411442488) // datapoint 16
    testSecondDerivativeAtPosition(dataSeries, 8, 4.000000000000327)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 12.586455695021591) // datapoint 17
    testSecondDerivativeAtPosition(dataSeries, 9, 4.000000000000327)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 12.914969894363455) // datapoint 18
    testSecondDerivativeAtPosition(dataSeries, 10, 4.000000000000327)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 13.235332552750162) // datapoint 19
    testSecondDerivativeAtPosition(dataSeries, 11, 4.000000000000327)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(2.38703048583357, 20.943951023932) // Datapoint 20, currentDt = 0,078197347646078
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2.000000000000041)
    testCoefficientB(dataSeries, 3.9999999999998863)
    testCoefficientC(dataSeries, 7.771561172376096e-14)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 9.560241821531239) // datapoint 9
    testSecondDerivativeAtPosition(dataSeries, 0, 4.000000000000082)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 9.98878391475801) // datapoint 10
    testSecondDerivativeAtPosition(dataSeries, 1, 4.000000000000082)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 10.399681942506737) // datapoint 11
    testSecondDerivativeAtPosition(dataSeries, 2, 4.000000000000082)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 10.794950899141424) // datapoint 12
    testSecondDerivativeAtPosition(dataSeries, 3, 4.000000000000082)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 11.176249161702113) // datapoint 13
    testSecondDerivativeAtPosition(dataSeries, 4, 4.000000000000082)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 11.54496105381132) // datapoint 14
    testSecondDerivativeAtPosition(dataSeries, 5, 4.000000000000082)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 11.902256346743368) // datapoint 15
    testSecondDerivativeAtPosition(dataSeries, 6, 4.000000000000082)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 12.249134114424814) // datapoint 16
    testSecondDerivativeAtPosition(dataSeries, 7, 4.000000000000082)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 12.586455695021503) // datapoint 17
    testSecondDerivativeAtPosition(dataSeries, 8, 4.000000000000082)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 12.914969894363349) // datapoint 18
    testSecondDerivativeAtPosition(dataSeries, 9, 4.000000000000082)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 13.235332552750034) // datapoint 19
    testSecondDerivativeAtPosition(dataSeries, 10, 4.000000000000082)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 13.548121943334362) // datapoint 20
    testSecondDerivativeAtPosition(dataSeries, 11, 4.000000000000082)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(2.46346275966182, 21.9911485751286) // Datapoint 21, currentDt = 0,076432273828253
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2.000000000000014)
    testCoefficientB(dataSeries, 3.9999999999999885)
    testCoefficientC(dataSeries, -1.3322676295501878e-14)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 9.98878391475803) // datapoint 10
    testSecondDerivativeAtPosition(dataSeries, 0, 4.000000000000028)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 10.399681942506753) // datapoint 11
    testSecondDerivativeAtPosition(dataSeries, 1, 4.000000000000028)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 10.794950899141437) // datapoint 12
    testSecondDerivativeAtPosition(dataSeries, 2, 4.000000000000028)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 11.176249161702119) // datapoint 13
    testSecondDerivativeAtPosition(dataSeries, 3, 4.000000000000028)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 11.54496105381132) // datapoint 14
    testSecondDerivativeAtPosition(dataSeries, 4, 4.000000000000028)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 11.902256346743364) // datapoint 15
    testSecondDerivativeAtPosition(dataSeries, 5, 4.000000000000028)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 12.249134114424805) // datapoint 16
    testSecondDerivativeAtPosition(dataSeries, 6, 4.000000000000028)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 12.586455695021488) // datapoint 17
    testSecondDerivativeAtPosition(dataSeries, 7, 4.000000000000028)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 12.914969894363331) // datapoint 18
    testSecondDerivativeAtPosition(dataSeries, 8, 4.000000000000028)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 13.235332552750013) // datapoint 19
    testSecondDerivativeAtPosition(dataSeries, 9, 4.000000000000028)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 13.548121943334337) // datapoint 20
    testSecondDerivativeAtPosition(dataSeries, 10, 4.000000000000028)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 13.853851038647338) // datapoint 21
    testSecondDerivativeAtPosition(dataSeries, 11, 4.000000000000028)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(2.53824434757728, 23.0383461263251) // Datapoint 22, currentDt = 0,074781587915460
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 1.9999999999998388)
    testCoefficientB(dataSeries, 4.000000000000659)
    testCoefficientC(dataSeries, -6.306066779870889e-13)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 10.399681942506863) // datapoint 11
    testSecondDerivativeAtPosition(dataSeries, 0, 3.9999999999996776)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 10.794950899141512) // datapoint 12
    testSecondDerivativeAtPosition(dataSeries, 1, 3.9999999999996776)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 11.17624916170216) // datapoint 13
    testSecondDerivativeAtPosition(dataSeries, 2, 3.9999999999996776)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 11.544961053811331) // datapoint 14
    testSecondDerivativeAtPosition(dataSeries, 3, 3.9999999999996776)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 11.902256346743343) // datapoint 15
    testSecondDerivativeAtPosition(dataSeries, 4, 3.9999999999996776)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 12.249134114424754) // datapoint 16
    testSecondDerivativeAtPosition(dataSeries, 5, 3.9999999999996776)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 12.586455695021407) // datapoint 17
    testSecondDerivativeAtPosition(dataSeries, 6, 3.9999999999996776)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 12.91496989436322) // datapoint 18
    testSecondDerivativeAtPosition(dataSeries, 7, 3.9999999999996776)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 13.235332552749874) // datapoint 19
    testSecondDerivativeAtPosition(dataSeries, 8, 3.9999999999996776)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 13.54812194333417) // datapoint 20
    testSecondDerivativeAtPosition(dataSeries, 9, 3.9999999999996776)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 13.853851038647145) // datapoint 21
    testSecondDerivativeAtPosition(dataSeries, 10, 3.9999999999996776)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 14.15297739030896) // datapoint 22
    testSecondDerivativeAtPosition(dataSeries, 11, 3.9999999999996776)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(2.61147779153643, 24.0855436775217) // Datapoint 23, currentDt = 0,073233443959153
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 1.9999999999996567)
    testCoefficientB(dataSeries, 4.000000000001505)
    testCoefficientC(dataSeries, -1.5920598173124745e-12)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 10.794950899141739) // datapoint 12
    testSecondDerivativeAtPosition(dataSeries, 0, 3.9999999999993134)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 11.176249161702351) // datapoint 13
    testSecondDerivativeAtPosition(dataSeries, 1, 3.9999999999993134)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 11.54496105381149) // datapoint 14
    testSecondDerivativeAtPosition(dataSeries, 2, 3.9999999999993134)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 11.902256346743467) // datapoint 15
    testSecondDerivativeAtPosition(dataSeries, 3, 3.9999999999993134)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 12.249134114424848) // datapoint 16
    testSecondDerivativeAtPosition(dataSeries, 4, 3.9999999999993134)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 12.58645569502147) // datapoint 17
    testSecondDerivativeAtPosition(dataSeries, 5, 3.9999999999993134)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 12.914969894363255) // datapoint 18
    testSecondDerivativeAtPosition(dataSeries, 6, 3.9999999999993134)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 13.23533255274988) // datapoint 19
    testSecondDerivativeAtPosition(dataSeries, 7, 3.9999999999993134)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 13.548121943334145) // datapoint 20
    testSecondDerivativeAtPosition(dataSeries, 8, 3.9999999999993134)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 13.853851038647093) // datapoint 21
    testSecondDerivativeAtPosition(dataSeries, 9, 3.9999999999993134)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 14.152977390308882) // datapoint 22
    testSecondDerivativeAtPosition(dataSeries, 10, 3.9999999999993134)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 14.445911166145432) // datapoint 23
    testSecondDerivativeAtPosition(dataSeries, 11, 3.9999999999993134)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(2.68325543702296, 25.1327412287183) // Datapoint 24, currentDt = 0,071777645486524
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 1.9999999999994915)
    testCoefficientB(dataSeries, 4.000000000002217)
    testCoefficientC(dataSeries, -2.3567814366742823e-12)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 11.176249161702472) // datapoint 13
    testSecondDerivativeAtPosition(dataSeries, 0, 3.999999999998983)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 11.544961053811578) // datapoint 14
    testSecondDerivativeAtPosition(dataSeries, 1, 3.999999999998983)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 11.902256346743528) // datapoint 15
    testSecondDerivativeAtPosition(dataSeries, 2, 3.999999999998983)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 12.249134114424878) // datapoint 16
    testSecondDerivativeAtPosition(dataSeries, 3, 3.999999999998983)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 12.586455695021474) // datapoint 17
    testSecondDerivativeAtPosition(dataSeries, 4, 3.999999999998983)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 12.91496989436323) // datapoint 18
    testSecondDerivativeAtPosition(dataSeries, 5, 3.999999999998983)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 13.235332552749828) // datapoint 19
    testSecondDerivativeAtPosition(dataSeries, 6, 3.999999999998983)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 13.548121943334069) // datapoint 20
    testSecondDerivativeAtPosition(dataSeries, 7, 3.999999999998983)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 13.853851038646992) // datapoint 21
    testSecondDerivativeAtPosition(dataSeries, 8, 3.999999999998983)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 14.152977390308756) // datapoint 22
    testSecondDerivativeAtPosition(dataSeries, 9, 3.999999999998983)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 14.445911166145281) // datapoint 23
    testSecondDerivativeAtPosition(dataSeries, 10, 3.999999999998983)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 14.733021748091328) // datapoint 24
    testSecondDerivativeAtPosition(dataSeries, 11, 3.999999999998983)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(2.75366079846827, 26.1799387799149) // Datapoint 25, currentDt = 0,070405361445316
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 1.9999999999995972)
    testCoefficientB(dataSeries, 4.00000000000179)
    testCoefficientC(dataSeries, -1.929123527588672e-12)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 11.54496105381155) // datapoint 14
    testSecondDerivativeAtPosition(dataSeries, 0, 3.9999999999991944)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 11.902256346743517) // datapoint 15
    testSecondDerivativeAtPosition(dataSeries, 1, 3.9999999999991944)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 12.249134114424887) // datapoint 16
    testSecondDerivativeAtPosition(dataSeries, 2, 3.9999999999991944)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 12.586455695021503) // datapoint 17
    testSecondDerivativeAtPosition(dataSeries, 3, 3.9999999999991944)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 12.914969894363274) // datapoint 18
    testSecondDerivativeAtPosition(dataSeries, 4, 3.9999999999991944)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 13.235332552749888) // datapoint 19
    testSecondDerivativeAtPosition(dataSeries, 5, 3.9999999999991944)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 13.548121943334145) // datapoint 20
    testSecondDerivativeAtPosition(dataSeries, 6, 3.9999999999991944)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 13.853851038647086) // datapoint 21
    testSecondDerivativeAtPosition(dataSeries, 7, 3.9999999999991944)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 14.152977390308866) // datapoint 22
    testSecondDerivativeAtPosition(dataSeries, 8, 3.9999999999991944)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 14.445911166145407) // datapoint 23
    testSecondDerivativeAtPosition(dataSeries, 9, 3.9999999999991944)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 14.733021748091467) // datapoint 24
    testSecondDerivativeAtPosition(dataSeries, 10, 3.9999999999991944)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 15.01464319387265) // datapoint 25
    testSecondDerivativeAtPosition(dataSeries, 11, 3.9999999999991944)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(2.82276969821042, 27.2271363311115) // Datapoint 26, currentDt = 0,069108899742145
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 1.999999999999702)
    testCoefficientB(dataSeries, 4.000000000001298)
    testCoefficientC(dataSeries, -1.3571366253017914e-12)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 11.902256346743439) // datapoint 15
    testSecondDerivativeAtPosition(dataSeries, 0, 3.999999999999404)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 12.249134114424827) // datapoint 16
    testSecondDerivativeAtPosition(dataSeries, 1, 3.999999999999404)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 12.58645569502146) // datapoint 17
    testSecondDerivativeAtPosition(dataSeries, 2, 3.999999999999404)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 12.91496989436325) // datapoint 18
    testSecondDerivativeAtPosition(dataSeries, 3, 3.999999999999404)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 13.235332552749881) // datapoint 19
    testSecondDerivativeAtPosition(dataSeries, 4, 3.999999999999404)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 13.548121943334156) // datapoint 20
    testSecondDerivativeAtPosition(dataSeries, 5, 3.999999999999404)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 13.853851038647111) // datapoint 21
    testSecondDerivativeAtPosition(dataSeries, 6, 3.999999999999404)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 14.152977390308905) // datapoint 22
    testSecondDerivativeAtPosition(dataSeries, 7, 3.999999999999404)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 14.44591116614546) // datapoint 23
    testSecondDerivativeAtPosition(dataSeries, 8, 3.999999999999404)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 14.733021748091538) // datapoint 24
    testSecondDerivativeAtPosition(dataSeries, 9, 3.999999999999404)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 15.014643193872736) // datapoint 25
    testSecondDerivativeAtPosition(dataSeries, 10, 3.999999999999404)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 15.291078792841294) // datapoint 26
    testSecondDerivativeAtPosition(dataSeries, 11, 3.999999999999404)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(2.89065122327279, 28.2743338823081) // Datapoint 27, currentDt = 0,067881525062373
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 1.9999999999999287)
    testCoefficientB(dataSeries, 4.00000000000024)
    testCoefficientC(dataSeries, -1.412203687323199e-13)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 12.249134114424706) // datapoint 16
    testSecondDerivativeAtPosition(dataSeries, 0, 3.9999999999998574)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 12.586455695021375) // datapoint 17
    testSecondDerivativeAtPosition(dataSeries, 1, 3.9999999999998574)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 12.914969894363201) // datapoint 18
    testSecondDerivativeAtPosition(dataSeries, 2, 3.9999999999998574)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 13.23533255274987) // datapoint 19
    testSecondDerivativeAtPosition(dataSeries, 3, 3.9999999999998574)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 13.548121943334179) // datapoint 20
    testSecondDerivativeAtPosition(dataSeries, 4, 3.9999999999998574)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 13.853851038647168) // datapoint 21
    testSecondDerivativeAtPosition(dataSeries, 5, 3.9999999999998574)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 14.152977390308997) // datapoint 22
    testSecondDerivativeAtPosition(dataSeries, 6, 3.9999999999998574)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 14.445911166145587) // datapoint 23
    testSecondDerivativeAtPosition(dataSeries, 7, 3.9999999999998574)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 14.733021748091698) // datapoint 24
    testSecondDerivativeAtPosition(dataSeries, 8, 3.9999999999998574)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 15.014643193872928) // datapoint 25
    testSecondDerivativeAtPosition(dataSeries, 9, 3.9999999999998574)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 15.291078792841516) // datapoint 26
    testSecondDerivativeAtPosition(dataSeries, 10, 3.9999999999998574)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 15.562604893090988) // datapoint 27
    testSecondDerivativeAtPosition(dataSeries, 11, 3.9999999999998574)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(2.95736853436123, 29.3215314335047) // Datapoint 28, currentDt = 0,066717311088441
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2.000000000000159)
    testCoefficientB(dataSeries, 3.999999999999077)
    testCoefficientC(dataSeries, 1.3251622021925868e-12)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 12.5864556950212) // datapoint 17
    testSecondDerivativeAtPosition(dataSeries, 0, 4.000000000000318)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 12.914969894363065) // datapoint 18
    testSecondDerivativeAtPosition(dataSeries, 1, 4.000000000000318)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 13.235332552749771) // datapoint 19
    testSecondDerivativeAtPosition(dataSeries, 2, 4.000000000000318)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 13.548121943334117) // datapoint 20
    testSecondDerivativeAtPosition(dataSeries, 3, 4.000000000000318)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 13.85385103864714) // datapoint 21
    testSecondDerivativeAtPosition(dataSeries, 4, 4.000000000000318)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 14.152977390309005) // datapoint 22
    testSecondDerivativeAtPosition(dataSeries, 5, 4.000000000000318)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 14.445911166145628) // datapoint 23
    testSecondDerivativeAtPosition(dataSeries, 6, 4.000000000000318)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 14.733021748091769) // datapoint 24
    testSecondDerivativeAtPosition(dataSeries, 7, 4.000000000000318)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 15.014643193873034) // datapoint 25
    testSecondDerivativeAtPosition(dataSeries, 8, 4.000000000000318)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 15.291078792841653) // datapoint 26
    testSecondDerivativeAtPosition(dataSeries, 9, 4.000000000000318)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 15.562604893091155) // datapoint 27
    testSecondDerivativeAtPosition(dataSeries, 10, 4.000000000000318)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 15.829474137444937) // datapoint 28
    testSecondDerivativeAtPosition(dataSeries, 11, 4.000000000000318)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(3.02297955405576, 30.3687289847013) // Datapoint 29, currentDt = 0,065611019694526
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2.0000000000002514)
    testCoefficientB(dataSeries, 3.9999999999985647)
    testCoefficientC(dataSeries, 2.0259349753359857e-12)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 12.914969894362965) // datapoint 18
    testSecondDerivativeAtPosition(dataSeries, 0, 4.000000000000503)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 13.235332552749684) // datapoint 19
    testSecondDerivativeAtPosition(dataSeries, 1, 4.000000000000503)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 13.548121943334046) // datapoint 20
    testSecondDerivativeAtPosition(dataSeries, 2, 4.000000000000503)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 13.853851038647083) // datapoint 21
    testSecondDerivativeAtPosition(dataSeries, 3, 4.000000000000503)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 14.15297739030896) // datapoint 22
    testSecondDerivativeAtPosition(dataSeries, 4, 4.000000000000503)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 14.445911166145597) // datapoint 23
    testSecondDerivativeAtPosition(dataSeries, 5, 4.000000000000503)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 14.733021748091753) // datapoint 24
    testSecondDerivativeAtPosition(dataSeries, 6, 4.000000000000503)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 15.01464319387303) // datapoint 25
    testSecondDerivativeAtPosition(dataSeries, 7, 4.000000000000503)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 15.291078792841663) // datapoint 26
    testSecondDerivativeAtPosition(dataSeries, 8, 4.000000000000503)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 15.562604893091178) // datapoint 27
    testSecondDerivativeAtPosition(dataSeries, 9, 4.000000000000503)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 15.829474137444972) // datapoint 28
    testSecondDerivativeAtPosition(dataSeries, 10, 4.000000000000503)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 16.091918216223124) // datapoint 29
    testSecondDerivativeAtPosition(dataSeries, 11, 4.000000000000503)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(3.08753755553988, 31.4159265358979) // Datapoint 30, currentDt = 0,064558001484125
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2.0000000000004343)
    testCoefficientB(dataSeries, 3.9999999999975637)
    testCoefficientC(dataSeries, 3.382183422218077e-12)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 13.23533255274953) // datapoint 19
    testSecondDerivativeAtPosition(dataSeries, 0, 4.000000000000869)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 13.548121943333918) // datapoint 20
    testSecondDerivativeAtPosition(dataSeries, 1, 4.000000000000869)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 13.853851038646983) // datapoint 21
    testSecondDerivativeAtPosition(dataSeries, 2, 4.000000000000869)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 14.152977390308887) // datapoint 22
    testSecondDerivativeAtPosition(dataSeries, 3, 4.000000000000869)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 14.445911166145553) // datapoint 23
    testSecondDerivativeAtPosition(dataSeries, 4, 4.000000000000869)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 14.733021748091733) // datapoint 24
    testSecondDerivativeAtPosition(dataSeries, 5, 4.000000000000869)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 15.014643193873038) // datapoint 25
    testSecondDerivativeAtPosition(dataSeries, 6, 4.000000000000869)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 15.291078792841695) // datapoint 26
    testSecondDerivativeAtPosition(dataSeries, 7, 4.000000000000869)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 15.562604893091237) // datapoint 27
    testSecondDerivativeAtPosition(dataSeries, 8, 4.000000000000869)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 15.829474137445054) // datapoint 28
    testSecondDerivativeAtPosition(dataSeries, 9, 4.000000000000869)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 16.091918216223227) // datapoint 29
    testSecondDerivativeAtPosition(dataSeries, 10, 4.000000000000869)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 16.350150222159765) // datapoint 30
    testSecondDerivativeAtPosition(dataSeries, 11, 4.000000000000869)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
    dataSeries.push(3.15109166889232, 32.4631240870945) // Datapoint 31, currentDt = 0,063554113352442
    testLength(dataSeries, 12)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2.0000000000005462)
    testCoefficientB(dataSeries, 3.9999999999969402)
    testCoefficientC(dataSeries, 4.261480057721201e-12)
    testGoodnessOfFitEquals(dataSeries, 1)
    testFirstDerivativeAtPosition(dataSeries, 0, 13.548121943333829) // datapoint 20
    testSecondDerivativeAtPosition(dataSeries, 0, 4.0000000000010925)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testFirstDerivativeAtPosition(dataSeries, 1, 13.853851038646912) // datapoint 21
    testSecondDerivativeAtPosition(dataSeries, 1, 4.0000000000010925)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testFirstDerivativeAtPosition(dataSeries, 2, 14.152977390308834) // datapoint 22
    testSecondDerivativeAtPosition(dataSeries, 2, 4.0000000000010925)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testFirstDerivativeAtPosition(dataSeries, 3, 14.445911166145514) // datapoint 23
    testSecondDerivativeAtPosition(dataSeries, 3, 4.0000000000010925)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testFirstDerivativeAtPosition(dataSeries, 4, 14.733021748091712) // datapoint 24
    testSecondDerivativeAtPosition(dataSeries, 4, 4.0000000000010925)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testFirstDerivativeAtPosition(dataSeries, 5, 15.014643193873031) // datapoint 25
    testSecondDerivativeAtPosition(dataSeries, 5, 4.0000000000010925)
    testLocalGoodnessOfFit(dataSeries, 5, 1)
    testFirstDerivativeAtPosition(dataSeries, 6, 15.291078792841702) // datapoint 26
    testSecondDerivativeAtPosition(dataSeries, 6, 4.0000000000010925)
    testLocalGoodnessOfFit(dataSeries, 6, 1)
    testFirstDerivativeAtPosition(dataSeries, 7, 15.562604893091258) // datapoint 27
    testSecondDerivativeAtPosition(dataSeries, 7, 4.0000000000010925)
    testLocalGoodnessOfFit(dataSeries, 7, 1)
    testFirstDerivativeAtPosition(dataSeries, 8, 15.829474137445093) // datapoint 28
    testSecondDerivativeAtPosition(dataSeries, 8, 4.0000000000010925)
    testLocalGoodnessOfFit(dataSeries, 8, 1)
    testFirstDerivativeAtPosition(dataSeries, 9, 16.09191821622328) // datapoint 29
    testSecondDerivativeAtPosition(dataSeries, 9, 4.0000000000010925)
    testLocalGoodnessOfFit(dataSeries, 9, 1)
    testFirstDerivativeAtPosition(dataSeries, 10, 16.350150222159833) // datapoint 30
    testSecondDerivativeAtPosition(dataSeries, 10, 4.0000000000010925)
    testLocalGoodnessOfFit(dataSeries, 10, 1)
    testFirstDerivativeAtPosition(dataSeries, 11, 16.60436667556966) // datapoint 31
    testSecondDerivativeAtPosition(dataSeries, 11, 4.0000000000010925)
    testLocalGoodnessOfFit(dataSeries, 11, 1)
  })
})

/**
 * The drives are sampled on the 201 points of CurveMetrics.test.ts, followed by the 12 points of a flank to move the flank past the finish.
 * As the value is estimated in the middle of the flank, the recorded curve trails the drive by 5.5 points
 */
describe('Test behaviour of the TSQuadraticSeries with the basic curves for the first derivatives', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_01 'Basic Pyramid'
   */
  test('FirstDerivative_01: Quadratic TS Estimation applied to the Pyramid', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, pyramid, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 174) // Theoretical value: 174, error: 0%
    testCurveAverage(curveMetrics, 54.267955387188636) // Theoretical value: 54.31160053895574, error: -0.080%
    testCurvePeak(curveMetrics, 105.65780248833775) // Theoretical value: 108.33518183950437, error: -2.47%
    testCurvePeakPosition(curveMetrics, 0.5144508670520231) // Theoretical value: 0.5202312138728323, error: -1.11%
    testCurve(curveMetrics, [1.1756811061350545, 2.372993963491245, 3.5703068208472493, 4.767619678203747, 5.964932535559624, 7.1622453929155405, 8.359558250271498, 9.556871107627593, 10.75418396498354, 11.951496822339605, 13.14880967969567, 14.346122537051896, 15.543435394408098, 16.740748251764032, 17.938061109119758, 19.13537396647618, 20.332686823832148, 21.529999681188055, 22.72731253854439, 23.9246253959007, 25.121938253256758, 26.319251110612917, 27.516563967968757, 28.713876825325077, 29.911189682681062, 31.108502540037264, 32.305815397393005, 33.50312825474924, 34.70044111210541, 35.89775396946119, 37.095066826817316, 38.292379684173696, 39.48969254152988, 40.68700539888604, 41.88431825624201, 43.08163111359793, 44.278943970954316, 45.47625682830999, 46.673569685666095, 47.870882543022184, 49.06819540037838, 50.26550825773452, 51.46282111509043, 52.66013397244644, 53.85744682980268, 55.054759687158786, 56.25207254451475, 57.44938540187075, 58.646698259226824, 59.84401111658291, 61.041323973939235, 62.238636831295146, 63.43594968865132, 64.63326254600722, 65.8305754033633, 67.02788826071969, 68.22520111807569, 69.42251397543188, 70.61982683278742, 71.8171396901437, 73.01445254749973, 74.21176540485608, 75.40907826221215, 76.60639111956823, 77.80370397692413, 79.00101683428045, 80.1983296916366, 81.39564254899258, 82.59295540634855, 83.7902682637052, 84.9875811210608, 86.18489397841662, 87.38220683577305, 88.5795196931291, 89.77683255048507, 90.97414540784132, 92.17145826519717, 93.36877112255337, 94.56608397990942, 95.76339683726567, 96.96070969462156, 98.15802255197767, 99.35533540933383, 100.55264826668976, 101.74996112404597, 102.94727398140171, 104.1445868387554, 104.93721004833665, 105.37696362601014, 105.65780248833775, 105.6114349647173, 105.23786105515042, 104.70537243023628, 103.82001417341084, 102.52996626882071, 101.23991836422563, 99.94987045962887, 98.65982255503326, 97.3697746504368, 96.07972674584056, 94.78967884124432, 93.49963093664822, 92.20958303205185, 90.91953512745602, 89.62948722285901, 88.33943931826352, 87.04939141366697, 85.75934350907046, 84.46929560447467, 83.1792476998786, 81.88919979528296, 80.59915189068673, 79.30910398609085, 78.01905608149396, 76.72900817689799, 75.43896027230164, 74.14891236770532, 72.85886446310961, 71.56881655851308, 70.27876865391671, 68.98872074932056, 67.69867284472429, 66.40862494012826, 65.11857703553244, 63.82852913093565, 62.53848122633946, 61.248433321743406, 59.95838541714717, 58.668337512551076, 57.37828960795515, 56.08824170335883, 54.798193798762654, 53.508145894167185, 52.21809798957055, 50.928050084974345, 49.63800218037828, 48.347954275782, 47.05790637118565, 45.7678584665896, 44.47781056199324, 43.18776265739717, 41.89771475279987, 40.607666848204346, 39.31761894360818, 38.02757103901297, 36.73752313441595, 35.44747522982014, 34.15742732522351, 32.86737942062739, 31.577331516031435, 30.287283611435555, 28.997235706839106, 27.707187802243027, 26.417139897645924, 25.12709199305114, 23.837044088453524, 22.546996183858383, 21.256948279262048, 19.96690037466621, 18.676852470069207, 17.386804565473355, 16.09675666087702, 14.806708756280884, 13.51666085168435, 12.226612947088668, 10.936565042492674, 9.64651713789624, 8.356469233299833, 7.066421328703797, 5.776373424107646, 4.48632551951124, 3.196277614914848, 1.9062297103184562, 0.616181805723258])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_02 'Parabola'
   */
  test('FirstDerivative_02: Quadratic TS Estimation applied to the parabola', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, parabola, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 182) // Theoretical value: 182, error: 0%
    testCurveAverage(curveMetrics, 51.49067444518076) // Theoretical value: 51.55427781937261, error: -0.12%
    testCurvePeak(curveMetrics, 77.23938688748305) // Theoretical value: 77.29859695091184, error: -0.077%
    testCurvePeakPosition(curveMetrics, 0.4972375690607735) // Theoretical value: 0.5027624309392266, error: -1.10%
    testCurve(curveMetrics, [1.6614595831922099, 3.3313709853196682, 4.9826271817314876, 6.615228172428601, 8.229173957412574, 9.824464536680678, 11.401099910234239, 12.959080078074171, 14.4984050401979, 16.01907479660894, 17.521089347303434, 19.00444869228316, 20.469152831549316, 21.91520176510091, 23.342595492938873, 24.751334015061712, 26.141417331466258, 27.51284544215974, 28.86561834713727, 30.19973604640244, 31.51519853995022, 32.81200582778534, 34.09015790990331, 35.34965478630822, 36.5904964570003, 37.812682921974584, 39.01621418123679, 40.20109023478202, 41.367311082613284, 42.514876724730705, 43.643787161133105, 44.754042391820974, 45.845642416794796, 46.91858723605165, 47.972876849596176, 49.00851125742528, 50.02549045953991, 51.02381445594153, 52.0034832466257, 52.964496831593486, 53.906855210851965, 54.830558384394095, 55.73560635222117, 56.62199911433188, 57.489736670727865, 58.33881902141205, 59.16924616638111, 59.981018105634845, 60.77413483917212, 61.548596366996335, 62.30440268910637, 63.041553805501636, 63.76004971618106, 64.45989042114775, 65.14107592039903, 65.80360621393368, 66.44748130175662, 67.072701183862, 67.67926586025618, 68.26717533093334, 68.83642959589751, 69.38702865514546, 69.91897250867896, 70.43226115649799, 70.92689459860293, 71.40287283499296, 71.86019586566687, 72.29886369062868, 72.71887630987553, 73.12023372340627, 73.50293593122424, 73.86698293332333, 74.2123747297114, 74.53911132038476, 74.84719270534342, 75.13661888458645, 75.407389858114, 75.65950562592937, 75.8929661880297, 76.1077715444141, 76.3039216950844, 76.48141664004173, 76.64025637928017, 76.78044091280651, 76.90197024061935, 77.00484436271725, 77.08906327909818, 77.15462698976722, 77.20153549472042, 77.22978879395953, 77.23938688748305, 77.23032977528956, 77.20261745738497, 77.15624993376574, 77.09122720443168, 77.00754926938255, 76.9052161286175, 76.78422778213951, 76.64458422994554, 76.48628547203725, 76.30933150841607, 76.11372233907969, 75.89945796402733, 75.66653838325934, 75.4149635967793, 75.14473360458317, 74.85584840667292, 74.54830800304863, 74.22211239370799, 73.87726157865266, 73.51375555788435, 73.13159433140163, 72.73077789920376, 72.31130626128967, 71.87317941766264, 71.41639736831989, 70.94096011326477, 70.44686765249139, 69.93411998600354, 69.40271711380444, 68.85265903589152, 68.28394575225977, 67.69657726291405, 67.09055356785723, 66.46587466708101, 65.8225405605906, 65.16055124839193, 64.4799067304716, 63.78060700683961, 63.0626520774933, 62.32604194242639, 61.57077660165338, 60.79685605516376, 60.00428030295733, 59.19304934503464, 58.36316318140267, 57.51462181205281, 56.64742523698854, 55.76157345621117, 54.85706646971407, 53.93390427750525, 52.99208687958486, 52.031614275947746, 51.052486466592086, 50.054703451525626, 49.03826523074743, 48.00317180425077, 46.94942317203919, 45.87701933411422, 44.78596029047405, 43.676246041120294, 42.54787658604802, 41.40085192526486, 40.23517205877182, 39.050836986554756, 37.847846708626065, 36.62620122498626, 35.3859005356296, 34.12694464055336, 32.849333539769475, 31.55306723326966, 30.23814572105576, 28.904569003122162, 27.55233707947481, 26.181449950114043, 24.79190761504539, 23.383710074260918, 21.956857327751337, 20.511349375528567, 19.04718621759855, 17.564367853952405, 16.062894284593824, 14.542765509514794, 13.003981528719834, 11.446542342215565, 9.870447949994542, 8.275698352057589, 6.662293548410702, 5.030233539047941, 3.3795183239670337, 1.7101479031722988, 0.02212227666117883])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_03 'dromedaryLeft'
   */
  test('FirstDerivative_03: Quadratic TS Estimation applied to the dromedaryLeft', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, dromedaryLeft, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 192) // Theoretical value: 187, error: 2.67%
    testCurveAverage(curveMetrics, 48.546966357923225) // Theoretical value: 49.91674021692051, error: -2.74%
    testCurvePeak(curveMetrics, 73.75237759426831) // Theoretical value: 73.85240674945928, error: -0.14%
    testCurvePeakPosition(curveMetrics, 0.39267015706806285) // Theoretical value: 0.3763440860215054, error: 4.34%
    testCurve(curveMetrics, [0.5642033154382524, 0.5198466653168916, 0.48041853187805117, 0.450847431798171, 0.4311333650770708, 0.4089550400173092, 2.4769211721297335, 4.51531620416351, 6.524140136113762, 8.503392967987446, 10.453074699778707, 12.37318533148954, 14.26372486312129, 16.124693294672593, 17.9560906261433, 19.757916857534948, 21.530171988845332, 23.27285602007632, 24.98596895122604, 26.66951078229555, 28.323481513286765, 29.947881144196266, 31.542709675026394, 33.107967105775586, 34.6436534364437, 36.14976866703364, 37.62631279754318, 39.07328582797265, 40.490687758320846, 41.87851858858917, 43.23677831877686, 44.56546694888658, 45.86458447891347, 47.1341309088601, 48.37410623872897, 49.58451046851626, 50.76534359822315, 51.91660562785055, 53.03829655739715, 54.13041638686453, 55.19296511625123, 56.22594274555605, 57.229349274782535, 58.203184703929765, 59.147449032995844, 60.06214226197936, 60.94726439088572, 61.80281541971048, 62.628795348456414, 63.4252041771216, 64.1920419057061, 64.92930853421053, 65.63700406263531, 66.31512849098027, 66.96368181924296, 67.58266404742774, 68.17207517553099, 68.73191520355384, 69.26218413149815, 69.76288195936112, 70.23400868714563, 70.67556431484678, 71.08754884246986, 71.4699622700135, 71.82280459747398, 72.1460758248565, 72.43977595215873, 72.70390497937917, 72.93846290652289, 73.143449733582, 73.31886546056435, 73.4647100874657, 73.58098361428749, 73.66768604102677, 73.7248173676885, 73.75237759426831, 73.75036672076857, 73.71878474718957, 73.65763167352809, 73.5669074997885, 73.44661222596827, 73.29674585206746, 73.1173083780867, 72.90829980402503, 72.66972012988344, 72.4015693556644, 72.10384748136207, 71.7765545069798, 71.41969043251765, 71.0332552579758, 70.61724898335333, 70.1716716086509, 69.69652313386801, 69.19180355900525, 68.65751288406261, 68.0936511090407, 67.5002182339359, 66.87721425875297, 66.22463918348873, 65.54249300814575, 64.83077573272145, 64.08948735721918, 63.318627881631556, 62.51819730596913, 61.688195630223326, 60.828622854398304, 59.93947897849437, 59.0207640025089, 58.07247792644285, 57.0946207502953, 56.08719247407255, 55.05019309776831, 53.98362262138005, 52.88748104491378, 51.76176836836393, 50.606484591740085, 49.42162971503598, 48.20720373824747, 46.963206661379445, 45.68963848442971, 44.43824863254443, 43.20345145348051, 42.154034953204174, 41.62640186509815, 41.2484603809889, 41.19926562764372, 41.50067243620621, 42.00280547453956, 42.88200018203872, 43.960247801652656, 45.04159725756665, 46.118931536993315, 47.13712361626523, 48.09617349537238, 48.99608117431689, 49.83684665309868, 50.618469931720284, 51.34095101018834, 52.004289888500054, 52.608486566639115, 53.15354104461406, 53.63945332244219, 54.06622340011323, 54.43385127760979, 54.74233695495155, 54.991680432128994, 55.18188170914588, 55.312940786021954, 55.384857662723334, 55.39763233925548, 55.351264815629946, 55.245755091847684, 55.081103167920716, 54.857309043823776, 54.57437271955156, 54.23229419512247, 53.831073470547096, 53.37071054581436, 52.85120542090534, 52.27255809583689, 51.63476857061597, 50.93783684523169, 50.18176291968377, 49.366546793987894, 48.492188468123985, 47.55868794208813, 46.56604521590316, 45.514260289556105, 44.4033331630625, 43.23326383639602, 42.004052309557196, 40.71569858257294, 39.36820265542204, 37.96156452812795, 36.49578420065052, 34.970861673018106, 33.38679694523117, 31.74359001728064, 30.04124088917962, 28.279749560902104, 26.45911603246799, 24.579340303874943, 22.640422375133397, 20.64236224622323, 18.585159917144267, 16.46881538791726, 14.293328658515264, 12.058699728976904, 9.764928599261339, 7.412015269370016, 4.9999597393474176, 2.528762009149716])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_04 'dromedaryRight'
   */
  test('FirstDerivative_04: Quadratic TS Estimation applied to the dromedaryRight', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, dromedaryRight, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 191) // Theoretical value: 186, error: 2.69%
    testCurveAverage(curveMetrics, 48.95148225238274) // Theoretical value: 50.25793804487598, error: -2.60%
    testCurvePeak(curveMetrics, 71.66583903136465) // Theoretical value: 71.76586818655701, error: -0.14%
    testCurvePeakPosition(curveMetrics, 0.631578947368421) // Theoretical value: 0.6270270270270271, error: 0.73%
    testCurve(curveMetrics, [3.834274132635338, 3.7455608323955225, 3.666704565516935, 3.6075623653586684, 3.5681342319156863, 3.523777581794481, 6.079666865231164, 8.576413948507076, 11.014018831621529, 13.392481514574621, 15.711801997368617, 17.9719802800032, 20.173016362477643, 22.314910244789672, 24.397661926941844, 26.421271408933187, 28.385738690765884, 30.291063772437774, 32.137246653949404, 33.92428733529899, 35.65218581648861, 37.32094209752029, 38.93055617839106, 40.481028059099415, 41.97235773964781, 43.40454522003736, 44.77759050026539, 46.09149358033321, 47.346254460240964, 48.54187313998993, 49.678349619576736, 50.75568389900357, 51.773875978267036, 52.732925857374326, 53.632833536320376, 54.47359901510527, 55.25522229373003, 55.97770337219345, 56.64104225049832, 57.245238928643055, 57.790293406626304, 58.27620568444955, 58.702975762112224, 59.0706036396135, 59.379089316957476, 59.628432794137915, 59.81863407115942, 59.94969314802056, 60.02161002472153, 60.034384701261146, 59.98801717764022, 59.882507453861166, 59.717855529919156, 59.49406140581783, 59.21112508155879, 58.86904655713562, 58.4678258325542, 58.00746290781103, 57.48795778290807, 56.90931045784667, 56.27152093262022, 55.57458920723761, 54.81851528169378, 54.00329915598874, 53.12894083012472, 52.1954403040982, 51.2027975779116, 50.15101265156566, 49.04008552506087, 47.870016198393486, 46.69593169524109, 45.524949028379496, 44.55301927363363, 43.95815118807128, 43.5640093322667, 43.52046903837284, 43.80567547524067, 44.240573516107034, 45.19725496914216, 46.339317100966696, 47.497971905612395, 48.678805035320444, 49.830067064949375, 50.95175799449365, 52.043877823960486, 53.106426553348804, 54.13940418265574, 55.14281071188077, 56.11664614102712, 57.06091047009065, 57.975603699077894, 58.8607258279857, 59.71627685680915, 60.542256785553235, 61.33866561421786, 62.10550334280248, 62.84276997130934, 63.55046549973237, 64.22858992807696, 64.87714325634155, 65.49612548452566, 66.08553661262945, 66.64537664065173, 67.175645568596, 67.67634339645863, 68.14747012424081, 68.58902575194739, 69.00101027956754, 69.38342370710902, 69.7362660345714, 70.05953726195514, 70.35323738925734, 70.6173664164785, 70.8519243436213, 71.05691117068027, 71.23232689766144, 71.37817152456475, 71.49444505138553, 71.58114747812519, 71.63827880478348, 71.66583903136465, 71.6638281578694, 71.632246184287, 71.57109311062516, 71.48036893688548, 71.36007366306333, 71.21020728916771, 71.0307698151848, 70.82176124112328, 70.58318156698152, 70.31503079276024, 70.01730891845955, 69.69001594407669, 69.33315186961715, 68.9467166950736, 68.53071042044948, 68.08513304574915, 67.60998457096399, 67.10526499610413, 66.57097432116265, 66.00711254613472, 65.41367967103483, 64.79067569585033, 64.13810062058684, 63.455954445247194, 62.74423716981955, 62.00294879430935, 61.2320893187307, 60.43165874307028, 59.601657067323174, 58.74208429149162, 57.85294041558511, 56.934225439606465, 55.98593936353875, 55.008082187394564, 54.00065391116932, 52.96365453486335, 51.897084058476864, 50.800942482008196, 49.67522980546107, 48.519946028838234, 47.33509115213509, 46.120665175338985, 44.87666809847745, 43.60309992153259, 42.29996064449273, 40.96725026739644, 39.60496879020728, 38.213116212934764, 36.79169253559144, 35.340697758156125, 33.86013188065152, 32.34999490306856, 30.810286825395195, 29.2410076476485, 27.642157369817824, 26.01373599190734, 24.355743513921624, 22.66817993584999, 20.951045257693977, 19.204339479469297, 17.42806260116015, 15.622214622769206, 13.786795544295842, 11.92180536573673, 10.0272440871139, 8.103111708415696, 6.14940822961475, 4.1661336507420685, 2.1532879717826177, 0.11087119274955626])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_05 'Camel'
   */
  test('FirstDerivative_05: Quadratic TS Estimation applied to the Camel', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, camel, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 194) // Theoretical value: 191, error: 1.57%
    testCurveAverage(curveMetrics, 48.282248203060504) // Theoretical value: 49.100925882880986, error: -1.67%
    testCurvePeak(curveMetrics, 79.32977777981355) // Theoretical value: 79.57060560829436, error: -0.30%
    testCurvePeakPosition(curveMetrics, 0.2538860103626943) // Theoretical value: 0.23684210526315788, error: 7.20%
    testCurve(curveMetrics, [7.88709350912117, 7.775162274833061, 7.675667844354443, 7.601047021497319, 7.551299806256884, 7.495334189114947, 10.732282871270465, 13.89461073056817, 16.982317767007984, 19.99540398058845, 22.933869371312035, 25.79771393917534, 28.586937684182963, 31.301540606329127, 33.94152270561697, 36.506883982047725, 38.997624435617496, 41.413744066331304, 43.75524287418605, 46.02212085918093, 48.2143780213186, 50.3320143605968, 52.37502987701572, 54.34342457057888, 56.237198441279446, 58.05635148912468, 59.800883714111066, 61.47079511623733, 63.0660856955036, 64.58675545191628, 66.03280438546649, 67.40423249615992, 68.70103978399382, 69.92322624896853, 71.07079189108657, 72.14373671034515, 73.14206070674362, 74.06576388028584, 74.91484623096713, 75.68930775879262, 76.38914846375968, 77.01436834586487, 77.56496740511386, 78.04094564150427, 78.44230305503483, 78.76903964570869, 79.0211554135224, 79.19865035847751, 79.30152448057552, 79.32977777981355, 79.28341025619306, 79.16242190971583, 78.96681274037789, 78.6965827481816, 78.35173193312798, 77.93226029521387, 77.43816783444336, 76.86945455081468, 76.22612044432393, 75.50816551497698, 74.71558976277174, 73.84839318770625, 72.90657578978525, 71.89013756900292, 70.79907852536275, 69.63339865886445, 68.39309796950724, 67.07817645729234, 65.6886341222176, 64.2244709642849, 62.68568698349455, 61.07228217984243, 59.38425655333494, 57.62161010396497, 55.784342831742464, 53.872454736660615, 51.885945818712656, 49.82481607791446, 47.68906551425563, 45.478694127734954, 43.193701918360205, 40.83408888612104, 38.399855031027016, 35.89100035307308, 33.30752485226053, 30.64942852859501, 27.91671138206884, 25.10937341267818, 22.227414620432256, 19.270835005328763, 16.23963456736513, 13.133813306544482, 9.953371222865627, 6.698308316327342, 3.368624586927723, 0.09490647467683289, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2.8585818271091057, 6.095530509265387, 9.257858368563546, 12.345565404999206, 15.358651618585952, 18.297117009312785, 21.160961577169388, 23.950185322179266, 26.664788244322835, 29.30477034360669, 31.87013162004942, 34.36087207361419, 36.776991704324075, 39.11849051218374, 41.38536849717349, 43.57762565931071, 45.695261998587924, 47.738277515012726, 49.70667220857759, 51.6004460792751, 53.41959912711151, 55.16413135210085, 56.83404275423494, 58.42933333350422, 59.95000308991398, 61.396052023456235, 62.767480134155534, 64.0642874219915, 65.28647388696217, 66.43403952908497, 67.50698434833892, 68.50530834474073, 69.4290115182828, 70.27809386895902, 71.05255539678801, 71.75239610175859, 72.37761598385372, 72.92821504310727, 73.40419327949377, 73.80555069303054, 74.13228728370997, 74.38440305150814, 74.5618979964665, 74.66477211857429, 74.69302541781599, 74.64665789418459, 74.52566954770549, 74.33006037837052, 74.05983038618395, 73.71497957113657, 73.29550793320034, 72.80141547243605, 72.23270218880324, 71.58936808231309, 70.87141315297268, 70.07883740076826, 69.21164082571214, 68.26982342777461, 67.2533852069989, 66.1623261633515, 64.99664629685643, 63.75634560751044, 62.44142409528129, 61.05188176022445, 59.58771860227856, 58.04893462147396, 56.43552981782841, 54.74750419133488, 52.984857741979965, 51.14759046973819, 49.235702374642216, 47.24919345670173, 45.18806371591893, 43.052313152260126, 40.8419417657195, 38.55694955634607, 36.19733652411543, 33.76310266902581, 31.254247991062954, 28.67077249025246, 26.0126761665897, 23.27995902007683, 20.47262105067216, 17.590662258418206, 14.634082643317527, 11.602882205358128, 8.497060944539783, 5.316618860860217, 2.061555954331425])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_06 'Alps'
   */
  test('FirstDerivative_06: Quadratic TS Estimation applied to the Alps', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, alps, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 191) // Theoretical value: 187, error: 2.14%
    testCurveAverage(curveMetrics, 48.896163783558606) // Theoretical value: 49.984083689549834, error: -2.18%
    testCurvePeak(curveMetrics, 86.98493063585725) // Theoretical value: 87.16761571865061, error: -0.21%
    testCurvePeakPosition(curveMetrics, 0.5210526315789473) // Theoretical value: 0.5053763440860215, error: 3.10%
    testCurve(curveMetrics, [1.3167190504043962, 1.242428408178042, 1.1763922817526273, 1.1268651869345119, 1.093847123722699, 1.0567018026089467, 3.189526450967927, 5.272824004504467, 7.3065944632244175, 9.290837827127927, 11.225554096213296, 13.110743270481725, 14.94640534993082, 16.732540334562074, 18.469148224377477, 20.156229019376028, 21.793782719554798, 23.381809324915505, 24.920308835460432, 26.409281251188105, 27.848726572096307, 29.238644798186485, 30.5790359294597, 31.869899965918734, 33.11123690755696, 34.30304675437611, 35.44532950637955, 36.5380851635656, 37.58131372593277, 38.57501519348244, 39.51918956621673, 40.41383684413087, 41.2589570272269, 42.05455011550805, 42.800616108968576, 43.49715500761546, 44.14416681144236, 44.74165152044911, 45.28960913464125, 45.78803965401665, 46.2369430785725, 46.63631940831105, 46.98616864323128, 47.28649078333474, 47.53728582862007, 47.7385537790892, 47.89029463474068, 47.9925083955727, 48.045195061587705, 48.04835463278519, 48.00198710916648, 47.90609249072793, 47.760670777471134, 47.56572196939988, 47.321246066509914, 47.07844196114668, 46.82958455350041, 46.779628369578006, 47.09835427203862, 47.582174934018795, 48.376523526368004, 49.47933733441686, 50.76317666430012, 52.39267545564603, 54.20693216165017, 56.02315695822938, 57.83611911921895, 59.59439511301774, 61.29798493962186, 62.946888599029386, 64.54110609124317, 66.08063741626253, 67.56548257408944, 68.99564156471902, 70.37111438815528, 71.6919010443971, 72.95800153344382, 74.16941585529634, 75.32614400995543, 76.42818599741835, 77.47554181768967, 78.46821147076253, 79.40619495664396, 80.28949227532846, 81.11810342682229, 81.89202841111874, 82.61126722821797, 83.2758198781288, 83.88568636084138, 84.44086667636189, 84.94136082468603, 85.38716880581518, 85.7782906197522, 86.11472626649199, 86.3964757460401, 86.62353905839203, 86.7959162035486, 86.91360718151432, 86.97661199228193, 86.98493063585725, 86.93856311223735, 86.83750942142078, 86.68176956341429, 86.47134353820994, 86.20623134580998, 85.88643298622056, 85.5119484594318, 85.0827777654525, 84.5989209042776, 84.06037787590458, 83.46714868033955, 82.81923331758003, 82.11663178762785, 81.35934409048392, 80.54737022613455, 79.68071019459337, 78.75936399586888, 77.7833316299425, 76.75261309682449, 75.66720839650527, 74.52711752899368, 73.33234049429223, 72.08287729239447, 70.77872792330055, 69.41989238701368, 68.00637068352978, 66.53816281285148, 65.01526877499039, 63.4376885699223, 61.80542219766174, 60.11846965820412, 58.37683095155573, 56.58050607771659, 54.729495036677406, 52.82379782844336, 50.91483798462468, 49.00784623138236, 47.28561239279398, 45.90903801567215, 44.71348916038323, 43.826405520793486, 43.249849811574194, 42.83838886187529, 42.795609998554525, 42.95173235896209, 43.10180141708399, 43.2535422727327, 43.35575603356496, 43.40844269958282, 43.41160227078504, 43.36523474716182, 43.269340128719634, 43.12391841546081, 42.92896960739712, 42.68449370451032, 42.3904907067957, 42.04696061426576, 41.653903426921275, 41.211319144765866, 40.719207767787566, 40.177569295988, 39.586403729377444, 38.945711067942, 38.25549131168975, 37.51574446062602, 36.72647051474608, 35.88766947404726, 34.99934133851956, 34.06148610818197, 33.07410378303378, 32.037194363053246, 30.950757848263635, 29.814794238658806, 28.62930353423876, 27.394285734985246, 26.109740840920693, 24.775668852046564, 23.392069768351234, 21.958943589851884, 20.47629031651354, 18.944109948353997, 17.36240248538803, 15.731167927601945, 14.050406275010431, 12.320117527594448, 10.540301685345725, 8.710958748288533, 6.832088716423584, 4.903691589731778, 2.925767368215787, 0.8983160518951934])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_07 'ArtificialStroke'
   */
  test('FirstDerivative_07: Quadratic TS Estimation applied to the ArtificialStroke', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, artificialStroke, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 175) // Theoretical value: 176, error: -0.57%
    testCurveAverage(curveMetrics, 53.96632936403649) // Theoretical value: 53.717078581905405, error: 0.46%
    testCurvePeak(curveMetrics, 90.49785968693311) // Theoretical value: 90.61841383116625, error: -0.13%
    testCurvePeakPosition(curveMetrics, 0.5172413793103449) // Theoretical value: 0.5257142857142857, error: -1.61%
    testCurve(curveMetrics, [1.640090943206105, 3.576505284113429, 5.491599389917393, 7.385373260621877, 9.257826896221347, 11.108960296718212, 12.938773462114293, 14.747266392406525, 16.534439087599356, 18.30029154768637, 20.04482377267177, 21.768035762553552, 23.46992751733469, 25.15049903701306, 26.8097503215904, 28.447681371063926, 30.06429218543543, 31.659582764701156, 33.23355310886704, 34.786203217933114, 36.317533091892855, 37.827542730750835, 39.31623213450729, 40.7836013031606, 42.229650236714704, 43.65437893516146, 45.05778739850716, 46.43987562675124, 47.800643619893265, 49.14009137793322, 50.458218900870236, 51.75502618870296, 53.03051324143541, 54.284680059062154, 55.517526641590536, 56.729052989015585, 57.91925910133807, 59.08814497855623, 60.23571062067356, 61.361956027688805, 62.466881199600856, 63.550486136410484, 64.61277083811682, 65.6537353047234, 66.67337953622516, 67.6717035326239, 68.64870729392163, 69.60439082011688, 70.53875411121038, 71.45179716719942, 72.34351998808754, 73.21392257387237, 74.0630049245555, 74.89076704013674, 75.69720892061326, 76.4823305659896, 77.2461319762623, 77.98861315143273, 78.70977409150086, 79.40961479646589, 80.08813526632797, 80.74533550108966, 81.38121550074997, 81.99577526530426, 82.5890147947568, 83.16093408910776, 83.71153314835632, 84.24081197250399, 84.74877056154747, 85.23540891548672, 85.70072703432577, 86.14472491806254, 86.56740256669715, 86.9687599802277, 87.34879715865715, 87.7075141019827, 88.04491081020811, 88.36098728332887, 88.65574352134715, 88.92917952426495, 89.18129529207872, 89.41209082479007, 89.62156612240011, 89.80972118490658, 89.97655601230989, 90.12207060461435, 90.24626496181344, 90.34913908391, 90.43069297090429, 90.48914993653807, 90.49785968693311, 90.38201103998881, 90.06611809584561, 89.64117151462227, 89.09825296583195, 88.39100468629621, 87.61221235327903, 86.67499177852855, 85.56261249978971, 84.45023322104814, 83.33785394230514, 82.22547466356312, 81.11309538482078, 80.0007161060782, 78.88833682733585, 77.7759575485932, 76.66357826985023, 75.55119899110781, 74.43881971236527, 73.32644043362288, 72.21406115488018, 71.10168187613789, 69.98930259739551, 68.8769233186536, 67.76454403991058, 66.65216476116822, 65.53978548242634, 64.42740620368397, 63.31502692494119, 62.202647646198685, 61.09026836745626, 59.97788908871365, 58.86550980997107, 57.75313053122875, 56.64075125248624, 55.52837197374386, 54.41599269500156, 53.30361341625881, 52.19123413751653, 51.07885485877371, 49.96647558003093, 48.85409630128878, 47.74171702254664, 46.629337743804115, 45.51695846506156, 44.40457918631958, 43.29219990757714, 42.17982062883486, 41.06744135009207, 39.95506207135031, 38.84268279260745, 37.73030351386508, 36.617924235122686, 35.50554495637972, 34.39316567763727, 33.28078639889438, 32.168407120151954, 31.056027841409374, 29.943648562666993, 28.831269283924385, 27.71889000518209, 26.606510726440078, 25.494131447696773, 24.381752168954705, 23.269372890212253, 22.15699361146973, 21.044614332727235, 19.93223505398528, 18.81985577524287, 17.707476496500774, 16.595097217758294, 15.482717939015544, 14.370338660272907, 13.25795938153098, 12.145580102788045, 11.03320082404538, 9.920821545303909, 8.808442266561315, 7.6960629878191895, 6.583683709076084, 5.471304430334243, 4.358925151591265, 3.2465458728480456, 2.134166594105807, 1.0217873153637669])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_08 'cleanSimulatorDrive'
   */
  test('FirstDerivative_08: Quadratic TS Estimation applied to the cleanSimulator', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 182) // Theoretical value: 182, error: 0%
    testCurveAverage(curveMetrics, 51.49067444518076) // Theoretical value: 51.55427781937261, error: -0.12%
    testCurvePeak(curveMetrics, 77.23938688748305) // Theoretical value: 77.29859695091184, error: -0.077%
    testCurvePeakPosition(curveMetrics, 0.4972375690607735) // Theoretical value: 0.5027624309392266, error: -1.10%
    testCurve(curveMetrics, [1.6614595831922099, 3.3313709853196682, 4.9826271817314876, 6.615228172428601, 8.229173957412574, 9.824464536680678, 11.401099910234239, 12.959080078074171, 14.4984050401979, 16.01907479660894, 17.521089347303434, 19.00444869228316, 20.469152831549316, 21.91520176510091, 23.342595492938873, 24.751334015061712, 26.141417331466258, 27.51284544215974, 28.86561834713727, 30.19973604640244, 31.51519853995022, 32.81200582778534, 34.09015790990331, 35.34965478630822, 36.5904964570003, 37.812682921974584, 39.01621418123679, 40.20109023478202, 41.367311082613284, 42.514876724730705, 43.643787161133105, 44.754042391820974, 45.845642416794796, 46.91858723605165, 47.972876849596176, 49.00851125742528, 50.02549045953991, 51.02381445594153, 52.0034832466257, 52.964496831593486, 53.906855210851965, 54.830558384394095, 55.73560635222117, 56.62199911433188, 57.489736670727865, 58.33881902141205, 59.16924616638111, 59.981018105634845, 60.77413483917212, 61.548596366996335, 62.30440268910637, 63.041553805501636, 63.76004971618106, 64.45989042114775, 65.14107592039903, 65.80360621393368, 66.44748130175662, 67.072701183862, 67.67926586025618, 68.26717533093334, 68.83642959589751, 69.38702865514546, 69.91897250867896, 70.43226115649799, 70.92689459860293, 71.40287283499296, 71.86019586566687, 72.29886369062868, 72.71887630987553, 73.12023372340627, 73.50293593122424, 73.86698293332333, 74.2123747297114, 74.53911132038476, 74.84719270534342, 75.13661888458645, 75.407389858114, 75.65950562592937, 75.8929661880297, 76.1077715444141, 76.3039216950844, 76.48141664004173, 76.64025637928017, 76.78044091280651, 76.90197024061935, 77.00484436271725, 77.08906327909818, 77.15462698976722, 77.20153549472042, 77.22978879395953, 77.23938688748305, 77.23032977528956, 77.20261745738497, 77.15624993376574, 77.09122720443168, 77.00754926938255, 76.9052161286175, 76.78422778213951, 76.64458422994554, 76.48628547203725, 76.30933150841607, 76.11372233907969, 75.89945796402733, 75.66653838325934, 75.4149635967793, 75.14473360458317, 74.85584840667292, 74.54830800304863, 74.22211239370799, 73.87726157865266, 73.51375555788435, 73.13159433140163, 72.73077789920376, 72.31130626128967, 71.87317941766264, 71.41639736831989, 70.94096011326477, 70.44686765249139, 69.93411998600354, 69.40271711380444, 68.85265903589152, 68.28394575225977, 67.69657726291405, 67.09055356785723, 66.46587466708101, 65.8225405605906, 65.16055124839193, 64.4799067304716, 63.78060700683961, 63.0626520774933, 62.32604194242639, 61.57077660165338, 60.79685605516376, 60.00428030295733, 59.19304934503464, 58.36316318140267, 57.51462181205281, 56.64742523698854, 55.76157345621117, 54.85706646971407, 53.93390427750525, 52.99208687958486, 52.031614275947746, 51.052486466592086, 50.054703451525626, 49.03826523074743, 48.00317180425077, 46.94942317203919, 45.87701933411422, 44.78596029047405, 43.676246041120294, 42.54787658604802, 41.40085192526486, 40.23517205877182, 39.050836986554756, 37.847846708626065, 36.62620122498626, 35.3859005356296, 34.12694464055336, 32.849333539769475, 31.55306723326966, 30.23814572105576, 28.904569003122162, 27.55233707947481, 26.181449950114043, 24.79190761504539, 23.383710074260918, 21.956857327751337, 20.511349375528567, 19.04718621759855, 17.564367853952405, 16.062894284593824, 14.542765509514794, 13.003981528719834, 11.446542342215565, 9.870447949994542, 8.275698352057589, 6.662293548410702, 5.030233539047941, 3.3795183239670337, 1.7101479031722988, 0.02212227666117883])
  })
})

describe('Test behaviour of the TSQuadraticSeries with the basic curves for the second derivatives', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_01 'Basic Pyramid'
   */
  test('SecondDerivative_01: Quadratic TS Estimation applied to the Pyramid', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, pyramid, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 174) // Theoretical value: 174, error: 0%
    testCurveAverage(curveMetrics, 54.281133936366125) // Theoretical value: 54.31160053895574, error: -0.056%
    testCurvePeak(curveMetrics, 106.09704276806696) // Theoretical value: 108.33518183950437, error: -2.07%
    testCurvePeakPosition(curveMetrics, 0.5144508670520231) // Theoretical value: 0.5202312138728323, error: -1.11%
    testCurve(curveMetrics, [1.1756811061253005, 2.3729939635050936, 3.5703068208684425, 4.7676196782002, 5.964932535554804, 7.162245392914798, 8.359558250267892, 9.556871107622282, 10.75418396498993, 11.951496822332361, 13.148809679696127, 14.346122537038553, 15.543435394420056, 16.740748251804604, 17.938061109113363, 19.13537396644414, 20.332686823790656, 21.529999681184556, 22.72731253858431, 23.92462539593962, 25.121938253235818, 26.31925111060208, 27.516563967965286, 28.713876825318355, 29.91118968267146, 31.108502540027512, 32.305815397390916, 33.50312825472837, 34.70044111213819, 35.8977539695137, 37.09506682680042, 38.29237968416497, 39.48969254155705, 40.68700539886229, 41.88431825625386, 43.08163111364479, 44.27894397084075, 45.47625682831772, 46.67356968577003, 47.870882542931724, 49.06819540031327, 50.26550825774914, 51.46282111509211, 52.660133972486236, 53.85744682982257, 55.05475968723262, 56.25207254444026, 57.449385401831506, 58.646698259254066, 59.844011116551606, 61.04132397393354, 62.23863683131502, 63.43594968871581, 64.63326254604578, 65.83057540333196, 67.02788826070466, 68.22520111806176, 69.4225139753907, 70.61982683283351, 71.81713969010617, 73.01445254747213, 74.21176540493269, 75.40907826218606, 76.60639111956787, 77.8037039769176, 79.00101683432206, 80.1983296916462, 81.39564254900014, 82.59295540641969, 83.79026826368822, 84.98758112096337, 86.1848939784025, 87.38220683583276, 88.57951969312066, 89.77683255048694, 90.97414540786289, 92.17145826516938, 93.36877112251996, 94.56608397994532, 95.76339683744648, 96.9607096946831, 98.15802255184035, 99.35533540928253, 100.55264826671551, 101.7499611239017, 102.93973652475202, 104.08428718422192, 105.14234755324689, 105.90718868676979, 106.09704276806696, 106.07438416852511, 105.82787247301178, 104.90655074300224, 103.75971451863944, 102.52242881200624, 101.2399183641532, 99.94987045968413, 98.65982255510337, 97.36977465038069, 96.07972674577059, 94.7896788414003, 93.49963093668558, 92.2095830320363, 90.91953512754043, 89.62948722284082, 88.3394393181153, 87.04939141361865, 85.75934350920264, 84.4692956046024, 83.17924769985024, 81.889199795201, 80.59915189045392, 79.30910398599282, 78.01905608169058, 76.72900817699113, 75.43896027214979, 74.14891236775631, 72.85886446314387, 71.56881655854221, 70.27876865410344, 68.98872074920735, 67.69867284444616, 66.40862494019402, 65.11857703550666, 63.82852913085301, 62.538481226326724, 61.248433321655085, 59.95838541718913, 58.66833751264619, 57.378289607956596, 56.08824170344847, 54.798193798915776, 53.50814589393339, 52.21809798930175, 50.928050085067596, 49.63800218038373, 48.34795427594123, 47.05790637110601, 45.767858466357595, 44.47781056204967, 43.18776265768966, 41.897714752709405, 40.60766684789877, 39.31761894385455, 38.027571039008016, 36.73752313416139, 35.447475229872936, 34.157427325198626, 32.86737942053574, 31.57733151596232, 30.28728361149223, 28.99723570677346, 27.707187802350386, 26.417139897576945, 25.127091993142457, 23.837044088708915, 22.54699618387455, 21.256948279072628, 19.966900375011754, 18.67685247006849, 17.38680456506416, 16.096756660886413, 14.806708756778391, 13.51666085165953, 12.226612946860783, 10.936565042973186, 9.64651713788872, 8.356469232802784, 7.066421328930659, 5.776373424116421, 4.486325519044808, 3.1962776152425496, 1.906229710447269, 0.6161818056360393])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_02 'Parabola'
   */
  test('SecondDerivative_02: Quadratic TS Estimation applied to the parabola', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, parabola, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 183) // Theoretical value: 182, error: 0.55%
    testCurveAverage(curveMetrics, 51.244708196222575) // Theoretical value: 51.55427781937261, error: -0.60%
    testCurvePeak(curveMetrics, 77.25941636654596) // Theoretical value: 77.29859695091184, error: -0.051%
    testCurvePeakPosition(curveMetrics, 0.5) // Theoretical value: 0.5027624309392266, error: -0.55%
    testCurve(curveMetrics, [0.008648786302297151, 1.6972153941497887, 3.3671267962794658, 5.018382992676278, 6.650983983383729, 8.264929768367486, 9.860220347650706, 11.436855721166737, 12.994835889036667, 14.534160851140232, 16.054830607590752, 17.55684515821471, 19.04020450324513, 20.50490864252317, 21.95095757603095, 23.378351303918265, 24.787089825988183, 26.177173142481138, 27.54860125308286, 28.901374158050107, 30.235491857379856, 31.550954350915724, 32.84776163872004, 34.125913720867175, 35.38541059727417, 36.6262522679242, 37.84843873295165, 39.051969992219284, 40.236846045664485, 41.40306689355741, 42.55063253571504, 43.67954297210096, 44.78979820278002, 45.88139822775783, 46.95434304696329, 48.00863266052158, 49.044267068450466, 50.06124627050423, 51.05957026683936, 52.03923905766335, 53.00025264247068, 53.942611021803785, 54.86631419536722, 55.77136216322319, 56.657754925176775, 57.52549248166589, 58.37457483241856, 59.20500197738211, 60.01677391650405, 60.809890650228866, 61.58435217789554, 62.34015850005062, 63.07730961659087, 63.795805527004305, 64.49564623203793, 65.1768317314272, 65.83936202486011, 66.48323711276154, 67.10845699472777, 67.71502167126005, 68.30293114199509, 68.87218540670432, 69.42278446611793, 69.95472831969343, 70.46801696735525, 70.96265040966406, 71.4386286458764, 71.89595167655594, 72.33461950169502, 72.75463212076035, 73.15598953433866, 73.53869174220068, 73.90273874439569, 74.24813054067431, 74.57486713118126, 74.88294851631541, 75.17237469557676, 75.44314566904686, 75.695261436876, 75.92872199895635, 76.14352735555931, 76.33967750595798, 76.51717245078137, 76.6760121904909, 76.81619672371878, 76.93923557003112, 77.04142255569482, 77.12408687169813, 77.19038280080818, 77.23655908726727, 77.2542006735239, 77.25941636654596, 77.2542006735239, 77.23755088615496, 77.19200574472801, 77.12620571512936, 77.04408238064177, 76.94252654006056, 76.81998359304865, 76.68034004091123, 76.52204128291983, 76.34508731935252, 76.14947815001801, 75.93521377507885, 75.70229419417296, 75.45071940775998, 75.18048941564453, 74.89160421757762, 74.58406381389179, 74.25786820478993, 73.91301738955829, 73.54951136872559, 73.16735014254141, 72.76653370989555, 72.3470620723115, 71.90893522883091, 71.45215317916306, 70.9767159239992, 70.48262346356991, 69.96987579714794, 69.43847292451625, 68.88841484686421, 68.31970156332258, 67.73233307386023, 67.12630937863977, 66.50163047814348, 65.85829637173842, 65.19630705932249, 64.51566254142355, 63.816362817712104, 63.098407888246165, 62.361797753595155, 61.60653241269965, 60.83261186593817, 60.04003611372403, 59.22880515631668, 58.39891899229255, 57.550377622917864, 56.68318104813293, 55.79732926707071, 54.89282228050679, 53.969660088396175, 53.02784269084438, 52.0673700869252, 51.08824227732148, 50.090459262554745, 49.07402104177524, 48.03892761514503, 46.98517898279973, 45.912775145345854, 44.82171610137874, 43.71200185171017, 42.58363239731095, 41.43660773622044, 40.27092786990051, 39.08659279747193, 37.883602519323915, 36.66195703580702, 35.421656347063745, 34.16270045119538, 32.88508935060475, 31.588823044711567, 30.273901531796877, 28.940324813803176, 27.58809289049084, 26.21720576146069, 24.827663425748423, 23.419465885025872, 21.99261313894832, 20.547105186425544, 19.082942028297612, 17.600123665176902, 16.098650095288946, 14.578521320833337, 13.039737339624645, 11.48229815284919, 9.906203761049815, 8.311454162976574, 6.698049359337311, 5.065989350343107, 3.415274135064402, 1.7459037138607325, 0.05787808743137848])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_03 'dromedaryLeft'
   */
  test('SecondDerivative_03: Quadratic TS Estimation applied to the dromedaryLeft', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, dromedaryLeft, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 188) // Theoretical value: 187, error: 0.53%
    testCurveAverage(curveMetrics, 49.62543016613796) // Theoretical value: 49.91674021692051, error: -0.58%
    testCurvePeak(curveMetrics, 73.78486633753555) // Theoretical value: 73.85240674945928, error: -0.091%
    testCurvePeakPosition(curveMetrics, 0.37433155080213903) // Theoretical value: 0.3763440860215054, error: -0.53%
    testCurve(curveMetrics, [0.46563298184066426, 2.533599113949361, 4.571994145978189, 6.580818077934908, 8.56007090981399, 10.509752641594279, 12.429863273303631, 14.32040280495357, 16.18137123648684, 18.01276856796317, 19.814594799357643, 21.586849930679517, 23.329533961884497, 25.04264689306204, 26.726188724107764, 28.3801594550876, 30.004559086041407, 31.599387616842222, 33.16464504757893, 34.7003313782949, 36.20644660883586, 37.68299073934354, 39.12996376976969, 40.547365700213234, 41.93519653037643, 43.29345626058156, 44.62214489073175, 45.921262420706725, 47.19080885073994, 48.43078418052519, 49.64118841027465, 50.82202154005998, 51.973283569699085, 53.09497449920319, 54.187094328717244, 55.24964305805527, 56.282620687347276, 57.286027216651945, 58.259862645708026, 59.20412697474714, 60.11882020394576, 61.00394233270275, 61.859493361490856, 62.68547329028584, 63.4818821188941, 64.24871984754253, 64.98598647604936, 65.69368200439749, 66.37180643289261, 67.02035976093327, 67.63934198935328, 68.22875311735109, 68.78859314535015, 69.31886207337678, 69.81955990114946, 70.29068662894818, 70.73224225666127, 71.14422678420443, 71.526640211948, 71.87948253929109, 72.20275376663393, 72.49645389413871, 72.76058292107163, 72.99514084831287, 73.20046282088754, 73.37800766082222, 73.52228501289177, 73.63676457257331, 73.72257001553815, 73.77198320780877, 73.78486633753555, 73.78407780710819, 73.76739962284748, 73.71251564818073, 73.62235331241715, 73.50452229695937, 73.3558880522418, 73.1739863198463, 72.96497774594613, 72.72639807156574, 72.45824729755421, 72.16052542325036, 71.83323244867523, 71.47636837423593, 71.08993320009601, 70.67392692512462, 70.22834955024724, 69.75320107596418, 69.24848150083979, 68.71419082564407, 68.1503290511031, 67.5568961756698, 66.9338922003989, 66.28131712547636, 65.59917094988323, 64.88745367439805, 64.14616529904656, 63.37530582376817, 62.57487524769913, 61.74487357183223, 60.88530079637918, 59.99615692037143, 59.07744194423279, 58.12915586822908, 57.15129869220043, 56.14387041582661, 55.106871039594374, 54.04030056339649, 52.94415898654437, 51.818446310142406, 50.6631625337265, 49.47830765678975, 48.2638816800013, 47.01988460341778, 45.74631642610088, 44.44933779480118, 43.15638803066413, 41.967481884770244, 41.00723500593283, 40.76548502374432, 40.765332005566876, 40.98359226650442, 41.77623732241769, 42.85461953390174, 44.02577609377743, 45.15495314141137, 46.23228742040234, 47.250479499505275, 48.20952937952144, 49.109437057452965, 49.9502025363639, 50.73182581605889, 51.45430689369922, 52.11764577165569, 52.72184245098781, 53.26689692862347, 53.75280920529593, 54.17957928404178, 54.55213567781633, 54.8581570968465, 55.10257205748511, 55.29456730164299, 55.4143105236728, 55.45565086343533, 55.45990908900382, 55.438736200688055, 55.35844068567864, 55.194123906044005, 54.971000072995466, 54.692657119810264, 54.34777919206012, 53.9444293535996, 53.48406642936255, 52.964561304924956, 52.38591398020983, 51.74812445339575, 51.051192728364335, 50.29511880405576, 49.479902677400304, 48.60554435259057, 47.67204382467265, 46.67940109967351, 45.627616174220236, 44.51668904605267, 43.34661971975652, 42.11740819335657, 40.82905446591701, 39.481558539622725, 38.07492041128641, 36.60914008392468, 35.08421755675985, 33.500152829463616, 31.856945900886686, 30.15459677222173, 28.393105444360117, 26.572471917321042, 24.692696187182236, 22.753778258267722, 20.755718130691907, 18.69851580044716, 16.582171272436284, 14.406684541638935, 12.1720556116535, 9.878284482952902, 7.525371153759433, 5.113315622936847, 2.6421178926923865, 0.11177796260021837])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_04 'dromedaryRight'
   */
  test('SecondDerivative_04: Quadratic TS Estimation applied to the dromedaryRight', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, dromedaryRight, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 188) // Theoretical value: 186, error: 1.08%
    testCurveAverage(curveMetrics, 49.711154584527286) // Theoretical value: 50.25793804487598, error: -1.09%
    testCurvePeak(curveMetrics, 71.69832777460694) // Theoretical value: 71.76586818655701, error: -0.094%
    testCurvePeakPosition(curveMetrics, 0.6256684491978609) // Theoretical value: 0.6270270270270271, error: -0.22%
    testCurve(curveMetrics, [1.046744565235669, 2.3542603070388215, 3.6371334654344327, 6.19302274887913, 8.689769832146688, 11.12737471526815, 13.505837398210826, 15.825157880989533, 18.085336163658, 20.286372246134036, 22.42826612841836, 24.511017810583866, 26.534627292557186, 28.499094574437652, 30.404419656051637, 32.25060253758524, 34.03764321895336, 35.76554170013399, 37.43429798116709, 39.0439120620065, 40.5943839427467, 42.08571362328932, 43.517901103676394, 44.89094638391117, 46.20484946396928, 47.45961034388826, 48.65522902365498, 49.791705503189085, 50.86903978262659, 51.88723186194339, 52.84628174101317, 53.746189419956295, 54.58695489870264, 55.36857817737558, 56.09105925587006, 56.7543981341185, 57.35859481232312, 57.903649290220116, 58.38956156808658, 58.81633164580106, 59.188888039882094, 59.49490945892163, 59.73932441944744, 59.931319663649134, 60.05106288552423, 60.09240322540123, 60.096661450941575, 60.07548856259331, 59.995193046075926, 59.83087626795246, 59.60775243505762, 59.32940948182571, 58.98453155358061, 58.581181716111196, 58.120818791463236, 57.60131366667141, 57.02266634134999, 56.38487681630265, 55.68794509092403, 54.931871165296556, 54.11665503969617, 53.24229671365879, 52.30879618782254, 51.316153461591014, 50.26436853502979, 49.15344140882732, 47.98337208196443, 46.7614599871777, 45.497568380168076, 44.32645112142522, 43.338877193955895, 43.099454764121404, 43.07024199888228, 43.26040026901568, 44.05402044772116, 45.15019154633332, 46.350406263346514, 47.55464984734727, 48.735482977414264, 49.88674500662319, 51.00843593614893, 52.10055576597747, 53.163104495161704, 54.19608212458303, 55.19948865345892, 56.17332408280966, 57.11758841214514, 58.03228164075371, 58.91740376977813, 59.77295479889021, 60.598934727166196, 61.39534355593254, 62.16218128491914, 62.89944791311521, 63.607143441211846, 64.285267869971, 64.9338211982432, 65.55280342642384, 66.14221455432525, 66.70205458262217, 67.23232351048593, 67.73302133821008, 68.20414806583368, 68.64570369392499, 69.05768822143123, 69.44010164869454, 69.79294397659555, 70.11621520374445, 70.4099153310994, 70.6740443584669, 70.90860228505444, 71.11392425845163, 71.2914690977538, 71.43574644993939, 71.55022600958884, 71.63603145297455, 71.68544464489017, 71.69832777460694, 71.69753924420607, 71.68086105990437, 71.62597708525905, 71.53581474943907, 71.41798373407448, 71.26934948947644, 71.08744775735772, 70.87843918277406, 70.6398595084483, 70.37170873482798, 70.07398686043612, 69.74669388574537, 69.38982981148621, 69.00339463688786, 68.58738836219663, 68.14181098773643, 67.66666251268353, 67.16194293762592, 66.62765226341911, 66.06379048783838, 65.4703576127417, 64.84735363784178, 64.19477856232132, 63.51263238694001, 62.800915111923345, 62.05962673596297, 61.2887672608201, 60.488336684674096, 59.6583350089948, 58.79876223332192, 57.909618357503106, 56.99090338176707, 56.042617304941736, 55.06476012863065, 54.05733185375459, 53.02033247669674, 51.95376200017722, 50.85762042378464, 49.731907747143694, 48.57662397054136, 47.39176909427461, 46.17734311719525, 44.9333460405819, 43.659777863103955, 42.356638585918155, 41.02392820930493, 39.661646732349766, 38.269794154875804, 36.848370477143945, 35.39737569982443, 33.916809822662664, 32.40667284546393, 30.866964766536668, 29.297685589486232, 27.698835311803848, 26.070413933355766, 24.412421456137565, 22.72485787775421, 21.007723199129693, 19.261017421516677, 17.484740542588625, 15.67889256518117, 13.843473486187992, 11.978483307160033, 10.083922029225754, 8.159789650402608, 6.206086170688045, 4.222811592839678, 2.2099659137170855, 0.16754913468639276])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_05 'Camel'
   */
  test('SecondDerivative_05: Quadratic TS Estimation applied to the Camel', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, camel, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 193) // Theoretical value: 191, error: 1.05%
    testCurveAverage(curveMetrics, 48.53705797886644) // Theoretical value: 49.100925882880986, error: -1.15%
    testCurvePeak(curveMetrics, 79.40635893912096) // Theoretical value: 79.57060560829436, error: -0.21%
    testCurvePeakPosition(curveMetrics, 0.25) // Theoretical value: 0.23684210526315788, error: 5.56%
    testCurve(curveMetrics, [0.9965632171837507, 2.695876783015108, 4.357879937427612, 6.013664689943216, 7.638357432925776, 10.87530611509374, 14.037633974376448, 17.12534101081647, 20.138427224396985, 23.076892615126937, 25.94073718299338, 28.729960928003845, 31.44456385011872, 34.084545949446984, 36.64990722586402, 39.14064767942483, 41.55676731012332, 43.89826611800699, 46.165144102991306, 48.35740126512399, 50.475037604431726, 52.51805312079038, 54.48644781444108, 56.38022168511258, 58.19937473287352, 59.9439069579437, 61.613818360037754, 63.209108939341945, 64.7297786957546, 66.17582762920702, 67.54725573995876, 68.84406302787134, 70.06624949277648, 71.21381513487117, 72.28675995416197, 73.28508395057038, 74.20878712407082, 75.05786947482954, 75.83233100260968, 76.53217170752491, 77.15739158966738, 77.70799064895508, 78.19018728713846, 78.58843549978576, 78.90895368856977, 79.16417865742409, 79.33252632652241, 79.3951611633712, 79.40635893912096, 79.38565323336131, 79.30384547125647, 79.10983598411323, 78.83800630976108, 78.49937389660843, 78.07999242241415, 77.5811910781665, 77.01247779459172, 76.36914368821576, 75.65118875876341, 74.85861300656981, 73.99141643144779, 73.04959903369155, 72.03316081285487, 70.94210176911248, 69.77642190264737, 68.53612121342286, 67.22119970098302, 65.83165736608504, 64.36749420805043, 62.82871022741994, 61.21530542358315, 59.52727979713576, 57.76463334776925, 55.9273660755737, 54.01547798045068, 52.028969062495094, 49.967839321748045, 47.83208875817574, 45.62171737157812, 43.336725162059096, 40.977112129878925, 38.542878274885595, 36.03402359690399, 33.450548095973815, 30.792451772525876, 28.05973462593839, 25.252396656348672, 22.37043786430982, 19.41385824919303, 16.382657811170862, 13.276836550331671, 10.096394466779186, 6.841331560051815, 3.5116478306071235, 0.12288928339230795, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3.0016050708122206, 6.238553753413303, 9.400881612076184, 12.48858864888278, 15.501674862544453, 18.440140252668762, 21.30398482166698, 24.09320856569616, 26.807811487735755, 29.447793587869747, 32.0131548634138, 34.503895317939296, 36.92001494840629, 39.26151375546908, 41.52839174122171, 43.72064890299802, 45.83828524241855, 47.881300758816195, 49.84969545207069, 51.74346932379231, 53.56262237006911, 55.30715459647827, 56.97706599797013, 58.57235657736599, 60.093026333874704, 61.539075266972915, 62.91050337798045, 64.20731066604802, 65.4294971304453, 66.57706277298087, 67.65000759191363, 68.64833158906868, 69.57203476174776, 70.42111711241316, 71.19557864144221, 71.89541934534569, 72.52063922715628, 73.07123828718517, 73.55343492545697, 73.95168313792482, 74.27220132670593, 74.52742629521954, 74.69577396426375, 74.75840880088191, 74.76960657737266, 74.74890087149498, 74.6670931093868, 74.47308362222435, 74.20125394769511, 73.86262153468175, 73.44324006053671, 72.94443871562362, 72.37572543280234, 71.73239132652867, 71.01443639711084, 70.22186064332956, 69.35466407051712, 68.41284667198408, 67.39640844907315, 66.30534940840235, 65.13966953949756, 63.89936885141998, 62.5844473404127, 61.19490500385154, 59.7307418468168, 58.19195786352381, 56.578553061285085, 54.890527437157516, 53.12788098477564, 51.29061371371058, 49.37872561755361, 47.39221670137618, 45.33108696036692, 43.195336395454135, 40.9849650092352, 38.699972799884414, 36.340359768124216, 33.906125913944685, 31.39727123422081, 28.813795734430236, 26.1556994091882, 23.422982264171203, 20.615644295209876, 17.73368550196014, 14.77710588772106, 11.745905447839139, 8.640084189403575, 5.459642105647783, 2.204579196919765])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_06 'Alps'
   */
  test('SecondDerivative_06: Quadratic TS Estimation applied to the Alps', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, alps, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 187) // Theoretical value: 187, error: 0%
    testCurveAverage(curveMetrics, 49.96519958675002) // Theoretical value: 49.984083689549834, error: -0.038%
    testCurvePeak(curveMetrics, 87.04298040706325) // Theoretical value: 87.16761571865061, error: -0.14%
    testCurvePeakPosition(curveMetrics, 0.510752688172043) // Theoretical value: 0.5053763440860215, error: 1.06%
    testCurve(curveMetrics, [0.081089152264566, 1.1516287343400387, 3.284453382702088, 5.367750936243637, 7.401521394958576, 9.385764758864772, 11.32048102793742, 13.20567020220556, 15.041332281671181, 16.827467266313135, 18.56407515611543, 20.251155951079355, 21.888709651297432, 23.4767362566367, 25.015235767214484, 26.504208182926405, 27.9436535038177, 29.33357172992975, 30.673962861176875, 31.964826897690145, 33.206163839275106, 34.397973686110085, 35.54025643813682, 36.633012095246286, 37.676240657692716, 38.669942125215144, 39.61411649790486, 40.508763775898586, 41.35388395898481, 42.14947704725333, 42.89554304067857, 43.592081939353264, 44.239093743123654, 44.836578452219314, 45.384536066405815, 45.88296658574431, 46.33187001029148, 46.73124634004, 47.081095574982854, 47.3855449729081, 47.63427638930016, 47.831417081882115, 47.98214749898857, 48.07400036320837, 48.10148239031274, 48.102976672233346, 48.081329944101824, 47.99794535475333, 47.85406067546262, 47.66218593491968, 47.420300256136514, 47.128941283040845, 46.82024036319862, 46.69634126417179, 46.746911703968635, 46.87740317847279, 47.4775320032129, 48.77827300177381, 50.55343720100984, 52.36747789102377, 54.267101580444226, 56.12797211196655, 57.94093427299147, 59.69921026682567, 61.40280009331532, 63.05170375294607, 64.64592124502502, 66.185452569977, 67.6702977279295, 69.10045671850371, 70.47592954195837, 71.79671619814968, 73.06281668723807, 74.27423100900589, 75.43095916393929, 76.53300115115137, 77.58035697135747, 78.57302662459405, 79.51101011022398, 80.39430742948676, 81.22291858036775, 81.9968435648486, 82.71608238221499, 83.38063503185086, 83.9905015149227, 84.54568182978967, 85.04617597844941, 85.49198395981321, 85.88310577346638, 86.22409860081912, 86.50356949015267, 86.72607562194304, 86.8989470579342, 87.00573937531492, 87.04050895277717, 87.04298040706325, 87.02307594785508, 86.94054027555156, 86.78569256758735, 86.57705084179312, 86.31560368021033, 85.99263458060466, 85.61676361303495, 85.1875929193371, 84.70373605811449, 84.16519302961763, 83.57196383417268, 82.9240484713861, 82.22144694139669, 81.46415924440757, 80.65218537969363, 79.78552534832238, 78.86417914977633, 77.88814678378995, 76.85742825067649, 75.77202355021029, 74.63193268289872, 73.43715564807613, 72.18769244618483, 70.88354307680501, 69.52470754090517, 68.11118583762845, 66.64297796629623, 65.12008392878207, 63.54250372371398, 61.91023735167002, 60.22328481194026, 58.48164610532652, 56.68532123158357, 54.83431019033746, 52.92861298219718, 50.97500740323905, 48.98264866676888, 47.07587292945378, 45.22342952437701, 43.82995347855645, 43.011955043539544, 42.80609318542228, 42.748178675547884, 42.7922684836362, 43.00184475029681, 43.19466471989544, 43.34539513698546, 43.43724800141182, 43.46473002825361, 43.46622431027623, 43.44457758215303, 43.361192995162995, 43.217308313414506, 43.025433572705055, 42.78354789389197, 42.48594423492639, 42.14188754465304, 41.74883035895021, 41.30624607708086, 40.814134700046424, 40.27249622730045, 39.68133066042276, 39.04063799997637, 38.35041824296863, 37.61067139331108, 36.821397445805246, 35.982596405541685, 35.094268271017604, 34.156413039521794, 33.169030715008304, 32.13212129437829, 31.045684780754442, 29.909721170269684, 28.72423046547268, 27.48921266674271, 26.204667772464262, 24.8705957842152, 23.486996699795956, 22.053870521999848, 20.57121724737846, 19.039036880717887, 17.45732941768162, 15.826094858701715, 14.145333207160498, 12.41504445907421, 10.635228616552789, 8.80588568032484, 6.927015649133578, 4.9986185210013865, 3.0206942987368652, 0.9932429835140252])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_07 'ArtificialStroke'
   */
  test('SecondDerivative_07: Quadratic TS Estimation applied to the ArtificialStroke', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, artificialStroke, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 175) // Theoretical value: 176, error: -0.57%
    testCurveAverage(curveMetrics, 53.997037308904595) // Theoretical value: 53.717078581905405, error: 0.52%
    testCurvePeak(curveMetrics, 90.52365431174715) // Theoretical value: 90.61841383116625, error: -0.10%
    testCurvePeakPosition(curveMetrics, 0.5114942528735632) // Theoretical value: 0.5257142857142857, error: -2.70%
    testCurve(curveMetrics, [1.680954727167956, 3.617369068058798, 5.532463173855609, 7.4262370445666175, 9.298690680163844, 11.149824080672799, 12.979637246082543, 14.788130176328425, 16.575302871551052, 18.341155331628272, 20.085687556632493, 21.808899546475207, 23.510791301286197, 25.19136282096237, 26.850614105519227, 28.488545155035656, 30.105155969364354, 31.700446548664985, 33.27441689283948, 34.82706700183786, 36.3583968758297, 37.86840651471363, 39.357095918485214, 40.82446508710572, 42.27051402060151, 43.695242719129894, 45.09865118245561, 46.48073941071537, 47.8415074038368, 49.18095516189323, 50.49908268477125, 51.79588997263727, 53.07137702541337, 54.32554384302337, 55.55839042552336, 56.76991677293648, 57.96012288531624, 59.129008762513195, 60.27657440454428, 61.40281981175575, 62.507744983496366, 63.59134992031097, 64.65363462217906, 65.69459908862407, 66.71424332009285, 67.71256731654401, 68.68957107792129, 69.64525460412807, 70.57961789512149, 71.49266095124764, 72.38438377193168, 73.25478635773965, 74.10386870867637, 74.93163082398745, 75.7380727045259, 76.52319434991847, 77.28699576019633, 78.02947693547642, 78.75063787542993, 79.4504785803212, 80.12899905039372, 80.78619928491973, 81.42207928473178, 82.03663904932625, 82.62987857862845, 83.20179787311316, 83.75239693225623, 84.2816757564747, 84.78963434551846, 85.27627269934032, 85.7415908183286, 86.18558870191939, 86.60826635081858, 87.00962376420307, 87.38966094248144, 87.74837788587192, 88.08577459419436, 88.40185106729803, 88.69660730529392, 88.97004330823597, 89.22215907608586, 89.4529546086668, 89.66242990625021, 89.85058496885858, 90.01741979639114, 90.16355556411423, 90.28890543199697, 90.39027003543451, 90.47128958733583, 90.52365431174715, 90.52190284507485, 90.50940150149856, 90.41100157373097, 90.0799532833957, 89.49053961104313, 88.70644687111596, 87.69884362658907, 86.64889064227583, 85.55936600952583, 84.45023322108408, 83.33785394228045, 82.22547466357904, 81.11309538491913, 80.00071610613233, 78.88833682729398, 77.77595754849122, 76.6635782698308, 75.55119899107655, 74.43881971249755, 73.3264404336664, 72.21406115482614, 71.1016818761438, 69.98930259720669, 68.87692331857426, 67.76454404008375, 66.65216476125363, 65.53978548238973, 64.42740620366897, 63.31502692489167, 62.202647646105675, 61.09026836756183, 59.977889088796246, 58.865509809928476, 57.75313053132586, 56.6407512525536, 55.52837197373006, 54.41599269492591, 53.30361341626379, 52.1912341375061, 51.07885485885345, 49.96647558001199, 48.85409630145834, 47.74171702250932, 46.629337743536695, 45.5169584651691, 44.40457918631758, 43.29219990747971, 42.17982062898237, 41.06744135013359, 39.95506207120772, 38.842682792686894, 37.73030351384199, 36.617924234953435, 35.505544956731455, 34.39316567781249, 33.28078639875795, 32.16840712007133, 31.056027841611773, 29.943648562763848, 28.831269283795244, 27.71889000492416, 26.606510726478398, 25.494131447704703, 24.38175216900101, 23.2693728901922, 22.156993611423346, 21.04461433267844, 19.932235054230137, 18.819855775345992, 17.70747649660148, 16.595097217712755, 15.4827179387263, 14.370338660165192, 13.257959381619942, 12.145580102767342, 11.03320082426144, 9.920821545421909, 8.808442266327631, 7.696062988082367, 6.58368370915557, 5.471304430105896, 4.358925151560591, 3.2465458728193264, 2.1341665940798586, 1.0217873154009098])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_08 'cleanSimulatorDrive'
   */
  test('SecondDerivative_08: Quadratic TS Estimation applied to the cleanSimulator', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 183) // Theoretical value: 182, error: 0.55%
    testCurveAverage(curveMetrics, 51.244708196222575) // Theoretical value: 51.55427781937261, error: -0.60%
    testCurvePeak(curveMetrics, 77.25941636654596) // Theoretical value: 77.29859695091184, error: -0.051%
    testCurvePeakPosition(curveMetrics, 0.5) // Theoretical value: 0.5027624309392266, error: -0.55%
    testCurve(curveMetrics, [0.008648786302297151, 1.6972153941497887, 3.3671267962794658, 5.018382992676278, 6.650983983383729, 8.264929768367486, 9.860220347650706, 11.436855721166737, 12.994835889036667, 14.534160851140232, 16.054830607590752, 17.55684515821471, 19.04020450324513, 20.50490864252317, 21.95095757603095, 23.378351303918265, 24.787089825988183, 26.177173142481138, 27.54860125308286, 28.901374158050107, 30.235491857379856, 31.550954350915724, 32.84776163872004, 34.125913720867175, 35.38541059727417, 36.6262522679242, 37.84843873295165, 39.051969992219284, 40.236846045664485, 41.40306689355741, 42.55063253571504, 43.67954297210096, 44.78979820278002, 45.88139822775783, 46.95434304696329, 48.00863266052158, 49.044267068450466, 50.06124627050423, 51.05957026683936, 52.03923905766335, 53.00025264247068, 53.942611021803785, 54.86631419536722, 55.77136216322319, 56.657754925176775, 57.52549248166589, 58.37457483241856, 59.20500197738211, 60.01677391650405, 60.809890650228866, 61.58435217789554, 62.34015850005062, 63.07730961659087, 63.795805527004305, 64.49564623203793, 65.1768317314272, 65.83936202486011, 66.48323711276154, 67.10845699472777, 67.71502167126005, 68.30293114199509, 68.87218540670432, 69.42278446611793, 69.95472831969343, 70.46801696735525, 70.96265040966406, 71.4386286458764, 71.89595167655594, 72.33461950169502, 72.75463212076035, 73.15598953433866, 73.53869174220068, 73.90273874439569, 74.24813054067431, 74.57486713118126, 74.88294851631541, 75.17237469557676, 75.44314566904686, 75.695261436876, 75.92872199895635, 76.14352735555931, 76.33967750595798, 76.51717245078137, 76.6760121904909, 76.81619672371878, 76.93923557003112, 77.04142255569482, 77.12408687169813, 77.19038280080818, 77.23655908726727, 77.2542006735239, 77.25941636654596, 77.2542006735239, 77.23755088615496, 77.19200574472801, 77.12620571512936, 77.04408238064177, 76.94252654006056, 76.81998359304865, 76.68034004091123, 76.52204128291983, 76.34508731935252, 76.14947815001801, 75.93521377507885, 75.70229419417296, 75.45071940775998, 75.18048941564453, 74.89160421757762, 74.58406381389179, 74.25786820478993, 73.91301738955829, 73.54951136872559, 73.16735014254141, 72.76653370989555, 72.3470620723115, 71.90893522883091, 71.45215317916306, 70.9767159239992, 70.48262346356991, 69.96987579714794, 69.43847292451625, 68.88841484686421, 68.31970156332258, 67.73233307386023, 67.12630937863977, 66.50163047814348, 65.85829637173842, 65.19630705932249, 64.51566254142355, 63.816362817712104, 63.098407888246165, 62.361797753595155, 61.60653241269965, 60.83261186593817, 60.04003611372403, 59.22880515631668, 58.39891899229255, 57.550377622917864, 56.68318104813293, 55.79732926707071, 54.89282228050679, 53.969660088396175, 53.02784269084438, 52.0673700869252, 51.08824227732148, 50.090459262554745, 49.07402104177524, 48.03892761514503, 46.98517898279973, 45.912775145345854, 44.82171610137874, 43.71200185171017, 42.58363239731095, 41.43660773622044, 40.27092786990051, 39.08659279747193, 37.883602519323915, 36.66195703580702, 35.421656347063745, 34.16270045119538, 32.88508935060475, 31.588823044711567, 30.273901531796877, 28.940324813803176, 27.58809289049084, 26.21720576146069, 24.827663425748423, 23.419465885025872, 21.99261313894832, 20.547105186425544, 19.082942028297612, 17.600123665176902, 16.098650095288946, 14.578521320833337, 13.039737339624645, 11.48229815284919, 9.906203761049815, 8.311454162976574, 6.698049359337311, 5.065989350343107, 3.415274135064402, 1.7459037138607325, 0.05787808743137848])
  })
})

describe('Test behaviour of the TSQuadraticSeries with the basic curves for the first derivatives, with random noise', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_01 'Basic Pyramid'
   */
  test('RandomNoisyFirstDerivative_01: Quadratic TS Estimation applied to the Pyramid', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, pyramid, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 174) // Theoretical value: 174, error: 0%
    testCurveAverage(curveMetrics, 54.26501014526251) // Theoretical value: 54.31160053895574, error: -0.086%
    testCurvePeak(curveMetrics, 105.58822269466178) // Theoretical value: 108.33518183950437, error: -2.54%
    testCurvePeakPosition(curveMetrics, 0.5202312138728323) // Theoretical value: 0.5202312138728323, error: 0%
    testCurve(curveMetrics, [1.1747446798067944, 2.372221470956929, 3.568382166025569, 4.766231382841054, 5.966248929854421, 7.16442115620897, 8.363585392243907, 9.558739990850166, 10.754952627651894, 11.951531148509705, 13.145947483409214, 14.344724644134413, 15.544559378150664, 16.7412013946241, 17.94009496920004, 19.134729962022302, 20.330306257468436, 21.52546807044577, 22.726216807539984, 23.92424752635713, 25.118304687916197, 26.317609427646058, 27.514105112835992, 28.71221850658718, 29.911108771749497, 31.107622791976823, 32.304038867589334, 33.501274723261645, 34.70183069659451, 35.897497961579866, 37.09221639866493, 38.29072945791515, 39.492286959676, 40.68805717573288, 41.88744600117758, 43.084398467738865, 44.28468316790172, 45.473013728500604, 46.67867787261439, 47.87323339616321, 49.06378559995162, 50.25456900435657, 51.456635438061475, 52.66366566685458, 53.86445195965683, 55.05983689222198, 56.25642571294762, 57.44723798614085, 58.64870246899227, 59.83108412333708, 61.040461723712866, 62.2381562249829, 63.42786640896639, 64.61908629000116, 65.82727720000578, 67.02105561955281, 68.21332134825957, 69.42766609145505, 70.61730328346424, 71.81841417243928, 73.02045720472766, 74.2060100781788, 75.40580670864955, 76.60597888729565, 77.80331684588191, 78.9985894659822, 80.20252409818535, 81.40427048059132, 82.58525247567178, 83.78650075681045, 84.97398190907529, 86.16914920502151, 87.36840327605951, 88.5613070733819, 89.75452737937265, 90.95918937081919, 92.15293416387593, 93.35937742219103, 94.58280674560089, 95.7872663458659, 96.98703571881776, 98.18965079276059, 99.39032677403667, 100.58540748174363, 101.77508565527147, 102.9491473061955, 104.00935717602334, 104.83802795280678, 105.3558695794107, 105.58591112990219, 105.58822269466178, 105.27060833013579, 104.64003471918136, 103.70845816232591, 102.52870638189171, 101.25728905222722, 99.97517809324897, 98.67715775601017, 97.37601780588322, 96.08372992086164, 94.79067353460776, 93.5101791086172, 92.21191863218196, 90.92777452509132, 89.63327813045677, 88.3439993033244, 87.04125218795711, 85.74471758599492, 84.45285315832159, 83.16764140985178, 81.86677047220098, 80.58356370638838, 79.29309870216986, 78.00445826405654, 76.72831449905703, 75.42404159822918, 74.15262334925352, 72.86075800837693, 71.56755877966573, 70.29291994477886, 69.00169036124937, 67.71329931659737, 66.42335888167439, 65.13759641129536, 63.85017910762805, 62.54751268246541, 61.259434010694534, 59.95854400557255, 58.66636339368763, 57.36815962161842, 56.07375774054877, 54.78024894377748, 53.4872758574777, 52.20136803063397, 50.9116235645599, 49.630391213705806, 48.340543393741925, 47.052966589301874, 45.763892175849975, 44.47710995042915, 43.19719214583671, 41.906941817579735, 40.614289257873665, 39.32146107580709, 38.025826391139745, 36.73440421949172, 35.44070433155753, 34.15684569152454, 32.862348850767276, 31.57614822186858, 30.284255523532295, 28.993914862163606, 27.708344389827573, 26.4195603134756, 25.128256355054432, 23.839057456604124, 22.549326272038797, 21.25964888892598, 19.964661043092278, 18.67326308770184, 17.38393658377258, 16.095201533451373, 14.806253237620737, 13.517715871456417, 12.229159532818514, 10.938819492127934, 9.644752549123396, 8.356185752590775, 7.0665261578219685, 5.779579529094448, 4.485899699029062, 3.197158581237659, 1.9088794875212471, 0.6167517149356883])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_02 'Parabola'
   */
  test('RandomNoisyFirstDerivative_02: Quadratic TS Estimation applied to the parabola', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, parabola, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 182) // Theoretical value: 182, error: 0%
    testCurveAverage(curveMetrics, 51.48891426924898) // Theoretical value: 51.55427781937261, error: -0.13%
    testCurvePeak(curveMetrics, 77.21804737304865) // Theoretical value: 77.29859695091184, error: -0.10%
    testCurvePeakPosition(curveMetrics, 0.4972375690607735) // Theoretical value: 0.5027624309392266, error: -1.10%
    testCurve(curveMetrics, [1.6614804830374563, 3.331938518975612, 4.982179723072663, 6.614356209578364, 8.229471136515812, 9.819767885840335, 11.398674663067114, 12.962560564566418, 14.50154426473552, 16.02466011798409, 17.529800137286205, 19.00416643201414, 20.469667836886995, 21.91106846407542, 23.34582592407758, 24.758924921551, 26.152618458119875, 27.51545817899964, 28.86285708392389, 30.191880848977767, 31.51149068883825, 32.80876322434443, 34.08846980423752, 35.34789151897405, 36.585773453156946, 37.818457351978466, 39.02315222963021, 40.20375372917327, 41.3616328108199, 42.506501264479695, 43.64262964760258, 44.75409315535818, 45.842280407861814, 46.91871193471761, 47.966249488543774, 49.01189142776485, 50.03411781160329, 51.0242938380737, 52.00724108512084, 52.9640836657699, 53.9113708061323, 54.82941152859499, 55.733029825951576, 56.61716963811622, 57.47150790602085, 58.323914589010606, 59.16413901067556, 59.97848607782586, 60.77824128982304, 61.5542000888718, 62.30780333999431, 63.0370068166955, 63.762181981111254, 64.46468316012636, 65.13950067858023, 65.79968078128803, 66.43686801155069, 67.0565706378611, 67.66605823282848, 68.25281886297365, 68.83173702336367, 69.39310237349129, 69.91277103921306, 70.42975092906738, 70.93371084843886, 71.40061565463489, 71.8611762615943, 72.29633497334083, 72.7087696210059, 73.11964894160671, 73.50098378184052, 73.86255856661977, 74.19250942178536, 74.51991295138669, 74.83981426380404, 75.11777789058439, 75.38453577635369, 75.6392157723018, 75.87168555581847, 76.09587016599166, 76.30879756087784, 76.49096643267967, 76.67028658782752, 76.8103367550823, 76.91420668736765, 77.02485428874363, 77.10780295362638, 77.17321673652253, 77.20458308438089, 77.2152192979485, 77.21804737304865, 77.2117855112717, 77.18722503977145, 77.1487445925504, 77.0825500352845, 77.00738297966362, 76.90460287055257, 76.79235508977948, 76.65748909987809, 76.50194644724576, 76.32226541906357, 76.11483096800131, 75.89268984372089, 75.66403418851456, 75.41338905588569, 75.15119903226949, 74.8561492871313, 74.5544983092426, 74.22844995899791, 73.86205893403091, 73.49361886296248, 73.11591030560902, 72.71144626528886, 72.28715982174415, 71.8513156318622, 71.3976841572649, 70.92711919631722, 70.43228570143012, 69.92985004318807, 69.40327157068447, 68.84745487753588, 68.27703180433325, 67.70485092079953, 67.09918845529018, 66.47742694508484, 65.83925282841108, 65.18485923601375, 64.49649935757088, 63.800748221438845, 63.06929894900144, 62.32895410743463, 61.56313892525699, 60.788084684618745, 59.98692201547635, 59.16774859754252, 58.342085549046345, 57.494573562625106, 56.63563677871058, 55.75621844075032, 54.85699412798347, 53.93117920468137, 52.99609289975133, 52.03203685017108, 51.05871456932006, 50.06170265908564, 49.03853343052501, 48.00346577747419, 46.93709749710348, 45.865747730563044, 44.79043679045856, 43.67242200903233, 42.547027296870795, 41.406409763331425, 40.23351918733805, 39.04752037235272, 37.84952869478461, 36.628762576367606, 35.38726495141513, 34.131223250032264, 32.84932821885651, 31.551978088769715, 30.240630580617022, 28.898212766362192, 27.542027155581337, 26.178437238997702, 24.785799186957306, 23.38504716066906, 21.956642439793896, 20.512485048285683, 19.044459915508497, 17.559869801263034, 16.06369386795535, 14.541745322283845, 13.005489188884297, 11.45158723690156, 9.872843327918446, 8.275769061684883, 6.666138727318867, 5.029088609745514, 3.3752117229821295, 1.709498819080551, 0.021628176385235065])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_03 'dromedaryLeft'
   */
  test('RandomNoisyFirstDerivative_03: Quadratic TS Estimation applied to the dromedaryLeft', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, dromedaryLeft, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 193) // Theoretical value: 187, error: 3.21%
    testCurveAverage(curveMetrics, 48.295525203627555) // Theoretical value: 49.91674021692051, error: -3.25%
    testCurvePeak(curveMetrics, 73.75390275983327) // Theoretical value: 73.85240674945928, error: -0.13%
    testCurvePeakPosition(curveMetrics, 0.390625) // Theoretical value: 0.3763440860215054, error: 3.79%
    testCurve(curveMetrics, [0.5734816518990398, 0.5241088393006947, 0.4826179446616825, 0.4549041364288051, 0.4284323782940467, 0.4115754901197679, 2.4815899022249255, 4.51493358685534, 6.524808820924996, 8.50448161414423, 10.451959671786717, 12.374095856225237, 14.258049423530604, 16.12195473736723, 17.96440541735747, 19.76101771082962, 21.537459362732942, 23.291382481825437, 24.98479947419513, 26.669558165375967, 28.31716118618117, 29.95305891370506, 31.552706434249718, 33.12326455222447, 34.64661534497214, 36.1470459463534, 37.614388474845406, 39.06783960198251, 40.48681857175086, 41.87152030775927, 43.2327235601136, 44.56220061272433, 45.87221936386303, 47.14252086047596, 48.376411706297645, 49.57585973433089, 50.7595399332263, 51.911406024904046, 53.041191506642015, 54.126387537141596, 55.19402956767724, 56.21552661724124, 57.23144145128646, 58.21388864688758, 59.150100263977954, 60.070564859377, 60.94702635107083, 61.80856199988149, 62.626194756618254, 63.42792941267413, 64.18963591571293, 64.9106832043733, 65.624428962457, 66.31650645095726, 66.96653202439761, 67.5900513874257, 68.17651446109343, 68.73455943969059, 69.2487897589745, 69.77242496463575, 70.24318554367107, 70.6894074431909, 71.08451304142756, 71.45983677142854, 71.80245938446726, 72.1257878505312, 72.42878625962132, 72.70515976382012, 72.95373200237847, 73.13828683399962, 73.31181380785927, 73.4741805513074, 73.58091726990696, 73.66303278056958, 73.71671057223435, 73.75390275983327, 73.75070225512755, 73.71320906066225, 73.65012064064584, 73.55182185567259, 73.42636143108575, 73.2710879760651, 73.11114836506266, 72.88689711200067, 72.6527091237781, 72.38120842342812, 72.08538219343875, 71.78406126228904, 71.43206689558521, 71.05832837061548, 70.64430461054133, 70.1844663601387, 69.71640980822363, 69.21357902645235, 68.6725693148434, 68.08994803938901, 67.48867914382976, 66.86478729142937, 66.2020245527846, 65.53882413288778, 64.84283054190082, 64.08153162628983, 63.31978460758027, 62.5180876666773, 61.69271665074475, 60.84123511992045, 59.9490822135397, 59.031776273823986, 58.071859735131376, 57.08762533976244, 56.087182993783806, 55.047294270577844, 53.990437540554105, 52.89178008321589, 51.77453000242335, 50.62059952629001, 49.41810089134934, 48.19996530214554, 46.96437199622463, 45.68602837803253, 44.436320696107, 43.18678785684284, 42.16581835329747, 41.61343347514898, 41.251077429732135, 41.18836565045751, 41.49141499834603, 41.99312863609467, 42.87082167483371, 43.96862978267181, 45.03963114483004, 46.14366703022351, 47.14567489942594, 48.11432716272096, 49.00474826235429, 49.853398933740614, 50.634066675250125, 51.34171011108014, 52.01665894822084, 52.60141382918951, 53.13424077886044, 53.62301267053048, 54.03945039585403, 54.416753063725466, 54.73997810856912, 54.99117615970705, 55.184774348089086, 55.31184481401487, 55.38789340397493, 55.397839575809165, 55.36147873872994, 55.25773045788563, 55.097449759241094, 54.8566995043595, 54.56592565713217, 54.220522595266516, 53.83386178153527, 53.37444796411695, 52.85388932355803, 52.28517604456916, 51.635798351723714, 50.94220423163945, 50.19446720124556, 49.3664913530647, 48.50356133421181, 47.55593218750741, 46.56261507198653, 45.533725279721025, 44.409821203497444, 43.22332622454357, 41.98645253482424, 40.69917898658288, 39.372290801264654, 37.959748350663446, 36.49023264806817, 34.9737724158756, 33.387944635853614, 31.730254787191996, 30.049623239315622, 28.272384248750427, 26.46149196777111, 24.59552089575172, 22.645571699851956, 20.635956981380048, 18.595232870949616, 16.46377037992164, 14.287951086405684, 12.057566775850717, 9.762188419314384, 7.415316591308084, 5.003958338916931, 2.5326158393963283, 0.003038691245166092])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_04 'dromedaryRight'
   */
  test('RandomNoisyFirstDerivative_04: Quadratic TS Estimation applied to the dromedaryRight', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, dromedaryRight, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 191) // Theoretical value: 186, error: 2.69%
    testCurveAverage(curveMetrics, 48.95203259482341) // Theoretical value: 50.25793804487598, error: -2.60%
    testCurvePeak(curveMetrics, 71.64490788236598) // Theoretical value: 71.76586818655701, error: -0.17%
    testCurvePeakPosition(curveMetrics, 0.631578947368421) // Theoretical value: 0.6270270270270271, error: 0.73%
    testCurve(curveMetrics, [3.8380687926086434, 3.750653540453862, 3.6694947238710798, 3.6136161525407253, 3.5658965748555485, 3.5268006355739594, 6.087453563569395, 8.575051888247819, 11.017650519586898, 13.397192016986434, 15.710202981753389, 17.95968909980222, 20.168498862229498, 22.313016346938035, 24.4125224941014, 26.41673650875566, 28.392946746844363, 30.32079920647593, 32.13426189823977, 33.92505944896651, 35.639310540655906, 37.32675097918714, 38.95117688802483, 40.50014589890057, 41.971487164896544, 43.39549038905127, 44.769320335604256, 46.084465199881954, 47.34408248117835, 48.55078346437686, 49.667103281278436, 50.75633072760787, 51.78173473021498, 52.744937006647554, 53.637262745912395, 54.457023735658126, 55.26003310953662, 55.97369423190506, 56.65093831406903, 57.24562682986592, 57.790272183751796, 58.26900253421662, 58.697264300072824, 59.08481922976446, 59.38658872536274, 59.63642343991306, 59.817924786704864, 59.94677758760449, 60.00912885757289, 60.03577998029983, 59.9836815115531, 59.864581737670896, 59.70526785851801, 59.47200278534269, 59.2140197075809, 58.88046952057461, 58.47344723450598, 57.997403309137226, 57.48940212076613, 56.92631846732207, 56.29033887233927, 55.58367588178726, 54.81700682875921, 53.991745429153355, 53.108794268750074, 52.18447085764899, 51.1935645709441, 50.15909920885318, 49.0528168237041, 47.87298731010414, 46.70125393035767, 45.54554090200428, 44.5670319740207, 43.94405707513596, 43.60693820423059, 43.535937770031694, 43.81227228834126, 44.282184765699526, 45.202580902888336, 46.343739305138456, 47.48448062283869, 48.67039404310682, 49.829904564834415, 50.940081384422946, 52.02524985831799, 53.092096098833096, 54.12742777857944, 55.14947955299098, 56.129272918644375, 57.08503763526428, 57.99993652429827, 58.86658160867192, 59.72990438122912, 60.55959827556759, 61.35093354501405, 62.09967497049006, 62.83168625804984, 63.533858656478, 64.20299002838793, 64.87365275623381, 65.5101986952354, 66.08127220840427, 66.65089194242171, 67.17597974738607, 67.68285838507319, 68.15945454989026, 68.59618344768674, 69.01786554918591, 69.38813845876777, 69.7301970027496, 70.05716532761167, 70.35551392945305, 70.63117079894171, 70.85074833551603, 71.06395175234269, 71.25128070307464, 71.36833895360982, 71.47873506585708, 71.57413669933509, 71.62322020310336, 71.64490788236598, 71.6413378816069, 71.60833954980936, 71.56187946400487, 71.46267881949697, 71.36310848985937, 71.20727990612798, 71.01847009036925, 70.81938009480479, 70.59095698802882, 70.32633777197543, 70.02527510157037, 69.70440148906084, 69.35913841809612, 68.97139619162627, 68.54984559255843, 68.09329957575832, 67.6206890022786, 67.10017171040704, 66.5633580627652, 65.9860068109152, 65.38674824999428, 64.76219260785916, 64.11869178837549, 63.44380185203208, 62.7395903339939, 62.01054917614029, 61.23047666515105, 60.43347642492617, 59.601329582596, 58.747757708733275, 57.86221080633763, 56.939544811557965, 55.98549407027805, 54.99402761500362, 53.98615017168213, 52.96879818381743, 51.89105040668015, 50.79988598303838, 49.68110107696802, 48.519992577325226, 47.33120590913079, 46.12482896665155, 44.876550780120695, 43.605281979777416, 42.30038644233849, 40.97083661373726, 39.60222392789848, 38.219371576946855, 36.78483983413919, 35.329580831909624, 33.855874334659745, 32.34519355706402, 30.810689949890815, 29.242081252420178, 27.646986155876135, 26.011304972721263, 24.349106338818103, 22.667555113067777, 20.94800540997855, 19.206379447898797, 17.43555176310028, 15.623454861480894, 13.785501236015165, 11.927534724921344, 10.026391398267918, 8.098742734705382, 6.147284944458534, 4.1637556813575145, 2.1557333546926998, 0.11539620836614972])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_05 'Camel'
   */
  test('RandomNoisyFirstDerivative_05: Quadratic TS Estimation applied to the Camel', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, camel, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 194) // Theoretical value: 191, error: 1.57%
    testCurveAverage(curveMetrics, 48.28335073644728) // Theoretical value: 49.100925882880986, error: -1.67%
    testCurvePeak(curveMetrics, 79.34096200145837) // Theoretical value: 79.57060560829436, error: -0.29%
    testCurvePeakPosition(curveMetrics, 0.2538860103626943) // Theoretical value: 0.23684210526315788, error: 7.20%
    testCurve(curveMetrics, [7.890093813415618, 7.776386538224049, 7.679355415617396, 7.608748332221097, 7.549394364187723, 7.499321007209003, 10.741543085486043, 13.892738307218073, 16.981884170401923, 20.002661301354344, 22.93220620695582, 25.79322045181327, 28.580031689480016, 31.299002303301002, 33.96524352394918, 36.512812907395, 39.00753923575722, 41.458679277847196, 43.75012405368287, 46.022737331766805, 48.198425586045666, 50.34175262720006, 52.40109188985321, 54.36836546208417, 56.23627264686027, 58.045332309595324, 59.78710257525577, 61.460886706165994, 63.06461932466257, 64.59548148566721, 66.01888470927022, 67.40257191873914, 68.71071837240139, 69.9387648423041, 71.07623192793776, 72.12482705982532, 73.14742733833637, 74.05910160023782, 74.92761355336043, 75.69181404865174, 76.38885901446919, 77.00305809132867, 77.55842941049526, 78.05825312371455, 78.45108803817976, 78.77887161581828, 79.02090401884678, 79.19393580297873, 79.28432460519362, 79.34096200145837, 79.27874559699745, 79.13974757103216, 78.95070583874622, 78.66879218426342, 78.35556454830156, 77.94738039031968, 77.44848195372671, 76.86211542985382, 76.22545791568108, 75.53264639526658, 74.74089737575704, 73.85828887573919, 72.90757001619991, 71.87653108934737, 70.77146204141718, 69.61928913981671, 68.37947952558179, 67.0878048784655, 65.70582577220529, 64.22348624796933, 62.67663303056152, 61.0746483937538, 59.388252681914906, 57.61408194563222, 55.76868460903279, 53.900711681426216, 51.89184234559272, 49.82066833744666, 47.69225741682898, 45.46756785733538, 43.170287953788446, 40.836313003295004, 38.405655406428735, 35.88451832928013, 33.322183846320016, 30.645548014474926, 27.897172650122855, 25.108466478956814, 22.23203073982114, 19.262957579981872, 16.239656979811798, 13.142544795427483, 9.959442073070988, 6.710529986235372, 3.3753262446745396, 0.09098392350065865, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2.8565003206447557, 6.091546098878723, 9.259253105211968, 12.352617284611625, 15.358736952335306, 18.303582014329038, 21.162403816376496, 23.955207241775128, 26.66845528109903, 29.320331603952326, 31.86719764333671, 34.370275646749064, 36.750946398114564, 39.10143997704438, 41.411395884148476, 43.569540792379115, 45.68215054710697, 47.72496610381327, 49.71403161247132, 51.5951730708199, 53.42380533807798, 55.161168946008445, 56.82829243477197, 58.43722030613023, 59.98772136699803, 61.399298646037764, 62.80099031114146, 64.07654730478578, 65.31018973856453, 66.44274983397024, 67.53577269351581, 68.52160175457144, 69.43223390610694, 70.29368846902389, 71.04225563690628, 71.72800259319699, 72.356686264385, 72.89017633212713, 73.3828636880389, 73.80034309248009, 74.12994594004681, 74.38938278418738, 74.5603762991332, 74.67004210533926, 74.69386930947428, 74.6614610886111, 74.54295610989058, 74.35089480133672, 74.05955281614, 73.70405428506129, 73.27782592527393, 72.804648075233, 72.23729938337956, 71.58760406493582, 70.88786495113283, 70.0774402720335, 69.21865672942634, 68.28290826730682, 67.25242695308825, 66.17622668876015, 64.99542296007805, 63.752901987354875, 62.45727210586243, 61.060740180110685, 59.57418021877123, 58.03339832711225, 56.414403784118065, 54.74058261261658, 52.98218005793663, 51.14280900269162, 49.23777896233051, 47.2509927017457, 45.17063369932768, 43.055838207709826, 40.832294915618064, 38.55846521345762, 36.213250151582514, 33.765497942265426, 31.24227299646975, 28.684921557326277, 26.00985911890524, 23.275085746351067, 20.478802375487703, 17.590329559393865, 14.641071563451419, 11.608223669534254, 8.501762415480073, 5.327469894473268, 2.059869925750718])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_06 'Alps'
   */
  test('RandomNoisyFirstDerivative_06: Quadratic TS Estimation applied to the Alps', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, alps, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 191) // Theoretical value: 187, error: 2.14%
    testCurveAverage(curveMetrics, 48.896462239460575) // Theoretical value: 49.984083689549834, error: -2.18%
    testCurvePeak(curveMetrics, 86.99462456774488) // Theoretical value: 87.16761571865061, error: -0.20%
    testCurvePeakPosition(curveMetrics, 0.5210526315789473) // Theoretical value: 0.5053763440860215, error: 3.10%
    testCurve(curveMetrics, [1.3287816103943646, 1.2479047508621495, 1.1786718198465653, 1.132966489507492, 1.0913136562240684, 1.060449709638755, 3.196398371572081, 5.271778974707927, 7.311083956746794, 9.294041103720447, 11.225810413289382, 13.098916811890746, 14.943371716691972, 16.729981970824618, 18.481722412388986, 20.15299097577022, 21.79879769468273, 23.40310119024946, 24.91781002260663, 26.410153392994847, 27.83841776677415, 29.24117535952033, 30.595391287478158, 31.884805021876197, 33.11039387886043, 34.295259365583995, 35.43933451498434, 36.534726910768, 37.577100573449016, 38.58082841650783, 39.50960386827641, 40.41409372667024, 41.26547097333995, 42.06358322712599, 42.8044174067162, 43.48268394411802, 44.14796289976891, 44.740207150133, 45.29801178224675, 45.78738105254844, 46.23709907087989, 46.63073971896037, 46.981330597732125, 47.29794535294894, 47.54327700537204, 47.745133337906196, 47.88748494305629, 47.99063581412741, 48.035433831174586, 48.04798029720781, 47.99735512956343, 47.891116552847855, 47.74988017738748, 47.55438414527136, 47.324111239910096, 47.090980393195785, 46.845452380731935, 46.771334502530905, 47.091431337817674, 47.608821683582924, 48.378434499185126, 49.48936037995594, 50.7807670116112, 52.37617298258325, 54.18687911355125, 56.005457752389674, 57.82092277899677, 59.59644512591625, 61.31799362253648, 62.94402932502139, 64.52215328761591, 66.09259294380858, 67.56933867097506, 68.98696492403597, 70.36300754687338, 71.68837926974459, 72.95709116086715, 74.16342732495329, 75.32026621357005, 76.42074228626932, 77.46016946174436, 78.45975719946836, 79.40888218393943, 80.27221959608279, 81.0922416154016, 81.86151851010416, 82.59317190443605, 83.28411222271382, 83.90610214621834, 84.47405532636704, 84.97565728763561, 85.3982391858732, 85.80041267684287, 86.13753637823551, 86.42211285549038, 86.62743933925611, 86.7722943625854, 86.88907862168668, 86.94681101604603, 86.99462456774488, 86.97043512260215, 86.84838038753117, 86.68522822762432, 86.46688788804288, 86.20476489053377, 85.90026709068493, 85.53140120284392, 85.08280519854166, 84.59195258456067, 84.04856422843078, 83.47538778775528, 82.81604488871281, 82.12881760387884, 81.37308814127957, 80.5723948560501, 79.69821924656878, 78.75259618828123, 77.76963358914546, 76.75535179647036, 75.65856921314344, 74.49822573750451, 73.29974077505393, 72.05475074314172, 70.776918256226, 69.41210012054964, 68.00920043161123, 66.53719793278196, 65.00841883681936, 63.4353878700382, 61.81703091767808, 60.11464948429166, 58.3915324863199, 56.58770197845641, 54.74947811359736, 52.84573619985406, 50.933905513028776, 49.012186206527986, 47.29390003587261, 45.90418316979475, 44.698546013723956, 43.81018888028116, 43.23299203343876, 42.80120222322822, 42.78159778509129, 42.94662789494663, 43.10579021141587, 43.25753106182056, 43.35304392117233, 43.41020624760182, 43.40400638665271, 43.372195612224296, 43.27877618723783, 43.13589648675939, 42.927855136890784, 42.67729610413905, 42.3830395745584, 42.04926415510091, 41.65710737252826, 41.21381819783372, 40.72846669756096, 40.1779112294315, 39.59099749661375, 38.958142079754715, 38.2559966856482, 37.52457060788186, 36.72348162162639, 35.88391474276074, 35.014662987123074, 34.065907915355524, 33.066201830722804, 32.023170358827144, 30.937749363903023, 29.82665629539227, 28.6273488046222, 27.396230057012943, 26.11271270348442, 24.77683055453234, 23.386448751661362, 21.96464301659998, 20.46951997360304, 18.94785234991457, 17.372203946167986, 15.73727397938572, 14.043968673993362, 12.32767917450363, 10.537406475844307, 8.705834228896833, 6.831709237675653, 4.901773068088801, 2.92768178683707, 0.9036382511683598])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_07 'ArtificialStroke'
   */
  test('RandomNoisyFirstDerivative_07: Quadratic TS Estimation applied to the ArtificialStroke', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, artificialStroke, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 175) // Theoretical value: 176, error: -0.57%
    testCurveAverage(curveMetrics, 53.96417401041244) // Theoretical value: 53.717078581905405, error: 0.46%
    testCurvePeak(curveMetrics, 90.49442103721182) // Theoretical value: 90.61841383116625, error: -0.14%
    testCurvePeakPosition(curveMetrics, 0.5114942528735632) // Theoretical value: 0.5257142857142857, error: -2.70%
    testCurve(curveMetrics, [1.6442768448473553, 3.575706440835911, 5.4905549762574, 7.385699736446242, 9.256913615334243, 11.109273694119688, 12.930290146953151, 14.744342631351854, 16.53828863091899, 18.30499215654276, 20.051395725195526, 21.776908281161955, 23.46959570209052, 25.14947605365721, 26.805760449698756, 28.45129281354517, 30.074026244638144, 31.672259984201926, 33.23415671406163, 34.78255218024808, 36.30848407252921, 37.82291283364988, 39.31287917542057, 40.78218699060274, 42.225462987352344, 43.64815262607037, 45.06419177448164, 46.44835161309224, 47.80382965689587, 49.13342358559781, 50.44668392653412, 51.75467076975819, 53.02971046359045, 54.27970537652115, 55.517599840353455, 56.72174891246925, 57.92342043084393, 59.0979509999062, 60.236066030137266, 61.36642765977759, 62.4663891142847, 63.555572921388105, 64.61182991252659, 65.65057185238086, 66.66745468635187, 67.64992345310003, 68.63147788229668, 69.60117884488409, 70.53518985350767, 71.45631591086662, 72.35024850237542, 73.21750510178582, 74.0589814048486, 74.89313281094304, 75.70284403735235, 76.48104948681183, 77.24089291653117, 77.97593330958713, 78.69088337387163, 79.39404216056468, 80.07040574921743, 80.74024048394016, 81.3872515382478, 81.98945050288911, 82.5864134367854, 83.16804667751435, 83.70898450170542, 84.2420406033369, 84.74584951485545, 85.22296880027992, 85.70130098145319, 86.14254639861332, 86.56171799512055, 86.94463587750823, 87.32661311410743, 87.69955372204498, 88.02323685988563, 88.33366463109957, 88.63098091699959, 88.9029936303298, 89.16752528448781, 89.41748393467489, 89.63224008783408, 89.84369857002974, 90.01169833919991, 90.1364818077524, 90.2706915055033, 90.37124122507959, 90.453371760458, 90.49442103721182, 90.45827402160748, 90.3240051461498, 90.05184117887237, 89.60171582630531, 89.07956895078289, 88.4132549561053, 87.57331173584225, 86.61589719696511, 85.5628797979991, 84.46479717960511, 83.35893924910809, 82.23993130130384, 81.11827838383485, 80.0040827492809, 78.88908123073739, 77.78475996931454, 76.66552507338955, 75.55800529408222, 74.44191816040083, 73.33024558314345, 72.20741775224197, 71.08959369401344, 69.97567448005839, 68.8672594983106, 67.74599007567629, 66.63916934452428, 65.52648943681882, 64.41539160909947, 63.314445271260524, 62.19037450084437, 61.09342136664175, 59.97953435966588, 58.86437947066378, 57.76470553745219, 56.65133899126303, 55.54022211364175, 54.428042516800815, 53.319151539899394, 52.20905029532079, 51.08627307553738, 49.97558667485956, 48.85428274485302, 47.7402253162213, 46.621109408916155, 45.505214100475385, 44.39000353716739, 43.27532444669271, 42.1663758408213, 41.05411853444798, 39.94888155277893, 38.8366336504255, 37.726077483377836, 36.614746584990314, 35.5050887644653, 34.40082373924781, 33.28818707706348, 32.173791526519665, 31.05933069451656, 29.94227780808353, 28.828843500561916, 27.713604334553892, 26.60625194441171, 25.490150956980642, 24.380797620239107, 23.266993799204513, 22.154185668355723, 21.045335872282266, 19.933902754484436, 18.820955954866008, 17.70934272570119, 16.597110558369508, 15.485009239032138, 14.368655884820768, 13.254701159904073, 12.143533780974991, 11.031954233066458, 9.920545463082291, 8.808994765135651, 7.697815946602077, 6.58563514843199, 5.469990584863211, 4.358041955400353, 3.2466589092049105, 2.136445475801679, 1.0218864132356344])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_08 'cleanSimulatorDrive'
   */
  test('RandomNoisyFirstDerivative_08: Quadratic TS Estimation applied to the cleanSimulator', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 182) // Theoretical value: 182, error: 0%
    testCurveAverage(curveMetrics, 51.48891426924898) // Theoretical value: 51.55427781937261, error: -0.13%
    testCurvePeak(curveMetrics, 77.21804737304865) // Theoretical value: 77.29859695091184, error: -0.10%
    testCurvePeakPosition(curveMetrics, 0.4972375690607735) // Theoretical value: 0.5027624309392266, error: -1.10%
    testCurve(curveMetrics, [1.6614804830374563, 3.331938518975612, 4.982179723072663, 6.614356209578364, 8.229471136515812, 9.819767885840335, 11.398674663067114, 12.962560564566418, 14.50154426473552, 16.02466011798409, 17.529800137286205, 19.00416643201414, 20.469667836886995, 21.91106846407542, 23.34582592407758, 24.758924921551, 26.152618458119875, 27.51545817899964, 28.86285708392389, 30.191880848977767, 31.51149068883825, 32.80876322434443, 34.08846980423752, 35.34789151897405, 36.585773453156946, 37.818457351978466, 39.02315222963021, 40.20375372917327, 41.3616328108199, 42.506501264479695, 43.64262964760258, 44.75409315535818, 45.842280407861814, 46.91871193471761, 47.966249488543774, 49.01189142776485, 50.03411781160329, 51.0242938380737, 52.00724108512084, 52.9640836657699, 53.9113708061323, 54.82941152859499, 55.733029825951576, 56.61716963811622, 57.47150790602085, 58.323914589010606, 59.16413901067556, 59.97848607782586, 60.77824128982304, 61.5542000888718, 62.30780333999431, 63.0370068166955, 63.762181981111254, 64.46468316012636, 65.13950067858023, 65.79968078128803, 66.43686801155069, 67.0565706378611, 67.66605823282848, 68.25281886297365, 68.83173702336367, 69.39310237349129, 69.91277103921306, 70.42975092906738, 70.93371084843886, 71.40061565463489, 71.8611762615943, 72.29633497334083, 72.7087696210059, 73.11964894160671, 73.50098378184052, 73.86255856661977, 74.19250942178536, 74.51991295138669, 74.83981426380404, 75.11777789058439, 75.38453577635369, 75.6392157723018, 75.87168555581847, 76.09587016599166, 76.30879756087784, 76.49096643267967, 76.67028658782752, 76.8103367550823, 76.91420668736765, 77.02485428874363, 77.10780295362638, 77.17321673652253, 77.20458308438089, 77.2152192979485, 77.21804737304865, 77.2117855112717, 77.18722503977145, 77.1487445925504, 77.0825500352845, 77.00738297966362, 76.90460287055257, 76.79235508977948, 76.65748909987809, 76.50194644724576, 76.32226541906357, 76.11483096800131, 75.89268984372089, 75.66403418851456, 75.41338905588569, 75.15119903226949, 74.8561492871313, 74.5544983092426, 74.22844995899791, 73.86205893403091, 73.49361886296248, 73.11591030560902, 72.71144626528886, 72.28715982174415, 71.8513156318622, 71.3976841572649, 70.92711919631722, 70.43228570143012, 69.92985004318807, 69.40327157068447, 68.84745487753588, 68.27703180433325, 67.70485092079953, 67.09918845529018, 66.47742694508484, 65.83925282841108, 65.18485923601375, 64.49649935757088, 63.800748221438845, 63.06929894900144, 62.32895410743463, 61.56313892525699, 60.788084684618745, 59.98692201547635, 59.16774859754252, 58.342085549046345, 57.494573562625106, 56.63563677871058, 55.75621844075032, 54.85699412798347, 53.93117920468137, 52.99609289975133, 52.03203685017108, 51.05871456932006, 50.06170265908564, 49.03853343052501, 48.00346577747419, 46.93709749710348, 45.865747730563044, 44.79043679045856, 43.67242200903233, 42.547027296870795, 41.406409763331425, 40.23351918733805, 39.04752037235272, 37.84952869478461, 36.628762576367606, 35.38726495141513, 34.131223250032264, 32.84932821885651, 31.551978088769715, 30.240630580617022, 28.898212766362192, 27.542027155581337, 26.178437238997702, 24.785799186957306, 23.38504716066906, 21.956642439793896, 20.512485048285683, 19.044459915508497, 17.559869801263034, 16.06369386795535, 14.541745322283845, 13.005489188884297, 11.45158723690156, 9.872843327918446, 8.275769061684883, 6.666138727318867, 5.029088609745514, 3.3752117229821295, 1.709498819080551, 0.021628176385235065])
  })
})

describe('Test behaviour of the TSQuadraticSeries with the basic curves for the second derivatives, with random noise', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_01 'Basic Pyramid'
   */
  test('RandomNoisySecondDerivative_01: Quadratic TS Estimation applied to the Pyramid', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, pyramid, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 169) // Theoretical value: 174, error: -2.87%
    testCurveAverage(curveMetrics, 55.969648329068356) // Theoretical value: 54.31160053895574, error: 3.05%
    testCurvePeak(curveMetrics, 109.29840494396781) // Theoretical value: 108.33518183950437, error: 0.89%
    testCurvePeakPosition(curveMetrics, 0.5416666666666666) // Theoretical value: 0.5202312138728323, error: 4.12%
    testCurve(curveMetrics, [2.644206621643438, 4.974802726487773, 8.214480463422412, 12.203280076651573, 11.454451086186785, 11.394749533814863, 10.584039657128677, 8.30387912728742, 12.0276331278886, 13.243139100205575, 16.606002266452755, 17.50223224587542, 18.920641036248785, 22.038551265020978, 22.410313007286508, 19.981374842746618, 19.981374842746618, 21.90216287871345, 23.729521335132027, 28.739316576403496, 30.43759348016306, 30.605443787354602, 29.92320218265392, 32.72301701982792, 32.43764769613131, 33.25171475010849, 34.59778532866105, 36.395072026232796, 38.37554430423487, 40.7746438422851, 43.48542135875508, 40.95847976910138, 41.92678220548705, 41.635659942693096, 44.71997804732537, 42.208594509162246, 47.478261824724086, 47.81662325995881, 44.796414804860476, 46.77100168852016, 51.064437312091016, 55.908436626855035, 55.066398968258056, 57.5441378654552, 54.6627423180901, 56.048614163596795, 54.33575521919455, 57.80031153871177, 58.963086852886164, 60.311573670559156, 64.54740906088311, 66.17071114116555, 69.2135506579225, 69.0082640554339, 67.4640579116215, 70.70303818822103, 70.68281218568507, 71.44388352041372, 76.56422500375396, 77.18692721787588, 75.57185288798749, 77.23490505054983, 76.29899920387348, 79.24774132831293, 80.25602385507409, 82.88267720696403, 83.98314017450903, 82.74445795630865, 86.98343983265698, 85.84834626554334, 85.16345637502437, 87.9837171651927, 91.26992270398762, 93.36054133491555, 98.19068335695212, 99.53461908352494, 100.88548237084588, 100.49111369548856, 99.38194080271668, 100.04234621846541, 98.70147090377546, 99.01019198430635, 98.72135465747357, 97.0318108478655, 97.71211555529331, 100.17534356911546, 103.24478768179482, 108.58414697326589, 107.53720882229617, 108.9474410947316, 108.77856675890723, 109.29840494396781, 104.14695687301216, 97.66153695380703, 95.79872297896335, 95.5766113819328, 94.448245019253, 97.37199592387316, 95.25827139130267, 93.60460959789269, 92.5589856068396, 88.52126024978469, 89.11818194961326, 83.86777174603631, 80.79285732607167, 83.94159722938215, 83.0012186737433, 81.2374656756028, 80.96358038580169, 82.55363480612681, 82.55363480612681, 77.94717055996661, 77.22750156511808, 74.81949761777727, 74.17275288154738, 73.07066306968781, 77.25899485676834, 73.78909318643423, 71.22458976909466, 68.97727453764766, 67.70054844543024, 63.154888201206745, 58.880087262420474, 57.19823746803092, 55.774975246258656, 56.982504789612236, 55.15522912378175, 55.17880338330477, 52.5087011388312, 52.235142598965716, 51.22561739572282, 51.57482452479071, 53.71451033496295, 56.354389922273384, 53.53702482356644, 55.264376013120234, 51.6904918649855, 45.98996556667735, 43.437192610952735, 40.38204351391817, 36.50758428177676, 32.46008931661862, 37.17806175225843, 33.6118384153923, 32.74145564644719, 32.007544402305584, 33.117863243836766, 33.446092494860665, 32.89852879068901, 34.574117389924595, 31.0141391551645, 26.927285660070943, 21.844946715933673, 21.55497668463108, 18.411683659430132, 19.870893717785385, 19.264453711572553, 19.698714810347425, 20.65416356019339, 15.491000524487532, 14.11347622923987, 15.788906598707058, 13.938742798256385, 9.726831848172903, 12.77305586458198, 11.459859215691228, 9.503926915904557, 6.582812418493262, 4.339633155818496])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_02 'Parabola'
   */
  test('RandomNoisySecondDerivative_02: Quadratic TS Estimation applied to the parabola', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, parabola, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 183) // Theoretical value: 182, error: 0.55%
    testCurveAverage(curveMetrics, 51.3300965595719) // Theoretical value: 51.55427781937261, error: -0.43%
    testCurvePeak(curveMetrics, 82.76798840142176) // Theoretical value: 77.29859695091184, error: 7.08%
    testCurvePeakPosition(curveMetrics, 0.45054945054945056) // Theoretical value: 0.5027624309392266, error: -10.39%
    testCurve(curveMetrics, [1.1978075913540431, 5.203658279969, 3.8422214775091215, 2.5193519827759925, 3.808074644910082, 4.0195120686107355, 8.811939265883677, 11.506627039252184, 15.424057389379591, 19.590099501203603, 19.302540876801253, 19.560588751346486, 18.617464530556944, 16.688865687655284, 20.97430983371335, 22.190427314801305, 25.966853852970097, 26.997237745803293, 28.544718305118145, 31.65670433054526, 32.34513511200217, 30.059634436564444, 30.059634436564444, 32.03628421423933, 33.96910411634768, 39.04886498983568, 40.77050576859392, 40.91517492131098, 40.161293612944704, 43.024002662724286, 42.62085303450351, 43.35124695430554, 44.671301488328965, 46.26884475799511, 47.98438049998191, 50.3642906949403, 53.01718991422725, 50.63627273015038, 51.21384387594027, 50.87367948322384, 53.583721536721185, 50.92381892187505, 55.683303986657336, 55.85605105529819, 52.41891627237854, 53.70111473246202, 58.08625180625562, 62.2272571170172, 61.44249416592825, 63.022354772237705, 60.01770238632262, 60.378061274563194, 58.4943414505578, 61.29642261371824, 61.392254655193284, 63.35114099154411, 66.89353177239931, 67.94288501213543, 70.74310984629574, 70.07917689948587, 68.23448465906601, 70.00082301640434, 69.9618206097094, 70.01510232262413, 74.57942969527832, 73.92351915781802, 71.52355156749681, 72.02555657620363, 71.27837538841612, 72.96751131264239, 73.5812433877239, 75.0562174754793, 75.25507255946593, 73.07047474215975, 75.97611818839147, 74.11065582003054, 72.66621927577378, 74.5752211900812, 76.53495076354864, 77.6950365716079, 82.47692316163754, 82.60130156909975, 82.76798840142176, 81.30901911052845, 80.0243358151733, 78.84712098288237, 76.79931681375054, 74.95615760982508, 73.35790196325279, 70.79847517100283, 70.54803658398643, 72.19183008281001, 74.74068870822336, 80.27381490445032, 78.32124042769655, 80.24892846763774, 80.98953969298442, 82.74388391633461, 79.12815382674418, 73.43652147881207, 72.02140032075567, 73.00546122291684, 73.09573779146186, 77.40501878448146, 76.11309418634316, 76.08183829589066, 75.97829567152087, 72.58918938522059, 74.85550744735403, 70.02322146765292, 68.22546668198717, 71.36708570067225, 71.09832614365646, 70.2276322264025, 70.6033333380947, 73.43353399852997, 75.1542903824704, 71.20987325934504, 71.13202749776212, 70.1700642505229, 69.37405774270097, 69.17203697524842, 73.67415143654037, 70.76152239346865, 69.74422646328583, 68.12753659651966, 67.43291855882816, 63.17209801302823, 59.696368133144574, 58.57664485491886, 57.81448084366105, 59.166919385004334, 58.37281521712504, 58.66660120705818, 56.52879792148326, 56.8193087353238, 56.02077459168112, 57.13631904518317, 59.49890806966647, 62.19782763052346, 59.87288103011373, 61.75617675394585, 58.94929135779992, 53.544593833290556, 50.96833869741944, 48.346667089337494, 44.66692940635705, 41.477539783860905, 46.15952234431819, 42.80104264128392, 42.335747378376865, 41.525980229056266, 42.75516647219433, 43.37715945459493, 42.93319857317694, 44.597179413113764, 41.2317018924929, 37.18639567701987, 32.13672030551192, 31.888059871774104, 28.762116569315417, 30.227457945097527, 29.628935333843835, 29.977845850786405, 30.880476917008565, 25.746396727735153, 24.038070951309173, 25.727383234318193, 23.76017990823619, 19.39911243495636, 22.23731098217164, 20.68972101751111, 18.30800605856147, 15.36256092227245, 12.64689022018782, 7.530054864456048, 6.467130085104406, 4.50307533493002, 8.784289697111749, 6.654674984366279, 3.520167259583557, 5.783957006533882, 1.5757796116874556])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_03 'dromedaryLeft'
   */
  test('RandomNoisySecondDerivative_03: Quadratic TS Estimation applied to the dromedaryLeft', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, dromedaryLeft, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 190) // Theoretical value: 187, error: 1.60%
    testCurveAverage(curveMetrics, 49.18898909784091) // Theoretical value: 49.91674021692051, error: -1.46%
    testCurvePeak(curveMetrics, 78.648993444951) // Theoretical value: 73.85240674945928, error: 6.49%
    testCurvePeakPosition(curveMetrics, 0.4497354497354497) // Theoretical value: 0.3763440860215054, error: 19.50%
    testCurve(curveMetrics, [2.013603051534713, 0.16790168596699603, 3.5008902494217504, 1.826286309583963, 3.8789574659608945, 7.930825770465552, 6.8608027154631435, 5.918501356798696, 6.937579760051909, 8.117799076381162, 13.089810204411517, 16.326697255013496, 20.679427289180335, 25.162120408340332, 24.65780060008133, 25.282075956252445, 24.466012654547843, 22.674355115405483, 27.50604177541664, 28.73037228848975, 32.77754626980136, 34.12921188431919, 35.75430107949111, 38.931129175877636, 39.73765818699361, 37.7216115805612, 37.77748343806636, 39.79510509736322, 41.86117715418691, 47.0494778304988, 48.8347127048561, 49.04930401924163, 48.387192069304554, 51.22427639398577, 50.886417223707845, 51.62195459358304, 52.971542122208916, 54.512188679880765, 56.29206321980206, 58.62014390008632, 61.31194180615266, 58.85569252805492, 59.36065817870917, 58.94007979664116, 61.57277628203268, 58.82354713316845, 63.59200697610838, 63.666805236940746, 59.99454047526615, 61.05480842029429, 65.56904455018034, 69.34559817506184, 68.2458808320344, 69.72058140280271, 66.51465482102824, 66.91170991275982, 64.5579101555575, 67.25690001899247, 67.10640567794522, 68.99834771950633, 71.75098238070859, 72.82700588348399, 75.89389269570322, 74.35240963783185, 72.87717209645254, 73.92434177704806, 73.21318912469084, 73.45079732069476, 77.47954903913293, 76.3824028608164, 73.34943718560083, 73.60430089975804, 72.65943948232737, 74.24106195087494, 74.5624442521337, 75.00404115386283, 74.93790724489263, 72.19032177960545, 74.89372568623726, 72.21803438975451, 71.06186133312167, 72.02762232897777, 73.5908485988224, 74.08583276329591, 78.38113612251036, 78.648993444951, 78.1112810886933, 75.61299871016686, 74.02379125111871, 72.60003442038763, 69.77078504682133, 67.02689166112017, 64.63954647674282, 61.67127183864193, 60.806765910369435, 62.138108041782154, 63.97531101483514, 68.44907178447454, 66.07391689152563, 67.43489604351353, 67.75087159755799, 68.27170881191194, 63.74748561318721, 57.33238421278088, 55.857607754719936, 55.947081257487355, 55.212182276775145, 58.51305479194405, 56.4252607074099, 55.514151180915334, 54.426779881608326, 50.576958593334204, 51.307116774807795, 46.091154565708806, 43.3123745331583, 46.36259648130453, 45.516471102817405, 43.85343517196429, 43.575043846812086, 45.02893532903572, 45.33602963978548, 41.298778056764874, 41.524145174616734, 40.472555847877665, 40.96062002585289, 41.78831889587805, 47.64250062301517, 46.411843312332664, 48.11982219451495, 48.939876274938015, 48.51598506980905, 46.530573418463106, 44.84844285080791, 44.4881028385425, 44.92896127977964, 48.115260839846805, 49.301912686344096, 50.10684151701814, 49.220364676935795, 51.05293117506826, 51.68009706461493, 54.230225656214174, 57.37822620126493, 61.20664804561697, 59.95167284847016, 61.88085353988742, 61.429274577297214, 56.889462850280125, 55.11887885796929, 53.09764898951199, 50.73609929635309, 48.87828441675313, 53.675996152098314, 52.05001692148723, 51.89969070613344, 51.55218811741727, 53.43698422218431, 54.57545629434658, 54.353036423212515, 56.723597050663784, 54.04522058092728, 49.94605993853523, 45.43382157067722, 45.651989284421376, 42.55755534509784, 44.180157694974106, 43.605968776047504, 44.216619769307684, 45.30000742919505, 40.21212542709398, 38.613782530689214, 40.33366048657764, 38.313840020277915, 33.9922797494832, 36.54993676566783, 35.050951643537076, 32.46271412942973, 29.15144473411072, 25.99526910261993, 20.45022690535625, 18.988751263701786, 16.816890739402496, 20.16395340736794, 18.057865613212293, 14.824380460767316, 16.28178407425157, 11.515992508564137, 6.411687445050451, 4.050331632535608, 2.756131120375131])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_04 'dromedaryRight'
   */
  test('RandomNoisySecondDerivative_04: Quadratic TS Estimation applied to the dromedaryRight', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, dromedaryRight, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 188) // Theoretical value: 186, error: 1.08%
    testCurveAverage(curveMetrics, 49.835931237688655) // Theoretical value: 50.25793804487598, error: -0.84%
    testCurvePeak(curveMetrics, 75.9901151926984) // Theoretical value: 71.76586818655701, error: 5.89%
    testCurvePeakPosition(curveMetrics, 0.6737967914438503) // Theoretical value: 0.6270270270270271, error: 7.46%
    testCurve(curveMetrics, [4.402448634454445, 3.3295184176677965, 6.671109849605614, 5.053678692071331, 7.537553113779706, 11.807555649431368, 11.320051266533982, 10.77016770891634, 11.545013615025173, 13.936650986598185, 18.929970643540507, 22.51536987000007, 27.17361666860762, 31.82065955887841, 31.391383365748084, 32.18213152518854, 31.718779553871286, 30.000366743505474, 34.861295274768835, 36.154892894973926, 40.206315654975654, 41.508520517467744, 43.09403030235732, 46.25651134151866, 46.821276742112204, 44.63343817897128, 44.63343817897128, 46.52913959261828, 48.33179840367278, 53.28551546577263, 54.83994056228546, 54.75997679494138, 53.25267114094609, 56.507881521204155, 55.55155701946916, 55.55155701946916, 56.71449125268842, 57.71253704545638, 58.93457230110438, 60.41694763814868, 63.09100280000885, 59.99999862840734, 59.9189688895638, 58.86356882670043, 60.63578225710738, 57.43226449607845, 60.45006947541965, 59.85940047820226, 55.36377526922497, 55.327016345510415, 59.875516858358175, 62.90538969687612, 59.87512859850501, 60.3644941049007, 56.14809239759724, 56.06231270708504, 51.84250900742239, 53.72516164948303, 53.33008565523105, 53.72516164948303, 55.39982190857893, 55.757762438012264, 57.530773734279364, 54.994322355603316, 51.841077041288514, 51.72401082030757, 48.90145897864869, 48.75972732772795, 50.597060232305765, 49.16669323956084, 43.202674510188594, 43.07764088244083, 42.581274247043694, 43.556928616749445, 43.76874941434842, 45.690113753420206, 46.60826026613583, 45.26865390607729, 49.537043962922745, 48.33061805008076, 47.639563897284276, 50.2895100278614, 53.50010928790013, 55.45248570807334, 60.142916981828684, 61.374503286326, 62.60611050591285, 61.901290811251044, 60.78270774138037, 60.80308040936859, 58.98374471393464, 58.751124169825765, 57.89478646341344, 56.41469555211583, 56.67244357792089, 58.55685457824131, 61.70480411442588, 67.34437511906951, 66.35041094376678, 69.29440324081574, 70.14053714563951, 72.68689728436271, 69.96852886969255, 65.30175960486534, 64.2274366128392, 66.27181656435364, 66.31124599427713, 71.35182835269181, 71.09616176048979, 71.34806816228794, 71.57291453284392, 68.74269565691066, 71.52146954321437, 67.23706624229533, 66.10188746276177, 69.1524048359272, 69.46753353316845, 68.71801840700988, 70.2765446244459, 73.42044601246027, 75.07295541919544, 72.17635585685605, 72.36191054436847, 71.61355166024177, 71.31543403942408, 71.66867246484716, 75.9901151926984, 73.2222268664032, 72.8450796143605, 71.80522709686856, 71.2882223935706, 67.5471611712075, 64.38912356756927, 63.167439258508026, 62.9909403825563, 64.46953315987336, 64.27433102393444, 64.62796304205025, 62.586013260990384, 62.92945303851873, 62.48896841050855, 63.824128398701575, 66.40712136633206, 69.23584947205362, 66.9026509205094, 68.76677639673389, 66.3595185065881, 61.22618735011361, 58.62658376573424, 56.260500644709126, 52.606906002338874, 49.62776501084528, 54.16306897145458, 51.009013659786476, 50.57464953352026, 49.76390216510555, 51.01980255293343, 51.65375519888396, 51.213656625988634, 52.86699868607995, 49.46076919759075, 45.420873026710616, 40.37573347606059, 40.001578611718465, 36.837875050832956, 38.34317501877188, 37.77718970480933, 38.13100798435623, 38.489315781987045, 33.63110817777871, 31.327748763908325, 33.22636441145089, 31.0041131829816, 26.618742057015595, 29.14904901121205, 27.62141344702001, 25.040748631096285, 21.71264985346155, 18.702390714472553, 13.309383135417349, 12.00679075275568, 9.904176376238608, 13.685117855253095, 11.771245692834103, 8.280046168399688, 10.247531468777915, 5.82579521405334, 1.1837487080746645])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_05 'Camel'
   */
  test('RandomNoisySecondDerivative_05: Quadratic TS Estimation applied to the Camel', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, camel, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 195) // Theoretical value: 191, error: 2.09%
    testCurveAverage(curveMetrics, 48.18268919935807) // Theoretical value: 49.100925882880986, error: -1.87%
    testCurvePeak(curveMetrics, 82.25698449634274) // Theoretical value: 79.57060560829436, error: 3.38%
    testCurvePeakPosition(curveMetrics, 0.26804123711340205) // Theoretical value: 0.23684210526315788, error: 13.17%
    testCurve(curveMetrics, [1.259725458644825, 7.225290955471825, 6.525575691360677, 10.80484088564426, 9.3385413674606, 12.343208963182175, 17.176971345127765, 16.921102703138835, 17.137393952164878, 18.626008857793508, 21.60862453611206, 27.60926479805795, 31.727350114962046, 36.698498447338736, 42.22636257039973, 41.78781850131498, 43.267943079050355, 43.41298361665441, 41.973749399953775, 47.26861607353055, 48.909280765185116, 53.63384426266296, 55.374662808713445, 57.72281907134649, 60.79872084251011, 61.83259224107242, 60.31117019407066, 60.33224710846258, 62.5350946730008, 64.68785246005729, 69.97751023013716, 71.78435274334151, 71.92163505666787, 70.9435256701409, 74.03804814356407, 73.40812254161654, 73.67166580727103, 75.00683894067717, 76.14773195050658, 77.750468765807, 79.28310916887949, 82.02057540208071, 78.95902305217112, 78.98735458153095, 77.99735870653944, 79.89650010608308, 76.55812580757146, 79.72561648293345, 79.18955612292422, 74.58237034750303, 74.49570859909824, 79.10046445780412, 82.25698449634274, 79.01752528611866, 79.46967723970164, 75.07641610335507, 74.91745779207548, 70.3018558329153, 72.10861258225023, 71.68597763096962, 72.01468306460971, 73.51366593927801, 73.83966829067359, 75.34344297645983, 72.5854606159323, 69.19162197672046, 68.9527971123591, 65.48015068863037, 65.060284111262, 66.92048911899928, 64.95091303889944, 58.51670064705392, 58.0186784279172, 55.81514208692901, 53.47724208288671, 53.44776204176301, 51.3130241196573, 48.566812540903, 42.55552481505606, 42.85632965416547, 39.779206510531345, 34.972896249600865, 34.519373223992865, 33.831438687961615, 31.946770325917697, 33.47094285651925, 33.06024251160488, 29.233035167432554, 25.69482423332873, 20.29871001273612, 16.51194150445537, 10.404491436929725, 3.6128952234538794, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1.1871999981564936, 1.7577524106324738, 1.1440777962723079, 1.8309995490845132, 6.240439754429879, 10.406889757575659, 17.465656108518903, 19.234097421480747, 22.199885115228586, 26.78792167985158, 25.78352110474838, 29.881934378038217, 28.132462089748596, 29.303146666651326, 34.889496401754776, 35.90229503534326, 37.825541450185185, 41.998766410814724, 47.29207394297287, 51.85734547162124, 51.310261570818085, 52.77581405701207, 53.04055167861705, 55.131577894147256, 57.04242571280807, 63.308322659868196, 62.48496344321197, 64.72121639542543, 66.1607588397672, 65.33689909283015, 63.81589732549543, 62.33690992686957, 62.195117709292546, 62.565281675130336, 66.32271175556232, 67.605029169495, 68.70108575756247, 68.09173036297346, 69.91804946349073, 70.50119884823516, 73.1560277673853, 76.35087347128743, 80.23254297270827, 78.9327043761742, 80.93977239610618, 80.57024699558703, 76.16943605242781, 74.43965752923918, 72.47867770894717, 70.08148454586461, 68.11821348556131, 72.8076099505513, 70.99106012800013, 70.73838458501842, 70.38959317747351, 72.07484864277012, 73.0384973449902, 72.81765027133841, 74.7793663881776, 72.04111672169935, 67.65971098233956, 63.01204107481129, 62.887309433864175, 59.813415299212636, 61.27059097757707, 60.70959817172216, 61.08668084979284, 60.9544233775928, 56.217587690988836, 53.69066581428243, 55.54281314088139, 52.77064709414762, 48.26529491873072, 50.50268511862347, 48.55932475240021, 45.36432847832576, 42.01286400995942, 38.31204513325094, 32.40236260418378, 29.955868873890733, 27.580433113003224, 30.49417493175236, 27.602691909130805, 23.541378843209646, 24.849389954350137, 19.395937211186556, 13.971131612178413, 10.359367398570107, 9.53991951285774, 4.253212722129977, 3.051444203978884, 0.5669338522683005, 2.677563732957322])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_06 'Alps'
   */
  test('RandomNoisySecondDerivative_06: Quadratic TS Estimation applied to the Alps', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, alps, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 188) // Theoretical value: 187, error: 0.53%
    testCurveAverage(curveMetrics, 49.77271859897509) // Theoretical value: 49.984083689549834, error: -0.42%
    testCurvePeak(curveMetrics, 92.51660253308313) // Theoretical value: 87.16761571865061, error: 6.14%
    testCurvePeakPosition(curveMetrics, 0.5401069518716578) // Theoretical value: 0.5053763440860215, error: 6.87%
    testCurve(curveMetrics, [2.5676225630540936, 0.8698437182131562, 4.2860717443917045, 2.5360830593416415, 4.699506900082819, 8.697309666002116, 7.650155180895822, 6.70084323597956, 7.75567424512999, 8.834222637127102, 13.786839036105757, 16.95702122446884, 21.198643198310116, 25.470901639593293, 25.055833981961904, 25.479674671393326, 24.53163571033782, 22.6395331437485, 26.93277747113129, 28.180595613729395, 31.75602435910401, 32.70490153578642, 34.18158739053518, 37.266279815883934, 37.59649932692345, 34.90505809596514, 34.90505809596514, 36.466924782012576, 38.051710798550516, 42.863542718458774, 44.37515621308009, 44.167211926566104, 42.22991447988763, 45.70689618807901, 44.432133779925564, 44.256215330315115, 45.3793665109056, 46.21794592807714, 47.3458656422882, 48.75460325648045, 51.33832730412088, 48.22598114170655, 48.073104707002614, 46.97792441977536, 48.72137219664182, 45.51153872012068, 48.46992837700708, 47.85177638664569, 43.42545105139594, 43.41969106899847, 47.93324654266824, 50.88444790027789, 47.984137762217685, 48.50407068053205, 44.65481309346386, 44.84707053620501, 42.18788687180124, 44.96797527984298, 45.44804905520711, 46.95196230641427, 51.792786368608844, 53.51750742182241, 57.07930903211826, 57.467821568759604, 56.955766584188204, 60.716159922864506, 61.56907216592235, 62.763657787923094, 67.9420637000531, 68.8169784516483, 67.76712090851626, 69.53553573830266, 68.72803364110499, 71.95762008978292, 73.0226682810302, 75.64343750699794, 76.8481773970625, 75.39080410598132, 79.2619092608893, 77.86423760089576, 77.00042539895254, 79.51966481553539, 82.41975312278635, 84.0023430041455, 88.83259352521485, 89.56998324995415, 90.32600335368042, 89.39736432387488, 88.12832953352162, 87.5483226285354, 85.4234554644836, 84.07849015035265, 82.64096403932916, 80.37053575540043, 80.28805023650153, 81.90720112521268, 84.55629048606067, 90.06185444685475, 88.17121914139733, 90.05419968656767, 90.73553210932626, 92.51660253308313, 88.41636630679838, 82.65599909692284, 81.18160131795514, 81.76124866476172, 81.53388918956983, 85.73922012423085, 83.7770823895786, 83.18191919022692, 82.70705710459532, 79.10104334877093, 80.33325084214243, 75.41471170251961, 73.03494152234808, 76.08742043383361, 75.10449434846866, 73.6991968551686, 73.59793729695258, 75.31884881458387, 75.31884881458387, 70.79827063657531, 70.02213921441803, 67.53872395511996, 66.24193429229655, 65.17725115245781, 69.54345685907722, 65.40665999098618, 62.665203829656804, 59.39260771869829, 57.35128073945796, 52.605952696376754, 47.95456719215953, 45.397451218494766, 43.90665489763768, 44.203080747972145, 42.65843467806295, 42.3017340631318, 40.123518751727055, 40.462131040321495, 40.52298167621451, 42.41577610369062, 45.72841795580974, 49.38802648422438, 48.13232662512945, 50.07658858842531, 49.51704202955658, 44.91301139466596, 43.11707961195076, 41.05235080400951, 38.71901478604042, 36.856783236191184, 41.81575751022136, 40.28410406971206, 40.20488396986302, 39.82416861118753, 41.82391302619591, 43.10647173992998, 42.9114404110017, 45.40377931473702, 42.68375483664973, 39.00384798973567, 34.47580549112522, 35.01503400028393, 31.88617603161812, 33.547319528394084, 32.978418287341654, 34.15346089675524, 35.292951623148966, 30.08650622813756, 29.255839294445174, 30.9280443497617, 29.095096251895153, 24.929055652035338, 27.955354577221716, 26.546635921160217, 24.257326830585576, 21.360429550446536, 18.574609036354225, 13.386707733144615, 12.26881316299078, 10.259918755672183, 14.259027367806453, 12.26881316299078, 8.873169973026332, 10.954743154202976, 6.5171868137591105, 1.964715236157145])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_07 'ArtificialStroke'
   */
  test('RandomNoisySecondDerivative_07: Quadratic TS Estimation applied to the ArtificialStroke', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, artificialStroke, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 177) // Theoretical value: 176, error: 0.57%
    testCurveAverage(curveMetrics, 53.48879929572247) // Theoretical value: 53.717078581905405, error: -0.42%
    testCurvePeak(curveMetrics, 96.01005980716366) // Theoretical value: 90.61841383116625, error: 5.95%
    testCurvePeakPosition(curveMetrics, 0.4772727272727273) // Theoretical value: 0.5257142857142857, error: -9.21%
    testCurve(curveMetrics, [2.667980121600263, 1.048468550438376, 2.90706337638656, 7.0439403268914536, 5.885139573971495, 4.847519182645412, 5.931138108245851, 6.781921158138493, 11.766146435822431, 14.939938416536714, 19.24331668856417, 23.66015429645036, 23.1897757357223, 23.773080105846034, 22.946841751852887, 21.15897283918806, 25.967839812720555, 27.227756974106864, 31.28831446357737, 32.659607400960134, 34.34104889490808, 37.495376288046046, 38.389850069483856, 36.51309168513485, 36.57853083554805, 38.70559231524308, 40.84511546216679, 46.12741862028388, 48.01185435174286, 48.325578412392986, 47.95338957923244, 50.695189837774365, 50.45365027822031, 51.524033145704514, 52.91333450024053, 54.82405784688959, 56.82765202732024, 59.28798269656521, 62.012177179693154, 59.46851518189669, 60.404402934636906, 60.0775158715946, 62.97019258269543, 60.43716662157475, 65.49214263305286, 65.67791454512155, 62.388664100420215, 63.87836721675472, 68.29009145515718, 72.84128017352508, 71.8605123519346, 73.84358086386534, 70.81834968027275, 71.22108578367228, 69.41742708199692, 72.45762664260195, 72.69618473573827, 74.60613655542556, 78.39184918720395, 79.53726761798725, 82.44701461852259, 81.8508084215634, 79.9067906101242, 81.89687371008468, 81.83863833965123, 82.0576511408979, 86.7841081050567, 86.19687260018489, 83.76842293403334, 84.43566253940978, 83.65812392144176, 85.4147795019573, 86.17508989389103, 87.68792319924648, 87.96860172651073, 85.84871179380778, 88.7655935541142, 86.97711973902483, 85.54368695423179, 87.50297879291098, 89.575014896877, 90.71981723866011, 95.7077462675474, 95.83272211326654, 96.01005980716366, 94.55291149302818, 93.27008543019699, 92.12396160073948, 90.04585127584781, 88.17184261774814, 86.54978798052997, 83.91483226211173, 83.67707329450552, 85.08725626047391, 87.71106927892004, 92.92074461796568, 90.75513619931314, 91.96077911582559, 91.82494507045634, 92.50443400559942, 87.3389537444769, 80.83456296110477, 79.14963973163746, 78.97396304026469, 78.27517049823496, 81.3857384353168, 79.27483352012153, 78.18241220895823, 77.08487100720956, 73.16180259950755, 73.9600670356109, 68.85507670316747, 66.14738973844473, 69.23778406929917, 68.36511780864072, 66.74354260919787, 66.74354260919787, 68.61032457750467, 68.89591517506892, 64.31636702619436, 63.767773460309584, 61.68147117711097, 61.235662441753114, 60.19242953068264, 64.56295838160416, 61.37090583608777, 58.88746745362765, 56.933133107209784, 55.92769962431744, 51.41035528795703, 47.13483395210943, 45.798151042930996, 44.3936098454206, 45.798151042930996, 43.89578007909655, 44.29985168480363, 41.93018597280523, 41.91984890511135, 40.94021182932008, 41.69246366877404, 43.87594759645134, 46.63553954715813, 43.87304065433984, 45.81651466446917, 42.58797599055234, 36.98344595374036, 34.38957990348806, 31.565760604533722, 27.772828227460487, 24.36880988958579, 29.1597878173337, 25.70328255973775, 25.22232363276873, 24.41266781870165, 25.669245066344402, 26.368659223035273, 25.979779513589122, 27.839090595175588, 24.745681531633483, 20.388285691951772, 15.61985166725417, 15.561007304334138, 12.471420792690154, 14.000468335784502, 13.469924249560147, 14.219664877627963, 15.39825054330538, 10.125110612992732, 9.366685301210456, 11.058135471437176, 9.272151478029983, 5.31135417156413, 8.599795282193032, 7.46357249296843, 5.891963906903227, 2.7947261816536537, 1.047490681369442])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_08 'cleanSimulatorDrive'
   */
  test('RandomNoisySecondDerivative_08: Quadratic TS Estimation applied to the cleanSimulator', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 183) // Theoretical value: 182, error: 0.55%
    testCurveAverage(curveMetrics, 51.3300965595719) // Theoretical value: 51.55427781937261, error: -0.43%
    testCurvePeak(curveMetrics, 82.76798840142176) // Theoretical value: 77.29859695091184, error: 7.08%
    testCurvePeakPosition(curveMetrics, 0.45054945054945056) // Theoretical value: 0.5027624309392266, error: -10.39%
    testCurve(curveMetrics, [1.1978075913540431, 5.203658279969, 3.8422214775091215, 2.5193519827759925, 3.808074644910082, 4.0195120686107355, 8.811939265883677, 11.506627039252184, 15.424057389379591, 19.590099501203603, 19.302540876801253, 19.560588751346486, 18.617464530556944, 16.688865687655284, 20.97430983371335, 22.190427314801305, 25.966853852970097, 26.997237745803293, 28.544718305118145, 31.65670433054526, 32.34513511200217, 30.059634436564444, 30.059634436564444, 32.03628421423933, 33.96910411634768, 39.04886498983568, 40.77050576859392, 40.91517492131098, 40.161293612944704, 43.024002662724286, 42.62085303450351, 43.35124695430554, 44.671301488328965, 46.26884475799511, 47.98438049998191, 50.3642906949403, 53.01718991422725, 50.63627273015038, 51.21384387594027, 50.87367948322384, 53.583721536721185, 50.92381892187505, 55.683303986657336, 55.85605105529819, 52.41891627237854, 53.70111473246202, 58.08625180625562, 62.2272571170172, 61.44249416592825, 63.022354772237705, 60.01770238632262, 60.378061274563194, 58.4943414505578, 61.29642261371824, 61.392254655193284, 63.35114099154411, 66.89353177239931, 67.94288501213543, 70.74310984629574, 70.07917689948587, 68.23448465906601, 70.00082301640434, 69.9618206097094, 70.01510232262413, 74.57942969527832, 73.92351915781802, 71.52355156749681, 72.02555657620363, 71.27837538841612, 72.96751131264239, 73.5812433877239, 75.0562174754793, 75.25507255946593, 73.07047474215975, 75.97611818839147, 74.11065582003054, 72.66621927577378, 74.5752211900812, 76.53495076354864, 77.6950365716079, 82.47692316163754, 82.60130156909975, 82.76798840142176, 81.30901911052845, 80.0243358151733, 78.84712098288237, 76.79931681375054, 74.95615760982508, 73.35790196325279, 70.79847517100283, 70.54803658398643, 72.19183008281001, 74.74068870822336, 80.27381490445032, 78.32124042769655, 80.24892846763774, 80.98953969298442, 82.74388391633461, 79.12815382674418, 73.43652147881207, 72.02140032075567, 73.00546122291684, 73.09573779146186, 77.40501878448146, 76.11309418634316, 76.08183829589066, 75.97829567152087, 72.58918938522059, 74.85550744735403, 70.02322146765292, 68.22546668198717, 71.36708570067225, 71.09832614365646, 70.2276322264025, 70.6033333380947, 73.43353399852997, 75.1542903824704, 71.20987325934504, 71.13202749776212, 70.1700642505229, 69.37405774270097, 69.17203697524842, 73.67415143654037, 70.76152239346865, 69.74422646328583, 68.12753659651966, 67.43291855882816, 63.17209801302823, 59.696368133144574, 58.57664485491886, 57.81448084366105, 59.166919385004334, 58.37281521712504, 58.66660120705818, 56.52879792148326, 56.8193087353238, 56.02077459168112, 57.13631904518317, 59.49890806966647, 62.19782763052346, 59.87288103011373, 61.75617675394585, 58.94929135779992, 53.544593833290556, 50.96833869741944, 48.346667089337494, 44.66692940635705, 41.477539783860905, 46.15952234431819, 42.80104264128392, 42.335747378376865, 41.525980229056266, 42.75516647219433, 43.37715945459493, 42.93319857317694, 44.597179413113764, 41.2317018924929, 37.18639567701987, 32.13672030551192, 31.888059871774104, 28.762116569315417, 30.227457945097527, 29.628935333843835, 29.977845850786405, 30.880476917008565, 25.746396727735153, 24.038070951309173, 25.727383234318193, 23.76017990823619, 19.39911243495636, 22.23731098217164, 20.68972101751111, 18.30800605856147, 15.36256092227245, 12.64689022018782, 7.530054864456048, 6.467130085104406, 4.50307533493002, 8.784289697111749, 6.654674984366279, 3.520167259583557, 5.783957006533882, 1.5757796116874556])
  })
})

describe('Test behaviour of the TSQuadraticSeries with the basic curves for the first derivatives, with systematic noise', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_01 'Basic Pyramid'
   */
  test('SystematicNoisyFirstDerivative_01: Quadratic TS Estimation applied to the Pyramid', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, pyramid, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 174) // Theoretical value: 174, error: 0%
    testCurveAverage(curveMetrics, 54.25920827895892) // Theoretical value: 54.31160053895574, error: -0.096%
    testCurvePeak(curveMetrics, 105.67987962258088) // Theoretical value: 108.33518183950437, error: -2.45%
    testCurvePeakPosition(curveMetrics, 0.5202312138728323) // Theoretical value: 0.5202312138728323, error: 0%
    testCurve(curveMetrics, [1.15612710360843, 2.3781719590069272, 3.593789896096329, 4.77557779869976, 5.950810743471303, 7.1298495026883835, 8.357256224250664, 9.580170294371301, 10.790683258411473, 11.953419055586506, 13.119979417641208, 14.306453881888654, 15.550578554289714, 16.774611854696445, 17.985669533356862, 19.12218874876806, 20.295317411468393, 21.471700529594887, 22.743296827914033, 23.96739687091638, 25.182556727108814, 26.302262704109687, 27.46497158325552, 28.6472929998086, 29.933912490700703, 31.168270645019767, 32.373358873129895, 33.48035293011704, 34.63156657155245, 35.82314849922395, 37.12681513279324, 38.369144419122335, 39.56389063281239, 40.654312819325426, 41.798161559849945, 42.99926593110507, 44.31832011733937, 45.570018193224776, 46.75442239249499, 47.82833135604693, 48.964903914329994, 50.175470350095125, 51.5115529751615, 52.77080902753312, 53.94495415217712, 55.002608172054295, 56.13333506800969, 57.351674769085086, 58.7058438709275, 59.97000748672458, 61.13509234354786, 62.176283301524236, 63.30176622168962, 64.52787918807505, 65.89983150227971, 67.16920594591582, 68.32481660829313, 69.3523956028049, 70.47019737536945, 71.7040836070651, 73.09381913363137, 74.36840440510646, 75.51572206020019, 76.52864582025548, 77.6386285290491, 78.8802880260545, 80.28702019288914, 81.56760286429814, 82.70665615664325, 83.70489603770599, 84.80773899104753, 86.05697824986069, 87.47890426405486, 88.76680132348949, 89.89759025308712, 90.88114625515605, 91.97746200713075, 93.23384820463474, 94.67102288852723, 95.96599978268065, 97.08797709780077, 98.05739647260617, 99.1471850232142, 100.40999668420136, 101.86327376149912, 103.0951715531238, 104.12418309027387, 104.58198542532801, 105.0024877908215, 105.24737435972912, 105.67987962258088, 105.45970412861533, 104.58751091932805, 103.42243917492743, 102.25594382195271, 101.13242220401949, 100.08343639678252, 98.86934141885685, 97.47505644020507, 95.9435401616171, 94.58904592095608, 93.40032667238923, 92.33612723666903, 91.11244143179921, 89.72635139151073, 88.21120437104793, 86.86529802017333, 85.66823114075807, 84.5888180765554, 83.35554144474177, 81.97764634281687, 80.4788685804797, 79.14155011939303, 77.93644004060152, 76.84150891644309, 75.59864145768533, 74.22894129412119, 72.7465327899131, 71.41780221860914, 70.20668175526346, 69.09419975632986, 67.84174147062805, 66.47890965640673, 65.01419699934566, 63.69405431782724, 62.47749827078539, 61.34706620889588, 60.08484148357097, 58.72734617635548, 57.2818612087753, 55.97139166062048, 54.74846565392531, 53.59953983815382, 52.32794149651335, 50.97555097221685, 49.549525418210166, 48.24936372453979, 47.01943303706359, 45.85186623663587, 44.56996181831025, 43.22517858025684, 41.81718962763969, 40.527335788458245, 39.29000890251001, 38.10419263511797, 36.81099648885122, 35.47675502786433, 34.08485383707058, 32.805307852376586, 31.556725983979717, 30.356519033600733, 29.052031159390083, 27.72650637604049, 26.35251804650258, 25.08264892544804, 23.81959691063608, 22.608488837183415, 21.29737024494976, 19.98057367697058, 18.628762289326176, 17.351726445760434, 16.088680379427103, 14.847360844458251, 13.547514200011946, 12.2228294600596, 10.900730311299796, 9.623450841356615, 8.363360968043494, 7.103457191250584, 5.790270834120605, 4.476255702611169, 3.1690900231632924, 1.9014776776333093, 0.6381022879339469])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_02 'Parabola'
   */
  test('SystematicNoisyFirstDerivative_02: Quadratic TS Estimation applied to the parabola', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, parabola, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 183) // Theoretical value: 182, error: 0.55%
    testCurveAverage(curveMetrics, 51.2095152566973) // Theoretical value: 51.55427781937261, error: -0.67%
    testCurvePeak(curveMetrics, 77.35617236694199) // Theoretical value: 77.29859695091184, error: 0.074%
    testCurvePeakPosition(curveMetrics, 0.489010989010989) // Theoretical value: 0.5027624309392266, error: -2.74%
    testCurve(curveMetrics, [0.009442556844039274, 1.6953168657776558, 3.3127034960423307, 4.944169330761879, 6.591675187189397, 8.2471582152313, 9.865213161549129, 11.395891285750654, 12.909374637695828, 14.450899317656964, 16.009179014590014, 17.552635192043354, 19.04873154506933, 20.45199511510473, 21.85306285930902, 23.287833477105934, 24.767519887142758, 26.198418991516768, 27.575628807483824, 28.843543157034894, 30.112491709343317, 31.452151385115144, 32.841229621506535, 34.16727162977399, 35.421266784222276, 36.54900004557895, 37.69980261235324, 38.945937633810956, 40.24285162379233, 41.44170318909194, 42.60389070771824, 43.59203393500136, 44.63391702258779, 45.76828024545405, 46.97242409414995, 48.06071403179246, 49.1066548526339, 49.964408740964245, 50.905158909384156, 51.91980091044923, 53.029581714074496, 54.00941886022988, 54.93182398056498, 55.668332417794616, 56.499656838923514, 57.4004284711574, 58.41426804830498, 59.28572890188023, 60.086256353735514, 60.70669663766627, 61.418277080199026, 62.2101629275783, 63.12648309684389, 63.88885376397049, 64.56845632241041, 65.06579583903891, 65.66729423435964, 66.34900427971246, 67.16622685968778, 67.81716559654573, 68.37875051705481, 68.75414918619396, 69.24581437948018, 69.81695252755888, 70.53372210683763, 71.0703620576127, 71.51672728079693, 71.7711128500745, 72.15347873571872, 72.61400767111829, 73.22683576204733, 73.65088691795648, 73.98238661363888, 74.11745889121525, 74.38871290260956, 74.7401697103908, 75.24746563567032, 75.55879266553211, 75.77501365558885, 75.79318730961475, 75.95380363773685, 76.19672683239855, 76.59580753179429, 76.79388783130048, 76.89490531996182, 76.79829810527403, 76.84947830033704, 76.98311610516507, 77.27184982219194, 77.35617236694199, 77.3425609218601, 77.13279127819175, 77.0746381842718, 77.0989576864063, 77.27486132886408, 77.24564627245553, 77.11798046128843, 76.79832976047979, 76.62964571759636, 76.54416358229898, 76.6055998371931, 76.46230954784164, 76.22116393824717, 75.7934745410268, 75.5145009003109, 75.31873379284298, 75.2640653471762, 75.00616221901674, 74.65211135273242, 74.1177833375323, 73.72920373241705, 73.4226683180375, 73.25025785881428, 72.87720432143728, 72.41082270474953, 71.77118069951773, 71.27375421391156, 70.85596715788294, 70.56368232914252, 70.07543575025522, 69.49729799429204, 68.75366662698363, 68.14732001129448, 67.61826010991649, 67.2046696560426, 66.6008565099876, 65.91256285360329, 65.06524111993102, 64.34824152797701, 63.70937684654717, 63.1733047229472, 62.45258899815073, 61.652874020354574, 60.70590417835803, 59.87910630624292, 59.124771486017856, 58.46994916270798, 57.62815937565899, 56.71990175347105, 55.67565580226554, 54.739309558322475, 53.86691805190646, 53.0943410472524, 52.130691586964076, 51.114507827013156, 49.974495991655175, 48.919144218459095, 47.945479673848894, 47.04742080849907, 45.9633228096762, 44.836692240987844, 43.60242474652411, 42.42723403267661, 41.35259921150222, 40.32411618872253, 39.122831276078045, 37.88645499538792, 36.559389428870546, 35.28134819860077, 34.09082528213008, 32.916759874569465, 31.6249982174089, 30.2637960902197, 28.844434913090026, 27.47182293472008, 26.169141476227693, 24.853435040224824, 23.432887917708044, 21.969159995079025, 20.459339341959776, 18.991945663962724, 17.54888022235616, 16.113185162692815, 14.569041011054708, 12.986155457881551, 11.400641017970685, 9.830012318537683, 8.282432760610789, 6.705450225562146, 5.043391386959257, 3.352480932620267, 1.6747194132960885, 0.02094002915274018])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_03 'dromedaryLeft'
   */
  test('SystematicNoisyFirstDerivative_03: Quadratic TS Estimation applied to the dromedaryLeft', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, dromedaryLeft, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 192) // Theoretical value: 187, error: 2.67%
    testCurveAverage(curveMetrics, 48.548622462443745) // Theoretical value: 49.91674021692051, error: -2.74%
    testCurvePeak(curveMetrics, 73.884507183077) // Theoretical value: 73.85240674945928, error: 0.043%
    testCurvePeakPosition(curveMetrics, 0.39790575916230364) // Theoretical value: 0.3763440860215054, error: 5.73%
    testCurve(curveMetrics, [0.5832095482156712, 0.5101367083132589, 0.4573099433487089, 0.4366331957552303, 0.4218618515578241, 0.4098052892107704, 2.532747717159646, 4.554189672818517, 6.492478642525788, 8.450926074126391, 10.424118064058103, 12.400338744221502, 14.31467772836515, 16.11081458052626, 17.891691075213867, 19.700454762497408, 21.51231536529304, 23.316682030790222, 25.041974578354242, 26.640669405491636, 28.2431539997107, 29.881999689496052, 31.56065639442962, 33.17979081624489, 34.71451114057584, 36.123904437925916, 37.51995291248656, 38.998463433483685, 40.542258628737834, 41.97490528412224, 43.316047724179285, 44.51360458088989, 45.738105102853964, 47.049871445456645, 48.44205465315886, 49.6922097246546, 50.864164440519815, 51.85117890485788, 52.88926466046619, 54.03841287620007, 55.27434204887211, 56.34015355017738, 57.34481080777588, 58.1274756601873, 58.980063272015, 59.964293764710476, 61.0412378563347, 61.92989294293761, 62.74937117643997, 63.34121904103591, 64.01283031233648, 64.82851561955661, 65.7427665036955, 66.45465143234757, 67.09482683997834, 67.49098772437748, 67.99000104727367, 68.62954078624543, 69.37869797948495, 69.91223960412066, 70.36493822255686, 70.58209178065721, 70.9038139345108, 71.36736926477771, 71.94869664239634, 72.2997474293494, 72.57131310852526, 72.61001206445297, 72.75426897404955, 73.04200105515267, 73.45073306238228, 73.62075667059972, 73.71197120000018, 73.5686843421747, 73.53871246451608, 73.65368720532301, 73.884507183077, 73.87526732787043, 73.78691249698241, 73.4647503668149, 73.25916662614488, 73.20244499335799, 73.25250930030165, 73.06327940116171, 72.79389701331701, 72.29766590141534, 71.91631261990416, 71.68202026650297, 71.55473941405444, 71.18479289047326, 70.73215989218683, 70.06741007096332, 69.51015044579428, 69.0972388166488, 68.79119752433765, 68.23980779580523, 67.60675094985442, 66.77398287545932, 66.04068010381438, 65.45497887757193, 64.9619193406119, 64.22721519494922, 63.415250221267655, 62.41738431490227, 61.5107585495734, 60.749055495112955, 60.063093631737836, 59.1448984057772, 58.157467093786096, 56.99914621622811, 55.92896767020858, 54.979789156942026, 54.103298987187415, 52.99726351034689, 51.834552785615685, 50.518335314768564, 49.285962789403285, 48.1486809930514, 47.05123232803115, 45.79224730642669, 44.468605941095575, 43.240066797421846, 42.206608433776026, 41.64127942228773, 41.4387161744817, 41.45603850063709, 41.6947470763238, 42.065108119624945, 42.88426515812533, 43.871223261524804, 45.070431222615426, 46.21438864402644, 47.200179167646475, 48.044320955706574, 48.86542577636149, 49.74939347638483, 50.6553704625322, 51.456838938516924, 52.062749068208845, 52.54767389945931, 53.027977005397474, 53.55215984861222, 54.11331988116663, 54.56393516642324, 54.79992482127085, 54.917450029407775, 55.05504030544117, 55.23039948886164, 55.44070174933953, 55.528931332906524, 55.40582406264242, 55.16269574822528, 54.95149141206824, 54.78411239713797, 54.63308574374388, 54.36331999942477, 53.87738010413247, 53.28362424626487, 52.72351688778127, 52.20995602883438, 51.69659398708495, 51.0531005623834, 50.217819154324616, 49.28239679997003, 48.371726508852845, 47.51158740026497, 46.632846157081175, 45.60817697314903, 44.429630719632, 43.15359821441915, 41.87220892371104, 40.67242396274102, 39.42352265200283, 38.045448538273206, 36.49678025909668, 34.89355545420375, 33.264807833260505, 31.686357705559146, 30.094573917308708, 28.332363146485818, 26.444836892048357, 24.52399007882775, 22.54859992285924, 20.62043660998586, 18.646036844091242, 16.511883664640777, 14.259762179881534, 12.005168367666329, 9.720063650272749, 7.460694179026291, 5.0838708340969845, 2.5389702607938602])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_04 'dromedaryRight'
   */
  test('SystematicNoisyFirstDerivative_04: Quadratic TS Estimation applied to the dromedaryRight', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, dromedaryRight, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 191) // Theoretical value: 186, error: 2.69%
    testCurveAverage(curveMetrics, 48.950238781961296) // Theoretical value: 50.25793804487598, error: -2.60%
    testCurvePeak(curveMetrics, 71.7938497874575) // Theoretical value: 71.76586818655701, error: 0.039%
    testCurvePeakPosition(curveMetrics, 0.631578947368421) // Theoretical value: 0.6270270270270271, error: 0.73%
    testCurve(curveMetrics, [3.8353742773314936, 3.7328184866742466, 3.63627488354307, 3.5780912856932368, 3.5691708353979497, 3.5416565785677827, 6.166397949336848, 8.626519668496533, 10.965438845338456, 13.344019030826558, 15.678403907955833, 18.00399818258871, 20.231466318182093, 22.288990125697957, 24.295254273831663, 26.3587853840451, 28.37388478071073, 30.34854852332501, 32.19845749858377, 33.863567436845, 35.53434331480481, 37.24019422203937, 38.94308472472859, 40.56660341541923, 42.03466949574006, 43.36510453575485, 44.644587805271996, 46.00397574801514, 47.37168993091367, 48.643578719196796, 49.743506979422925, 50.69861513597416, 51.643600686510226, 52.63701567400764, 53.66952184052509, 54.60089257556153, 55.31892650259677, 55.9123896323499, 56.50316647964546, 57.14738054992523, 57.83806177714332, 58.41318526644174, 58.76762644723959, 58.99034256601294, 59.23776501548847, 59.53379576750182, 59.877557659311975, 60.08427787195944, 60.085137669040606, 59.94376170112361, 59.84484497006559, 59.79568425310162, 59.78611576787152, 59.62873066717199, 59.265389863599594, 58.772657199928716, 58.324360111922076, 57.93304600672522, 57.55910254352079, 57.04331790716488, 56.314746632959356, 55.47759972404382, 54.681381356961566, 53.94126505951412, 53.19634206219203, 52.31441539839315, 51.23437011018298, 50.0592091564086, 48.91479202454207, 47.82845670348529, 46.77652993091242, 45.70531562202813, 44.711257066877025, 43.85764557454163, 43.37678328775015, 43.51715180480451, 43.96917518722853, 44.568675999253244, 45.289045097997125, 46.28608015713396, 47.36902467181278, 48.59342055165089, 49.902637129822345, 51.061106967718736, 52.14640144215577, 53.03833104018298, 53.986524049230006, 55.05051047220866, 56.201763594836564, 57.17804461180882, 58.09443974115771, 58.78335644829624, 59.54796612486065, 60.445437030349325, 61.435682969509585, 62.23454779465756, 62.965424748986834, 63.4653507777297, 64.05015228999827, 64.77806054111721, 65.60477024451589, 66.22651602118698, 66.77483781672345, 67.0835449197286, 67.49564410108452, 68.04748736372761, 68.70774252313663, 69.14896687071634, 69.5117897349401, 69.64387909986343, 69.87777806447198, 70.25371749818157, 70.74436900313749, 71.00322540395598, 71.18605009323119, 71.13867932613502, 71.19565907252954, 71.39704794640528, 71.71192675313233, 71.79098535321587, 71.7938497874575, 71.56583467240438, 71.44776731809301, 71.47733863082031, 71.61281487209428, 71.51224671849681, 71.334623788719, 70.93028694026984, 70.63656739578721, 70.48977203762048, 70.44793098758299, 70.16700949979963, 69.80610723308197, 69.23161679234474, 68.76205930561315, 68.4360511857233, 68.21727509960297, 67.75527369712141, 67.21273016866066, 66.46977527936536, 65.82424304756782, 65.32533639902834, 64.92044125117354, 64.2770393104635, 63.554370639522816, 62.644762401334134, 61.82536798726416, 61.15116263455601, 60.55400480737091, 59.72833493108231, 58.82972871148979, 57.757520707727934, 56.77270182233927, 55.91335885675147, 55.132516196597976, 54.11397180822681, 53.03970068935256, 51.808193579413185, 50.66206824250898, 49.61361449108327, 48.614442818507214, 47.43871922066688, 46.1856786987763, 44.79577729407973, 43.48277606122237, 42.254221837871526, 41.041510155356704, 39.69625300965674, 38.246003849917955, 36.71950345945119, 35.239559730147064, 33.836788563562976, 32.41499884170898, 30.877745128402864, 29.251391290595336, 27.580167118988328, 25.935246819638905, 24.329808306393232, 22.72279493556519, 20.991532749437255, 19.185102387999308, 17.370549499363108, 15.569107758847878, 13.780414209995484, 11.970927752498795, 10.047307200345102, 8.07611535026308, 6.104350682281023, 4.147050262860034, 2.1973209916243093, 0.15930600404215056])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_05 'Camel'
   */
  test('SystematicNoisyFirstDerivative_05: Quadratic TS Estimation applied to the Camel', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, camel, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 194) // Theoretical value: 191, error: 1.57%
    testCurveAverage(curveMetrics, 48.2670053558619) // Theoretical value: 49.100925882880986, error: -1.70%
    testCurvePeak(curveMetrics, 79.38428025495317) // Theoretical value: 79.57060560829436, error: -0.23%
    testCurvePeakPosition(curveMetrics, 0.24870466321243523) // Theoretical value: 0.23684210526315788, error: 5.01%
    testCurve(curveMetrics, [7.865807633225508, 7.707733272773094, 7.60274726544958, 7.579851100003081, 7.555495507053983, 7.531783687296498, 10.845265610839915, 13.923438224557584, 16.908605945851686, 19.921002513975985, 22.89746020193514, 25.842682677185373, 28.662477196426558, 31.253211114103472, 33.793316635161005, 36.413077849918864, 38.976229733289756, 41.50434185133589, 43.82742132239048, 45.9576994226734, 48.056803161754615, 50.227679848810865, 52.39249303024533, 54.454411206664574, 56.32111150821349, 58.01213758855021, 59.628606368610974, 61.3512447684312, 63.09789688859729, 64.72436723020093, 66.1161908323028, 67.33104268502221, 68.52914911651395, 69.79687232392826, 71.11651066190406, 72.31160436335429, 73.22735958108342, 73.97623051174028, 74.73016353644773, 75.55902822028916, 76.4488524238387, 77.19290843244777, 77.65388647704363, 77.93128614630331, 78.25380287689691, 78.64040721326647, 79.09498451899248, 79.37567844861158, 79.38428025495317, 79.20638788417133, 79.09192952909345, 79.0432403120841, 79.05478015836445, 78.87221188332822, 78.42050021360029, 77.80213489121763, 77.24703673570525, 76.76672435040396, 76.32639771990539, 75.6850335930926, 74.77042826260042, 73.71902742178168, 72.72210311955317, 71.80931552640997, 70.89300596400722, 69.79578544731339, 68.43406440195437, 66.95416611793834, 65.51822572073877, 64.16003918559673, 62.776268625107484, 61.1990699359263, 59.41115147469928, 57.50922015111037, 55.61209868009263, 53.819873475974816, 51.96725361211459, 49.930240608766525, 47.6938485706184, 45.37766061906554, 43.05058711096454, 40.76415107394894, 38.473340596264634, 35.9589067590546, 33.28891674190855, 30.572774619865726, 27.80441401831402, 25.086499731827374, 22.313384956049845, 19.307631821564854, 16.187537823138626, 13.052876297614716, 9.90105519441164, 6.761754106745855, 3.4688817269449146, 0.12447320592994515, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2.782836837518147, 6.0366816791404005, 9.300793263091578, 12.450118323021826, 15.374394695481413, 18.21021964991533, 21.085369607629133, 23.91390660972479, 26.708708376512845, 29.37150337985767, 31.820782818013186, 34.21222288169204, 36.69122518845518, 39.101642511706444, 41.47725133186731, 43.64642342318058, 45.629994600463846, 47.58007112557347, 49.606758035326465, 51.62262585796347, 53.53045093282644, 55.24444803704583, 56.78905767861387, 58.263458240716986, 59.83747186235702, 61.43251214175953, 62.896763286325935, 64.141006694222, 65.20934102615495, 66.27115668280042, 67.38637693168982, 68.5559022704696, 69.59122354174141, 70.35758287517257, 70.96603335111465, 71.57946062944228, 72.2570530141636, 72.99282467755968, 73.57508296562338, 73.88522984497413, 74.02867890215936, 74.2096331562181, 74.4471738840264, 74.74250140872905, 74.85981233207072, 74.72248931367906, 74.41076459853517, 74.15168637642905, 73.95673954128128, 73.80076646902604, 73.46475085286646, 72.8656336956258, 72.11229044022673, 71.41319450032651, 70.78574998592246, 70.16523030211792, 69.37420323142992, 68.31913809623506, 67.1351150928578, 65.99412845172407, 64.92151345480843, 63.839920500455406, 62.57839830716074, 61.08804038652991, 59.47768532660655, 57.87982685050983, 56.38574060672502, 54.83433945310256, 53.095912456875936, 51.1687100761084, 49.135912576396606, 47.096331004304886, 45.12220008891816, 43.12403224296014, 40.93259736992695, 38.53880516198652, 36.110797793239215, 33.61520109538279, 31.205197343583052, 28.741935113598288, 26.05326282022537, 23.246676192637267, 20.39958121990321, 17.507623124895076, 14.656136685213994, 11.703364733375224, 8.53674956939517, 5.257968995584292, 1.9858820070497814])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_06 'Alps'
   */
  test('SystematicNoisyFirstDerivative_06: Quadratic TS Estimation applied to the Alps', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, alps, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 191) // Theoretical value: 187, error: 2.14%
    testCurveAverage(curveMetrics, 48.898572439692984) // Theoretical value: 49.984083689549834, error: -2.17%
    testCurvePeak(curveMetrics, 87.10180166920576) // Theoretical value: 87.16761571865061, error: -0.076%
    testCurvePeakPosition(curveMetrics, 0.5263157894736842) // Theoretical value: 0.5053763440860215, error: 4.14%
    testCurve(curveMetrics, [1.332208640069096, 1.2450979730673994, 1.1604351736130383, 1.1076579323646563, 1.0768472168000676, 1.0620582030559662, 3.2494911269218028, 5.31278912627642, 7.265635534689707, 9.236482594940664, 11.194602232148025, 13.136968016734942, 14.9999996109848, 16.71305279119875, 18.395127761145627, 20.110226172740553, 21.780196692298603, 23.42371361100917, 24.96579500463667, 26.362097148984297, 27.74308722522065, 29.171361757082693, 30.581387634144257, 31.93969422286579, 33.15745300256649, 34.26798518124473, 35.33564627208665, 36.46990883325219, 37.60279796438053, 38.654513993622324, 39.57516994570139, 40.37250830831874, 41.14641748367649, 41.97846802960134, 42.82977276667869, 43.59574697097089, 44.194636068516985, 44.69138267741999, 45.18080917438313, 45.710906917193064, 46.27565728051556, 46.7460855127319, 47.03706615220427, 47.22380216612918, 47.425736354360225, 47.66421623889263, 47.93674683875571, 48.10283668737791, 48.094354635932646, 47.97708900792938, 47.88891136967379, 47.838395994699766, 47.81217001145024, 47.675950210369635, 47.36355282766729, 47.01296135960904, 46.83669711697593, 46.83826820848401, 47.29275073028952, 47.8968711568147, 48.64063734723296, 49.51074372909095, 50.769292949001354, 52.40928614506615, 54.235386653866534, 56.150766235291265, 57.930232337028265, 59.54043595222594, 61.132119108790064, 62.831598762158386, 64.63285888909724, 66.23709059499353, 67.67011783046962, 68.90959986524683, 70.18571072647109, 71.56955145623593, 73.06811812880534, 74.33972167857361, 75.4518087858352, 76.32472285886323, 77.27104805652553, 78.3407946505373, 79.5300032498461, 80.47014742545132, 81.26910713383823, 81.77747830921527, 82.39357274105083, 83.14491601970158, 84.02255973797224, 84.6339299658869, 85.09367158463444, 85.26407174611685, 85.55264379117821, 85.98320560779662, 86.54602724068533, 86.82243417680101, 86.95396512115497, 86.7848413273671, 86.74644978361673, 86.85566341482144, 87.10180166920576, 87.0367445614981, 86.8334603040565, 86.33978705296522, 85.98056146279555, 85.76228944077765, 85.6850241465282, 85.27876713164778, 84.73831018396336, 83.92890892291116, 83.2463468438873, 82.70308368566566, 82.28446243035036, 81.54576946199373, 80.67383685891701, 79.55220693720642, 78.5493879180271, 77.67788748629441, 76.89288761177511, 75.83745343184583, 74.63981211277984, 73.20907925201033, 71.89013404740955, 70.6865620981825, 69.53430178173708, 68.16946050048958, 66.63183460084439, 64.89774886017965, 63.26427055155848, 61.744317954424204, 60.22316931887126, 58.51003915935871, 56.63564925149754, 54.62513947312172, 52.67799158919985, 50.865570866932856, 49.13247229138072, 47.454602176023926, 46.02436921573246, 44.670906598895385, 43.620472750105854, 43.1630365425889, 43.00677403285018, 42.97824175188225, 43.001788320330384, 43.04582020659244, 43.15610522062488, 43.293206254090386, 43.45100116490719, 43.520662270371815, 43.40649781847835, 43.206062832756324, 43.024597089342166, 42.87472620936382, 42.73210281449356, 42.49140301353505, 42.0830295081476, 41.58857685455622, 41.11211600837121, 40.66914320550975, 40.22402186081268, 39.67304678185896, 38.97389465172306, 38.18828720563011, 37.40879195310119, 36.69614170101439, 35.94237657937083, 35.07389168098297, 34.07608581000747, 33.00993588960726, 31.93107469688819, 30.909443890718734, 29.855057406368118, 28.69290587490714, 27.389536111250848, 26.053792241522586, 24.66563175870337, 23.355429283423746, 22.007052939447448, 20.507603319403472, 18.92460567816437, 17.321836115937913, 15.665991859154047, 14.045086331632007, 12.3757773814134, 10.572293964336666, 8.676902847729878, 6.775320616483327, 4.880534812698585, 2.969630855357309, 0.9569927978496651])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_07 'ArtificialStroke'
   */
  test('SystematicNoisyFirstDerivative_07: Quadratic TS Estimation applied to the ArtificialStroke', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, artificialStroke, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 175) // Theoretical value: 176, error: -0.57%
    testCurveAverage(curveMetrics, 53.963483970766134) // Theoretical value: 53.717078581905405, error: 0.46%
    testCurvePeak(curveMetrics, 90.66722976604063) // Theoretical value: 90.61841383116625, error: 0.054%
    testCurvePeakPosition(curveMetrics, 0.5114942528735632) // Theoretical value: 0.5257142857142857, error: -2.70%
    testCurve(curveMetrics, [1.6864459930414002, 3.6113939484767608, 5.460890316554078, 7.337186177205268, 9.231253914318202, 11.128277190872407, 12.979636605573255, 14.736386692008072, 16.482615122705194, 18.244714184379127, 20.0371619036448, 21.811711238706945, 23.52470107017581, 25.13561158369459, 26.73145310381967, 28.382874965674805, 30.084763870569812, 31.72795422924319, 33.305437517083945, 34.75641951702495, 36.212879828289886, 37.75290967399403, 39.351641800791015, 40.87190449877218, 42.317541143354845, 43.604380233605795, 44.923081375600276, 46.35756304734906, 47.85055507270975, 49.228352435647466, 50.56432643946791, 51.693561369496294, 52.89366854522585, 54.19430985899875, 55.581355434710574, 56.83297943283991, 58.03253422381391, 59.015761888387566, 60.10055503889628, 61.26432169432046, 62.54361718449125, 63.67224068846264, 64.73081947025504, 65.57650272506402, 66.53078062398401, 67.56759855331396, 68.7373403220511, 69.74214745315929, 70.66138790686927, 71.37214524919017, 72.19192682712325, 73.10414043597937, 74.16252484739118, 75.0426997269289, 75.82355903480932, 76.39376387345096, 77.08798720794783, 77.87394734231631, 78.81917076051002, 79.5715773202198, 80.21796509058751, 80.64844839894728, 81.21742138801831, 81.87701927232463, 82.70725264145858, 83.32934245899723, 83.84401104268065, 84.1360930732448, 84.57806655634468, 85.11335622600595, 85.82465809325915, 86.31837774836877, 86.70169421659963, 86.85731760726652, 87.17227802927373, 87.58295820335766, 88.17373442791947, 88.53799272632371, 88.7899915676713, 88.81212200101393, 89.00061129447336, 89.28651195999349, 89.75448164543883, 89.98934603899335, 90.109649733787, 90.00050625448608, 90.06390648597457, 90.2247354483193, 90.56688082771382, 90.66722976604063, 90.59379775966451, 90.19541374609, 89.71772705088087, 89.5169919433424, 89.17284683081365, 88.56936375093554, 87.64572425958373, 86.43793079873588, 85.35073406998265, 84.36055446077557, 83.45044243933617, 82.40002841107227, 81.20078172762624, 79.88620987798626, 78.72141836951482, 77.69334247585674, 76.77011208492299, 75.71142810240295, 74.51924772990108, 73.21879072319315, 72.06140435883464, 71.02613049093789, 70.0897817305094, 69.02282779373398, 67.8377137321727, 66.55137156839903, 65.40139034815343, 64.36004058696193, 63.409451376096435, 62.33422748506483, 61.156179734449154, 59.88395241360368, 58.74137633747205, 57.69498074858949, 56.729121021683184, 55.6456271763964, 54.47251047406267, 53.21653325880973, 52.08144757795681, 51.03040984615292, 50.048935016136085, 48.95702686772698, 47.78836661376286, 46.54911410401611, 45.4229166541342, 44.365838943716355, 43.3682904120995, 42.2684265590574, 41.104168044531264, 39.88169494922231, 38.764385730312384, 37.7011667009735, 36.687645808064474, 35.57813567943789, 34.422438256868304, 33.21427579442698, 32.10585480648865, 31.03479639492761, 30.00700120402864, 28.887754472489192, 27.740331682901797, 26.546856639632452, 25.447323882664662, 24.36583828619034, 23.326356599992323, 22.197373265542552, 21.059272541909237, 19.881087330012974, 18.78513512467883, 17.69566030379248, 16.642547030217088, 15.51396724872356, 14.376141578598705, 13.222364652806903, 12.118607997996719, 11.033696137065576, 9.954969120881245, 8.829806330911126, 7.6938747798807015, 6.553893477592354, 5.458599289885129, 4.366705718950456, 3.2681655403197425, 2.138810215501138, 1.0038024628963598])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_08 'cleanSimulatorDrive'
   */
  test('SystematicNoisyFirstDerivative_08: Quadratic TS Estimation applied to the cleanSimulator', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 183) // Theoretical value: 182, error: 0.55%
    testCurveAverage(curveMetrics, 51.2095152566973) // Theoretical value: 51.55427781937261, error: -0.67%
    testCurvePeak(curveMetrics, 77.35617236694199) // Theoretical value: 77.29859695091184, error: 0.074%
    testCurvePeakPosition(curveMetrics, 0.489010989010989) // Theoretical value: 0.5027624309392266, error: -2.74%
    testCurve(curveMetrics, [0.009442556844039274, 1.6953168657776558, 3.3127034960423307, 4.944169330761879, 6.591675187189397, 8.2471582152313, 9.865213161549129, 11.395891285750654, 12.909374637695828, 14.450899317656964, 16.009179014590014, 17.552635192043354, 19.04873154506933, 20.45199511510473, 21.85306285930902, 23.287833477105934, 24.767519887142758, 26.198418991516768, 27.575628807483824, 28.843543157034894, 30.112491709343317, 31.452151385115144, 32.841229621506535, 34.16727162977399, 35.421266784222276, 36.54900004557895, 37.69980261235324, 38.945937633810956, 40.24285162379233, 41.44170318909194, 42.60389070771824, 43.59203393500136, 44.63391702258779, 45.76828024545405, 46.97242409414995, 48.06071403179246, 49.1066548526339, 49.964408740964245, 50.905158909384156, 51.91980091044923, 53.029581714074496, 54.00941886022988, 54.93182398056498, 55.668332417794616, 56.499656838923514, 57.4004284711574, 58.41426804830498, 59.28572890188023, 60.086256353735514, 60.70669663766627, 61.418277080199026, 62.2101629275783, 63.12648309684389, 63.88885376397049, 64.56845632241041, 65.06579583903891, 65.66729423435964, 66.34900427971246, 67.16622685968778, 67.81716559654573, 68.37875051705481, 68.75414918619396, 69.24581437948018, 69.81695252755888, 70.53372210683763, 71.0703620576127, 71.51672728079693, 71.7711128500745, 72.15347873571872, 72.61400767111829, 73.22683576204733, 73.65088691795648, 73.98238661363888, 74.11745889121525, 74.38871290260956, 74.7401697103908, 75.24746563567032, 75.55879266553211, 75.77501365558885, 75.79318730961475, 75.95380363773685, 76.19672683239855, 76.59580753179429, 76.79388783130048, 76.89490531996182, 76.79829810527403, 76.84947830033704, 76.98311610516507, 77.27184982219194, 77.35617236694199, 77.3425609218601, 77.13279127819175, 77.0746381842718, 77.0989576864063, 77.27486132886408, 77.24564627245553, 77.11798046128843, 76.79832976047979, 76.62964571759636, 76.54416358229898, 76.6055998371931, 76.46230954784164, 76.22116393824717, 75.7934745410268, 75.5145009003109, 75.31873379284298, 75.2640653471762, 75.00616221901674, 74.65211135273242, 74.1177833375323, 73.72920373241705, 73.4226683180375, 73.25025785881428, 72.87720432143728, 72.41082270474953, 71.77118069951773, 71.27375421391156, 70.85596715788294, 70.56368232914252, 70.07543575025522, 69.49729799429204, 68.75366662698363, 68.14732001129448, 67.61826010991649, 67.2046696560426, 66.6008565099876, 65.91256285360329, 65.06524111993102, 64.34824152797701, 63.70937684654717, 63.1733047229472, 62.45258899815073, 61.652874020354574, 60.70590417835803, 59.87910630624292, 59.124771486017856, 58.46994916270798, 57.62815937565899, 56.71990175347105, 55.67565580226554, 54.739309558322475, 53.86691805190646, 53.0943410472524, 52.130691586964076, 51.114507827013156, 49.974495991655175, 48.919144218459095, 47.945479673848894, 47.04742080849907, 45.9633228096762, 44.836692240987844, 43.60242474652411, 42.42723403267661, 41.35259921150222, 40.32411618872253, 39.122831276078045, 37.88645499538792, 36.559389428870546, 35.28134819860077, 34.09082528213008, 32.916759874569465, 31.6249982174089, 30.2637960902197, 28.844434913090026, 27.47182293472008, 26.169141476227693, 24.853435040224824, 23.432887917708044, 21.969159995079025, 20.459339341959776, 18.991945663962724, 17.54888022235616, 16.113185162692815, 14.569041011054708, 12.986155457881551, 11.400641017970685, 9.830012318537683, 8.282432760610789, 6.705450225562146, 5.043391386959257, 3.352480932620267, 1.6747194132960885, 0.02094002915274018])
  })
})

describe('Test behaviour of the TSQuadraticSeries with the basic curves for the second derivatives, with systematic noise', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_01 'Basic Pyramid'
   */
  test('SystematicNoisySecondDerivative_01: Quadratic TS Estimation applied to the Pyramid', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, pyramid, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 194) // Theoretical value: 174, error: 11.49%
    testCurveAverage(curveMetrics, 55.815215299852746) // Theoretical value: 54.31160053895574, error: 2.77%
    testCurvePeak(curveMetrics, 166.1888263560047) // Theoretical value: 108.33518183950437, error: 53.40%
    testCurvePeakPosition(curveMetrics, 0.47150259067357514) // Theoretical value: 0.5202312138728323, error: -9.37%
    testCurve(curveMetrics, [48.11075685054895, 52.43743922477544, 2.3733355548684796, 0, 0, 5.965812566374916, 55.267698712219925, 59.743697906632505, 9.558265226238447, 0, 0, 13.150742259088165, 62.50400831281161, 67.1317913631612, 16.74319488777151, 0, 0, 20.33567196165189, 69.81968564197818, 74.60171959431933, 23.928124539417716, 0, 0, 27.52060167413353, 77.2147306997429, 82.15348260013647, 31.113054181170277, 0, 0, 34.7055313964739, 84.6891434861052, 89.78708038062209, 38.29798381306607, 0, 0, 41.89046112867156, 92.2429240010527, 97.50251293576784, 45.48291343508856, 0, 0.5753737936190984, 49.075390870695415, 99.87607224458117, 105.29978026554406, 52.667843047247906, 2.3919593876294374, 7.052341784962582, 56.260320622668225, 107.58858821673005, 113.17888236997763, 59.85277264952292, 8.968065639177631, 13.451609286981267, 63.44525038450368, 115.38047191745966, 121.13981924909027, 67.037702241927, 15.543082130803754, 19.773176299532146, 70.63018015612454, 123.25172334675891, 129.18259090282857, 74.22263182450092, 22.040212296760018, 26.0170428228392, 77.81510993769923, 131.18242670227085, 137.30719733127302, 81.4075613972065, 28.458730468789376, 32.183208856638544, 85.00003972907544, 139.18176435370736, 145.5136385342929, 88.59249095996984, 34.79863664686867, 38.27167440147105, 92.18496953042182, 147.2656486714334, 153.80191451206582, 95.77742051296966, 40.97146656894182, 44.282439456575844, 99.36989934156408, 155.43407965534044, 162.17202526441406, 102.95371288058477, 46.90237136762468, 47.820337802883984, 105.97613233664242, 162.86798193492731, 166.1888263560047, 105.04348950062351, 47.42578358321806, 47.42578358321806, 102.5374579253313, 160.03943809352387, 160.1630697213842, 98.7003107100677, 38.765691336308166, 38.765691336308166, 94.82854969078122, 153.37369632832963, 153.40005331643755, 90.95684823083957, 30.03250805631188, 30.03250805631188, 87.08508670134907, 146.6219158559066, 146.6219158559066, 83.21338573039273, 21.38439084934566, 21.38439084934566, 79.34162373318074, 139.7840966763822, 139.7840966763822, 75.46992320863737, 12.821339715584244, 12.821339715584244, 71.59816078625548, 132.8602387897157, 132.8602387897157, 67.72646066561771, 4.343354655003261, 4.343354655003261, 63.854697860638026, 125.85034219579984, 125.85034219579984, 59.982998101444124, 0, 0, 56.11123495628465, 118.75440689477034, 118.75440689477034, 52.23953551591784, 0, 0, 48.36777207312832, 111.5724328865693, 111.5724328865693, 44.496072909085385, 0, 0, 40.624309211348994, 104.30442017111147, 104.30442017111147, 36.75261028090104, 0, 0, 32.88084637069697, 96.95036874849868, 96.95036874849868, 29.009147631800737, 0, 0, 25.137383551466783, 89.5102786188159, 89.5102786188159, 21.265684960980096, 0, 0, 17.393920753262215, 81.98414978189453, 81.98414978189453, 13.522222269017147, 0, 0, 9.650457976664335, 74.37198223775846, 74.37198223775846, 5.778759556151276, 0, 0, 1.9069952211220336, 66.67377598659351, 66.67377598659351, 0, 0, 0, 0, 58.88953102805672, 58.88953102805672, 0, 0, 0, 0, 51.01924736255021, 51.00008138480456, 0, 0, 0, 0, 43.06292498978779, 42.95834115832973])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_02 'Parabola'
   */
  test('SystematicNoisySecondDerivative_02: Quadratic TS Estimation applied to the parabola', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, parabola, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 195) // Theoretical value: 182, error: 7.14%
    testCurveAverage(curveMetrics, 53.81428231221644) // Theoretical value: 51.55427781937261, error: 4.38%
    testCurvePeak(curveMetrics, 137.56773147328857) // Theoretical value: 77.29859695091184, error: 77.97%
    testCurvePeakPosition(curveMetrics, 0.5051546391752577) // Theoretical value: 0.5027624309392266, error: 0.48%
    testCurve(curveMetrics, [3.3598544701864665, 52.43472769355186, 58.29761598953496, 8.258362508771292, 0, 0, 12.988973817768482, 62.16909605393565, 67.84470645362526, 17.55163927244605, 0, 0, 21.946407722210868, 71.35455304089788, 76.81714409659267, 26.17323022145314, 0, 0, 30.232155836111957, 79.9761960420349, 85.20727856431381, 34.12313535666949, 0, 0, 37.84621815855459, 87.87198040542319, 93.00745950268163, 41.40135467902154, 0, 0, 44.78859468859537, 95.1815445609441, 100.21003655760256, 48.00788818946333, 0, 1.990126580589677, 51.05928542531128, 101.89746878718866, 106.80735937495024, 53.94273588887806, 3.717543278634922, 6.697340521290225, 56.65829036776229, 108.0123333627671, 112.79177760063524, 59.2058977782445, 8.250020963146781, 10.688888511209882, 61.58560951513505, 113.5187185663219, 118.1556408805404, 63.79737385839367, 11.971304190184274, 13.97203440952575, 65.84124286637756, 118.4092046764099, 122.89129886063145, 67.71716413037205, 14.985201198108733, 16.554042074607704, 69.4251904205424, 122.6763719716523, 126.99110118664805, 70.96526859499943, 17.299009788552027, 18.442175365758295, 72.33745217687942, 126.31280073068767, 130.44739750464132, 73.54168725329157, 18.92002776386677, 19.643698141791347, 74.57802813428899, 129.31107123202065, 133.25253746038214, 75.44642010600396, 19.85555292600538, 20.16587426168499, 76.1469182920265, 131.66376375443662, 135.39887069983342, 76.67946715426064, 20.112883077028023, 20.19325884077127, 77.04412264897708, 133.36345857632128, 136.8069106863171, 77.24082839886074, 19.762174910384612, 19.762174910384612, 77.24588812917025, 134.40273597646822, 137.52972897907864, 77.10675513120043, 18.784839060642902, 18.784839060642902, 76.79964223101564, 134.77417623338795, 137.56773147328857, 76.32460749923084, 17.14505666544354, 17.14505666544354, 75.68159244447642, 134.47035962570067, 136.91332579798728, 74.87065597624292, 14.850208497432636, 14.850208497432636, 73.89173877047443, 133.48386643196943, 135.55891958221963, 72.74490056132606, 11.9076753292792, 11.9076753292792, 71.43008120998803, 131.80727693088608, 133.496920455142, 69.94734125365619, 8.32483793448846, 8.32483793448846, 68.296619763897, 129.43317140102016, 130.71973604578386, 66.47797805212426, 4.109077085056113, 4.109077085056113, 64.4913544329799, 126.35413012093699, 127.21977398307061, 62.336810955937466, 0, 0, 60.01428521834423, 122.56273336932352, 122.98944189640915, 57.523839964108035, 0, 0, 54.865412120808884, 117.90241317337043, 118.02114741472816, 52.03906507583686, 0, 0, 49.044735141543796, 112.47591453259008, 112.47591453259008, 45.882486290121726, 0, 0, 42.55225428101197, 106.30749598460264, 106.30749598460264, 39.054103605892855, 0, 0, 35.37731847733748, 99.38969236591333, 99.38969236591333, 31.538045619590374, 0, 0, 27.53564159030941, 91.71503851270221, 91.71503851270221, 23.365337205764458, 0, 0, 19.027001581164214, 83.27606926154886, 83.27606926154886, 14.520765856428323, 0, 0, 9.846498684123919, 74.06531944867805, 73.8998001630962, 5.004331569596506, 0, 0, 0, 64.07532391049816, 63.67591504716648, 0, 0, 0, 0, 53.60259939744378, 52.655516840923525, 0, 0, 0, 0, 42.408578321251284, 40.830955190356704])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_03 'dromedaryLeft'
   */
  test('SystematicNoisySecondDerivative_03: Quadratic TS Estimation applied to the dromedaryLeft', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, dromedaryLeft, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 199) // Theoretical value: 187, error: 6.42%
    testCurveAverage(curveMetrics, 52.007101324532606) // Theoretical value: 49.91674021692051, error: 4.19%
    testCurvePeak(curveMetrics, 131.5049445096427) // Theoretical value: 73.85240674945928, error: 78.06%
    testCurvePeakPosition(curveMetrics, 0.36363636363636365) // Theoretical value: 0.3763440860215054, error: -3.38%
    testCurve(curveMetrics, [3.25256536258052, 0.542148121987893, 0, 0, 6.5694688484066095, 54.99167040684044, 62.43674303071785, 12.419358471013197, 0, 0, 18.003093944830628, 66.66073953641225, 73.68243038745325, 23.320626084466635, 0, 0, 28.372003827390436, 77.414640642715, 83.97359157362325, 33.157178108373785, 0, 0, 37.67619814815252, 87.24084484221773, 93.298099712123, 41.92901454419361, 0, 0, 45.91567690569872, 96.12682338979371, 101.64382792587392, 49.636135393356, 0, 4.310675284501313, 53.090440098492884, 103.81099653162212, 108.99864933776928, 56.278540657388334, 6.119223867439133, 9.376455565990378, 59.200487725100814, 110.43674749523065, 115.35043707071762, 61.85623033768694, 10.97028505002718, 13.33770902173055, 64.24581978404697, 116.06742882420218, 120.68706424759642, 66.36920443576994, 14.509885239966657, 16.205949880405985, 68.22643627394376, 120.69127922644427, 124.99640399135163, 69.81746295308872, 16.95822286730797, 17.992692370282164, 71.14233719322309, 124.29653740975841, 128.26632942490377, 72.20100589108121, 18.3268659649343, 18.70945071942071, 72.99352254038948, 126.87144208208719, 130.47553436551812, 73.51983325124084, 18.62738256560678, 18.62738256560678, 73.77999231421595, 128.40423195132948, 131.5049445096427, 73.72776627295221, 18.020415671808898, 18.020415671808898, 73.4554921421736, 128.88314572530743, 131.45367529177736, 72.91702017338926, 16.377811192442117, 16.377811192442117, 72.11229446257956, 128.29642211198524, 130.3096917464344, 71.04137131235322, 13.692122256782774, 13.692122256782774, 69.70419402576225, 126.63229981914316, 128.06095890775035, 68.100819688073, 9.975048417737266, 9.975048417737266, 66.23119083316637, 123.87901755472018, 124.69544181015391, 64.09536529933563, 5.238289228683086, 5.238289228683086, 61.693284886346916, 119.98243922855087, 120.2011054880643, 59.025008144607376, 0, 0, 56.09047618674754, 114.75290989750326, 114.75290989750326, 52.88974822246824, 0, 0, 49.39753370269659, 108.38760196532164, 108.38760196532164, 45.664041525434456, 0, 0, 42.455092803687734, 102.19059293317694, 103.72518252351858, 40.68316239552841, 0, 0, 42.88500385542935, 104.12506492012636, 109.58876884870911, 46.21441373710957, 0, 0, 49.09200024105794, 110.74399228827676, 115.5262597108904, 51.437198239639045, 0, 0, 53.25006930660764, 115.31913408959949, 119.33912633269784, 54.5305515857134, 0, 0, 55.278707225391, 117.81508011991974, 120.81603421055206, 55.41499674465312, 0, 0, 55.069273726237995, 118.20830779551349, 120.13673433234275, 54.22020698114183, 0, 0, 52.838657106207776, 116.47529453197825, 117.27715676720727, 50.9246877465551, 0, 0, 48.47823497107973, 112.33892201670359, 112.33892201670359, 45.49936298659526, 0, 0, 41.93255679732491, 105.80101781019643, 105.80101781019643, 37.88844312725199, 0, 0, 33.311766257702565, 97.04395436504565, 96.9895075887798, 28.2026564626209, 0, 0, 22.560983106226928, 86.21381680085872, 85.46475678426395, 16.386877129785, 0, 0, 9.680207348999721, 73.77748949933314, 71.648083877523, 2.4411051231604093, 0, 0, 0, 58.823980469604194, 55.51523511461936, 0, 0, 0, 0, 41.30895635904728, 37.041956741081336])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_04 'dromedaryRight'
   */
  test('SystematicNoisySecondDerivative_04: Quadratic TS Estimation applied to the dromedaryRight', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, dromedaryRight, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 199) // Theoretical value: 186, error: 6.99%
    testCurveAverage(curveMetrics, 51.58785794691064) // Theoretical value: 50.25793804487598, error: 2.65%
    testCurvePeak(curveMetrics, 134.27483166802978) // Theoretical value: 71.76586818655701, error: 87.10%
    testCurvePeakPosition(curveMetrics, 0.6060606060606061) // Theoretical value: 0.6270270270270271, error: -3.34%
    testCurve(curveMetrics, [6.358888373875428, 3.701778411132088, 0, 0, 11.10437177558553, 58.86496885643307, 68.07896932244832, 18.063340109240336, 0, 0, 24.4899754344965, 72.64904494201117, 80.88708707514206, 30.384228480855356, 0, 0, 35.74614830618583, 84.67331460006501, 91.67815860651821, 40.57568568641008, 0, 0, 44.87289004125327, 94.73061779622847, 100.4279301623722, 48.63771172881081, 0, 3.0572024886534748, 51.87020063680423, 102.34089004649007, 107.11214798850472, 54.57030661096337, 4.600276532430266, 6.605252085194056, 56.73808008987366, 107.65509686745551, 111.70655833074332, 58.373470335830824, 7.3182168546623805, 8.023757612960736, 59.476528397545586, 110.89794877919621, 114.10742707822126, 60.0472029063005, 7.910377106606199, 7.910377106606199, 59.97777083851011, 112.04592319747101, 114.20195656071857, 59.48366892946673, 6.697391556764167, 6.697391556764167, 58.45708938445956, 111.07549753805301, 112.12423166650247, 56.898084876035924, 3.4262823828682203, 3.4262823828682203, 54.806602414473645, 107.84684803969787, 107.85018246421606, 52.182695298002656, 0, 0, 48.97147912140334, 102.094945069416, 102.094945069416, 45.60443073524251, 0, 0, 43.737382216174964, 97.35222363864742, 100.94443975655268, 44.097054380559726, 0, 0, 47.54930428011808, 102.89358255652046, 108.31798729459382, 51.0035826042575, 0, 0.22382060479763366, 54.19170968708082, 109.9894057011612, 115.14903902767784, 57.11363007916608, 2.0109751890683825, 4.758466101579824, 59.76939952725402, 116.09603985720697, 120.97099364329068, 62.15896197108787, 6.1232180364908695, 8.194341886502858, 64.2823737989545, 121.20172373247505, 125.77172426433273, 66.13957828142709, 9.138414304406478, 10.542962188357667, 67.73063250079841, 125.29469603498164, 129.5391040135633, 69.05547901174643, 11.068132026086973, 11.81584123607399, 70.11417563153022, 128.36319547258296, 132.26100601417096, 70.9066641635007, 11.923939234889131, 12.132555104546277, 71.43300318927075, 130.39546075306396, 133.8078453866316, 71.69313373809338, 11.717403962879708, 11.717403962879708, 71.6405407152248, 131.3797305843716, 134.27483166802978, 71.36829549722876, 10.61819080340111, 10.61819080340111, 70.82979441760882, 131.30424367449822, 133.6551211047333, 70.02509801433077, 8.475512795254359, 8.475512795254359, 68.95414536204675, 130.15723873104713, 131.93667873097007, 67.61699776896509, 5.295600107185086, 5.295600107185086, 66.01359355003072, 127.92695446226762, 129.10746958122658, 64.14399475998925, 1.0901522925805345, 1.0901522925805345, 62.00813898304361, 124.60162957569938, 125.15545868989193, 59.60608898554576, 0, 0, 56.937781662559956, 120.00374017796115, 120.06861109098571, 54.00328044433369, 0, 0, 50.80252158990616, 114.18460737671202, 114.18460737671202, 47.33556913486996, 0, 0, 43.57661577586714, 107.22377931218637, 107.22377931218637, 39.57687688549714, 0, 0, 35.310824003864795, 99.10942265988324, 99.10942265988324, 30.778587159113126, 0, 0, 25.980035937142922, 89.82970409566585, 89.7321097497256, 20.915301088324917, 0, 0, 15.584251578418277, 79.37279029507633, 78.96238235121191, 9.987018669359646, 0, 0, 4.1234709304663015, 68.17548439186453, 66.98952780156623, 0, 0, 0, 0, 55.837641847232575, 53.801419223736715, 0, 0, 0, 0, 42.3095475650384, 39.38592974077509])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_05 'Camel'
   */
  test('SystematicNoisySecondDerivative_05: Quadratic TS Estimation applied to the Camel', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, camel, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 199) // Theoretical value: 191, error: 4.19%
    testCurveAverage(curveMetrics, 52.56578133410246) // Theoretical value: 49.100925882880986, error: 7.06%
    testCurvePeak(curveMetrics, 139.13152847878695) // Theoretical value: 79.57060560829436, error: 74.85%
    testCurvePeakPosition(curveMetrics, 0.7272727272727273) // Theoretical value: 0.23684210526315788, error: 207.07%
    testCurve(curveMetrics, [10.256016879673197, 7.69712070774542, 0, 0, 17.096768190621304, 65.52824195861152, 75.87814628381034, 25.913443370477303, 0, 0, 34.058457571944814, 82.29576526792698, 92.14773209461148, 41.53176141106982, 0, 1.3521254238940954, 48.33340411158237, 96.53614807173254, 105.87320229692223, 54.4633362225213, 4.776876088778657, 12.33591105403227, 59.92160745941698, 109.23856215076543, 117.0239554742678, 64.70816780844956, 14.642842739879047, 19.56378099406762, 68.82306761180614, 119.52535852027924, 125.56939021029714, 72.26625617260297, 21.643920590461356, 24.074922291963468, 75.0377845649748, 126.65874778543609, 131.47890508851054, 77.13760131864007, 25.053699306621475, 25.898390383559455, 78.56575831527894, 130.86110314558846, 134.7218986925564, 79.32220325027713, 25.943834582263445, 25.943834582263445, 79.27164278073595, 132.42111671731726, 134.97786880677103, 78.68463951156664, 24.497770585299314, 24.497770585299314, 77.42580544486017, 131.30910961510938, 132.4715328527968, 75.49519460917114, 20.402588978828536, 20.402588978828536, 72.89275255552398, 127.32514864011127, 127.32514864011127, 69.5500503966891, 13.68781285397647, 13.68781285397647, 65.60363977748578, 120.18287327214358, 120.18287327214358, 60.98542205469838, 4.382965302353515, 3.6298837085276006, 55.69528526525787, 110.25140598504466, 109.86799802475491, 49.73334203657217, 0, 0, 43.09947913481644, 98.01409896632988, 96.46923423858496, 35.793810334914156, 0, 0, 27.978927198220795, 82.92848861895098, 80.18973926329102, 19.458516697865356, 0, 0, 10.14053545793109, 64.59804751698948, 60.99891168235252, 0.1508697956756162, 0, 0, 0, 48.77127629277207, 50.51865713805876, 0, 0, 0, 0, 56.555336690154036, 68.09786594716383, 9.371163403127238, 0, 0, 18.411760830583745, 74.94487927276305, 85.9937087125218, 26.780643604805874, 0, 0, 34.477869489688864, 91.33854317462212, 101.3658368134875, 41.50338057502111, 0, 0, 47.85723495934299, 105.74073411151315, 114.1836488339332, 53.53937431733255, 0, 2.001556410027638, 58.549857236120744, 117.651484994069, 124.41654335720757, 62.88862483525247, 4.190061846679123, 8.370772656783533, 66.55573631598142, 126.43175130019412, 132.03391896691048, 69.55113213261092, 10.016613328148077, 12.03294540832509, 71.87487219571476, 132.32795257891252, 137.00517424691904, 73.52689621322389, 12.632914904870846, 13.017130096985465, 74.50726487120791, 135.60159799296173, 139.13152847878695, 74.73426607312423, 12.69285842354299, 12.69285842354299, 74.31669511862557, 136.22300865672284, 138.40278186320404, 73.28182476701545, 10.41143297731939, 10.41143297731939, 71.57511927100497, 134.16250568469798, 134.92396115177985, 69.19664133695768, 5.490730951332445, 5.490730951332445, 66.1463278707493, 129.02793360728413, 129.02793360728413, 62.355127593747724, 0, 0, 57.960804101092776, 120.90770470496662, 120.90770470496662, 52.89468201573998, 0, 0, 47.15663239475049, 109.98833033240496, 109.55049967796926, 40.746784757969465, 0, 0, 33.66500907171475, 97.0185296168905, 95.14207298833989, 25.91143581423291, 0, 0, 17.485934142487046, 80.94106289024478, 77.84271463807205, 8.521783465223834, 0, 0, 0, 61.728810208708424, 57.62182320926776, 0, 0, 0, 0, 39.45420056538573, 34.448797286531445])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_06 'Alps'
   */
  test('SystematicNoisySecondDerivative_06: Quadratic TS Estimation applied to the Alps', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, alps, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 199) // Theoretical value: 187, error: 6.42%
    testCurveAverage(curveMetrics, 52.73768809714566) // Theoretical value: 49.984083689549834, error: 5.51%
    testCurvePeak(curveMetrics, 147.44036203959422) // Theoretical value: 87.16761571865061, error: 69.15%
    testCurvePeakPosition(curveMetrics, 0.48484848484848486) // Theoretical value: 0.5053763440860215, error: -4.06%
    testCurve(curveMetrics, [3.9380462971660166, 1.2199272922615088, 0, 0, 7.381978387670416, 55.73430322996853, 63.23422896459306, 13.186965041527131, 0, 0, 18.546167285986904, 67.36275814290097, 73.89213085713442, 23.459535920984386, 0, 0, 27.927119901371213, 77.36447981081679, 82.86039470797353, 31.948870144047625, 0, 0, 35.524835884905954, 85.37104223126889, 90.11870984247034, 38.65496771313957, 0, 0, 41.339315234167984, 91.46836936818801, 95.64676558604282, 43.57782863072321, 0, 0, 45.3705579466477, 95.8502929753418, 99.42425126406144, 46.71745289927368, 0, 0, 47.618564019923376, 98.49711467734379, 101.28811705377005, 48.07384052120007, 0, 0, 47.99268567878076, 99.38913609881664, 101.29624855739218, 47.55629280375063, 0, 0, 46.897396831016245, 98.63198785605715, 101.22526907481208, 46.82195918895252, 0, 1.3628187772420015, 50.59745280421032, 102.87531997215217, 110.60489747358095, 56.11340579234023, 3.5722881844507732, 10.865250640621243, 61.3890198424688, 113.91286484161431, 121.54575103828142, 66.17235972335774, 13.192561408776104, 18.461299275723487, 70.46347871843312, 124.17225581746996, 130.60634180614989, 74.26232318138113, 20.721269628156506, 24.038795174412297, 77.5689471448894, 132.23570044315375, 137.76424340723736, 80.3832961690415, 25.64393830407925, 27.61903172834888, 82.70542511941673, 138.1106432702822, 142.9970294717831, 84.53527868907807, 28.427291499725698, 29.223302330108474, 85.87291263891217, 142.0773146756146, 146.28227362989492, 86.71827074431155, 29.309572231581352, 29.309572231581352, 87.07140970085231, 144.11396436986473, 147.44036203959422, 86.83816011751975, 28.510738434667235, 28.510738434667235, 86.20666402118681, 144.19884206346478, 146.525584754428, 85.08286294791985, 25.764093004960387, 25.764093004960387, 83.466698306295, 142.31019746694741, 143.58714570563836, 81.358229151652, 21.091272057253597, 21.091272057253597, 78.75739597375848, 138.41086214864788, 138.60278849629935, 75.66425872605748, 14.513911706556488, 14.513911706556488, 72.03040588357437, 132.0597107839826, 132.0597107839826, 67.95225755369785, 6.05364806857797, 6.05364806857797, 63.38167044383487, 123.64907388003084, 123.64907388003084, 58.31876765173, 0, 0, 52.76342538722282, 113.17382170712759, 112.97146017338316, 47.66755098615107, 0, 0, 44.144219434274305, 105.8997902358407, 108.35374792851832, 42.804738902651664, 0, 0, 43.33419439905585, 106.76634236305767, 109.4387036672596, 43.414135081444044, 0, 0, 43.11304300251894, 107.01782593713753, 108.79011941531972, 42.379394876219244, 0, 0, 41.199827155047885, 105.48824473005553, 106.31520708807068, 39.57440406741324, 0, 0, 37.50306116220743, 101.97193991251905, 101.99380994798976, 34.98586310455974, 0, 0, 32.02274502682924, 96.41695382060774, 96.41695382060774, 28.61377198528063, 0, 0, 24.711527789247917, 89.00308787759543, 89.00308787759543, 20.410418267643127, 0, 0, 15.663316467590686, 79.71052306480163, 79.45334242572811, 10.470353620216525, 0, 0, 4.831398326896624, 68.89722062989216, 67.80006532484089, 0, 0, 0, 0, 56.5174840787147, 54.20665186138411, 0, 0, 0, 0, 42.20623789244354, 38.65279136168925])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_07 'ArtificialStroke'
   */
  test('SystematicNoisySecondDerivative_07: Quadratic TS Estimation applied to the ArtificialStroke', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, artificialStroke, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 195) // Theoretical value: 176, error: 10.80%
    testCurveAverage(curveMetrics, 55.25373696488953) // Theoretical value: 53.717078581905405, error: 2.86%
    testCurvePeak(curveMetrics, 151.82604209369458) // Theoretical value: 90.61841383116625, error: 67.54%
    testCurvePeakPosition(curveMetrics, 0.44329896907216493) // Theoretical value: 0.5257142857142857, error: -15.68%
    testCurve(curveMetrics, [5.5243978023525795, 54.13306736341607, 61.157399846260944, 11.14256919458441, 0, 0, 16.568855094664535, 65.3170716592897, 72.1280446697076, 21.803206336779233, 0, 0, 26.845671831075578, 75.87421639168667, 82.4423961489968, 31.69620254787062, 0, 0, 36.35484766405319, 85.79546842076041, 92.09171102224667, 40.821557828848526, 0, 0, 45.09638259257885, 95.07179474488814, 101.06724602767497, 49.17927218081009, 0, 4.660627889585955, 53.07027661555102, 103.69416236264611, 109.36025790341711, 56.769345604803, 6.553622950889869, 10.884908478579835, 60.27652973192351, 111.50841837850915, 116.96200338765864, 63.59177810186759, 12.81143229896831, 16.282553705732013, 66.71514194060057, 118.55774705607321, 123.86373921851322, 69.64656967309708, 18.109661685908904, 20.861865124349272, 72.3861132406607, 124.91210982561977, 130.05672213416736, 74.9337203194622, 22.387460905844293, 24.631144287465396, 77.28944363097625, 130.56302700554727, 135.53220887286193, 79.45323004208606, 25.845307365327887, 27.598692747885277, 81.42513311038154, 135.5020189142674, 140.2814561726445, 83.20509884205423, 28.49245364430559, 29.77281205898415, 84.79318167798863, 139.72060587017282, 144.29572077177383, 86.18932672038736, 30.36111824019114, 31.161803773546314, 87.39358933263097, 143.210308191648, 147.56625940831216, 88.40591367806641, 31.445930604480683, 31.773969444773936, 89.22635607339079, 145.9626461971817, 150.08432882051727, 89.8548597162359, 31.794584177984326, 31.794584177984326, 90.29148189902816, 147.96914020507586, 151.82604209369458, 90.53248169755383, 31.454730110582524, 31.454730110582524, 89.97916361240692, 148.83049444915576, 150.52710930422154, 88.31925196470371, 28.57643867832156, 28.57643867832156, 85.57902271545217, 144.7940807246081, 145.0224831415469, 82.25198729798234, 21.072332405665556, 21.072332405665556, 78.91375858260247, 139.0147188666593, 139.15870435474068, 75.57556030574125, 13.573190003730456, 13.573190003730456, 72.2373313781367, 133.16116776766032, 133.21947213325154, 68.89913330426364, 6.147398162598153, 6.147398162598153, 65.56090418269932, 127.23342742749045, 127.23342742749045, 62.22270629359224, 0, 0, 58.8844769965759, 121.23149784627758, 121.23149784627758, 55.54627927385038, 0, 0, 52.20804981960163, 115.15537902389443, 115.15537902389443, 48.869852244903996, 0, 0, 45.531622651754795, 109.00507096050814, 109.00507096050814, 42.193425206752806, 0, 0, 38.855195493076394, 102.7805736559694, 102.7805736559694, 35.51699815941938, 0, 0, 32.17876834352864, 96.48188711027024, 96.48188711027024, 28.840571102941333, 0, 0, 25.502341203247994, 90.10901132354772, 90.10901132354772, 22.1641440373621, 0, 0, 18.82591407209653, 83.66194629570577, 83.66194629570577, 15.487716962509088, 0, 0, 12.149486950172282, 77.1406920267818, 77.1406920267818, 8.811289878541384, 0, 0, 5.47305983739086, 70.54524851671461, 70.54524851671461, 2.1348627852358817, 0, 0, 0, 63.875615765568384, 63.875615765568384, 0, 0, 0, 0, 57.131793773277266, 57.131793773277266, 0, 0, 0, 0, 50.313782539945876, 50.313782539945876, 0, 0, 0, 0, 43.4215820654928, 43.4215820654928])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_08 'cleanSimulatorDrive'
   */
  test('SystematicNoisySecondDerivative_08: Quadratic TS Estimation applied to the cleanSimulator', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 195) // Theoretical value: 182, error: 7.14%
    testCurveAverage(curveMetrics, 53.81428231221644) // Theoretical value: 51.55427781937261, error: 4.38%
    testCurvePeak(curveMetrics, 137.56773147328857) // Theoretical value: 77.29859695091184, error: 77.97%
    testCurvePeakPosition(curveMetrics, 0.5051546391752577) // Theoretical value: 0.5027624309392266, error: 0.48%
    testCurve(curveMetrics, [3.3598544701864665, 52.43472769355186, 58.29761598953496, 8.258362508771292, 0, 0, 12.988973817768482, 62.16909605393565, 67.84470645362526, 17.55163927244605, 0, 0, 21.946407722210868, 71.35455304089788, 76.81714409659267, 26.17323022145314, 0, 0, 30.232155836111957, 79.9761960420349, 85.20727856431381, 34.12313535666949, 0, 0, 37.84621815855459, 87.87198040542319, 93.00745950268163, 41.40135467902154, 0, 0, 44.78859468859537, 95.1815445609441, 100.21003655760256, 48.00788818946333, 0, 1.990126580589677, 51.05928542531128, 101.89746878718866, 106.80735937495024, 53.94273588887806, 3.717543278634922, 6.697340521290225, 56.65829036776229, 108.0123333627671, 112.79177760063524, 59.2058977782445, 8.250020963146781, 10.688888511209882, 61.58560951513505, 113.5187185663219, 118.1556408805404, 63.79737385839367, 11.971304190184274, 13.97203440952575, 65.84124286637756, 118.4092046764099, 122.89129886063145, 67.71716413037205, 14.985201198108733, 16.554042074607704, 69.4251904205424, 122.6763719716523, 126.99110118664805, 70.96526859499943, 17.299009788552027, 18.442175365758295, 72.33745217687942, 126.31280073068767, 130.44739750464132, 73.54168725329157, 18.92002776386677, 19.643698141791347, 74.57802813428899, 129.31107123202065, 133.25253746038214, 75.44642010600396, 19.85555292600538, 20.16587426168499, 76.1469182920265, 131.66376375443662, 135.39887069983342, 76.67946715426064, 20.112883077028023, 20.19325884077127, 77.04412264897708, 133.36345857632128, 136.8069106863171, 77.24082839886074, 19.762174910384612, 19.762174910384612, 77.24588812917025, 134.40273597646822, 137.52972897907864, 77.10675513120043, 18.784839060642902, 18.784839060642902, 76.79964223101564, 134.77417623338795, 137.56773147328857, 76.32460749923084, 17.14505666544354, 17.14505666544354, 75.68159244447642, 134.47035962570067, 136.91332579798728, 74.87065597624292, 14.850208497432636, 14.850208497432636, 73.89173877047443, 133.48386643196943, 135.55891958221963, 72.74490056132606, 11.9076753292792, 11.9076753292792, 71.43008120998803, 131.80727693088608, 133.496920455142, 69.94734125365619, 8.32483793448846, 8.32483793448846, 68.296619763897, 129.43317140102016, 130.71973604578386, 66.47797805212426, 4.109077085056113, 4.109077085056113, 64.4913544329799, 126.35413012093699, 127.21977398307061, 62.336810955937466, 0, 0, 60.01428521834423, 122.56273336932352, 122.98944189640915, 57.523839964108035, 0, 0, 54.865412120808884, 117.90241317337043, 118.02114741472816, 52.03906507583686, 0, 0, 49.044735141543796, 112.47591453259008, 112.47591453259008, 45.882486290121726, 0, 0, 42.55225428101197, 106.30749598460264, 106.30749598460264, 39.054103605892855, 0, 0, 35.37731847733748, 99.38969236591333, 99.38969236591333, 31.538045619590374, 0, 0, 27.53564159030941, 91.71503851270221, 91.71503851270221, 23.365337205764458, 0, 0, 19.027001581164214, 83.27606926154886, 83.27606926154886, 14.520765856428323, 0, 0, 9.846498684123919, 74.06531944867805, 73.8998001630962, 5.004331569596506, 0, 0, 0, 64.07532391049816, 63.67591504716648, 0, 0, 0, 0, 53.60259939744378, 52.655516840923525, 0, 0, 0, 0, 42.408578321251284, 40.830955190356704])
  })
})

describe('Test behaviour of the TSQuadraticSeries with the basic curves for the first derivatives, with systematic and random noise', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_01 'Basic Pyramid'
   */
  test('SystematicAndRandomNoisyFirstDerivative_01: Quadratic TS Estimation applied to the Pyramid', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, pyramid, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 174) // Theoretical value: 174, error: 0%
    testCurveAverage(curveMetrics, 54.25797460037003) // Theoretical value: 54.31160053895574, error: -0.099%
    testCurvePeak(curveMetrics, 105.6611512428092) // Theoretical value: 108.33518183950437, error: -2.47%
    testCurvePeakPosition(curveMetrics, 0.5202312138728323) // Theoretical value: 0.5202312138728323, error: 0%
    testCurve(curveMetrics, [1.1560090815020372, 2.3773515899440882, 3.5915324636468204, 4.77398873058052, 5.953282618849551, 7.129699194876206, 8.351215027550712, 9.58138604314452, 10.78929434906016, 11.955003845429825, 13.120555700715885, 14.3031345661091, 15.547363323748229, 16.77444240639856, 17.997424425247196, 19.124558874696092, 20.293887319328107, 21.466333661769365, 22.738993972419795, 23.97555990741819, 25.17562154860708, 26.299403677591805, 27.46519977909425, 28.645957023186785, 29.938950029531437, 31.166169877159234, 32.369819705884986, 33.47989994849938, 34.634599188606785, 35.81602374327241, 37.12327546400342, 38.36255539433316, 39.56459549192386, 40.66328200153226, 41.793758288710464, 43.012945482884305, 44.32591241596869, 45.56453097145675, 46.75122608509794, 47.82000104826646, 48.9533598210343, 50.1841511010028, 51.493668975292096, 52.78721203860758, 53.94609587705094, 54.999191267963894, 56.13114467185859, 57.35476344943715, 58.71132741638952, 59.97903793209373, 61.12724934902348, 62.15842968969074, 63.3007771065474, 64.53265797810987, 65.88502291450689, 67.17284744626119, 68.32853816821299, 69.35875054212039, 70.4755835050531, 71.69223488477857, 73.09763974148878, 74.35610886395048, 75.51834118135169, 76.54035619061138, 77.64781029374464, 78.84694839803917, 80.26408317165796, 81.55380962001493, 82.68782135540812, 83.71044384053388, 84.79735739877242, 86.0210115865595, 87.46403134924498, 88.7318228196279, 89.88237799808238, 90.86279215854117, 91.98410225754164, 93.20508592532832, 94.68735070617224, 95.99076166662778, 97.16433000971888, 98.07254111503624, 99.19105504509773, 100.42044274330762, 101.88617111025503, 103.10188296289479, 104.12498559261384, 104.57388832682032, 104.96760030492156, 105.25301873996604, 105.6611512428092, 105.4453451063612, 104.56643890208986, 103.35342988007166, 102.21091412111281, 101.15877754852829, 100.11664525052322, 98.89694027223736, 97.48658519649885, 95.94066353062126, 94.61341835767239, 93.41380109287387, 92.3726568336415, 91.1049671653122, 89.73134374604622, 88.19528789103711, 86.87462221298911, 85.64814951703222, 84.57154062082404, 83.33428739404799, 81.95010427857486, 80.4464845659797, 79.1441710174963, 77.90685141261955, 76.85962735987532, 75.57374903909962, 74.23621641175825, 72.73077104035421, 71.40642608862969, 70.21580230587111, 69.10503926899926, 67.8660995812134, 66.49175456732047, 65.04569027857983, 63.71024852599329, 62.49181938846624, 61.358654486040734, 60.08748239678212, 58.72348298883557, 57.25887461255067, 55.961877697288955, 54.73052677878107, 53.586436303872304, 52.303989502372005, 50.95773687576036, 49.52952245715181, 48.25753246819319, 47.02133294878489, 45.86077866016264, 44.571416620448616, 43.23087662380618, 41.82927244243032, 40.53590362370663, 39.28465163640476, 38.10947618732635, 36.81381445581859, 35.46392217880573, 34.08985345781382, 32.79517147682144, 31.557363108661917, 30.349921971865626, 29.050233922553502, 27.73019247911614, 26.355765446940183, 25.080153168575393, 23.82591806909855, 22.60371346508063, 21.29615551839305, 19.974086816551505, 18.62508029716831, 17.350125176052174, 16.098226973542538, 14.85303191660465, 13.550201479657105, 12.221392391262484, 10.898767780087098, 9.618366897721558, 8.366916803424871, 7.106417395240285, 5.794364945770525, 4.476579497687922, 3.1701908698068593, 1.9033620843932084, 0.63788321900131])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_02 'Parabola'
   */
  test('SystematicAndRandomNoisyFirstDerivative_02: Quadratic TS Estimation applied to the parabola', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, parabola, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 183) // Theoretical value: 182, error: 0.55%
    testCurveAverage(curveMetrics, 51.20827214370373) // Theoretical value: 51.55427781937261, error: -0.67%
    testCurvePeak(curveMetrics, 77.37359315934435) // Theoretical value: 77.29859695091184, error: 0.097%
    testCurvePeakPosition(curveMetrics, 0.489010989010989) // Theoretical value: 0.5027624309392266, error: -2.74%
    testCurve(curveMetrics, [0.012437227117528593, 1.6984047242349405, 3.3149815784512997, 4.939241822675153, 6.587001769203564, 8.241261596506467, 9.858002828499663, 11.395897939250595, 12.914097756711902, 14.453205233603022, 16.0119552378317, 17.5584337923128, 19.04847887294335, 20.45709011521084, 21.847410806174032, 23.285136549947865, 24.76055118271306, 26.189119519733616, 27.568963472630184, 28.848865085246796, 30.112533145442068, 31.45342828750222, 32.83938969726793, 34.160284879351195, 35.40434601646272, 36.547885856582056, 37.70685126058048, 38.94648702825157, 40.23792594661414, 41.46007331564568, 42.59371084710079, 43.59080307243933, 44.65210367687396, 45.76313521434492, 46.963525523306814, 48.062284559054476, 49.101054788343944, 49.975119753017694, 50.89257266808001, 51.92248664284419, 53.04208935095008, 54.00391744139272, 54.93577114434756, 55.67639774756306, 56.46404290912763, 57.39083069971787, 58.40466497031447, 59.28886580085116, 60.07557915580621, 60.705830152763916, 61.39575256838371, 62.22381200562043, 63.155496392597996, 63.898235567869484, 64.53646230134402, 65.06457882337995, 65.6530476294643, 66.32716812496957, 67.16987691225327, 67.81348037673877, 68.36799316068215, 68.75284970910005, 69.23496383606411, 69.82052216911939, 70.53497986332076, 71.07345929189339, 71.5240144758659, 71.78808616394538, 72.1615273624707, 72.62242298933288, 73.20359922038182, 73.64731749737163, 73.97788298316726, 74.11711950520184, 74.35118913385625, 74.7353362107099, 75.23338884338538, 75.546761042324, 75.74958288914019, 75.78138373115289, 75.94506712447595, 76.19120839325203, 76.60063559791197, 76.83672305328302, 76.93974096834245, 76.81681123510307, 76.89026437508872, 77.00419549306758, 77.29310630611567, 77.37359315934435, 77.3521705693102, 77.10532833842245, 77.04930598136201, 77.08201075534618, 77.22448375178607, 77.24880268057112, 77.15544834588437, 76.80545105168312, 76.61464964166288, 76.57797571521505, 76.62788983557746, 76.48413047411452, 76.2308104210789, 75.80641936947644, 75.48813741658134, 75.33009998292071, 75.27159984293105, 75.01585632247108, 74.63874695930912, 74.12722814125745, 73.69005907952433, 73.41499790810971, 73.21592859324777, 72.86380097370183, 72.38111979419966, 71.74175518297568, 71.26933067396742, 70.83981714789542, 70.5822996930265, 70.05362699248252, 69.48877418581793, 68.75668665958467, 68.11164786000533, 67.62626305317062, 67.20881956746665, 66.62302706942526, 65.94538826996316, 65.07855981327563, 64.3449566237937, 63.72562087514643, 63.19368899824026, 62.44724691870372, 61.634482025215604, 60.694484749895665, 59.85520018994278, 59.099153356150474, 58.47249633214479, 57.610211774190006, 56.68017526273516, 55.6686529492701, 54.72259129476316, 53.887817494950596, 53.11672698710005, 52.143625576365366, 51.118857977568084, 49.98107927329396, 48.9202297712653, 47.948884749041966, 47.04598857460897, 45.97107881716808, 44.81692373445928, 43.605049972333035, 42.42682618020535, 41.36451041944629, 40.32234023966309, 39.13802258633568, 37.897575914862614, 36.56373532421877, 35.288270354313624, 34.09843725360908, 32.91319522730848, 31.614443992639394, 30.255441293625594, 28.84185184211509, 27.46286753767569, 26.175456499026225, 24.847108820698494, 23.43610565031493, 21.95584102603567, 20.459313463778955, 18.984394223221244, 17.544410702863274, 16.105148282318936, 14.57239985588987, 12.984802112411018, 11.402280569601913, 9.832000706345212, 8.282998221967631, 6.70567187353052, 5.043895649815738, 3.349897424078705, 1.674048777617429, 0.018672729065059457])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_03 'dromedaryLeft'
   */
  test('SystematicAndRandomNoisyFirstDerivative_03: Quadratic TS Estimation applied to the dromedaryLeft', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, dromedaryLeft, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 192) // Theoretical value: 187, error: 2.67%
    testCurveAverage(curveMetrics, 48.54708816763488) // Theoretical value: 49.91674021692051, error: -2.74%
    testCurvePeak(curveMetrics, 73.86298311355557) // Theoretical value: 73.85240674945928, error: 0.014%
    testCurvePeakPosition(curveMetrics, 0.4031413612565445) // Theoretical value: 0.3763440860215054, error: 7.12%
    testCurve(curveMetrics, [0.5924372419639097, 0.5137887969539197, 0.4592570976331416, 0.429540216604714, 0.421765304874806, 0.4133492666787042, 2.5398303716200807, 4.553478639571942, 6.495495087510163, 8.44743605118759, 10.422794364493814, 12.39308681410885, 14.303658991922674, 16.108824397353082, 17.896787837169136, 19.694964964739206, 21.519712303277736, 23.32508999468967, 25.034761258671647, 26.644593105563082, 28.2312845527608, 29.881150558163895, 31.555982666715273, 33.175000554087035, 34.7051037178918, 36.128096883786434, 37.52129699232252, 38.992904431114134, 40.53929065700005, 41.967815752822936, 43.29669332457665, 44.52469360174085, 45.73834835143232, 47.05736651248678, 48.42862774894714, 49.69722958599204, 50.85805965164506, 51.84323918767082, 52.88358570395006, 54.03750495718775, 55.26410027208883, 56.35019079816328, 57.332147127393576, 58.14208209805712, 58.984934684024566, 59.96746712052453, 61.05722662561734, 61.9327402259008, 62.75145157235326, 63.35354688521071, 64.01630276221047, 64.81682845870094, 65.73074089912204, 66.45473251126475, 67.0818749296894, 67.51531788270985, 68.00167284246285, 68.64817007002773, 69.37448883678958, 69.91490977701092, 70.32155810069705, 70.58652386215724, 70.90830430218446, 71.34329496907148, 71.95083260250307, 72.28538894111082, 72.55795257051457, 72.60725256580483, 72.74615606134623, 73.05222640344314, 73.45100182801481, 73.62018503297617, 73.7192718008977, 73.58033734805838, 73.56074130794764, 73.64776217295359, 73.86116688991203, 73.86298311355557, 73.74589411705811, 73.46045220674617, 73.23675216265106, 73.19401208605531, 73.24397838973294, 73.03923179263322, 72.73690438315572, 72.27705132837042, 71.93573642371686, 71.67970019113817, 71.55632220892251, 71.22212258063087, 70.7639661373748, 70.070621008354, 69.55184930809021, 69.13705568438453, 68.78894944930938, 68.25689382688904, 67.61516477824787, 66.74827936454184, 66.05398011882728, 65.4668788914736, 64.90645502182525, 64.24039183592969, 63.43935269710416, 62.4221215107134, 61.53314781837657, 60.773522354295054, 60.09144607329971, 59.13038198470234, 58.15316755666557, 57.0074440903652, 55.91477826119119, 54.97550717798257, 54.09018814313833, 53.00994713406818, 51.80739535063866, 50.52889179785531, 49.279471630420616, 48.14617559280407, 47.0253060941682, 45.77534738676762, 44.440451004380094, 43.20981153397308, 42.2040748283182, 41.63135235899521, 41.4230676121137, 41.430396474639785, 41.70335101982477, 42.06786004434606, 42.905346798212236, 43.89259083342023, 45.07985956432658, 46.23203150459368, 47.2045751103549, 48.05121121731362, 48.865227517337814, 49.76063366101975, 50.65433171234284, 51.45462994870615, 52.06977800721499, 52.533760776555205, 53.00728502016703, 53.53653574195881, 54.095462464812144, 54.54164922701811, 54.79400634123665, 54.90616355422654, 55.017166634978494, 55.240849733541694, 55.43772633498486, 55.522378386214605, 55.42052891935002, 55.18193500485184, 54.968276114915966, 54.803900705843134, 54.631547310127786, 54.34946536534708, 53.8405945620395, 53.281177565764, 52.72892025435789, 52.21409940604161, 51.698583406300294, 51.05108131692684, 50.22836955940987, 49.29087675988245, 48.35948552070205, 47.51438592579282, 46.622785692600004, 45.60911382924897, 44.41757443802264, 43.13985798374797, 41.86216070580832, 40.654461092644155, 39.42542133056324, 38.037950407553026, 36.5054087959989, 34.89422787247773, 33.259580082760465, 31.683820775894503, 30.10432230966049, 28.32562471557506, 26.449849778258226, 24.527196348413298, 22.548405221989725, 20.616282457333654, 18.639970614461078, 16.511896351994153, 14.262936882243991, 12.008895465598044, 9.71227964661395, 7.461040585960546, 5.083926841046434, 2.539115592679849])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_04 'dromedaryRight'
   */
  test('SystematicAndRandomNoisyFirstDerivative_04: Quadratic TS Estimation applied to the dromedaryRight', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, dromedaryRight, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 191) // Theoretical value: 186, error: 2.69%
    testCurveAverage(curveMetrics, 48.94833659798279) // Theoretical value: 50.25793804487598, error: -2.61%
    testCurvePeak(curveMetrics, 71.76847450748534) // Theoretical value: 71.76586818655701, error: 0.0036%
    testCurvePeakPosition(curveMetrics, 0.6263157894736842) // Theoretical value: 0.6270270270270271, error: -0.11%
    testCurve(curveMetrics, [3.840305758101584, 3.733574135034237, 3.6285158735447256, 3.5760825322691074, 3.570658694448853, 3.547186220448933, 6.171603264641238, 8.6262911235444, 10.958800740295658, 13.328870760087746, 15.673500961157393, 18.002458106733222, 20.219230301962575, 22.287245175790133, 24.300821874292392, 26.355153364355033, 28.38073437980524, 30.353838828450975, 32.178905610704604, 33.87805259405431, 35.51528705172906, 37.244018076300456, 38.93484325479121, 40.564494897764135, 42.04183417057385, 43.36249517657365, 44.64456735341409, 46.00814641782508, 47.36317734480823, 48.644057212615955, 49.723008231067794, 50.68784593913652, 51.64881740530407, 52.64488317197048, 53.66727534913801, 54.60845065432348, 55.32276105576781, 55.90930955373035, 56.49593943887587, 57.14428741422254, 57.85581707469743, 58.412580742896836, 58.77409681051092, 58.9939596570986, 59.226077971648046, 59.546606691282726, 59.88923248993203, 60.08269096907218, 60.081408117115544, 59.94402363978042, 59.808146893603784, 59.793881672077696, 59.7631138657323, 59.61464668289586, 59.292031452582954, 58.786694124274945, 58.32233644798586, 57.945529045633776, 57.56684875732873, 57.036418253314395, 56.33295677753099, 55.48611311376213, 54.66100049291434, 53.92834268205367, 53.18230044564172, 52.29632781770006, 51.22401776431206, 50.05102388128315, 48.89170256070032, 47.80485264652284, 46.76178552224081, 45.70631535416597, 44.68429114137957, 43.84462430238198, 43.38050869778955, 43.51017902203813, 43.98498717162212, 44.53037955735711, 45.305032253027356, 46.299812175676855, 47.35517931798688, 48.58570414835949, 49.89001190864718, 51.04988452921465, 52.12096163861562, 53.025339842821325, 54.01179352937954, 55.047318943588756, 56.1997340672486, 57.21163849544605, 58.10483981338313, 58.78374434742369, 59.56674159547956, 60.471589026329845, 61.43134096389781, 62.24247777441422, 62.98760517595359, 63.440617265110774, 64.05989640685381, 64.77225163973591, 65.53809091370348, 66.22155170866779, 66.78066817538378, 67.08181671809807, 67.49877155046443, 68.07649827779136, 68.71558261115962, 69.15723326289083, 69.52486965701206, 69.6631999870612, 69.89745408392912, 70.25816922288735, 70.73964618467744, 71.00628957575748, 71.16047912680591, 71.14433879540371, 71.18782648524126, 71.39314344705215, 71.67487492131181, 71.76847450748534, 71.74862022595957, 71.54342828267923, 71.45875913991888, 71.45633283011057, 71.62320983184932, 71.50056639452131, 71.30648791000257, 70.93473232496736, 70.62331325009299, 70.49784930921, 70.45629964414076, 70.1909031235772, 69.81928728137183, 69.24846077921532, 68.77667725741065, 68.46580741776106, 68.22887233915401, 67.7490649895062, 67.19744098282078, 66.46010918871791, 65.79993320528925, 65.3037110330651, 64.89741025660305, 64.2509276400511, 63.51115146350559, 62.63491964450145, 61.80509711893739, 61.16182901684012, 60.573304546597804, 59.73120446992914, 58.830214309760166, 57.77348331954016, 56.795131815154704, 55.91890258668742, 55.113376114633326, 54.11799375911643, 53.01459568896925, 51.81191489024938, 50.66505568404361, 49.62756831938937, 48.63567939805843, 47.44691103889558, 46.194868754864004, 44.80469139826933, 43.488617116952284, 42.26196059136667, 41.03749077799388, 39.68243194678996, 38.23395841755348, 36.71109087020558, 35.2268109563706, 33.840593531398326, 32.417785806708935, 30.876136970403167, 29.24874178024791, 27.582023417138004, 25.922082173310514, 24.32550970087911, 22.721627779278833, 21.001041481205647, 19.19065305512794, 17.37068981514406, 15.570181992239924, 13.776101859078182, 11.970876915855285, 10.047805974027938, 8.075074598261239, 6.102533003406933, 4.146582685330031, 2.196839133823346, 0.16327603677726188])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_05 'Camel'
   */
  test('SystematicAndRandomNoisyFirstDerivative_05: Quadratic TS Estimation applied to the Camel', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, camel, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 194) // Theoretical value: 191, error: 1.57%
    testCurveAverage(curveMetrics, 48.26587161403986) // Theoretical value: 49.100925882880986, error: -1.70%
    testCurvePeak(curveMetrics, 79.3914628204269) // Theoretical value: 79.57060560829436, error: -0.23%
    testCurvePeakPosition(curveMetrics, 0.24870466321243523) // Theoretical value: 0.23684210526315788, error: 5.01%
    testCurve(curveMetrics, [7.851823852908147, 7.701958544459345, 7.601439310666976, 7.579333593309533, 7.551967895077878, 7.538333643728196, 10.850960927497955, 13.924114838278426, 16.910159160385675, 19.92412556028109, 22.891005249452014, 25.840882939697305, 28.649725163527417, 31.260920891539826, 33.81715248479561, 36.416861596144344, 38.991984472497634, 41.512007984013245, 43.81457713054158, 45.960448935814824, 48.04663322498209, 50.23055373274909, 52.37916104533082, 54.46579589819516, 56.321047389176634, 58.01345855423376, 59.638930013680366, 61.3567770980147, 63.09688045240876, 64.72138650101547, 66.09069759198869, 67.30758582023927, 68.51705998832549, 69.80758972543174, 71.11393758309535, 72.31382431423765, 73.23620880266577, 73.97056363772006, 74.72342433512742, 75.55283556192308, 76.48085124484896, 77.19707704707672, 77.65971069706588, 77.9411819744794, 78.24102138769986, 78.65752422413358, 79.12472560833635, 79.3791859874203, 79.3914628204269, 79.21840961291929, 79.04703587728207, 79.04242349136585, 79.03611000290941, 78.85494835373103, 78.45304152309338, 77.82320690029901, 77.24466595801928, 76.79121217786829, 76.32720330176767, 75.67513311555126, 74.80810344063646, 73.73157990529731, 72.70179693195111, 71.78339783789559, 70.86900246931764, 69.7751530444836, 68.4192715371201, 66.94507389563779, 65.49335027442984, 64.15525900451384, 62.78141705235796, 61.2030207251297, 59.41457132564631, 57.51194112792993, 55.62761620151325, 53.8047901885614, 52.000283897447105, 49.928548365588966, 47.67721557322133, 45.37342549537817, 43.0611139148898, 40.767817685607554, 38.477714090994525, 35.95544402545265, 33.27760687324955, 30.550168240832946, 27.793522509851286, 25.07841100546017, 22.312526060868663, 19.30869753457725, 16.181967077361747, 13.050795395419215, 9.913014857394614, 6.768704809655105, 3.477254310442021, 0.12306611411605672, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2.776173506104783, 6.030146569276127, 9.304654249878922, 12.457041394869094, 15.376871351900718, 18.21995258392988, 21.088849594695745, 23.917309306809074, 26.719302765379126, 29.372794406012133, 31.83300659891256, 34.20398649966319, 36.6716346073317, 39.093324911838266, 41.4566996968729, 43.62137346762145, 45.625449642512976, 47.57453870103764, 49.608415997922364, 51.61875312618113, 53.51997373145558, 55.238600399553675, 56.77990310362382, 58.26699289978025, 59.85502018979919, 61.45499476586693, 62.9218579293, 64.15667753155172, 65.22843244712928, 66.25716084270472, 67.40589716591111, 68.5757412846941, 69.58706103042293, 70.37265843249202, 70.94551138640307, 71.54327905926354, 72.23389038145763, 72.9630066340326, 73.54930327411446, 73.88917408877359, 74.01112474576347, 74.1687030528767, 74.46530805792747, 74.73134109680808, 74.86963402963725, 74.74460577677519, 74.4376552454652, 74.18537651325803, 73.98051516316781, 73.79989939496102, 73.45135643303887, 72.81124456360031, 72.11006451244089, 71.41477398828337, 70.78421611651271, 70.1737800545346, 69.37230491357096, 68.33213680676307, 67.15896312703782, 66.00508947865978, 64.92486861001522, 63.824032878142944, 62.57487586000467, 61.08147625096662, 59.45616677550194, 57.85646164557869, 56.36052547285772, 54.82201387258635, 53.08735116046904, 51.15925696880308, 49.13547337664363, 47.065720729746886, 45.114607127285694, 43.110016333224024, 40.92057214146047, 38.557451095268476, 36.105346160383874, 33.62075522609646, 31.19933888858654, 28.73527484353329, 26.06118746014971, 23.24828478119855, 20.40726917660163, 17.50170355324633, 14.657191118810147, 11.706600803306912, 8.537843733172679, 5.2576610274791165, 1.9833478727709917])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_06 'Alps'
   */
  test('SystematicAndRandomNoisyFirstDerivative_06: Quadratic TS Estimation applied to the Alps', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, alps, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 191) // Theoretical value: 187, error: 2.14%
    testCurveAverage(curveMetrics, 48.89578234605142) // Theoretical value: 49.984083689549834, error: -2.18%
    testCurvePeak(curveMetrics, 87.0362567849243) // Theoretical value: 87.16761571865061, error: -0.15%
    testCurvePeakPosition(curveMetrics, 0.5263157894736842) // Theoretical value: 0.5053763440860215, error: 4.14%
    testCurve(curveMetrics, [1.33558757105805, 1.2301647828096671, 1.1595082836091652, 1.103685899809868, 1.0836204210702025, 1.0653402497473188, 3.26367162312859, 5.320474699135144, 7.2655587251296865, 9.245361992133162, 11.191118096172348, 13.129946857659478, 14.989778148481289, 16.72027251581106, 18.39565795283458, 20.100979613393843, 21.79022744105289, 23.437087584697373, 24.95826533282336, 26.365590036250374, 27.739570401126198, 29.176285916345517, 30.58173162213442, 31.938866826200528, 33.15696055638826, 34.265090452511046, 35.33168053777342, 36.46952695533547, 37.590726077876546, 38.656119315109066, 39.54928236879348, 40.363874694115346, 41.167363700845385, 41.9832647573637, 42.82977123879829, 43.596113564850384, 44.195586646166845, 44.685159285821854, 45.17128481375082, 45.709453259067566, 46.28721944356778, 46.74284523845928, 47.04239682043752, 47.22639445722726, 47.409985122682585, 47.668693209957276, 47.946570247584575, 48.091311161751854, 48.09433736737786, 47.977607447252424, 47.860823206863344, 47.83476481940599, 47.797933517867804, 47.66566609598358, 47.38833039048674, 47.01323021656791, 46.81787218064565, 46.8793238862758, 47.29877051492365, 47.871958912939206, 48.626059658353974, 49.520266104959816, 50.73965607058983, 52.402411497037114, 54.23848232897854, 56.130163412807676, 57.93092269671212, 59.534146945469516, 61.13730230790738, 62.84949688416354, 64.64236124620422, 66.23066664167476, 67.65747524761869, 68.94674785623516, 70.18295204091305, 71.56622911206509, 73.08347146942086, 74.3257031267192, 75.40611413919072, 76.32663751703029, 77.24792418278099, 78.33321719600121, 79.52168975585607, 80.44481430246876, 81.21502540032951, 81.75724862007516, 82.36280321782846, 83.13111515552997, 84.05234662451454, 84.67976403287983, 85.09533603057676, 85.26426167617217, 85.5404985036221, 86.00060643170839, 86.53739929828745, 86.841931826431, 86.97804443135959, 86.74939795702173, 86.71323714133084, 86.84481013993278, 87.0362567849243, 87.03604607408977, 86.79476084069987, 86.3348843886595, 85.99842688185737, 85.77553690281982, 85.72879139725954, 85.25915218697614, 84.76478380183286, 83.93632311458069, 83.22795951581446, 82.69478379391705, 82.25453540950217, 81.54768900500882, 80.64646607166988, 79.55595860818175, 78.537005020953, 77.68509311139555, 76.83529129410535, 75.81273714970436, 74.57745776526524, 73.18957227673532, 71.88068751815906, 70.69801283349608, 69.54245529938176, 68.1483955735802, 66.61924991429889, 64.90945754150162, 63.27565177863103, 61.75498457575793, 60.25263964550571, 58.525365620452746, 56.61686489227304, 54.638830220041285, 52.70491749744181, 50.88139983348201, 49.140363198062346, 47.460608850991065, 46.018676012511406, 44.660912867750625, 43.60473873207141, 43.154226647294266, 42.99290664989013, 42.96059997296558, 42.998000573792666, 43.03842712789009, 43.12012816336022, 43.300888979124956, 43.44513681869148, 43.50525045565611, 43.40759246683906, 43.22223470211906, 43.03832776954021, 42.88214596179763, 42.72841105919812, 42.48130443912427, 42.05634641094077, 41.58584059964474, 41.11431145630584, 40.67177606313921, 40.2262577480093, 39.67135524420728, 38.97856236763933, 38.194113986980966, 37.404421774923335, 36.69622827682829, 35.93071759759886, 35.077470470456134, 34.0715889833684, 33.00336078443651, 31.925659055618226, 30.896386336396915, 29.861095966566182, 28.692572847492684, 27.4027078837822, 26.05632979770175, 24.676211016070994, 23.346578793220658, 22.01472001721561, 20.513825514118878, 18.92809528420247, 17.319499676132438, 15.669087315917608, 14.039354066728833, 12.3800477112853, 10.57419015103278, 8.677101827725409, 6.77614506584834, 4.879021928028521, 2.9695329680272096, 0.9602242154055318])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_07 'ArtificialStroke'
   */
  test('SystematicAndRandomNoisyFirstDerivative_07: Quadratic TS Estimation applied to the ArtificialStroke', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, artificialStroke, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 175) // Theoretical value: 176, error: -0.57%
    testCurveAverage(curveMetrics, 53.962339371960404) // Theoretical value: 53.717078581905405, error: 0.46%
    testCurvePeak(curveMetrics, 90.66882411258138) // Theoretical value: 90.61841383116625, error: 0.056%
    testCurvePeakPosition(curveMetrics, 0.5114942528735632) // Theoretical value: 0.5257142857142857, error: -2.70%
    testCurve(curveMetrics, [1.6897809436850437, 3.617602949983058, 5.464642953693174, 7.335499385994977, 9.227247580446813, 11.122133511322202, 12.973520714625458, 14.736987572722942, 16.48156511429133, 18.24718898256298, 20.042124141988882, 21.814357902947027, 23.52538145867428, 25.139439693525038, 26.729070997799447, 28.38014325770097, 30.07765961711299, 31.715944889274745, 33.300053981301616, 34.76265812436135, 36.21329519319522, 37.754482497608514, 39.34837014112163, 40.86697904336964, 42.29318560129052, 43.603072452308815, 44.93151379310503, 46.35742286907998, 47.84457828794826, 49.246693220349215, 50.557731123281634, 51.69509138566164, 52.907273346021235, 54.18788574896546, 55.57061605468324, 56.83646340412905, 58.02684809281902, 59.02997567643625, 60.08006524283664, 61.267590656338065, 62.55803684871873, 63.663535378035064, 64.73697813679776, 65.58559268959095, 66.4924828462938, 67.55611405915127, 68.72490693681834, 69.74540883115728, 70.6482887031802, 71.37008507972287, 72.16383353161706, 73.1194605672515, 74.19638372350727, 75.05250640821363, 75.78865487212516, 76.39256371198448, 77.07292404092121, 77.84749832291382, 78.82320969292091, 79.56630233827786, 80.20491010925505, 80.64729992816936, 81.20363875909842, 81.88075867623382, 82.70899039940534, 83.33280811580023, 83.85281342758675, 84.15623125311521, 84.58876004675687, 85.12233764795607, 85.79784709726572, 86.31429285890462, 86.69616021939478, 86.85783363995463, 87.13004691111198, 87.57629623308964, 88.15749829328459, 88.524884350318, 88.76194283237817, 88.79921382963482, 88.9905879679979, 89.27980732470328, 89.76078693406338, 90.03954668404008, 90.16277347693784, 90.02219899186198, 90.11207652762656, 90.24844123728288, 90.59226207758194, 90.66882411258138, 90.61092582206331, 90.14870060566986, 89.7030328635241, 89.48063621791073, 89.1471197924374, 88.53059033944527, 87.60930977644907, 86.44332006901246, 85.36805427975796, 84.38368173422838, 83.47780481358535, 82.42364467742564, 81.20959836497093, 79.88445505029507, 78.74165023411712, 77.70537197511709, 76.80044722140718, 75.70533781904516, 74.52351027267215, 73.20517285516905, 72.06951140250179, 71.0103516560017, 70.07515440862696, 69.00488833222548, 67.81428052904084, 66.52457895685971, 65.40336528721679, 64.33599777465425, 63.423997263992966, 62.312880373747845, 61.162138080415446, 59.87117172914846, 58.731326656287195, 57.70229549185564, 56.737878691935336, 55.666130372090535, 54.484050353179626, 53.24270677332241, 52.093982393039255, 51.042520001259476, 50.057131030272345, 48.95861452671386, 47.784531328664215, 46.530225959427426, 45.415187680889346, 44.35118996435217, 43.35674271433628, 42.24915621847056, 41.08987673497414, 39.86543556059084, 38.77072768451403, 37.702708613344726, 36.695251048005346, 35.579881050733036, 34.42578354292897, 33.22367323201712, 32.11085887282893, 31.030296288690806, 30.01038410539438, 28.890131138463346, 27.729646502837113, 26.551841134441105, 25.439379259116976, 24.367536739019357, 23.32107512065481, 22.19507812139112, 21.06052097403621, 19.88220371029543, 18.7829448668317, 17.699985633146127, 16.63908371754445, 15.512100380551388, 14.372330752280362, 13.222943136754978, 12.117084495445212, 11.037920618187442, 9.95480971897814, 8.83200548216685, 7.696004374305204, 6.553207499620115, 5.455162428298635, 4.363414886573608, 3.2701937283894154, 2.1411786526177963, 1.0036052651192477])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_08 'cleanSimulatorDrive'
   */
  test('SystematicAndRandomNoisyFirstDerivative_08: Quadratic TS Estimation applied to the cleanSimulator', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 183) // Theoretical value: 182, error: 0.55%
    testCurveAverage(curveMetrics, 51.20827214370373) // Theoretical value: 51.55427781937261, error: -0.67%
    testCurvePeak(curveMetrics, 77.37359315934435) // Theoretical value: 77.29859695091184, error: 0.097%
    testCurvePeakPosition(curveMetrics, 0.489010989010989) // Theoretical value: 0.5027624309392266, error: -2.74%
    testCurve(curveMetrics, [0.012437227117528593, 1.6984047242349405, 3.3149815784512997, 4.939241822675153, 6.587001769203564, 8.241261596506467, 9.858002828499663, 11.395897939250595, 12.914097756711902, 14.453205233603022, 16.0119552378317, 17.5584337923128, 19.04847887294335, 20.45709011521084, 21.847410806174032, 23.285136549947865, 24.76055118271306, 26.189119519733616, 27.568963472630184, 28.848865085246796, 30.112533145442068, 31.45342828750222, 32.83938969726793, 34.160284879351195, 35.40434601646272, 36.547885856582056, 37.70685126058048, 38.94648702825157, 40.23792594661414, 41.46007331564568, 42.59371084710079, 43.59080307243933, 44.65210367687396, 45.76313521434492, 46.963525523306814, 48.062284559054476, 49.101054788343944, 49.975119753017694, 50.89257266808001, 51.92248664284419, 53.04208935095008, 54.00391744139272, 54.93577114434756, 55.67639774756306, 56.46404290912763, 57.39083069971787, 58.40466497031447, 59.28886580085116, 60.07557915580621, 60.705830152763916, 61.39575256838371, 62.22381200562043, 63.155496392597996, 63.898235567869484, 64.53646230134402, 65.06457882337995, 65.6530476294643, 66.32716812496957, 67.16987691225327, 67.81348037673877, 68.36799316068215, 68.75284970910005, 69.23496383606411, 69.82052216911939, 70.53497986332076, 71.07345929189339, 71.5240144758659, 71.78808616394538, 72.1615273624707, 72.62242298933288, 73.20359922038182, 73.64731749737163, 73.97788298316726, 74.11711950520184, 74.35118913385625, 74.7353362107099, 75.23338884338538, 75.546761042324, 75.74958288914019, 75.78138373115289, 75.94506712447595, 76.19120839325203, 76.60063559791197, 76.83672305328302, 76.93974096834245, 76.81681123510307, 76.89026437508872, 77.00419549306758, 77.29310630611567, 77.37359315934435, 77.3521705693102, 77.10532833842245, 77.04930598136201, 77.08201075534618, 77.22448375178607, 77.24880268057112, 77.15544834588437, 76.80545105168312, 76.61464964166288, 76.57797571521505, 76.62788983557746, 76.48413047411452, 76.2308104210789, 75.80641936947644, 75.48813741658134, 75.33009998292071, 75.27159984293105, 75.01585632247108, 74.63874695930912, 74.12722814125745, 73.69005907952433, 73.41499790810971, 73.21592859324777, 72.86380097370183, 72.38111979419966, 71.74175518297568, 71.26933067396742, 70.83981714789542, 70.5822996930265, 70.05362699248252, 69.48877418581793, 68.75668665958467, 68.11164786000533, 67.62626305317062, 67.20881956746665, 66.62302706942526, 65.94538826996316, 65.07855981327563, 64.3449566237937, 63.72562087514643, 63.19368899824026, 62.44724691870372, 61.634482025215604, 60.694484749895665, 59.85520018994278, 59.099153356150474, 58.47249633214479, 57.610211774190006, 56.68017526273516, 55.6686529492701, 54.72259129476316, 53.887817494950596, 53.11672698710005, 52.143625576365366, 51.118857977568084, 49.98107927329396, 48.9202297712653, 47.948884749041966, 47.04598857460897, 45.97107881716808, 44.81692373445928, 43.605049972333035, 42.42682618020535, 41.36451041944629, 40.32234023966309, 39.13802258633568, 37.897575914862614, 36.56373532421877, 35.288270354313624, 34.09843725360908, 32.91319522730848, 31.614443992639394, 30.255441293625594, 28.84185184211509, 27.46286753767569, 26.175456499026225, 24.847108820698494, 23.43610565031493, 21.95584102603567, 20.459313463778955, 18.984394223221244, 17.544410702863274, 16.105148282318936, 14.57239985588987, 12.984802112411018, 11.402280569601913, 9.832000706345212, 8.282998221967631, 6.70567187353052, 5.043895649815738, 3.349897424078705, 1.674048777617429, 0.018672729065059457])
  })
})

describe('Test behaviour of the TSQuadraticSeries with the basic curves for the second derivatives, with systematic and random noise', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_01 'Basic Pyramid'
   */
  test('SystematicAndRandomNoisySecondDerivative_01: Quadratic TS Estimation applied to the Pyramid', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, pyramid, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 194) // Theoretical value: 174, error: 11.49%
    testCurveAverage(curveMetrics, 55.85266194572444) // Theoretical value: 54.31160053895574, error: 2.84%
    testCurvePeak(curveMetrics, 163.91370249782057) // Theoretical value: 108.33518183950437, error: 51.30%
    testCurvePeakPosition(curveMetrics, 0.46632124352331605) // Theoretical value: 0.5202312138728323, error: -10.36%
    testCurve(curveMetrics, [42.99983342903957, 44.68962345408374, 0, 0, 0, 11.504083007819766, 61.30945654264146, 55.45178585622658, 15.251904289662274, 0, 0, 12.434797658715949, 58.6781654358944, 63.37098384829953, 15.281580209923618, 0, 0, 17.84494250475487, 70.27743778706107, 70.27743778706107, 26.02076433599909, 0, 0, 36.724462313199616, 77.8849547812707, 79.09722727757074, 33.41249914892706, 0, 0, 33.90280003624081, 81.76246966380589, 87.39936084976014, 40.88572987463978, 0, 0, 38.638668985815215, 80.80486998526774, 87.87762766486114, 37.929109956349464, 0, 0.6433014023414356, 40.511715325325156, 85.26616099421719, 100.55218809766848, 57.01069613903401, 15.19337507185563, 25.243376711189967, 65.41379527266145, 108.23486315524418, 107.32820506358428, 55.148996621422924, 10.334782298298327, 7.749128197786169, 60.16605116978178, 109.47205424597891, 119.80630486655438, 68.66036057918839, 20.037071415686494, 39.929179596004175, 73.80990110465318, 119.97172459197256, 133.72276738658093, 73.42353406037233, 38.74949559460901, 45.333338621324216, 76.29026424649375, 137.37180965701646, 142.44824761783747, 90.09788723835409, 48.84164646798742, 44.42426663022805, 91.04809969324825, 142.619568144031, 143.51505990675003, 86.26160072679026, 41.44735971711626, 41.90123597437052, 95.96318047964307, 152.940736767193, 159.10477618824052, 100.71550092436601, 44.476839278072596, 55.49751341559811, 100.71550092436601, 150.90784791090687, 157.293006493267, 92.66296163436613, 42.183800864474904, 54.8598327428809, 93.51327957179043, 163.91370249782057, 159.99129840790587, 110.70989915223926, 53.923748809336644, 60.41120780722187, 103.31589788761795, 151.5066102884257, 152.4992591139353, 98.16694812684645, 45.61390552521573, 51.597977057861044, 95.6920482070999, 146.5505702544785, 154.45456947391415, 86.74303817368786, 44.92327933962532, 26.304020380212386, 74.99891354800025, 139.4476084981839, 135.07661480846554, 75.92791656806263, 26.362541175080523, 32.24484134292689, 88.48762279533268, 142.00490306558743, 143.23916618129402, 82.89008667660565, 25.419632391283407, 21.691533420452984, 75.35914267622272, 132.87500561865974, 134.04134937270564, 69.20701228339473, 14.628710159816126, 12.333190237061475, 65.41234228519929, 118.08114599249501, 118.28869862297896, 59.0520909634394, 0, 0, 49.423155068037595, 112.03910712102328, 114.57201202251868, 47.62894782730008, 0, 0, 49.07514862374438, 115.9117843935387, 104.35276058964311, 38.565329008989735, 0, 0, 34.63973545433514, 94.96025275861297, 100.0986986066658, 41.78728078895436, 0, 0, 39.678164897375154, 100.6843408893503, 94.17334177337078, 33.112758304633104, 0, 0, 20.692062500923072, 81.68680584320538, 71.81688793563876, 17.929092187091186, 0, 0, 26.98709186464032, 76.83916881052005, 82.19391276975213, 26.98709186464032, 0, 0, 5.164962866140897, 60.07308779049746, 61.88875898548774, 4.17446166764058, 0, 0, 0, 49.29614451854917, 63.8325330013817, 5.086198344043417, 0, 0, 0, 51.89436570918723, 58.18022761592222, 0, 0, 0, 0, 59.51293846376599, 46.711267186439166, 0, 0, 0, 0, 22.833875982524752, 27.017846764152008])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_02 'Parabola'
   */
  test('SystematicAndRandomNoisySecondDerivative_02: Quadratic TS Estimation applied to the parabola', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, parabola, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 199) // Theoretical value: 182, error: 9.34%
    testCurveAverage(curveMetrics, 53.115414794398625) // Theoretical value: 51.55427781937261, error: 3.03%
    testCurvePeak(curveMetrics, 142.16305473102295) // Theoretical value: 77.29859695091184, error: 83.91%
    testCurvePeakPosition(curveMetrics, 0.42424242424242425) // Theoretical value: 0.5027624309392266, error: -15.62%
    testCurve(curveMetrics, [10.786268827979708, 3.8570768828602144, 0, 0, 2.5239468722793443, 47.7296170398705, 51.545336649452075, 2.719025345000521, 0, 0, 19.11116189280965, 68.9726734115892, 64.29637791157201, 22.80330203126747, 0, 0, 21.25659708121116, 67.58507046547132, 73.14655350089978, 24.791061885995756, 0, 0, 27.88727314396548, 80.57973157576596, 80.57973157576596, 36.197111904804274, 0, 5.583227747677128, 47.113589066994955, 88.62756214728151, 89.93583957289957, 43.68411560283262, 0, 3.5808325086704698, 43.87619803077909, 92.30061796593449, 98.0142249205324, 50.629303475406466, 7.1662284942498555, 1.9093851219712952, 47.73097649811752, 90.06546698544219, 97.02514757022948, 46.624203133734845, 0.6803497508956833, 7.597777493945112, 47.71911327670115, 93.29041053457954, 108.28043450855144, 63.3536348668117, 20.779371698968802, 30.667660274181692, 71.06258249869046, 113.79909333157389, 112.29954019367652, 59.63813200508475, 13.047156811291888, 9.26655237518434, 61.91801977374979, 112.76864106663018, 122.04364498183637, 69.76010451877629, 19.522234442227877, 37.46458059377133, 72.65703785392255, 119.78774863283758, 132.67171813710536, 69.68046977022415, 34.89327186536562, 39.65902254846051, 71.54548707211978, 131.6882228718622, 135.35216454366673, 82.13664241439491, 39.26339685873564, 34.2491105698241, 82.13664241439491, 131.70539096988875, 131.23252361512738, 74.23387029957598, 28.048270690572927, 25.796880272909384, 79.06417867402567, 137.31947740652274, 142.16305473102295, 80.03024193335679, 24.43165364447056, 33.256308532075124, 80.03024193335679, 129.6612995397063, 131.07071144870764, 66.02578872881108, 17.000983899312246, 26.311957028755145, 66.02578872881108, 136.2901989926192, 131.5754356092582, 82.37758022975984, 25.651801936104373, 34.319183985857784, 78.34261927494148, 126.0094643180181, 128.53333277252628, 75.50084852461305, 24.38133519099332, 33.75964023843428, 76.28837099423723, 127.19105188499339, 138.24808344421348, 69.31224140523265, 28.90515846966324, 13.593920810259288, 60.950245708432945, 126.07201478319824, 125.4037091225421, 65.55700863356029, 15.877485497813954, 25.192875782489473, 80.47366794789481, 134.28729542916136, 136.79901699116772, 77.40616196175604, 20.719495650046788, 17.87967137863044, 71.998433460559, 129.81908747635651, 131.07477368061382, 68.33616780520035, 14.340743580140547, 13.686397759675339, 65.83654755054664, 118.34368643135215, 119.86147683061527, 60.65142269520729, 1.4688641644048217, 1.4688641644048217, 53.11979225713051, 115.01334059529285, 119.40177530546318, 52.36517689299697, 0, 6.900177888499771, 55.95269697412113, 121.77841231379679, 111.46581680455273, 45.83911963756698, 0, 0, 42.98295787485751, 102.81280535463762, 108.30126072388539, 50.86619327962566, 2.765121718871001, 0, 49.40407366577765, 109.71843847423034, 103.8585016662343, 43.02579488336339, 0, 0, 31.037903743492286, 91.7688346249311, 81.94652692655546, 28.29446498271114, 0, 0, 37.033137282840016, 86.62152134270139, 91.85753629739213, 36.898366054227836, 0, 0, 14.558948950817511, 69.3448892150135, 70.4238421352853, 13.548542611498597, 0, 0, 3.264955982562612, 57.22947033932776, 71.13193183154699, 12.096342845783672, 0, 0, 0, 57.778153749610176, 62.903759545115165, 0, 0, 0, 0.9808118097214452, 62.71764058852612, 47.69351454885834, 0, 0, 0, 0, 22.014407504074548, 25.141772825969063])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_03 'dromedaryLeft'
   */
  test('SystematicAndRandomNoisySecondDerivative_03: Quadratic TS Estimation applied to the dromedaryLeft', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, dromedaryLeft, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 199) // Theoretical value: 187, error: 6.42%
    testCurveAverage(curveMetrics, 52.23255903137818) // Theoretical value: 49.91674021692051, error: 4.64%
    testCurvePeak(curveMetrics, 137.5581102516562) // Theoretical value: 73.85240674945928, error: 86.26%
    testCurvePeakPosition(curveMetrics, 0.42424242424242425) // Theoretical value: 0.3763440860215054, error: 12.73%
    testCurve(curveMetrics, [12.264224574069688, 6.554723273760236, 0, 0, 5.694657150012483, 50.862339385806436, 56.42223865006645, 7.587759486995273, 0, 0, 24.56969854173491, 74.47231988720198, 70.73739088968635, 28.22249307445955, 0, 0, 27.693298246758694, 74.08809735360254, 80.38029248653862, 31.859501713729173, 0, 0, 35.50652807844397, 88.32465951340673, 88.32465951340673, 43.956164646024696, 0, 13.41131728135828, 55.27267811015972, 97.10145845621571, 98.6352230748017, 51.912375636209845, 4.187318808074847, 11.47757234342285, 52.165963202193396, 100.84550430702973, 106.85235519522175, 58.92582413629575, 15.057965221346624, 9.54960943962589, 55.82042347320176, 98.36575244972062, 105.46666376211499, 54.6109542757935, 7.809133280664149, 14.636555090480943, 55.122057661390585, 101.20715900003518, 116.21129584280744, 70.70878127124655, 27.52416184473459, 37.17848270181737, 77.88972584920967, 120.78369133453069, 118.9230133708295, 65.96551213193905, 18.202157502978082, 14.151992617525547, 66.88436506579, 118.73198042441062, 127.56161208901756, 74.45699221273168, 23.13177248916176, 40.15790451084007, 76.14098054079389, 124.14370752441397, 136.4439127033355, 72.73845409451161, 36.946845628599235, 41.20630331638138, 73.3544212482418, 133.4463559069527, 136.47077323975992, 81.819876185628, 38.56756498802625, 33.26569295311877, 81.75235376228991, 130.81357926808124, 129.67046963937713, 72.4549615933131, 25.099261183432176, 21.62549946680207, 74.65572454085037, 134.02898652080268, 137.5581102516562, 73.9037947498112, 17.918565296309232, 25.519967611922162, 73.63472714390807, 122.61876684574867, 122.60969056525656, 56.49873287231277, 7.717136433263585, 14.935762673610203, 56.49873287231277, 126.3887185252768, 120.26062372267037, 69.19441253072272, 11.533532236409158, 19.14112753244929, 62.780155958357525, 111.33128389398514, 112.4136034366121, 58.75581797514201, 5.793637715367498, 13.752855673505573, 57.14897381713428, 107.98783712750628, 115.48395280031471, 47.82477839288337, 6.527526957957301, 0, 37.42643772361175, 101.41115271729447, 97.06949959100248, 38.533344749103335, 0, 0, 51.47189381287778, 104.40952545334099, 106.38287612910992, 49.90735917908566, 0, 0, 45.913093625495186, 106.2939389248339, 107.79134800667823, 49.57335123826949, 0, 0, 51.08821608217496, 103.84479341337394, 107.60663908376162, 47.923292797095826, 0, 0, 47.60943336161779, 105.8698836731088, 115.18787517462673, 47.60943336161779, 0, 9.178197248628017, 57.870385353854516, 118.97723550991333, 114.08647023521745, 50.161717089877094, 0.7682337596729982, 0, 48.281914617397916, 107.63768189029403, 114.72076361356218, 59.1298075125686, 11.402283157197008, 2.5218922021884307, 60.0241212280973, 119.13344441124093, 115.18309610402723, 54.31217025235178, 0, 0, 44.30486217608248, 104.90638048589526, 95.64775851080914, 42.03580852229318, 0, 0, 51.49486757320227, 100.28561655152404, 105.95109945205066, 51.47538167208248, 0, 0, 29.268645168650878, 83.36793369099857, 83.89379479778809, 27.681765092172824, 0, 0, 16.12270686285863, 69.46050627012812, 82.66095735538704, 23.57553624237549, 0, 0, 7.334631870181612, 67.55893916112072, 70.8780740818002, 0.09306676683569073, 0, 0, 5.68060469748297, 68.19698672452952, 49.39241747322494, 0, 0, 0, 0, 20.54288462108972, 21.35831729176913])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_04 'dromedaryRight'
   */
  test('SystematicAndRandomNoisySecondDerivative_04: Quadratic TS Estimation applied to the dromedaryRight', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, dromedaryRight, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 199) // Theoretical value: 186, error: 6.99%
    testCurveAverage(curveMetrics, 52.06390231728023) // Theoretical value: 50.25793804487598, error: 3.59%
    testCurvePeak(curveMetrics, 137.30681952064526) // Theoretical value: 71.76586818655701, error: 91.33%
    testCurvePeakPosition(curveMetrics, 0.6060606060606061) // Theoretical value: 0.6270270270270271, error: -3.34%
    testCurve(curveMetrics, [14.463081526146402, 9.799496295863541, 0, 0, 9.468205366980225, 55.22841831457877, 62.845208641891865, 13.947899335317189, 0, 0, 31.454501252691085, 81.37202910687319, 78.32040325182078, 35.05377393233029, 0, 0, 34.99463136403975, 81.5751955276529, 88.1020282576125, 39.208757861556315, 0, 0.10918225999394848, 42.47284285154871, 95.83885122347647, 95.83885122347647, 50.75134828906816, 3.629991506360618, 18.81806355701582, 61.05840948926179, 102.89298370130875, 103.70938199525874, 56.803451028353535, 9.113058878212179, 14.778907147659076, 55.37224837587688, 104.34196976202071, 109.99850247948558, 61.0424517017316, 16.91408283400095, 10.179357293637898, 55.81836848296671, 98.24603758737209, 104.10255807417663, 53.69451375749813, 4.2473890252643915, 10.409910310061871, 52.1143558089461, 97.42337489437307, 110.95492253704197, 65.16465280203687, 20.258632081570852, 27.93234858393684, 68.75649009538539, 110.30504987968122, 105.80719039027285, 52.54540020269916, 4.908968772098497, 0, 51.17269686465407, 101.49158362070555, 108.6595308093166, 53.750705379756056, 2.230642287945172, 15.519935556385086, 51.550540931322864, 99.41718687403473, 108.56081518553708, 46.5708076071482, 8.678167042001897, 11.938143390784283, 44.350850206974656, 102.55351230150278, 105.93202497922141, 52.74990903201735, 10.190666919711502, 6.815943973882567, 53.64187446513848, 105.92712480045057, 106.30288892343455, 48.64397231521726, 2.907147143461299, 3.8459078617940996, 57.72529717437609, 115.62863303377162, 121.29324576068444, 61.589053032100864, 5.224009902885267, 16.085369925908754, 61.589053032100864, 111.75710326761393, 115.36101521484638, 51.39363063469489, 1.1728406556027078, 13.950010590786384, 52.12410422437254, 122.58511585983752, 119.462264099176, 71.61076964958772, 16.169591370105735, 26.502422781202213, 69.62879707886046, 116.5389374693284, 119.92517796380635, 67.99166758668352, 18.466080069436117, 29.1062728072149, 71.49831186357108, 121.470158750014, 133.3718915537322, 65.3625546103039, 25.984987980644927, 11.81478875651926, 57.901186327436236, 122.98882329701144, 124.31482353231827, 64.55230673671824, 15.48866567629709, 25.71564532158454, 81.14364111656016, 134.17149950273034, 137.30681952064526, 79.24961259969056, 23.025717912526773, 20.480901680130287, 73.78687021489947, 132.1155147794633, 133.41191513974962, 72.08507632026951, 18.77732679208262, 18.71827671591631, 70.48408537454928, 122.24477111502306, 124.5240827622263, 65.59160791303819, 8.135156908981873, 8.135156908981873, 59.06063655280404, 119.90687836454532, 125.58510150979933, 58.77178179939435, 7.288164844994891, 14.584208082445375, 63.312041743444766, 127.82197830123832, 118.66015317261777, 53.33277736558328, 5.458055504051413, 0, 50.93149755993265, 110.14243943525861, 115.85305080691933, 58.9447491253447, 11.288283990655588, 0, 57.63096184169247, 117.46885835524111, 111.86980981495502, 51.30716122729678, 0, 0, 39.31285144823575, 99.78226945840942, 89.87650985063082, 36.4763885558824, 0, 0, 44.721796424946916, 94.17503261044048, 99.17542954043628, 44.3742306206903, 0, 0, 21.794385467236662, 76.2449525328376, 76.63995945375234, 20.253870038914993, 0, 0, 9.044677820373074, 62.71259463643652, 76.17635866587025, 17.10128880223604, 0, 0, 1.7826805766100096, 61.94362410475988, 66.21825794452798, 0, 0, 0, 2.885726158104834, 64.94966104467862, 48.37292476082923, 0, 0, 0, 0, 21.460686019881535, 23.69886694434266])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_05 'Camel'
   */
  test('SystematicAndRandomNoisySecondDerivative_05: Quadratic TS Estimation applied to the Camel', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, camel, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 199) // Theoretical value: 191, error: 4.19%
    testCurveAverage(curveMetrics, 53.21084430380692) // Theoretical value: 49.100925882880986, error: 8.37%
    testCurvePeak(curveMetrics, 136.82073122889392) // Theoretical value: 79.57060560829436, error: 71.95%
    testCurvePeakPosition(curveMetrics, 0.7828282828282829) // Theoretical value: 0.23684210526315788, error: 230.53%
    testCurve(curveMetrics, [17.184116852755615, 13.697109726216073, 0, 0, 14.992048495830034, 60.98135153187153, 71.75321776266247, 23.217686617070207, 0, 0, 41.93239854774467, 91.20816738394714, 89.8993453442001, 45.457495256078694, 8.307679172465646, 0, 47.25535935801719, 94.3057855542077, 102.47326245875263, 53.31950691419861, 7.53298454174992, 14.793772690496871, 58.01426506155171, 111.48661294168575, 111.48661294168575, 66.72615461118174, 19.637992139840705, 35.39191672832911, 78.28096932836061, 120.85538424529281, 122.45167645891595, 74.49896496457595, 26.285240955391057, 32.24395102882559, 73.79639201438323, 123.29773123161591, 129.50476743349287, 79.86002427768955, 34.841770119967364, 28.23454021940737, 74.99505909548736, 117.84725798582787, 124.46770728639603, 72.80899411741171, 22.389094886179485, 28.46120576880944, 71.24993814895002, 117.36315915565814, 131.4651737412184, 84.56972167640038, 38.66995690861497, 46.18490267869253, 88.00894417673341, 130.50747652499018, 125.95945144540718, 70.93609720575566, 22.326816534168692, 15.49493542250077, 69.20417438103586, 120.76242628369133, 127.8431867527633, 70.93278745451651, 18.34254844789934, 31.08490377330259, 68.13474940430375, 117.54261314290777, 126.52577564055916, 62.72312449403191, 22.834857068276, 26.067100696630277, 57.089540507772554, 114.77262963187493, 114.2338511739685, 55.41551923570084, 14.880578126964112, 3.685412302559673, 52.94148344069853, 101.00624269137099, 95.31690924602867, 35.52255177169849, 0, 0, 30.184353608398876, 90.45569932447714, 89.09964991236959, 20.14034423350259, 0, 0, 17.24159511177082, 63.26905890366446, 54.96334321887191, 0, 0, 0, 0, 52.238501793600435, 46.39156131345855, 0, 0, 0, 7.502549717917603, 51.85029123722845, 56.64057001188333, 8.319181921993598, 0, 0, 23.60575210337699, 69.99587012178824, 85.90360896717075, 20.916504936923836, 0, 0, 20.77689258409864, 86.186198589209, 92.51917765926706, 34.658856138157624, 0, 3.1157739085235314, 56.945479714222174, 109.61241565459541, 115.05666915697387, 63.78318483204441, 5.985848026231398, 8.157125149335858, 60.9428094016844, 119.67403633719104, 122.56142708753323, 66.92417834094164, 15.293372210735924, 15.708226633919754, 68.09901270682897, 119.96159171558688, 123.89591751270369, 66.1290629356924, 13.533494096920961, 15.470367070068477, 66.57386409022146, 123.32390626222623, 132.5869580783135, 66.5807496455743, 17.900377504772614, 29.158628819277332, 77.09804024527523, 136.283230182799, 132.20412749098284, 69.74875391845256, 21.13154542586807, 13.92794362254224, 67.65614173766357, 125.77784083902688, 132.90894707559954, 78.10293075149454, 31.447746327741555, 21.706848100656668, 78.58179997120529, 136.82073122889392, 132.91398134490413, 72.76490461942096, 13.438987378363043, 9.259374812784095, 62.07542747111838, 122.01492097049781, 112.33544389932274, 59.390583369126546, 2.14219595199225, 11.148819783968207, 67.26679066160338, 115.96857893891644, 120.8484068806622, 66.63218862237383, 0, 0, 43.72961717591209, 97.1602934896736, 96.02909158459858, 40.52011218464066, 0, 0, 27.290538959348225, 79.8863906923849, 92.2720410304352, 32.36711718761444, 0, 0, 15.13333996360737, 75.20372256624546, 77.0743553323939, 6.249253334409362, 0, 0, 8.120882062122323, 71.74965230835096, 50.64025663512921, 0, 0, 0, 0, 19.55600206876099, 18.768966619227186])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_06 'Alps'
   */
  test('SystematicAndRandomNoisySecondDerivative_06: Quadratic TS Estimation applied to the Alps', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, alps, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 199) // Theoretical value: 187, error: 6.42%
    testCurveAverage(curveMetrics, 52.91314802183245) // Theoretical value: 49.984083689549834, error: 5.86%
    testCurvePeak(curveMetrics, 149.3673438689402) // Theoretical value: 87.16761571865061, error: 71.36%
    testCurvePeakPosition(curveMetrics, 0.42424242424242425) // Theoretical value: 0.5053763440860215, error: -16.05%
    testCurve(curveMetrics, [12.772812190387501, 7.324629692662521, 0, 0, 6.445811515305165, 51.654776137727865, 57.08851078254365, 8.189636280762342, 0, 0, 24.945777044717083, 74.84479834001726, 70.5237572621326, 28.591126807050326, 0, 0, 27.228994569904145, 73.66712989630796, 79.17481726199175, 30.443356620691237, 0, 0, 32.818727324699566, 86.11867907171131, 86.10887178412376, 40.50512445685294, 0, 8.522616262798568, 50.359994626852185, 91.73499007320997, 92.06692910097462, 45.811243652571896, 0, 3.929864567665236, 43.9478405360132, 92.56691412981974, 97.94849231889077, 49.35323709008787, 5.777652599435614, 0, 43.90607473706221, 86.07003183730299, 91.45201035987677, 41.82086415604556, 0, 0, 40.22759795066115, 85.11049160355496, 98.21423948153159, 53.11049365312172, 8.821772926696479, 16.60635460355759, 56.9591051902406, 97.83146935460292, 95.43678744774171, 43.55675120767912, 0, 0, 47.982627310054454, 97.247666960418, 108.89726310271004, 57.2929831603098, 8.772043077438312, 30.926783369250913, 64.61109084284884, 111.23345030210118, 125.68491415183908, 65.3319133460774, 30.231645714835842, 37.74669051830661, 68.93734565785898, 130.6879278169383, 135.76555434083377, 83.08872954726414, 41.084137238378474, 36.76849880510868, 83.55945552612906, 135.30681430180948, 135.75237210321455, 78.24881841712232, 32.9372270443073, 31.971321748796818, 85.99040566728208, 143.7449989358853, 149.3673438689402, 88.41712333861554, 32.632535604883955, 41.758403065753996, 88.41712333861554, 138.0789505753284, 140.2434196548415, 75.62029103814535, 26.546013805885067, 36.026615965380444, 75.62029103814535, 145.8794903149393, 141.37917193036205, 92.10979356629265, 35.244787072890034, 43.44672666125904, 87.6814350976993, 135.44493001860826, 137.74365527641802, 84.41155739423971, 32.68479467645605, 41.12705359311028, 84.07474716445996, 134.69884426409118, 144.92794229552118, 75.74045170394558, 34.953331155503605, 18.433023125801352, 66.58719588954897, 131.0299251098055, 127.52750774888327, 68.44349007495859, 18.802858572751386, 25.506580483355275, 81.16263287180175, 134.28752262189076, 135.42242025885605, 75.66410442057067, 18.483379448658326, 14.511548040548501, 67.11048284835793, 124.1801946206111, 123.94445518138221, 60.30020196990304, 5.668366642201911, 1.3875901987124561, 53.56966674915148, 105.48632359803153, 105.48632359803153, 47.13730876726656, 0, 0, 36.613151461651356, 99.30125530063924, 104.88074263064458, 36.12674596172952, 0, 0, 45.92643330578351, 108.22699208820237, 102.83203329492315, 37.994521976873884, 0, 0, 36.24691393742862, 96.36926721119525, 103.42251677417357, 47.34396699056802, 0, 0, 48.496349054211436, 108.14634760730152, 104.16891656526035, 43.017757602870105, 0, 0, 33.26603393874397, 94.27879286235476, 85.28160022519954, 31.25526353400042, 0, 0, 42.060183800557155, 90.54357823327906, 96.6970990774669, 42.060183800557155, 0, 0, 20.254754404117563, 74.80031143026844, 76.35551705549199, 19.416090748326692, 0, 0, 9.185404743128291, 62.95966225759375, 76.69068572354973, 17.642438602552154, 0, 0, 2.49018276703209, 62.66984502950619, 67.02903026763344, 0, 0, 0, 3.493607702345684, 65.62853111755217, 48.61727712451368, 0, 0, 0, 0, 21.155922349397386, 22.9667859499164])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_07 'ArtificialStroke'
   */
  test('SystematicAndRandomNoisySecondDerivative_07: Quadratic TS Estimation applied to the ArtificialStroke', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, artificialStroke, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 199) // Theoretical value: 176, error: 13.07%
    testCurveAverage(curveMetrics, 54.46067713168997) // Theoretical value: 53.717078581905405, error: 1.38%
    testCurvePeak(curveMetrics, 157.0204964078963) // Theoretical value: 90.61841383116625, error: 73.28%
    testCurvePeakPosition(curveMetrics, 0.42424242424242425) // Theoretical value: 0.5257142857142857, error: -19.30%
    testCurve(curveMetrics, [11.74626582762712, 5.652585939590864, 0, 0, 4.676323790919465, 49.85517696446081, 54.989535115340075, 6.174741734712077, 0, 0, 23.067106392633825, 72.96016844392598, 69.14393369704683, 26.732024934265603, 0, 0, 26.16972764585919, 72.53537466084916, 78.85448345141671, 30.433633585600774, 0, 0, 34.28678469055255, 86.94106629529767, 86.94106629529767, 42.79059669779915, 0, 12.73924568504129, 54.44149831524568, 96.39428132667149, 98.19852622618532, 51.468883394230666, 3.7011977916227368, 11.51426584079598, 52.29058054322194, 100.58109646306909, 107.01305708360954, 59.413136414175526, 15.597032661416328, 10.614147632140225, 56.91740184932383, 99.59598764993224, 107.13024713221728, 56.01450294497647, 10.040966111914482, 17.0492033761672, 57.74955681843922, 103.61245139670561, 119.09372578864844, 73.93522402842069, 30.90344144330614, 40.947020454428696, 81.90082649836694, 125.4190545720693, 124.05950276887796, 70.52875135507733, 23.597129541123397, 19.962978589677565, 73.3941163748038, 124.73079635717188, 134.3513257905618, 81.46256459279158, 30.587883632496187, 48.891620565609955, 84.70507131119945, 132.4752774487551, 145.8598804896061, 82.01324593545915, 46.61866680305752, 51.12350126064078, 83.9280552785807, 145.35665996896086, 149.3514040855789, 94.97598681941128, 51.51457403688099, 46.163202276493024, 94.97598681941128, 145.79634895937215, 145.49953276000977, 87.11321856008848, 40.066194085369006, 37.67382494645692, 92.25833058742165, 151.75091533808302, 157.0204964078963, 93.33413502533992, 36.42530920904965, 45.2072366519713, 93.33413502533992, 144.10299990471424, 145.77252463663842, 79.0279814568793, 28.939830518582237, 37.89720872917221, 79.0279814568793, 150.83608871818626, 145.55402036944753, 93.8641250064335, 35.29031844193797, 42.275637827972176, 86.50408054119139, 135.98650079726048, 137.07486691532992, 81.77869960908497, 27.70925588054398, 35.12171622382931, 79.86536860302118, 131.8495489073713, 140.4057414722052, 70.5273717950698, 28.152308677441702, 10.188066540566643, 59.78826470154051, 125.77587912632612, 122.05660485375648, 61.504787053642275, 10.405696721909603, 18.148714765842357, 74.86729554993208, 129.47204804744743, 131.0591978037426, 69.52597816275119, 11.223151758502386, 7.929281980410236, 62.70743905011064, 121.24083853045855, 122.44011923946098, 57.113555911787316, 1.775189593553291, 0.25611192063580857, 53.67881533775497, 107.2981794826002, 107.62938085690098, 47.64639318490485, 0, 0, 38.66276460314917, 102.02232354769862, 105.00949788223691, 37.27457312423531, 0, 0, 39.6898600250119, 107.04864708070207, 95.71604963510964, 29.343944375953768, 0, 0, 25.905085711227986, 86.99205724687396, 92.25968664332302, 33.90845294532487, 0, 0, 32.45516557107062, 93.66545924893055, 87.49646953145833, 26.046467160996883, 0, 0, 14.365394830451274, 75.66532425861408, 66.11245482079752, 11.899940020074418, 0, 0, 22.212193864523, 71.62823837878955, 77.45621726021658, 22.212193864523, 0, 0, 1.1521380748749988, 55.87247066206697, 58.408378222401865, 0.07701731733413807, 0, 0, 0, 46.171213452248196, 61.0852694403758, 2.514062249088056, 0, 0, 0, 49.83606778080633, 56.587295236026364, 0, 0, 0, 0, 58.49659008896785, 46.404179989373056, 0, 0, 0, 0, 23.045273663168174, 27.34614947038454])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_08 'cleanSimulatorDrive'
   */
  test('SystematicAndRandomNoisySecondDerivative_08: Quadratic TS Estimation applied to the cleanSimulator', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondIntegralOfCurve(dataSeries, 0, 212, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 199) // Theoretical value: 182, error: 9.34%
    testCurveAverage(curveMetrics, 53.115414794398625) // Theoretical value: 51.55427781937261, error: 3.03%
    testCurvePeak(curveMetrics, 142.16305473102295) // Theoretical value: 77.29859695091184, error: 83.91%
    testCurvePeakPosition(curveMetrics, 0.42424242424242425) // Theoretical value: 0.5027624309392266, error: -15.62%
    testCurve(curveMetrics, [10.786268827979708, 3.8570768828602144, 0, 0, 2.5239468722793443, 47.7296170398705, 51.545336649452075, 2.719025345000521, 0, 0, 19.11116189280965, 68.9726734115892, 64.29637791157201, 22.80330203126747, 0, 0, 21.25659708121116, 67.58507046547132, 73.14655350089978, 24.791061885995756, 0, 0, 27.88727314396548, 80.57973157576596, 80.57973157576596, 36.197111904804274, 0, 5.583227747677128, 47.113589066994955, 88.62756214728151, 89.93583957289957, 43.68411560283262, 0, 3.5808325086704698, 43.87619803077909, 92.30061796593449, 98.0142249205324, 50.629303475406466, 7.1662284942498555, 1.9093851219712952, 47.73097649811752, 90.06546698544219, 97.02514757022948, 46.624203133734845, 0.6803497508956833, 7.597777493945112, 47.71911327670115, 93.29041053457954, 108.28043450855144, 63.3536348668117, 20.779371698968802, 30.667660274181692, 71.06258249869046, 113.79909333157389, 112.29954019367652, 59.63813200508475, 13.047156811291888, 9.26655237518434, 61.91801977374979, 112.76864106663018, 122.04364498183637, 69.76010451877629, 19.522234442227877, 37.46458059377133, 72.65703785392255, 119.78774863283758, 132.67171813710536, 69.68046977022415, 34.89327186536562, 39.65902254846051, 71.54548707211978, 131.6882228718622, 135.35216454366673, 82.13664241439491, 39.26339685873564, 34.2491105698241, 82.13664241439491, 131.70539096988875, 131.23252361512738, 74.23387029957598, 28.048270690572927, 25.796880272909384, 79.06417867402567, 137.31947740652274, 142.16305473102295, 80.03024193335679, 24.43165364447056, 33.256308532075124, 80.03024193335679, 129.6612995397063, 131.07071144870764, 66.02578872881108, 17.000983899312246, 26.311957028755145, 66.02578872881108, 136.2901989926192, 131.5754356092582, 82.37758022975984, 25.651801936104373, 34.319183985857784, 78.34261927494148, 126.0094643180181, 128.53333277252628, 75.50084852461305, 24.38133519099332, 33.75964023843428, 76.28837099423723, 127.19105188499339, 138.24808344421348, 69.31224140523265, 28.90515846966324, 13.593920810259288, 60.950245708432945, 126.07201478319824, 125.4037091225421, 65.55700863356029, 15.877485497813954, 25.192875782489473, 80.47366794789481, 134.28729542916136, 136.79901699116772, 77.40616196175604, 20.719495650046788, 17.87967137863044, 71.998433460559, 129.81908747635651, 131.07477368061382, 68.33616780520035, 14.340743580140547, 13.686397759675339, 65.83654755054664, 118.34368643135215, 119.86147683061527, 60.65142269520729, 1.4688641644048217, 1.4688641644048217, 53.11979225713051, 115.01334059529285, 119.40177530546318, 52.36517689299697, 0, 6.900177888499771, 55.95269697412113, 121.77841231379679, 111.46581680455273, 45.83911963756698, 0, 0, 42.98295787485751, 102.81280535463762, 108.30126072388539, 50.86619327962566, 2.765121718871001, 0, 49.40407366577765, 109.71843847423034, 103.8585016662343, 43.02579488336339, 0, 0, 31.037903743492286, 91.7688346249311, 81.94652692655546, 28.29446498271114, 0, 0, 37.033137282840016, 86.62152134270139, 91.85753629739213, 36.898366054227836, 0, 0, 14.558948950817511, 69.3448892150135, 70.4238421352853, 13.548542611498597, 0, 0, 3.264955982562612, 57.22947033932776, 71.13193183154699, 12.096342845783672, 0, 0, 0, 57.778153749610176, 62.903759545115165, 0, 0, 0, 0.9808118097214452, 62.71764058852612, 47.69351454885834, 0, 0, 0, 0, 22.014407504074548, 25.141772825969063])
  })
})

/**
 * The impulses of a chain of three strokes with the 6 impulses per revolution of the Theoretical_Model, as the Flywheel receives them.
 * Only the estimates for the impulses of the third drive are recorded, as these are the impulses of the Impulse tests in CurveMetrics.test.ts
 */
describe('Test behaviour of the TSQuadraticSeries with the impulses of a flywheel sensor for the first derivatives', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_09 'Basic Pyramid velocity'
   */
  test('ImpulseFirstDerivative_01: Quadratic TS Estimation of the velocity at the impulses of the Pyramid', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.noNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.53567831568503) // Theoretical value: 116.5297625875102, error: 0.0051%
    testCurvePeak(curveMetrics, 131.84355830384004) // Theoretical value: 131.9138794662544, error: -0.053%
    testCurvePeakPosition(curveMetrics, 0.9113924050632911) // Theoretical value: 0.9113924050632911, error: 0%
    testCurve(curveMetrics, [97.4928216319722, 97.4427089382113, 97.42042731446668, 97.42561903890804, 97.46349682380222, 97.53875399899982, 97.6516891092611, 97.80202963154069, 97.98955113532134, 98.21396972720159, 98.47494884680125, 98.77210142280288, 99.10499230642179, 99.47314094864873, 99.87602428510527, 100.31307979109295, 100.78370866894602, 101.2872791296328, 101.82312973189295, 102.39057274356793, 102.98889749148839, 103.61737366979474, 104.27525457825402, 104.96178026618634, 105.67618056052856, 106.41767795983287, 107.18549037966216, 107.9788337375926, 108.79692436919402, 109.6389812699473, 110.50422815931506, 111.39184907911465, 112.29995596578533, 113.22032689317155, 114.15021604854064, 115.07975949902982, 116.00170302627521, 116.912726345034, 117.79728831940099, 118.65455496731397, 119.48848773778582, 120.29010018068277, 121.05978001488131, 121.79839424645411, 122.5066642210619, 123.18526307440993, 123.83481965422857, 124.45592157545587, 125.04911797457942, 125.61492199675797, 126.15381304510248, 126.66623881632563, 127.15261714597949, 127.61333768161171, 128.048763400741, 128.45923198896804, 128.84505709024478, 129.20652944173034, 129.54391790255772, 129.85747038557204, 130.1474147000249, 130.41395931179642, 130.65729402746408, 130.87759060759356, 131.0750033135718, 131.24966939250282, 131.4017095034309, 131.53122808825742, 131.63831368980476, 131.7230392191222, 131.78546253708595, 131.82562704921125, 131.84355830384004, 131.8392617044064, 131.81274372139413, 131.76398895845392, 131.69301790212256, 131.6005418145233, 131.48988121696067, 131.36446480804224])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_10 'Parabola velocity'
   */
  test('ImpulseFirstDerivative_02: Quadratic TS Estimation of the velocity at the impulses of the parabola', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.noNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.35764129636536) // Theoretical value: 116.35273976235646, error: 0.0042%
    testCurvePeak(curveMetrics, 131.6394879019305) // Theoretical value: 131.73077482640673, error: -0.069%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.53154500862063, 97.51364178226532, 97.53437621783424, 97.59105537095468, 97.69015742446629, 97.83814044330653, 98.03306264255575, 98.27272361932329, 98.55501185077956, 98.8777791358768, 99.23885264272863, 99.6360474717691, 100.06717831662317, 100.53007013709197, 101.02256778922754, 101.54254458557313, 102.08790978372917, 102.65661502212612, 103.24665973994928, 103.85609563152246, 104.48303019614264, 105.12562945160238, 105.78211988347164, 106.45078970511395, 107.1299895024045, 107.81813233596426, 108.51369337115511, 109.21520910085667, 109.92133051598137, 110.63037507315539, 111.34136073474087, 112.05306305418083, 112.76443684408059, 113.47416627459984, 114.18139073924215, 114.88469185801148, 115.58377890865745, 116.27745309215129, 116.96355396682657, 117.64248569315043, 118.31290886834904, 118.97450499802096, 119.62631198433598, 120.26754919331273, 120.8975052153146, 121.51549365029462, 122.12085117881873, 122.71293568960209, 123.29112446262286, 123.85481240662199, 124.40341034826463, 124.93634337086894, 125.45304919929663, 125.95297662751994, 126.4355839853348, 126.90033763972042, 127.34671052741908, 127.7741807130351, 128.18222996888818, 128.57034237118364, 128.93800290755405, 129.28469609045345, 129.6099045708222, 129.91310774609238, 130.19378035639232, 130.4513910622888, 130.68540099735336, 130.89526228779772, 131.0804165318389, 131.24029322962187, 131.37430815519295, 131.48186166022245, 131.56233689861855, 131.61509796046835, 131.6394879019305, 131.63482795098093, 131.60049454114355, 131.5360155983413, 131.44769800172958, 131.3390419437482])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_11 'dromedaryLeft velocity'
   */
  test('ImpulseFirstDerivative_03: Quadratic TS Estimation of the velocity at the impulses of the dromedaryLeft', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.noNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.22627742104164) // Theoretical value: 116.2211317670387, error: 0.0044%
    testCurvePeak(curveMetrics, 131.44247477133803) // Theoretical value: 131.57781622570928, error: -0.10%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.56108441679288, 97.56008048178448, 97.60697871694875, 97.6949680136936, 97.83181444791045, 98.02602541520034, 98.2747674750283, 98.57462007463457, 98.92232937120951, 99.3146216923436, 99.74822091103817, 100.21986838581796, 100.72634067095754, 101.26446493929586, 101.83113212558158, 102.4233078528934, 103.03804124850006, 103.67247178634972, 104.32383431677317, 104.98946700106, 105.66685025778929, 106.35295638645971, 107.04605212462218, 107.74385356868424, 108.44417952977392, 109.14502111339328, 109.84448657278398, 110.54043329648135, 111.23136810219756, 111.91602259956494, 112.59016123053937, 113.25446775294233, 113.9065784085816, 114.54576501718662, 115.17033400739945, 115.77885310515842, 116.37001065092096, 116.94253643733873, 117.49519719717648, 118.02679215925349, 118.5361486695881, 119.0221178724085, 119.48358917768576, 119.91954526690296, 120.33381741611953, 120.7367303741488, 121.12590299348409, 121.51287071436641, 121.89778890858207, 122.29004752861238, 122.69802090762124, 123.11031752707459, 123.53530881006509, 123.97189082778954, 124.41784581504731, 124.86888662623204, 125.32423077245164, 125.77885946710302, 126.23354842676872, 126.68342825256599, 127.12597570149177, 127.55813439762375, 127.97854725425748, 128.38524373719844, 128.7761502527914, 129.14883711714367, 129.50109671339695, 129.83081668155165, 130.13590920830887, 130.41430480032517, 130.6639457291799, 130.88277913380102, 131.06874975596378, 131.2197922744788, 131.33382319200444, 131.40873242242571, 131.44247477133803, 131.43296123545235, 131.3865810005431, 131.3100830873821])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_12 'dromedaryRight velocity'
   */
  test('ImpulseFirstDerivative_04: Quadratic TS Estimation of the velocity at the impulses of the dromedaryRight', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.noNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.1795694723088) // Theoretical value: 116.175936813199, error: 0.0031%
    testCurvePeak(curveMetrics, 131.54494285691715) // Theoretical value: 131.6560112556578, error: -0.084%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9493670886075949, error: 0%
    testCurve(curveMetrics, [97.59951976484209, 97.64441022495393, 97.73877439909623, 97.88471822356317, 98.08981908202998, 98.35934886168356, 98.68702073059828, 99.06665095419936, 99.49226480963517, 99.9579598826503, 100.45816932863914, 100.98575589460893, 101.53648212748294, 102.10560783794955, 102.6870979712167, 103.27659679615454, 103.86930105134928, 104.46202380592916, 105.04841061316904, 105.62568746121241, 106.18437840080793, 106.72576524239958, 107.24433934680297, 107.73882247014006, 108.21621334471337, 108.68267825627419, 109.14158644434605, 109.59751163497765, 110.06117965037248, 110.53738199861107, 111.02993983417076, 111.53698148184395, 112.06527519700973, 112.61247957503315, 113.17637253488533, 113.75486905998184, 114.34594463999952, 114.94763684726274, 115.55811932428048, 116.17504061823587, 116.79714177951917, 117.42288192356864, 118.05011343041474, 118.6778724637893, 119.30424705783389, 119.92818978422042, 120.54801711223536, 121.16222204032096, 121.76837013690465, 122.3665571842102, 122.95510073353171, 123.53321009219485, 124.09954680058775, 124.65293170222083, 125.19227666477241, 125.71652307276946, 126.22463905522272, 126.71561672596232, 127.18846943690869, 127.6422290448159, 128.07594318869474, 128.488672574784, 128.8794882634545, 129.24746895172723, 129.59169824317877, 129.9112618963214, 130.2052450403886, 130.4727293468236, 130.71279014285204, 130.92449345172338, 131.1068929432919, 131.25902677564562, 131.37991430724782, 131.4685526557415, 131.52391307759473, 131.54494285691715, 131.53067015079523, 131.48095331754774, 131.40343041580775, 131.3031782190448])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_13 'Camel velocity'
   */
  test('ImpulseFirstDerivative_05: Quadratic TS Estimation of the velocity at the impulses of the Camel', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.noNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 115.95624729279652) // Theoretical value: 115.95126256624819, error: 0.0043%
    testCurvePeak(curveMetrics, 131.34347360607043) // Theoretical value: 131.523677276151, error: -0.14%
    testCurvePeakPosition(curveMetrics, 0.9746835443037974) // Theoretical value: 0.9746835443037974, error: 0%
    testCurve(curveMetrics, [97.64734071853036, 97.72848906858906, 97.87457933247579, 98.08402886005426, 98.36581913685481, 98.72916087770255, 99.16612476854056, 99.66862495563407, 100.22893014820386, 100.83943988618108, 101.49302445933318, 102.18072638296553, 102.89717026534595, 103.635811406181, 104.39113605474597, 105.15504084198358, 105.92445627552513, 106.69061002367789, 107.4533911984339, 108.20389440869644, 108.93349396963458, 109.64283683501128, 110.32539638639037, 110.97944053986322, 111.59993908927845, 112.18281315996387, 112.72429571311483, 113.22070039742516, 113.66839677276573, 114.06378497834544, 114.40326967368131, 114.6832330143161, 114.90003048273671, 115.05032591074233, 115.13873855435918, 115.20238877688179, 115.22424572851723, 115.24917511229641, 115.26908034331726, 115.31746399510894, 115.43546417169564, 115.57973315822436, 115.78124601650728, 116.04241458565335, 116.35824949479576, 116.72409353190875, 117.13532193182459, 117.58733957354957, 118.07560457699014, 118.59564839718183, 119.14312011513869, 119.71364320845481, 120.3022882796945, 120.90603476697635, 121.52179114398973, 122.14362071335978, 122.77064149596754, 123.39611749785308, 124.02049288805608, 124.6380015238542, 125.2456399512198, 125.838417064172, 126.41516756198683, 126.97343840033437, 127.51053232294885, 128.0233640055178, 128.50921637339297, 128.96547823142157, 129.38958171814386, 129.7789917547766, 130.13119514251713, 130.44368927487187, 130.71397041133946, 130.93952144078503, 131.11779904111924, 131.24622268519641, 131.32234017779703, 131.34347360607043, 131.32105893891782, 131.26296974611012])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_14 'Alps velocity'
   */
  test('ImpulseFirstDerivative_06: Quadratic TS Estimation of the velocity at the impulses of the Alps', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.noNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.32370757063043) // Theoretical value: 116.31901112356518, error: 0.0040%
    testCurvePeak(curveMetrics, 131.5233300287089) // Theoretical value: 131.63400356610939, error: -0.084%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9620253164556962, error: -1.32%
    testCurve(curveMetrics, [97.56670553983483, 97.57847005018368, 97.63331368530147, 97.73030115964751, 97.87547011908612, 98.07512453553275, 98.32425581217538, 98.6177349261059, 98.95063312639556, 99.31806293282446, 99.71538012291333, 100.13684981902287, 100.57828687911075, 101.03612269014667, 101.50527951733278, 101.98203053880133, 102.46210964332795, 102.94468927356439, 103.42914870206039, 103.91661869188755, 104.41630390058305, 104.94003305149789, 105.49075468866829, 106.07831142823721, 106.68508692023937, 107.32056790648778, 107.9899385035211, 108.68856195357569, 109.41193738156676, 110.15546101397331, 110.91480206145559, 111.6868212142698, 112.46828871430216, 113.25388049320895, 114.0425487493128, 114.82937710581564, 115.61247202607694, 116.38843545307441, 117.1542666206251, 117.90495915101053, 118.640526330061, 119.35805595385489, 120.0557173910662, 120.73088657074754, 121.38130906128026, 122.00487582646485, 122.59953845567833, 123.16329968420735, 123.69421341858168, 124.19055382027352, 124.6518904135346, 125.08765054381502, 125.50364540861625, 125.89562181067271, 126.27488502245228, 126.64176266152802, 127.00086871770424, 127.35592591870721, 127.70667937521395, 128.05444148085172, 128.39434486297867, 128.7267382005536, 129.04875988204145, 129.35942324949406, 129.6567572397256, 129.93874710306557, 130.20357908976564, 130.44947046260944, 130.6746524941761, 130.87736619373717, 131.055857758462, 131.20837373953498, 131.33315590636772, 131.42843578688405, 131.4924288538314, 131.5233300287089, 131.51942700305267, 131.47886746213985, 131.409224726952, 131.3159216382806])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_15 'ArtificialStroke velocity'
   */
  test('ImpulseFirstDerivative_07: Quadratic TS Estimation of the velocity at the impulses of the ArtificialStroke', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.noNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 118.08718378745948) // Theoretical value: 118.08210601480499, error: 0.0043%
    testCurvePeak(curveMetrics, 131.9492095450123) // Theoretical value: 132.00975548138237, error: -0.046%
    testCurvePeakPosition(curveMetrics, 0.9012345679012346) // Theoretical value: 0.9012345679012346, error: 0%
    testCurve(curveMetrics, [97.55992246928244, 97.54316191118463, 97.57408291826849, 97.64375313239086, 97.76068666316573, 97.9327095130709, 98.15899538386878, 98.43694648158896, 98.76406477221911, 99.1378154779585, 99.55563214818108, 100.01493360924542, 100.51313962126449, 101.04768511449998, 101.61603292787981, 102.21568501614973, 102.8441921312392, 103.49916201577923, 104.17826617287233, 104.87924529700172, 105.59991346376808, 106.33816118637674, 107.09195745174372, 107.85935084862933, 108.63846989998297, 109.42752270585163, 110.22479599832377, 111.02865370214738, 111.8375694919929, 112.64992107228704, 113.46419963865105, 114.27932429150496, 115.09406557418606, 115.9062080569945, 116.71323397523315, 117.51367295167188, 118.30170427379119, 119.07316981369831, 119.82117419259328, 120.54811800829793, 121.25472970001442, 121.9378225284072, 122.5947271267238, 123.22602452841289, 123.832274514949, 124.41395045307968, 124.97149656501472, 125.50533002016005, 126.0158425205127, 126.50340174609028, 126.96835267364531, 127.4110187807467, 127.83170314599727, 128.23068945433903, 128.60824291592326, 128.9646111061422, 129.30002473317256, 129.6146983385148, 129.9088309363023, 130.18260659566425, 130.43619497023195, 130.66975177844313, 130.88341923797924, 131.07732645709098, 131.25158978544738, 131.40631312670416, 131.54158821463318, 131.65749485482183, 131.75410113306478, 131.83146359197383, 131.8896273767832, 131.9286276864256, 131.94848590525731, 131.9492095450123, 131.9308026178017, 131.89325916765173, 131.83655302453508, 131.76065737032553, 131.6656925272324, 131.55397831452842, 131.42779251431656, 131.29146361276617])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_16 'cleanSimulatorDrive velocity'
   */
  test('ImpulseFirstDerivative_08: Quadratic TS Estimation of the velocity at the impulses of the cleanSimulator', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.noNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.35764129636536) // Theoretical value: 116.35273976235646, error: 0.0042%
    testCurvePeak(curveMetrics, 131.6394879019305) // Theoretical value: 131.73077482640673, error: -0.069%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.53154500862063, 97.51364178226532, 97.53437621783424, 97.59105537095468, 97.69015742446629, 97.83814044330653, 98.03306264255575, 98.27272361932329, 98.55501185077956, 98.8777791358768, 99.23885264272863, 99.6360474717691, 100.06717831662317, 100.53007013709197, 101.02256778922754, 101.54254458557313, 102.08790978372917, 102.65661502212612, 103.24665973994928, 103.85609563152246, 104.48303019614264, 105.12562945160238, 105.78211988347164, 106.45078970511395, 107.1299895024045, 107.81813233596426, 108.51369337115511, 109.21520910085667, 109.92133051598137, 110.63037507315539, 111.34136073474087, 112.05306305418083, 112.76443684408059, 113.47416627459984, 114.18139073924215, 114.88469185801148, 115.58377890865745, 116.27745309215129, 116.96355396682657, 117.64248569315043, 118.31290886834904, 118.97450499802096, 119.62631198433598, 120.26754919331273, 120.8975052153146, 121.51549365029462, 122.12085117881873, 122.71293568960209, 123.29112446262286, 123.85481240662199, 124.40341034826463, 124.93634337086894, 125.45304919929663, 125.95297662751994, 126.4355839853348, 126.90033763972042, 127.34671052741908, 127.7741807130351, 128.18222996888818, 128.57034237118364, 128.93800290755405, 129.28469609045345, 129.6099045708222, 129.91310774609238, 130.19378035639232, 130.4513910622888, 130.68540099735336, 130.89526228779772, 131.0804165318389, 131.24029322962187, 131.37430815519295, 131.48186166022245, 131.56233689861855, 131.61509796046835, 131.6394879019305, 131.63482795098093, 131.60049454114355, 131.5360155983413, 131.44769800172958, 131.3390419437482])
  })
})

describe('Test behaviour of the TSQuadraticSeries with the impulses of a flywheel sensor for the second derivatives', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_01 'Basic Pyramid acceleration'
   */
  test('ImpulseSecondDerivative_01: Quadratic TS Estimation of the acceleration at the impulses of the Pyramid', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.noNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 70) // Theoretical value: 70, error: 0%
    testCurveAverage(curveMetrics, 53.923509200002) // Theoretical value: 54.120747544999226, error: -0.36%
    testCurvePeak(curveMetrics, 102.73453820713704) // Theoretical value: 107.7679295288802, error: -4.67%
    testCurvePeakPosition(curveMetrics, 0.4782608695652174) // Theoretical value: 0.463768115942029, error: 3.13%
    testCurve(curveMetrics, [0.10610055738387114, 3.5150211299968155, 7.007589217258769, 10.51495000971546, 14.01740147872232, 17.514549275033055, 21.005103262497187, 24.487797328615066, 27.961393657290124, 31.424686724754363, 34.87650699559755, 38.31572427890097, 41.74125073405038, 45.152043504912754, 48.54710697491706, 51.92549464132101, 55.28631060422474, 58.62871068958451, 61.95190319831042, 65.25514931504051, 68.53776318654403, 71.79911169218936, 75.0386139263515, 78.25574042835916, 81.45001217355863, 84.62099936203168, 87.76832002721198, 90.89163848596229, 93.9813840919143, 96.96100500350589, 99.72326426583416, 101.99696501067669, 102.63128772035141, 102.73453820713704, 102.42834911061388, 100.5689573379272, 97.87542500329005, 94.87824763692693, 91.80824666838808, 88.73842759670927, 85.68823893721702, 82.65675546464246, 79.6429888337916, 76.64599869505741, 73.6648886689824, 70.69880267885833, 67.74692164639029, 64.80846047717259, 61.882665303548805, 58.968810967823146, 56.06619871601221, 53.174154069518934, 50.29202486366238, 47.41917942870355, 44.55500491198045, 41.69890570248377, 38.850301967761325, 36.008628287028145, 33.17333235554878, 30.34387377212123, 27.519722884998977, 24.700359707977437, 21.88527287611017, 19.073958642416287, 16.265919934046, 13.46066542110297, 10.657708618165241, 7.856658021232187, 5.057323372892583, 2.258828259283461])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_02 'Parabola acceleration'
   */
  test('ImpulseSecondDerivative_02: Quadratic TS Estimation of the acceleration at the impulses of the parabola', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.noNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 73) // Theoretical value: 73, error: 0%
    testCurveAverage(curveMetrics, 51.32585687898997) // Theoretical value: 51.50207425225561, error: -0.34%
    testCurvePeak(curveMetrics, 77.03745576696312) // Theoretical value: 77.28766178403413, error: -0.32%
    testCurvePeakPosition(curveMetrics, 0.4583333333333333) // Theoretical value: 0.4583333333333333, error: 0%
    testCurve(curveMetrics, [0.41623450065072687, 4.899113479845929, 9.572251020751068, 14.10689631697608, 18.502573555267098, 22.73175974820071, 26.793353384778403, 30.686869592336024, 34.412181807523226, 37.96950094144576, 41.35935283296337, 44.58255446173994, 47.640189364716136, 50.53358268497385, 53.264276222836486, 55.8340038141702, 58.24466732018813, 60.49831347706882, 62.597111771724485, 64.54333350139913, 66.33933211923471, 67.98752493656983, 69.49037620207781, 70.8503815829333, 72.07005403243052, 73.15191098243886, 74.10932878335498, 74.9216458111693, 75.59846613711315, 76.14297451228452, 76.58328715977507, 76.88380086704022, 77.00113600884977, 77.03745576696312, 77.01883777798054, 76.91826563030574, 76.64989033902702, 76.26825952157847, 75.77952882340276, 75.16902731932612, 74.46281570272191, 73.65342993566195, 72.74248335438338, 71.7315157559547, 70.62199337923316, 69.41530901584031, 68.11278223517147, 66.71565966915999, 65.22511537482887, 63.64225120465441, 61.96809719972023, 60.20361198030288, 58.34968310768875, 56.40712740341504, 54.37669122627094, 52.25905067623212, 50.05481173010904, 47.76451027039517, 45.38861202812079, 42.927512401092514, 40.381536160626325, 37.75093700302996, 35.035896972627434, 32.2365257101832, 29.352859519890362, 26.384860276349357, 23.3324141004716, 20.19532981249882, 16.973337173659665, 13.666084840806441, 10.27313804515189, 6.793975975362294, 3.227988811241887])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_03 'dromedaryLeft acceleration'
   */
  test('ImpulseSecondDerivative_03: Quadratic TS Estimation of the acceleration at the impulses of the dromedaryLeft', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.noNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 75, error: 0%
    testCurveAverage(curveMetrics, 49.66388686709468) // Theoretical value: 49.84393337387397, error: -0.36%
    testCurvePeak(curveMetrics, 73.40682517082433) // Theoretical value: 73.8347843312229, error: -0.58%
    testCurvePeakPosition(curveMetrics, 0.33783783783783783) // Theoretical value: 0.32432432432432434, error: 4.17%
    testCurve(curveMetrics, [2.3428244477887636, 7.6943283869230275, 13.28102409316353, 18.624275190751955, 23.747991347108165, 28.610474950928058, 33.210416393529485, 37.54802168051813, 41.624105553303394, 45.44003927868191, 48.997696444468616, 52.299397919918945, 55.34785698897685, 58.14612553925288, 60.69754204636721, 63.005681909286515, 65.07431062640462, 66.90820884172777, 68.52752058073887, 69.89558516121016, 71.03478993454729, 71.95319501347704, 72.68292633869572, 73.17241589554212, 73.35488863719631, 73.40682517082433, 73.35600374694727, 73.17139513155607, 72.6780574894932, 72.0056791341322, 71.14893939441754, 70.0848643585963, 68.85708418228666, 67.45286640091373, 65.87486660442569, 64.12557200101378, 62.20729868647578, 60.122189315018936, 57.8722110319038, 55.45915359135567, 52.888783896056886, 50.18416707722102, 47.529338587697254, 44.981023349880985, 44.05906918395103, 43.81456486126429, 43.864266072876134, 44.91100448655149, 46.814735123864224, 48.91125811209515, 50.727374338572744, 52.223019656877, 53.440373473733615, 54.3222549626074, 54.77164473798008, 54.89924301882039, 54.88439817916534, 54.69463792465036, 54.105308128832164, 53.150274199241245, 51.92830415390878, 50.39624048504233, 48.55624716333854, 46.444916778543636, 44.04895733255342, 41.37036639724572, 38.410892051333036, 35.172015073879955, 31.654931288972623, 27.860533765525823, 23.789394615261727, 19.441746043206106, 14.817460405872048, 9.916080323267156, 4.76204034234302])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_04 'dromedaryRight acceleration'
   */
  test('ImpulseSecondDerivative_04: Quadratic TS Estimation of the acceleration at the impulses of the dromedaryRight', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.noNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 75, error: 0%
    testCurveAverage(curveMetrics, 49.764640166313484) // Theoretical value: 49.9324676067311, error: -0.34%
    testCurvePeak(curveMetrics, 71.38103360655528) // Theoretical value: 71.76142805053536, error: -0.53%
    testCurvePeakPosition(curveMetrics, 0.5945945945945946) // Theoretical value: 0.581081081081081, error: 2.33%
    testCurve(curveMetrics, [0.8636727153235558, 7.127778994274726, 13.759989376729017, 20.18471977745841, 26.18725080798268, 31.708998527184377, 36.718065153477, 41.21680987627114, 45.208892426026, 48.74127249466433, 51.72566968737162, 54.200326433608005, 56.19450985662371, 57.75312676785513, 58.76110348052513, 59.140857394037184, 59.22196489619664, 59.10329667041602, 58.59889135153341, 57.44110848494192, 55.88664528129474, 53.918438211434975, 51.57760007537057, 49.12034207124861, 47.37265582295325, 46.71431142793875, 46.67500526889368, 47.307447290149426, 49.08102966127231, 51.625478574653414, 54.26454340244874, 56.74236563044748, 59.032005551782106, 61.11965914418818, 63.00788198831569, 64.69933078611436, 66.19674029024968, 67.51840816054107, 68.63071308347811, 69.55235446276191, 70.29590823593443, 70.86471905906694, 71.23343529801976, 71.3568429218317, 71.38103360655528, 71.33212535865272, 71.11019252026531, 70.66050425462916, 70.05590714857605, 69.29090785369934, 68.34784801472026, 67.26345192641195, 66.0264597319698, 64.63881664193829, 63.1023596233657, 61.418814749672805, 59.589794842759, 57.61679731411587, 55.50120215319389, 53.24427003176319, 50.847140425450846, 48.31082974523106, 45.63622938750049, 42.82410370317132, 39.87508779311074, 36.789685105847774, 33.5682647805413, 30.211058712992354, 26.718158232010992, 23.089510414920063, 19.324913903539, 15.424014236051704, 11.386298549335198, 7.211089650669365, 2.898975187961809])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_05 'Camel acceleration'
   */
  test('ImpulseSecondDerivative_05: Quadratic TS Estimation of the acceleration at the impulses of the Camel', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.noNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 77) // Theoretical value: 77, error: 0%
    testCurveAverage(curveMetrics, 48.24499837990873) // Theoretical value: 48.77198966975029, error: -1.08%
    testCurvePeak(curveMetrics, 78.3662770215661) // Theoretical value: 79.53987275969335, error: -1.48%
    testCurvePeakPosition(curveMetrics, 0.21052631578947367) // Theoretical value: 0.21052631578947367, error: 0%
    testCurve(curveMetrics, [3.2780516518455123, 11.148911929729199, 19.473398682252668, 27.672893214369708, 35.3218884379763, 42.37517307317677, 48.78069690925594, 54.542145813817385, 59.665617926898115, 64.21210556753442, 68.07951414233929, 71.30875131696146, 73.9133470782061, 76.0352911557631, 77.49430287668764, 78.17951460449873, 78.3662770215661, 78.29801114524346, 77.91575392266616, 76.7412579035128, 75.03309958230835, 72.84317301615319, 70.08789095655344, 66.8917808561718, 63.220536662229904, 59.0806059028641, 54.47751552838972, 49.41582866756004, 43.899101151362245, 37.92983587181716, 31.509433050702405, 24.643361449446214, 17.42076993464348, 10.09400242199493, 3.2085635190770514, 0.23187294465528618, 0, 0, 2.6393871303648098, 9.101144122133803, 16.168271634640263, 23.128805130461362, 29.71569011828945, 35.84304765715994, 41.50473399407588, 46.70214042523057, 51.43758911817828, 55.714227207590156, 59.535920110590716, 62.91321865869101, 65.86949670946785, 68.34022519175079, 70.34930127269237, 71.9981327753617, 73.19085640717807, 73.84055957567337, 74.01683654627072, 74.01437633315433, 73.7948765350304, 73.06746684836938, 71.858070040323, 70.30036790964971, 68.33024043096283, 65.98372424050785, 63.28258101733342, 60.21852665292284, 56.795151192554016, 53.0156108574365, 48.88260430509308, 44.39834912456982, 39.564558055309206, 34.382414325836514, 28.852545538660664, 22.974995474788358, 16.749831925578796, 10.222106483464428, 3.376618285394372])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_06 'Alps acceleration'
   */
  test('ImpulseSecondDerivative_06: Quadratic TS Estimation of the acceleration at the impulses of the Alps', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.noNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 75, error: -1.33%
    testCurveAverage(curveMetrics, 50.396615741387166) // Theoretical value: 49.924977130234495, error: 0.94%
    testCurvePeak(curveMetrics, 86.39537225220133) // Theoretical value: 87.16166291612296, error: -0.88%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4594594594594595, error: 1.37%
    testCurve(curveMetrics, [3.4973661885121485, 8.985544461816417, 14.401321573747278, 19.45299831656782, 24.11104127890969, 28.34030737750424, 32.1418418848766, 35.51790188834522, 38.504399629339034, 41.04063803250648, 43.13433854483837, 44.81658018565938, 46.1338084780694, 46.97843835532313, 47.2946012785029, 47.491780702218755, 47.70864621483129, 47.902362057192775, 48.504274909679545, 50.22539300141964, 53.201485365667644, 57.267729581653, 61.55172182427252, 65.68622188386583, 69.49731454729454, 72.93694445750012, 75.99188841375883, 78.65202210975411, 80.89789073369839, 82.742499033146, 84.25187180884654, 85.37543302649173, 86.1081091503172, 86.35071889994238, 86.39537225220133, 86.30172370092565, 85.83965041564328, 84.94941080441447, 83.7438253002671, 82.21644385268596, 80.36005258093354, 78.21892653137039, 75.781445306312, 73.05202054586448, 70.03468296405484, 66.73307338922686, 63.15259701641868, 59.34159945388907, 55.304848390772406, 51.45231848678571, 47.850527012081095, 45.394543081293804, 43.8832068020608, 43.40212499406731, 43.22631005658807, 43.10839472767532, 42.957691256561375, 42.73293680060089, 42.12122246105045, 41.259107558844704, 40.17599042926348, 38.81323587438325, 37.22519201421687, 35.40255611417, 33.34353061745079, 31.0493170284269, 28.520947189399028, 25.75926974113733, 22.76493660588278, 19.538389334855502, 16.0798450999454, 12.389282238622318, 8.46642506170974, 4.3111565745297336])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_07 'ArtificialStroke acceleration'
   */
  test('ImpulseSecondDerivative_07: Quadratic TS Estimation of the acceleration at the impulses of the ArtificialStroke', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.noNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 72) // Theoretical value: 71, error: 1.41%
    testCurveAverage(curveMetrics, 52.50736553622603) // Theoretical value: 53.423596358207, error: -1.72%
    testCurvePeak(curveMetrics, 89.87746109568248) // Theoretical value: 90.6120080005848, error: -0.81%
    testCurvePeakPosition(curveMetrics, 0.4507042253521127) // Theoretical value: 0.4714285714285714, error: -4.40%
    testCurve(curveMetrics, [0.7639660885643533, 5.836927657501324, 11.168508237178386, 16.408918591434617, 21.49523463268711, 26.39226042977956, 31.096446836310168, 35.607138672462334, 39.92415632613185, 44.04776716450826, 47.97865436934997, 51.71788392758549, 55.26687048754526, 58.6273427242309, 61.801308790987996, 64.79102235400649, 67.59894962901254, 70.22773778654978, 72.68018495617167, 74.9592120660537, 77.06783662611554, 79.00914854415086, 80.78628800539515, 82.40242538823645, 83.86074319167187, 85.16441989017801, 86.32358007301974, 87.33223086169815, 88.18722657803326, 88.89309844777839, 89.46787042734209, 89.82874805480884, 89.87746109568248, 89.82328270510206, 89.47204927999344, 88.39413924111523, 86.64069814717872, 84.34530599724039, 81.90788086033717, 79.31979282590162, 76.7219031923667, 74.1255206139395, 71.54248110167565, 68.97219827030813, 66.41403466237159, 63.86737854800133, 61.33164195275419, 58.80625889418762, 56.290683716850225, 53.784389575435824, 51.28686703546324, 48.797622769300226, 46.31617833822922, 43.84206906725787, 41.37484299849213, 38.91405989533561, 36.4592903194213, 34.010114762029666, 31.56612281148073, 29.126912388574702, 26.69208899252962, 24.26126500778889, 21.834059020692422, 19.41009518157592, 16.989002583533185, 14.57041466388175, 12.153968616354001, 9.73930483952473, 7.326066379906316, 4.9142342642844685, 2.503133068499894, 0.09139710719583677])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_08 'cleanSimulatorDrive acceleration'
   */
  test('ImpulseSecondDerivative_08: Quadratic TS Estimation of the acceleration at the impulses of the cleanSimulator', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.noNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 73) // Theoretical value: 73, error: 0%
    testCurveAverage(curveMetrics, 51.32585687898997) // Theoretical value: 51.50207425225561, error: -0.34%
    testCurvePeak(curveMetrics, 77.03745576696312) // Theoretical value: 77.28766178403413, error: -0.32%
    testCurvePeakPosition(curveMetrics, 0.4583333333333333) // Theoretical value: 0.4583333333333333, error: 0%
    testCurve(curveMetrics, [0.41623450065072687, 4.899113479845929, 9.572251020751068, 14.10689631697608, 18.502573555267098, 22.73175974820071, 26.793353384778403, 30.686869592336024, 34.412181807523226, 37.96950094144576, 41.35935283296337, 44.58255446173994, 47.640189364716136, 50.53358268497385, 53.264276222836486, 55.8340038141702, 58.24466732018813, 60.49831347706882, 62.597111771724485, 64.54333350139913, 66.33933211923471, 67.98752493656983, 69.49037620207781, 70.8503815829333, 72.07005403243052, 73.15191098243886, 74.10932878335498, 74.9216458111693, 75.59846613711315, 76.14297451228452, 76.58328715977507, 76.88380086704022, 77.00113600884977, 77.03745576696312, 77.01883777798054, 76.91826563030574, 76.64989033902702, 76.26825952157847, 75.77952882340276, 75.16902731932612, 74.46281570272191, 73.65342993566195, 72.74248335438338, 71.7315157559547, 70.62199337923316, 69.41530901584031, 68.11278223517147, 66.71565966915999, 65.22511537482887, 63.64225120465441, 61.96809719972023, 60.20361198030288, 58.34968310768875, 56.40712740341504, 54.37669122627094, 52.25905067623212, 50.05481173010904, 47.76451027039517, 45.38861202812079, 42.927512401092514, 40.381536160626325, 37.75093700302996, 35.035896972627434, 32.2365257101832, 29.352859519890362, 26.384860276349357, 23.3324141004716, 20.19532981249882, 16.973337173659665, 13.666084840806441, 10.27313804515189, 6.793975975362294, 3.227988811241887])
  })
})

describe('Test behaviour of the TSQuadraticSeries with the impulses of a flywheel sensor for the first derivatives, with random noise', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_09 'Basic Pyramid velocity'
   */
  test('RandomNoisyImpulseFirstDerivative_01: Quadratic TS Estimation of the velocity at the impulses of the Pyramid', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.randomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.55094680406526) // Theoretical value: 116.5297625875102, error: 0.018%
    testCurvePeak(curveMetrics, 131.85822454790974) // Theoretical value: 131.9138794662544, error: -0.042%
    testCurvePeakPosition(curveMetrics, 0.9240506329113924) // Theoretical value: 0.9113924050632911, error: 1.39%
    testCurve(curveMetrics, [97.55716192281, 97.51148601556054, 97.50442171798377, 97.49317647392057, 97.5085937112627, 97.54541150505831, 97.63818114557903, 97.8030090610461, 98.0060622498323, 98.23043400422003, 98.49191980735142, 98.76403511221494, 99.11615240920116, 99.4717292762939, 99.8535491792415, 100.28231727889965, 100.77317910406981, 101.27455246430816, 101.83766891774985, 102.39901642382858, 103.00265819599218, 103.59887955781471, 104.26116112943333, 104.93179235830371, 105.62791593824693, 106.38207734168884, 107.17232807229504, 107.99506291843772, 108.82004074550821, 109.66515137534896, 110.54274434624494, 111.41339570949447, 112.30045695934746, 113.20677532369302, 114.12886529167292, 115.06450505168118, 115.98944159918938, 116.90015509037289, 117.80497701467789, 118.65881534014534, 119.48231008838286, 120.30827466354594, 121.07107994377384, 121.80049156189773, 122.49120197420586, 123.17961888463253, 123.83393181017425, 124.47036767580067, 125.03433834031262, 125.59392622566122, 126.13487952552794, 126.67481327569544, 127.18241871278718, 127.6643136985549, 128.110795370797, 128.5376394813519, 128.93935830170926, 129.34251683210192, 129.6860644014057, 129.94671116036076, 130.2014187723317, 130.44547488671742, 130.6716127364207, 130.88295579603852, 131.06939273346572, 131.24684927866684, 131.40057999311952, 131.5425352486452, 131.64214038430902, 131.72525052838972, 131.77633327834957, 131.81210538718312, 131.84135656705433, 131.85822454790974, 131.84731884833087, 131.80804978760315, 131.7324130459311, 131.64113920750427, 131.5188532152143, 131.3974310133314])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_10 'Parabola velocity'
   */
  test('RandomNoisyImpulseFirstDerivative_02: Quadratic TS Estimation of the velocity at the impulses of the parabola', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.randomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.37139210935484) // Theoretical value: 116.35273976235646, error: 0.016%
    testCurvePeak(curveMetrics, 131.67980743544078) // Theoretical value: 131.73077482640673, error: -0.039%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9367088607594937, error: 1.35%
    testCurve(curveMetrics, [97.59630380703226, 97.58208024728673, 97.62196370276912, 97.6566724745083, 97.73790052314052, 97.83615062629063, 98.01488135194982, 98.27118940800331, 98.56382974306841, 98.89438751215937, 99.25533115683993, 99.62859927950376, 100.07682514268663, 100.5274458237044, 100.99710315879747, 101.51431333107422, 102.07535065943614, 102.6401731878542, 103.25216814742686, 103.86524794735146, 104.48611501218272, 105.12427135156815, 105.76254569215467, 106.41819138275446, 107.08874970486994, 107.7854767276038, 108.49801130222261, 109.22392172760146, 109.93781593139715, 110.64974349290173, 111.36644185481839, 112.05941624868376, 112.76683204464155, 113.46063114949266, 114.16497898189505, 114.8565270615444, 115.57573445421929, 116.27551160518135, 116.95654980020913, 117.64623124242746, 118.3151861309575, 118.98441991783204, 119.64184251956323, 120.26865477315306, 120.88186363946625, 121.50927654708806, 122.1214235909921, 122.70991575959499, 123.26680453165272, 123.82392875068035, 124.38068875676686, 124.94516303691216, 125.48683182910463, 126.00143194933605, 126.50658896133001, 126.98640450247206, 127.44037793482545, 127.90222803218865, 128.31855431887692, 128.6564325337357, 128.99280547088182, 129.31711721640616, 129.6217868890993, 129.91888605838164, 130.18708734225467, 130.4484131641373, 130.68304370866394, 130.90746931102558, 131.08634729209052, 131.24305095493338, 131.3649518931177, 131.46623121498715, 131.56359531501408, 131.63247822413942, 131.6752225181189, 131.67980743544078, 131.64258946730195, 131.5783117238675, 131.479701331104, 131.3628402016405])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_11 'dromedaryLeft velocity'
   */
  test('RandomNoisyImpulseFirstDerivative_03: Quadratic TS Estimation of the velocity at the impulses of the dromedaryLeft', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.randomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.24064150120512) // Theoretical value: 116.2211317670387, error: 0.017%
    testCurvePeak(curveMetrics, 131.49148728507492) // Theoretical value: 131.57781622570928, error: -0.066%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.63000107907317, 97.63064819286934, 97.69622262063379, 97.75713256641086, 97.87799568847014, 98.02701159064902, 98.25646742302945, 98.56595963726845, 98.93336275912293, 99.32964933704551, 99.76352916829609, 100.21177386001614, 100.73558635071282, 101.26108734613359, 101.80540862735705, 102.39390866826545, 103.02478668458821, 103.65680346028341, 104.32384219291907, 104.99510987937924, 105.66949375255484, 106.35146524812421, 107.02666150878633, 107.71355911843568, 108.40817711575062, 109.12063755658676, 109.83225311977935, 110.54931218424395, 111.25070975457288, 111.93243677145881, 112.61356073799811, 113.25986054041584, 113.91473789174131, 114.53930442643332, 115.14710068454337, 115.7529659347494, 116.36138376831963, 116.93942519796803, 117.49703877593458, 118.0298585401336, 118.53530884496075, 119.03416697356016, 119.4946872199933, 119.9215556959054, 120.322371759497, 120.73423911951033, 121.12620666697705, 121.51146188107083, 121.877282011049, 122.26887201500719, 122.6751633831766, 123.10995634384341, 123.57190199763278, 124.03194023711768, 124.50572015435779, 124.97519421054068, 125.42897167840891, 125.90311186710255, 126.35568933986451, 126.76133866239417, 127.17681526949065, 127.59765089262879, 127.99020332292133, 128.39265834046012, 128.7714283893393, 129.14489752629532, 129.50208576284086, 129.8405978698023, 130.1394368460892, 130.41626103390914, 130.64993615577941, 130.86562272129507, 131.06943855917285, 131.23617974768086, 131.37071109996765, 131.45555038069972, 131.49148728507492, 131.46589388940023, 131.41284693227368, 131.33024824826367])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_12 'dromedaryRight velocity'
   */
  test('RandomNoisyImpulseFirstDerivative_04: Quadratic TS Estimation of the velocity at the impulses of the dromedaryRight', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.randomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.19368055227639) // Theoretical value: 116.175936813199, error: 0.015%
    testCurvePeak(curveMetrics, 131.59265599428213) // Theoretical value: 131.6560112556578, error: -0.048%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9493670886075949, error: 0%
    testCurve(curveMetrics, [97.66468156144481, 97.69234187068196, 97.83006532608496, 97.94701496566394, 98.13239827121156, 98.35476766386329, 98.66916636232688, 99.05977718656209, 99.50785558532945, 99.97318280841773, 100.47384406883486, 100.98847338261311, 101.54117578647924, 102.09434481722201, 102.67290738882122, 103.26520715620251, 103.86222460669279, 104.44857695300823, 105.0406008551588, 105.62297196759766, 106.18005505467454, 106.71006096067697, 107.22938653428935, 107.70594461974571, 108.18755335214274, 108.65029063427818, 109.12838061627303, 109.61143628361225, 110.07943577167617, 110.56165710815799, 111.06027440622626, 111.55611171909919, 112.06968427912545, 112.60020739998583, 113.1488046467042, 113.7282986516733, 114.34024816576147, 114.94283306242778, 115.56264439553559, 116.18942879829535, 116.80494582167523, 117.44294098147935, 118.06822166212305, 118.6872575207554, 119.29743113598386, 119.923806732699, 120.54769500840302, 121.1510739034868, 121.73943787478231, 122.3347414867651, 122.93583801119149, 123.5406168560537, 124.13527825771473, 124.6994029446048, 125.2616270766033, 125.80403630369972, 126.31796094869367, 126.84033315572918, 127.32155261277978, 127.72670789403799, 128.12961294847952, 128.52070359660894, 128.89183984015335, 129.2517981807768, 129.58473099512025, 129.90562549058404, 130.2045428768136, 130.4880198709938, 130.7178806041632, 130.92865869448946, 131.09360126042858, 131.23970334522147, 131.38119186514928, 131.48504956812332, 131.55703224661937, 131.59265599428213, 131.57605711697704, 131.52028819084538, 131.43631799645223, 131.32391226598955])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_13 'Camel velocity'
   */
  test('RandomNoisyImpulseFirstDerivative_05: Quadratic TS Estimation of the velocity at the impulses of the Camel', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.randomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 115.97003381815857) // Theoretical value: 115.95126256624819, error: 0.016%
    testCurvePeak(curveMetrics, 131.37402100470342) // Theoretical value: 131.523677276151, error: -0.11%
    testCurvePeakPosition(curveMetrics, 0.9746835443037974) // Theoretical value: 0.9746835443037974, error: 0%
    testCurve(curveMetrics, [97.70509142051782, 97.77442164360895, 97.97293912142386, 98.1471980052171, 98.4004004781811, 98.72420330921295, 99.15220698383595, 99.65954923571127, 100.24545472218682, 100.85518675059194, 101.5077290377883, 102.172630481424, 102.90656800070565, 103.62862165026979, 104.37781128612556, 105.14296299015325, 105.913054602525, 106.67593785514828, 107.44501897170335, 108.20087629868635, 108.92789208138049, 109.62701917700787, 110.3106099545397, 110.93537511340804, 111.55527700457992, 112.14541753555636, 112.70282521034858, 113.2350643961708, 113.69826956438504, 114.1108928130011, 114.42286247890155, 114.688301423749, 114.90431172531243, 115.03577113163226, 115.11917423153318, 115.1806895552418, 115.2198003079301, 115.24147039154316, 115.2675418605068, 115.3263626717117, 115.4350289801993, 115.57647912047287, 115.78925023153316, 116.04877290867074, 116.3602954053568, 116.70530764024215, 117.13902480932416, 117.59773748795442, 118.06170045109371, 118.55866278744259, 119.11029626754845, 119.70974782940823, 120.34180458757146, 120.96669485959751, 121.61092467052208, 122.25547485121217, 122.87468297933162, 123.51768489522021, 124.14007717458674, 124.7134883927892, 125.2947151931694, 125.87425384343845, 126.43084156319344, 126.97877517971642, 127.50339258684198, 128.01703908362038, 128.50895314074455, 128.97520909897344, 129.39293557736727, 129.78598288915504, 130.10600640310025, 130.4219150453606, 130.7227107335762, 130.9596728803233, 131.15860540261997, 131.3054499332544, 131.37276872484716, 131.37402100470342, 131.35569176558187, 131.2878375995639])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_14 'Alps velocity'
   */
  test('RandomNoisyImpulseFirstDerivative_06: Quadratic TS Estimation of the velocity at the impulses of the Alps', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.randomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.33849942535839) // Theoretical value: 116.31901112356518, error: 0.017%
    testCurvePeak(curveMetrics, 131.57077676744302) // Theoretical value: 131.63400356610939, error: -0.048%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9620253164556962, error: -1.32%
    testCurve(curveMetrics, [97.63718478445321, 97.63952220100451, 97.72006388496564, 97.79293287509117, 97.91796641347999, 98.07424915163975, 98.30570813498771, 98.61397625614225, 98.96576415333263, 99.3363599565655, 99.72749099705266, 100.14032742346797, 100.58117892250982, 101.02714232612038, 101.49145547716637, 101.96871007987096, 102.45426956036431, 102.93295742577294, 103.42575276828501, 103.9290962941605, 104.43111972436122, 104.94418345318888, 105.47791637439184, 106.04385459338909, 106.63745045771952, 107.28569886055851, 107.97944718395252, 108.70048139943879, 109.42972147739681, 110.17965718199355, 110.94445481250136, 111.70169378490505, 112.46660905803833, 113.24131892210153, 114.02243821605327, 114.80351116589122, 115.60644651693076, 116.38179390404218, 117.14492253629862, 117.9092188346018, 118.64200423118825, 119.3701792896635, 120.06389162183086, 120.73208605168429, 121.36962571860249, 121.99906339251515, 122.59690924447193, 123.17863776097977, 123.68580892895238, 124.16156140211439, 124.63758800188702, 125.09667362901092, 125.539333447552, 125.94500089334184, 126.34412093440403, 126.74446472155472, 127.09954216657655, 127.48137832530597, 127.83187571992659, 128.133192075129, 128.446699221262, 128.76774516512788, 129.0604922074085, 129.36703572885696, 129.6487416606522, 129.93798193465508, 130.20578655797243, 130.4622933409521, 130.67665390053185, 130.87758971887206, 131.04552631524993, 131.1923098696719, 131.3327366496139, 131.44369983574583, 131.52284674384933, 131.57077676744302, 131.56445192991026, 131.5141812400918, 131.43969188762463, 131.3357282522994])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_15 'ArtificialStroke velocity'
   */
  test('RandomNoisyImpulseFirstDerivative_07: Quadratic TS Estimation of the velocity at the impulses of the ArtificialStroke', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.randomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 118.09821428368053) // Theoretical value: 118.08210601480499, error: 0.014%
    testCurvePeak(curveMetrics, 131.99402020664905) // Theoretical value: 132.00975548138237, error: -0.012%
    testCurvePeakPosition(curveMetrics, 0.9012345679012346) // Theoretical value: 0.9012345679012346, error: 0%
    testCurve(curveMetrics, [97.65604846412506, 97.6164933852955, 97.62086056948628, 97.64308376340358, 97.74001440363759, 97.92879081832272, 98.16905191614578, 98.4520231194123, 98.78706715794533, 99.12268964049096, 99.56099087336821, 100.00695917281212, 100.4906727280873, 101.01680654486336, 101.60451658954497, 102.19881894475805, 102.85489970984327, 103.50735255234957, 104.18838449609018, 104.87085050743849, 105.58325593810241, 106.30463679385986, 107.04929508619944, 107.82791396554342, 108.62208517146723, 109.43751086270538, 110.24050442610815, 111.0497648217422, 111.86167335871221, 112.6571474451988, 113.46800933718816, 114.26400533943593, 115.07412756462634, 115.87575363961321, 116.70594458775076, 117.5079480466959, 118.29116465812592, 119.07303945649062, 119.81796000168708, 120.55993986932663, 121.26709717890469, 121.93729982892694, 122.58045446548908, 123.22122451677188, 123.83185222488834, 124.43217497196201, 124.95529660092694, 125.4796173981614, 125.99688308237404, 126.51427760138324, 126.99729157020613, 127.46128228206862, 127.89755016082574, 128.3114409998139, 128.70261796676039, 129.0964972924489, 129.43879954748786, 129.70230047589757, 129.9641982048179, 130.21622771001987, 130.451622024463, 130.67834958238603, 130.87818221530506, 131.07390783777873, 131.25389585098543, 131.41855688513056, 131.54487316790517, 131.65664771548956, 131.7453283799811, 131.82217184820132, 131.89373530861016, 131.9486682468687, 131.98574796166199, 131.99402020664905, 131.96808905370386, 131.93253737547806, 131.8654615896516, 131.7768299196629, 131.68221441349357, 131.5403717600847, 131.3877088429537, 131.24221126722207])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_16 'cleanSimulatorDrive velocity'
   */
  test('RandomNoisyImpulseFirstDerivative_08: Quadratic TS Estimation of the velocity at the impulses of the cleanSimulator', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.randomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.37139210935484) // Theoretical value: 116.35273976235646, error: 0.016%
    testCurvePeak(curveMetrics, 131.67980743544078) // Theoretical value: 131.73077482640673, error: -0.039%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9367088607594937, error: 1.35%
    testCurve(curveMetrics, [97.59630380703226, 97.58208024728673, 97.62196370276912, 97.6566724745083, 97.73790052314052, 97.83615062629063, 98.01488135194982, 98.27118940800331, 98.56382974306841, 98.89438751215937, 99.25533115683993, 99.62859927950376, 100.07682514268663, 100.5274458237044, 100.99710315879747, 101.51431333107422, 102.07535065943614, 102.6401731878542, 103.25216814742686, 103.86524794735146, 104.48611501218272, 105.12427135156815, 105.76254569215467, 106.41819138275446, 107.08874970486994, 107.7854767276038, 108.49801130222261, 109.22392172760146, 109.93781593139715, 110.64974349290173, 111.36644185481839, 112.05941624868376, 112.76683204464155, 113.46063114949266, 114.16497898189505, 114.8565270615444, 115.57573445421929, 116.27551160518135, 116.95654980020913, 117.64623124242746, 118.3151861309575, 118.98441991783204, 119.64184251956323, 120.26865477315306, 120.88186363946625, 121.50927654708806, 122.1214235909921, 122.70991575959499, 123.26680453165272, 123.82392875068035, 124.38068875676686, 124.94516303691216, 125.48683182910463, 126.00143194933605, 126.50658896133001, 126.98640450247206, 127.44037793482545, 127.90222803218865, 128.31855431887692, 128.6564325337357, 128.99280547088182, 129.31711721640616, 129.6217868890993, 129.91888605838164, 130.18708734225467, 130.4484131641373, 130.68304370866394, 130.90746931102558, 131.08634729209052, 131.24305095493338, 131.3649518931177, 131.46623121498715, 131.56359531501408, 131.63247822413942, 131.6752225181189, 131.67980743544078, 131.64258946730195, 131.5783117238675, 131.479701331104, 131.3628402016405])
  })
})

describe('Test behaviour of the TSQuadraticSeries with the impulses of a flywheel sensor for the second derivatives, with random noise', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_01 'Basic Pyramid acceleration'
   */
  test('RandomNoisyImpulseSecondDerivative_01: Quadratic TS Estimation of the acceleration at the impulses of the Pyramid', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.randomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 71) // Theoretical value: 70, error: 1.43%
    testCurveAverage(curveMetrics, 53.07371582866052) // Theoretical value: 54.120747544999226, error: -1.93%
    testCurvePeak(curveMetrics, 104.27658840106365) // Theoretical value: 107.7679295288802, error: -3.24%
    testCurvePeakPosition(curveMetrics, 0.4714285714285714) // Theoretical value: 0.463768115942029, error: 1.65%
    testCurve(curveMetrics, [0.550664853045118, 3.1245774166725147, 4.97731365253835, 7.002148452058797, 10.912390598353308, 16.233193277184284, 23.143759613423793, 27.014235707085028, 30.148895222277325, 32.284855314325995, 33.53008054690667, 35.72494163708806, 38.199092829050166, 43.6740705314115, 49.24333370894982, 53.55522531794844, 57.37427324458291, 60.166708486197244, 61.998174822866154, 64.09475169507127, 65.88658951461895, 68.80087420769553, 72.94356540049786, 78.94474734606862, 84.74648634591132, 88.01043018205252, 90.46149127610073, 92.14440122660892, 92.92570686194438, 94.59428916051262, 95.71125061471372, 98.68221289699963, 102.33296241770954, 104.27658840106365, 104.19682196823194, 103.50518722423902, 100.20834141138758, 95.25713764922111, 91.09657609804486, 87.01534720853451, 84.42618260167572, 81.30680867016247, 79.38969506198235, 77.6423375327373, 74.28798796310349, 70.10531390006824, 67.5105335071639, 65.49264768021749, 64.37672750550261, 63.78256251487329, 59.44057598766845, 56.314574219802765, 52.55000421617446, 50.00599396946177, 45.15102527145301, 40.065293020566855, 35.16050015560673, 32.54743057030079, 30.296995772291496, 28.0787613987645, 25.37538441316694, 23.13372561176024, 22.558765415993467, 20.80695383675524, 17.089585826342095, 13.092750165682753, 9.26023469983476, 6.45960278339669, 4.668671614309972, 2.695893262601255, 0.46661034628104703])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_02 'Parabola acceleration'
   */
  test('RandomNoisyImpulseSecondDerivative_02: Quadratic TS Estimation of the acceleration at the impulses of the parabola', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.randomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.419950086552035) // Theoretical value: 51.50207425225561, error: -2.10%
    testCurvePeak(curveMetrics, 78.42572505054557) // Theoretical value: 77.28766178403413, error: 1.47%
    testCurvePeakPosition(curveMetrics, 0.4794520547945205) // Theoretical value: 0.4583333333333333, error: 4.61%
    testCurve(curveMetrics, [0.45578115894058935, 5.885739504303819, 9.18773144533272, 12.241383569812015, 14.809663115957111, 19.261701723176955, 24.9791514824538, 32.76426823198358, 36.88295157865208, 40.033463141812035, 41.942192200435734, 43.189829125134146, 44.878008123994746, 47.0753413568068, 51.669461799648346, 56.190996152206395, 59.75478093226715, 62.01065215184221, 63.01881408199998, 64.4270343773068, 65.10050966712546, 65.20186545951199, 66.59323327345007, 69.20369568574972, 72.78042671269895, 75.75471356680927, 76.71100141005999, 76.99526985243733, 76.51558344025315, 74.40059427891708, 73.39829453323776, 73.35599164749412, 74.02757590328449, 76.39029109480833, 78.19260432407754, 78.42572505054557, 78.41665937152857, 78.22651713929983, 76.16633877714, 75.04579769038108, 73.18070984890647, 71.77862960890278, 70.73886335952028, 71.49023231868455, 71.57385828994339, 69.78896445592856, 67.07010786035929, 65.99196792555264, 65.65026427506434, 65.10599553077114, 65.62810477093362, 63.65320383030061, 61.26998921071947, 58.878128882983845, 57.11776889934998, 52.51246003361783, 48.19468101839736, 44.084509921063386, 41.720729620148425, 40.017121548133254, 37.93744841488321, 35.53965298813311, 33.44304720240011, 32.82904133876834, 30.99149244888867, 27.02907081725646, 22.961633844919398, 18.77286351890053, 15.657163278231788, 12.959122696670935, 10.196482717302978, 7.867241138471382, 5.693853074709889, 2.1902675831551655])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_03 'dromedaryLeft acceleration'
   */
  test('RandomNoisyImpulseSecondDerivative_03: Quadratic TS Estimation of the acceleration at the impulses of the dromedaryLeft', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.randomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 75, error: 0%
    testCurveAverage(curveMetrics, 49.360333863104174) // Theoretical value: 49.84393337387397, error: -0.97%
    testCurvePeak(curveMetrics, 75.75059354498873) // Theoretical value: 73.8347843312229, error: 2.59%
    testCurvePeakPosition(curveMetrics, 0.35135135135135137) // Theoretical value: 0.32432432432432434, error: 8.33%
    testCurve(curveMetrics, [2.531396216525324, 8.619277126992728, 12.780760926995557, 16.648486921329123, 19.982204940665383, 24.785806247622762, 31.375878514219973, 39.50190049240936, 44.1475658379285, 47.55552651776054, 49.493436785327425, 50.76879862602894, 52.49424593595572, 54.41312059529331, 58.97043198323878, 63.023261207417846, 66.42555690762413, 68.20947627180033, 68.71516819355602, 69.42326503507039, 69.71492072577522, 69.40372578465056, 70.1629503398903, 71.76971890080611, 74.22354868177142, 75.44952958278918, 75.75059354498873, 75.68790971700558, 73.53358531232037, 69.85710237183801, 67.48684786981102, 66.09397172772637, 65.62794636116877, 66.3917233801302, 66.6430381245101, 66.33841289876378, 65.11093899256338, 62.39621650098991, 58.267673372579196, 54.88702400362713, 51.1699929220066, 48.739538272434515, 46.07348584548049, 45.29255421833433, 45.45911130109782, 44.33701808422539, 42.50413361611597, 43.61935139682311, 45.6851111049794, 48.32224132666305, 52.60708580255342, 54.44412687307783, 56.38456075805508, 58.19865337819624, 57.753996449914126, 56.090160015036844, 52.46445867081582, 50.11869831938341, 49.79980743549705, 50.004791771908934, 49.5241779272586, 48.19929181671478, 46.476459307937844, 46.74386436978518, 45.563378511930225, 42.1433159574132, 38.01305132486077, 33.35597004097913, 30.09145381740694, 26.729005658196446, 23.526523368043065, 20.346322138596598, 17.166740760380602, 13.012233729266594, 7.40142996397547])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_04 'dromedaryRight acceleration'
   */
  test('RandomNoisyImpulseSecondDerivative_04: Quadratic TS Estimation of the acceleration at the impulses of the dromedaryRight', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.randomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 75, error: 0%
    testCurveAverage(curveMetrics, 49.50005137425693) // Theoretical value: 49.9324676067311, error: -0.87%
    testCurvePeak(curveMetrics, 72.18527610934143) // Theoretical value: 71.76142805053536, error: 0.59%
    testCurvePeakPosition(curveMetrics, 0.5945945945945946) // Theoretical value: 0.581081081081081, error: 2.33%
    testCurve(curveMetrics, [7.26322959806115, 14.426517006183023, 19.846668642051497, 23.93177020118298, 27.789101948424616, 32.66772135058285, 39.56307698264795, 46.85579580421001, 50.387400951099664, 53.2461803194559, 54.518287368629515, 54.66244294088191, 55.258436196028725, 55.96491830858489, 57.82579642882782, 59.11512416778389, 60.02947822710637, 59.95929024270704, 57.807074014065265, 54.74345329849375, 51.389503284700766, 48.769178170878675, 47.708953224864544, 47.16769608061021, 47.936996937774964, 49.824462332706936, 50.209222640552426, 51.813848212475, 52.71598505800132, 53.071357963656716, 54.0545146413874, 55.25288868699175, 57.75355035728254, 61.94343793238628, 65.90267291063083, 67.49175232433771, 69.34754969719684, 70.34494855498875, 70.10566762503012, 70.24562546026075, 69.6764013121588, 69.69700388425271, 69.85192172557055, 70.91018035294724, 72.18527610934143, 71.32873187988228, 69.15177787374124, 68.92236868673555, 69.3189558803187, 69.3189558803187, 70.44477326177548, 69.24256113205334, 67.25192812241372, 65.6493313485966, 64.1105393432015, 59.77573998390954, 55.68677844632963, 51.914874689041014, 49.540575544378214, 47.9528378495714, 45.89512482472192, 43.37637364500472, 41.153557758578025, 40.232492749231234, 38.294977769040585, 34.134994335724215, 29.816296868232087, 24.979646617714412, 21.620125356416274, 18.48966179013553, 15.29099867489558, 12.255579836638963, 9.534467147999862, 5.606970850885176, 0.979495443789653])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_05 'Camel acceleration'
   */
  test('RandomNoisyImpulseSecondDerivative_05: Quadratic TS Estimation of the acceleration at the impulses of the Camel', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.randomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 77) // Theoretical value: 77, error: 0%
    testCurveAverage(curveMetrics, 47.838107500415106) // Theoretical value: 48.77198966975029, error: -1.91%
    testCurvePeak(curveMetrics, 79.38620350537681) // Theoretical value: 79.53987275969335, error: -0.19%
    testCurvePeakPosition(curveMetrics, 0.2236842105263158) // Theoretical value: 0.21052631578947367, error: 6.25%
    testCurve(curveMetrics, [2.365876116218291, 11.230983530714699, 20.824949574364332, 27.88508055979118, 33.584353322297176, 38.52748109718586, 43.80337742924518, 52.439367830616376, 61.55165636669405, 66.2809958352417, 69.75360322805369, 71.37944083308774, 72.19313106453455, 73.23091646775323, 74.15858780089792, 76.66666712302938, 78.2475003479845, 79.38620350537681, 79.32285136102087, 77.07731381505604, 73.67610932175234, 70.13626022756182, 66.83616828103979, 64.34399139096631, 62.05675981903691, 59.72174348435191, 57.66466435567695, 53.443960558743896, 48.55129233650264, 39.379320356674626, 28.337574328723274, 19.633582856405404, 11.640203561329663, 6.021516252229516, 3.784633210309502, 2.394245603314204, 1.9063151823799078, 2.2515391161750724, 4.780615758679863, 8.1425510581325, 13.616439316296137, 20.526684016541868, 28.68536090697785, 36.53477435038863, 42.60759449556921, 46.55084553787246, 50.719567330427545, 53.89184580868388, 57.16914193797602, 61.03388172856002, 64.89453827524838, 70.02855005854457, 72.36527306299409, 75.16227069234745, 77.09422829856463, 76.63895166077404, 75.1516450963151, 71.78806621353877, 69.53858557525936, 68.85047456141653, 68.77987928833217, 68.08975077168128, 65.96523374203585, 64.16456226973455, 63.43120728434017, 61.43498555940464, 57.005955440010766, 52.453553989365574, 47.417883603724135, 42.26303127427821, 38.099193479972854, 33.57001597276056, 30.04466194602917, 25.385693583390744, 20.830832747018167, 13.422546548638824, 3.7131868377994524])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_06 'Alps acceleration'
   */
  test('RandomNoisyImpulseSecondDerivative_06: Quadratic TS Estimation of the acceleration at the impulses of the Alps', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.randomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 75, error: 0%
    testCurveAverage(curveMetrics, 49.614631459154346) // Theoretical value: 49.924977130234495, error: -0.62%
    testCurvePeak(curveMetrics, 87.77154083650201) // Theoretical value: 87.16166291612296, error: 0.70%
    testCurvePeakPosition(curveMetrics, 0.47297297297297297) // Theoretical value: 0.4594594594594595, error: 2.94%
    testCurve(curveMetrics, [3.5728406920126026, 9.801432843294211, 13.888722692767347, 17.484007413917396, 20.380045695532687, 24.57266157775925, 30.511327131262444, 36.99287097957766, 40.0576363449153, 42.460231715263625, 43.55632042672803, 43.4260786167994, 43.85751252562209, 44.349494147878204, 46.00066146512326, 47.60636200857695, 49.082517916267385, 49.77523447203346, 49.995380980628674, 51.06429519629438, 53.087728758795016, 54.924075987905894, 58.35594185423591, 63.60180366680815, 70.05985213175116, 76.21363975198851, 78.74770081213728, 80.43339002480845, 81.29590050204992, 81.00343235183495, 81.25952549998853, 81.41336805527862, 82.85961469165426, 85.78035428282541, 87.29541894918313, 87.77154083650201, 87.53371742876581, 86.67884654765263, 84.21725986007901, 81.75593404247131, 78.77581483507194, 76.50245065233281, 74.22235612342024, 72.31829019420536, 70.64434972622237, 67.42941261534327, 62.841779302751775, 58.795282587579194, 55.83312965798753, 54.625824824407744, 53.40901622579221, 49.56559804753636, 47.99120737607785, 47.41741290809761, 46.0652207412343, 44.365007363107935, 40.44821967571201, 38.00725305412075, 37.69988497389907, 38.064092683817776, 37.6844050605868, 36.8656108866835, 34.981737323913976, 35.73476340828374, 34.7472270850001, 31.766232414419008, 28.137584420526185, 24.187909268086166, 21.223083455615594, 18.69471482628829, 16.028179149525187, 13.19333413113404, 10.64183728846645, 7.050535677105678, 2.413920593252558])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_07 'ArtificialStroke acceleration'
   */
  test('RandomNoisyImpulseSecondDerivative_07: Quadratic TS Estimation of the acceleration at the impulses of the ArtificialStroke', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.randomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 73) // Theoretical value: 71, error: 2.82%
    testCurveAverage(curveMetrics, 51.622423965552215) // Theoretical value: 53.423596358207, error: -3.37%
    testCurvePeak(curveMetrics, 91.37960693616064) // Theoretical value: 90.6120080005848, error: 0.85%
    testCurvePeakPosition(curveMetrics, 0.4583333333333333) // Theoretical value: 0.4714285714285714, error: -2.78%
    testCurve(curveMetrics, [0.3218325514061446, 3.9575500894912814, 7.342374340633244, 12.360882479944308, 19.6407988088028, 28.185728732633073, 33.98529932019595, 37.96333257779651, 40.55760015559149, 42.5301324231542, 45.03272164822214, 48.027182975218494, 53.678290899744844, 59.1912312193654, 63.31178126998835, 66.76998291484956, 68.20467315249606, 70.19723214810409, 71.41966631384224, 72.2305490557697, 74.00314661458793, 77.20136521460314, 81.48027599290631, 85.38858022336359, 86.41603174171858, 86.92786325179458, 87.05778046091484, 85.51345347785934, 85.02959503198585, 85.13334570605628, 86.30936454602747, 89.09546577851151, 90.91516086198904, 91.37960693616064, 91.1484200580515, 89.94311270772718, 86.8911124490775, 83.92599828965832, 80.32847517574507, 77.86085067274254, 75.27070627689463, 73.81427585835195, 72.55020981133579, 69.58315955376584, 65.85644866767838, 63.66892270343422, 62.076762921813845, 61.35204288645629, 61.34897864464372, 57.20277214996333, 54.43239416075723, 51.05662597185108, 48.987897810452395, 44.259843095528254, 39.47574921391826, 35.118485451002385, 32.73014064892594, 31.119461796026755, 29.264253825681973, 27.02725293209028, 24.983095388742218, 24.897187201115248, 23.513166511794566, 20.303010655788256, 16.6712482495024, 13.195856100684765, 10.91086144327898, 9.394410445494936, 7.669955686887356, 6.247747350384025, 4.886731953406989, 2.598589102394663, 0.1108567465328194])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_08 'cleanSimulatorDrive acceleration'
   */
  test('RandomNoisyImpulseSecondDerivative_08: Quadratic TS Estimation of the acceleration at the impulses of the cleanSimulator', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.randomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.419950086552035) // Theoretical value: 51.50207425225561, error: -2.10%
    testCurvePeak(curveMetrics, 78.42572505054557) // Theoretical value: 77.28766178403413, error: 1.47%
    testCurvePeakPosition(curveMetrics, 0.4794520547945205) // Theoretical value: 0.4583333333333333, error: 4.61%
    testCurve(curveMetrics, [0.45578115894058935, 5.885739504303819, 9.18773144533272, 12.241383569812015, 14.809663115957111, 19.261701723176955, 24.9791514824538, 32.76426823198358, 36.88295157865208, 40.033463141812035, 41.942192200435734, 43.189829125134146, 44.878008123994746, 47.0753413568068, 51.669461799648346, 56.190996152206395, 59.75478093226715, 62.01065215184221, 63.01881408199998, 64.4270343773068, 65.10050966712546, 65.20186545951199, 66.59323327345007, 69.20369568574972, 72.78042671269895, 75.75471356680927, 76.71100141005999, 76.99526985243733, 76.51558344025315, 74.40059427891708, 73.39829453323776, 73.35599164749412, 74.02757590328449, 76.39029109480833, 78.19260432407754, 78.42572505054557, 78.41665937152857, 78.22651713929983, 76.16633877714, 75.04579769038108, 73.18070984890647, 71.77862960890278, 70.73886335952028, 71.49023231868455, 71.57385828994339, 69.78896445592856, 67.07010786035929, 65.99196792555264, 65.65026427506434, 65.10599553077114, 65.62810477093362, 63.65320383030061, 61.26998921071947, 58.878128882983845, 57.11776889934998, 52.51246003361783, 48.19468101839736, 44.084509921063386, 41.720729620148425, 40.017121548133254, 37.93744841488321, 35.53965298813311, 33.44304720240011, 32.82904133876834, 30.99149244888867, 27.02907081725646, 22.961633844919398, 18.77286351890053, 15.657163278231788, 12.959122696670935, 10.196482717302978, 7.867241138471382, 5.693853074709889, 2.1902675831551655])
  })
})

describe('Test behaviour of the TSQuadraticSeries with the impulses of a flywheel sensor for the first derivatives, with systematic noise', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_09 'Basic Pyramid velocity'
   */
  test('SystematicNoisyImpulseFirstDerivative_01: Quadratic TS Estimation of the velocity at the impulses of the Pyramid', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.systematicNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.53075851247578) // Theoretical value: 116.5297625875102, error: 0.00085%
    testCurvePeak(curveMetrics, 132.0833902424028) // Theoretical value: 131.9138794662544, error: 0.13%
    testCurvePeakPosition(curveMetrics, 0.8987341772151899) // Theoretical value: 0.9113924050632911, error: -1.39%
    testCurve(curveMetrics, [97.53988307772454, 97.24199191285129, 97.222828211235, 97.31878210214975, 97.6782957283836, 97.7888875036428, 97.68413882464952, 97.57303526934867, 97.78668601917519, 98.10681186715033, 98.69285679322724, 99.0193834030812, 99.14006512933548, 99.23600598215413, 99.66945303826179, 100.20800528981016, 101.00753310589045, 101.53433253398515, 101.8625638046529, 102.14374179987703, 102.77543864532203, 103.51643393498375, 104.50786821833526, 105.21927802226821, 105.72036163361702, 106.15986644633733, 106.96220274048869, 107.88336428928972, 109.03831095578607, 109.89711527575446, 110.55166272369456, 111.1257337373246, 112.0709038917031, 113.14210267575504, 114.41235907199712, 115.32755260842873, 116.02997392724808, 116.65506352166017, 117.53406900143773, 118.60363681756485, 119.76110063645592, 120.531910804488, 121.13508609759839, 121.520407460522, 122.24905367810902, 123.13239917822818, 124.11314375175584, 124.7048694408827, 125.11772612554279, 125.33047684714253, 125.89336395876705, 126.61492059248053, 127.43548807225216, 127.86733413198948, 128.11241810176833, 128.17408979553414, 128.57890212987945, 129.15639764825823, 129.8287726207176, 130.11455099918425, 130.207470237378, 130.12870668747692, 130.38747065609346, 130.82836978200612, 131.3595642936503, 131.50798930823282, 131.4591881030293, 131.2465958803378, 131.3667414723309, 131.67450088723, 132.0692019954935, 132.0833902424028, 131.8993532695287, 131.5560763169471, 131.54145365305075, 131.71593549364417, 131.9761285984601, 131.85858821798297, 131.53894278701574, 131.09402150863076])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_10 'Parabola velocity'
   */
  test('SystematicNoisyImpulseFirstDerivative_02: Quadratic TS Estimation of the velocity at the impulses of the parabola', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.systematicNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.35259698749528) // Theoretical value: 116.35273976235646, error: -0.00012%
    testCurvePeak(curveMetrics, 131.8939180109129) // Theoretical value: 131.73077482640673, error: 0.12%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9367088607594937, error: 2.70%
    testCurve(curveMetrics, [97.58098379871473, 97.30119788023637, 97.32241740514405, 97.44836048014889, 97.91390910658916, 98.10017005370777, 98.07361771082941, 98.03043686889322, 98.34748988127562, 98.7620042484472, 99.46092642073808, 99.88884425404012, 100.10317193801436, 100.28508247104429, 100.81361613669571, 101.455691260361, 102.31267497702845, 102.87737403602415, 103.2870889483149, 103.61400772022779, 104.27305337866926, 105.06554905846906, 106.02413401259003, 106.67399639122857, 107.15935941710529, 107.58408810457087, 108.29019157048299, 109.1769779553631, 110.16562894425647, 110.86721686479609, 111.36049857821905, 111.82536246092565, 112.52855475458637, 113.4463934757863, 114.41892541193897, 115.12779171089778, 115.59624178095743, 116.04015311839765, 116.71535951408646, 117.61718987398785, 118.55427603222518, 119.22179735416125, 119.64561950193524, 120.0113157337197, 120.64125698298352, 121.48356215690137, 122.37107687589116, 122.96465517997387, 123.32307303524286, 123.58707035521923, 124.14195108968238, 124.89811186104203, 125.71887259654682, 126.20808527547473, 126.47822692204744, 126.62507853347935, 127.0811185743766, 127.73050127283818, 128.45126549691008, 128.82745525673636, 128.99027196474208, 129.0037348953535, 129.34161462208698, 129.86434975092374, 130.47484816921235, 130.70878021220204, 130.7469166198979, 130.60727538298798, 130.81120990466292, 131.18737354821712, 131.6634086353232, 131.73881890229507, 131.6332661794012, 131.32000748850064, 131.3715192405662, 131.5771161575888, 131.8939180109129, 131.7955603129955, 131.52055339852592, 131.0571135420468])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_11 'dromedaryLeft velocity'
   */
  test('SystematicNoisyImpulseFirstDerivative_03: Quadratic TS Estimation of the velocity at the impulses of the dromedaryLeft', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.systematicNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.22149328382315) // Theoretical value: 116.2211317670387, error: 0.00031%
    testCurvePeak(curveMetrics, 131.73897409310013) // Theoretical value: 131.57781622570928, error: 0.12%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.6198073228698, 97.35389599299818, 97.3868911731047, 97.5595567267606, 98.05401800767979, 98.2828153454538, 98.31630102444349, 98.31255832859242, 98.71041320463081, 99.18760573957474, 99.97861255485611, 100.48071209933846, 100.76222846754064, 101.01300544516477, 101.6193908191641, 102.34077084933386, 103.26529166922546, 103.88666277878116, 104.35943667100366, 104.75005310716364, 105.45084447311194, 106.3101012241824, 107.28959464868763, 107.97528834866773, 108.46304870076295, 108.9231208598377, 109.61389855807556, 110.51411868373225, 111.45646435341143, 112.14889089886952, 112.60639214304575, 113.01177185160861, 113.6658403046369, 114.51152251416875, 115.41068093607271, 116.0151415756012, 116.41238590179054, 116.68539797405055, 117.25114145093107, 117.9812212832943, 118.79337765283083, 119.25943234308289, 119.54760774071224, 119.65017609748305, 120.0854856548927, 120.70019775054482, 121.38740829979395, 121.76505788849377, 121.92733792618498, 122.03723353821069, 122.44791653257477, 123.05593376165251, 123.81153606330327, 124.23549404564142, 124.43851616219818, 124.61823918139342, 125.06605610147079, 125.75413295174656, 126.48454204525228, 126.94338484590571, 127.14192898253741, 127.28689107095067, 127.70952166641092, 128.345243109149, 129.03802125561788, 129.4068038234272, 129.55631697123144, 129.54607061241927, 129.86921911054606, 130.35783722107328, 130.95369115423478, 131.14361789331923, 131.15893654954618, 130.92334095894677, 131.02762226338098, 131.3454494322454, 131.73897409310013, 131.7039823931404, 131.5020061772501, 131.01802737174017])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_12 'dromedaryRight velocity'
   */
  test('SystematicNoisyImpulseFirstDerivative_04: Quadratic TS Estimation of the velocity at the impulses of the dromedaryRight', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.systematicNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.17490247892374) // Theoretical value: 116.175936813199, error: -0.00089%
    testCurvePeak(curveMetrics, 131.82828634334888) // Theoretical value: 131.6560112556578, error: 0.13%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9493670886075949, error: 1.33%
    testCurve(curveMetrics, [97.66856686419922, 97.4000289107583, 97.50929636527178, 97.74420170235831, 98.3141313141503, 98.61558152677352, 98.72713823636386, 98.7978876155801, 99.28163477268134, 99.84586074386897, 100.68185084556109, 101.2319520667109, 101.57380920063773, 101.86841369808664, 102.47965291450066, 103.24673997906649, 104.09244230066997, 104.68173765906403, 105.06469794872544, 105.39386856646274, 105.96258364849587, 106.68003517163277, 107.47929365458623, 107.95586385776505, 108.28446712501363, 108.45209647366849, 108.91361027094189, 109.55682632438908, 110.30043699080989, 110.77313965427561, 111.07094169849708, 111.27736575717614, 111.84200511684588, 112.5484205984194, 113.43420165461816, 113.99321372421537, 114.37572508776856, 114.69999383299552, 115.32105580180445, 116.13893070918368, 117.05349846014929, 117.67261024149752, 118.06754825831001, 118.43858719177553, 119.05511693303356, 119.90228276017842, 120.7900896043808, 121.41356624656646, 121.7834927710611, 122.10986804296107, 122.69427137626758, 123.50196934775795, 124.3533215511959, 124.90785876633879, 125.22609636504913, 125.44485947719224, 125.9603854612617, 126.67416883260535, 127.45546644160981, 127.89867939699235, 128.1273583036755, 128.20832354289743, 128.6128944608128, 129.1974487042412, 129.87423091014557, 130.1675033088046, 130.27287835763536, 130.18007235788656, 130.44529939479628, 130.86750046621916, 131.40004346051256, 131.51903695637003, 131.4634043364731, 131.17050010615492, 131.23864612684642, 131.4833645508583, 131.82828634334888, 131.7455324535565, 131.4911886704698, 131.01524759141222])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_13 'Camel velocity'
   */
  test('SystematicNoisyImpulseFirstDerivative_05: Quadratic TS Estimation of the velocity at the impulses of the Camel', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.systematicNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 115.95328208362665) // Theoretical value: 115.95126256624819, error: 0.0017%
    testCurvePeak(curveMetrics, 131.62658548960246) // Theoretical value: 131.523677276151, error: 0.078%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9746835443037974, error: -1.30%
    testCurve(curveMetrics, [97.73210295239096, 97.5101149088439, 97.63998488659348, 98.02030149084072, 98.58154736200396, 98.97473972381061, 99.2095181918663, 99.40079339090744, 100.01002716350422, 100.72155936852141, 101.72861233374545, 102.43188236159517, 102.9356261889061, 103.38263445570391, 104.18001388601533, 105.11582105645425, 106.16042987120318, 106.91913964879859, 107.46913499332743, 107.96363513060061, 108.70533970822521, 109.59301298532387, 110.56674205666525, 111.20549967887644, 111.69260288593938, 111.93093881139413, 112.44542922934596, 113.16249393046223, 113.93188191027286, 114.31274445793309, 114.56106891764847, 114.41582435318708, 114.59330120840877, 114.98769232618477, 115.47011088589775, 115.44085265694271, 115.29283113125967, 115.03437753824139, 115.05399616422216, 115.1660587425673, 115.68852269727529, 115.88219004969021, 115.82843075211457, 115.73646402047764, 116.11169257039683, 116.58562679628704, 117.39801185855902, 117.87457652209491, 118.11735219161591, 118.30702835480042, 118.90536547726617, 119.64122849186276, 120.57597015867827, 121.16283628452163, 121.54755175860998, 121.8912539081773, 122.51624139861121, 123.36799669724462, 124.26836026149886, 124.8953191741295, 125.26829359092517, 125.56543488673509, 126.15090189201771, 126.92672622957957, 127.77925604226425, 128.27812717274332, 128.58257800423226, 128.67065107848424, 129.09489659476247, 129.7126054604637, 130.4248856094801, 130.71084045689256, 130.8313208866225, 130.6454110296234, 130.79833030227192, 131.1849524334586, 131.62658548960246, 131.6246780233613, 131.46635040006632, 130.96730273800137])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_14 'Alps velocity'
   */
  test('SystematicNoisyImpulseFirstDerivative_06: Quadratic TS Estimation of the velocity at the impulses of the Alps', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.systematicNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.31872315485467) // Theoretical value: 116.31901112356518, error: -0.00025%
    testCurvePeak(curveMetrics, 131.8134819001574) // Theoretical value: 131.63400356610939, error: 0.14%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.62596503298928, 97.36398702706279, 97.41178560945629, 97.59577561605067, 98.09825841547797, 98.33448357792248, 98.36273346556877, 98.36463376501615, 98.74495171824896, 99.22234512094929, 99.93627334268382, 100.36468901597823, 100.6127795307017, 100.8074075593835, 101.30036956777423, 101.95592154170618, 102.67892241701804, 103.16091815995895, 103.4445502873364, 103.73729061222144, 104.20245419711625, 104.85833057460127, 105.72810456920502, 106.33356796093392, 106.71941729377693, 107.04507887706586, 107.76359512885807, 108.59513757916557, 109.6527912460217, 110.38413834948653, 110.95152508093355, 111.43678889488274, 112.23699356725274, 113.21840175984573, 114.2926497436058, 115.07469458676394, 115.62608913211648, 116.1450444706498, 116.9008424763847, 117.86920862319437, 118.8861372171433, 119.60201824021601, 120.10605341035779, 120.4618358346512, 121.12546806360399, 121.95140243074013, 122.87332013769878, 123.41086790770078, 123.78232031403871, 123.91015145142097, 124.38323249390805, 125.03759194050258, 125.80257910311684, 126.14840809189474, 126.29128511347795, 126.38465118843388, 126.73707425149951, 127.3320199626599, 127.96064211826535, 128.31564548771706, 128.41000640707793, 128.45717299176383, 128.77707394588583, 129.3231245035497, 129.9196651613039, 130.19851306312648, 130.24948107931345, 130.16858540829884, 130.4051646403991, 130.82611874706396, 131.34063046769768, 131.46551733268296, 131.4082146495508, 131.12986690396872, 131.20872579357155, 131.46086591259484, 131.8134819001574, 131.74439269297264, 131.5033794236826, 131.02627110929922])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_15 'ArtificialStroke velocity'
   */
  test('SystematicNoisyImpulseFirstDerivative_07: Quadratic TS Estimation of the velocity at the impulses of the ArtificialStroke', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.systematicNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 118.08675848278503) // Theoretical value: 118.08210601480499, error: 0.0039%
    testCurvePeak(curveMetrics, 132.20550629824314) // Theoretical value: 132.00975548138237, error: 0.15%
    testCurvePeakPosition(curveMetrics, 0.9135802469135802) // Theoretical value: 0.9012345679012346, error: 1.37%
    testCurve(curveMetrics, [97.37701954519747, 97.41319463920541, 97.79157607840895, 97.89592964727821, 97.80558949141322, 97.68924094296224, 97.94458234339822, 98.32147436102326, 98.99204011569822, 99.40774770347736, 99.59108705541331, 99.76431975681396, 100.30261656869374, 100.93709061034019, 101.84193469442744, 102.46214216880838, 102.8845691351074, 103.24687522387109, 103.96465378794903, 104.80058316082284, 105.83410742694082, 106.55820166878516, 107.1291958422849, 107.61283045063692, 108.41632332479617, 109.37666688605134, 110.47902539059714, 111.26414406088793, 111.86201650867372, 112.41409992460143, 113.22759103401984, 114.24740653670301, 115.34182812069832, 116.15377301863236, 116.72619061040348, 117.26884105348108, 118.04359931713498, 119.02765979638923, 120.0722382162619, 120.79501257866866, 121.31890018209833, 121.66336760351595, 122.34056693318928, 123.17725410849368, 124.1049967736941, 124.66399309523251, 125.03022467724489, 125.22800858618598, 125.75427865816255, 126.45589767794763, 127.24364970714669, 127.66593095795326, 127.88633971844858, 127.95092191946493, 128.34119182427372, 128.91810832591716, 129.5759374368614, 129.87279875639308, 129.96040845383123, 129.9015347258409, 130.16540950934046, 130.6243087711872, 131.15948602434025, 131.33703446717746, 131.30089536774577, 131.1250872569336, 131.2687193491032, 131.6130156889032, 132.02978106796127, 132.09124911971043, 131.93732262412925, 131.64841152454312, 131.67512770221032, 131.9053918436865, 132.20550629824314, 132.1521545559337, 131.8832380679529, 131.4827454159726, 131.39407177374017, 131.51575606601315, 131.70908946897077, 131.55106470571727])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_16 'cleanSimulatorDrive velocity'
   */
  test('SystematicNoisyImpulseFirstDerivative_08: Quadratic TS Estimation of the velocity at the impulses of the cleanSimulator', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.35259698749528) // Theoretical value: 116.35273976235646, error: -0.00012%
    testCurvePeak(curveMetrics, 131.8939180109129) // Theoretical value: 131.73077482640673, error: 0.12%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9367088607594937, error: 2.70%
    testCurve(curveMetrics, [97.58098379871473, 97.30119788023637, 97.32241740514405, 97.44836048014889, 97.91390910658916, 98.10017005370777, 98.07361771082941, 98.03043686889322, 98.34748988127562, 98.7620042484472, 99.46092642073808, 99.88884425404012, 100.10317193801436, 100.28508247104429, 100.81361613669571, 101.455691260361, 102.31267497702845, 102.87737403602415, 103.2870889483149, 103.61400772022779, 104.27305337866926, 105.06554905846906, 106.02413401259003, 106.67399639122857, 107.15935941710529, 107.58408810457087, 108.29019157048299, 109.1769779553631, 110.16562894425647, 110.86721686479609, 111.36049857821905, 111.82536246092565, 112.52855475458637, 113.4463934757863, 114.41892541193897, 115.12779171089778, 115.59624178095743, 116.04015311839765, 116.71535951408646, 117.61718987398785, 118.55427603222518, 119.22179735416125, 119.64561950193524, 120.0113157337197, 120.64125698298352, 121.48356215690137, 122.37107687589116, 122.96465517997387, 123.32307303524286, 123.58707035521923, 124.14195108968238, 124.89811186104203, 125.71887259654682, 126.20808527547473, 126.47822692204744, 126.62507853347935, 127.0811185743766, 127.73050127283818, 128.45126549691008, 128.82745525673636, 128.99027196474208, 129.0037348953535, 129.34161462208698, 129.86434975092374, 130.47484816921235, 130.70878021220204, 130.7469166198979, 130.60727538298798, 130.81120990466292, 131.18737354821712, 131.6634086353232, 131.73881890229507, 131.6332661794012, 131.32000748850064, 131.3715192405662, 131.5771161575888, 131.8939180109129, 131.7955603129955, 131.52055339852592, 131.0571135420468])
  })
})

describe('Test behaviour of the TSQuadraticSeries with the impulses of a flywheel sensor for the second derivatives, with systematic noise', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_01 'Basic Pyramid acceleration'
   */
  test('SystematicNoisyImpulseSecondDerivative_01: Quadratic TS Estimation of the acceleration at the impulses of the Pyramid', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.systematicNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 70, error: 5.71%
    testCurveAverage(curveMetrics, 52.39905929672211) // Theoretical value: 54.120747544999226, error: -3.18%
    testCurvePeak(curveMetrics, 124.75707601195066) // Theoretical value: 107.7679295288802, error: 15.76%
    testCurvePeakPosition(curveMetrics, 0.4246575342465753) // Theoretical value: 0.463768115942029, error: -8.43%
    testCurve(curveMetrics, [12.273229665398471, 20.401984330659314, 7.023664517926424, 0, 2.475794426279661, 17.694446491278228, 31.94572077217741, 41.650680218404844, 27.830991044172393, 13.967636907139124, 22.16755696837845, 38.70747883608151, 53.13991901406395, 63.104262290611196, 48.181672929919316, 33.852915596994876, 40.838613939991035, 58.90333733968181, 74.40523102404029, 84.47711953954743, 67.94442332744569, 52.66850057263109, 58.320611532745126, 78.09755285044079, 95.52275186219795, 105.26115147842677, 87.00112317921138, 69.78059920836077, 74.89747999203232, 97.29883582572069, 116.27057092929228, 124.75707601195066, 102.61277218158804, 79.68813838902139, 77.515549383871, 101.96028788377761, 121.89579767223202, 117.2666934725842, 91.00650805015134, 67.84904469114491, 59.76696711446441, 83.38958689428839, 105.76178298538672, 101.26006980909209, 72.9399991216917, 47.13295346610494, 39.991672109615166, 65.38600204191673, 89.43111703145411, 85.34960944847516, 55.516414994788725, 27.514577618855757, 21.49271775013454, 47.84319243982891, 73.20201731075116, 69.22663868348181, 38.47021237400017, 9.009568884385775, 3.657117914405627, 30.615782295969616, 56.93808073509412, 52.797723093729125, 21.67145282921191, 0, 0, 13.581421742184514, 40.52302174713574, 36.17711464461209, 5.0073853914429325, 0, 0, 0, 23.850889484674262, 19.367573652688584])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_02 'Parabola acceleration'
   */
  test('SystematicNoisyImpulseSecondDerivative_02: Quadratic TS Estimation of the acceleration at the impulses of the parabola', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.systematicNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 73, error: 2.74%
    testCurveAverage(curveMetrics, 50.86556627244002) // Theoretical value: 51.50207425225561, error: -1.24%
    testCurvePeak(curveMetrics, 100.47253659269558) // Theoretical value: 77.28766178403413, error: 30.00%
    testCurvePeakPosition(curveMetrics, 0.43243243243243246) // Theoretical value: 0.4583333333333333, error: -5.65%
    testCurve(curveMetrics, [0.10212388781949544, 15.75151670971966, 26.18964166039011, 13.895923443329455, 1.4194609302865104, 11.72697308380208, 27.16220726489209, 40.81822884047193, 51.646661809265666, 37.734424053036534, 23.68820499815883, 30.17848725322112, 47.46035697977952, 63.053544322092314, 71.13316920098559, 55.42660718250957, 39.37680090595674, 43.063092825916, 63.29387521297238, 80.23511184223891, 86.51554356037846, 67.45166670618757, 49.39976494816391, 50.960020476989015, 72.83854584460332, 91.60475707458053, 96.45783168074092, 74.29403121790327, 53.86002500009343, 54.0985869156971, 76.6494664992771, 97.40070382369434, 100.47253659269558, 76.97040546011843, 53.527931529151, 52.9653969605735, 76.71525701191518, 100.3025698486644, 100.383645432782, 74.51984096051888, 50.40119730352696, 47.382367990448884, 73.47395793714861, 96.6292837467694, 96.6292837467694, 68.81051767898396, 43.663382009935155, 39.05262613841228, 65.87843253902685, 90.02504535307152, 89.14995459571716, 59.67939097469997, 32.56792504911469, 27.855579179659614, 54.924419441867244, 79.9759600158662, 76.93079638303561, 47.35480222245441, 18.48008937778666, 13.771565159866833, 40.79792258489723, 66.51083595926116, 62.603939596485056, 31.974020016697658, 1.930625374085093, 0, 23.59274940298622, 50.04438826099067, 44.562429947404055, 13.583374735069658, 0, 0, 3.3081308177788613, 29.92413256484332, 22.703404376769715])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_03 'dromedaryLeft acceleration'
   */
  test('SystematicNoisyImpulseSecondDerivative_03: Quadratic TS Estimation of the acceleration at the impulses of the dromedaryLeft', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.systematicNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 75, error: 0%
    testCurveAverage(curveMetrics, 50.112513198085196) // Theoretical value: 49.84393337387397, error: 0.54%
    testCurvePeak(curveMetrics, 95.10277662362148) // Theoretical value: 73.8347843312229, error: 28.80%
    testCurvePeakPosition(curveMetrics, 0.35135135135135137) // Theoretical value: 0.32432432432432434, error: 8.33%
    testCurve(curveMetrics, [1.9828798112306343, 19.398638068230206, 28.975422379610123, 18.29302429095074, 6.606868294262519, 17.11845116526991, 33.701583341567684, 47.86718452721514, 58.88353375811437, 45.06023000903345, 31.003426132271585, 37.27720456544081, 54.963436834792795, 70.87453964078766, 78.80567405792533, 62.57707469491183, 45.89402410599684, 48.29213906851682, 69.29967425960638, 87.03568408560909, 92.36791964560659, 71.42423678786085, 51.95838266939063, 52.14807283375747, 73.3264163938137, 93.30300040632069, 95.10277662362148, 72.59577341976103, 50.88219341793709, 48.60564285594023, 71.89716653220512, 91.81948303809924, 91.67959139384311, 66.90923761207375, 43.95133138250233, 39.78922784906355, 62.871276385094234, 83.56193447619216, 80.63868362815072, 55.016518320553274, 30.497983224518066, 24.797937605817673, 47.785744660205125, 70.56750831858056, 69.72964152739048, 44.085072732464376, 19.085716010928714, 20.97790716774634, 47.33761124363501, 72.43820585925386, 78.64143270110137, 51.93992282017105, 25.1936989241076, 26.996048389025034, 54.731245096878425, 81.43089921423834, 82.88020983260057, 54.418380766840244, 25.661084488218386, 23.454818635195082, 52.56518916279215, 78.03702257034242, 75.56421905952996, 46.16513939050718, 16.494941850196245, 11.868763200606452, 38.92133111796312, 64.59955089059156, 58.04614559620964, 27.75006760805311, 0, 0, 15.110848522374116, 39.17211574301794, 27.732527162160153])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_04 'dromedaryRight acceleration'
   */
  test('SystematicNoisyImpulseSecondDerivative_04: Quadratic TS Estimation of the acceleration at the impulses of the dromedaryRight', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.systematicNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 75, error: 0%
    testCurveAverage(curveMetrics, 50.4699708598484) // Theoretical value: 49.9324676067311, error: 1.08%
    testCurvePeak(curveMetrics, 96.82672281085263) // Theoretical value: 71.76142805053536, error: 34.93%
    testCurvePeakPosition(curveMetrics, 0.5945945945945946) // Theoretical value: 0.581081081081081, error: 2.33%
    testCurve(curveMetrics, [7.400377474828026, 25.028613222407955, 35.65097410293171, 25.292085106751657, 14.239660158808352, 24.84862670642091, 41.92880257711046, 55.24812863817047, 66.10075517161314, 51.51724642270527, 35.44519526235976, 38.48175895332351, 58.58756049599025, 74.6266028359654, 78.53021338961655, 59.01934975259225, 39.842191398460834, 38.0047825722337, 58.22549737151437, 74.52915315518777, 72.01634293545567, 51.20092685704823, 31.496013413734055, 27.69049690939277, 46.78008928812516, 66.95121458587215, 69.44767459008177, 48.368785411972055, 29.96927951230749, 34.35958187653141, 57.41288204744347, 77.20906741387832, 84.0929902677064, 62.54719275940809, 41.574672079111195, 43.56067652065093, 68.25630327220179, 89.53870183150643, 94.71689596999926, 69.75385616570729, 46.29569663548354, 46.37480660168335, 71.32742024475205, 95.60927363315412, 96.82672281085263, 70.54332656796615, 44.66317992279312, 43.00252315532599, 70.01153235360746, 94.20662310607713, 94.20662310607713, 65.48595107804664, 39.26916222113317, 34.69769045065306, 62.06705359200772, 86.73882892615381, 84.53154129583595, 55.05044280562035, 26.633638801446175, 21.930268442078198, 48.830444323917064, 74.08808774421489, 70.05038973166684, 39.56840613965906, 9.91841185106318, 3.543884486344983, 30.56229794596664, 56.6711519840477, 49.90622111196034, 19.21586104756039, 0, 0, 7.356253181160512, 32.776991677383336, 23.795889035811275])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_05 'Camel acceleration'
   */
  test('SystematicNoisyImpulseSecondDerivative_05: Quadratic TS Estimation of the acceleration at the impulses of the Camel', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.systematicNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 77, error: -1.30%
    testCurveAverage(curveMetrics, 49.43363256589661) // Theoretical value: 48.77198966975029, error: 1.36%
    testCurvePeak(curveMetrics, 100.96025172962135) // Theoretical value: 79.53987275969335, error: 26.93%
    testCurvePeakPosition(curveMetrics, 0.7466666666666667) // Theoretical value: 0.21052631578947367, error: 254.67%
    testCurve(curveMetrics, [11.373295540543849, 28.91920271372198, 40.884714864259706, 35.351576930016115, 24.912064660192108, 35.72551854509908, 54.759334892537886, 70.0981213885888, 81.61196818968938, 67.47220285680278, 52.221646588334266, 55.95724134139361, 76.73927002768636, 93.05488263998654, 98.63343689306458, 78.12345228488158, 58.26451128175994, 56.1450050859326, 77.74883121692692, 94.49500522158141, 91.51658727605277, 69.68476703193474, 49.22448081940801, 41.147778088104744, 59.01834323055548, 76.57836443119395, 63.60964025178279, 43.718879544246136, 22.68504936679641, 8.254615192700728, 24.366629556018026, 39.905909825110804, 26.344687343725333, 3.7317928109866907, 0, 0, 0.7492011875702501, 23.243383296532727, 32.937481331672444, 16.117005431564078, 0, 13.879009781595833, 36.47743438116478, 55.48838044455262, 70.52421147658362, 51.24960615056767, 31.110926276482832, 37.51299521958008, 63.08843783338205, 85.25121400967919, 93.8773545934217, 69.97486158854272, 45.32610998595116, 47.09171980954779, 73.78079520353657, 98.29004754373241, 100.96025172962135, 73.42524970408584, 45.68697569634186, 42.96619956675985, 71.14549311770679, 95.07802863359063, 91.92490739060608, 62.88247485347296, 34.19452855117069, 27.170188346789182, 53.69624738559089, 77.53831751695145, 68.3130240097002, 39.26400848510207, 11.172349612642554, 0, 22.86204765280717, 46.846709604286474, 30.156315515703753, 3.423774157935995])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_06 'Alps acceleration'
   */
  test('SystematicNoisyImpulseSecondDerivative_06: Quadratic TS Estimation of the acceleration at the impulses of the Alps', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.systematicNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 75, error: 0%
    testCurveAverage(curveMetrics, 50.487351687701306) // Theoretical value: 49.924977130234495, error: 1.13%
    testCurvePeak(curveMetrics, 109.83822538015517) // Theoretical value: 87.16166291612296, error: 26.02%
    testCurvePeakPosition(curveMetrics, 0.43243243243243246) // Theoretical value: 0.4594594594594595, error: -5.88%
    testCurve(curveMetrics, [3.285163175952964, 20.357077554719055, 30.030235163842807, 19.203335184820183, 6.708536156385994, 16.03984676897055, 32.50489358617048, 46.08477053670026, 55.51099439773254, 40.879553016316976, 24.94692092023127, 27.34717094750539, 46.81604195876032, 62.648653396943914, 66.09707273795186, 47.45716841456614, 28.961214395062232, 31.831264400495698, 48.02763063066766, 68.36550868005537, 73.66347475052632, 57.194686541055326, 41.024942719423294, 49.29825684725873, 69.34671696979493, 86.22997521695716, 96.20982404419303, 78.13623433376938, 59.27753397088255, 61.41725664637391, 85.27582348098548, 104.70669466432483, 109.83822538015517, 85.99851303624199, 62.98992123196868, 61.86720859232878, 86.14894728225347, 107.8359095543507, 107.8359095543507, 81.59226040053952, 56.94819301891998, 52.370570500902616, 76.63814145596831, 98.42079078636934, 93.45433056204797, 66.24544730450891, 40.8578937722495, 32.34728455742332, 55.80822981457817, 79.24776576172991, 75.1229180880326, 43.99715136238237, 20.359836108635367, 15.868752000749513, 43.63011756384526, 71.3549010720161, 71.67516174510905, 42.48166115778383, 13.01206477053524, 11.257893018996173, 40.66748826324414, 67.2511747441925, 65.35823242939458, 35.20184092939498, 5.454655227009972, 1.2236590315843898, 28.916479315415245, 55.06026514172288, 50.17974328458833, 19.484283763994426, 0, 0, 8.678211603451672, 34.08925365511824, 24.89561752411627])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_07 'ArtificialStroke acceleration'
   */
  test('SystematicNoisyImpulseSecondDerivative_07: Quadratic TS Estimation of the acceleration at the impulses of the ArtificialStroke', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.systematicNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 71, error: 12.68%
    testCurveAverage(curveMetrics, 48.77489719428719) // Theoretical value: 53.423596358207, error: -8.70%
    testCurvePeak(curveMetrics, 113.52417658079219) // Theoretical value: 90.6120080005848, error: 25.29%
    testCurvePeakPosition(curveMetrics, 0.3924050632911392) // Theoretical value: 0.4714285714285714, error: -16.76%
    testCurve(curveMetrics, [9.472806497055718, 17.99533929612276, 5.909054634602937, 0, 4.769196821374534, 21.828240778851928, 37.105266696817225, 47.95447333488843, 35.271745050111775, 22.26939769289114, 31.64972942072466, 48.57316342975115, 62.27199837184759, 73.32745761029236, 58.218785092934965, 43.423119824122026, 48.43916300306506, 67.51012306313018, 84.17345415377034, 91.89296356646875, 74.3816779654694, 57.003232199413986, 59.44214058746884, 81.65835640682539, 100.17638613533711, 106.49565023373151, 84.46947490048497, 64.34218530996883, 65.2750050323886, 89.02655458402111, 109.04460101216651, 113.52417658079219, 89.22405292256464, 65.94400394261936, 65.0043705017628, 89.42296296403428, 110.94206133486071, 109.84768584783059, 83.73459583636134, 59.00755073816396, 53.262435478842896, 77.40770711067209, 99.9489075546327, 96.65993116903462, 68.2979214555013, 41.94871720628609, 36.43418227329094, 61.88206033264781, 85.97587288339395, 82.81300883040328, 53.26010088493557, 25.161604587414793, 20.16223077507648, 46.7330068064215, 72.0697551137174, 68.8023721133281, 38.53546955898967, 9.2756935113805, 4.528794091346441, 31.85073050748207, 58.25038564472456, 54.72293360418198, 24.025523207405755, 0, 0, 17.142345020644807, 44.35516205565863, 40.48914654799367, 9.644730560218491, 0, 0, 2.525044131963918, 30.19044156458818, 26.02208164810314, 0, 0, 0, 0, 15.96141281184062, 13.62986312576382])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_08 'cleanSimulatorDrive acceleration'
   */
  test('SystematicNoisyImpulseSecondDerivative_08: Quadratic TS Estimation of the acceleration at the impulses of the cleanSimulator', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 73, error: 2.74%
    testCurveAverage(curveMetrics, 50.86556627244002) // Theoretical value: 51.50207425225561, error: -1.24%
    testCurvePeak(curveMetrics, 100.47253659269558) // Theoretical value: 77.28766178403413, error: 30.00%
    testCurvePeakPosition(curveMetrics, 0.43243243243243246) // Theoretical value: 0.4583333333333333, error: -5.65%
    testCurve(curveMetrics, [0.10212388781949544, 15.75151670971966, 26.18964166039011, 13.895923443329455, 1.4194609302865104, 11.72697308380208, 27.16220726489209, 40.81822884047193, 51.646661809265666, 37.734424053036534, 23.68820499815883, 30.17848725322112, 47.46035697977952, 63.053544322092314, 71.13316920098559, 55.42660718250957, 39.37680090595674, 43.063092825916, 63.29387521297238, 80.23511184223891, 86.51554356037846, 67.45166670618757, 49.39976494816391, 50.960020476989015, 72.83854584460332, 91.60475707458053, 96.45783168074092, 74.29403121790327, 53.86002500009343, 54.0985869156971, 76.6494664992771, 97.40070382369434, 100.47253659269558, 76.97040546011843, 53.527931529151, 52.9653969605735, 76.71525701191518, 100.3025698486644, 100.383645432782, 74.51984096051888, 50.40119730352696, 47.382367990448884, 73.47395793714861, 96.6292837467694, 96.6292837467694, 68.81051767898396, 43.663382009935155, 39.05262613841228, 65.87843253902685, 90.02504535307152, 89.14995459571716, 59.67939097469997, 32.56792504911469, 27.855579179659614, 54.924419441867244, 79.9759600158662, 76.93079638303561, 47.35480222245441, 18.48008937778666, 13.771565159866833, 40.79792258489723, 66.51083595926116, 62.603939596485056, 31.974020016697658, 1.930625374085093, 0, 23.59274940298622, 50.04438826099067, 44.562429947404055, 13.583374735069658, 0, 0, 3.3081308177788613, 29.92413256484332, 22.703404376769715])
  })
})

describe('Test behaviour of the TSQuadraticSeries with the impulses of a flywheel sensor for the first derivatives, with systematic and random noise', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_09 'Basic Pyramid velocity'
   */
  test('SystematicAndRandomNoisyImpulseFirstDerivative_01: Quadratic TS Estimation of the velocity at the impulses of the Pyramid', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.systematicPlusRandomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.54425180101452) // Theoretical value: 116.5297625875102, error: 0.012%
    testCurvePeak(curveMetrics, 132.09408733765753) // Theoretical value: 131.9138794662544, error: 0.14%
    testCurvePeakPosition(curveMetrics, 0.8860759493670886) // Theoretical value: 0.9113924050632911, error: -2.78%
    testCurve(curveMetrics, [97.60263066322935, 97.32211347484815, 97.30385305912856, 97.3897838570103, 97.71057561900415, 97.7787916554757, 97.69705858242607, 97.6059537384562, 97.78822361647633, 98.09187218050695, 98.70648594843973, 99.06328123058893, 99.13223038324364, 99.27150784772167, 99.6745537509237, 100.16667711079526, 100.96122553562071, 101.54210532377374, 101.84923130619711, 102.09758651289144, 102.7795137451863, 103.56761617237532, 104.48030088157066, 105.17176578989324, 105.69079877131134, 106.1160399197164, 106.91899296053714, 107.84759743068855, 109.07809818486214, 109.90336479631674, 110.57542377309574, 111.18422057503926, 112.05552885174325, 113.10336003327222, 114.3794931672079, 115.31146385566797, 116.02338612935739, 116.62504580564791, 117.50047716991537, 118.6015332572947, 119.82286818261298, 120.53009197702681, 121.12049681035978, 121.51025635513605, 122.2319389359742, 123.1342811382782, 124.09332034140834, 124.69642702685508, 125.13990864240077, 125.30652277907035, 125.91437651401111, 126.60968122740883, 127.41628884588192, 127.95140076856154, 128.24582981213433, 128.2769883211272, 128.6351371577199, 129.30474716484048, 129.91409011338783, 130.1933458382511, 130.30438601501382, 130.18634164201606, 130.37292854916055, 130.80979759868427, 131.31558857232284, 131.52391045455113, 131.47562380426072, 131.28404017555056, 131.30700189347195, 131.6916301438289, 132.09408733765753, 132.07957705683862, 131.86010157958154, 131.55329142606234, 131.5875416471795, 131.73233724773974, 131.99868901153005, 131.91075890253086, 131.6074256115984, 131.12732479167448])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_10 'Parabola velocity'
   */
  test('SystematicAndRandomNoisyImpulseFirstDerivative_02: Quadratic TS Estimation of the velocity at the impulses of the parabola', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.systematicPlusRandomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.36549958101469) // Theoretical value: 116.35273976235646, error: 0.011%
    testCurvePeak(curveMetrics, 131.91971928395975) // Theoretical value: 131.73077482640673, error: 0.14%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9367088607594937, error: 2.70%
    testCurve(curveMetrics, [97.6429419904743, 97.37413092561683, 97.41171267444567, 97.53533150240003, 97.95103291244519, 98.11600619847003, 98.08482188637227, 98.05593139029925, 98.3466493368576, 98.74774039925006, 99.47232317752639, 99.93193245602862, 100.09513439766744, 100.3245695214696, 100.81257646673555, 101.40798880130376, 102.27862274532583, 102.87264645905651, 103.26155449505967, 103.57437262801551, 104.2529309619361, 105.06741990576245, 105.98212919744071, 106.65828555540122, 107.14521900373944, 107.52626534926662, 108.25735671370677, 109.11278742900049, 110.1775567970642, 110.89432619281502, 111.45224341615153, 111.83188391355998, 112.48195637178571, 113.4194376941399, 114.40501404008478, 115.12962607358975, 115.60995898013408, 115.9954100527616, 116.6979112170502, 117.60584648634062, 118.60894511642834, 119.21837382177614, 119.66027250111102, 119.98702324190583, 120.63013400139994, 121.4694421818009, 122.35338281947656, 122.95414492947242, 123.35169620721206, 123.57060843322881, 124.16751655494033, 124.85314369385117, 125.7367906557015, 126.28444257812163, 126.61335532382549, 126.72836005052778, 127.11593111705218, 127.86817698985067, 128.5440503630948, 128.9053462936671, 129.0860322558, 129.06116339044144, 129.33220187557893, 129.8452631168921, 130.43236867534415, 130.72473240726202, 130.76322902479194, 130.65056015266038, 130.73723331568442, 131.20747859420567, 131.68256120148644, 131.73328364117805, 131.5856343567613, 131.33062888034044, 131.40580355835047, 131.5939068677547, 131.91971928395975, 131.84180533529604, 131.58914860202304, 131.09448935436683])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_11 'dromedaryLeft velocity'
   */
  test('SystematicAndRandomNoisyImpulseFirstDerivative_03: Quadratic TS Estimation of the velocity at the impulses of the dromedaryLeft', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.systematicPlusRandomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.2344638067768) // Theoretical value: 116.2211317670387, error: 0.011%
    testCurvePeak(curveMetrics, 131.78427353011426) // Theoretical value: 131.57781622570928, error: 0.16%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.67904441266697, 97.40832755559927, 97.47719340988266, 97.63848249280994, 98.09220500378999, 98.3023723451854, 98.34505714603503, 98.356802432694, 98.71142770365248, 99.17509515598289, 99.98319889895282, 100.5178564228396, 100.75419650395912, 101.05644983430392, 101.61867283558155, 102.29058024463222, 103.23349758835673, 103.86895951127406, 104.33815625456685, 104.70996454318959, 105.43638247563206, 106.3004178608611, 107.25437539982966, 107.95589142537801, 108.46400180257456, 108.85941593010728, 109.59179681478838, 110.4588371524053, 111.46702827741842, 112.18186527447335, 112.7330115536954, 113.02585553256898, 113.61481330431928, 114.50011406475596, 115.3739576786196, 116.00278958342813, 116.38148183679183, 116.65891949336512, 117.2043022693224, 117.98068135052563, 118.85578831327814, 119.25598758125795, 119.53259616763768, 119.63364438407513, 120.09777699829215, 120.69143643596215, 121.37358881599062, 121.75327521161233, 121.91677031944208, 122.0237151119183, 122.45992462463045, 122.95797932355265, 123.86684010253487, 124.29646422771225, 124.55379053896084, 124.7235743692327, 125.15265335272528, 125.84494034327952, 126.57983220252675, 127.0296377055879, 127.24782648984622, 127.3515115510487, 127.71817368480725, 128.32340441396514, 129.00800162670248, 129.41456158300429, 129.5729880686647, 129.58745758850657, 129.79412893312949, 130.37507776484847, 130.97174791013987, 131.13116014178658, 131.10120972251806, 130.93261561104492, 131.08763113406505, 131.36489826574524, 131.78427353011426, 131.75049926347666, 131.57001405217923, 131.06622769952565])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_12 'dromedaryRight velocity'
   */
  test('SystematicAndRandomNoisyImpulseFirstDerivative_04: Quadratic TS Estimation of the velocity at the impulses of the dromedaryRight', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.systematicPlusRandomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.18761399219568) // Theoretical value: 116.175936813199, error: 0.010%
    testCurvePeak(curveMetrics, 131.86224895495585) // Theoretical value: 131.6560112556578, error: 0.16%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9493670886075949, error: 1.33%
    testCurve(curveMetrics, [97.7309417555428, 97.51559600049808, 97.59462582139895, 97.80574946762646, 98.34975451409653, 98.62677402355868, 98.75660642318165, 98.83678305733415, 99.2763857740403, 99.8284400465077, 100.69564858890408, 101.23250118010128, 101.56952725519454, 101.89061999564697, 102.47360470936667, 103.18539130623168, 104.08827041058055, 104.65679353800692, 105.05715404998134, 105.37361515045123, 105.93585573773936, 106.64950727080793, 107.47728895670775, 107.93520932549018, 108.23654628427707, 108.41313317042022, 108.92163642224375, 109.51748585173772, 110.32968841052116, 110.79405388548798, 111.09646888502078, 111.32649938142504, 111.8308603320358, 112.51017284921477, 113.4010762768064, 114.01694345898397, 114.36760539079577, 114.6432997436018, 115.30303889426108, 116.14465883039429, 117.07502866503921, 117.66969399010668, 118.09108791568815, 118.40175628901517, 119.0386962109011, 119.88522668568908, 120.78007149478526, 121.40313637382837, 121.81406450861459, 122.08535738504156, 122.71411090786034, 123.43745585271438, 124.38842780790662, 124.97910185910314, 125.36048323390668, 125.5476403412417, 125.99742394338966, 126.80751030989234, 127.54637484300838, 127.97568541030336, 128.22237598167973, 128.26572498207975, 128.60246390404808, 129.1788464238897, 129.82999892168652, 130.18545593458293, 130.28910503624377, 130.23044696582397, 130.3613867889552, 130.88569836626016, 131.41726405169942, 131.50830023518648, 131.40876106724102, 131.18215530971776, 131.27694990157815, 131.50249275449025, 131.86224895495585, 131.7902719091628, 131.55964530485784, 131.05538012725287])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_13 'Camel velocity'
   */
  test('SystematicAndRandomNoisyImpulseFirstDerivative_05: Quadratic TS Estimation of the velocity at the impulses of the Camel', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.systematicPlusRandomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 115.96828466034253) // Theoretical value: 115.95126256624819, error: 0.015%
    testCurvePeak(curveMetrics, 131.67757769184038) // Theoretical value: 131.523677276151, error: 0.12%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9746835443037974, error: -1.30%
    testCurve(curveMetrics, [97.79566932025674, 97.62674311682912, 97.72140852853344, 98.09459626268668, 98.62272976406786, 98.99339904670398, 99.23643858532988, 99.41903744916283, 100.00791511894869, 100.7152846064132, 101.73336362943746, 102.48574205569321, 102.92803372300335, 103.41937850408334, 104.16343314560731, 105.05330904809477, 106.14161548576067, 106.89195776592032, 107.46360543924379, 107.94383013186808, 108.67221912686398, 109.56114992221251, 110.56199343014225, 111.17952970184956, 111.62601844395476, 111.91511775419201, 112.45063278474726, 113.18140653635419, 113.8592472847917, 114.34621521833907, 114.5816500006723, 114.45896822968251, 114.60939004862107, 114.98924913698195, 115.4201874428916, 115.39816901312469, 115.23479386474429, 114.97813010477162, 115.03625945429664, 115.2673592240449, 115.68010142719814, 115.92473869149212, 115.85147063898827, 115.74128714111046, 116.09131439937278, 116.61759500978093, 117.3790841438016, 117.81850361702885, 118.090429835528, 118.33101207499772, 118.92058673162882, 119.59850048250098, 120.63385293494878, 121.23505719645539, 121.65663103649854, 121.99679099527361, 122.60783613737073, 123.45886686602114, 124.36070988167432, 124.97775866167024, 125.36551827952002, 125.62529343730074, 126.1574238302187, 126.90709763368511, 127.74257420124809, 128.293538817411, 128.59850877816, 128.72830216251526, 129.04498504553044, 129.72642216596734, 130.44646973619865, 130.6884287067963, 130.76795533932108, 130.65690691485122, 130.8671184117732, 131.20133311544492, 131.67757769184038, 131.67090975682905, 131.52698010390543, 131.01212334461866])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_14 'Alps velocity'
   */
  test('SystematicAndRandomNoisyImpulseFirstDerivative_06: Quadratic TS Estimation of the velocity at the impulses of the Alps', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.systematicPlusRandomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.33222152123908) // Theoretical value: 116.31901112356518, error: 0.011%
    testCurvePeak(curveMetrics, 131.84853849266796) // Theoretical value: 131.63400356610939, error: 0.16%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.68679615275411, 97.42420666115943, 97.49938707877786, 97.67474170749418, 98.13645029572086, 98.35290917860137, 98.37167615319174, 98.39801045145737, 98.73758836342176, 99.20214502695143, 99.95158668802054, 100.38177119628551, 100.61202788823928, 100.8205810882285, 101.29907764001229, 101.89532706139852, 102.67854651870317, 103.13624229663702, 103.438964854972, 103.69318109571626, 104.19804918393226, 104.87501724645887, 105.69592661129849, 106.29620177953831, 106.71362699806633, 107.00466418026178, 107.72592902820327, 108.56131484079515, 109.68835733768447, 110.40707405668331, 110.99211236674432, 111.46466918987915, 112.21804101143437, 113.18344427030775, 114.27264880663154, 115.0749872589522, 115.63847125602047, 116.10498279330204, 116.86873425055421, 117.86187520010412, 118.94638431059866, 119.59740845175304, 120.09579691266305, 120.44003611630154, 121.10961706644741, 121.95406499378282, 122.84904616365884, 123.40398422891985, 123.79864499262948, 123.88858111505195, 124.41159933385137, 125.0468090930292, 125.76664225720015, 126.23238418108508, 126.43349801205801, 126.48719829731868, 126.78316945811036, 127.42487056595797, 128.05749179455285, 128.4039041221955, 128.5174838260875, 128.5227105566268, 128.78700320711414, 129.29971120975426, 129.89050318731444, 130.20261505729837, 130.27184176698773, 130.2046470051309, 130.3483088851064, 130.84289510724284, 131.36088520226315, 131.45920885284832, 131.35820122719701, 131.14108642493048, 131.24205426455183, 131.47973050813562, 131.84853849266796, 131.7905519597914, 131.5718300168682, 131.06943840944518])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_15 'ArtificialStroke velocity'
   */
  test('SystematicAndRandomNoisyImpulseFirstDerivative_07: Quadratic TS Estimation of the velocity at the impulses of the ArtificialStroke', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.systematicPlusRandomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 118.09830248482321) // Theoretical value: 118.08210601480499, error: 0.014%
    testCurvePeak(curveMetrics, 132.23224619519365) // Theoretical value: 132.00975548138237, error: 0.17%
    testCurvePeakPosition(curveMetrics, 0.9135802469135802) // Theoretical value: 0.9012345679012346, error: 1.37%
    testCurve(curveMetrics, [97.45410743649816, 97.49109197730735, 97.82284931023578, 97.91899730885126, 97.83317179092964, 97.69849067334786, 97.95371837582692, 98.32093053462148, 98.9946871962635, 99.42405791973715, 99.5814590926168, 99.7998846731785, 100.31626673441718, 100.89531841001599, 101.79319670611, 102.46876853475749, 102.86933987823312, 103.20544880371392, 103.95597902808368, 104.83461618742501, 105.80397556251864, 106.54224710449171, 107.1073163467442, 107.56180240921702, 108.37657675734636, 109.31230885746663, 110.49726797416395, 111.28904149360142, 111.93764331935131, 112.42398976946384, 113.2037386905888, 114.21346862709242, 115.32316707063478, 116.15894382537942, 116.7407694717997, 117.22724790724624, 118.00933249428351, 119.02353447992436, 120.13605596106015, 120.79047703379513, 121.30648087436174, 121.64311675122599, 122.33261681704937, 123.17632735524762, 124.08812675705269, 124.65340031882988, 125.05409641914014, 125.19872001410414, 125.78043815663978, 126.43828923328192, 127.23918891559902, 127.74909777922073, 128.02087810068934, 128.05427535534523, 128.38728736257366, 129.06169713469296, 129.66663351427962, 129.9516207768566, 130.05697314217548, 129.95956217467216, 130.16013128191872, 130.60349324792583, 131.121468664055, 131.3482843015648, 131.3205158825355, 131.1596737801956, 131.23268090234734, 131.6246664391711, 132.0638053568848, 132.08731175946292, 131.90733940894623, 131.64282378423863, 131.72279310658814, 131.9216425528633, 132.23224619519365, 132.20730202962088, 131.95191325120447, 131.514387580843, 131.42611371038885, 131.51666381090558, 131.66517315234887, 131.50026087492083])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_16 'cleanSimulatorDrive velocity'
   */
  test('SystematicAndRandomNoisyImpulseFirstDerivative_08: Quadratic TS Estimation of the velocity at the impulses of the cleanSimulator', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicPlusRandomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.36549958101469) // Theoretical value: 116.35273976235646, error: 0.011%
    testCurvePeak(curveMetrics, 131.91971928395975) // Theoretical value: 131.73077482640673, error: 0.14%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9367088607594937, error: 2.70%
    testCurve(curveMetrics, [97.6429419904743, 97.37413092561683, 97.41171267444567, 97.53533150240003, 97.95103291244519, 98.11600619847003, 98.08482188637227, 98.05593139029925, 98.3466493368576, 98.74774039925006, 99.47232317752639, 99.93193245602862, 100.09513439766744, 100.3245695214696, 100.81257646673555, 101.40798880130376, 102.27862274532583, 102.87264645905651, 103.26155449505967, 103.57437262801551, 104.2529309619361, 105.06741990576245, 105.98212919744071, 106.65828555540122, 107.14521900373944, 107.52626534926662, 108.25735671370677, 109.11278742900049, 110.1775567970642, 110.89432619281502, 111.45224341615153, 111.83188391355998, 112.48195637178571, 113.4194376941399, 114.40501404008478, 115.12962607358975, 115.60995898013408, 115.9954100527616, 116.6979112170502, 117.60584648634062, 118.60894511642834, 119.21837382177614, 119.66027250111102, 119.98702324190583, 120.63013400139994, 121.4694421818009, 122.35338281947656, 122.95414492947242, 123.35169620721206, 123.57060843322881, 124.16751655494033, 124.85314369385117, 125.7367906557015, 126.28444257812163, 126.61335532382549, 126.72836005052778, 127.11593111705218, 127.86817698985067, 128.5440503630948, 128.9053462936671, 129.0860322558, 129.06116339044144, 129.33220187557893, 129.8452631168921, 130.43236867534415, 130.72473240726202, 130.76322902479194, 130.65056015266038, 130.73723331568442, 131.20747859420567, 131.68256120148644, 131.73328364117805, 131.5856343567613, 131.33062888034044, 131.40580355835047, 131.5939068677547, 131.91971928395975, 131.84180533529604, 131.58914860202304, 131.09448935436683])
  })
})

describe('Test behaviour of the TSQuadraticSeries with the impulses of a flywheel sensor for the second derivatives, with systematic and random noise', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_01 'Basic Pyramid acceleration'
   */
  test('SystematicAndRandomNoisyImpulseSecondDerivative_01: Quadratic TS Estimation of the acceleration at the impulses of the Pyramid', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.systematicPlusRandomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 70, error: 5.71%
    testCurveAverage(curveMetrics, 51.740466095780754) // Theoretical value: 54.120747544999226, error: -4.40%
    testCurvePeak(curveMetrics, 121.75150926699519) // Theoretical value: 107.7679295288802, error: 12.98%
    testCurvePeakPosition(curveMetrics, 0.4931506849315068) // Theoretical value: 0.463768115942029, error: 6.34%
    testCurve(curveMetrics, [10.843741670344574, 18.67179177369774, 5.805784189017572, 0, 2.4267582486294312, 14.904308627342518, 32.46519611993851, 41.35675658853436, 27.963083002634242, 15.165337788080189, 18.35923587708893, 37.58949168832065, 52.649473914279724, 57.975133379609694, 47.48528322907141, 33.07923627129577, 39.94189008775746, 55.53274282686778, 74.08163818884208, 83.19632404264422, 66.75184856855398, 51.24632018179464, 59.14041832586558, 79.22356624252475, 97.19456219131706, 107.90545920175857, 90.52044379266681, 71.20986854368184, 71.33043383230807, 95.08668218891792, 115.88547472685985, 120.26651863984623, 101.13340975679625, 80.99438564360774, 80.99438564360774, 101.90897932665638, 121.75150926699519, 113.07089533526224, 88.12926890556835, 67.151515093331, 55.7488040706596, 83.29451855149051, 103.20225283418318, 99.86963956972821, 72.46484828826013, 47.197740937305284, 39.89889058380795, 66.57483672073579, 90.21393144798454, 89.21895234024949, 63.50951244156988, 34.48092579618773, 24.775346016711588, 48.75317556806921, 77.56518721801902, 60.15566015839385, 34.59255129948536, 7.995770451314639, 1.721494843421557, 25.259535237738916, 54.57535904843414, 49.230092076460494, 24.34055226127348, 0, 0, 15.044294093198822, 39.4328062180162, 30.27283209954532, 1.5670092097558128, 0, 0, 0, 22.86804053525414, 14.580778248604604])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_02 'Parabola acceleration'
   */
  test('SystematicAndRandomNoisyImpulseSecondDerivative_02: Quadratic TS Estimation of the acceleration at the impulses of the parabola', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.systematicPlusRandomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 73, error: 2.74%
    testCurveAverage(curveMetrics, 50.244096053953186) // Theoretical value: 51.50207425225561, error: -2.44%
    testCurvePeak(curveMetrics, 99.0649341750933) // Theoretical value: 77.28766178403413, error: 28.18%
    testCurvePeakPosition(curveMetrics, 0.5) // Theoretical value: 0.4583333333333333, error: 9.09%
    testCurve(curveMetrics, [1.2012165575154214, 15.301096281680174, 25.40584973644078, 11.74463980285772, 1.390286804950536, 10.652457598135623, 24.30646664032647, 41.73349714330024, 51.115031930138585, 37.6586737674569, 24.854223712298232, 26.824553774881736, 46.797162499943006, 62.2878877618156, 67.52829173321649, 54.34025327675294, 38.30672014990819, 42.84069903109008, 61.39811621034696, 78.83300198690097, 84.58682757661161, 66.76409054361906, 47.89207289894643, 51.41143032182135, 72.71372390200912, 92.56647427880975, 95.59706596623309, 77.9827976485987, 57.065581321118216, 52.79355911679772, 72.50591430667251, 95.46353241245606, 96.43623946643544, 74.87781602514721, 54.74841896235134, 55.67094275312391, 79.23161105414488, 99.0649341750933, 94.80997300206414, 72.38065081474251, 50.5477824527309, 45.94164966472907, 71.11260887836376, 92.22588394944785, 93.92324504551722, 68.21014650912116, 41.80716482297055, 40.73766605092648, 67.60631961625513, 90.19115732506222, 92.7982044816817, 66.58513085696796, 38.74562253869558, 32.05019341873441, 53.85860743972523, 83.89122063817351, 68.79115308036859, 43.700828087416966, 16.763420334105827, 12.196292181111641, 35.243695575519205, 64.38033640485264, 59.11357086302532, 34.63676491282992, 9.150252676802554, 0.2101524758301726, 24.329370368678426, 48.30332835562356, 38.181049800047354, 9.718190846614556, 0, 0, 6.797311824811253, 29.130061194851237, 18.345038428141862])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_03 'dromedaryLeft acceleration'
   */
  test('SystematicAndRandomNoisyImpulseSecondDerivative_03: Quadratic TS Estimation of the acceleration at the impulses of the dromedaryLeft', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.systematicPlusRandomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 75, error: 0%
    testCurveAverage(curveMetrics, 49.65833697504051) // Theoretical value: 49.84393337387397, error: -0.37%
    testCurvePeak(curveMetrics, 94.77224977737815) // Theoretical value: 73.8347843312229, error: 28.36%
    testCurvePeakPosition(curveMetrics, 0.33783783783783783) // Theoretical value: 0.32432432432432434, error: 4.17%
    testCurve(curveMetrics, [3.264449554540795, 18.22473570506635, 28.56208606429427, 17.0084614819358, 6.457484749522233, 16.591698727343417, 30.394850113569916, 48.813790017936654, 58.228737081395906, 44.949686294407364, 32.18789966059181, 34.18259445219435, 54.518742340569375, 70.2430109024769, 75.49735155671922, 61.41479141472, 44.64938982571802, 48.064969083662916, 67.06115440526665, 84.182267376717, 89.26398050952139, 70.67730594405873, 51.23357551954804, 52.6738524267943, 73.95269210854302, 94.77224977737815, 94.2972301045348, 76.87985630289404, 55.22760902324269, 47.15733915636444, 67.52900973734961, 88.52426650642056, 88.155732932815, 66.60133319978779, 43.227995742082825, 43.227995742082825, 64.77593167325753, 84.11650840879778, 75.52381298929649, 51.82846033250168, 31.109007178782058, 21.178962018278234, 48.06076201454874, 66.98419775958632, 68.91178533017901, 41.8088573173734, 19.087592713270922, 22.67388306493997, 48.771560301785, 68.85808834029164, 83.29876789261002, 57.64157173647783, 29.65351568143918, 33.22077686475143, 53.7762682388574, 84.55132992054172, 76.29278165834972, 51.80656489903208, 24.954235060303002, 24.475091400716053, 47.7170302645305, 76.65091172948094, 71.71370014080455, 47.7170302645305, 23.440378187958977, 15.348910239586612, 38.89754968265041, 61.93273414549569, 51.88233138926394, 23.669397065057506, 0, 0, 19.454113297277186, 38.80972422393079, 25.880974159435212])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_04 'dromedaryRight acceleration'
   */
  test('SystematicAndRandomNoisyImpulseSecondDerivative_04: Quadratic TS Estimation of the acceleration at the impulses of the dromedaryRight', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.systematicPlusRandomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 75, error: 0%
    testCurveAverage(curveMetrics, 49.87497662449039) // Theoretical value: 49.9324676067311, error: -0.12%
    testCurvePeak(curveMetrics, 97.54507142636984) // Theoretical value: 71.76142805053536, error: 35.93%
    testCurvePeakPosition(curveMetrics, 0.6756756756756757) // Theoretical value: 0.581081081081081, error: 16.28%
    testCurve(curveMetrics, [7.0236683339753245, 24.70068803515238, 34.302612997225125, 24.038393746471595, 14.057227851965083, 24.245387051657808, 38.10554965272409, 55.7536440015832, 65.7052591656344, 51.781987063356496, 37.084256403042914, 36.66558759101768, 57.560592626656515, 72.98840004526242, 75.94801645750726, 57.85086197014752, 38.51602938303451, 38.601753412107854, 56.68548169423728, 73.00172703730155, 67.87261613255134, 49.714812047158304, 28.09978226284336, 26.509150800716803, 50.145217972880076, 68.51204889151197, 70.86686604831193, 51.44545125002125, 31.801388332507997, 31.138002273769274, 55.11014002403154, 75.19275784663904, 79.62256594020363, 61.930926974032786, 42.2169652099347, 44.81711238081503, 68.92648450698013, 89.64599129726378, 90.2881556051689, 68.19077741984299, 46.26224097210603, 45.06572838596537, 69.61017064815354, 90.47832348210159, 94.94464027471207, 69.89444463853849, 44.84041510804154, 44.84299773371955, 71.08070098356285, 92.73209803832788, 97.54507142636984, 71.70876246860507, 44.4025725138402, 39.147140870837646, 60.70168005553855, 90.6456653719174, 76.33268500190175, 51.49331146326071, 24.877035293361068, 20.430659954694462, 43.17841984136897, 71.89615999770854, 66.68181816464008, 42.48509679371256, 17.03465240114185, 7.7274036816504506, 31.05989986613378, 53.68699188270046, 43.58385126453011, 15.002944050619963, 0, 0, 11.843969792397976, 32.255140604107005, 20.48621607326521])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_05 'Camel acceleration'
   */
  test('SystematicAndRandomNoisyImpulseSecondDerivative_05: Quadratic TS Estimation of the acceleration at the impulses of the Camel', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.systematicPlusRandomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 77, error: -1.30%
    testCurveAverage(curveMetrics, 49.072459905034584) // Theoretical value: 48.77198966975029, error: 0.62%
    testCurvePeak(curveMetrics, 102.79791223977958) // Theoretical value: 79.53987275969335, error: 29.24%
    testCurvePeakPosition(curveMetrics, 0.7333333333333333) // Theoretical value: 0.21052631578947367, error: 248.33%
    testCurve(curveMetrics, [11.16912395702824, 28.09401846269727, 40.03352986597956, 33.7045365462636, 24.463250409835492, 34.83748984088511, 50.849797722618604, 70.03083101945913, 80.87828156125121, 66.95305529295193, 53.80304834348763, 54.031086959691706, 75.02077556506269, 91.79597783166506, 95.29389241334823, 76.96042360844163, 56.86204459099966, 56.9130777841266, 75.88565527146119, 92.8362712851538, 87.0484860765729, 67.28000387525128, 44.607519222583804, 40.88844851740636, 60.24754071922906, 78.72629242066722, 67.12313075099308, 46.8938972209808, 22.454557199807418, 10.400185936725066, 19.811990937021566, 34.26191342587256, 24.26015456365343, 2.4857199865981405, 0, 0, 3.4496527541817574, 23.894694468268007, 31.54617604907783, 16.719031079311968, 0, 10.646036149517343, 33.752417467451046, 53.9082744262826, 69.09972866606158, 49.853908335193324, 28.915921096996016, 40.64913642326782, 64.54610093270668, 84.7627135864355, 99.81660120206664, 75.69738646392987, 49.062836574292575, 52.56825577806337, 73.23008570334522, 102.79791223977958, 94.74347849942393, 70.86153312499385, 44.40125766762759, 43.01330781422257, 65.43205056389318, 93.68630670451759, 88.65704247536306, 65.43205056389318, 40.923611038737846, 31.63238056171234, 53.269755225443916, 73.51776710007132, 63.391271384104186, 37.498444495629116, 10.928063174700487, 0, 25.960947017937514, 48.56905044441891, 32.01963320686074, 3.746123137077523])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_06 'Alps acceleration'
   */
  test('SystematicAndRandomNoisyImpulseSecondDerivative_06: Quadratic TS Estimation of the acceleration at the impulses of the Alps', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.systematicPlusRandomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 75, error: 0%
    testCurveAverage(curveMetrics, 50.090351331617015) // Theoretical value: 49.924977130234495, error: 0.33%
    testCurvePeak(curveMetrics, 107.33113463650591) // Theoretical value: 87.16166291612296, error: 23.14%
    testCurvePeakPosition(curveMetrics, 0.5) // Theoretical value: 0.4594594594594595, error: 8.82%
    testCurve(curveMetrics, [4.049559225599738, 19.166135465983, 29.617347936092024, 16.512431967187943, 6.692845303156, 16.010033960148014, 29.48142863514534, 46.456636431441126, 55.86349148584716, 41.978826370586305, 26.310627280343432, 25.61666852658894, 46.30252448792291, 61.028340503795775, 63.74259533438177, 46.26942134553664, 27.401734296007824, 30.680109711081904, 49.24661429961587, 65.90270019702285, 72.18807743735513, 56.071768912924895, 40.38690053070151, 49.24997814585399, 70.38698188050711, 87.93735124812662, 98.93885941842342, 80.39657801420174, 61.30410069340166, 58.77842224643986, 80.86461668571857, 102.55518361635323, 105.0956611764709, 84.3053411717018, 64.21642370330943, 64.95210093592121, 88.1235790836073, 107.33113463650591, 102.00810983950595, 78.12252811163759, 57.39112041267575, 49.09373005526018, 76.25530135634082, 95.95212030779665, 91.54193221585459, 65.46077345077924, 40.92096665430805, 32.11326463940078, 55.69191943935024, 80.94045906342934, 78.65662987780925, 54.51068312727321, 25.10168398771559, 21.033971189053894, 41.76334756370511, 73.33609162137986, 64.68854083292715, 39.78603450971707, 12.37794984626274, 12.517761133109229, 36.24421423523016, 65.64715035185965, 60.981559418252665, 36.24421423523016, 12.344104486038054, 4.843759423872679, 29.414618539440298, 53.710228065034116, 43.87236284219393, 15.3355013389851, 0, 0, 12.3153994888185, 33.41651059515688, 21.728675314864176])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_07 'ArtificialStroke acceleration'
   */
  test('SystematicAndRandomNoisyImpulseSecondDerivative_07: Quadratic TS Estimation of the acceleration at the impulses of the ArtificialStroke', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.systematicPlusRandomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 71, error: 12.68%
    testCurveAverage(curveMetrics, 48.03155435501501) // Theoretical value: 53.423596358207, error: -10.09%
    testCurvePeak(curveMetrics, 110.70694235704167) // Theoretical value: 90.6120080005848, error: 22.18%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.4714285714285714, error: -3.34%
    testCurve(curveMetrics, [7.852992615200974, 17.20528935252048, 4.52122052610512, 0, 4.057115290541181, 18.547688819405398, 37.14079337854389, 46.718996089614805, 35.303106156053836, 23.56014435187771, 27.42122622774236, 47.448844975362476, 62.283424301650925, 67.94341278240586, 57.210441281691786, 42.07146721835263, 48.03105552086033, 65.27149545720245, 83.73701538814296, 91.34459941301111, 72.86982473198167, 55.68169999963433, 59.88166215855818, 81.30748775002871, 101.06853023055746, 106.381206709279, 87.49713127915422, 67.0909251354588, 63.382567589801006, 84.35045813244301, 107.28743422834495, 108.9046549156069, 87.7050911034672, 67.1647509792081, 68.07291107561156, 91.31992747002532, 110.70694235704167, 104.8337929765768, 80.39389990363091, 59.605973084681985, 49.51552184625473, 77.33004984131429, 97.17788159874291, 95.61733087885867, 67.77891515101521, 41.939119768305645, 36.30867028770941, 63.677759370302326, 87.08112631942411, 86.94736173799939, 61.11674183690991, 32.11185071784361, 23.90382875202775, 46.849785239736626, 76.41535595280686, 60.208512650579735, 34.79952564509753, 7.469942072113044, 3.038048249313486, 26.437843050357905, 56.28419746613328, 50.95863623893311, 26.143618603975163, 0.7888822324235281, 0, 19.327601589107573, 43.44472025419071, 35.78943791865285, 6.254628488801518, 0, 0, 4.879241493811101, 29.087777477938893, 21.759723441877277, 0, 0, 0, 0, 12.481761222686476, 6.4217500485786])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_08 'cleanSimulatorDrive acceleration'
   */
  test('SystematicAndRandomNoisyImpulseSecondDerivative_08: Quadratic TS Estimation of the acceleration at the impulses of the cleanSimulator', () => {
    const flankLength = 12
    const dataSeries = createTSQuadraticSeries(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(dataSeries, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicPlusRandomNoise), curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 73, error: 2.74%
    testCurveAverage(curveMetrics, 50.244096053953186) // Theoretical value: 51.50207425225561, error: -2.44%
    testCurvePeak(curveMetrics, 99.0649341750933) // Theoretical value: 77.28766178403413, error: 28.18%
    testCurvePeakPosition(curveMetrics, 0.5) // Theoretical value: 0.4583333333333333, error: 9.09%
    testCurve(curveMetrics, [1.2012165575154214, 15.301096281680174, 25.40584973644078, 11.74463980285772, 1.390286804950536, 10.652457598135623, 24.30646664032647, 41.73349714330024, 51.115031930138585, 37.6586737674569, 24.854223712298232, 26.824553774881736, 46.797162499943006, 62.2878877618156, 67.52829173321649, 54.34025327675294, 38.30672014990819, 42.84069903109008, 61.39811621034696, 78.83300198690097, 84.58682757661161, 66.76409054361906, 47.89207289894643, 51.41143032182135, 72.71372390200912, 92.56647427880975, 95.59706596623309, 77.9827976485987, 57.065581321118216, 52.79355911679772, 72.50591430667251, 95.46353241245606, 96.43623946643544, 74.87781602514721, 54.74841896235134, 55.67094275312391, 79.23161105414488, 99.0649341750933, 94.80997300206414, 72.38065081474251, 50.5477824527309, 45.94164966472907, 71.11260887836376, 92.22588394944785, 93.92324504551722, 68.21014650912116, 41.80716482297055, 40.73766605092648, 67.60631961625513, 90.19115732506222, 92.7982044816817, 66.58513085696796, 38.74562253869558, 32.05019341873441, 53.85860743972523, 83.89122063817351, 68.79115308036859, 43.700828087416966, 16.763420334105827, 12.196292181111641, 35.243695575519205, 64.38033640485264, 59.11357086302532, 34.63676491282992, 9.150252676802554, 0.2101524758301726, 24.329370368678426, 48.30332835562356, 38.181049800047354, 9.718190846614556, 0, 0, 6.797311824811253, 29.130061194851237, 18.345038428141862])
  })
})

describe('Test behaviour of the TSQuadraticSeries object after a reset', () => {
  /**
   * @description Data based on 2 x^2 + 2 x + 2
   */
  test('Quadratic Approximation with a clean function and a reset', () => {
    const dataSeries = createTSQuadraticSeries(10)
    dataSeries.push(-10, 182)
    dataSeries.push(-9, 146)
    dataSeries.push(-8, 114)
    dataSeries.push(-7, 86)
    dataSeries.push(-6, 62)
    dataSeries.push(-5, 42)
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, 2)
    testCoefficientC(dataSeries, 2)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(-4, 26)
    dataSeries.push(-3, 14) // Pi ;)
    dataSeries.push(-2, 6)
    dataSeries.push(-1, 2)
    dataSeries.push(0, 2)
    dataSeries.push(1, 6)
    dataSeries.push(2, 14)
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, 2)
    testCoefficientC(dataSeries, 2)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(3, 26)
    dataSeries.push(4, 42)
    dataSeries.push(5, 62)
    dataSeries.push(6, 86)
    dataSeries.push(7, 114)
    dataSeries.push(8, 146)
    dataSeries.push(9, 182)
    dataSeries.push(10, 222)
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, 2)
    testCoefficientC(dataSeries, 2)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.reset()
    testCoefficientA(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testCoefficientC(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    dataSeries.push(-1, 2)
    testCoefficientA(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testCoefficientC(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    dataSeries.push(0, 2)
    testCoefficientA(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testCoefficientC(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    dataSeries.push(1, 6)
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, 2)
    testCoefficientC(dataSeries, 2)
    testGoodnessOfFitEquals(dataSeries, 1)
  })

  test('Reset of an empty series, and its use afterwards', () => {
    const dataSeries = createTSQuadraticSeries(3)
    dataSeries.reset()
    testLength(dataSeries, 0)
    testIsReliable(dataSeries, false)
    testCoefficientA(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFit(dataSeries, 0, undefined)
    dataSeries.push(0, 0)
    dataSeries.push(1, 1)
    dataSeries.push(2, 4)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 1)
    testCoefficientB(dataSeries, 0)
    testCoefficientC(dataSeries, 0)
    testGoodnessOfFitEquals(dataSeries, 1)
  })

  // After the reset, fewer datapoints are pushed than the series holds, so any weight, weighted y or coefficient A left from before the reset
  // would still be part of the fit
  test('Reset of a full series with weights, against a fresh series with the datapoints pushed after the reset', () => {
    const dataSeries = createTSQuadraticSeries(5)
    dataSeries.push(1, 2, 1)
    dataSeries.push(2, 3, 2)
    dataSeries.push(3, 7, 1)
    dataSeries.push(4, 12, 0.5)
    dataSeries.push(5, 24, 1)
    dataSeries.push(6, 30, 2)
    testCoefficientA(dataSeries, 0.9166666666666667) // Theoretical value: 0.9166666666666666 (11/12), error: 1.2e-14%
    testGoodnessOfFitEquals(dataSeries, 0.9857311240839167) // Theoretical value: 0.9857311240839166 (814553/826344), error: 1.1e-14%
    testLocalGoodnessOfFit(dataSeries, 3, 0.9131629806259466) // Theoretical value: 0.9131629806259463, error: 3.6e-14%
    dataSeries.reset()
    dataSeries.push(0, 1, 1)
    dataSeries.push(1, 3, 2)
    dataSeries.push(2, 4, 0.5)
    dataSeries.push(3, 11, 1)
    const freshSeries = createTSQuadraticSeries(5)
    freshSeries.push(0, 1, 1)
    freshSeries.push(1, 3, 2)
    freshSeries.push(2, 4, 0.5)
    freshSeries.push(3, 11, 1)
    testLength(dataSeries, 4)
    testXSeries(dataSeries, [0, 1, 2, 3])
    testCoefficientA(dataSeries, freshSeries.coefficientA())
    testCoefficientB(dataSeries, freshSeries.coefficientB())
    testCoefficientC(dataSeries, freshSeries.coefficientC())
    testGoodnessOfFitEquals(dataSeries, freshSeries.goodnessOfFit())
    testLocalGoodnessOfFit(dataSeries, 0, freshSeries.localGoodnessOfFit(0))
    testLocalGoodnessOfFit(dataSeries, 1, freshSeries.localGoodnessOfFit(1))
    testLocalGoodnessOfFit(dataSeries, 2, freshSeries.localGoodnessOfFit(2))
    testLocalGoodnessOfFit(dataSeries, 3, freshSeries.localGoodnessOfFit(3))
  })
})

describe('Test of edge cases in the TSQuadraticSeries object', () => {
  /**
   * @description As ORM will encounter straight lines (when forces are balanced on the flywheel, there is no acceleration/deceleration), so we need to test this as well
   */
  test('Edge_01: Quadratic TS Estimation should result in a straight line for function y = x', () => {
    const dataSeries = createTSQuadraticSeries(7)
    dataSeries.push(0, 0)
    dataSeries.push(1, 1)
    dataSeries.push(2, 2)
    dataSeries.push(3, 3)
    dataSeries.push(4, 4)
    dataSeries.push(5, 5)
    dataSeries.push(6, 6)
    testCoefficientA(dataSeries, 0)
    testCoefficientB(dataSeries, 1)
    testCoefficientC(dataSeries, 0)
    testGoodnessOfFitEquals(dataSeries, 1)
  })

  test('Edge_02: Series with 5 elements, on the horizontal line y = 6', () => {
    const dataSeries = createTSQuadraticSeries(5)
    dataSeries.push(1, 6)
    dataSeries.push(2, 6)
    dataSeries.push(3, 6)
    dataSeries.push(4, 6)
    dataSeries.push(5, 6)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 0)
    testCoefficientB(dataSeries, 0)
    testCoefficientC(dataSeries, 6)
    testGoodnessOfFitEquals(dataSeries, 1)
    testLocalGoodnessOfFit(dataSeries, 0, 1)
    testLocalGoodnessOfFit(dataSeries, 1, 1)
    testLocalGoodnessOfFit(dataSeries, 2, 1)
    testLocalGoodnessOfFit(dataSeries, 3, 1)
    testLocalGoodnessOfFit(dataSeries, 4, 1)
    testXProjectionEquals(dataSeries, 3.5, 6)
  })

  test('Edge_03: Series with 5 elements on the vertical line x = 6', () => {
    const dataSeries = createTSQuadraticSeries(5)
    dataSeries.push(6, 1)
    dataSeries.push(6, 2)
    dataSeries.push(6, 3)
    dataSeries.push(6, 4)
    dataSeries.push(6, 5)
    testIsReliable(dataSeries, false)
    testCoefficientA(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testCoefficientC(dataSeries, undefined)
    testLocalGoodnessOfFit(dataSeries, 0, undefined)
    testLocalGoodnessOfFit(dataSeries, 1, undefined)
    testLocalGoodnessOfFit(dataSeries, 2, undefined)
    testLocalGoodnessOfFit(dataSeries, 3, undefined)
    testLocalGoodnessOfFit(dataSeries, 4, undefined)
    testLocalGoodnessOfFit(dataSeries, 5, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    // Recovery from a failure condition
    dataSeries.push(0, 2)
    dataSeries.push(1, 6)
    dataSeries.push(2, 14)
    dataSeries.push(3, 26)
    dataSeries.push(4, 42)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, 2)
    testCoefficientC(dataSeries, 2)
    testGoodnessOfFitEquals(dataSeries, 1)
  })

  test('Edge_04: Series with 5 elements on the vertical line x = 6, after pushing out a valid series', () => {
    const dataSeries = createTSQuadraticSeries(5)
    dataSeries.push(0, 2)
    dataSeries.push(1, 6)
    dataSeries.push(2, 14)
    dataSeries.push(3, 26)
    dataSeries.push(4, 42)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, 2)
    testCoefficientC(dataSeries, 2)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(6, 1)
    dataSeries.push(6, 2)
    dataSeries.push(6, 3)
    dataSeries.push(6, 4)
    dataSeries.push(6, 5)
    testIsReliable(dataSeries, false)
    testCoefficientA(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testCoefficientC(dataSeries, undefined)
    testLocalGoodnessOfFit(dataSeries, 0, undefined)
    testLocalGoodnessOfFit(dataSeries, 1, undefined)
    testLocalGoodnessOfFit(dataSeries, 2, undefined)
    testLocalGoodnessOfFit(dataSeries, 3, undefined)
    testLocalGoodnessOfFit(dataSeries, 4, undefined)
    testLocalGoodnessOfFit(dataSeries, 5, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    // Recovery from a failure condition
    dataSeries.push(0, 2)
    dataSeries.push(1, 6)
    dataSeries.push(2, 14)
    dataSeries.push(3, 26)
    dataSeries.push(4, 42)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, 2)
    testCoefficientC(dataSeries, 2)
    testGoodnessOfFitEquals(dataSeries, 1)
  })

  test('Edge_05: Series with 5 identical elements (x,y) = (1,1)', () => {
    const dataSeries = createTSQuadraticSeries(5)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    testIsReliable(dataSeries, false)
    testCoefficientA(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testCoefficientC(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFit(dataSeries, 0, undefined)
    testLocalGoodnessOfFit(dataSeries, 1, undefined)
    testLocalGoodnessOfFit(dataSeries, 2, undefined)
    testLocalGoodnessOfFit(dataSeries, 3, undefined)
    testLocalGoodnessOfFit(dataSeries, 4, undefined)
    testLocalGoodnessOfFit(dataSeries, 5, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    // Recovery from a failure condition
    dataSeries.push(0, 2)
    dataSeries.push(1, 6)
    dataSeries.push(2, 14)
    dataSeries.push(3, 26)
    dataSeries.push(4, 42)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, 2)
    testCoefficientC(dataSeries, 2)
    testGoodnessOfFitEquals(dataSeries, 1)
  })

  test('Edge_06: Series with 5 identical elements (x,y) = (1,1), after pushing out a valid series', () => {
    const dataSeries = createTSQuadraticSeries(5)
    dataSeries.push(0, 2)
    dataSeries.push(1, 6)
    dataSeries.push(2, 14)
    dataSeries.push(3, 26)
    dataSeries.push(4, 42)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, 2)
    testCoefficientC(dataSeries, 2)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    dataSeries.push(1, 1)
    testIsReliable(dataSeries, false)
    testCoefficientA(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testCoefficientC(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFit(dataSeries, 0, undefined)
    testLocalGoodnessOfFit(dataSeries, 1, undefined)
    testLocalGoodnessOfFit(dataSeries, 2, undefined)
    testLocalGoodnessOfFit(dataSeries, 3, undefined)
    testLocalGoodnessOfFit(dataSeries, 4, undefined)
    testLocalGoodnessOfFit(dataSeries, 5, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    // Recovery from a failure condition
    dataSeries.push(0, 2)
    dataSeries.push(1, 6)
    dataSeries.push(2, 14)
    dataSeries.push(3, 26)
    dataSeries.push(4, 42)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, 2)
    testCoefficientC(dataSeries, 2)
    testGoodnessOfFitEquals(dataSeries, 1)
  })

  test('Edge_07: Series with 5 elements, y = x, but no weight', () => {
    const dataSeries = createTSQuadraticSeries(5)
    dataSeries.push(1, 1, 0)
    dataSeries.push(2, 2, 0)
    dataSeries.push(3, 3, 0)
    dataSeries.push(4, 4, 0)
    dataSeries.push(5, 5, 0)
    testIsReliable(dataSeries, false)
    testCoefficientA(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testCoefficientC(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFit(dataSeries, 0, undefined)
    testLocalGoodnessOfFit(dataSeries, 1, undefined)
    testLocalGoodnessOfFit(dataSeries, 2, undefined)
    testLocalGoodnessOfFit(dataSeries, 3, undefined)
    testLocalGoodnessOfFit(dataSeries, 4, undefined)
    testLocalGoodnessOfFit(dataSeries, 5, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    // Recovery from a failure condition
    dataSeries.push(0, 2)
    dataSeries.push(1, 6)
    dataSeries.push(2, 14)
    dataSeries.push(3, 26)
    dataSeries.push(4, 42)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, 2)
    testCoefficientC(dataSeries, 2)
    testGoodnessOfFitEquals(dataSeries, 1)
  })

  test('Edge_08: Series with 5 elements, y = x, but no weight, after pushing out a valid series', () => {
    const dataSeries = createTSQuadraticSeries(5)
    dataSeries.push(0, 2, 1)
    dataSeries.push(1, 6, 1)
    dataSeries.push(2, 14, 1)
    dataSeries.push(3, 26, 1)
    dataSeries.push(4, 42, 1)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, 2)
    testCoefficientC(dataSeries, 2)
    testGoodnessOfFitEquals(dataSeries, 1)
    dataSeries.push(1, 1, 0)
    dataSeries.push(2, 2, 0)
    dataSeries.push(3, 3, 0)
    dataSeries.push(4, 4, 0)
    dataSeries.push(5, 5, 0)
    testIsReliable(dataSeries, false)
    testCoefficientA(dataSeries, undefined)
    testCoefficientB(dataSeries, undefined)
    testCoefficientC(dataSeries, undefined)
    testGoodnessOfFitEquals(dataSeries, undefined)
    testLocalGoodnessOfFit(dataSeries, 0, undefined)
    testLocalGoodnessOfFit(dataSeries, 1, undefined)
    testLocalGoodnessOfFit(dataSeries, 2, undefined)
    testLocalGoodnessOfFit(dataSeries, 3, undefined)
    testLocalGoodnessOfFit(dataSeries, 4, undefined)
    testLocalGoodnessOfFit(dataSeries, 5, undefined)
    testXProjectionEquals(dataSeries, 3, undefined)
    // Recovery from a failure condition
    dataSeries.push(0, 2)
    dataSeries.push(1, 6)
    dataSeries.push(2, 14)
    dataSeries.push(3, 26)
    dataSeries.push(4, 42)
    testIsReliable(dataSeries, true)
    testCoefficientA(dataSeries, 2)
    testCoefficientB(dataSeries, 2)
    testCoefficientC(dataSeries, 2)
    testGoodnessOfFitEquals(dataSeries, 1)
  })
})

/**
 * These compare the series after every push with a weighted Theil-Sen regression over all triples of the datapoints in the window (see
 * referenceFit). The x values are multiples of 1/4, and the y values and weights are multiples of 1/8, so the weights of the triples add up
 * exactly. The coefficients themselves aren't exact, but the reference calculates them with the same operations, so every result can be compared
 * exactly. The functions are asked in a random order, so each lazily calculated value is also the first one asked for after a push. The sequences
 * are seeded, so a failure reproduces
 */
describe('Test behaviour of the TSQuadraticSeries object against a regression over all triples', () => {
  // A window of 3 holds a single triple, so a datapoint without weight leaves the series without a fit until it is pushed out
  test('Reference_01: Series of 3 datapoints over 500 datapoints around y = 0.5x^2 - 2x + 1, with weights including 0', () => {
    const windowLength = 3
    const dataSeries = createTSQuadraticSeries(windowLength)
    const points: ReferencePoint[] = []
    const random = createSeededRandom(1)
    const weights = [0, 0.5, 1, 2]
    let x = 0
    let step = 0
    while (step < 500) {
      x += (1 + Math.floor(random.next() * 8)) / 4
      const point = { x, y: (0.5 * x * x) - (2 * x) + 1 + (Math.floor(random.next() * 33) - 16) / 8, weight: weights[Math.floor(random.next() * weights.length)] }
      dataSeries.push(point.x, point.y, point.weight)
      if (points.length >= windowLength) { points.shift() }
      points.push(point)
      testAgainstReference(dataSeries, points, random, step)
      step++
    }
  }, 60000) // Timeout in ms

  // The window of 12 is the flank length the MovingWindowRegressor uses
  test('Reference_02: Series of 12 datapoints over 500 datapoints around y = 0.5x^2 - 2x + 1, with weights', () => {
    const windowLength = 12
    const dataSeries = createTSQuadraticSeries(windowLength)
    const points: ReferencePoint[] = []
    const random = createSeededRandom(2)
    const weights = [0.5, 1, 2]
    let x = 0
    let step = 0
    while (step < 500) {
      x += (1 + Math.floor(random.next() * 8)) / 4
      const point = { x, y: (0.5 * x * x) - (2 * x) + 1 + (Math.floor(random.next() * 33) - 16) / 8, weight: weights[Math.floor(random.next() * weights.length)] }
      dataSeries.push(point.x, point.y, point.weight)
      if (points.length >= windowLength) { points.shift() }
      points.push(point)
      testAgainstReference(dataSeries, points, random, step)
      step++
    }
  }, 60000) // Timeout in ms

  // Whole numbers close to y = x^2 give many equal coefficients, so the weighted medians often fall between equal values
  test('Reference_03: Series of 5 datapoints over 500 coarse datapoints around y = x^2, with weights', () => {
    const windowLength = 5
    const dataSeries = createTSQuadraticSeries(windowLength)
    const points: ReferencePoint[] = []
    const random = createSeededRandom(3)
    const weights = [0.5, 1, 2]
    let x = 0
    let step = 0
    while (step < 500) {
      x += 1 + Math.floor(random.next() * 2)
      const point = { x, y: (x * x) + Math.floor(random.next() * 3) - 1, weight: weights[Math.floor(random.next() * weights.length)] }
      dataSeries.push(point.x, point.y, point.weight)
      if (points.length >= windowLength) { points.shift() }
      points.push(point)
      testAgainstReference(dataSeries, points, random, step)
      step++
    }
  }, 60000) // Timeout in ms

  test('Reference_04: Unlimited series with 40 datapoints around y = 0.5x^2 - 2x + 1, with weights including 0', () => {
    const dataSeries = createTSQuadraticSeries()
    const points: ReferencePoint[] = []
    const random = createSeededRandom(4)
    const weights = [0, 0.5, 1, 2]
    let x = 0
    while (points.length < 40) {
      x += (1 + Math.floor(random.next() * 8)) / 4
      const point = { x, y: (0.5 * x * x) - (2 * x) + 1 + (Math.floor(random.next() * 33) - 16) / 8, weight: weights[Math.floor(random.next() * weights.length)] }
      dataSeries.push(point.x, point.y, point.weight)
      points.push(point)
      testAgainstReference(dataSeries, points, random, points.length)
    }
  }, 60000) // Timeout in ms
})

describe('Test behaviour of the TSQuadraticSeries object in larger datasets', () => {
  test('STRESS_Theoretical_01: Infinite series with 500 noiseless datapoints, ideal function y = x^2, uniform weights', () => {
    // Please note: this noiseless data results in +/- 0.3 * (500^3) identical A's. This stress-tests the balancing of the trees (otherwise it will result in a heap overflow)
    const dataSeries = createTSQuadraticSeries()
    let j = 0
    while (j < 500) {
      dataSeries.push(j, j * j, 1)
      j++
    }

    testLength(dataSeries, 500)
    testCoefficientA(dataSeries, 1)
    testCoefficientB(dataSeries, 0)
    testCoefficientC(dataSeries, 0)
    testGoodnessOfFitEquals(dataSeries, 1)
  }, 180000) // Timeout in ms

  test('STRESS_Theoretical_02: Fininte series with 64,000 noiseless datapoints, ideal function y = x^2, uniform weights', () => {
    // Please note: this noiseless data results in +/- 0.3 * (12^3) identical A's. This stress-tests the balancing of the trees (as there are a lot of inserts and removals)
    const dataSeries = createTSQuadraticSeries(12)
    let j = 0
    while (j < 64000) {
      dataSeries.push(j, j * j, 1)
      j++
    }

    testLength(dataSeries, 12)
    testCoefficientA(dataSeries, 1)
    testCoefficientB(dataSeries, 0)
    testCoefficientC(dataSeries, 0)
    testGoodnessOfFitEquals(dataSeries, 1)
  }, 180000) // Timeout in ms
})

function simulateFirstDerivativeOfFirstIntegralOfCurve (dataSeries: TSQuadraticSeries, start: Readonly<number>, end: Readonly<number>, stepsize: Readonly<number>, primaryCurve: Readonly<curveSimulator>, noiseFunction: Readonly<fuzzingFunction>, resultCurve: CurveMetrics) {
  let i = start
  let previousResult = primaryCurve.projectX((i - 1) * stepsize).firstIntegral
  while (i <= end) {
    const result = primaryCurve.projectX(i * stepsize).firstIntegral
    if (result.y !== null && !isNaN(result.y)) {
      const noisyResult = noiseFunction.X(i, previousResult, result)
      dataSeries.push(noisyResult.x, noisyResult.y)
      previousResult = noisyResult
      resultCurve.push((dataSeries.firstDerivativeAtPosition(5) + dataSeries.firstDerivativeAtPosition(6)) / 2)
    }
    i++
  }
}

function simulateSecondDerivativeOfSecondIntegralOfCurve (dataSeries: TSQuadraticSeries, start: Readonly<number>, end: Readonly<number>, stepsize: Readonly<number>, primaryCurve: Readonly<curveSimulator>, noiseFunction: Readonly<fuzzingFunction>, resultCurve: CurveMetrics) {
  let i = start
  let previousResult = primaryCurve.projectX((i - 1) * stepsize).secondIntegral
  while (i <= end) {
    const result = primaryCurve.projectX(i * stepsize).secondIntegral
    if (result.y !== null && !isNaN(result.y)) {
      const noisyResult = noiseFunction.X(i, previousResult, result)
      dataSeries.push(noisyResult.x, noisyResult.y)
      previousResult = noisyResult
      resultCurve.push((dataSeries.secondDerivativeAtPosition(5) + dataSeries.secondDerivativeAtPosition(6)) / 2)
    }
    i++
  }
}

function simulateFirstDerivativeOfImpulseStream (dataSeries: TSQuadraticSeries, stream: Readonly<impulseStream>, resultCurve: CurveMetrics) {
  const driveStart = 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86
  let time = 0
  let i = 0
  while (i < stream.currentDt.length) {
    // The time is rebuilt from currentDt like the Flywheel does, so the timing noise enters the fit
    time += stream.currentDt[i]
    dataSeries.push(time, stream.angularPosition[i])
    // An impulse is estimated at position 6 of the flank, which is as central as a flank of 12 allows
    if (i >= 5 && stream.time[i - 5] > driveStart && stream.time[i - 5] <= driveStart + 63 / 86) {
      resultCurve.push(dataSeries.firstDerivativeAtPosition(6))
    }
    i++
  }
}

function simulateSecondDerivativeOfImpulseStream (dataSeries: TSQuadraticSeries, stream: Readonly<impulseStream>, resultCurve: CurveMetrics) {
  const driveStart = 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86
  let time = 0
  let i = 0
  while (i < stream.currentDt.length) {
    // The time is rebuilt from currentDt like the Flywheel does, so the timing noise enters the fit
    time += stream.currentDt[i]
    dataSeries.push(time, stream.angularPosition[i])
    // An impulse is estimated at position 6 of the flank, which is as central as a flank of 12 allows
    if (i >= 5 && stream.time[i - 5] > driveStart && stream.time[i - 5] <= driveStart + 63 / 86) {
      resultCurve.push(dataSeries.secondDerivativeAtPosition(6))
    }
    i++
  }
}

interface ReferencePoint {
  readonly x: number
  readonly y: number
  readonly weight: number
}

interface ReferenceFit {
  readonly coefficientA: number | undefined
  readonly coefficientB: number | undefined
  readonly coefficientC: number | undefined
  readonly goodnessOfFit: number | undefined
  readonly localGoodnessOfFit: Array<number | undefined>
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
 * @description The weighted median as BinarySearchTree.ts defines it: the first value at which the cumulative weight reaches half of the total
 * weight. When it reaches exactly half, the weighted median is the average of that value and the next value with weight
 */
function referenceWeightedMedian (values: Readonly<number[]>, weights: Readonly<number[]>): number | undefined {
  const sortedValues: number[] = []
  const sortedWeights: number[] = []
  let totalWeight = 0
  let index = 0
  while (index < values.length) {
    // A binary search, as an unlimited series of 40 datapoints has almost 10,000 triples
    let lower = 0
    let upper = sortedValues.length
    while (lower < upper) {
      const middle = Math.floor((lower + upper) / 2)
      if (sortedValues[middle] <= values[index]) {
        lower = middle + 1
      } else {
        upper = middle
      }
    }
    sortedValues.splice(lower, 0, values[index])
    sortedWeights.splice(lower, 0, weights[index])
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
 * @description The weighted Theil-Sen regression of the datapoints: A is the weighted median of the second divided differences of all triples,
 * weighted with the product of their weights. B is the weighted median of the slopes of all pairs of the residuals y - A * x^2, weighted with the
 * product of both weights, and C the weighted median of the residuals y - A * x^2 - B * x. The goodness of fit and the local goodness of fit
 * follow the definitions in TSLinearSeries.ts. As the callers use time for x, x increases, so no triple or pair has equal x values
 */
function referenceFit (points: Readonly<ReferencePoint[]>): ReferenceFit {
  const localGoodnessOfFit: Array<number | undefined> = []
  const quadraticCoefficients: number[] = []
  const tripleWeights: number[] = []
  let first = 0
  while (first < points.length - 2) {
    let second = first + 1
    while (second < points.length - 1) {
      let third = second + 1
      while (third < points.length) {
        const one = points[first]
        const two = points[second]
        const three = points[third]
        quadraticCoefficients.push((((three.y - two.y) / (three.x - two.x)) - ((two.y - one.y) / (two.x - one.x))) / (three.x - one.x))
        tripleWeights.push(one.weight * two.weight * three.weight)
        third++
      }
      second++
    }
    first++
  }
  const coefficientA = referenceWeightedMedian(quadraticCoefficients, tripleWeights)
  if (coefficientA === undefined) { return { coefficientA, coefficientB: undefined, coefficientC: undefined, goodnessOfFit: undefined, localGoodnessOfFit } }

  const residuals: number[] = []
  const slopes: number[] = []
  const pairWeights: number[] = []
  let later = 0
  while (later < points.length) {
    residuals.push(points[later].y - (coefficientA * Math.pow(points[later].x, 2)))
    let earlier = 0
    while (earlier < later) {
      slopes.push((residuals[later] - residuals[earlier]) / (points[later].x - points[earlier].x))
      pairWeights.push(points[earlier].weight * points[later].weight)
      earlier++
    }
    later++
  }
  const coefficientB = referenceWeightedMedian(slopes, pairWeights) as number
  const intercepts: number[] = []
  const pointWeights: number[] = []
  let weightSum = 0
  let weightedYSum = 0
  let index = 0
  while (index < points.length) {
    intercepts.push(residuals[index] - (coefficientB * points[index].x))
    pointWeights.push(points[index].weight)
    weightSum += points[index].weight
    weightedYSum += points[index].weight * points[index].y
    index++
  }
  const coefficientC = referenceWeightedMedian(intercepts, pointWeights) as number

  const weightedAverageY = weightedYSum / weightSum
  let sse = 0
  let sst = 0
  index = 0
  while (index < points.length) {
    const point = points[index]
    sse += point.weight * Math.pow(point.y - ((coefficientA * point.x * point.x) + (coefficientB * point.x) + coefficientC), 2)
    sst += point.weight * Math.pow(point.y - weightedAverageY, 2)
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
    const point = points[index]
    const squaredError = Math.pow(point.y - ((coefficientA * point.x * point.x) + (coefficientB * point.x) + coefficientC), 2)
    localGoodnessOfFit.push(squaredError === 0 ? 1 : Math.max(Math.exp(squaredError * localScale), 0.01))
    index++
  }
  return { coefficientA, coefficientB, coefficientC, goodnessOfFit, localGoodnessOfFit }
}

/**
 * @description Compares the series with the regression over all triples of the same datapoints. The groups of functions are asked in a random
 * order, so each group is sometimes the first to trigger the lazy calculations after a push
 */
function testAgainstReference (series: Readonly<TSQuadraticSeries>, points: Readonly<ReferencePoint[]>, random: Readonly<SeededRandom>, step: number): void {
  const reference = referenceFit(points)
  const isReliable = reference.coefficientA !== undefined
  const coefficientA = reference.coefficientA as number
  const coefficientB = reference.coefficientB as number
  const coefficientC = reference.coefficientC as number
  assert.strictEqual(series.length(), points.length, `Step ${step}: length should be ${points.length}, encountered ${series.length()}`)
  assert.strictEqual(series.reliable(), isReliable, `Step ${step}: reliable should be ${isReliable}, encountered ${series.reliable()}`)

  const groups = [0, 1, 2, 3, 4, 5]
  let index = groups.length - 1
  while (index > 0) {
    const swapIndex = Math.floor(random.next() * (index + 1))
    const swapValue = groups[index]
    groups[index] = groups[swapIndex]
    groups[swapIndex] = swapValue
    index--
  }

  index = 0
  while (index < groups.length) {
    let position = 0
    switch (groups[index]) {
      case 0:
        assert.strictEqual(series.coefficientA(), reference.coefficientA, `Step ${step}: coefficientA should be ${reference.coefficientA}, encountered ${series.coefficientA()}`)
        break
      case 1:
        assert.strictEqual(series.coefficientB(), reference.coefficientB, `Step ${step}: coefficientB should be ${reference.coefficientB}, encountered ${series.coefficientB()}`)
        break
      case 2:
        assert.strictEqual(series.coefficientC(), reference.coefficientC, `Step ${step}: coefficientC should be ${reference.coefficientC}, encountered ${series.coefficientC()}`)
        break
      case 3:
        assert.strictEqual(series.goodnessOfFit(), reference.goodnessOfFit, `Step ${step}: goodnessOfFit should be ${reference.goodnessOfFit}, encountered ${series.goodnessOfFit()}`)
        break
      case 4:
        while (position < points.length) {
          const expectedLocalGoodnessOfFit = (isReliable ? reference.localGoodnessOfFit[position] : undefined)
          assert.strictEqual(series.localGoodnessOfFit(position), expectedLocalGoodnessOfFit, `Step ${step}: localGoodnessOfFit(${position}) should be ${expectedLocalGoodnessOfFit}, encountered ${series.localGoodnessOfFit(position)}`)
          position++
        }
        assert.strictEqual(series.localGoodnessOfFit(points.length), undefined, `Step ${step}: localGoodnessOfFit(${points.length}) should be undefined, encountered ${series.localGoodnessOfFit(points.length)}`)
        break
      default:
        while (position < points.length) {
          // At each datapoint and halfway to the next one
          const xValue = points[position].x + ((position % 2) * 0.125)
          const expectedFirstDerivative = (isReliable ? (coefficientA * 2 * points[position].x) + coefficientB : undefined)
          const expectedSecondDerivative = (isReliable ? coefficientA * 2 : undefined)
          const expectedSlope = (isReliable ? (coefficientA * 2 * xValue) + coefficientB : undefined)
          const expectedProjection = (isReliable ? (coefficientA * xValue * xValue) + (coefficientB * xValue) + coefficientC : undefined)
          const expectedIntercept = (isReliable ? (expectedProjection as number) - ((expectedSlope as number) * xValue) : undefined)
          assert.strictEqual(series.firstDerivativeAtPosition(position), expectedFirstDerivative, `Step ${step}: firstDerivativeAtPosition(${position}) should be ${expectedFirstDerivative}, encountered ${series.firstDerivativeAtPosition(position)}`)
          assert.strictEqual(series.secondDerivativeAtPosition(position), expectedSecondDerivative, `Step ${step}: secondDerivativeAtPosition(${position}) should be ${expectedSecondDerivative}, encountered ${series.secondDerivativeAtPosition(position)}`)
          assert.strictEqual(series.projectX(xValue), expectedProjection, `Step ${step}: projectX(${xValue}) should be ${expectedProjection}, encountered ${series.projectX(xValue)}`)
          assert.strictEqual(series.slope(xValue), expectedSlope, `Step ${step}: slope(${xValue}) should be ${expectedSlope}, encountered ${series.slope(xValue)}`)
          assert.strictEqual(series.intercept(xValue), expectedIntercept, `Step ${step}: intercept(${xValue}) should be ${expectedIntercept}, encountered ${series.intercept(xValue)}`)
          position++
        }
        assert.strictEqual(series.firstDerivativeAtPosition(points.length), undefined, `Step ${step}: firstDerivativeAtPosition(${points.length}) should be undefined, encountered ${series.firstDerivativeAtPosition(points.length)}`)
        assert.strictEqual(series.secondDerivativeAtPosition(points.length), undefined, `Step ${step}: secondDerivativeAtPosition(${points.length}) should be undefined, encountered ${series.secondDerivativeAtPosition(points.length)}`)
    }
    index++
  }
}

/**
 * @description The local goodness of fit's geometric mean, weighted with the datapoint weights, against the goodness of fit
 */
function testWeightedGeometricMeanOfLocalGoodnessOfFit (series: Readonly<TSQuadraticSeries>, weights: Readonly<number[]>, expectedValue: Readonly<number>) {
  let weightedLogSum = 0
  let weightSum = 0
  let position = 0
  while (position < series.length()) {
    weightedLogSum += weights[position] * Math.log(series.localGoodnessOfFit(position) as number)
    weightSum += weights[position]
    position++
  }
  const geometricMean = Math.exp(weightedLogSum / weightSum)
  testGoodnessOfFitEquals(series, expectedValue)
  assert.closeTo(geometricMean, expectedValue, expectedValue * 1e-12, `Expected the weighted geometric mean of the local goodness of fit to be ${expectedValue}, encountered ${geometricMean}`)
}

function testLength (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.length(), expectedValue, `Expected length at X-position ${series.X.atSeriesEnd()} should be ${expectedValue}, encountered a ${series.length()}`)
}

function testGetX (series: Readonly<TSQuadraticSeries>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.get(position), expectedValue, `Expected X.get(${position}) at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.X.get(position)}`)
}

function testGetY (series: Readonly<TSQuadraticSeries>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.get(position), expectedValue, `Expected X.get(${position}) at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.Y.get(position)}`)
}

function testXAtSeriesBegin (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.atSeriesBegin(), expectedValue, `Expected X.atSeriesBegin at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.X.atSeriesBegin()}`)
}

function testYAtSeriesBegin (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.atSeriesBegin(), expectedValue, `Expected Y.atSeriesBegin at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.Y.atSeriesBegin()}`)
}

function testXAtSeriesEnd (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.atSeriesEnd(), expectedValue, `Expected X.atSeriesEnd at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.X.atSeriesEnd()}`)
}

function testYAtSeriesEnd (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.atSeriesEnd(), expectedValue, `Expected Y.atSeriesEnd at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.Y.atSeriesEnd()}`)
}

function testNumberOfXValuesAbove (series: Readonly<TSQuadraticSeries>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.numberOfValuesAbove(cutoff), expectedValue, `Expected X.numberOfValuesAbove(${cutoff}) at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.X.numberOfValuesAbove(cutoff)}`)
}

function testNumberOfYValuesAbove (series: Readonly<TSQuadraticSeries>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.numberOfValuesAbove(cutoff), expectedValue, `Expected Y.numberOfValuesAbove(${cutoff}) at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.Y.numberOfValuesAbove(cutoff)}`)
}

function testNumberOfXValuesEqualOrBelow (series: Readonly<TSQuadraticSeries>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.numberOfValuesEqualOrBelow(cutoff), expectedValue, `Expected X.numberOfValuesEqualOrBelow(${cutoff}) at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.X.numberOfValuesEqualOrBelow(cutoff)}`)
}

function testNumberOfYValuesEqualOrBelow (series: Readonly<TSQuadraticSeries>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.numberOfValuesEqualOrBelow(cutoff), expectedValue, `Expected Y.numberOfValuesEqualOrBelow(${cutoff}) at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.Y.numberOfValuesEqualOrBelow(cutoff)}`)
}

function testXSum (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.sum(), expectedValue, `Expected X.sum at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.X.sum()}`)
}

function testYSum (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.sum(), expectedValue, `Expected Y.sum at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.Y.sum()}`)
}

function testAverageX (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.average(), expectedValue, `Expected X.average at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.X.average()}`)
}

function testAverageY (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.average(), expectedValue, `Expected Y.average at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.Y.average()}`)
}

function testMinimumX (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.minimum(), expectedValue, `Expected X.minimum at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.X.minimum()}`)
}

function testMinimumY (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.minimum(), expectedValue, `Expected Y.minimum at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.Y.minimum()}`)
}

function testMaximumX (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.maximum(), expectedValue, `Expected X.maximum at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.X.maximum()}`)
}

function testMaximumY (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.maximum(), expectedValue, `Expected Y.maximum at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.Y.maximum()}`)
}

function testMedianX (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.X.median(), expectedValue, `Expected X.median at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.X.median()}`)
}

function testMedianY (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.Y.median(), expectedValue, `Expected Y.median at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.Y.median()}`)
}
function testXSeries (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number[]>) {
  assert.strictEqual(series.X.series().toString(), expectedValue.toString(), `Expected X.series at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.X.series()}`)
}

function testYSeries (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number[]>) {
  assert.strictEqual(series.Y.series().toString(), expectedValue.toString(), `Expected Y.series at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.Y.series()}`)
}
function testXLength (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.X.length(), expectedValue, `Expected X.length at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.X.length()}`)
}

function testYLength (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number>) {
  assert.strictEqual(series.Y.length(), expectedValue, `Expected Y.length at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.Y.length()}`)
}

function testSlope (series: Readonly<TSQuadraticSeries>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.slope(position), expectedValue, `Expected slope(${position}) at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered a ${series.slope(position)}`)
}

function testIntercept (series: Readonly<TSQuadraticSeries>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.intercept(position), expectedValue, `Expected intercept(${position}) at X-position ${series.X.atSeriesEnd()} to be ${expectedValue}, encountered ${series.intercept(position)}`)
}

function testCoefficientA (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.coefficientA(), expectedValue, `Expected value for coefficientA at X-position ${series.X.atSeriesEnd()} is ${expectedValue}, encountered a ${series.coefficientA()}`)
}

function testCoefficientB (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.coefficientB(), expectedValue, `Expected value for coefficientB at X-position ${series.X.atSeriesEnd()} is ${expectedValue}, encountered a ${series.coefficientB()}`)
}

function testCoefficientC (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.coefficientC(), expectedValue, `Expected value for coefficientC at X-position ${series.X.atSeriesEnd()} is ${expectedValue}, encountered a ${series.coefficientC()}`)
}

function testGoodnessOfFitEquals (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.goodnessOfFit(), expectedValue, `Expected goodnessOfFit at X-position ${series.X.atSeriesEnd()} is ${expectedValue}, encountered ${series.goodnessOfFit()}`)
}

function testLocalGoodnessOfFit (series: Readonly<TSQuadraticSeries>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.localGoodnessOfFit(position), expectedValue, `Expected localGoodnessOfFit at X-position ${series.X.atSeriesEnd()} for position ${position} to be ${expectedValue}, encountered ${series.localGoodnessOfFit(position)}`)
}

function testFirstDerivativeAtPosition (series: Readonly<TSQuadraticSeries>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.firstDerivativeAtPosition(position), expectedValue, `Expected value for first derivative for position ${position} at X-position ${series.X.atSeriesEnd()} is ${expectedValue}, encountered a ${series.firstDerivativeAtPosition(position)}`)
}

function testSecondDerivativeAtPosition (series: Readonly<TSQuadraticSeries>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.secondDerivativeAtPosition(position), expectedValue, `Expected value for second derivative for position ${position} at X-position ${series.X.atSeriesEnd()} is ${expectedValue}, encountered a ${series.secondDerivativeAtPosition(position)}`)
}

function testXProjectionEquals (series: Readonly<TSQuadraticSeries>, xValue: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(series.projectX(xValue), expectedValue, `Expected projectX at X-position ${series.X.atSeriesEnd()} for x value ${xValue} to be y = ${expectedValue}, encountered ${series.projectX(xValue)}`)
}

function testIsReliable (series: Readonly<TSQuadraticSeries>, expectedValue: Readonly<boolean>) {
  assert.strictEqual(series.reliable(), expectedValue, `Expected value for isReliable at X-position ${series.X.atSeriesEnd()} is ${expectedValue}, encountered a ${series.reliable()}`)
}

function testCurveLength (curveMetrics: Readonly<CurveAndMetrics>, expectedValue: Readonly<number>) {
  assert.strictEqual(curveMetrics.length, expectedValue, `Expected length should be ${expectedValue}, encountered ${curveMetrics.length}`)
}

function testCurveAverage (curveMetrics: Readonly<CurveAndMetrics>, expectedValue: Readonly<number>) {
  assert.strictEqual(curveMetrics.average, expectedValue, `Expected average should be ${expectedValue}, encountered ${curveMetrics.average}`)
}

function testCurvePeak (curveMetrics: Readonly<CurveAndMetrics>, expectedValue: Readonly<number>) {
  assert.strictEqual(curveMetrics.peak, expectedValue, `Expected peak should be ${expectedValue}, encountered ${curveMetrics.peak}`)
}

function testCurvePeakPosition (curveMetrics: Readonly<CurveAndMetrics>, expectedValue: Readonly<number>) {
  assert.strictEqual(curveMetrics.peakNormalizedPosition, expectedValue, `Expected peakNormalizedPosition should be ${expectedValue}, encountered ${curveMetrics.peakNormalizedPosition}`)
}

function testCurve (curveMetrics: Readonly<CurveAndMetrics>, expectedValue: Readonly<number[]>) {
  assert.strictEqual(curveMetrics.curve.toString(), expectedValue.toString(), `Expected curve should be ${expectedValue}, encountered ${curveMetrics.curve}`)
}
