/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file This tests all functions of the CyclicErrorCorrection filter
 *
 * The tests, in order of appearance:
 * - Initialisation: The filter directly after initialisation, without filter updates, including the domain filter and the sync with the flank
 * - Updating: The filter learning new data, at aggressiveness 1.0 and 1.1
 * - Feedback loop: The filter feeding its linear regressor, with a noisy regressor; with a very noisy (2.5 %) and an extremely noisy (10 %)
 *   regressor over five rounds; and with a noisy (2.5 %) regressor over seven rounds on a simulated slope (y = x), all at aggressiveness 1.0
 * - Recoveries_01 to _04: Seven recoveries of a stroke chain on the Theoretical_Model, with clean data, random, systematic, and random and
 *   systematic noise
 * - Dwell_01 to _04: Six recoveries of a stroke chain and the dwell, with the same four noise variants
 * - TimeNeutrality_01 to _06: The summed raw and clean currentDt over 200 strokes of a stroke chain, after recoveries 0, 10, 100 and 200 and over
 *   the last stroke, with the four noise variants at aggressiveness 1.0, and with systematic noise at aggressiveness 0.975 and 0.5
 */
// @vitest-environment node
import { test, assert, describe } from 'vitest'
import { cleanSimulatorDrive, cleanSimulatorDwell, cleanSimulatorRecovery, createImpulseStream, createStrokeChain, fuzzing } from './BasicCurves.ts'
import { createCyclicErrorFilter } from './CyclicErrorFilter.ts'
import { createTSLinearSeries } from './TSLinearSeries.ts'

describe('Initialisation of the CECFilter', () => {
  test('Correct behaviour of the filter directly after initialisation, without filter updates, including domain filter behaviour and sync with flank', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 2,
      flankLength: 4,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 20,
      minimumTimeBetweenImpulses: 0.5,
      maximumTimeBetweenImpulses: 1
    }
    const baseRegressionFunction = createTSLinearSeries(20)

    let cleanCurrentDt
    let currentDtAtSeriesBegin
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, baseRegressionFunction)

    // As no changes have been made to the filter profiles, one would expect that clean = raw values, and a Goodness of Fit of 1 inside the domain
    cleanCurrentDt = CECFilter.applyFilter(1.6, 5)
    testCleanValueEquals(cleanCurrentDt, 1.6)
    testGoodnessOfFitEquals(cleanCurrentDt, 0.000001)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, undefined)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, undefined)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 0)
    cleanCurrentDt = CECFilter.applyFilter(1.5, 6)
    testCleanValueEquals(cleanCurrentDt, 1.5)
    testGoodnessOfFitEquals(cleanCurrentDt, 0.000001)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, undefined)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, undefined)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 0)
    cleanCurrentDt = CECFilter.applyFilter(1.4, 7)
    testCleanValueEquals(cleanCurrentDt, 1.4)
    testGoodnessOfFitEquals(cleanCurrentDt, 0.04000000000000007)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, undefined)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, undefined)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 0)
    cleanCurrentDt = CECFilter.applyFilter(1.3, 8)
    testCleanValueEquals(cleanCurrentDt, 1.3)
    testGoodnessOfFitEquals(cleanCurrentDt, 0.15999999999999992)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, 1.6)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, 1.6)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 0.000001)
    cleanCurrentDt = CECFilter.applyFilter(1.2, 9)
    testCleanValueEquals(cleanCurrentDt, 1.2)
    testGoodnessOfFitEquals(cleanCurrentDt, 0.3600000000000001)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, 1.5)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, 1.5)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 0.000001)
    cleanCurrentDt = CECFilter.applyFilter(1.1, 10)
    testCleanValueEquals(cleanCurrentDt, 1.1)
    testGoodnessOfFitEquals(cleanCurrentDt, 0.6399999999999997)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, 1.4)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, 1.4)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 0.04000000000000007)
    cleanCurrentDt = CECFilter.applyFilter(1.0, 11)
    testCleanValueEquals(cleanCurrentDt, 1.0)
    testGoodnessOfFitEquals(cleanCurrentDt, 1.0)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, 1.3)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, 1.3)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 0.15999999999999992)
    cleanCurrentDt = CECFilter.applyFilter(0.9, 12)
    testCleanValueEquals(cleanCurrentDt, 0.9)
    testGoodnessOfFitEquals(cleanCurrentDt, 1.0)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, 1.2)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, 1.2)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 0.3600000000000001)
    cleanCurrentDt = CECFilter.applyFilter(0.8, 13)
    testCleanValueEquals(cleanCurrentDt, 0.8)
    testGoodnessOfFitEquals(cleanCurrentDt, 1.0)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, 1.1)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, 1.1)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 0.6399999999999997)
    cleanCurrentDt = CECFilter.applyFilter(0.7, 14)
    testCleanValueEquals(cleanCurrentDt, 0.7)
    testGoodnessOfFitEquals(cleanCurrentDt, 1.0)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, 1.0)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, 1.0)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 1.0)
    cleanCurrentDt = CECFilter.applyFilter(0.6, 15)
    testCleanValueEquals(cleanCurrentDt, 0.6)
    testGoodnessOfFitEquals(cleanCurrentDt, 1.0)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, 0.9)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, 0.9)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 1.0)
    cleanCurrentDt = CECFilter.applyFilter(0.5, 16)
    testCleanValueEquals(cleanCurrentDt, 0.5)
    testGoodnessOfFitEquals(cleanCurrentDt, 1.0)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, 0.8)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, 0.8)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 1.0)
    cleanCurrentDt = CECFilter.applyFilter(0.4, 17)
    testCleanValueEquals(cleanCurrentDt, 0.4)
    testGoodnessOfFitEquals(cleanCurrentDt, 0.6400000000000001)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, 0.7)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, 0.7)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 1.0)
    cleanCurrentDt = CECFilter.applyFilter(0.3, 18)
    testCleanValueEquals(cleanCurrentDt, 0.3)
    testGoodnessOfFitEquals(cleanCurrentDt, 0.36)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, 0.6)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, 0.6)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 1.0)
    cleanCurrentDt = CECFilter.applyFilter(0.2, 19)
    testCleanValueEquals(cleanCurrentDt, 0.2)
    testGoodnessOfFitEquals(cleanCurrentDt, 0.16000000000000003)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, 0.5)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, 0.5)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 1.0)
    cleanCurrentDt = CECFilter.applyFilter(0.1, 20)
    testCleanValueEquals(cleanCurrentDt, 0.1)
    testGoodnessOfFitEquals(cleanCurrentDt, 0.03999999999999998)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, 0.4)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, 0.4)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 0.6400000000000001)
    cleanCurrentDt = CECFilter.applyFilter(0.0, 21)
    testCleanValueEquals(cleanCurrentDt, 0.0)
    testGoodnessOfFitEquals(cleanCurrentDt, 0.000001)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, 0.3)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, 0.3)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 0.36)
    cleanCurrentDt = CECFilter.applyFilter(-0.1, 22)
    testCleanValueEquals(cleanCurrentDt, -0.1)
    testGoodnessOfFitEquals(cleanCurrentDt, 0.000001)
    currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, 0.2)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, 0.2)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 0.16000000000000003)
  })
})

describe('Behaviour of updatng the CECFilter', () => {
  test('Correct behaviour of CECfilter updating to new data, agressiveness 1.0', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 2,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 20,
      minimumTimeBetweenImpulses: 0,
      maximumTimeBetweenImpulses: 25
    }

    const baseRegressionFunction = createTSLinearSeries(24)
    let cleanCurrentDt = []
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, baseRegressionFunction)

    // Initialize the Linear regressor to create a function where y = x, as a known starting point
    let i = 0
    while (i < 24) {
      baseRegressionFunction.push(i, i)
      i++
    }

    testRegressorSlopeEquals(baseRegressionFunction, 1) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, 0) // Ideal value 0
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 1) // Ideal value 1

    // Initialise the starting point
    cleanCurrentDt[0] = CECFilter.applyFilter(0, 0)

    // Complete dataset, which will be reused for each cycle. In essence y = x, where
    // - the even datapoints are multipied by 1.1 (so correction factor should become 1/1.1 = 0.9)
    // - the odd datapoints are multipied by 0.9 (so correction factor should become 1/0.9 = 1.1)
    let testDataArray = []
    testDataArray[0] = 0
    testDataArray[1] = 0.9
    testDataArray[2] = 2.2
    testDataArray[3] = 2.7
    testDataArray[4] = 4.4
    testDataArray[5] = 4.5
    testDataArray[6] = 6.6
    testDataArray[7] = 6.3
    testDataArray[8] = 8.8
    testDataArray[9] = 8.1
    testDataArray[10] = 11.0
    testDataArray[11] = 9.9
    testDataArray[12] = 13.2
    testDataArray[13] = 11.7
    testDataArray[14] = 15.4
    testDataArray[15] = 13.5
    testDataArray[16] = 17.6
    testDataArray[17] = 15.3
    testDataArray[18] = 19.8
    testDataArray[19] = 17.1
    testDataArray[20] = 22.0
    testDataArray[21] = 18.9
    testDataArray[22] = 24.2
    testDataArray[23] = 20.7

    // Injecting the datapoints.
    // The even datapoints are multipied by 1.1 (so correction factor should become 1/1.1 = 0.9)
    // the odd datapoints are multipied by 0.9 (so correction factor is 1/0.9 = 1.1)
    for (let i = 0; i < testDataArray.length; i++) {
      CECFilter.recordRawDatapoint(i, i, testDataArray[i])
    }

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (30 + i))
    }

    // Check the results
    // For even magnets, the correction factor should be 0.9
    // For odd magnets, the correction factor should be 1.1
    testCleanValueObject(cleanCurrentDt[0], 0.01895977265828156, 0.9999900971631054) // Insterted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.978271174133167, 0.999982336630245) // Insterted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.0164992813280627, 0.9999925006533235) // Insterted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.981286685358131, 0.9999868990593009) // Insterted value 2.7, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.0140387899978425, 0.9999945705888535) // Insterted value 4.4, ideal Value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.984302196583094, 0.9999907811061685) // Insterted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.011578298667623, 0.9999963069696958) // Insterted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.9873177078080575, 0.9999939827708477) // Insterted value 6.3, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.009117807337406, 0.9999977097958499) // Insterted value 8.8, ideal Value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.990333219033023, 0.9999965040533384) // Insterted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.006657316007185, 0.9999987790673162) // Insterted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.993348730257987, 0.9999983449536408) // Insterted value 9.9, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.004196824676965, 0.9999995147840944) // Insterted value 13.2, ideal Value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.996364241482949, 0.9999995054717548) // Insterted value 11.7, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.001736333346747, 0.9999999169461847) // Insterted value 15.4, ideal Value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.999379752707915, 0.9999999856076803) // Insterted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 15.999275842016528, 0.999999985553587) // Insterted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 17.002395263932875, 0.9999997853614175) /// Insterted value 15.3, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 17.996815350686308, 0.9999997206063014) // Insterted value 19.8, ideal Value 18.0
    testCleanValueObject(cleanCurrentDt[19], 19.00541077515784, 0.9999989047329664) // Insterted value 17.1, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 19.994354859356086, 0.9999991221043277) // Insterted value 22.0, ideal Value 20.0
    testCleanValueObject(cleanCurrentDt[21], 21.008426286382804, 0.9999973437223267) // Insterted value 18.9, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 21.991894368025868, 0.9999981900476662) // Insterted value 24.2, ideal Value 22.0
    testCleanValueObject(cleanCurrentDt[23], 23.011441797607766, 0.9999951023294988) // Insterted value 20.7, ideal value 23.0

    baseRegressionFunction.reset()

    // Here we feed the cleaned data into the regression function to see the result
    for (let i = 0; i < cleanCurrentDt.length; i++) {
      baseRegressionFunction.push(i + 30, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 1.0000902218406718) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -30.002233427642807) // Ideal value -30
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9999975016153424) // Ideal value 1
  })

  test('Correct behaviour of the CECfilter in updating the filter, agressiveness 1.1', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 2,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.1,
      systematicErrorNumberOfDatapoints: 20,
      minimumTimeBetweenImpulses: 0,
      maximumTimeBetweenImpulses: 25
    }

    const baseRegressionFunction = createTSLinearSeries(20)
    let cleanCurrentDt = []
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, baseRegressionFunction)

    // Initialize the Linear regressor to create a function where y = x
    let i = 0
    while (i < 20) {
      baseRegressionFunction.push(i, i)
      i++
    }

    // Initialise the starting point
    cleanCurrentDt[0] = CECFilter.applyFilter(0, 0)

    // Complete dataset, which will be reused for each cycle. In essence y = x, where
    // - the even datapoints are multipied by 1.1 (so correction factor should become 1/1.1 = 0.9)
    // - the odd datapoints are multipied by 0.9 (so correction factor should become 1/0.9 = 1.1)
    let testDataArray = []
    testDataArray[0] = 0
    testDataArray[1] = 0.9
    testDataArray[2] = 2.2
    testDataArray[3] = 2.7
    testDataArray[4] = 4.4
    testDataArray[5] = 4.5
    testDataArray[6] = 6.6
    testDataArray[7] = 6.3
    testDataArray[8] = 8.8
    testDataArray[9] = 8.1
    testDataArray[10] = 11.0
    testDataArray[11] = 9.9
    testDataArray[12] = 13.2
    testDataArray[13] = 11.7
    testDataArray[14] = 15.4
    testDataArray[15] = 13.5
    testDataArray[16] = 17.6
    testDataArray[17] = 15.3
    testDataArray[18] = 19.8
    testDataArray[19] = 17.1
    testDataArray[20] = 22.0
    testDataArray[21] = 18.9
    testDataArray[22] = 24.2
    testDataArray[23] = 20.7

    // Injecting the datapoints.
    // The even datapoints are multipied by 1.1 (so correction factor should become 1/1.1 = 0.9)
    // the odd datapoints are multipied by 0.9 (so correction factor is 1/0.9 = 1.1)
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i, testDataArray[i], 1)
      CECFilter.recordRawDatapoint(i, i, testDataArray[i])
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9000000000000004) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, 0.3999999999999986) // Ideal value 0
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9072021143822042) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (30 + i))
    }

    // Check the results
    // For even magnets, the correction factor should be 0.9
    // For odd magnets, the correction factor should be 1.1
    testCleanValueObject(cleanCurrentDt[0], 0.04539185688893808, 0.9999250910874865) // Insterted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.9568384619198722, 0.9998691597624516) // Insterted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.021234437110139, 0.9999381844504364) // Insterted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.9819411811909546, 0.9998930717562352) // Insterted value 2.7, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 3.997077017331341, 0.9999500210447172) // Insterted value 4.4, ideal Value 4.0
    testCleanValueObject(cleanCurrentDt[5], 5.007043900462037, 0.9999145728478002) // Insterted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 5.972919597552541, 0.9999606008703292) // Insterted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 7.032146619733119, 0.9999336630371468) // Insterted value 6.3, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 7.948762177773743, 0.9999699239272722) // Insterted value 8.8, ideal Value 8.0
    testCleanValueObject(cleanCurrentDt[9], 9.057249339004203, 0.9999503423242749) // Insterted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 9.924604757994945, 0.9999779902155465) // Insterted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 11.082352058275283, 0.9999646107091845) // Insterted value 9.9, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 11.900447338216145, 0.9999847997351518) // Insterted value 13.2, ideal Value 12.0
    testCleanValueObject(cleanCurrentDt[13], 13.107454777546366, 0.9999764681918758) // Insterted value 11.7, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 13.876289918437347, 0.9999903524860881) // Insterted value 15.4, ideal Value 14.0
    testCleanValueObject(cleanCurrentDt[15], 15.132557496817448, 0.9999859147723484) // Insterted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 15.852132498658548, 0.9999946484683555) // Insterted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 17.15766021608853, 0.9999929504506027) /// Insterted value 15.3, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 17.827975078879742, 0.9999976876819541) // Insterted value 19.8, ideal Value 18.0
    testCleanValueObject(cleanCurrentDt[19], 19.182762935359616, 0.9999975752266385) // Insterted value 17.1, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 19.803817659100943, 0.9999994701268837) // Insterted value 22.0, ideal Value 20.0
    testCleanValueObject(cleanCurrentDt[21], 21.207865654630695, 0.9999997891004557) // Insterted value 18.9, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 21.779660239322148, 0.9999999958031445) // Insterted value 24.2, ideal Value 22.0
    testCleanValueObject(cleanCurrentDt[23], 23.232968373901773, 0.9999995920720546) // Insterted value 20.7, ideal value 23.0

    baseRegressionFunction.reset()

    // Here we feed the cleaned data into the regression function to see the result
    for (let i = 0; i < cleanCurrentDt.length; i++) {
      baseRegressionFunction.push(i + 30, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 1.0123164072260098) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -30.424030352448305) // Ideal value -30
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.998999612424437) // Ideal value 1
  })
})

describe('Behaviour of the CECFilter with a filter in a feedback loop', () => {
  test('Correct behaviour of the filter after exposing it to an updated filter with noisy linear regressor, agressiveness 1.0', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 2,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 20,
      minimumTimeBetweenImpulses: 0,
      maximumTimeBetweenImpulses: 25
    }

    const baseRegressionFunction = createTSLinearSeries()
    let cleanCurrentDt = []
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, baseRegressionFunction)

    // Initialise the starting point
    cleanCurrentDt[0] = CECFilter.applyFilter(0, 0)

    // Complete dataset, which will be reused for each cycle. In essence y = x, where
    // - the even datapoints are multipied by 1.1 (so correction factor should become 1/1.1 = 0.9)
    // - the odd datapoints are multipied by 0.9 (so correction factor should become 1/0.9 = 1.1)
    let testDataArray = []
    testDataArray[0] = 0
    testDataArray[1] = 0.9
    testDataArray[2] = 2.2
    testDataArray[3] = 2.7
    testDataArray[4] = 4.4
    testDataArray[5] = 4.5
    testDataArray[6] = 6.6
    testDataArray[7] = 6.3
    testDataArray[8] = 8.8
    testDataArray[9] = 8.1
    testDataArray[10] = 11.0
    testDataArray[11] = 9.9
    testDataArray[12] = 13.2
    testDataArray[13] = 11.7
    testDataArray[14] = 15.4
    testDataArray[15] = 13.5
    testDataArray[16] = 17.6
    testDataArray[17] = 15.3
    testDataArray[18] = 19.8
    testDataArray[19] = 17.1
    testDataArray[20] = 22.0
    testDataArray[21] = 18.9
    testDataArray[22] = 24.2
    testDataArray[23] = 20.7

    // Injecting the datapoints.
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i, testDataArray[i], 1)
      CECFilter.recordRawDatapoint(i, i, testDataArray[i])
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9000000000000004) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -1.6653345369377348e-16) // Ideal value 0
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9305410182055288) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (60 + i))
    }

    // Check the results
    // For even magnets, the correction factor should be 0.9
    // For odd magnets, the correction factor should be 1.1
    testCleanValueObject(cleanCurrentDt[0], 0.04485805219790214, 0.9999432489977935) // Insterted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.9484478014307418, 0.999900575040129) // Insterted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.0389459412468627, 0.9999572223305557) // Insterted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.955721495802176, 0.9999266522284318) // Insterted value 2.7, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.033033830295824, 0.9999692241130312) // Insterted value 4.4, ideal Value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.962995190173609, 0.9999487708211634) // Insterted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.027121719344784, 0.9999792543452202) // Insterted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.9702688845450425, 0.9999669308183238) // Insterted value 6.3, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.021209608393745, 0.9999873130271226) // Insterted value 8.8, ideal Value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.977542578916475, 0.9999811322199128) // Insterted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.015297497442704, 0.9999934001587385) // Insterted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.98481627328791, 0.9999913750259306) // Insterted value 9.9, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.009385386491665, 0.9999975157400677) // Insterted value 13.2, ideal Value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.992089967659343, 0.9999976592363773) // Insterted value 11.7, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.003473275540626, 0.9999996597711104) // Insterted value 15.4, ideal Value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.999363662030778, 0.9999999848512525) // Insterted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 15.997561164589586, 0.9999998322518664) // Insterted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 17.00663735640221, 0.9999983518705566) /// Insterted value 15.3, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 17.991649053638543, 0.9999980331823359) // Insterted value 19.8, ideal Value 18.0
    testCleanValueObject(cleanCurrentDt[19], 19.013911050773647, 0.9999927602942895) // Insterted value 17.1, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 19.985736942687502, 0.9999942625625189) // Insterted value 22.0, ideal Value 20.0
    testCleanValueObject(cleanCurrentDt[21], 21.021184745145078, 0.9999832101224511) // Insterted value 18.9, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 21.979824831736465, 0.9999885203924153) // Insterted value 24.2, ideal Value 22.0
    testCleanValueObject(cleanCurrentDt[23], 23.02845843951651, 0.9999697013550414) // Insterted value 20.7, ideal value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the second round
    for (let i = 0; i < cleanCurrentDt.length; i++) {
      baseRegressionFunction.push(i + 30, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 30, i + 30, cleanCurrentDt[i].clean)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 1.0000786305983367) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -29.999986470786183) // Ideal value -30
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9999859583808703) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (60 + i))
    }

    // Check the results
    // For even magnets, the correction factor should be 0.9
    // For odd magnets, the correction factor should be 1.1
    testCleanValueObject(cleanCurrentDt[0], 0, 1) // Insterted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 1.2131275476665366, 1) // Insterted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 1.893178168683401, 0.9794306236176432) // Insterted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.9965905262799035, 1) // Insterted value 2.7, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.1137684186040575, 0.985879786605711) // Insterted value 4.4, ideal Value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.78005350489327, 1) // Insterted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.334358668524715, 0.9907342053239476) // Insterted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.563516483506637, 1) // Insterted value 6.3, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.554948918445373, 0.9939938797723532) // Insterted value 8.8, ideal Value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.346979462120004, 1) // Insterted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.77553916836603, 0.9956588099509276) // Insterted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.13044244073337, 1) // Insterted value 9.9, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.996129418286685, 0.9957289958596709) // Insterted value 13.2, ideal Value 12.0
    testCleanValueObject(cleanCurrentDt[13], 11.913905419346737, 1) // Insterted value 11.7, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 15.216719668207343, 0.994204437498583) // Insterted value 15.4, ideal Value 14.0
    testCleanValueObject(cleanCurrentDt[15], 13.697368397960103, 1) // Insterted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 17.437309918128005, 0.9910851348676641) // Insterted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 15.480831376573473, 1) /// Insterted value 15.3, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 19.65790016804866, 0.9863710879669141) // Insterted value 19.8, ideal Value 18.0
    testCleanValueObject(cleanCurrentDt[19], 17.26429435518684, 1) // Insterted value 17.1, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 21.878490417969317, 0.9800622967963329) // Insterted value 22.0, ideal Value 20.0
    testCleanValueObject(cleanCurrentDt[21], 19.047757333800206, 1) // Insterted value 18.9, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 24.09908066788997, 0.9721587613559206) // Insterted value 24.2, ideal Value 22.0
    testCleanValueObject(cleanCurrentDt[23], 20.831220312413574, 1) // Insterted value 20.7, ideal value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the third round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 60, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 60, i + 60, cleanCurrentDt[i].clean)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9274421624577782) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -55.50368705486232) // Ideal value -60
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9579991330625982) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (90 + i))
    }

    // Check the results
    // For even magnets, the correction factor should be 0.9
    // For odd magnets, the correction factor should be 1.1
    testCleanValueObject(cleanCurrentDt[0], 0.3488024645429096, 0.987527910902727) // Insterted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.573290498512184, 0.9999999999999988) // Insterted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.3516886589060393, 0.9909259597083289) // Insterted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.569774203967794, 0.9999999999999991) // Insterted value 2.7, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.3545748532691695, 0.9936639447030321) // Insterted value 4.4, ideal Value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.5662579094234035, 0.9999999999999993) // Insterted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.357461047632299, 0.9957418658868366) // Insterted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.5627416148790125, 0.9999999999999996) // Insterted value 6.3, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.36034724199543, 0.9971597232597422) // Insterted value 8.8, ideal Value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.559225320334624, 0.9999999999999997) // Insterted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.36323343635856, 0.9979175168217491) // Insterted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.555709025790234, 0.9999999999999998) // Insterted value 9.9, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.36611963072169, 0.9980152465728572) // Insterted value 13.2, ideal Value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.552192731245842, 0.9999999999999998) // Insterted value 11.7, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.369005825084823, 0.9974529125130666) // Insterted value 15.4, ideal Value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.548676436701454, 0.9999999999999997) // Insterted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.37189201944795, 0.9962305146423771) // Insterted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.545160142157066, 0.9999999999999996) /// Insterted value 15.3, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.37477821381108, 0.9943480529607889) // Insterted value 19.8, ideal Value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.541643847612672, 0.9999999999999994) // Insterted value 17.1, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.37766440817421, 0.9918055274683019) // Insterted value 22.0, ideal Value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.53812755306828, 0.9999999999999992) // Insterted value 18.9, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.38055060253734, 0.9886029381649161) // Insterted value 24.2, ideal Value 22.0
    testCleanValueObject(cleanCurrentDt[23], 22.534611258523892, 0.9999999999999989) // Insterted value 20.7, ideal value 23.0

    baseRegressionFunction.reset()

    // Here we feed the cleaned data into the regression function to see the result
    for (let i = 0; i < cleanCurrentDt.length; i++) {
      baseRegressionFunction.push(i + 90, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9982418527278053) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -90.26671809971809) // Ideal value -90
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9931388207882341) // Ideal value 1
  })

  test('Correct behaviour of the filter after exposing it to an updated filter with very noisy linear regressor (2.5%), five rounds, agressiveness 1.0, size two recoveries', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 2,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 44,
      minimumTimeBetweenImpulses: 0,
      maximumTimeBetweenImpulses: 25
    }

    const baseRegressionFunction = createTSLinearSeries()

    // Complete dataset, which will be reused for each cycle. In essence y = x, where
    // - the even datapoints are multipied by 1.025 (so correction factor should become 1/1.025 = 0.975)
    // - the odd datapoints are multipied by 0.975 (so correction factor should become 1/0.975 = 1.025)
    let testDataArray = []
    testDataArray[0] = 0
    testDataArray[1] = 0.975
    testDataArray[2] = 2.05
    testDataArray[3] = 2.925
    testDataArray[4] = 4.1
    testDataArray[5] = 4.875
    testDataArray[6] = 6.15
    testDataArray[7] = 6.825
    testDataArray[8] = 8.2
    testDataArray[9] = 8.775
    testDataArray[10] = 10.25
    testDataArray[11] = 10.725
    testDataArray[12] = 12.3
    testDataArray[13] = 12.675
    testDataArray[14] = 14.35
    testDataArray[15] = 14.625
    testDataArray[16] = 16.4
    testDataArray[17] = 16.575
    testDataArray[18] = 18.45
    testDataArray[19] = 18.525
    testDataArray[20] = 20.5
    testDataArray[21] = 20.475
    testDataArray[22] = 22.55
    testDataArray[23] = 22.425

    let cleanCurrentDt = []
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, baseRegressionFunction)

    // Initialise the starting point
    cleanCurrentDt[0] = CECFilter.applyFilter(0, 0)

    // Inecting the datapoints.
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i, testDataArray[i], 1)
      CECFilter.recordRawDatapoint(i, i, testDataArray[i])
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9750000000000002) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -1.1102230246251565e-16) // Ideal value 0
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9955838667130681) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (30 + i))
    }

    // Check the results
    // For even magnets, the correction factor should be 0.975
    // For odd magnets, the correction factor should be 1.025
    testCleanValueObject(cleanCurrentDt[0], 0.06900298320295019, 0.9998487924139552) // Insterted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.9260086756480659, 0.9998254827221532) // Insterted value 0.975, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.0722263708771447, 0.9998343355078643) // Insterted value 2.05, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.9226311522646737, 0.9998091865048946) // Insterted value 2.925, ideal Value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.07544975855134, 0.999819218679292) // Insterted value 4.1, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.919253628881282, 0.99979216300444) // Insterted value 4.875, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.078673146225535, 0.9998034419282381) // Insterted value 6.15, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.91587610549789, 0.9997744122207893) // Insterted value 6.825, ideal Value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.08189653389973, 0.9997870052547029) // Insterted value 8.2, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.912498582114498, 0.9997559341539426) // Insterted value 8.775, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.085119921573925, 0.9997699086586861) // Insterted value 10.25, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.909121058731106, 0.9997367288039) // Insterted value 9.9, ideal Value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.088343309248119, 0.999752152140188) // Insterted value 12.3, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.905743535347716, 0.9997167961706613) // Insterted value 12.675, ideal Value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.091566696922314, 0.9997337356992082) // Insterted value 14.35, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.902366011964322, 0.9996961362542266) // Insterted value 14.625, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.094790084596504, 0.9997146593357471) /// Insterted value 16.4, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.898988488580926, 0.999674749054596) // Insterted value 16.575, ideal Value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.0980134722707, 0.9996949230498045) // Insterted value 18.45, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.895610965197534, 0.9996526345717693) // Insterted value 18.525, ideal Value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.101236859944894, 0.9996745268413804) // Insterted value 20.5, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.892233441814145, 0.9996297928057466) // Insterted value 20.475, ideal Value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.10446024761909, 0.9996534707104748) // Insterted value 22.55, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 22.888855918430753, 0.999606223756528) // Insterted value 22.425, ideal Value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the second round
    for (let i = 0; i < cleanCurrentDt.length; i++) {
      baseRegressionFunction.push(i + 30, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 30, i + 30, cleanCurrentDt[i].clean)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9983112383083044) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -29.880334166046183) // Ideal value -30
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9997720727870002) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (60 + i))
    }

    // Check the results
    // For even magnets, the correction factor should be 0.975
    // For odd magnets, the correction factor should be 1.025
    testCleanValueObject(cleanCurrentDt[0], +0, 1) // Insterted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 1.0063558606965586, 0.9999372522027352) // Insterted value 0.975, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.0044794218562276, 0.9990455242420196) // Insterted value 2.05, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.984427359010301, 0.9999532354218456) // Insterted value 2.925, ideal Value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.025794242564467, 0.9993127106951329) // Insterted value 4.1, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.962498857324045, 0.9999663623400391) // Insterted value 4.875, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.047109063272704, 0.9995200552276029) // Insterted value 6.15, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.940570355637788, 0.9999766329573159) // Insterted value 6.825, ideal Value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.068423883980941, 0.9996675578394295) // Insterted value 8.2, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.91864185395153, 0.9999840472736758) // Insterted value 8.775, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.08973870468918, 0.9997552185306128) // Insterted value 10.25, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.896713352265275, 0.999988605289119) // Insterted value 9.9, ideal Value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.111053525397418, 0.9997830373011526) // Insterted value 12.3, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.874784850579017, 0.9999903070036456) // Insterted value 12.675, ideal Value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.132368346105654, 0.9997510141510492) // Insterted value 14.35, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.85285634889276, 0.9999891524172552) // Insterted value 14.625, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.153683166813888, 0.9996591490803024) /// Insterted value 16.4, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.8309278472065, 0.9999851415299481) // Insterted value 16.575, ideal Value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.17499798752213, 0.9995074420889122) // Insterted value 18.45, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.80899934552024, 0.9999782743417243) // Insterted value 18.525, ideal Value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.196312808230367, 0.9992958931768787) // Insterted value 20.5, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.78707084383399, 0.9999685508525836) // Insterted value 20.475, ideal Value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.217627628938608, 0.9990245023442018) // Insterted value 22.55, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 22.76514234214773, 0.9999559710625262) // Insterted value 22.425, ideal Value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the third round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 60, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 60, i + 60, cleanCurrentDt[i].clean)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9903680654291551) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -59.40876076302647) // Ideal value -60
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.999403367530359) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (90 + i))
    }

    // Check the results
    // For even magnets, the correction factor should be 0.975
    // For odd magnets, the correction factor should be 1.025
    testCleanValueObject(cleanCurrentDt[0], 0, 1) // Insterted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 1.035829939618627, 0.9999638486727658) // Insterted value 0.975, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 1.9804510147011871, 0.9995151416790432) // Insterted value 2.05, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 3.0039965196048017, 0.9999732684678708) // Insterted value 2.925, ideal Value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.011702151357346, 0.9996545748204714) // Insterted value 4.1, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.9721630995909765, 0.9999808381990258) // Insterted value 4.875, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.042953288013507, 0.9997624939102093) // Insterted value 6.15, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.940329679577151, 0.9999865578662309) // Insterted value 6.825, ideal Value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.074204424669666, 0.9998388989482571) // Insterted value 8.2, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.908496259563325, 0.9999904274694859) // Insterted value 8.775, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.105455561325828, 0.9998837899346146) // Insterted value 10.25, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.8766628395495, 0.9999924470087909) // Insterted value 9.9, ideal Value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.13670669798199, 0.9998971668692819) // Insterted value 12.3, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.844829419535676, 0.9999926164841457) // Insterted value 12.675, ideal Value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.167957834638148, 0.999879029752259) // Insterted value 14.35, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.81299599952185, 0.9999909358955507) // Insterted value 14.625, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.199208971294308, 0.9998293785835457) /// Insterted value 16.4, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.781162579508027, 0.9999874052430054) // Insterted value 16.575, ideal Value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.23046010795047, 0.9997482133631423) // Insterted value 18.45, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.7493291594942, 0.9999820245265103) // Insterted value 18.525, ideal Value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.26171124460663, 0.9996355340910487) // Insterted value 20.5, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.717495739480377, 0.9999747937460651) // Insterted value 20.475, ideal Value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.292962381262793, 0.9994913407672648) // Insterted value 22.55, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 22.68566231946655, 0.9999657129016699) // Insterted value 22.425, ideal Value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the fourth round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 90, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 90, i + 90, cleanCurrentDt[i].clean)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9898329177292583) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -89.06196408468857) // Ideal value -90
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9991775003106066) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (120 + i))
    }

    // Check the results
    // For even magnets, the correction factor should be 0.975
    // For odd magnets, the correction factor should be 1.025
    testCleanValueObject(cleanCurrentDt[0], 0.03033395128790408, 0.999901384221544) // Insterted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.9551407348366259, 0.9999876934768065) // Insterted value 0.975, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.057374973427701, 0.9999271234363661) // Insterted value 2.05, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.927480143023624, 0.9999909097665974) // Insterted value 2.925, ideal Value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.084415995567497, 0.9999481022613473) // Insterted value 4.1, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.899819551210622, 0.9999934942179441) // Insterted value 4.875, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.111457017707294, 0.9999643206964876) // Insterted value 6.15, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.872158959397621, 0.9999954468308466) // Insterted value 6.825, ideal Value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.13849803984709, 0.9999757787417868) // Insterted value 8.2, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.84449836758462, 0.999996767605305) // Insterted value 8.775, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.165539061986888, 0.999982476397245) // Insterted value 10.25, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.816837775771617, 0.999997456541319) // Insterted value 9.9, ideal Value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.192580084126686, 0.9999844136628622) // Insterted value 12.3, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.789177183958618, 0.9999975136388888) // Insterted value 12.675, ideal Value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.21962110626648, 0.9999815905386384) // Insterted value 14.35, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.761516592145615, 0.9999969388980144) // Insterted value 14.625, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.246662128406278, 0.9999740070245736) /// Insterted value 16.4, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.733856000332615, 0.9999957323186958) // Insterted value 16.575, ideal Value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.273703150546073, 0.9999616631206679) // Insterted value 18.45, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.706195408519612, 0.9999938939009329) // Insterted value 18.525, ideal Value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.30074417268587, 0.9999445588269211) // Insterted value 20.5, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.67853481670661, 0.9999914236447258) // Insterted value 20.475, ideal Value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.32778519482567, 0.9999226941433333) // Insterted value 22.55, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 22.65087422489361, 0.9999883215500744) // Insterted value 22.425, ideal Value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the fifth round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 120, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 120, i + 120, cleanCurrentDt[i].clean)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9861697040934996) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -118.37139346047681) // Ideal value -120
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9982530550969752) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (150 + i))
    }

    // Check the results
    // For even magnets, the correction factor should be 0.975
    // For odd magnets, the correction factor should be 1.025
    testCleanValueObject(cleanCurrentDt[0], 0.016180430852080922, 0.9999278820418233) // Insterted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.9722737819815577, 0.9999946547868671) // Insterted value 0.975, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.037733001005297, 0.9999466587957648) // Insterted value 2.05, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.950105975617211, 0.9999960551464926) // Insterted value 2.925, ideal Value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.0592855711585125, 0.9999619728473325) // Insterted value 4.1, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.927938169252865, 0.9999971793051773) // Insterted value 4.875, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.080838141311729, 0.999973824196526) // Insterted value 6.15, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.905770362888519, 0.9999980272629215) // Insterted value 6.825, ideal Value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.102390711464944, 0.9999822128433457) // Insterted value 8.2, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.883602556524174, 0.999998599019725) // Insterted value 8.775, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.12394328161816, 0.9999871387877913) // Insterted value 10.25, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.861434750159827, 0.9999988945755878) // Insterted value 9.9, ideal Value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.145495851771377, 0.999988602029863) // Insterted value 12.3, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.839266943795481, 0.99999891393051) // Insterted value 12.675, ideal Value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.167048421924592, 0.9999866025695606) // Insterted value 14.35, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.817099137431134, 0.9999986570844915) // Insterted value 14.625, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.188600992077806, 0.9999811404068844) /// Insterted value 16.4, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.794931331066785, 0.9999981240375324) // Insterted value 16.575, ideal Value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.210153562231024, 0.999972215541834) // Insterted value 18.45, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.772763524702437, 0.9999973147896326) // Insterted value 18.525, ideal Value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.231706132384243, 0.9999598279744097) // Insterted value 20.5, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.750595718338097, 0.9999962293407922) // Insterted value 20.475, ideal Value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.253258702537458, 0.9999439777046115) // Insterted value 22.55, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 22.72842791197375, 0.9999948676910111) // Insterted value 22.425, ideal Value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the fifth round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 150, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 150, i + 150, cleanCurrentDt[i].clean)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9889160968178272) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -148.35405683751034) // Ideal value -150
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9989802135422906) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (180 + i))
    }

    // Check the results
    // For even magnets, the correction factor should be 0.975
    // For odd magnets, the correction factor should be 1.025
    testCleanValueObject(cleanCurrentDt[0], 0, 1) // Insterted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.9972808346706207, 0.9999988299226278) // Insterted value 0.975, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.0151266626028774, 0.9999662265539875) // Insterted value 2.05, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.9717078917128323, 0.9999991362635837) // Insterted value 2.925, ideal Value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.040074575717849, 0.9999759224167442) // Insterted value 4.1, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.946134948755042, 0.9999993821411944) // Insterted value 4.875, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.065022488832822, 0.9999834282590686) // Insterted value 6.15, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.920562005797255, 0.9999995675554598) // Insterted value 6.825, ideal Value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.089970401947793, 0.9999887440809611) // Insterted value 8.2, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.894989062839466, 0.9999996925063799) // Insterted value 8.775, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.114918315062766, 0.9999918698824213) // Insterted value 10.25, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.869416119881677, 0.9999997569939547) // Insterted value 9.9, ideal Value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.139866228177738, 0.9999928056634494) // Insterted value 12.3, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.84384317692389, 0.9999997610181842) // Insterted value 12.675, ideal Value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.164814141292709, 0.9999915514240454) // Insterted value 14.35, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.8182702339661, 0.9999997045790685) // Insterted value 14.625, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.189762054407684, 0.9999881071642093) /// Insterted value 16.4, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.792697291008313, 0.9999995876766075) // Insterted value 16.575, ideal Value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.21470996752266, 0.999982472883941) // Insterted value 18.45, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.767124348050523, 0.9999994103108011) // Insterted value 18.525, ideal Value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.23965788063763, 0.9999746485832407) // Insterted value 20.5, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.74155140509274, 0.9999991724816495) // Insterted value 20.475, ideal Value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.2646057937526, 0.9999646342621081) // Insterted value 22.55, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 22.71597846213495, 0.9999988741891527) // Insterted value 22.425, ideal Value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the fifth round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 180, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9879879366864531) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -177.83008452190808) // Ideal value -180
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.999037014996358) // Ideal value 1
  })

  test('Correct behaviour of the filter after exposing it to an updated filter with an extremely noisy linear regressor (10%), five rounds, agressiveness 1.0, size two recoveries', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 2,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 44,
      minimumTimeBetweenImpulses: 0,
      maximumTimeBetweenImpulses: 25
    }

    const baseRegressionFunction = createTSLinearSeries()

    // Complete dataset, which will be reused for each cycle. In essence y = x, where
    // - the even datapoints are multipied by 1.1 (so correction factor should become 1/1.1 = 0.9)
    // - the odd datapoints are multipied by 0.9 (so correction factor should become 1/0.9 = 1.1)
    let testDataArray = []
    testDataArray[0] = 0
    testDataArray[1] = 0.9
    testDataArray[2] = 2.2
    testDataArray[3] = 2.7
    testDataArray[4] = 4.4
    testDataArray[5] = 4.5
    testDataArray[6] = 6.6
    testDataArray[7] = 6.3
    testDataArray[8] = 8.8
    testDataArray[9] = 8.1
    testDataArray[10] = 11.0
    testDataArray[11] = 9.9
    testDataArray[12] = 13.2
    testDataArray[13] = 11.7
    testDataArray[14] = 15.4
    testDataArray[15] = 13.5
    testDataArray[16] = 17.6
    testDataArray[17] = 15.3
    testDataArray[18] = 19.8
    testDataArray[19] = 17.1
    testDataArray[20] = 22.0
    testDataArray[21] = 18.9
    testDataArray[22] = 24.2
    testDataArray[23] = 20.7

    let cleanCurrentDt = []
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, baseRegressionFunction)

    // Initialise the starting point
    cleanCurrentDt[0] = CECFilter.applyFilter(0, 0)

    // Inecting the datapoints.
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i, testDataArray[i], 1)
      CECFilter.recordRawDatapoint(i, i, testDataArray[i])
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9000000000000004) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -1.6653345369377348e-16) // Ideal value 0
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9305410182055288) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (30 + i))
    }

    // Check the results
    // For even magnets, the correction factor should be 0.9
    // For odd magnets, the correction factor should be 1.1
    testCleanValueObject(cleanCurrentDt[0], 0.1726102504479265, 0.9991597164202967) // Insterted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.7748029639791435, 0.9981027420489111) // Insterted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.2120374058198022, 0.9987320046061645) // Insterted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.728636669273839, 0.9972451157028501) // Insterted value 2.7, ideal Value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.251464561191678, 0.9982166101563765) // Insterted value 4.4, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.682470374568535, 0.9962280185923434) // Insterted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.290891716563554, 0.9976135330709327) // Insterted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.636304079863231, 0.995051450717391) // Insterted value 6.3, ideal Value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.33031887193543, 0.9969227733498329) // Insterted value 8.8, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.590137785157927, 0.9937154120779927) // Insterted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.369746027307306, 0.9961443309930773) // Insterted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.543971490452622, 0.9922199026741486) // Insterted value 9.9, ideal Value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.409173182679181, 0.995278206000666) // Insterted value 13.2, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.497805195747317, 0.9905649225058587) // Insterted value 11.7, ideal Value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.448600338051056, 0.9943243983725988) // Insterted value 15.4, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.451638901042013, 0.9887504715731231) // Insterted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.488027493422933, 0.9932829081088755) /// Insterted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.40547260633671, 0.9867765498759415) // Insterted value 15.3, ideal Value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.52745464879481, 0.9921537352094967) // Insterted value 19.8, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.359306311631407, 0.9846431574143145) // Insterted value 17.1, ideal Value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.566881804166684, 0.9909368796744618) // Insterted value 22.0, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.3131400169261, 0.9823502941882414) // Insterted value 18.9, ideal Value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.60630895953856, 0.9896323415037711) // Insterted value 24.2, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 22.266973722220794, 0.9798979601977227) // Insterted value 20.7, ideal Value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the second round
    for (let i = 0; i < cleanCurrentDt.length; i++) {
      baseRegressionFunction.push(i + 30, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 30, i + 30, cleanCurrentDt[i].clean)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9769168526473481) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -29.134895328972515) // Ideal value -30
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9952758393577562) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (60 + i))
    }

    // Check the results
    // For even magnets, the correction factor should be 0.9
    // For odd magnets, the correction factor should be 1.1
    testCleanValueObject(cleanCurrentDt[0], +0, 1) // Insterted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 1.0410457127570598, 0.998915806090692) // Insterted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.0071834447678576, 0.9907123848275461) // Insterted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.9429605103307823, 0.999183304611239) // Insterted value 2.7, ideal Value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.0952914180181015, 0.9934370777727635) // Insterted value 4.4, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.844875307904505, 0.9994092672500454) // Insterted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.1833993912683445, 0.9955166894295299) // Insterted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.746790105478227, 0.9995936940071112) // Insterted value 6.3, ideal Value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.271507364518587, 0.9969512197978453) // Insterted value 8.8, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.648704903051948, 0.9997365848824362) // Insterted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.359615337768831, 0.9977406688777098) // Insterted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.55061970062567, 0.9998379398760207) // Insterted value 9.9, ideal Value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.447723311019075, 0.9978850366691234) // Insterted value 13.2, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.452534498199393, 0.9998977589878645) // Insterted value 11.7, ideal Value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.535831284269317, 0.997384323172086) // Insterted value 15.4, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.354449295773115, 0.9999160422179676) // Insterted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.623939257519567, 0.9962385283865978) /// Insterted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.25636409334684, 0.9998927895663301) // Insterted value 15.3, ideal Value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.71204723076981, 0.9944476523126585) // Insterted value 19.8, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.158278890920563, 0.9998280010329519) // Insterted value 17.1, ideal Value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.800155204020054, 0.9920116949502683) // Insterted value 22.0, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.06019368849428, 0.9997216766178331) // Insterted value 18.9, ideal Value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.888263177270296, 0.9889306562994271) // Insterted value 24.2, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 21.962108486068004, 0.9995738163209736) // Insterted value 20.7, ideal Value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the third round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 60, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 60, i + 60, cleanCurrentDt[i].clean)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.957887269092261) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -57.403937442481656) // Ideal value -60
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9895486270414817) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (90 + i))
    }

    // For even magnets, the correction factor should be 0.9
    // For odd magnets, the correction factor should be 1.1
    testCleanValueObject(cleanCurrentDt[0], 0, 1) // Insterted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 1.1415717568056558, 0.9997679857355194) // Insterted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 1.9290794185894466, 0.9955187077665935) // Insterted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 3.01125093443733, 0.9998258414328756) // Insterted value 2.7, ideal Value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.050035651163147, 0.9968645486769973) // Insterted value 4.4, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.880930112069005, 0.9998728917129609) // Insterted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.170991883736845, 0.9978870691511194) // Insterted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.750609289700678, 0.9999091365757754) // Insterted value 6.3, ideal Value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.291948116310548, 0.9985862691889595) // Insterted value 8.8, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.620288467332355, 0.9999345760213191) // Insterted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.412904348884247, 0.998962148790518) // Insterted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.489967644964029, 0.999949210049592) // Insterted value 9.9, ideal Value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.533860581457946, 0.9990147079557946) // Insterted value 13.2, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.359646822595703, 0.999953038660594) // Insterted value 11.7, ideal Value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.654816814031648, 0.9987439466847895) // Insterted value 15.4, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.22932600022738, 0.9999460618543253) // Insterted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.775773046605348, 0.9981498649775026) // Insterted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.099005177859052, 0.9999282796307858) // Insterted value 15.3, ideal Value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.896729279179045, 0.9972324628339337) // Insterted value 19.8, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 17.96868435549073, 0.9998996919899754) // Insterted value 17.1, ideal Value 19.0
    testCleanValueObject(cleanCurrentDt[20], 21.01768551175274, 0.9959917402540832) // Insterted value 22.0, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 19.838363533122397, 0.9998602989318942) // Insterted value 18.9, ideal Value 21.0
    testCleanValueObject(cleanCurrentDt[22], 23.138641744326442, 0.9944276972379508) // Insterted value 24.2, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 21.708042710754075, 0.9998101004565422) // Insterted value 20.7, ideal Value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the fourth round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 90, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 90, i + 90, cleanCurrentDt[i].clean)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.957809829703595) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -86.11100370977252) // Ideal value -90
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9867144408783546) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (120 + i))
    }

    // For even magnets, the correction factor should be 0.9
    // For odd magnets, the correction factor should be 1.1
    testCleanValueObject(cleanCurrentDt[0], 0.1155886428038686, 0.9995425222552492) // Insterted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.8190801125620698, 0.9999039166017718) // Insterted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.212262482426913, 0.9996669688940031) // Insterted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.712384000596724, 0.9999280748458409) // Insterted value 2.7, ideal Value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.3089363220499575, 0.9997671342671224) // Insterted value 4.4, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.605687888631379, 0.9999477345358038) // Insterted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.4056101616730015, 0.9998430183746072) // Insterted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.498991776666034, 0.9999628956716604) // Insterted value 6.3, ideal Value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.502284001296045, 0.9998946212164576) // Insterted value 8.8, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.392295664700686, 0.9999735582534107) // Insterted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.59895784091909, 0.9999219427926733) // Insterted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.285599552735341, 0.9999797222810549) // Insterted value 9.9, ideal Value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.695631680542133, 0.9999249831032546) // Insterted value 13.2, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.178903440769995, 0.9999813877545928) // Insterted value 11.7, ideal Value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.792305520165177, 0.9999037421482013) // Insterted value 15.4, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.072207328804652, 0.9999785546740244) // Insterted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.888979359788227, 0.9998582199275134) // Insterted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 15.965511216839305, 0.9999712230393498) // Insterted value 15.3, ideal Value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.98565319941127, 0.9997884164411912) // Insterted value 19.8, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 17.858815104873965, 0.9999593928505689) // Insterted value 17.1, ideal Value 19.0
    testCleanValueObject(cleanCurrentDt[20], 21.082327039034315, 0.9996943316892344) // Insterted value 22.0, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 19.752118992908617, 0.9999430641076819) // Insterted value 18.9, ideal Value 21.0
    testCleanValueObject(cleanCurrentDt[22], 23.17900087865736, 0.999575965671643) // Insterted value 24.2, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 21.645422880943272, 0.9999222368106885) // Insterted value 20.7, ideal Value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the fifth round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 120, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 120, i + 120, cleanCurrentDt[i].clean)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9466519440173279) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -113.72580511353459) // Ideal value -120
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9753434172347465) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (150 + i))
    }

    // For even magnets, the correction factor should be 0.9
    // For odd magnets, the correction factor should be 1.1
    testCleanValueObject(cleanCurrentDt[0], 0.05526615257820039, 0.9993236681430332) // Insterted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.8903829014648597, 0.999906725200024) // Insterted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.141242744129918, 0.9995068611532222) // Insterted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.7944635342940307, 0.9999303460609217) // Insterted value 2.7, ideal Value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.227219335681635, 0.9996544834863134) // Insterted value 4.4, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.6985441671232, 0.9999495114098002) // Insterted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.313195927233353, 0.9997665351423065) // Insterted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.602624799952371, 0.9999642212466595) // Insterted value 6.3, ideal Value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.39917251878507, 0.9998430161212017) // Insterted value 8.8, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.50670543278154, 0.9999744755714995) // Insterted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.485149110336787, 0.9998839264229992) // Insterted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.410786065610713, 0.9999802743843205) // Insterted value 9.9, ideal Value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.571125701888505, 0.9998892660476986) // Insterted value 13.2, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.314866698439882, 0.9999816176851222) // Insterted value 11.7, ideal Value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.657102293440223, 0.9998590349953) // Insterted value 15.4, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.218947331269055, 0.9999785054739045) // Insterted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.74307888499194, 0.9997932332658037) // Insterted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.123027964098224, 0.9999709377506678) // Insterted value 15.3, ideal Value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.829055476543658, 0.9996918608592094) // Insterted value 19.8, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.0271085969274, 0.9999589145154119) // Insterted value 17.1, ideal Value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.91503206809538, 0.9995549177755172) // Insterted value 22.0, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 19.931189229756566, 0.9999424357681367) // Insterted value 18.9, ideal Value 21.0
    testCleanValueObject(cleanCurrentDt[22], 23.00100865964709, 0.999382404014727) // Insterted value 24.2, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 21.835269862585736, 0.9999215015088424) // Insterted value 20.7, ideal Value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the fifth round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 150, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 150, i + 150, cleanCurrentDt[i].clean)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9520403164145858) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -142.86770487713758) // Ideal value -150
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.982721622708172) // Ideal value 1
  })

  /* eslint-disable complexity -- This simulates a complex function, not much we can do about it */
  test('Correct behaviour of the filter after exposing it to an updated filter with noisy linear regressor (2.5%), seven rounds, agressiveness 1.0, size two recoveries on a a simulated slope (y = x)', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 6,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 440,
      minimumTimeBetweenImpulses: 0.01,
      maximumTimeBetweenImpulses: 240
    }

    const baseRegressionFunction = createTSLinearSeries()

    // Complete dataset, which will be reused for each cycle. In essence y = x, where the six magnets get the offsets
    // +0.0125, +0.025, +0.0125, -0.0125, -0.025 and -0.0125 of the systematic noise pattern
    let testDataArray = []
    for (let i = 0; i < 220; i++) {
      testDataArray[i] = (i - 1) + fuzzing.systematicNoise.currentDt(i, 1)
    }

    let cleanCurrentDt = []
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, baseRegressionFunction)

    // Initialise the starting point
    cleanCurrentDt[0] = CECFilter.applyFilter(0, 0)

    // Inecting the datapoints.
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i, testDataArray[i], 1)
      CECFilter.recordRawDatapoint(i, i, testDataArray[i])
    }

    testRegressorSlopeEquals(baseRegressionFunction, 1) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, 0.012499999999988631) // Ideal value 0
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9999998850108894) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (240 + i))
    }

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the second round
    for (let i = 0; i < cleanCurrentDt.length; i++) {
      baseRegressionFunction.push(i + 240, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 240, i + 240, testDataArray[i])
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9999903951743105) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -239.99571433435156) // Ideal value -240
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9999999854449741) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (480 + i))
    }

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the third round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 480, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 480, i + 480, testDataArray[i])
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.999999341333612) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -479.99956567317366) // Ideal value -480
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9999999972392417) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (720 + i))
    }

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the fourth round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 720, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 720, i + 720, testDataArray[i])
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9999992428734846) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -719.999273618301) // Ideal value -720
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9999999999784527) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (960 + i))
    }

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the fifth round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 960, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 960, i + 960, testDataArray[i])
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9999999508895153) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -959.9999425918251) // Ideal value -960
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9999999998240785) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (1200 + i))
    }

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the fifth round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 1200, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 1200, i + 1200, testDataArray[i])
    }

    testRegressorSlopeEquals(baseRegressionFunction, 1.0000000011279797) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -1200.0000014543198) // Ideal value -1200
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9999999998239035) // Ideal value 1

    // Process the datapoints, filling the entire array
    for (let i = 0; i < Math.ceil(testDataArray.length / 2); i++) {
      CECFilter.processNextRawDatapoint()
    }

    // Filter the total series of raw datapoints
    cleanCurrentDt = []
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (1440 + i))
    }

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the fifth round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 1440, cleanCurrentDt[i].clean, cleanCurrentDt[i].goodnessOfFit)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9999999950826071) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -1439.999991840956) // Ideal value -1440
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9999999998239355) // Ideal value 1
  })

/* eslint-enable complexity */
})

/**
 * During a recovery only air drag acts on the flywheel, so 1/ω rises linearly in time at k/I = 6/5005 rad^-1 (dragfactor 120, inertia 0.1001 kg m^2),
 * and currentDt is exactly linear in the time of the impulse, with slope 1 - e^(-2π/5005) for 6 impulses per revolution (see TSLinearSeries.test.ts).
 * The filter cleans every impulse of a stroke chain of six strokes, as in the Flywheel. Only the impulses that lie entirely within a recovery are fed
 * to the drag calculation and recorded, and the filter learns from them before the next drive starts. The impulses of a magnet keep their noise
 * along the whole chain, so the systematic noise is the same cyclic error in every recovery.
 */
describe('Behaviour of the CECFilter on the recoveries of a stroke chain on the Theoretical_Model', () => {
  test('Recoveries_01: seven recoveries of a stroke chain, noisefree, agressiveness 1.0', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 6,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 440,
      minimumTimeBetweenImpulses: 0.002,
      maximumTimeBetweenImpulses: 0.02
    }

    const dragCalculation = createTSLinearSeries()
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, dragCalculation)

    const results = simulateRecoveriesOfStrokeChain(CECFilter, dragCalculation, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6), 6, fuzzing.noNoise), 6, cleanSimulatorRecovery.duration)

    testRecoverySlopeEquals(results, 0, 0.001254594017815189) // Theoretical value: 0.0012545940178151631, error: 2.1e-12%
    testRecoveryGoodnessOfFitEquals(results, 0, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 1, 0.0012545940178151273) // Theoretical value: 0.0012545940178151631, error: -2.9e-12%
    testRecoveryGoodnessOfFitEquals(results, 1, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 2, 0.0012545940178151638) // Theoretical value: 0.0012545940178151631, error: 5.2e-14%
    testRecoveryGoodnessOfFitEquals(results, 2, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 3, 0.0012545940178151321) // Theoretical value: 0.0012545940178151631, error: -2.5e-12%
    testRecoveryGoodnessOfFitEquals(results, 3, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 4, 0.0012545940178151915) // Theoretical value: 0.0012545940178151631, error: 2.3e-12%
    testRecoveryGoodnessOfFitEquals(results, 4, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 5, 0.0012545940178151408) // Theoretical value: 0.0012545940178151631, error: -1.8e-12%
    testRecoveryGoodnessOfFitEquals(results, 5, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 6, 0.001254594017815096) // Theoretical value: 0.0012545940178151631, error: -5.4e-12%
    testRecoveryGoodnessOfFitEquals(results, 6, 1) // Theoretical value: 1, error: 0%
  })

  test('Recoveries_02: seven recoveries of a stroke chain, with random noise (±0.25%), agressiveness 1.0', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 6,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 440,
      minimumTimeBetweenImpulses: 0.002,
      maximumTimeBetweenImpulses: 0.02
    }

    const dragCalculation = createTSLinearSeries()
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, dragCalculation)

    const results = simulateRecoveriesOfStrokeChain(CECFilter, dragCalculation, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6), 6, fuzzing.randomNoise), 6, cleanSimulatorRecovery.duration)

    testRecoverySlopeEquals(results, 0, 0.001254749736022028) // Theoretical value: 0.0012545940178151631, error: 0.012%
    testRecoveryGoodnessOfFitEquals(results, 0, 0.999734203980143) // Theoretical value: 1, error: -0.027%
    testRecoverySlopeEquals(results, 1, 0.0012542081013179366) // Theoretical value: 0.0012545940178151631, error: -0.031%
    testRecoveryGoodnessOfFitEquals(results, 1, 0.9997197098738136) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 2, 0.0012544557640199005) // Theoretical value: 0.0012545940178151631, error: -0.011%
    testRecoveryGoodnessOfFitEquals(results, 2, 0.9997173533365045) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 3, 0.0012545432712693567) // Theoretical value: 0.0012545940178151631, error: -0.0040%
    testRecoveryGoodnessOfFitEquals(results, 3, 0.999715433916117) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 4, 0.001255736713022027) // Theoretical value: 0.0012545940178151631, error: 0.091%
    testRecoveryGoodnessOfFitEquals(results, 4, 0.9997065129431016) // Theoretical value: 1, error: -0.029%
    testRecoverySlopeEquals(results, 5, 0.0012551848353028112) // Theoretical value: 0.0012545940178151631, error: 0.047%
    testRecoveryGoodnessOfFitEquals(results, 5, 0.9997164122536574) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 6, 0.0012536805759538112) // Theoretical value: 0.0012545940178151631, error: -0.073%
    testRecoveryGoodnessOfFitEquals(results, 6, 0.9997049264620793) // Theoretical value: 1, error: -0.030%
  })

  test('Recoveries_03: seven recoveries of a stroke chain, with systematic noise (±2.5%), agressiveness 1.0', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 6,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 440,
      minimumTimeBetweenImpulses: 0.002,
      maximumTimeBetweenImpulses: 0.02
    }

    const dragCalculation = createTSLinearSeries()
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, dragCalculation)

    const results = simulateRecoveriesOfStrokeChain(CECFilter, dragCalculation, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6), 6, fuzzing.systematicNoise), 6, cleanSimulatorRecovery.duration)

    testRecoverySlopeEquals(results, 0, 0.0012668751159444504) // Theoretical value: 0.0012545940178151631, error: 0.98%
    testRecoveryGoodnessOfFitEquals(results, 0, 0.9406485727223571) // Theoretical value: 1, error: -5.94%
    testRecoverySlopeEquals(results, 1, 0.00125476102720787) // Theoretical value: 0.0012545940178151631, error: 0.013%
    testRecoveryGoodnessOfFitEquals(results, 1, 0.9926113586724802) // Theoretical value: 1, error: -0.74%
    testRecoverySlopeEquals(results, 2, 0.001253889417373194) // Theoretical value: 0.0012545940178151631, error: -0.056%
    testRecoveryGoodnessOfFitEquals(results, 2, 0.9999334685375927) // Theoretical value: 1, error: -0.0067%
    testRecoverySlopeEquals(results, 3, 0.0012548377185380016) // Theoretical value: 0.0012545940178151631, error: 0.019%
    testRecoveryGoodnessOfFitEquals(results, 3, 0.9999978640314127) // Theoretical value: 1, error: -0.00021%
    testRecoverySlopeEquals(results, 4, 0.0012546822820107622) // Theoretical value: 0.0012545940178151631, error: 0.0070%
    testRecoveryGoodnessOfFitEquals(results, 4, 0.9999992467430886) // Theoretical value: 1, error: -0.000075%
    testRecoverySlopeEquals(results, 5, 0.0012545988517261876) // Theoretical value: 0.0012545940178151631, error: 0.00039%
    testRecoveryGoodnessOfFitEquals(results, 5, 0.9999999997359149) // Theoretical value: 1, error: -2.6e-8%
    testRecoverySlopeEquals(results, 6, 0.001254593219283001) // Theoretical value: 0.0012545940178151631, error: -0.000064%
    testRecoveryGoodnessOfFitEquals(results, 6, 0.9999999999906142) // Theoretical value: 1, error: -9.4e-10%
  })

  test('Recoveries_04: seven recoveries of a stroke chain, with systematic (±2.5%) and random (±0.25%) noise, agressiveness 1.0', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 6,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 440,
      minimumTimeBetweenImpulses: 0.002,
      maximumTimeBetweenImpulses: 0.02
    }

    const dragCalculation = createTSLinearSeries()
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, dragCalculation)

    const results = simulateRecoveriesOfStrokeChain(CECFilter, dragCalculation, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6), 6, fuzzing.systematicPlusRandomNoise), 6, cleanSimulatorRecovery.duration)

    testRecoverySlopeEquals(results, 0, 0.0012544605301355429) // Theoretical value: 0.0012545940178151631, error: -0.011%
    testRecoveryGoodnessOfFitEquals(results, 0, 0.9476601209692764) // Theoretical value: 1, error: -5.23%
    testRecoverySlopeEquals(results, 1, 0.001254603007608007) // Theoretical value: 0.0012545940178151631, error: 0.00072%
    testRecoveryGoodnessOfFitEquals(results, 1, 0.9948964284636601) // Theoretical value: 1, error: -0.51%
    testRecoverySlopeEquals(results, 2, 0.0012539892060234319) // Theoretical value: 0.0012545940178151631, error: -0.048%
    testRecoveryGoodnessOfFitEquals(results, 2, 0.9996642785052327) // Theoretical value: 1, error: -0.034%
    testRecoverySlopeEquals(results, 3, 0.001254667114870335) // Theoretical value: 0.0012545940178151631, error: 0.0058%
    testRecoveryGoodnessOfFitEquals(results, 3, 0.9997110941115424) // Theoretical value: 1, error: -0.029%
    testRecoverySlopeEquals(results, 4, 0.0012557208907276508) // Theoretical value: 0.0012545940178151631, error: 0.090%
    testRecoveryGoodnessOfFitEquals(results, 4, 0.9997066955732004) // Theoretical value: 1, error: -0.029%
    testRecoverySlopeEquals(results, 5, 0.001255177166522748) // Theoretical value: 0.0012545940178151631, error: 0.046%
    testRecoveryGoodnessOfFitEquals(results, 5, 0.9997164144096611) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 6, 0.001253683284546865) // Theoretical value: 0.0012545940178151631, error: -0.073%
    testRecoveryGoodnessOfFitEquals(results, 6, 0.9997049387718292) // Theoretical value: 1, error: -0.030%
  })
})

/**
 * The chain ends in the dwell, a spin-down of 30 seconds in which currentDt grows to 46 ms. The domain of the filter is widened to 50 ms,
 * so the filter cleans the entire dwell. It has only learned within the currentDt of the recoveries, 8 to 11 ms, before it reaches the dwell
 */
describe('Behaviour of the CECFilter on a stroke chain ending in the dwell on the Theoretical_Model', () => {
  test('Dwell_01: six recoveries of a stroke chain and the dwell, noisefree, agressiveness 1.0', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 6,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 440,
      minimumTimeBetweenImpulses: 0.002,
      maximumTimeBetweenImpulses: 0.05
    }

    const dragCalculation = createTSLinearSeries()
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, dragCalculation)

    const results = simulateRecoveriesOfStrokeChain(CECFilter, dragCalculation, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.noNoise), 6, cleanSimulatorDwell.duration)

    testRecoverySlopeEquals(results, 0, 0.001254594017815189) // Theoretical value: 0.0012545940178151631, error: 2.1e-12%
    testRecoveryGoodnessOfFitEquals(results, 0, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 1, 0.0012545940178151267) // Theoretical value: 0.0012545940178151631, error: -2.9e-12%
    testRecoveryGoodnessOfFitEquals(results, 1, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 2, 0.0012545940178151603) // Theoretical value: 0.0012545940178151631, error: -2.2e-13%
    testRecoveryGoodnessOfFitEquals(results, 2, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 3, 0.001254594017815137) // Theoretical value: 0.0012545940178151631, error: -2.1e-12%
    testRecoveryGoodnessOfFitEquals(results, 3, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 4, 0.001254594017815181) // Theoretical value: 0.0012545940178151631, error: 1.4e-12%
    testRecoveryGoodnessOfFitEquals(results, 4, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 5, 0.0012545940178151516) // Theoretical value: 0.0012545940178151631, error: -9.2e-13%
    testRecoveryGoodnessOfFitEquals(results, 5, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 6, 0.0012545940178151618) // Theoretical value: 0.0012545940178151631, error: -1.0e-13%
    testRecoveryGoodnessOfFitEquals(results, 6, 1) // Theoretical value: 1, error: 0%
  }, 60000) // Timeout in ms

  test('Dwell_02: six recoveries of a stroke chain and the dwell, with random noise (±0.25%), agressiveness 1.0', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 6,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 440,
      minimumTimeBetweenImpulses: 0.002,
      maximumTimeBetweenImpulses: 0.05
    }

    const dragCalculation = createTSLinearSeries()
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, dragCalculation)

    const results = simulateRecoveriesOfStrokeChain(CECFilter, dragCalculation, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.randomNoise), 6, cleanSimulatorDwell.duration)

    testRecoverySlopeEquals(results, 0, 0.001254749736022028) // Theoretical value: 0.0012545940178151631, error: 0.012%
    testRecoveryGoodnessOfFitEquals(results, 0, 0.999734203980143) // Theoretical value: 1, error: -0.027%
    testRecoverySlopeEquals(results, 1, 0.0012542313314040864) // Theoretical value: 0.0012545940178151631, error: -0.029%
    testRecoveryGoodnessOfFitEquals(results, 1, 0.9997178414373497) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 2, 0.001254464633676462) // Theoretical value: 0.0012545940178151631, error: -0.010%
    testRecoveryGoodnessOfFitEquals(results, 2, 0.9997174475310227) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 3, 0.001254540415133115) // Theoretical value: 0.0012545940178151631, error: -0.0043%
    testRecoveryGoodnessOfFitEquals(results, 3, 0.9997154265073249) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 4, 0.0012557371200912558) // Theoretical value: 0.0012545940178151631, error: 0.091%
    testRecoveryGoodnessOfFitEquals(results, 4, 0.9997065148713333) // Theoretical value: 1, error: -0.029%
    testRecoverySlopeEquals(results, 5, 0.0012551845516352103) // Theoretical value: 0.0012545940178151631, error: 0.047%
    testRecoveryGoodnessOfFitEquals(results, 5, 0.99971641203814) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 6, 0.0012546591868476196) // Theoretical value: 0.0012545940178151631, error: 0.0052%
    testRecoveryGoodnessOfFitEquals(results, 6, 0.9999788954476275) // Theoretical value: 1, error: -0.0021%
  }, 60000) // Timeout in ms

  test('Dwell_03: six recoveries of a stroke chain and the dwell, with systematic noise (±2.5%), agressiveness 1.0', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 6,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 440,
      minimumTimeBetweenImpulses: 0.002,
      maximumTimeBetweenImpulses: 0.05
    }

    const dragCalculation = createTSLinearSeries()
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, dragCalculation)

    const results = simulateRecoveriesOfStrokeChain(CECFilter, dragCalculation, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.systematicNoise), 6, cleanSimulatorDwell.duration)

    testRecoverySlopeEquals(results, 0, 0.0012668751159444504) // Theoretical value: 0.0012545940178151631, error: 0.98%
    testRecoveryGoodnessOfFitEquals(results, 0, 0.9406485727223571) // Theoretical value: 1, error: -5.94%
    testRecoverySlopeEquals(results, 1, 0.001261528328683794) // Theoretical value: 0.0012545940178151631, error: 0.55%
    testRecoveryGoodnessOfFitEquals(results, 1, 0.9934861535150249) // Theoretical value: 1, error: -0.65%
    testRecoverySlopeEquals(results, 2, 0.001252773347324838) // Theoretical value: 0.0012545940178151631, error: -0.15%
    testRecoveryGoodnessOfFitEquals(results, 2, 0.9998261197883767) // Theoretical value: 1, error: -0.017%
    testRecoverySlopeEquals(results, 3, 0.0012548736745610861) // Theoretical value: 0.0012545940178151631, error: 0.022%
    testRecoveryGoodnessOfFitEquals(results, 3, 0.9999974497942304) // Theoretical value: 1, error: -0.00026%
    testRecoverySlopeEquals(results, 4, 0.0012546208180080364) // Theoretical value: 0.0012545940178151631, error: 0.0021%
    testRecoveryGoodnessOfFitEquals(results, 4, 0.999999686326766) // Theoretical value: 1, error: -0.000031%
    testRecoverySlopeEquals(results, 5, 0.0012546131121657378) // Theoretical value: 0.0012545940178151631, error: 0.0015%
    testRecoveryGoodnessOfFitEquals(results, 5, 0.9999999971993209) // Theoretical value: 1, error: -2.8e-7%
    testRecoverySlopeEquals(results, 6, 0.001254592375217817) // Theoretical value: 0.0012545940178151631, error: -0.00013%
    testRecoveryGoodnessOfFitEquals(results, 6, 0.9999999999843328) // Theoretical value: 1, error: -1.6e-9%
  }, 60000) // Timeout in ms

  test('Dwell_04: six recoveries of a stroke chain and the dwell, with systematic (±2.5%) and random (±0.25%) noise, agressiveness 1.0', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 6,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 440,
      minimumTimeBetweenImpulses: 0.002,
      maximumTimeBetweenImpulses: 0.05
    }

    const dragCalculation = createTSLinearSeries()
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, dragCalculation)

    const results = simulateRecoveriesOfStrokeChain(CECFilter, dragCalculation, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.systematicPlusRandomNoise), 6, cleanSimulatorDwell.duration)

    testRecoverySlopeEquals(results, 0, 0.0012544605301355429) // Theoretical value: 0.0012545940178151631, error: -0.011%
    testRecoveryGoodnessOfFitEquals(results, 0, 0.9476601209692764) // Theoretical value: 1, error: -5.23%
    testRecoverySlopeEquals(results, 1, 0.001254986047915567) // Theoretical value: 0.0012545940178151631, error: 0.031%
    testRecoveryGoodnessOfFitEquals(results, 1, 0.9943917256494028) // Theoretical value: 1, error: -0.56%
    testRecoverySlopeEquals(results, 2, 0.0012538577856843196) // Theoretical value: 0.0012545940178151631, error: -0.059%
    testRecoveryGoodnessOfFitEquals(results, 2, 0.9995750179020177) // Theoretical value: 1, error: -0.042%
    testRecoverySlopeEquals(results, 3, 0.001254660902889001) // Theoretical value: 0.0012545940178151631, error: 0.0053%
    testRecoveryGoodnessOfFitEquals(results, 3, 0.9997109186164019) // Theoretical value: 1, error: -0.029%
    testRecoverySlopeEquals(results, 4, 0.0012557205813495584) // Theoretical value: 0.0012545940178151631, error: 0.090%
    testRecoveryGoodnessOfFitEquals(results, 4, 0.9997066566257784) // Theoretical value: 1, error: -0.029%
    testRecoverySlopeEquals(results, 5, 0.0012551759997723238) // Theoretical value: 0.0012545940178151631, error: 0.046%
    testRecoveryGoodnessOfFitEquals(results, 5, 0.9997164307450538) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 6, 0.0012546603184239175) // Theoretical value: 0.0012545940178151631, error: 0.0053%
    testRecoveryGoodnessOfFitEquals(results, 6, 0.9999789029359499) // Theoretical value: 1, error: -0.0021%
  }, 60000) // Timeout in ms
})

/**
 * @description The filter moves time between the intervals of a rotation, but over a rotation it should neither add nor remove any. A small deviation per
 * rotation adds up over a session, so these tests sum the currentDt over 200 strokes. The raw sums show what the noise itself does to the time, the
 * clean sums what the filter does on top of that. The last stroke shows the rate of the settled filter, apart from what happened while it learned.
 * The ends of the recoveries don't fall on whole rotations, so with systematic noise a raw sum also holds part of a rotation's deviation
 */
describe('Time neutrality of the CECFilter over 200 strokes of a stroke chain on the Theoretical_Model', () => {
  test('TimeNeutrality_01: 200 strokes of a stroke chain, noisefree, agressiveness 1.0', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 6,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 440,
      minimumTimeBetweenImpulses: 0.002,
      maximumTimeBetweenImpulses: 0.02
    }

    const dragCalculation = createTSLinearSeries()
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, dragCalculation)

    const results = simulateRecoveriesOfStrokeChain(CECFilter, dragCalculation, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.noNoise), 200, cleanSimulatorRecovery.duration)

    testRawTimeEquals(results, 0, 2.20136431481688) // Theoretical value: 2.20136431481688, error: 0%
    testCleanTimeEquals(results, 0, 2.20136431481688) // Theoretical value: 2.20136431481688, error: 0%
    testRawTimeEquals(results, 10, 31.548484649645527) // Theoretical value: 31.548484649645527, error: 0%
    testCleanTimeEquals(results, 10, 31.548484649645527) // Theoretical value: 31.548484649645527, error: 0%
    testRawTimeEquals(results, 100, 295.73697356111404) // Theoretical value: 295.73697356111404, error: 0%
    testCleanTimeEquals(results, 100, 295.73697356111404) // Theoretical value: 295.73697356111404, error: 0%
    testRawTimeEquals(results, 200, 589.2725838035178) // Theoretical value: 589.2725838035178, error: 0%
    testCleanTimeEquals(results, 200, 589.2725838035178) // Theoretical value: 589.2725838035178, error: 0%
    testRawCycleTimeEquals(results, 200, 2.9293444327645375) // Theoretical value: 2.9293444327645375, error: 0%
    testCleanCycleTimeEquals(results, 200, 2.9293444327645375) // Theoretical value: 2.9293444327645375, error: 0%
  }, 300000) // Timeout in ms

  test('TimeNeutrality_02: 200 strokes of a stroke chain, with random noise (±0.25%), agressiveness 1.0', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 6,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 440,
      minimumTimeBetweenImpulses: 0.002,
      maximumTimeBetweenImpulses: 0.02
    }

    const dragCalculation = createTSLinearSeries()
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, dragCalculation)

    const results = simulateRecoveriesOfStrokeChain(CECFilter, dragCalculation, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.randomNoise), 200, cleanSimulatorRecovery.duration)

    testRawTimeEquals(results, 0, 2.2013737507512503) // Theoretical value: 2.20136431481688, error: 0.00043%
    testCleanTimeEquals(results, 0, 2.2013737507512503) // Theoretical value: 2.20136431481688, error: 0.00043%
    testRawTimeEquals(results, 10, 31.548437045704407) // Theoretical value: 31.548484649645527, error: -0.00015%
    testCleanTimeEquals(results, 10, 31.548431178284773) // Theoretical value: 31.548484649645527, error: -0.00017%
    testRawTimeEquals(results, 100, 295.7363360206637) // Theoretical value: 295.73697356111404, error: -0.00022%
    testCleanTimeEquals(results, 100, 295.73639109147433) // Theoretical value: 295.73697356111404, error: -0.00020%
    testRawTimeEquals(results, 200, 589.2713533448785) // Theoretical value: 589.2725838035178, error: -0.00021%
    testCleanTimeEquals(results, 200, 589.2713517795488) // Theoretical value: 589.2725838035178, error: -0.00021%
    testRawCycleTimeEquals(results, 200, 2.929372605099161) // Theoretical value: 2.9293444327645375, error: 0.00096%
    testCleanCycleTimeEquals(results, 200, 2.9293673930709474) // Theoretical value: 2.9293444327645375, error: 0.00078%
  }, 300000) // Timeout in ms

  test('TimeNeutrality_03: 200 strokes of a stroke chain, with systematic noise (±2.5%), agressiveness 1.0', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 6,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 440,
      minimumTimeBetweenImpulses: 0.002,
      maximumTimeBetweenImpulses: 0.02
    }

    const dragCalculation = createTSLinearSeries()
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, dragCalculation)

    const results = simulateRecoveriesOfStrokeChain(CECFilter, dragCalculation, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.systematicNoise), 200, cleanSimulatorRecovery.duration)

    testRawTimeEquals(results, 0, 2.201832157956495) // Theoretical value: 2.20136431481688, error: 0.021%
    testCleanTimeEquals(results, 0, 2.201832157956495) // Theoretical value: 2.20136431481688, error: 0.021%
    testRawTimeEquals(results, 10, 31.548817945117776) // Theoretical value: 31.548484649645527, error: 0.0011%
    testCleanTimeEquals(results, 10, 31.548590017950936) // Theoretical value: 31.548484649645527, error: 0.00033%
    testRawTimeEquals(results, 100, 295.7370386822313) // Theoretical value: 295.73697356111404, error: 0.000022%
    testCleanTimeEquals(results, 100, 295.7370789294163) // Theoretical value: 295.73697356111404, error: 0.000036%
    testRawTimeEquals(results, 200, 589.2726486453561) // Theoretical value: 589.2725838035178, error: 0.000011%
    testCleanTimeEquals(results, 200, 589.2726891718202) // Theoretical value: 589.2725838035178, error: 0.000018%
    testRawCycleTimeEquals(results, 200, 2.9294786037429503) // Theoretical value: 2.9293444327645375, error: 0.0046%
    testCleanCycleTimeEquals(results, 200, 2.9293444327645375) // Theoretical value: 2.9293444327645375, error: 0%
  }, 300000) // Timeout in ms

  test('TimeNeutrality_04: 200 strokes of a stroke chain, with systematic (±2.5%) and random (±0.25%) noise, agressiveness 1.0', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 6,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 1.0,
      systematicErrorNumberOfDatapoints: 440,
      minimumTimeBetweenImpulses: 0.002,
      maximumTimeBetweenImpulses: 0.02
    }

    const dragCalculation = createTSLinearSeries()
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, dragCalculation)

    const results = simulateRecoveriesOfStrokeChain(CECFilter, dragCalculation, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.systematicPlusRandomNoise), 200, cleanSimulatorRecovery.duration)

    testRawTimeEquals(results, 0, 2.20184442607488) // Theoretical value: 2.20136431481688, error: 0.022%
    testCleanTimeEquals(results, 0, 2.20184442607488) // Theoretical value: 2.20136431481688, error: 0.022%
    testRawTimeEquals(results, 10, 31.548771645572067) // Theoretical value: 31.548484649645527, error: 0.00091%
    testCleanTimeEquals(results, 10, 31.54854776389049) // Theoretical value: 31.548484649645527, error: 0.00020%
    testRawTimeEquals(results, 100, 295.736398832193) // Theoretical value: 295.73697356111404, error: -0.00019%
    testCleanTimeEquals(results, 100, 295.7365139123083) // Theoretical value: 295.73697356111404, error: -0.00016%
    testRawTimeEquals(results, 200, 589.2714197212907) // Theoretical value: 589.2725838035178, error: -0.00020%
    testCleanTimeEquals(results, 200, 589.2714644206106) // Theoretical value: 589.2725838035178, error: -0.00019%
    testRawCycleTimeEquals(results, 200, 2.929507376082938) // Theoretical value: 2.9293444327645375, error: 0.0056%
    testCleanCycleTimeEquals(results, 200, 2.929367682723182) // Theoretical value: 2.9293444327645375, error: 0.00079%
  }, 300000) // Timeout in ms

  test('TimeNeutrality_05: 200 strokes of a stroke chain, with systematic noise (±2.5%), agressiveness 0.975', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 6,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 0.975,
      systematicErrorNumberOfDatapoints: 440,
      minimumTimeBetweenImpulses: 0.002,
      maximumTimeBetweenImpulses: 0.02
    }

    const dragCalculation = createTSLinearSeries()
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, dragCalculation)

    const results = simulateRecoveriesOfStrokeChain(CECFilter, dragCalculation, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.systematicNoise), 200, cleanSimulatorRecovery.duration)

    testRawTimeEquals(results, 0, 2.201832157956495) // Theoretical value: 2.20136431481688, error: 0.021%
    testCleanTimeEquals(results, 0, 2.201832157956495) // Theoretical value: 2.20136431481688, error: 0.021%
    testRawTimeEquals(results, 10, 31.548817945117776) // Theoretical value: 31.548484649645527, error: 0.0011%
    testCleanTimeEquals(results, 10, 31.54859538141254) // Theoretical value: 31.548484649645527, error: 0.00035%
    testRawTimeEquals(results, 100, 295.7370386822313) // Theoretical value: 295.73697356111404, error: 0.000022%
    testCleanTimeEquals(results, 100, 295.7370762822724) // Theoretical value: 295.73697356111404, error: 0.000035%
    testRawTimeEquals(results, 200, 589.2726486453561) // Theoretical value: 589.2725838035178, error: 0.000011%
    testCleanTimeEquals(results, 200, 589.2726843875918) // Theoretical value: 589.2725838035178, error: 0.000017%
    testRawCycleTimeEquals(results, 200, 2.9294786037429503) // Theoretical value: 2.9293444327645375, error: 0.0046%
    testCleanCycleTimeEquals(results, 200, 2.9293477814375137) // Theoretical value: 2.9293444327645375, error: 0.00011%
  }, 300000) // Timeout in ms

  test('TimeNeutrality_06: 200 strokes of a stroke chain, with systematic noise (±2.5%), agressiveness 0.5', () => {
    const baseRowerConfig = {
      numOfImpulsesPerRevolution: 6,
      flankLength: 2,
      autoAdjustDragFactor: true,
      systematicErrorAgressiveness: 0.5,
      systematicErrorNumberOfDatapoints: 440,
      minimumTimeBetweenImpulses: 0.002,
      maximumTimeBetweenImpulses: 0.02
    }

    const dragCalculation = createTSLinearSeries()
    const CECFilter = createCyclicErrorFilter(baseRowerConfig, dragCalculation)

    const results = simulateRecoveriesOfStrokeChain(CECFilter, dragCalculation, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.systematicNoise), 200, cleanSimulatorRecovery.duration)

    testRawTimeEquals(results, 0, 2.201832157956495) // Theoretical value: 2.20136431481688, error: 0.021%
    testCleanTimeEquals(results, 0, 2.201832157956495) // Theoretical value: 2.20136431481688, error: 0.021%
    testRawTimeEquals(results, 10, 31.548817945117776) // Theoretical value: 31.548484649645527, error: 0.0011%
    testCleanTimeEquals(results, 10, 31.54869727568004) // Theoretical value: 31.548484649645527, error: 0.00067%
    testRawTimeEquals(results, 100, 295.7370386822313) // Theoretical value: 295.73697356111404, error: 0.000022%
    testCleanTimeEquals(results, 100, 295.7370035409625) // Theoretical value: 295.73697356111404, error: 0.000010%
    testRawTimeEquals(results, 200, 589.2726486453561) // Theoretical value: 589.2725838035178, error: 0.000011%
    testCleanTimeEquals(results, 200, 589.2725520184881) // Theoretical value: 589.2725838035178, error: -0.0000054%
    testRawCycleTimeEquals(results, 200, 2.9294786037429503) // Theoretical value: 2.9293444327645375, error: 0.0046%
    testCleanCycleTimeEquals(results, 200, 2.9294114885542513) // Theoretical value: 2.9293444327645375, error: 0.0023%
  }, 300000) // Timeout in ms
})

function simulateRecoveriesOfStrokeChain (CECFilter, dragCalculation, stream: Readonly<impulseStream>, numberOfStrokes: Readonly<number>, finalRecoveryDuration: Readonly<number>) {
  const results = { slope: [], goodnessOfFit: [], rawTime: [], cleanTime: [] }
  let totalRawTime = 0
  let totalTimeSpinning = 0
  let recovery = 0
  let recordedDatapoints = 0
  let i = 0
  while (i < stream.currentDt.length && recovery <= numberOfStrokes) {
    const recoveryStart = recovery * (cleanSimulatorRecovery.duration + 63 / 86)
    const recoveryEnd = recoveryStart + (recovery < numberOfStrokes ? cleanSimulatorRecovery.duration : finalRecoveryDuration)
    const previousImpulseTime = (i > 0 ? stream.time[i - 1] : 0)
    const cleanedCurrentDt = CECFilter.applyFilter(stream.currentDt[i], i)
    totalRawTime += cleanedCurrentDt.raw
    totalTimeSpinning += cleanedCurrentDt.clean
    // Only an impulse that lies entirely within the recovery follows the drag line, its predecessor may still lie in the drive
    if (previousImpulseTime >= recoveryStart && stream.time[i] <= recoveryEnd) {
      dragCalculation.push(totalTimeSpinning, cleanedCurrentDt.clean, cleanedCurrentDt.goodnessOfFit)
      CECFilter.recordRawDatapoint(i, totalTimeSpinning, cleanedCurrentDt.raw)
      recordedDatapoints++
    }
    // At the end of the recovery the drag calculation is complete, and the filter learns from it before the next drive starts
    if (i === stream.currentDt.length - 1 || stream.time[i + 1] > recoveryEnd) {
      results.slope.push(dragCalculation.slope())
      results.goodnessOfFit.push(dragCalculation.goodnessOfFit())
      results.rawTime.push(totalRawTime)
      results.cleanTime.push(totalTimeSpinning)
      for (let j = 0; j < Math.ceil(recordedDatapoints / 2); j++) {
        CECFilter.processNextRawDatapoint()
      }
      CECFilter.clearDatapointBuffer()
      dragCalculation.reset()
      recordedDatapoints = 0
      recovery++
    }
    i++
  }
  return results
}

function testCleanValueObject (object, expectedValue, expectedGoodnessOfFit) {
  assert.strictEqual(object.clean, expectedValue, `Expected cleaned currentDt  value to be ${expectedValue}, encountered ${object.clean}`)
  assert.strictEqual(object.goodnessOfFit, expectedGoodnessOfFit, `Expected goodnessOfFit to be ${expectedGoodnessOfFit}, encountered ${object.goodnessOfFit}`)
}

function testCleanValueEquals (object, expectedValue) {
  assert.strictEqual(object.clean, expectedValue, `Expected cleaned currentDt  value to be ${expectedValue}, encountered ${object.clean}`)
}

function testGoodnessOfFitEquals (object, expectedValue) {
  assert.strictEqual(object.goodnessOfFit, expectedValue, `Expected goodnessOfFit to be ${expectedValue}, encountered ${object.goodnessOfFit}`)
}

function testRawValueAtBeginEquals (object, expectedValue) {
  assert.strictEqual(object.raw, expectedValue, `Expected raw value atSeriesBegin() to be ${expectedValue}, encountered ${object.raw}`)
}

function testCleanValueAtBeginEquals (object, expectedValue) {
  assert.strictEqual(object.clean, expectedValue, `Expected clean value atSeriesBegin() to be ${expectedValue}, encountered ${object.clean}`)
}

function testGoodnessOfFitAtBeginEquals (object, expectedValue) {
  assert.strictEqual(object.goodnessOfFit, expectedValue, `Expected goodnessOfFit atSeriesBegin() to be ${expectedValue}, encountered ${object.goodnessOfFit}`)
}

function testRegressorSlopeEquals (series, expectedValue) {
  assert.strictEqual(series.slope(), expectedValue, `Expected regression slope to be ${expectedValue}, encountered a ${series.slope()}`)
}

function testRegressorInterceptEquals (series, expectedValue) {
  assert.strictEqual(series.intercept(), expectedValue, `Expected regression intercept to be ${expectedValue}, encountered ${series.intercept()}`)
}

function testRegressorGoodnessOfFitEquals (series, expectedValue) {
  assert.strictEqual(series.goodnessOfFit(), expectedValue, `Expected regression goodnessOfFit to be ${expectedValue}, encountered ${series.goodnessOfFit()}`)
}

function testRecoverySlopeEquals (results, recovery, expectedValue) {
  assert.strictEqual(results.slope[recovery], expectedValue, `Expected regression slope of recovery ${recovery} to be ${expectedValue}, encountered ${results.slope[recovery]}`)
}

function testRecoveryGoodnessOfFitEquals (results, recovery, expectedValue) {
  assert.strictEqual(results.goodnessOfFit[recovery], expectedValue, `Expected regression goodnessOfFit of recovery ${recovery} to be ${expectedValue}, encountered ${results.goodnessOfFit[recovery]}`)
}

function testRawTimeEquals (results, recovery, expectedValue) {
  assert.strictEqual(results.rawTime[recovery], expectedValue, `Expected the raw currentDt summed up to the end of recovery ${recovery} to be ${expectedValue}, encountered ${results.rawTime[recovery]}`)
}

function testCleanTimeEquals (results, recovery, expectedValue) {
  assert.strictEqual(results.cleanTime[recovery], expectedValue, `Expected the clean currentDt summed up to the end of recovery ${recovery} to be ${expectedValue}, encountered ${results.cleanTime[recovery]}`)
}

function testRawCycleTimeEquals (results, recovery, expectedValue) {
  const rawCycleTime = results.rawTime[recovery] - results.rawTime[recovery - 1]
  assert.strictEqual(rawCycleTime, expectedValue, `Expected the raw currentDt summed from the end of recovery ${recovery - 1} to the end of recovery ${recovery} to be ${expectedValue}, encountered ${rawCycleTime}`)
}

function testCleanCycleTimeEquals (results, recovery, expectedValue) {
  const cleanCycleTime = results.cleanTime[recovery] - results.cleanTime[recovery - 1]
  assert.strictEqual(cleanCycleTime, expectedValue, `Expected the clean currentDt summed from the end of recovery ${recovery - 1} to the end of recovery ${recovery} to be ${expectedValue}, encountered ${cleanCycleTime}`)
}
