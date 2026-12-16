/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file This tests all functions of the CyclicErrorCorrection filter
 *
 * The tests, in order of appearance:
 * - Initialisation: The filter directly after initialisation, without filter updates, including the domain filter and the sync with the flank
 * - Updating: The filter learning new data, at aggressiveness 1.0 and 1.1
 * - Feedback loop: The filter feeding its linear regressor, with a 10 % distortion over three rounds, a 2.5 % distortion over six rounds, a 10 %
 *   distortion over five rounds, and a 2.5 % distortion over six rounds on a simulated slope (y = x), all at aggressiveness 1.0
 * - Input_01: Invalid values and positions, which return undefined and leave the flank unchanged
 * - Config_01 to _04: Switched off filters, the cap on the aggressiveness, the minimum of 5 datapoints per magnet and the domain fit without a
 *   minimum time between impulses
 * - Training_01 to _13: A trained filter, and which datapoints of a recovery are trained: not before the start position, not outside the domain,
 *   not while the drag regressor isn't reliable, not without weight, only the middle 80 % but including the datapoint where the cursors meet, not
 *   after a flush or clear, a new buffer after a clear, not without a drag line that has a finite slope above 0, and not at a position
 *   that isn't a whole number
 * - Reset_01 to _03: A reset, a reset of the filter configuration only, and learning after a reset
 * - Reliability_01 to _04: The goodness of fit of a clean value before and after the measured regressions of all magnets are significant, and its floor
 * - Clean_01: A correction below 0, which is replaced by the raw value
 * - STRESS_01 to _03: 10,000 recoveries of 100 datapoints on 6 magnets: no drift of the running sums, recoveries with a drag line without a slope or
 *   flat and invalid positions, and 1,000,000 values cleaned and recorded as in the Flywheel
 * - Recoveries_01 to _04: Seven recoveries of a stroke chain on the Theoretical_Model, with clean data, random, systematic, and random and
 *   systematic noise
 * - Dwell_01 to _04: Six recoveries of a stroke chain and the dwell, with the same four noise variants
 * - TimeNeutrality_01 to _06: The summed raw and clean currentDt over 200 strokes of a stroke chain, after recoveries 0, 10, 100 and 200 and over
 *   the last stroke, with the four noise variants at aggressiveness 1.0, and with systematic noise at aggressiveness 0.975 and 0.5
 *
 * Test coverage:
 *  - Statement coverage: 99.45%
 *  - Branch coverge: 96.51%
 *  - Function coverage: 100%
 *  - Line coverage: 99.42%
 */
// @vitest-environment node
import { test, assert, describe } from 'vitest'
import { cleanSimulatorDrive, cleanSimulatorDwell, cleanSimulatorRecovery, createImpulseStream, createStrokeChain, fuzzing } from './BasicCurves.ts'
import { createCyclicErrorFilter } from './CyclicErrorFilter.ts'
import { createTSLinearSeries } from './TSLinearSeries.ts'
import type { impulseStream } from './BasicCurves.ts'
import type { CECFilteredValue, CyclicErrorFilter } from './CyclicErrorFilter.ts'
import type { TSLinearSeries } from './TSLinearSeries.ts'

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

describe('Behaviour of updating the CECFilter', () => {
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
    // - the even datapoints are multiplied by 1.1 (so correction factor should become 1/1.1 = 0.9)
    // - the odd datapoints are multiplied by 0.9 (so correction factor should become 1/0.9 = 1.1)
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
    // The even datapoints are multiplied by 1.1 (so correction factor should become 1/1.1 = 0.9)
    // the odd datapoints are multiplied by 0.9 (so correction factor is 1/0.9 = 1.1)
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
    testCleanValueObject(cleanCurrentDt[0], +0, 1) // Inserted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 1.000000000000006, 1) // Inserted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 1.9999999999999953, 1) // Inserted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 3.000000000000005, 1) // Inserted value 2.7, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 3.9999999999999964, 1) // Inserted value 4.4, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 5.0000000000000036, 1) // Inserted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 5.9999999999999964, 1) // Inserted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 7.000000000000003, 1) // Inserted value 6.3, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 7.999999999999997, 1) // Inserted value 8.8, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 9, 1) // Inserted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 9.999999999999996, 1) // Inserted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 11, 1) // Inserted value 9.9, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 11.999999999999996, 1) // Inserted value 13.2, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.999999999999996, 1) // Inserted value 11.7, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 13.999999999999998, 1) // Inserted value 15.4, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.999999999999996, 1) // Inserted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.000000000000004, 1) // Inserted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.999999999999996, 1) // Inserted value 15.3, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.000000000000004, 1) // Inserted value 19.8, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.999999999999996, 1) // Inserted value 17.1, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.000000000000004, 1) // Inserted value 22.0, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.999999999999993, 1) // Inserted value 18.9, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.000000000000004, 1) // Inserted value 24.2, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 22.999999999999993, 1) // Inserted value 20.7, ideal value 23.0

    baseRegressionFunction.reset()

    // Here we feed the cleaned data into the regression function to see the result
    for (let i = 0; i < cleanCurrentDt.length; i++) {
      baseRegressionFunction.push(i + 30, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 1) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -30) // Ideal value -30
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 1) // Ideal value 1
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
    // - the even datapoints are multiplied by 1.1 (so correction factor should become 1/1.1 = 0.9)
    // - the odd datapoints are multiplied by 0.9 (so correction factor should become 1/0.9 = 1.1)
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
    // The even datapoints are multiplied by 1.1 (so correction factor should become 1/1.1 = 0.9)
    // the odd datapoints are multiplied by 0.9 (so correction factor is 1/0.9 = 1.1)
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
    testCleanValueObject(cleanCurrentDt[0], 0.005157187828032867, 0.9999989185913011) // Inserted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 1.0035038246808787, 0.9999980462826955) // Inserted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 1.9854763441744667, 0.9999987806021357) // Inserted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 3.0231138704154206, 0.9999978046860808) // Inserted value 2.7, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 3.9657955005209002, 0.9999986343297173) // Inserted value 4.4, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 5.04272391614996, 0.9999975490094355) // Inserted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 5.9461146568673335, 0.9999984797740459) // Inserted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 7.062333961884501, 0.9999972792527598) // Inserted value 6.3, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 7.926433813213768, 0.9999983169351214) // Inserted value 8.8, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 9.081944007619045, 0.9999969954160536) // Inserted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 9.9067529695602, 0.999998145812944) // Inserted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 11.101554053353585, 0.999996697499317) // Inserted value 9.9, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 11.887072125906634, 0.9999979664075136) // Inserted value 13.2, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 13.121164099088126, 0.9999963855025498) // Inserted value 11.7, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 13.867391282253068, 0.9999977787188302) // Inserted value 15.4, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 15.140774144822666, 0.9999960594257522) // Inserted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 15.847710438599503, 0.9999975827468938) // Inserted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 17.16038419055721, 0.999995719268924) // Inserted value 15.3, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 17.828029594945935, 0.9999973784917044) // Inserted value 19.8, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 19.179994236291748, 0.9999953650320655) // Inserted value 17.1, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 19.80834875129237, 0.999997165953262) // Inserted value 22.0, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 21.199604282026293, 0.9999949967151764) // Inserted value 18.9, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 21.788667907638803, 0.9999969451315667) // Inserted value 24.2, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 23.21921432776083, 0.9999946143182569) // Inserted value 20.7, ideal value 23.0

    baseRegressionFunction.reset()

    // Here we feed the cleaned data into the regression function to see the result
    for (let i = 0; i < cleanCurrentDt.length; i++) {
      baseRegressionFunction.push(i + 30, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 1.0098050228672701) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -30.36757527696628) // Ideal value -30
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9992737961810056) // Ideal value 1
  })
})

describe('Behaviour of the CECFilter with a filter in a feedback loop', () => {
  test('Correct behaviour of the filter after exposing it to an updated filter with a noisy linear regressor (10%), three rounds, agressiveness 1.0', () => {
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
    // - the even datapoints are multiplied by 1.1 (so correction factor should become 1/1.1 = 0.9)
    // - the odd datapoints are multiplied by 0.9 (so correction factor should become 1/0.9 = 1.1)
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
    testCleanValueObject(cleanCurrentDt[0], 4.524386026063317e-15, 1) // Inserted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.9999999999999949, 1) // Inserted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.000000000000004, 1) // Inserted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.999999999999996, 1) // Inserted value 2.7, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.0000000000000036, 1) // Inserted value 4.4, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.999999999999996, 1) // Inserted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.000000000000003, 1) // Inserted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.9999999999999964, 1) // Inserted value 6.3, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.000000000000004, 1) // Inserted value 8.8, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.999999999999998, 1) // Inserted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.000000000000002, 1) // Inserted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 11, 1) // Inserted value 9.9, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12, 1) // Inserted value 13.2, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 13, 1) // Inserted value 11.7, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.000000000000002, 1) // Inserted value 15.4, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 15.000000000000002, 1) // Inserted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.000000000000004, 1) // Inserted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 17.000000000000004, 1) // Inserted value 15.3, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.000000000000004, 1) // Inserted value 19.8, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 19.000000000000004, 1) // Inserted value 17.1, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20, 1) // Inserted value 22.0, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 21.000000000000004, 1) // Inserted value 18.9, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22, 1) // Inserted value 24.2, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 23.000000000000004, 1) // Inserted value 20.7, ideal value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the second round
    for (let i = 0; i < cleanCurrentDt.length; i++) {
      baseRegressionFunction.push(i + 30, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 30, i + 30, cleanCurrentDt[i].clean as number)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 1) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -30) // Ideal value -30
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 1) // Ideal value 1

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
    testCleanValueObject(cleanCurrentDt[0], 0, 1) // Inserted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 1.050064695805688, 1) // Inserted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.054479088849711, 0.98843515392131) // Inserted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.841958500166967, 1) // Inserted value 2.7, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.264476708699732, 0.9921020773519005) // Inserted value 4.4, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.633852304528245, 1) // Inserted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.474474328549752, 0.9948523250521454) // Inserted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.425746108889524, 1) // Inserted value 6.3, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.684471948399773, 0.9966858970220447) // Inserted value 8.8, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.217639913250801, 1) // Inserted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.894469568249793, 0.9976027932615983) // Inserted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.009533717612081, 1) // Inserted value 9.9, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 13.104467188099813, 0.9976030137708063) // Inserted value 13.2, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 11.801427521973359, 1) // Inserted value 11.7, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 15.314464807949834, 0.9966865585496687) // Inserted value 15.4, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 13.593321326334639, 1) // Inserted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 17.52446242779986, 0.9948534275981855) // Inserted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 15.385215130695917, 1) // Inserted value 15.3, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 19.73446004764988, 0.9921036209163566) // Inserted value 19.8, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 17.177108935057202, 1) // Inserted value 17.1, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 21.9444576674999, 0.9884371385041821) // Inserted value 22.0, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 18.969002739418478, 1) // Inserted value 18.9, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 24.15445528734992, 0.983853980361662) // Inserted value 24.2, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 20.760896543779758, 1) // Inserted value 20.7, ideal value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the third round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 60, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 60, i + 60, cleanCurrentDt[i].clean as number)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9078021170748738) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -54.34957487555008) // Ideal value -60
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9438097262684476) // Ideal value 1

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
    testCleanValueObject(cleanCurrentDt[0], 0.17517617816375095, 0.9887677619152532) // Inserted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.7840665672655016, 1) // Inserted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.180104218387582, 0.9918298748645562) // Inserted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.778076207805676, 1) // Inserted value 2.7, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.185032258611413, 0.9943021566193616) // Inserted value 4.4, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.77208584834585, 1) // Inserted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.189960298835244, 0.9961846071796696) // Inserted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.766095488886025, 1) // Inserted value 6.3, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.194888339059077, 0.9974772265454801) // Inserted value 8.8, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.7601051294262, 1) // Inserted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.199816379282908, 0.9981800147167931) // Inserted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.754114769966376, 1) // Inserted value 9.9, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.204744419506738, 0.9982929716936085) // Inserted value 13.2, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.74812441050655, 1) // Inserted value 11.7, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.20967245973057, 0.9978160974759265) // Inserted value 15.4, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.742134051046726, 1) // Inserted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.2146004999544, 0.996749392063747) // Inserted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.7361436915869, 1) // Inserted value 15.3, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.21952854017823, 0.9950928554570699) // Inserted value 19.8, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.730153332127077, 1) // Inserted value 17.1, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.224456580402062, 0.9928464876558954) // Inserted value 22.0, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.72416297266725, 1) // Inserted value 18.9, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.229384620625893, 0.9900102886602234) // Inserted value 24.2, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 22.718172613207425, 1) // Inserted value 20.7, ideal value 23.0

    baseRegressionFunction.reset()

    // Here we feed the cleaned data into the regression function to see the result
    for (let i = 0; i < cleanCurrentDt.length; i++) {
      baseRegressionFunction.push(i + 90, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9970048202700879) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -89.94337207731249) // Ideal value -90
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9978829299255899) // Ideal value 1
  })

  test('Correct behaviour of the filter after exposing it to an updated filter with a noisy linear regressor (2.5%), six rounds, agressiveness 1.0, size two recoveries', () => {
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
    // - the even datapoints are multiplied by 1.025 (so correction factor should become 1/1.025 = 0.975)
    // - the odd datapoints are multiplied by 0.975 (so correction factor should become 1/0.975 = 1.025)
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

    // Injecting the datapoints.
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
    testCleanValueObject(cleanCurrentDt[0], 0.06944291408904629, 0.9998276867040403) // Inserted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.9266135767487615, 0.9998283245195909) // Inserted value 0.975, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.0702918419027694, 0.9998234479509558) // Inserted value 2.05, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.925721890562238, 0.9998241272674151) // Inserted value 2.925, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.071140769716492, 0.9998191576946449) // Inserted value 4.1, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.924830204375715, 0.9998198793242342) // Inserted value 4.875, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.071989697530215, 0.9998148159351075) // Inserted value 6.15, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.923938518189191, 0.9998155806900483) // Inserted value 6.825, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.07283862534394, 0.9998104226723437) // Inserted value 8.2, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.923046832002669, 0.9998112313648573) // Inserted value 8.775, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.073687553157662, 0.9998059779063534) // Inserted value 10.25, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.922155145816145, 0.9998068313486612) // Inserted value 10.725, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.074536480971386, 0.9998014816371368) // Inserted value 12.3, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.921263459629623, 0.9998023806414601) // Inserted value 12.675, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.07538540878511, 0.9997969338646936) // Inserted value 14.35, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.920371773443097, 0.9997978792432539) // Inserted value 14.625, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.07623433659883, 0.9997923345890241) // Inserted value 16.4, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.919480087256574, 0.9997933271540427) // Inserted value 16.575, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.07708326441255, 0.9997876838101282) // Inserted value 18.45, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.91858840107005, 0.9997887243738265) // Inserted value 18.525, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.077932192226275, 0.9997829815280058) // Inserted value 20.5, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.91769671488353, 0.9997840709026051) // Inserted value 20.475, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.07878112004, 0.999778227742657) // Inserted value 22.55, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 22.916805028697006, 0.9997793667403787) // Inserted value 22.425, ideal value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the second round
    for (let i = 0; i < cleanCurrentDt.length; i++) {
      baseRegressionFunction.push(i + 30, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 30, i + 30, cleanCurrentDt[i].clean as number)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9995541569067387) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -30.059565287360137) // Ideal value -30
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9997583150255364) // Ideal value 1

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
    testCleanValueObject(cleanCurrentDt[0], +0, 1) // Inserted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 1.0072926045396198, 0.9999820801679298) // Inserted value 0.975, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.004083970631738, 0.999283167541297) // Inserted value 2.05, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.984313093411252, 0.9999868592591474) // Inserted value 2.925, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.026443816162832, 0.9994893568867022) // Inserted value 4.1, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.961333582282884, 0.999990898617909) // Inserted value 4.875, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.048803661693927, 0.9996493375419747) // Inserted value 6.15, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.938354071154516, 0.9999941982442146) // Inserted value 6.825, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.07116350722502, 0.9997631095071149) // Inserted value 8.2, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.91537456002615, 0.9999967581380643) // Inserted value 8.775, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.093523352756113, 0.9998306727821225) // Inserted value 10.25, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.892395048897782, 0.9999985782994579) // Inserted value 10.725, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.115883198287207, 0.9998520273669975) // Inserted value 12.3, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.869415537769415, 0.9999996587283955) // Inserted value 12.675, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.1382430438183, 0.9998271732617401) // Inserted value 14.35, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.846436026641046, 0.9999999994248772) // Inserted value 14.625, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.160602889349395, 0.99975611046635) // Inserted value 16.4, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.823456515512678, 0.9999996003889028) // Inserted value 16.575, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.182962734880487, 0.9996388389808276) // Inserted value 18.45, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.800477004384312, 0.9999984616204723) // Inserted value 18.525, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.205322580411583, 0.9994753588051726) // Inserted value 20.5, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.777497493255947, 0.999996583119586) // Inserted value 20.475, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.227682425942678, 0.999265669939385) // Inserted value 22.55, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 22.754517982127577, 0.9999939648862436) // Inserted value 22.425, ideal value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the third round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 60, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 60, i + 60, cleanCurrentDt[i].clean as number)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9899550413668781) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -59.38285451270207) // Ideal value -60
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9993517817653513) // Ideal value 1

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
    testCleanValueObject(cleanCurrentDt[0], 0, 1) // Inserted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 1.0272888133563927, 0.9999995139663891) // Inserted value 0.975, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 1.9902815930658075, 0.9995992229400167) // Inserted value 2.05, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.992450246621067, 0.9999996405612921) // Inserted value 2.925, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.024586708803299, 0.9997172802217454) // Inserted value 4.1, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.9576116798857415, 0.9999997423037673) // Inserted value 4.875, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.058891824540791, 0.9998091397048062) // Inserted value 6.15, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.9227731131504155, 0.9999998191938149) // Inserted value 6.825, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.093196940278283, 0.9998748013891992) // Inserted value 8.2, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.88793454641509, 0.9999998712314346) // Inserted value 8.775, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.127502056015775, 0.9999142652749242) // Inserted value 10.25, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.853095979679765, 0.9999998984166266) // Inserted value 10.725, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.161807171753267, 0.9999275313619814) // Inserted value 12.3, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.818257412944439, 0.999999900749391) // Inserted value 12.675, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.196112287490758, 0.9999145996503708) // Inserted value 14.35, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.783418846209113, 0.9999998782297277) // Inserted value 14.625, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.230417403228248, 0.9998754701400923) // Inserted value 16.4, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.74858027947378, 0.9999998308576366) // Inserted value 16.575, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.264722518965737, 0.9998101428311459) // Inserted value 18.45, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.713741712738457, 0.9999997586331177) // Inserted value 18.525, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.299027634703233, 0.9997186177235317) // Inserted value 20.5, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.678903146003133, 0.9999996615561711) // Inserted value 20.475, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.33333275044072, 0.9996008948172495) // Inserted value 22.55, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 22.644064579267805, 0.9999995396267969) // Inserted value 22.425, ideal value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the fourth round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 90, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 90, i + 90, cleanCurrentDt[i].clean as number)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9866450890617968) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -88.77367178098496) // Ideal value -90
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9987748692366135) // Ideal value 1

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
    testCleanValueObject(cleanCurrentDt[0], 0.032020383606159365, 0.9999271297049563) // Inserted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.9552867392810316, 0.9999987539703763) // Inserted value 0.975, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.0550533922400565, 0.9999464031698169) // Inserted value 2.05, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.93163137553504, 0.9999990799337554) // Inserted value 2.925, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.078086400873954, 0.9999621732731211) // Inserted value 4.1, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.9079760117890485, 0.9999993417828276) // Inserted value 4.875, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.101119409507852, 0.999974440014869) // Inserted value 6.15, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.884320648043056, 0.9999995395175932) // Inserted value 6.825, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.12415241814175, 0.9999832033950606) // Inserted value 8.2, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.860665284297065, 0.9999996731380523) // Inserted value 8.775, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.147185426775648, 0.9999884634136958) // Inserted value 10.25, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.837009920551074, 0.9999997426442045) // Inserted value 10.725, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.170218435409547, 0.9999902200707749) // Inserted value 12.3, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.813354556805082, 0.9999997480360502) // Inserted value 12.675, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.193251444043442, 0.9999884733662975) // Inserted value 14.35, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.789699193059091, 0.9999996893135892) // Inserted value 14.625, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.21628445267734, 0.9999832233002638) // Inserted value 16.4, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.7660438293131, 0.9999995664768214) // Inserted value 16.575, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.239317461311238, 0.9999744698726738) // Inserted value 18.45, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.74238846556711, 0.999999379525747) // Inserted value 18.525, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.262350469945133, 0.9999622130835275) // Inserted value 20.5, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.71873310182112, 0.999999128460366) // Inserted value 20.475, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.285383478579032, 0.9999464529328248) // Inserted value 22.55, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 22.695077738075128, 0.9999988132806783) // Inserted value 22.425, ideal value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the fifth round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 120, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 120, i + 120, cleanCurrentDt[i].clean as number)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9881723181270046) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -118.61356375408651) // Ideal value -120
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9986449356314877) // Ideal value 1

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
    testCleanValueObject(cleanCurrentDt[0], 0.00956390761549158, 0.9999628655430174) // Inserted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.9790066699798422, 0.9999973413581434) // Inserted value 0.975, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.031263494040665, 0.9999726698099128) // Inserted value 2.05, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.956690942765011, 0.9999980378640334) // Inserted value 2.925, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.0529630804658385, 0.9999806966632016) // Inserted value 4.1, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.9343752155501805, 0.9999985969704909) // Inserted value 4.875, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.0746626668910135, 0.9999869461028836) // Inserted value 6.15, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.912059488335349, 0.9999990186775158) // Inserted value 6.825, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.096362253316187, 0.999991418128959) // Inserted value 8.2, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.88974376112052, 0.9999993029851082) // Inserted value 8.775, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.118061839741362, 0.9999941127414277) // Inserted value 10.25, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.86742803390569, 0.999999449893268) // Inserted value 10.725, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.139761426166535, 0.9999950299402898) // Inserted value 12.3, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.845112306690858, 0.9999994594019954) // Inserted value 12.675, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.161461012591708, 0.9999941697255451) // Inserted value 14.35, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.822796579476027, 0.9999993315112903) // Inserted value 14.625, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.18316059901688, 0.9999915320971938) // Inserted value 16.4, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.800480852261195, 0.9999990662211525) // Inserted value 16.575, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.204860185442055, 0.9999871170552359) // Inserted value 18.45, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.778165125046364, 0.9999986635315824) // Inserted value 18.525, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.226559771867226, 0.9999809245996713) // Inserted value 20.5, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.755849397831536, 0.9999981234425797) // Inserted value 20.475, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.248259358292405, 0.9999729547305) // Inserted value 22.55, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 22.7335336706167, 0.9999974459541443) // Inserted value 22.425, ideal value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the sixth round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 150, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 150, i + 150, cleanCurrentDt[i].clean as number)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9888421363925849) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -148.33615592530046) // Ideal value -150
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9990431030358071) // Ideal value 1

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
    testCleanValueObject(cleanCurrentDt[0], 0, 1) // Inserted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 1.0066062366167439, 0.9999994167615008) // Inserted value 0.975, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.0069288997707946, 0.9999901957052887) // Inserted value 2.05, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.9792146278886453, 0.999999569326404) // Inserted value 2.925, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.033699743664609, 0.9999930772480241) // Inserted value 4.1, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.951823019160548, 0.9999996918110797) // Inserted value 4.875, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.060470587558425, 0.9999953208091901) // Inserted value 6.15, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.92443141043245, 0.9999997842155282) // Inserted value 6.825, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.087241431452242, 0.9999969263887868) // Inserted value 8.2, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.89703980170435, 0.999999846539749) // Inserted value 8.775, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.114012275346056, 0.9999978939868142) // Inserted value 10.25, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.869648192976252, 0.9999998787837426) // Inserted value 10.725, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.14078311923987, 0.9999982236032721) // Inserted value 12.3, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.842256584248155, 0.9999998809475088) // Inserted value 12.675, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.167553963133686, 0.9999979152381606) // Inserted value 14.35, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.814864975520056, 0.9999998530310475) // Inserted value 14.625, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.1943248070275, 0.9999969688914799) // Inserted value 16.4, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.787473366791957, 0.9999997950343589) // Inserted value 16.575, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.221095650921313, 0.9999953845632298) // Inserted value 18.45, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.760081758063855, 0.9999997069574429) // Inserted value 18.525, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.247866494815128, 0.9999931622534103) // Inserted value 20.5, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.732690149335763, 0.9999995888002994) // Inserted value 20.475, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.274637338708946, 0.9999903019620214) // Inserted value 22.55, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 22.70529854060766, 0.9999994405629286) // Inserted value 22.425, ideal value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data into the regression function to see the result
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 180, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9878658910960119) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -177.80024344268153) // Ideal value -180
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9990431846175338) // Ideal value 1
  })

  test('Correct behaviour of the filter after exposing it to an updated filter with a noisy linear regressor (10%), five rounds, agressiveness 1.0, size two recoveries', () => {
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
    // - the even datapoints are multiplied by 1.1 (so correction factor should become 1/1.1 = 0.9)
    // - the odd datapoints are multiplied by 0.9 (so correction factor should become 1/0.9 = 1.1)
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
    for (let i = 0; i < testDataArray.length; i++) {
      cleanCurrentDt[i] = CECFilter.applyFilter(testDataArray[i], (30 + i))
    }

    // Check the results
    // For even magnets, the correction factor should be 0.9
    // For odd magnets, the correction factor should be 1.1
    testCleanValueObject(cleanCurrentDt[0], 0.1824417134448741, 0.9989431365318991) // Inserted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.7674368118396487, 0.9979765942204526) // Inserted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.209599825653071, 0.9986050699323243) // Inserted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.7352158529377535, 0.9973770802642918) // Inserted value 2.7, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.236757937861268, 0.9982201651805159) // Inserted value 4.4, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.702994894035858, 0.996699886533155) // Inserted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.263916050069464, 0.9977884222764737) // Inserted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.670773935133963, 0.9959450130270417) // Inserted value 6.3, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.291074162277662, 0.997309841220198) // Inserted value 8.8, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.638552976232068, 0.9951124597459524) // Inserted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.318232274485858, 0.9967844220116884) // Inserted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.606332017330173, 0.9942022266898867) // Inserted value 9.9, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.345390386694055, 0.9962121646509452) // Inserted value 13.2, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.574111058428278, 0.9932143138588446) // Inserted value 11.7, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.372548498902251, 0.9955930691379684) // Inserted value 15.4, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.541890099526382, 0.9921487212528264) // Inserted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.39970661111045, 0.9949271354727579) // Inserted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.50966914062449, 0.9910054488718318) // Inserted value 15.3, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.426864723318648, 0.9942143636553137) // Inserted value 19.8, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.477448181722593, 0.989784496715861) // Inserted value 17.1, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.454022835526843, 0.9934547536856357) // Inserted value 22.0, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 20.445227222820698, 0.9884858647849141) // Inserted value 18.9, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.48118094773504, 0.9926483055637241) // Inserted value 24.2, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 22.413006263918803, 0.9871095530789908) // Inserted value 20.7, ideal value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the second round
    for (let i = 0; i < cleanCurrentDt.length; i++) {
      baseRegressionFunction.push(i + 30, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 30, i + 30, cleanCurrentDt[i].clean as number)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9838895205490527) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -29.334243903026707) // Ideal value -30
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9967672392666981) // Ideal value 1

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
    testCleanValueObject(cleanCurrentDt[0], +0, 1) // Inserted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 1.1103268540272193, 0.9991571696994097) // Inserted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 1.9516128751627537, 0.9882355815354147) // Inserted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.995618551199879, 0.999373010427874) // Inserted value 2.7, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.056391462905704, 0.991796623118427) // Inserted value 4.4, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.880910248372539, 0.999552850385544) // Inserted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.161170050648653, 0.9945086639651687) // Inserted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.7662019455451965, 0.9996966895724199) // Inserted value 6.3, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.265948638391604, 0.9963717040756398) // Inserted value 8.8, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.651493642717854, 0.9998045279885015) // Inserted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.370727226134552, 0.9973857434498404) // Inserted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.536785339890516, 0.999876365633789) // Inserted value 9.9, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.4755058138775, 0.9975507820877705) // Inserted value 13.2, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.422077037063174, 0.9999122025082824) // Inserted value 11.7, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.580284401620451, 0.9968668199894299) // Inserted value 15.4, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.307368734235833, 0.9999120386119815) // Inserted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.685062989363402, 0.9953338571548188) // Inserted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.19266043140849, 0.9998758739448865) // Inserted value 15.3, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.78984157710635, 0.9929518935839372) // Inserted value 19.8, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.077952128581156, 0.9998037085069974) // Inserted value 17.1, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.8946201648493, 0.9897209292767849) // Inserted value 22.0, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 19.96324382575381, 0.999695542298314) // Inserted value 18.9, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.99939875259225, 0.9856409642333621) // Inserted value 24.2, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 21.848535522926472, 0.9995513753188365) // Inserted value 20.7, ideal value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the third round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 60, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 60, i + 60, cleanCurrentDt[i].clean as number)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9612770714130949) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -57.60209939347863) // Ideal value -60
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.989228915080076) // Ideal value 1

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
    testCleanValueObject(cleanCurrentDt[0], 0, 1) // Inserted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 1.0862950563836669, 0.9997847035407628) // Inserted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 1.9819673810336587, 0.9942200161436141) // Inserted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.9524199713160284, 0.9998383324553082) // Inserted value 2.7, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.106679594432387, 0.9959968504930444) // Inserted value 4.4, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.8185448862483895, 0.9998819714347846) // Inserted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.231391807831114, 0.997354875410001) // Inserted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.684669801180751, 0.9999156204791919) // Inserted value 6.3, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.356104021229845, 0.998294090894484) // Inserted value 8.8, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.550794716113113, 0.99993927958853) // Inserted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.480816234628573, 0.9988144969464932) // Inserted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.416919631045475, 0.999952948762799) // Inserted value 9.9, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.6055284480273, 0.9989160935660286) // Inserted value 13.2, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.283044545977836, 0.999956628001999) // Inserted value 11.7, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.73024066142603, 0.9985988807530906) // Inserted value 15.4, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.149169460910198, 0.9999503173061299) // Inserted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.854952874824757, 0.9978628585076786) // Inserted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.015294375842558, 0.9999340166751916) // Inserted value 15.3, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.979665088223488, 0.9967080268297931) // Inserted value 19.8, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 17.88141929077492, 0.9999077261091842) // Inserted value 17.1, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 21.104377301622215, 0.9951343857194338) // Inserted value 22.0, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 19.74754420570728, 0.9998714456081077) // Inserted value 18.9, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 23.229089515020938, 0.9931419351766009) // Inserted value 24.2, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 21.613669120639642, 0.9998251751719621) // Inserted value 20.7, ideal value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the fourth round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 90, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 90, i + 90, cleanCurrentDt[i].clean as number)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9455258350715768) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -85.00640944555141) // Ideal value -90
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9814350355488108) // Ideal value 1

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
    testCleanValueObject(cleanCurrentDt[0], 0.13359073704727198, 0.9985362647478238) // Inserted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.8025886135084543, 0.999926454956352) // Inserted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.220719010376084, 0.9989394997430461) // Inserted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.705497786256088, 0.9999450196822603) // Inserted value 2.7, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.307847283704896, 0.9992655027946037) // Inserted value 4.4, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.608406959003721, 0.9999601140214579) // Inserted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.394975557033707, 0.9995142739024967) // Inserted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.511316131751355, 0.9999717379739446) // Inserted value 6.3, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.48210383036252, 0.9996858130667249) // Inserted value 8.8, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.41422530449899, 0.9999798915397203) // Inserted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.56923210369133, 0.9997801202872884) // Inserted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.317134477246624, 0.9999845747187854) // Inserted value 9.9, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.656360377020142, 0.9997971955641872) // Inserted value 13.2, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.220043649994256, 0.9999857875111395) // Inserted value 11.7, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.743488650348954, 0.9997370388974214) // Inserted value 15.4, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.12295282274189, 0.999983529916783) // Inserted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.830616923677766, 0.9995996502869908) // Inserted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.025861995489525, 0.9999778019357155) // Inserted value 15.3, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.917745197006575, 0.9993850297328954) // Inserted value 19.8, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 17.92877116823716, 0.9999686035679373) // Inserted value 17.1, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 21.004873470335387, 0.9990931772351355) // Inserted value 22.0, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 19.831680340984786, 0.9999559348134481) // Inserted value 18.9, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 23.0920017436642, 0.9987240927937109) // Inserted value 24.2, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 21.73458951373242, 0.9999397956722482) // Inserted value 20.7, ideal value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data back in, simulating an active filter for the fifth round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 120, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 120, i + 120, cleanCurrentDt[i].clean as number)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9514545863738171) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -114.3234163377234) // Ideal value -120
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9781021726326544) // Ideal value 1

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
    testCleanValueObject(cleanCurrentDt[0], 0.010335987537083067, 0.9994419562626037) // Inserted value 0.0, ideal value 0.0
    testCleanValueObject(cleanCurrentDt[1], 0.9389870639052935, 0.9999665899462458) // Inserted value 0.9, ideal value 1.0
    testCleanValueObject(cleanCurrentDt[2], 2.099381402862992, 0.9995950587628817) // Inserted value 2.2, ideal value 2.0
    testCleanValueObject(cleanCurrentDt[3], 2.8399522214797557, 0.9999750528474619) // Inserted value 2.7, ideal value 3.0
    testCleanValueObject(cleanCurrentDt[4], 4.1884268181888995, 0.9997190374009719) // Inserted value 4.4, ideal value 4.0
    testCleanValueObject(cleanCurrentDt[5], 4.740917379054217, 0.9999819163463283) // Inserted value 4.5, ideal value 5.0
    testCleanValueObject(cleanCurrentDt[6], 6.277472233514808, 0.9998138921768743) // Inserted value 6.6, ideal value 6.0
    testCleanValueObject(cleanCurrentDt[7], 6.641882536628679, 0.9999871804428447) // Inserted value 6.3, ideal value 7.0
    testCleanValueObject(cleanCurrentDt[8], 8.366517648840718, 0.999879623090589) // Inserted value 8.8, ideal value 8.0
    testCleanValueObject(cleanCurrentDt[9], 8.542847694203143, 0.9999908451370113) // Inserted value 8.1, ideal value 9.0
    testCleanValueObject(cleanCurrentDt[10], 10.455563064166627, 0.9999162301421157) // Inserted value 11.0, ideal value 10.0
    testCleanValueObject(cleanCurrentDt[11], 10.443812851777606, 0.999992910428828) // Inserted value 9.9, ideal value 11.0
    testCleanValueObject(cleanCurrentDt[12], 12.544608479492535, 0.9999237133314547) // Inserted value 13.2, ideal value 12.0
    testCleanValueObject(cleanCurrentDt[13], 12.344778009352066, 0.9999933763182947) // Inserted value 11.7, ideal value 13.0
    testCleanValueObject(cleanCurrentDt[14], 14.633653894818446, 0.9999020726586059) // Inserted value 15.4, ideal value 14.0
    testCleanValueObject(cleanCurrentDt[15], 14.245743166926529, 0.9999922428054115) // Inserted value 13.5, ideal value 15.0
    testCleanValueObject(cleanCurrentDt[16], 16.722699310144357, 0.9998513081235693) // Inserted value 17.6, ideal value 16.0
    testCleanValueObject(cleanCurrentDt[17], 16.14670832450099, 0.9999895098901785) // Inserted value 15.3, ideal value 17.0
    testCleanValueObject(cleanCurrentDt[18], 18.811744725470263, 0.9997714197263448) // Inserted value 19.8, ideal value 18.0
    testCleanValueObject(cleanCurrentDt[19], 18.047673482075457, 0.9999851775725955) // Inserted value 17.1, ideal value 19.0
    testCleanValueObject(cleanCurrentDt[20], 20.900790140796172, 0.9996624074669326) // Inserted value 22.0, ideal value 20.0
    testCleanValueObject(cleanCurrentDt[21], 19.948638639649918, 0.9999792458526627) // Inserted value 18.9, ideal value 21.0
    testCleanValueObject(cleanCurrentDt[22], 22.989835556122078, 0.9995242713453325) // Inserted value 24.2, ideal value 22.0
    testCleanValueObject(cleanCurrentDt[23], 21.849603797224376, 0.99997171473038) // Inserted value 20.7, ideal value 23.0

    baseRegressionFunction.reset()
    CECFilter.clearDatapointBuffer()

    // Here we feed the cleaned data into the regression function to see the result
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 150, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 150, i + 150, cleanCurrentDt[i].clean as number)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9504825787872315) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -142.58388233296665) // Ideal value -150
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9838316758657758) // Ideal value 1
  })

  /* eslint-disable complexity -- This simulates a complex function, not much we can do about it */
  test('Correct behaviour of the filter after exposing it to an updated filter with a noisy linear regressor (2.5%), six rounds, agressiveness 1.0, size two recoveries on a simulated slope (y = x)', () => {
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

    // Injecting the datapoints.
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
      baseRegressionFunction.push(i + 240, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 240, i + 240, testDataArray[i])
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9999905687325215) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -239.99577359008208) // Ideal value -240
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9999999854856708) // Ideal value 1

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
      baseRegressionFunction.push(i + 480, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 480, i + 480, testDataArray[i])
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9999992230616893) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -479.99950934049) // Ideal value -480
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9999999972627158) // Ideal value 1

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
      baseRegressionFunction.push(i + 720, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 720, i + 720, testDataArray[i])
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9999996839860843) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -719.999574331759) // Ideal value -720
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.999999999984226) // Ideal value 1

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
      baseRegressionFunction.push(i + 960, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 960, i + 960, testDataArray[i])
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9999999286981787) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -959.9999171142374) // Ideal value -960
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9999999999999171) // Ideal value 1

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

    // Here we feed the cleaned data back in, simulating an active filter for the sixth round
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 1200, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
      CECFilter.recordRawDatapoint(i + 1200, i + 1200, testDataArray[i])
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9999999968977257) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -1199.999996341703) // Ideal value -1200
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9999999998239043) // Ideal value 1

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

    // Here we feed the cleaned data into the regression function to see the result
    for (let i = 0; i < testDataArray.length; i++) {
      baseRegressionFunction.push(i + 1440, cleanCurrentDt[i].clean as number, cleanCurrentDt[i].goodnessOfFit)
    }

    testRegressorSlopeEquals(baseRegressionFunction, 0.9999999916595748) // Ideal value 1.0
    testRegressorInterceptEquals(baseRegressionFunction, -1439.9999849201793) // Ideal value -1440
    testRegressorGoodnessOfFitEquals(baseRegressionFunction, 0.9999999999999971) // Ideal value 1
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
    testRecoverySlopeEquals(results, 1, 0.0012545940178151289) // Theoretical value: 0.0012545940178151631, error: -2.7e-12%
    testRecoveryGoodnessOfFitEquals(results, 1, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 2, 0.0012545940178151644) // Theoretical value: 0.0012545940178151631, error: 1.0e-13%
    testRecoveryGoodnessOfFitEquals(results, 2, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 3, 0.0012545940178151384) // Theoretical value: 0.0012545940178151631, error: -2.0e-12%
    testRecoveryGoodnessOfFitEquals(results, 3, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 4, 0.0012545940178151868) // Theoretical value: 0.0012545940178151631, error: 1.9e-12%
    testRecoveryGoodnessOfFitEquals(results, 4, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 5, 0.0012545940178151612) // Theoretical value: 0.0012545940178151631, error: -1.6e-13%
    testRecoveryGoodnessOfFitEquals(results, 5, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 6, 0.0012545940178150922) // Theoretical value: 0.0012545940178151631, error: -5.7e-12%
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
    testRecoverySlopeEquals(results, 1, 0.0012542146252837523) // Theoretical value: 0.0012545940178151631, error: -0.030%
    testRecoveryGoodnessOfFitEquals(results, 1, 0.9997196413731904) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 2, 0.001254445755927396) // Theoretical value: 0.0012545940178151631, error: -0.012%
    testRecoveryGoodnessOfFitEquals(results, 2, 0.9997173767988105) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 3, 0.0012545493352425678) // Theoretical value: 0.0012545940178151631, error: -0.0036%
    testRecoveryGoodnessOfFitEquals(results, 3, 0.9997155719006923) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 4, 0.0012556962349468928) // Theoretical value: 0.0012545940178151631, error: 0.088%
    testRecoveryGoodnessOfFitEquals(results, 4, 0.9997074406911224) // Theoretical value: 1, error: -0.029%
    testRecoverySlopeEquals(results, 5, 0.0012551707200813898) // Theoretical value: 0.0012545940178151631, error: 0.046%
    testRecoveryGoodnessOfFitEquals(results, 5, 0.9997167627790162) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 6, 0.0012536607107712172) // Theoretical value: 0.0012545940178151631, error: -0.074%
    testRecoveryGoodnessOfFitEquals(results, 6, 0.9997061726549548) // Theoretical value: 1, error: -0.029%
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
    testRecoverySlopeEquals(results, 1, 0.0012548986801582285) // Theoretical value: 0.0012545940178151631, error: 0.024%
    testRecoveryGoodnessOfFitEquals(results, 1, 0.9925489758356297) // Theoretical value: 1, error: -0.75%
    testRecoverySlopeEquals(results, 2, 0.0012540698559156739) // Theoretical value: 0.0012545940178151631, error: -0.042%
    testRecoveryGoodnessOfFitEquals(results, 2, 0.9999370620732673) // Theoretical value: 1, error: -0.0063%
    testRecoverySlopeEquals(results, 3, 0.0012547709427644584) // Theoretical value: 0.0012545940178151631, error: 0.014%
    testRecoveryGoodnessOfFitEquals(results, 3, 0.9999988290468915) // Theoretical value: 1, error: -0.00012%
    testRecoverySlopeEquals(results, 4, 0.0012546116768272259) // Theoretical value: 0.0012545940178151631, error: 0.0014%
    testRecoveryGoodnessOfFitEquals(results, 4, 0.9999996915552989) // Theoretical value: 1, error: -0.000031%
    testRecoverySlopeEquals(results, 5, 0.0012545926067274158) // Theoretical value: 0.0012545940178151631, error: -0.00011%
    testRecoveryGoodnessOfFitEquals(results, 5, 0.9999999999082985) // Theoretical value: 1, error: -9.2e-9%
    testRecoverySlopeEquals(results, 6, 0.0012545947449858629) // Theoretical value: 0.0012545940178151631, error: 0.000058%
    testRecoveryGoodnessOfFitEquals(results, 6, 0.9999999999886905) // Theoretical value: 1, error: -1.1e-9%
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
    testRecoverySlopeEquals(results, 1, 0.001254587100443428) // Theoretical value: 0.0012545940178151631, error: -0.00055%
    testRecoveryGoodnessOfFitEquals(results, 1, 0.9948029813944731) // Theoretical value: 1, error: -0.52%
    testRecoverySlopeEquals(results, 2, 0.0012539949146131108) // Theoretical value: 0.0012545940178151631, error: -0.048%
    testRecoveryGoodnessOfFitEquals(results, 2, 0.9996660408575933) // Theoretical value: 1, error: -0.033%
    testRecoverySlopeEquals(results, 3, 0.0012546097898113555) // Theoretical value: 0.0012545940178151631, error: 0.0013%
    testRecoveryGoodnessOfFitEquals(results, 3, 0.9997156714802785) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 4, 0.0012556707837660308) // Theoretical value: 0.0012545940178151631, error: 0.086%
    testRecoveryGoodnessOfFitEquals(results, 4, 0.9997075814112442) // Theoretical value: 1, error: -0.029%
    testRecoverySlopeEquals(results, 5, 0.001255163404452039) // Theoretical value: 0.0012545940178151631, error: 0.045%
    testRecoveryGoodnessOfFitEquals(results, 5, 0.9997167576300408) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 6, 0.0012536607133865237) // Theoretical value: 0.0012545940178151631, error: -0.074%
    testRecoveryGoodnessOfFitEquals(results, 6, 0.9997061781646428) // Theoretical value: 1, error: -0.029%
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
    testRecoverySlopeEquals(results, 1, 0.0012545940178151276) // Theoretical value: 0.0012545940178151631, error: -2.8e-12%
    testRecoveryGoodnessOfFitEquals(results, 1, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 2, 0.0012545940178151599) // Theoretical value: 0.0012545940178151631, error: -2.6e-13%
    testRecoveryGoodnessOfFitEquals(results, 2, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 3, 0.0012545940178151352) // Theoretical value: 0.0012545940178151631, error: -2.2e-12%
    testRecoveryGoodnessOfFitEquals(results, 3, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 4, 0.0012545940178151985) // Theoretical value: 0.0012545940178151631, error: 2.8e-12%
    testRecoveryGoodnessOfFitEquals(results, 4, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 5, 0.001254594017815157) // Theoretical value: 0.0012545940178151631, error: -4.8e-13%
    testRecoveryGoodnessOfFitEquals(results, 5, 1) // Theoretical value: 1, error: 0%
    testRecoverySlopeEquals(results, 6, 0.001254594017815188) // Theoretical value: 0.0012545940178151631, error: 2.0e-12%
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
    testRecoverySlopeEquals(results, 1, 0.0012542255283790587) // Theoretical value: 0.0012545940178151631, error: -0.029%
    testRecoveryGoodnessOfFitEquals(results, 1, 0.9997177706850431) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 2, 0.0012544399553831736) // Theoretical value: 0.0012545940178151631, error: -0.012%
    testRecoveryGoodnessOfFitEquals(results, 2, 0.999717474203687) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 3, 0.0012545493562047163) // Theoretical value: 0.0012545940178151631, error: -0.0036%
    testRecoveryGoodnessOfFitEquals(results, 3, 0.9997155710319915) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 4, 0.0012557001597438544) // Theoretical value: 0.0012545940178151631, error: 0.088%
    testRecoveryGoodnessOfFitEquals(results, 4, 0.9997074423721208) // Theoretical value: 1, error: -0.029%
    testRecoverySlopeEquals(results, 5, 0.001255170766207713) // Theoretical value: 0.0012545940178151631, error: 0.046%
    testRecoveryGoodnessOfFitEquals(results, 5, 0.9997167627751247) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 6, 0.0012546497743799742) // Theoretical value: 0.0012545940178151631, error: 0.0044%
    testRecoveryGoodnessOfFitEquals(results, 6, 0.9999790042964911) // Theoretical value: 1, error: -0.0021%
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
    testRecoverySlopeEquals(results, 1, 0.0012610342369300195) // Theoretical value: 0.0012545940178151631, error: 0.51%
    testRecoveryGoodnessOfFitEquals(results, 1, 0.9936900848025049) // Theoretical value: 1, error: -0.63%
    testRecoverySlopeEquals(results, 2, 0.001253338303747678) // Theoretical value: 0.0012545940178151631, error: -0.10%
    testRecoveryGoodnessOfFitEquals(results, 2, 0.9998388980252059) // Theoretical value: 1, error: -0.016%
    testRecoverySlopeEquals(results, 3, 0.001254756467088652) // Theoretical value: 0.0012545940178151631, error: 0.013%
    testRecoveryGoodnessOfFitEquals(results, 3, 0.9999986560607195) // Theoretical value: 1, error: -0.00013%
    testRecoverySlopeEquals(results, 4, 0.0012546086121320026) // Theoretical value: 0.0012545940178151631, error: 0.0012%
    testRecoveryGoodnessOfFitEquals(results, 4, 0.9999998880217453) // Theoretical value: 1, error: -0.000011%
    testRecoverySlopeEquals(results, 5, 0.0012545965878429572) // Theoretical value: 0.0012545940178151631, error: 0.00020%
    testRecoveryGoodnessOfFitEquals(results, 5, 0.9999999995078245) // Theoretical value: 1, error: -4.9e-8%
    testRecoverySlopeEquals(results, 6, 0.0012545948260923045) // Theoretical value: 0.0012545940178151631, error: 0.000064%
    testRecoveryGoodnessOfFitEquals(results, 6, 0.9999999999954198) // Theoretical value: 1, error: -4.6e-10%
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
    testRecoverySlopeEquals(results, 1, 0.0012552400136968574) // Theoretical value: 0.0012545940178151631, error: 0.051%
    testRecoveryGoodnessOfFitEquals(results, 1, 0.9945059582167703) // Theoretical value: 1, error: -0.55%
    testRecoverySlopeEquals(results, 2, 0.0012539321555496607) // Theoretical value: 0.0012545940178151631, error: -0.053%
    testRecoveryGoodnessOfFitEquals(results, 2, 0.9995801180392327) // Theoretical value: 1, error: -0.042%
    testRecoverySlopeEquals(results, 3, 0.001254612419352633) // Theoretical value: 0.0012545940178151631, error: 0.0015%
    testRecoveryGoodnessOfFitEquals(results, 3, 0.9997155991474421) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 4, 0.001255694649092764) // Theoretical value: 0.0012545940178151631, error: 0.088%
    testRecoveryGoodnessOfFitEquals(results, 4, 0.9997075778016249) // Theoretical value: 1, error: -0.029%
    testRecoverySlopeEquals(results, 5, 0.0012551641382342047) // Theoretical value: 0.0012545940178151631, error: 0.045%
    testRecoveryGoodnessOfFitEquals(results, 5, 0.9997167611164676) // Theoretical value: 1, error: -0.028%
    testRecoverySlopeEquals(results, 6, 0.0012546507737644195) // Theoretical value: 0.0012545940178151631, error: 0.0045%
    testRecoveryGoodnessOfFitEquals(results, 6, 0.9999790068242947) // Theoretical value: 1, error: -0.0021%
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
    testCleanTimeEquals(results, 10, 31.548484649645523) // Theoretical value: 31.548484649645527, error: -1.1e-14%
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
    testCleanTimeEquals(results, 10, 31.54843112628471) // Theoretical value: 31.548484649645527, error: -0.00017%
    testRawTimeEquals(results, 100, 295.7363360206637) // Theoretical value: 295.73697356111404, error: -0.00022%
    testCleanTimeEquals(results, 100, 295.7363910101757) // Theoretical value: 295.73697356111404, error: -0.00020%
    testRawTimeEquals(results, 200, 589.2713533448785) // Theoretical value: 589.2725838035178, error: -0.00021%
    testCleanTimeEquals(results, 200, 589.2713486021954) // Theoretical value: 589.2725838035178, error: -0.00021%
    testRawCycleTimeEquals(results, 200, 2.929372605099161) // Theoretical value: 2.9293444327645375, error: 0.00096%
    testCleanCycleTimeEquals(results, 200, 2.929367381643601) // Theoretical value: 2.9293444327645375, error: 0.00078%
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
    testCleanTimeEquals(results, 10, 31.548589964565206) // Theoretical value: 31.548484649645527, error: 0.00033%
    testRawTimeEquals(results, 100, 295.7370386822313) // Theoretical value: 295.73697356111404, error: 0.000022%
    testCleanTimeEquals(results, 100, 295.7370788760334) // Theoretical value: 295.73697356111404, error: 0.000036%
    testRawTimeEquals(results, 200, 589.2726486453561) // Theoretical value: 589.2725838035178, error: 0.000011%
    testCleanTimeEquals(results, 200, 589.2726891184373) // Theoretical value: 589.2725838035178, error: 0.000018%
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
    testCleanTimeEquals(results, 10, 31.548544783474995) // Theoretical value: 31.548484649645527, error: 0.00019%
    testRawTimeEquals(results, 100, 295.736398832193) // Theoretical value: 295.73697356111404, error: -0.00019%
    testCleanTimeEquals(results, 100, 295.7365095115857) // Theoretical value: 295.73697356111404, error: -0.00016%
    testRawTimeEquals(results, 200, 589.2714197212907) // Theoretical value: 589.2725838035178, error: -0.00020%
    testCleanTimeEquals(results, 200, 589.2714607620225) // Theoretical value: 589.2725838035178, error: -0.00019%
    testRawCycleTimeEquals(results, 200, 2.929507376082938) // Theoretical value: 2.9293444327645375, error: 0.0056%
    testCleanCycleTimeEquals(results, 200, 2.929367861908986) // Theoretical value: 2.9293444327645375, error: 0.00080%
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
    testCleanTimeEquals(results, 10, 31.548595496967614) // Theoretical value: 31.548484649645527, error: 0.00035%
    testRawTimeEquals(results, 100, 295.7370386822313) // Theoretical value: 295.73697356111404, error: 0.000022%
    testCleanTimeEquals(results, 100, 295.73707500938934) // Theoretical value: 295.73697356111404, error: 0.000034%
    testRawTimeEquals(results, 200, 589.2726486453561) // Theoretical value: 589.2725838035178, error: 0.000011%
    testCleanTimeEquals(results, 200, 589.2726819802418) // Theoretical value: 589.2725838035178, error: 0.000017%
    testRawCycleTimeEquals(results, 200, 2.9294786037429503) // Theoretical value: 2.9293444327645375, error: 0.0046%
    testCleanCycleTimeEquals(results, 200, 2.929347790468455) // Theoretical value: 2.9293444327645375, error: 0.00011%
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
    testCleanTimeEquals(results, 10, 31.548699347094054) // Theoretical value: 31.548484649645527, error: 0.00068%
    testRawTimeEquals(results, 100, 295.7370386822313) // Theoretical value: 295.73697356111404, error: 0.000022%
    testCleanTimeEquals(results, 100, 295.7369934308188) // Theoretical value: 295.73697356111404, error: 0.0000067%
    testRawTimeEquals(results, 200, 589.2726486453561) // Theoretical value: 589.2725838035178, error: 0.000011%
    testCleanTimeEquals(results, 200, 589.2725315912678) // Theoretical value: 589.2725838035178, error: -0.0000089%
    testRawCycleTimeEquals(results, 200, 2.9294786037429503) // Theoretical value: 2.9293444327645375, error: 0.0046%
    testCleanCycleTimeEquals(results, 200, 2.9294115371884573) // Theoretical value: 2.9293444327645375, error: 0.0023%
  }, 300000) // Timeout in ms
})

/**
 * The drag regressor follows y = x, so all its weights and goodness of fit values are 1 and a datapoint's perfect value is its absolute position,
 * 1 + 0.25 (p mod 60). Each filter is first applied at position 0, so its start position is 2
 */
const unitRowerConfig = {
  numOfImpulsesPerRevolution: 2,
  flankLength: 2,
  autoAdjustDragFactor: true,
  systematicErrorAgressiveness: 1.0,
  systematicErrorNumberOfDatapoints: 20,
  minimumTimeBetweenImpulses: 0,
  maximumTimeBetweenImpulses: 40
}

// Even positions too long, odd positions too short
const tenPercentDistortion = { evenSlope: 1.1, evenIntercept: 0, oddSlope: 0.9, oddIntercept: 0 }
const thirtyPercentDistortion = { evenSlope: 1.3, evenIntercept: 0, oddSlope: 0.7, oddIntercept: 0 }
const noDistortion = { evenSlope: 1, evenIntercept: 0, oddSlope: 1, oddIntercept: 0 }

describe('Invalid input to the CECFilter', () => {
  test('Input_01: An invalid value, or a position that isn\'t a whole number from 0, returns undefined and leaves the flank unchanged', () => {
    const CECFilter = createCyclicErrorFilter(unitRowerConfig, createTSLinearSeries())
    testCleanValueObject(CECFilter.applyFilter(2.2, 0), 2.2, 1)
    testCleanValueObject(CECFilter.applyFilter(2.7, 1), 2.7, 1)
    const values = [NaN, undefined as unknown as number, 4.4, 4.4, 4.4, 4.4]
    const positions = [2, 2, NaN, -1, 1.5, undefined as unknown as number]
    let index = 0
    while (index < values.length) {
      const cleanedCurrentDt = CECFilter.applyFilter(values[index], positions[index])
      testCleanValueObject(cleanedCurrentDt, undefined, 0)
      testRawValueEquals(cleanedCurrentDt, undefined)
      index++
    }
    const currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, 2.2)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, 2.2)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 1)
    testCleanValueObject(CECFilter.applyFilter(4.4, 2), 4.4, 1)
    testRawValueAtBeginEquals(CECFilter.atSeriesBegin(), 2.7)
  })
})

describe('Configuration of the CECFilter', () => {
  test('Config_01: A filter that is switched off passes the raw values through, also after recording and processing distorted datapoints', () => {
    const switchedOffConfigs = [
      { ...unitRowerConfig, autoAdjustDragFactor: false },
      { ...unitRowerConfig, numOfImpulsesPerRevolution: 1 },
      { ...unitRowerConfig, systematicErrorNumberOfDatapoints: 0 },
      { ...unitRowerConfig, systematicErrorAgressiveness: 0 },
      { ...unitRowerConfig, systematicErrorAgressiveness: -0.5 }
    ]
    let index = 0
    while (index < switchedOffConfigs.length) {
      const dragRegressor = createTSLinearSeries()
      const CECFilter = createTrainableFilter(switchedOffConfigs[index], dragRegressor)
      trainOnRecovery(CECFilter, dragRegressor, 10, 60, tenPercentDistortion)
      testPassesThrough(CECFilter, 100)
      index++
    }
  })

  test('Config_02: An aggressiveness above 1.5 acts as 1.5', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter({ ...unitRowerConfig, systematicErrorAgressiveness: 3 }, dragRegressor)
    const referenceRegressor = createTSLinearSeries()
    const referenceFilter = createTrainableFilter({ ...unitRowerConfig, systematicErrorAgressiveness: 1.5 }, referenceRegressor)
    trainOnRecovery(CECFilter, dragRegressor, 10, 60, tenPercentDistortion)
    trainOnRecovery(referenceFilter, referenceRegressor, 10, 60, tenPercentDistortion)
    testFiltersAgree(CECFilter, referenceFilter, 100)
  })

  // Per magnet: 2 and 10 datapoints give the minimum of 5, 12 give 6
  test('Config_03: A magnet\'s regressor holds at least 5 datapoints', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter({ ...unitRowerConfig, systematicErrorNumberOfDatapoints: 2 }, dragRegressor)
    const referenceRegressor = createTSLinearSeries()
    const referenceFilter = createTrainableFilter({ ...unitRowerConfig, systematicErrorNumberOfDatapoints: 10 }, referenceRegressor)
    const largerRegressor = createTSLinearSeries()
    const largerFilter = createTrainableFilter({ ...unitRowerConfig, systematicErrorNumberOfDatapoints: 12 }, largerRegressor)
    trainOnRecovery(CECFilter, dragRegressor, 10, 12, tenPercentDistortion)
    trainOnRecovery(referenceFilter, referenceRegressor, 10, 12, tenPercentDistortion)
    trainOnRecovery(largerFilter, largerRegressor, 10, 12, tenPercentDistortion)
    testFiltersAgree(CECFilter, referenceFilter, 100)
    testFiltersDiffer(largerFilter, referenceFilter, 200)
  })

  // The domain fit falls off over 0.0001 s
  test('Config_04: The domain fit of a filter without a minimum time between impulses', () => {
    const CECFilter = createCyclicErrorFilter(unitRowerConfig, createTSLinearSeries())
    testGoodnessOfFitEquals(CECFilter.applyFilter(-0.00005, 0), 0.25)
    testGoodnessOfFitEquals(CECFilter.applyFilter(40.00005, 1), 0.24999999998340172) // Theoretical value: 0.25
    testGoodnessOfFitEquals(CECFilter.applyFilter(-0.001, 2), 0.000001)
  })
})

describe('Training of the CECFilter', () => {
  test('Training_01: After a recovery with a distortion of 10 %, the filter corrects both magnets', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter(unitRowerConfig, dragRegressor)
    trainOnRecovery(CECFilter, dragRegressor, 10, 60, tenPercentDistortion)
    testCleanValueObject(CECFilter.applyFilter(2.2, 100), 2, 1) // Inserted value 2.2, ideal value 2.0
    testCleanValueObject(CECFilter.applyFilter(2.7, 101), 2.9999999999999987, 1) // Inserted value 2.7, ideal value 3.0
    testCleanValueObject(CECFilter.applyFilter(11, 102), 10, 1) // Inserted value 11, ideal value 10
    testCleanValueObject(CECFilter.applyFilter(9, 103), 9.999999999999998, 1) // Inserted value 9, ideal value 10
  })

  test('Training_02: Datapoints from before the flank was first filled are not trained', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createCyclicErrorFilter(unitRowerConfig, dragRegressor)
    CECFilter.applyFilter(1, 100)
    trainOnRecovery(CECFilter, dragRegressor, 10, 60, tenPercentDistortion)
    testPassesThrough(CECFilter, 200)
  })

  // Datapoints up to position 22 aren't trained, the reference excludes them by their raw values
  test('Training_03: The start position lies a flank length after the first position the filter was applied to', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createCyclicErrorFilter(unitRowerConfig, dragRegressor)
    CECFilter.applyFilter(1, 20)
    const referenceRegressor = createTSLinearSeries()
    const referenceFilter = createCyclicErrorFilter(unitRowerConfig, referenceRegressor)
    referenceFilter.applyFilter(1, 20)
    recordRecovery(CECFilter, 10, 13, thirtyPercentDistortion)
    recordRecovery(CECFilter, 23, 11, tenPercentDistortion)
    recordRecovery(referenceFilter, 10, 13, { evenSlope: 1, evenIntercept: 100, oddSlope: 1, oddIntercept: 100 })
    recordRecovery(referenceFilter, 23, 11, tenPercentDistortion)
    fillDragRegressor(dragRegressor, 24, true)
    fillDragRegressor(referenceRegressor, 24, true)
    processRecovery(CECFilter, 24)
    processRecovery(referenceFilter, 24)
    testFiltersAgree(CECFilter, referenceFilter, 200)
  })

  test('Training_04: Raw values outside the domain are not trained', () => {
    const lowConfig = { ...unitRowerConfig, minimumTimeBetweenImpulses: 20, maximumTimeBetweenImpulses: 40 }
    const highConfig = { ...unitRowerConfig, minimumTimeBetweenImpulses: 0, maximumTimeBetweenImpulses: 0.5 }
    const lowRegressor = createTSLinearSeries()
    const lowFilter = createTrainableFilter(lowConfig, lowRegressor)
    const highRegressor = createTSLinearSeries()
    const highFilter = createTrainableFilter(highConfig, highRegressor)
    trainOnRecovery(lowFilter, lowRegressor, 10, 60, tenPercentDistortion)
    trainOnRecovery(highFilter, highRegressor, 10, 60, tenPercentDistortion)
    testFiltersAgree(lowFilter, createTrainableFilter(lowConfig, createTSLinearSeries()), 100)
    testFiltersAgree(highFilter, createTrainableFilter(highConfig, createTSLinearSeries()), 100)
  })

  test('Training_05: Nothing is trained while the drag regressor isn\'t reliable', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter(unitRowerConfig, dragRegressor)
    recordRecovery(CECFilter, 10, 60, tenPercentDistortion)
    dragRegressor.push(0, 0, 1)
    processRecovery(CECFilter, 60)
    testPassesThrough(CECFilter, 100)
  })

  test('Training_06: Datapoints without weight don\'t replace trained datapoints', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter(unitRowerConfig, dragRegressor)
    const referenceRegressor = createTSLinearSeries()
    const referenceFilter = createTrainableFilter(unitRowerConfig, referenceRegressor)
    trainOnRecovery(CECFilter, dragRegressor, 10, 60, tenPercentDistortion)
    trainOnRecovery(referenceFilter, referenceRegressor, 10, 60, tenPercentDistortion)
    recordRecovery(CECFilter, 70, 60, thirtyPercentDistortion)
    fillDragRegressor(dragRegressor, 60, false)
    processRecovery(CECFilter, 60)
    testFiltersAgree(CECFilter, referenceFilter, 200)
  })

  // The 7th up to the 55th datapoint are trained
  test('Training_07: Only the middle 80 % of a recovery is trained', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter(unitRowerConfig, dragRegressor)
    const referenceRegressor = createTSLinearSeries()
    const referenceFilter = createTrainableFilter(unitRowerConfig, referenceRegressor)
    trainOnRecovery(CECFilter, dragRegressor, 10, 60, tenPercentDistortion)
    recordRecovery(referenceFilter, 10, 6, thirtyPercentDistortion)
    recordRecovery(referenceFilter, 16, 49, tenPercentDistortion)
    recordRecovery(referenceFilter, 65, 5, thirtyPercentDistortion)
    fillDragRegressor(referenceRegressor, 60, true)
    processRecovery(referenceFilter, 60)
    testFiltersAgree(CECFilter, referenceFilter, 200)
  })

  test('Training_08: Flushing or clearing the buffer discards its recorded datapoints', () => {
    const flushedRegressor = createTSLinearSeries()
    const flushedFilter = createTrainableFilter(unitRowerConfig, flushedRegressor)
    recordRecovery(flushedFilter, 10, 60, tenPercentDistortion)
    flushedFilter.forceFlushDatapointBuffer()
    fillDragRegressor(flushedRegressor, 60, true)
    processRecovery(flushedFilter, 60)
    testPassesThrough(flushedFilter, 100)
    const clearedRegressor = createTSLinearSeries()
    const clearedFilter = createTrainableFilter(unitRowerConfig, clearedRegressor)
    recordRecovery(clearedFilter, 10, 60, tenPercentDistortion)
    clearedFilter.clearDatapointBuffer()
    fillDragRegressor(clearedRegressor, 60, true)
    processRecovery(clearedFilter, 60)
    testPassesThrough(clearedFilter, 100)
  })

  test('Training_09: After the buffer is cleared, the next recovery is trained from its own 10 % to 90 %', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter(unitRowerConfig, dragRegressor)
    const referenceRegressor = createTSLinearSeries()
    const referenceFilter = createTrainableFilter(unitRowerConfig, referenceRegressor)
    trainOnRecovery(CECFilter, dragRegressor, 10, 60, noDistortion)
    trainOnRecovery(referenceFilter, referenceRegressor, 10, 60, noDistortion)
    trainOnRecovery(CECFilter, dragRegressor, 70, 30, tenPercentDistortion)
    testFiltersDiffer(CECFilter, referenceFilter, 200)
  })

  // The cursors meet at the 31st datapoint, position 40
  test('Training_10: The datapoint where the cursors meet is trained too', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter(unitRowerConfig, dragRegressor)
    const referenceRegressor = createTSLinearSeries()
    const referenceFilter = createTrainableFilter(unitRowerConfig, referenceRegressor)
    trainOnRecovery(CECFilter, dragRegressor, 10, 60, tenPercentDistortion)
    recordRecovery(referenceFilter, 10, 30, tenPercentDistortion)
    recordRecovery(referenceFilter, 40, 1, thirtyPercentDistortion)
    recordRecovery(referenceFilter, 41, 29, tenPercentDistortion)
    fillDragRegressor(referenceRegressor, 60, true)
    processRecovery(referenceFilter, 60)
    testFiltersDiffer(CECFilter, referenceFilter, 200)
  })

  // With half its datapoints at an infinite time, the drag regressor is reliable but has no finite slope
  test('Training_11: A recovery whose drag line has no valid slope isn\'t trained', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter(unitRowerConfig, dragRegressor)
    const referenceRegressor = createTSLinearSeries()
    const referenceFilter = createTrainableFilter(unitRowerConfig, referenceRegressor)
    trainOnRecovery(CECFilter, dragRegressor, 10, 60, tenPercentDistortion)
    trainOnRecovery(referenceFilter, referenceRegressor, 10, 60, tenPercentDistortion)
    recordRecovery(CECFilter, 70, 60, thirtyPercentDistortion)
    fillDragRegressorWithoutSlope(dragRegressor, 60)
    testReliableWithoutSlope(dragRegressor)
    processRecovery(CECFilter, 60)
    testFiltersAgree(CECFilter, referenceFilter, 200)
  })

  test('Training_12: A recovery whose drag line is flat or descends isn\'t trained', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter(unitRowerConfig, dragRegressor)
    const referenceRegressor = createTSLinearSeries()
    const referenceFilter = createTrainableFilter(unitRowerConfig, referenceRegressor)
    trainOnRecovery(CECFilter, dragRegressor, 10, 60, tenPercentDistortion)
    trainOnRecovery(referenceFilter, referenceRegressor, 10, 60, tenPercentDistortion)
    recordRecovery(CECFilter, 70, 60, thirtyPercentDistortion)
    fillSlopedDragRegressor(dragRegressor, 60, 5, 0)
    processRecovery(CECFilter, 60)
    recordRecovery(CECFilter, 130, 60, thirtyPercentDistortion)
    fillSlopedDragRegressor(dragRegressor, 60, 5, -0.05)
    processRecovery(CECFilter, 60)
    testFiltersAgree(CECFilter, referenceFilter, 300)
  })

  test('Training_13: A recorded datapoint at a position that isn\'t a whole number is not trained', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter(unitRowerConfig, dragRegressor)
    let position = 10
    while (position < 70) {
      CECFilter.recordRawDatapoint(position + 0.5, 1 + (0.25 * position), 1.1 * (1 + (0.25 * position)))
      position++
    }
    fillDragRegressor(dragRegressor, 60, true)
    processRecovery(CECFilter, 60)
    testPassesThrough(CECFilter, 100)
  })
})

describe('Reset of the CECFilter', () => {
  test('Reset_01: A reset returns the filter to its initial state', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter(unitRowerConfig, dragRegressor)
    trainOnRecovery(CECFilter, dragRegressor, 10, 60, tenPercentDistortion)
    CECFilter.applyFilter(2.2, 100)
    CECFilter.applyFilter(2.7, 101)
    CECFilter.applyFilter(4.4, 102)
    CECFilter.reset()
    const currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, undefined)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, undefined)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, 0)
    testPassesThrough(CECFilter, 200)
    // The start position is now 202
    trainOnRecovery(CECFilter, dragRegressor, 10, 60, tenPercentDistortion)
    testPassesThrough(CECFilter, 300)
  })

  test('Reset_02: Resetting the filter configuration keeps the values in the flank', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter(unitRowerConfig, dragRegressor)
    trainOnRecovery(CECFilter, dragRegressor, 10, 60, tenPercentDistortion)
    const cleanedCurrentDt = CECFilter.applyFilter(2.2, 100)
    CECFilter.applyFilter(2.7, 101)
    CECFilter.resetFilterConfiguration()
    const currentDtAtSeriesBegin = CECFilter.atSeriesBegin()
    testRawValueAtBeginEquals(currentDtAtSeriesBegin, 2.2)
    testCleanValueAtBeginEquals(currentDtAtSeriesBegin, cleanedCurrentDt.clean)
    testGoodnessOfFitAtBeginEquals(currentDtAtSeriesBegin, cleanedCurrentDt.goodnessOfFit)
    testPassesThrough(CECFilter, 200)
  })

  // With 100 datapoints per magnet, the first recovery would remain without the reset
  test('Reset_03: After a reset, the filter learns like a new filter', () => {
    const rowerConfig = { ...unitRowerConfig, systematicErrorNumberOfDatapoints: 200 }
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter(rowerConfig, dragRegressor)
    trainOnRecovery(CECFilter, dragRegressor, 10, 60, thirtyPercentDistortion)
    CECFilter.reset()
    CECFilter.applyFilter(1, 300)
    trainOnRecovery(CECFilter, dragRegressor, 310, 60, tenPercentDistortion)
    const referenceRegressor = createTSLinearSeries()
    const referenceFilter = createCyclicErrorFilter(rowerConfig, referenceRegressor)
    referenceFilter.applyFilter(1, 300)
    trainOnRecovery(referenceFilter, referenceRegressor, 310, 60, tenPercentDistortion)
    testFiltersAgree(CECFilter, referenceFilter, 400)
  })
})

/**
 * Each magnet's regressor still holds 76 identity points after the recovery, the measured regression only the recovery
 */
describe('Goodness of fit of the clean values of the CECFilter', () => {
  test('Reliability_01: While the measured regression of a magnet has no significant slope, the goodness of fit of a clean value stays 1', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter({ ...unitRowerConfig, systematicErrorNumberOfDatapoints: 200 }, dragRegressor)
    // The odd magnet's perfect values only span 0.002 s, so its slope is about 1.5 standard errors
    let position = 10
    while (position < 70) {
      const perfectValue = (position % 2 === 0) ? 1 + (0.25 * position) : 5 + (0.001 * (position % 3))
      const rawValue = (position % 2 === 0) ? 1.1 * perfectValue : 5 + (0.12 * (position % 3)) + (0.2 * ((position % 7) - 3))
      CECFilter.recordRawDatapoint(position, perfectValue, rawValue)
      position++
    }
    fillDragRegressor(dragRegressor, 60, true)
    processRecovery(CECFilter, 60)
    testGoodnessOfFitEquals(CECFilter.applyFilter(2.2, 100), 1)
    testGoodnessOfFitEquals(CECFilter.applyFilter(4.4, 102), 1)
  })

  test('Reliability_02: Once the measured regressions of both magnets are significant, the goodness of fit reflects the pull of the identity points', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter({ ...unitRowerConfig, systematicErrorNumberOfDatapoints: 200 }, dragRegressor)
    trainOnRecovery(CECFilter, dragRegressor, 10, 60, tenPercentDistortion)
    testCleanValueObject(CECFilter.applyFilter(2.2, 100), 1.7134309797487839, 0.9959982748241977) // Inserted value 2.2, ideal value 2.0
    testCleanValueObject(CECFilter.applyFilter(2.7, 101), 3.171670563612893, 0.997639977384491) // Inserted value 2.7, ideal value 3.0
    testCleanValueObject(CECFilter.applyFilter(11, 102), 10.604266344960925, 0.9822071468281014) // Inserted value 11, ideal value 10
    testCleanValueObject(CECFilter.applyFilter(9, 103), 9.40795604790503, 0.9719306473503719) // Inserted value 9, ideal value 10
  })

  test('Reliability_03: The goodness of fit at an aggressiveness of 1.5', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter({ ...unitRowerConfig, systematicErrorNumberOfDatapoints: 200, systematicErrorAgressiveness: 1.5 }, dragRegressor)
    trainOnRecovery(CECFilter, dragRegressor, 10, 60, tenPercentDistortion)
    testCleanValueObject(CECFilter.applyFilter(2.2, 100), 1.4701464696231756, 0.9909961183544449) // Inserted value 2.2, ideal value 2.0
    testCleanValueObject(CECFilter.applyFilter(2.7, 101), 3.4075058454193394, 0.9946899491151046) // Inserted value 2.7, ideal value 3.0
  })

  test('Reliability_04: Far outside the trained range, the goodness of fit of a clean value falls to 0.01', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter({ ...unitRowerConfig, systematicErrorNumberOfDatapoints: 200, maximumTimeBetweenImpulses: 100 }, dragRegressor)
    trainOnRecovery(CECFilter, dragRegressor, 10, 60, tenPercentDistortion)
    testCleanValueObject(CECFilter.applyFilter(20, 100), 19.545412626612453, 0.9093935263393785) // Inserted value 20, ideal value 18.18
    testCleanValueObject(CECFilter.applyFilter(60, 102), 60.01872466211475, 0.01) // Inserted value 60, ideal value 54.55
  })
})

describe('Clean values of the CECFilter', () => {
  // The even magnet records 2 * perfect + 1 and the odd magnet the perfect value, so the corrections are (raw - 1) * 1.5 / 2 + 0.5 and raw * 1.5 + 0.5
  test('Clean_01: A correction that would give a time below 0 is replaced by the raw value', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter(unitRowerConfig, dragRegressor)
    trainOnRecovery(CECFilter, dragRegressor, 10, 60, { evenSlope: 2, evenIntercept: 1, oddSlope: 1, oddIntercept: 0 })
    testCleanValueObject(CECFilter.applyFilter(0.1, 100), 0.1, 1) // Correction: -0.175
    testCleanValueObject(CECFilter.applyFilter(0.1, 101), 0.65, 1) // Theoretical value: 0.65, error: 0%
    testCleanValueObject(CECFilter.applyFilter(5, 102), 3.5, 1) // Theoretical value: 3.5, error: 0%
  })
})

interface MagnetDistortion {
  readonly evenSlope: number
  readonly evenIntercept: number
  readonly oddSlope: number
  readonly oddIntercept: number
}

/**
 * @description A filter that has been applied once at position 0, so its start position is 2
 */
function createTrainableFilter (rowerConfig: Readonly<RowerEngineSettings>, dragRegressor: TSLinearSeries): CyclicErrorFilter {
  const CECFilter = createCyclicErrorFilter(rowerConfig, dragRegressor)
  CECFilter.applyFilter(1, 0)
  return CECFilter
}

/**
 * @description Fills the drag regressor with y = x. Without weight in the middle, only the first and last 10 % of the datapoints have weight
 */
function fillDragRegressor (dragRegressor: TSLinearSeries, numberOfDatapoints: number, weightInTheMiddle: boolean): void {
  dragRegressor.reset()
  let index = 0
  while (index < numberOfDatapoints) {
    dragRegressor.push(index, index, (weightInTheMiddle || index < numberOfDatapoints * 0.1 || index > numberOfDatapoints * 0.9) ? 1 : 0)
    index++
  }
}

/**
 * @description Fills the drag regressor with y = x, but with its first half at an infinite time
 */
function fillDragRegressorWithoutSlope (dragRegressor: TSLinearSeries, numberOfDatapoints: number): void {
  dragRegressor.reset()
  let index = 0
  while (index < numberOfDatapoints) {
    dragRegressor.push(index, index < numberOfDatapoints / 2 ? Infinity : index, 1)
    index++
  }
}

/**
 * @description Fills the drag regressor with y = start + slope * x
 */
function fillSlopedDragRegressor (dragRegressor: TSLinearSeries, numberOfDatapoints: number, start: number, slope: number): void {
  dragRegressor.reset()
  let index = 0
  while (index < numberOfDatapoints) {
    dragRegressor.push(index, start + (slope * index), 1)
    index++
  }
}

function testReliableWithoutSlope (dragRegressor: Readonly<TSLinearSeries>): void {
  assert.isTrue(dragRegressor.reliable(), 'Expected the drag regressor to be reliable, encountered an unreliable one')
  assert.isFalse(Number.isFinite(dragRegressor.slope()), `Expected the drag regressor's slope not to be a finite number, encountered ${dragRegressor.slope()}`)
}

function recordRecovery (CECFilter: CyclicErrorFilter, firstPosition: number, numberOfDatapoints: number, distortion: Readonly<MagnetDistortion>): void {
  let position = firstPosition
  while (position < firstPosition + numberOfDatapoints) {
    const perfectValue = 1 + (0.25 * (position % 60))
    const rawValue = (position % 2 === 0) ? (distortion.evenSlope * perfectValue) + distortion.evenIntercept : (distortion.oddSlope * perfectValue) + distortion.oddIntercept
    CECFilter.recordRawDatapoint(position, perfectValue, rawValue)
    position++
  }
}

/**
 * @description Processes the buffer completely and clears it, as the Flywheel does
 */
function processRecovery (CECFilter: CyclicErrorFilter, numberOfDatapoints: number): void {
  let index = 0
  while (index < numberOfDatapoints) {
    CECFilter.processNextRawDatapoint()
    index++
  }
  CECFilter.clearDatapointBuffer()
}

function trainOnRecovery (CECFilter: CyclicErrorFilter, dragRegressor: TSLinearSeries, firstPosition: number, numberOfDatapoints: number, distortion: Readonly<MagnetDistortion>): void {
  recordRecovery(CECFilter, firstPosition, numberOfDatapoints, distortion)
  fillDragRegressor(dragRegressor, numberOfDatapoints, true)
  processRecovery(CECFilter, numberOfDatapoints)
}

// Values inside the domain
const probeValues = [2.2, 2.7, 4.4, 4.5, 11, 9, 22, 18]

function testPassesThrough (CECFilter: CyclicErrorFilter, firstPosition: number): void {
  let index = 0
  while (index < probeValues.length) {
    const cleanedCurrentDt = CECFilter.applyFilter(probeValues[index], firstPosition + index)
    testCleanValueObject(cleanedCurrentDt, probeValues[index], 1)
    index++
  }
}

function testRawValueEquals (object: Readonly<CECFilteredValue>, expectedValue: number | undefined) {
  assert.strictEqual(object.raw, expectedValue, `Expected raw value to be ${expectedValue}, encountered ${object.raw}`)
}

function testFiltersAgree (CECFilter: CyclicErrorFilter, referenceFilter: CyclicErrorFilter, firstPosition: number): void {
  let index = 0
  while (index < probeValues.length) {
    const reference = referenceFilter.applyFilter(probeValues[index], firstPosition + index)
    testCleanValueObject(CECFilter.applyFilter(probeValues[index], firstPosition + index), reference.clean, reference.goodnessOfFit)
    index++
  }
}

function testFiltersDiffer (CECFilter: CyclicErrorFilter, referenceFilter: CyclicErrorFilter, firstPosition: number): void {
  let differences = 0
  let index = 0
  while (index < probeValues.length) {
    const reference = referenceFilter.applyFilter(probeValues[index], firstPosition + index)
    if (CECFilter.applyFilter(probeValues[index], firstPosition + index).clean !== reference.clean) { differences++ }
    index++
  }
  assert.isAbove(differences, 0, 'Expected the filters to clean at least one value differently, encountered identical clean values')
}

/**
 * 10,000 recoveries of 100 datapoints with perfect values from 8 to 12 ms, on 6 magnets with 73 datapoints each, with magnet errors of up to ±2.5 %
 * and random noise of ±0.25 %. Each recovery has its own seed, so it can be replayed on another filter
 */
const stressRowerConfig = {
  numOfImpulsesPerRevolution: 6,
  flankLength: 2,
  autoAdjustDragFactor: true,
  systematicErrorAgressiveness: 1.0,
  systematicErrorNumberOfDatapoints: 440,
  minimumTimeBetweenImpulses: 0.002,
  maximumTimeBetweenImpulses: 0.02
}

const stressMagnetDistortion = [1.0125, 1.025, 1.0125, 0.9875, 0.975, 0.9875]

describe('Test behaviour of the CECFilter with high volumes of data', () => {
  // After 8 recoveries both filters' windows hold the same datapoints, so only the rounding of the running sums can differ
  test('STRESS_01: After 10,000 recoveries, the filter equals a filter that only trained the last 8 recoveries', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter(stressRowerConfig, dragRegressor)
    const referenceRegressor = createTSLinearSeries()
    const referenceFilter = createTrainableFilter(stressRowerConfig, referenceRegressor)
    fillDragRegressor(dragRegressor, 100, true)
    fillDragRegressor(referenceRegressor, 100, true)
    let recovery = 0
    while (recovery < 10000) {
      trainOnStressRecovery(CECFilter, recovery, false)
      if (recovery >= 9992) { trainOnStressRecovery(referenceFilter, recovery, false) }
      recovery++
    }
    testStressFiltersAgree(CECFilter, referenceFilter, 1e-12)
    testStressCorrections(CECFilter, 0.001)
  }, 120000) // Timeout in ms

  test('STRESS_02: After 10,000 recoveries with drag lines without a slope or flat, and invalid positions in between, the filter equals a filter that only trained the last 8 recoveries', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter(stressRowerConfig, dragRegressor)
    const referenceRegressor = createTSLinearSeries()
    const referenceFilter = createTrainableFilter(stressRowerConfig, referenceRegressor)
    fillDragRegressor(referenceRegressor, 100, true)
    fillDragRegressor(dragRegressor, 100, true)
    let recovery = 0
    while (recovery < 10000) {
      if (recovery % 50 === 25) { fillDragRegressorWithoutSlope(dragRegressor, 100) }
      if (recovery % 50 === 40) { fillSlopedDragRegressor(dragRegressor, 100, 0.01, 0) }
      if (recovery % 50 === 26 || recovery % 50 === 41) { fillDragRegressor(dragRegressor, 100, true) }
      trainOnStressRecovery(CECFilter, recovery, recovery % 30 === 15)
      if (recovery >= 9992) { trainOnStressRecovery(referenceFilter, recovery, false) }
      recovery++
    }
    testStressFiltersAgree(CECFilter, referenceFilter, 1e-12)
    testStressCorrections(CECFilter, 0.001)
  }, 300000) // Timeout in ms

  // Cleaning each datapoint before recording it feeds its reliability into the training weight
  test('STRESS_03: 1,000,000 values cleaned and recorded as in the Flywheel', () => {
    const dragRegressor = createTSLinearSeries()
    const CECFilter = createTrainableFilter(stressRowerConfig, dragRegressor)
    fillDragRegressor(dragRegressor, 100, true)
    let lowestGoodnessOfFit = 1
    let recovery = 0
    while (recovery < 10000) {
      const random = createSeededRandom(recovery)
      let index = 0
      while (index < 100) {
        const position = (recovery * 100) + 10 + index
        const perfectValue = 0.008 + (0.00004 * index)
        const rawValue = perfectValue * stressMagnetDistortion[position % 6] * (1 + ((random.next() - 0.5) * 0.005))
        const cleanedCurrentDt = CECFilter.applyFilter(index === 50 ? NaN : rawValue, position)
        assert.isTrue(index === 50 || (Number.isFinite(cleanedCurrentDt.clean) && (cleanedCurrentDt.clean as number) > 0), `Recovery ${recovery}, datapoint ${index}: expected a positive clean value, encountered ${cleanedCurrentDt.clean}`)
        lowestGoodnessOfFit = Math.min(lowestGoodnessOfFit, index === 50 ? 1 : cleanedCurrentDt.goodnessOfFit)
        CECFilter.recordRawDatapoint(position, perfectValue, rawValue)
        index++
      }
      processRecovery(CECFilter, 100)
      recovery++
    }
    assert.isAtLeast(lowestGoodnessOfFit, 0.01, `Expected the goodness of fit to stay at or above 0.01, encountered ${lowestGoodnessOfFit}`)
    testStressCorrections(CECFilter, 0.001)
  }, 300000) // Timeout in ms
})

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
 * @description Records and processes recovery r at positions 100 r + 10 to 100 r + 109
 */
function trainOnStressRecovery (CECFilter: CyclicErrorFilter, recovery: number, withInvalidPosition: boolean): void {
  const random = createSeededRandom(recovery)
  let index = 0
  while (index < 100) {
    const position = (recovery * 100) + 10 + index
    const perfectValue = 0.008 + (0.00004 * index)
    const rawValue = perfectValue * stressMagnetDistortion[position % 6] * (1 + ((random.next() - 0.5) * 0.005))
    CECFilter.recordRawDatapoint((withInvalidPosition && index === 50) ? position + 0.5 : position, perfectValue, rawValue)
    index++
  }
  processRecovery(CECFilter, 100)
}

function testStressFiltersAgree (CECFilter: CyclicErrorFilter, referenceFilter: CyclicErrorFilter, relativeTolerance: number): void {
  let magnet = 0
  while (magnet < 6) {
    const rawValue = 0.01 * stressMagnetDistortion[magnet]
    const cleanedCurrentDt = CECFilter.applyFilter(rawValue, 2000000 + magnet)
    const reference = referenceFilter.applyFilter(rawValue, 2000000 + magnet)
    assert.closeTo(cleanedCurrentDt.clean as number, reference.clean as number, relativeTolerance * (reference.clean as number), `Magnet ${magnet}: expected clean value ${reference.clean}, encountered ${cleanedCurrentDt.clean}`)
    assert.closeTo(cleanedCurrentDt.goodnessOfFit, reference.goodnessOfFit, relativeTolerance, `Magnet ${magnet}: expected goodness of fit ${reference.goodnessOfFit}, encountered ${cleanedCurrentDt.goodnessOfFit}`)
    magnet++
  }
}

/**
 * @description The distorted values of one rotation at 10 ms should be cleaned to about 10 ms
 */
function testStressCorrections (CECFilter: CyclicErrorFilter, relativeTolerance: number): void {
  let magnet = 0
  while (magnet < 6) {
    const cleanedCurrentDt = CECFilter.applyFilter(0.01 * stressMagnetDistortion[magnet], 3000000 + magnet)
    assert.closeTo(cleanedCurrentDt.clean as number, 0.01, relativeTolerance * 0.01, `Magnet ${magnet}: expected a clean value of about 0.01, encountered ${cleanedCurrentDt.clean}`)
    magnet++
  }
}

interface RecoveryResults {
  readonly slope: Array<number | undefined>
  readonly goodnessOfFit: Array<number | undefined>
  readonly rawTime: number[]
  readonly cleanTime: number[]
}

function simulateRecoveriesOfStrokeChain (CECFilter: CyclicErrorFilter, dragCalculation: TSLinearSeries, stream: Readonly<impulseStream>, numberOfStrokes: Readonly<number>, finalRecoveryDuration: Readonly<number>): RecoveryResults {
  const results: RecoveryResults = { slope: [], goodnessOfFit: [], rawTime: [], cleanTime: [] }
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
    totalRawTime += cleanedCurrentDt.raw as number
    totalTimeSpinning += cleanedCurrentDt.clean as number
    // Only an impulse that lies entirely within the recovery follows the drag line, its predecessor may still lie in the drive
    if (previousImpulseTime >= recoveryStart && stream.time[i] <= recoveryEnd) {
      dragCalculation.push(totalTimeSpinning, cleanedCurrentDt.clean as number, cleanedCurrentDt.goodnessOfFit)
      CECFilter.recordRawDatapoint(i, totalTimeSpinning, cleanedCurrentDt.raw as number)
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

function testCleanValueObject (object: Readonly<CECFilteredValue>, expectedValue: number | undefined, expectedGoodnessOfFit: number) {
  assert.strictEqual(object.clean, expectedValue, `Expected cleaned currentDt value to be ${expectedValue}, encountered ${object.clean}`)
  assert.strictEqual(object.goodnessOfFit, expectedGoodnessOfFit, `Expected goodnessOfFit to be ${expectedGoodnessOfFit}, encountered ${object.goodnessOfFit}`)
}

function testCleanValueEquals (object: Readonly<CECFilteredValue>, expectedValue: number) {
  assert.strictEqual(object.clean, expectedValue, `Expected cleaned currentDt value to be ${expectedValue}, encountered ${object.clean}`)
}

function testGoodnessOfFitEquals (object: Readonly<CECFilteredValue>, expectedValue: number) {
  assert.strictEqual(object.goodnessOfFit, expectedValue, `Expected goodnessOfFit to be ${expectedValue}, encountered ${object.goodnessOfFit}`)
}

function testRawValueAtBeginEquals (object: Readonly<CECFilteredValue>, expectedValue: number | undefined) {
  assert.strictEqual(object.raw, expectedValue, `Expected raw value atSeriesBegin() to be ${expectedValue}, encountered ${object.raw}`)
}

function testCleanValueAtBeginEquals (object: Readonly<CECFilteredValue>, expectedValue: number | undefined) {
  assert.strictEqual(object.clean, expectedValue, `Expected clean value atSeriesBegin() to be ${expectedValue}, encountered ${object.clean}`)
}

function testGoodnessOfFitAtBeginEquals (object: Readonly<CECFilteredValue>, expectedValue: number) {
  assert.strictEqual(object.goodnessOfFit, expectedValue, `Expected goodnessOfFit atSeriesBegin() to be ${expectedValue}, encountered ${object.goodnessOfFit}`)
}

function testRegressorSlopeEquals (series: Readonly<TSLinearSeries>, expectedValue: number) {
  assert.strictEqual(series.slope(), expectedValue, `Expected regression slope to be ${expectedValue}, encountered a ${series.slope()}`)
}

function testRegressorInterceptEquals (series: Readonly<TSLinearSeries>, expectedValue: number) {
  assert.strictEqual(series.intercept(), expectedValue, `Expected regression intercept to be ${expectedValue}, encountered ${series.intercept()}`)
}

function testRegressorGoodnessOfFitEquals (series: Readonly<TSLinearSeries>, expectedValue: number) {
  assert.strictEqual(series.goodnessOfFit(), expectedValue, `Expected regression goodnessOfFit to be ${expectedValue}, encountered ${series.goodnessOfFit()}`)
}

function testRecoverySlopeEquals (results: Readonly<RecoveryResults>, recovery: number, expectedValue: number) {
  assert.strictEqual(results.slope[recovery], expectedValue, `Expected regression slope of recovery ${recovery} to be ${expectedValue}, encountered ${results.slope[recovery]}`)
}

function testRecoveryGoodnessOfFitEquals (results: Readonly<RecoveryResults>, recovery: number, expectedValue: number) {
  assert.strictEqual(results.goodnessOfFit[recovery], expectedValue, `Expected regression goodnessOfFit of recovery ${recovery} to be ${expectedValue}, encountered ${results.goodnessOfFit[recovery]}`)
}

function testRawTimeEquals (results: Readonly<RecoveryResults>, recovery: number, expectedValue: number) {
  assert.strictEqual(results.rawTime[recovery], expectedValue, `Expected the raw currentDt summed up to the end of recovery ${recovery} to be ${expectedValue}, encountered ${results.rawTime[recovery]}`)
}

function testCleanTimeEquals (results: Readonly<RecoveryResults>, recovery: number, expectedValue: number) {
  assert.strictEqual(results.cleanTime[recovery], expectedValue, `Expected the clean currentDt summed up to the end of recovery ${recovery} to be ${expectedValue}, encountered ${results.cleanTime[recovery]}`)
}

function testRawCycleTimeEquals (results: Readonly<RecoveryResults>, recovery: number, expectedValue: number) {
  const rawCycleTime = results.rawTime[recovery] - results.rawTime[recovery - 1]
  assert.strictEqual(rawCycleTime, expectedValue, `Expected the raw currentDt summed from the end of recovery ${recovery - 1} to the end of recovery ${recovery} to be ${expectedValue}, encountered ${rawCycleTime}`)
}

function testCleanCycleTimeEquals (results: Readonly<RecoveryResults>, recovery: number, expectedValue: number) {
  const cleanCycleTime = results.cleanTime[recovery] - results.cleanTime[recovery - 1]
  assert.strictEqual(cleanCycleTime, expectedValue, `Expected the clean currentDt summed from the end of recovery ${recovery - 1} to the end of recovery ${recovery} to be ${expectedValue}, encountered ${cleanCycleTime}`)
}
