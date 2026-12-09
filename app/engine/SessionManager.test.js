'use strict'
/**
 * @copyright [OpenRowingMonitor]{@link https://github.com/JaapvanEkris/openrowingmonitor}
 *
 * @file This test is a test of the SessionManager, that tests wether this object fills all fields correctly,
 * and cuts off a session, interval and split decently
 *
 * Aside testing all the fully supported machine profiles and verify metrics accuracy, we also test SessionManager's behaviour (in order of increasing complexity):
 * - Init_01: All metrics directly after creation, before any data is received
 * - C2_ModelC_01: Basic 'justrow' session (basis for metrics of subsequent tests), abrupt data stop (no Flywheel-timeout)
 * - C2_ModelC_02: Single 500 meter distance interval, no splits
 * - C2_ModelC_03: Single time interval, no splits
 * - C2_ModelC_04: Single Calories interval, no splits
 * - C2_RowErg_01: Basic 'justrow' session, no splits (basis for metrics of subsequent tests), abrupt data stop (no Flywheel-timeout)
 * - C2_RowErg_02: Single 2K distance interval, no splits
 * - C2_RowErg_03: Single time interval, after initially setting a 2K distance interval (i.e. overwriting)
 * - C2_RowErg_04: Single Calories interval, no splits
 * - Merarch_R50_01: Single distance interval, including splits
 * - Oartec_Slider_01: Single distance interval with distance splits, the last split shorter than the others (85, 85 and 20 meters)
 * - DKN_R320_01: Basic 'justrow' session (basic machine profile test), abrupt data stop (no Flywheel-timeout)
 * - NordicT_RX800_01: Basic 'justrow' session (basic machine profile test), abrupt data stop (no Flywheel-timeout)
 * - NordicT_RX800_02: Single floating point time interval, no splits
 * - NordicT_RX800_03: Single floating point Calories interval, no splits
 * - NordicT_RX800_04: Single floating point distance interval, no splits
 * - Schwinn_Wndrggr_01: Combination of a single time based interval with a floating point calorie split
 * - TheoreticalModel_01 to _06: 65 strokes of the theoretical stroke chain followed by a dwell, also with random (Noisy_), systematic (Biased_) and
 *   random and systematic (RandomAndSystematic_) noise:
 * - TheoreticalModel_01: Basic 'justrow' session, ending in an unplanned pause
 * - TheoreticalModel_02: Combination of a time based interval and a justrow interval with distance splits, ending in an unplanned pause
 * - TheoreticalModel_03: Combination of two time based intervals, the second with distance splits
 * - TheoreticalModel_04: Combination of a time based interval and a justrow interval, ending in an unplanned pause
 * - TheoreticalModel_05: Combination of two time based intervals, the second with time splits
 * - TheoreticalModel_06: Combination of two distance based intervals, both with distance splits
 * - Sportstech_WRX700_01: Basic short 'justrow' session (basis for metrics of subsequent tests), abrupt data stop (no Flywheel-timeout), static dragfactor
 * - Sportstech_WRX700_02: Single distance interval (no splits) after a session reset before rowing start
 * - Sportstech_WRX700_03: Single time interval (no splits) after an overwrite of a distance interval before rowing start
 * - Sportstech_WRX700_04: Simple single calories interval (no splits) after overwriting a complex workout plan before workout start
 * - Sportstech_WRX700_05: Basic long 'justrow' session (basis for metrics of subsequent tests), abrupt data stop (no Flywheel-timeout), static dragfactor
 * - Sportstech_WRX700_06: Short 'justrow' session, followed by a reset, followed by a longer 'justrow' session
 * - Sportstech_WRX700_07: Short 'justrow' session, followed by a reset, followed by a longer 'distance' session with two intervals and splits
 * - Sportstech_WRX700_08: Single time interval with distance splits, after an overwrite of a distance workout before rowing start
 * - Sportstech_WRX700_09: Underrun of a time interval with distance splits
 * - TopiomV2_01: Stresstest of the number of intervals (more than 100)
 */
// @vitest-environment node
import { test, assert, describe } from 'vitest'
import rowerProfiles from '../../config/rowerProfiles.js'
import { replayRowingSession } from '../recorders/RowingReplayer.js'
import { deepMerge } from '../tools/Helper.js'
import { cleanSimulatorDrive, cleanSimulatorDwell, createImpulseStream, createStrokeChain, fuzzing } from './utils/BasicCurves.ts'

import { createSessionManager } from './SessionManager.ts'

const theoreticalConfig = {
  loglevel: {
    default: 'silent',
    RowingEngine: 'silent'
  },
  numOfPhasesForAveragingScreenData: 2,
  userSettings: {
    sex: 'male'
  },
  rowerSettings: deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
}

/**
 * From this point on, testing is based on a theoretical model where all parameters and results are known in advance
 * The model and parameters are described in
 * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/discussions/215|this discussion}
 */
describe('Test of the SessionManager startup behaviour', () => {
  /**
   * @description Test against a theoretical model, based on perfect clean data
   * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/discussions/215|this discussion}
   */
  test('Init_01: Test of SessionManager behaviour at startup ', () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    // Test Instantanuous metrics
    testIsMoving(sessionManager, false)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalWork(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalCaloriesPerMinute(sessionManager, undefined)
    testTotalCaloriesPerHour (sessionManager, undefined)
    testTotalNumberOfStrokes(sessionManager, 0)
    testStrokeState(sessionManager, 'WaitingForDrive')
    testStrokeWork(sessionManager, undefined)
    testStrokeCalories(sessionManager, undefined)
    testCycleDistance(sessionManager, undefined)
    testCycleStrokeRate(sessionManager, undefined)
    testCycleDuration(sessionManager, undefined)
    testCycleLinearVelocity(sessionManager, undefined)
    testCyclePace(sessionManager, Infinity)
    testCyclePower(sessionManager, undefined)
    testDriveLastStartTime (sessionManager, 0)
    testDriveDuration(sessionManager, undefined)
    testDriveLength(sessionManager, undefined)
    testDriveDistance(sessionManager, undefined)
    testDriveAverageHandleForce(sessionManager, undefined)
    testDrivePeakHandleForce(sessionManager, undefined)
    testDrivePeakHandleForcePosition(sessionManager, undefined)
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined)
    testDragFactor(sessionManager, undefined)

    // Test session metrics
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionTime(sessionManager, 0)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, undefined)
    testSessionTimeSpentTotal(sessionManager, 0)
    testSessionTimeSpentMoving(sessionManager, 0)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 0)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, undefined)
    testSessionWorkSinceStart(sessionManager, 0)
    testSessionCaloriesSinceStart(sessionManager, 0)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 0)
    testSessionMinimumPace(sessionManager, Infinity)
    testSessionAveragePace(sessionManager, Infinity)
    testSessionMaximumPace(sessionManager, Infinity)
    testSessionMinimumLinearVelocity(sessionManager, undefined)
    testSessionAverageLinearVelocity(sessionManager, undefined)
    testSessionMaximumLinearVelocity(sessionManager, undefined)
    testSessionMinimumPower(sessionManager, undefined)
    testSessionAveragePower(sessionManager, undefined)
    testSessionMaximumPower(sessionManager, undefined)
    testSessionAverageaverageForce(sessionManager, undefined)
    testSessionMinimumaverageForce(sessionManager, undefined)
    testSessionMaximumaverageForce(sessionManager, undefined)
    testSessionMinimumStrokedistance(sessionManager, undefined)
    testSessionAverageStrokedistance(sessionManager, undefined)
    testSessionMaximumStrokedistance(sessionManager, undefined)
    testSessionMinimumStrokerate(sessionManager, undefined)
    testSessionAverageStrokerate(sessionManager, undefined)
    testSessionMaximumStrokerate(sessionManager, undefined)
    testSessionMinimumDragfactor(sessionManager, undefined)
    testSessionAverageDragfactor(sessionManager, undefined)
    testSessionMaximumDragfactor(sessionManager, undefined)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'justrow')
    testIntervalTime(sessionManager, 0)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined)
    testIntervalTimeSpentTotal(sessionManager, 0)
    testIntervalTimeSpentMoving(sessionManager, 0)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 0)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, undefined)
    testIntervalWorkSinceStart(sessionManager, 0)
    testIntervalCaloriesSinceStart(sessionManager, 0)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 0)
    testIntervalMinimumPace(sessionManager, Infinity)
    testIntervalAveragePace(sessionManager, Infinity)
    testIntervalMaximumPace(sessionManager, Infinity)
    testIntervalMinimumLinearVelocity(sessionManager, undefined)
    testIntervalAverageLinearVelocity(sessionManager, undefined)
    testIntervalMaximumLinearVelocity(sessionManager, undefined)
    testIntervalMinimumPower(sessionManager, undefined)
    testIntervalAveragePower(sessionManager, undefined)
    testIntervalMaximumPower(sessionManager, undefined)
    testIntervalAverageaverageForce(sessionManager, undefined)
    testIntervalMinimumaverageForce(sessionManager, undefined)
    testIntervalMaximumaverageForce(sessionManager, undefined)
    testIntervalMinimumStrokedistance(sessionManager, undefined)
    testIntervalAverageStrokedistance(sessionManager, undefined)
    testIntervalMaximumStrokedistance(sessionManager, undefined)
    testIntervalMinimumStrokerate(sessionManager, undefined)
    testIntervalAverageStrokerate(sessionManager, undefined)
    testIntervalMaximumStrokerate(sessionManager, undefined)
    testIntervalMinimumDragfactor(sessionManager, undefined)
    testIntervalAverageDragfactor(sessionManager, undefined)
    testIntervalMaximumDragfactor(sessionManager, undefined)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'justrow')
    testSplitTime(sessionManager, 0)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, undefined)
    testSplitTimeSpentTotal(sessionManager, 0)
    testSplitTimeSpentMoving(sessionManager, 0)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 0)
    testSplitDistanceToEnd(sessionManager, undefined)
    testSplitDistanceTarget(sessionManager, undefined)
    testSplitDistanceProjectedEnd(sessionManager, undefined)
    testSplitWorkSinceStart(sessionManager, 0)
    testSplitCaloriesSinceStart(sessionManager, 0)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 0)
    testSplitMinimumPace(sessionManager, Infinity)
    testSplitAveragePace(sessionManager, Infinity)
    testSplitMaximumPace(sessionManager, Infinity)
    testSplitMinimumLinearVelocity(sessionManager, undefined)
    testSplitAverageLinearVelocity(sessionManager, undefined)
    testSplitMaximumLinearVelocity(sessionManager, undefined)
    testSplitMinimumPower(sessionManager, undefined)
    testSplitAveragePower(sessionManager, undefined)
    testSplitMaximumPower(sessionManager, undefined)
    testSplitMinimumaverageForce(sessionManager, undefined)
    testSplitAverageaverageForce(sessionManager, undefined)
    testSplitMaximumaverageForce(sessionManager, undefined)
    testSplitMinimumStrokedistance(sessionManager, undefined)
    testSplitAverageStrokedistance(sessionManager, undefined)
    testSplitMaximumStrokedistance(sessionManager, undefined)
    testSplitMinimumStrokerate(sessionManager, undefined)
    testSplitAverageStrokerate(sessionManager, undefined)
    testSplitMaximumStrokerate(sessionManager, undefined)
    testSplitMinimumDragfactor(sessionManager, undefined)
    testSplitAverageDragfactor(sessionManager, undefined)
    testSplitMaximumDragfactor(sessionManager, undefined)
  })
})

/**
 * 65 strokes of the cleanSimulatorDrive followed by the 30 s spin-down of the dwell, with the Theoretical_Model profile, the stroke chain of
 * the testers below. All strokes are identical, so the minimum, average and maximum of each per-stroke metric are the per-stroke values of
 * RowingStatistics.test.ts, except the average pace and velocity, which are the segment's distance over its moving time. A time boundary
 * lies at its target time, a distance boundary at the moment the chain reaches that distance; the work, calories and strokes of a segment
 * are those between its boundaries. The sessions without an end pause maximumStrokeTimeBeforePause after the last catch, at 196.07 s, which
 * opens an empty rest split; the others stop at their end, so the totals end there
 */
describe('Test of the SessionManager with the stroke chain and clean data', () => {
  test('TheoreticalModel_01: Correct SessionManager behaviour for an unlimited run, with clean data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.noNoise)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 1)
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 196.02973248975843) // Theoretical value: 196.06748524434448, error: -0.019%
    testTotalLinearDistance(sessionManager, 773.9443005923204) // Theoretical value: 774.0759429471925, error: -0.017%
    testTotalWork(sessionManager, 34173.789826231514) // Theoretical value: 34157.53509973953, error: 0.048%
    testTotalCalories(sessionManager, 48.88227754198607) // Theoretical value: 48.86994291297112, error: 0.025%
    testTotalCaloriesPerMinute(sessionManager, 15.234232778932473) // Theoretical value: 15.229867425289362, error: 0.029%
    testTotalCaloriesPerHour(sessionManager, 914.0539667359483) // Theoretical value: 913.7920455173617, error: 0.029%
    testTotalNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testStrokeState(sessionManager, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 190.03371729920087) // Theoretical value: 190.06748524434448, error: -0.018%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.00000000006126) // Theoretical value: 120, error: 5.1e-11%

    // Session metrics
    testSessionType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testSessionState(sessionManager, 'Paused') // Theoretical value: 'Paused'
    testSessionTime(sessionManager, 196.02973248975843) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionTimeSpentTotal(sessionManager, 196.02973248975843) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionTimeSpentMoving(sessionManager, 196.02973248975843) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 773.9443005923204) // Theoretical value: 774.0759429471925, error: -0.017%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionWorkSinceStart(sessionManager, 34173.789826231514) // Theoretical value: 34157.53509973953, error: 0.048%
    testSessionCaloriesSinceStart(sessionManager, 48.88227754198607) // Theoretical value: 48.86994291297112, error: 0.025%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testSessionMinimumPace(sessionManager, 126.4345451499692) // Theoretical value: 126.11572743287861, error: 0.25%
    testSessionAveragePace(sessionManager, 126.64330775466117) // Theoretical value: 126.64615599461939, error: -0.0022%
    testSessionMaximumPace(sessionManager, 126.02192113301459) // Theoretical value: 126.11572743287861, error: -0.074%
    testSessionMinimumLinearVelocity(sessionManager, 3.954615405203772) // Theoretical value: 3.964612583835829, error: -0.25%
    testSessionAverageLinearVelocity(sessionManager, 3.9480964992530154) // Theoretical value: 3.9480077075631312, error: 0.0022%
    testSessionMaximumLinearVelocity(sessionManager, 3.9675637024471015) // Theoretical value: 3.964612583835829, error: 0.074%
    testSessionMinimumPower(sessionManager, 173.16925669590472) // Theoretical value: 174.48588343261864, error: -0.75%
    testSessionAveragePower(sessionManager, 174.47730523566173) // Theoretical value: 174.48588343261864, error: -0.0049%
    testSessionMaximumPower(sessionManager, 174.87598023551152) // Theoretical value: 174.48588343261864, error: 0.22%
    testSessionMinimumaverageForce(sessionManager, 416.81806953246775) // Theoretical value: 443.3153946513404, error: -5.98%
    testSessionAverageaverageForce(sessionManager, 420.36913086349693) // Theoretical value: 443.3153946513404, error: -5.18%
    testSessionMaximumaverageForce(sessionManager, 435.78991940121205) // Theoretical value: 443.3153946513404, error: -1.70%
    testSessionMinimumStrokedistance(sessionManager, 11.598720163713253) // Theoretical value: 11.637665430710003, error: -0.33%
    testSessionAverageStrokedistance(sessionManager, 11.637071492371362) // Theoretical value: 11.637665430710003, error: -0.0051%
    testSessionMaximumStrokedistance(sessionManager, 11.653690401458768) // Theoretical value: 11.637665430710003, error: 0.14%
    testSessionMinimumStrokerate(sessionManager, 20.360668263727092) // Theoretical value: 20.440246924647763, error: -0.39%
    testSessionAverageStrokerate(sessionManager, 20.44097468109787) // Theoretical value: 20.440246924647763, error: 0.0036%
    testSessionMaximumStrokerate(sessionManager, 20.524085032517718) // Theoretical value: 20.440246924647763, error: 0.41%
    testSessionMinimumDragfactor(sessionManager, 119.9999999999743) // Theoretical value: 120, error: -2.1e-11%
    testSessionAverageDragfactor(sessionManager, 120.00000000001407) // Theoretical value: 120, error: 1.2e-11%
    testSessionMaximumDragfactor(sessionManager, 120.00000000009433) // Theoretical value: 120, error: 7.9e-11%
    testSessionNumberOfIntervals(sessionManager, 1) // Theoretical value: 1, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 0) // Theoretical value: 0
    testIntervalWorkoutStepNumber(sessionManager, 0) // Theoretical value: 0
    testIntervalType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testIntervalTime(sessionManager, 196.02973248975843) // Theoretical value: 196.06748524434448, error: -0.019%
    testIntervalMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalTimeSpentTotal(sessionManager, 196.02973248975843) // Theoretical value: 196.06748524434448, error: -0.019%
    testIntervalTimeSpentMoving(sessionManager, 196.02973248975843) // Theoretical value: 196.06748524434448, error: -0.019%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 773.9443005923204) // Theoretical value: 774.0759429471925, error: -0.017%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalWorkSinceStart(sessionManager, 34173.789826231514) // Theoretical value: 34157.53509973953, error: 0.048%
    testIntervalCaloriesSinceStart(sessionManager, 48.88227754198607) // Theoretical value: 48.86994291297112, error: 0.025%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testIntervalMinimumPace(sessionManager, 126.4345451499692) // Theoretical value: 126.11572743287861, error: 0.25%
    testIntervalAveragePace(sessionManager, 126.64330775466117) // Theoretical value: 126.64615599461939, error: -0.0022%
    testIntervalMaximumPace(sessionManager, 126.02192113301459) // Theoretical value: 126.11572743287861, error: -0.074%
    testIntervalMinimumLinearVelocity(sessionManager, 3.954615405203772) // Theoretical value: 3.964612583835829, error: -0.25%
    testIntervalAverageLinearVelocity(sessionManager, 3.9480964992530154) // Theoretical value: 3.9480077075631312, error: 0.0022%
    testIntervalMaximumLinearVelocity(sessionManager, 3.9675637024471015) // Theoretical value: 3.964612583835829, error: 0.074%
    testIntervalMinimumPower(sessionManager, 173.16925669590472) // Theoretical value: 174.48588343261864, error: -0.75%
    testIntervalAveragePower(sessionManager, 174.47730523566173) // Theoretical value: 174.48588343261864, error: -0.0049%
    testIntervalMaximumPower(sessionManager, 174.87598023551152) // Theoretical value: 174.48588343261864, error: 0.22%
    testIntervalMinimumaverageForce(sessionManager, 416.81806953246775) // Theoretical value: 443.3153946513404, error: -5.98%
    testIntervalAverageaverageForce(sessionManager, 420.36913086349693) // Theoretical value: 443.3153946513404, error: -5.18%
    testIntervalMaximumaverageForce(sessionManager, 435.78991940121205) // Theoretical value: 443.3153946513404, error: -1.70%
    testIntervalMinimumStrokedistance(sessionManager, 11.598720163713253) // Theoretical value: 11.637665430710003, error: -0.33%
    testIntervalAverageStrokedistance(sessionManager, 11.637071492371362) // Theoretical value: 11.637665430710003, error: -0.0051%
    testIntervalMaximumStrokedistance(sessionManager, 11.653690401458768) // Theoretical value: 11.637665430710003, error: 0.14%
    testIntervalMinimumStrokerate(sessionManager, 20.360668263727092) // Theoretical value: 20.440246924647763, error: -0.39%
    testIntervalAverageStrokerate(sessionManager, 20.44097468109787) // Theoretical value: 20.440246924647763, error: 0.0036%
    testIntervalMaximumStrokerate(sessionManager, 20.524085032517718) // Theoretical value: 20.440246924647763, error: 0.41%
    testIntervalMinimumDragfactor(sessionManager, 119.9999999999743) // Theoretical value: 120, error: -2.1e-11%
    testIntervalAverageDragfactor(sessionManager, 120.00000000001407) // Theoretical value: 120, error: 1.2e-11%
    testIntervalMaximumDragfactor(sessionManager, 120.00000000009433) // Theoretical value: 120, error: 7.9e-11%

    // Split metrics
    testSplitNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testSplitType(sessionManager, 'rest') // Theoretical value: 'rest'
    testSplitTime(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitTimeSpentTotal(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentMoving(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 0) // Theoretical value: 0
    testSplitDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitWorkSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 0) // Theoretical value: 0
    testSplitMinimumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitAveragePace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMaximumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMinimumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitAveragePower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumDragfactor(sessionManager, undefined) // Theoretical value: undefined
  }, 120000)

  test('TheoreticalModel_02: Correct SessionManager behaviour for a 30 seconds interval followed by an unlimited run with 100 meter splits, with clean data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.noNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 30
    }
    intervalSettings[1] = {
      type: 'justrow',
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'time')
    testSplitType(sessionManager, 'time')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 196.02973248975843) // Theoretical value: 196.06748524434448, error: -0.019%
    testTotalLinearDistance(sessionManager, 773.9443005923204) // Theoretical value: 774.0759429471925, error: -0.017%
    testTotalWork(sessionManager, 34173.789826231514) // Theoretical value: 34157.53509973953, error: 0.048%
    testTotalCalories(sessionManager, 48.88227754198607) // Theoretical value: 48.86994291297112, error: 0.025%
    testTotalCaloriesPerMinute(sessionManager, 15.234232778932473) // Theoretical value: 15.229867425289362, error: 0.029%
    testTotalCaloriesPerHour(sessionManager, 914.0539667359483) // Theoretical value: 913.7920455173617, error: 0.029%
    testTotalNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testStrokeState(sessionManager, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 190.03371729920087) // Theoretical value: 190.06748524434448, error: -0.018%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.00000000006126) // Theoretical value: 120, error: 5.1e-11%

    // Session metrics
    testSessionType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testSessionState(sessionManager, 'Paused') // Theoretical value: 'Paused'
    testSessionTime(sessionManager, 196.02973248975843) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionTimeSpentTotal(sessionManager, 196.02973248975843) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionTimeSpentMoving(sessionManager, 196.02973248975843) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 773.9443005923204) // Theoretical value: 774.0759429471925, error: -0.017%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionWorkSinceStart(sessionManager, 34173.789826231514) // Theoretical value: 34157.53509973953, error: 0.048%
    testSessionCaloriesSinceStart(sessionManager, 48.88227754198607) // Theoretical value: 48.86994291297112, error: 0.025%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testSessionMinimumPace(sessionManager, 126.4345451499692) // Theoretical value: 126.11572743287861, error: 0.25%
    testSessionAveragePace(sessionManager, 126.64330775466117) // Theoretical value: 126.64615599461939, error: -0.0022%
    testSessionMaximumPace(sessionManager, 126.02192113301459) // Theoretical value: 126.11572743287861, error: -0.074%
    testSessionMinimumLinearVelocity(sessionManager, 3.954615405203772) // Theoretical value: 3.964612583835829, error: -0.25%
    testSessionAverageLinearVelocity(sessionManager, 3.9480964992530154) // Theoretical value: 3.9480077075631312, error: 0.0022%
    testSessionMaximumLinearVelocity(sessionManager, 3.9675637024471015) // Theoretical value: 3.964612583835829, error: 0.074%
    testSessionMinimumPower(sessionManager, 173.16925669590472) // Theoretical value: 174.48588343261864, error: -0.75%
    testSessionAveragePower(sessionManager, 174.47730523566173) // Theoretical value: 174.48588343261864, error: -0.0049%
    testSessionMaximumPower(sessionManager, 174.87598023551152) // Theoretical value: 174.48588343261864, error: 0.22%
    testSessionMinimumaverageForce(sessionManager, 416.81806953246775) // Theoretical value: 443.3153946513404, error: -5.98%
    testSessionAverageaverageForce(sessionManager, 420.36913086349693) // Theoretical value: 443.3153946513404, error: -5.18%
    testSessionMaximumaverageForce(sessionManager, 435.78991940121205) // Theoretical value: 443.3153946513404, error: -1.70%
    testSessionMinimumStrokedistance(sessionManager, 11.598720163713253) // Theoretical value: 11.637665430710003, error: -0.33%
    testSessionAverageStrokedistance(sessionManager, 11.637071492371362) // Theoretical value: 11.637665430710003, error: -0.0051%
    testSessionMaximumStrokedistance(sessionManager, 11.653690401458768) // Theoretical value: 11.637665430710003, error: 0.14%
    testSessionMinimumStrokerate(sessionManager, 20.360668263727092) // Theoretical value: 20.440246924647763, error: -0.39%
    testSessionAverageStrokerate(sessionManager, 20.44097468109787) // Theoretical value: 20.440246924647763, error: 0.0036%
    testSessionMaximumStrokerate(sessionManager, 20.524085032517718) // Theoretical value: 20.440246924647763, error: 0.41%
    testSessionMinimumDragfactor(sessionManager, 119.9999999999743) // Theoretical value: 120, error: -2.1e-11%
    testSessionAverageDragfactor(sessionManager, 120.00000000001407) // Theoretical value: 120, error: 1.2e-11%
    testSessionMaximumDragfactor(sessionManager, 120.00000000009433) // Theoretical value: 120, error: 7.9e-11%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testIntervalTime(sessionManager, 166.02973248975843) // Theoretical value: 166.06748524434448, error: -0.023%
    testIntervalMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalTimeSpentTotal(sessionManager, 166.02973248975843) // Theoretical value: 166.06748524434448, error: -0.023%
    testIntervalTimeSpentMoving(sessionManager, 166.02973248975843) // Theoretical value: 166.06748524434448, error: -0.023%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 654.7766319345155) // Theoretical value: 654.8716236087985, error: -0.015%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalWorkSinceStart(sessionManager, 28918.798018439673) // Theoretical value: 28902.529699779603, error: 0.056%
    testIntervalCaloriesSinceStart(sessionManager, 41.37752343932718) // Theoretical value: 41.365175865390235, error: 0.030%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 55) // Theoretical value: 55, error: 0%
    testIntervalMinimumPace(sessionManager, 126.14455329201907) // Theoretical value: 126.11572743287861, error: 0.023%
    testIntervalAveragePace(sessionManager, 126.78348950788696) // Theoretical value: 126.7939236160494, error: -0.0082%
    testIntervalMaximumPace(sessionManager, 126.08634226288034) // Theoretical value: 126.11572743287861, error: -0.023%
    testIntervalMinimumLinearVelocity(sessionManager, 3.963706612385571) // Theoretical value: 3.964612583835829, error: -0.023%
    testIntervalAverageLinearVelocity(sessionManager, 3.9437311746250363) // Theoretical value: 3.9434066376404076, error: 0.0082%
    testIntervalMaximumLinearVelocity(sessionManager, 3.965536560316251) // Theoretical value: 3.964612583835829, error: 0.023%
    testIntervalMinimumPower(sessionManager, 174.36629317510472) // Theoretical value: 174.48588343261864, error: -0.069%
    testIntervalAveragePower(sessionManager, 174.48593587719742) // Theoretical value: 174.48588343261864, error: 0.000030%
    testIntervalMaximumPower(sessionManager, 174.60790792324056) // Theoretical value: 174.48588343261864, error: 0.070%
    testIntervalMinimumaverageForce(sessionManager, 416.81806953246775) // Theoretical value: 443.3153946513404, error: -5.98%
    testIntervalAverageaverageForce(sessionManager, 420.088916765674) // Theoretical value: 443.3153946513404, error: -5.24%
    testIntervalMaximumaverageForce(sessionManager, 422.5090786872023) // Theoretical value: 443.3153946513404, error: -4.69%
    testIntervalMinimumStrokedistance(sessionManager, 11.617043576293353) // Theoretical value: 11.637665430710003, error: -0.18%
    testIntervalAverageStrokedistance(sessionManager, 11.637699059567653) // Theoretical value: 11.637665430710003, error: 0.00029%
    testIntervalMaximumStrokedistance(sessionManager, 11.653690401458768) // Theoretical value: 11.637665430710003, error: 0.14%
    testIntervalMinimumStrokerate(sessionManager, 20.411823028074384) // Theoretical value: 20.440246924647763, error: -0.14%
    testIntervalAverageStrokerate(sessionManager, 20.440209587395255) // Theoretical value: 20.440246924647763, error: -0.00018%
    testIntervalMaximumStrokerate(sessionManager, 20.47693822640457) // Theoretical value: 20.440246924647763, error: 0.18%
    testIntervalMinimumDragfactor(sessionManager, 119.9999999999743) // Theoretical value: 120, error: -2.1e-11%
    testIntervalAverageDragfactor(sessionManager, 120.00000000001667) // Theoretical value: 120, error: 1.4e-11%
    testIntervalMaximumDragfactor(sessionManager, 120.00000000009433) // Theoretical value: 120, error: 7.9e-11%

    // Split metrics
    testSplitNumber(sessionManager, 8) // Theoretical value: 8, error: 0%
    testSplitType(sessionManager, 'rest') // Theoretical value: 'rest'
    testSplitTime(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitTimeSpentTotal(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentMoving(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 0) // Theoretical value: 0
    testSplitDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitWorkSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 0) // Theoretical value: 0
    testSplitMinimumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitAveragePace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMaximumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMinimumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitAveragePower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumDragfactor(sessionManager, undefined) // Theoretical value: undefined
  }, 120000)

  test('TheoreticalModel_03: Correct SessionManager behaviour for a 30 seconds interval followed by a 30 seconds interval with 100 meter splits, with clean data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.noNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 30
    }
    intervalSettings[1] = {
      type: 'time',
      targetTime: 30,
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'time')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'time')
    testSplitType(sessionManager, 'time')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 60.00234529957361) // Theoretical value: 60, error: 0.0039%
    testTotalLinearDistance(sessionManager, 238.13106990144288) // Theoretical value: 238.15876280052285, error: -0.012%
    testTotalWork(sessionManager, 10510.836314263288) // Theoretical value: 10510.010799919855, error: 0.0079%
    testTotalCalories(sessionManager, 15.010515740929504) // Theoretical value: 15.009534095161767, error: 0.0065%
    testTotalCaloriesPerMinute(sessionManager, 15.219523155715468) // Theoretical value: 15.229867425289362, error: -0.068%
    testTotalCaloriesPerHour(sessionManager, 913.171389342928) // Theoretical value: 913.7920455173617, error: -0.068%
    testTotalNumberOfStrokes(sessionManager, 20) // Theoretical value: 20, error: 0%
    testStrokeState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 57.94482871795352) // Theoretical value: 57.97514751704338, error: -0.052%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 119.99999999999088) // Theoretical value: 120, error: -7.6e-12%

    // Session metrics
    testSessionType(sessionManager, 'time') // Theoretical value: 'time'
    testSessionState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testSessionTime(sessionManager, 60.00234529957361) // Theoretical value: 60, error: 0.0039%
    testSessionMovingTimeTarget(sessionManager, 60) // Theoretical value: 60, error: 0%
    testSessionMovingTimeToEnd(sessionManager, -0.0023452995736121807) // Theoretical value: 0
    testSessionMovingTimeProjectedEnd(sessionManager, 60) // Theoretical value: 60, error: 0%
    testSessionTimeSpentTotal(sessionManager, 60.00234529957361) // Theoretical value: 60, error: 0.0039%
    testSessionTimeSpentMoving(sessionManager, 60.00234529957361) // Theoretical value: 60, error: 0.0039%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 238.13106990144288) // Theoretical value: 238.15876280052285, error: -0.012%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, 237.90677646518895) // Theoretical value: 238.15876280052285, error: -0.11%
    testSessionWorkSinceStart(sessionManager, 10510.836314263288) // Theoretical value: 10510.010799919855, error: 0.0079%
    testSessionCaloriesSinceStart(sessionManager, 15.010515740929504) // Theoretical value: 15.009534095161767, error: 0.0065%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 20) // Theoretical value: 20, error: 0%
    testSessionMinimumPace(sessionManager, 126.4345451499692) // Theoretical value: 126.11572743287861, error: 0.25%
    testSessionAveragePace(sessionManager, 125.98596504943104) // Theoretical value: 125.9663916927861, error: 0.016%
    testSessionMaximumPace(sessionManager, 126.02192113301459) // Theoretical value: 126.11572743287861, error: -0.074%
    testSessionMinimumLinearVelocity(sessionManager, 3.954615405203772) // Theoretical value: 3.964612583835829, error: -0.25%
    testSessionAverageLinearVelocity(sessionManager, 3.9686960353387235) // Theoretical value: 3.9693127133420476, error: -0.016%
    testSessionMaximumLinearVelocity(sessionManager, 3.9675637024471015) // Theoretical value: 3.964612583835829, error: 0.074%
    testSessionMinimumPower(sessionManager, 173.16925669590472) // Theoretical value: 174.48588343261864, error: -0.75%
    testSessionAveragePower(sessionManager, 174.4541849628433) // Theoretical value: 174.48588343261864, error: -0.018%
    testSessionMaximumPower(sessionManager, 174.87598023551152) // Theoretical value: 174.48588343261864, error: 0.22%
    testSessionMinimumaverageForce(sessionManager, 416.81806953246775) // Theoretical value: 443.3153946513404, error: -5.98%
    testSessionAverageaverageForce(sessionManager, 420.96892442256427) // Theoretical value: 443.3153946513404, error: -5.04%
    testSessionMaximumaverageForce(sessionManager, 435.78991940121205) // Theoretical value: 443.3153946513404, error: -1.70%
    testSessionMinimumStrokedistance(sessionManager, 11.598720163713253) // Theoretical value: 11.637665430710003, error: -0.33%
    testSessionAverageStrokedistance(sessionManager, 11.635836819966569) // Theoretical value: 11.637665430710003, error: -0.016%
    testSessionMaximumStrokedistance(sessionManager, 11.653690401456004) // Theoretical value: 11.637665430710003, error: 0.14%
    testSessionMinimumStrokerate(sessionManager, 20.360668263727092) // Theoretical value: 20.440246924647763, error: -0.39%
    testSessionAverageStrokerate(sessionManager, 20.442240312588527) // Theoretical value: 20.440246924647763, error: 0.0098%
    testSessionMaximumStrokerate(sessionManager, 20.524085032517718) // Theoretical value: 20.440246924647763, error: 0.41%
    testSessionMinimumDragfactor(sessionManager, 119.9999999999743) // Theoretical value: 120, error: -2.1e-11%
    testSessionAverageDragfactor(sessionManager, 119.9999999999917) // Theoretical value: 120, error: -6.9e-12%
    testSessionMaximumDragfactor(sessionManager, 120.00000000000247) // Theoretical value: 120, error: 2.1e-12%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'time') // Theoretical value: 'time'
    testIntervalTime(sessionManager, 30.002345299573612) // Theoretical value: 30, error: 0.0078%
    testIntervalMovingTimeTarget(sessionManager, 30) // Theoretical value: 30, error: 0%
    testIntervalMovingTimeToEnd(sessionManager, -0.0023452995736121807) // Theoretical value: 0
    testIntervalMovingTimeProjectedEnd(sessionManager, 30) // Theoretical value: 30, error: 0%
    testIntervalTimeSpentTotal(sessionManager, 30.002345299573612) // Theoretical value: 30, error: 0.0078%
    testIntervalTimeSpentMoving(sessionManager, 30.002345299573612) // Theoretical value: 30, error: 0.0078%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 118.96340124363807) // Theoretical value: 118.95444346212884, error: 0.0075%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, 118.73910780738414) // Theoretical value: 118.95444346212884, error: -0.18%
    testIntervalWorkSinceStart(sessionManager, 5255.844506471446) // Theoretical value: 5255.005399959928, error: 0.016%
    testIntervalCaloriesSinceStart(sessionManager, 7.505761638270608) // Theoretical value: 7.504767047580883, error: 0.013%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 10) // Theoretical value: 10, error: 0%
    testIntervalMinimumPace(sessionManager, 126.14455303195605) // Theoretical value: 126.11572743287861, error: 0.023%
    testIntervalAveragePace(sessionManager, 126.09905645740807) // Theoretical value: 126.09869428522444, error: 0.00029%
    testIntervalMaximumPace(sessionManager, 126.08634620406521) // Theoretical value: 126.11572743287861, error: -0.023%
    testIntervalMinimumLinearVelocity(sessionManager, 3.9637066205572555) // Theoretical value: 3.964612583835829, error: -0.023%
    testIntervalAverageLinearVelocity(sessionManager, 3.9651367270054303) // Theoretical value: 3.9651481154042947, error: -0.00029%
    testIntervalMaximumLinearVelocity(sessionManager, 3.965536436362205) // Theoretical value: 3.964612583835829, error: 0.023%
    testIntervalMinimumPower(sessionManager, 174.36629425492862) // Theoretical value: 174.48588343261864, error: -0.069%
    testIntervalAveragePower(sessionManager, 174.47968923211187) // Theoretical value: 174.48588343261864, error: -0.0035%
    testIntervalMaximumPower(sessionManager, 174.6078915439225) // Theoretical value: 174.48588343261864, error: 0.070%
    testIntervalMinimumaverageForce(sessionManager, 416.81806953246775) // Theoretical value: 443.3153946513404, error: -5.98%
    testIntervalAverageaverageForce(sessionManager, 419.99755076565344) // Theoretical value: 443.3153946513404, error: -5.26%
    testIntervalMaximumaverageForce(sessionManager, 422.12775321078465) // Theoretical value: 443.3153946513404, error: -4.78%
    testIntervalMinimumStrokedistance(sessionManager, 11.617043576293353) // Theoretical value: 11.637665430710003, error: -0.18%
    testIntervalAverageStrokedistance(sessionManager, 11.638115500761637) // Theoretical value: 11.637665430710003, error: 0.0039%
    testIntervalMaximumStrokedistance(sessionManager, 11.653690401455828) // Theoretical value: 11.637665430710003, error: 0.14%
    testIntervalMinimumStrokerate(sessionManager, 20.411825075824748) // Theoretical value: 20.440246924647763, error: -0.14%
    testIntervalAverageStrokerate(sessionManager, 20.439234647140296) // Theoretical value: 20.440246924647763, error: -0.0050%
    testIntervalMaximumStrokerate(sessionManager, 20.476935574611456) // Theoretical value: 20.440246924647763, error: 0.18%
    testIntervalMinimumDragfactor(sessionManager, 119.9999999999743) // Theoretical value: 120, error: -2.1e-11%
    testIntervalAverageDragfactor(sessionManager, 119.99999999998363) // Theoretical value: 120, error: -1.4e-11%
    testIntervalMaximumDragfactor(sessionManager, 119.99999999999677) // Theoretical value: 120, error: -2.7e-12%

    // Split metrics
    testSplitNumber(sessionManager, 2) // Theoretical value: 2, error: 0%
    testSplitType(sessionManager, 'distance') // Theoretical value: 'distance'
    testSplitTime(sessionManager, 4.670758198718602) // Theoretical value: 4.668404186068393, error: 0.050%
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeProjectedEnd(sessionManager, 24.933254040171455) // Theoretical value: 25.10738515238274, error: -0.69%
    testSplitTimeSpentTotal(sessionManager, 4.670758198718602) // Theoretical value: 4.668404186068393, error: 0.050%
    testSplitTimeSpentMoving(sessionManager, 4.670758198718602) // Theoretical value: 4.668404186068393, error: 0.050%
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 18.96340124363806) // Theoretical value: 18.954443462128836, error: 0.047%
    testSplitDistanceToEnd(sessionManager, 81.03659875636194) // Theoretical value: 81.04555653787119, error: -0.011%
    testSplitDistanceTarget(sessionManager, 100) // Theoretical value: 100, error: 0%
    testSplitDistanceProjectedEnd(sessionManager, 100) // Theoretical value: 100, error: 0%
    testSplitWorkSinceStart(sessionManager, 888.877249716983) // Theoretical value: 889.2659118565425, error: -0.044%
    testSplitCaloriesSinceStart(sessionManager, 1.231049677273747) // Theoretical value: 1.2359535982262155, error: -0.40%
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 1) // Theoretical value: 1, error: 0%
    testSplitMinimumPace(sessionManager, 126.14455274023553) // Theoretical value: 126.11572743287861, error: 0.023%
    testSplitAveragePace(sessionManager, 123.15191084947307) // Theoretical value: 123.14801527662658, error: 0.0032%
    testSplitMaximumPace(sessionManager, 126.11762591353427) // Theoretical value: 126.11572743287861, error: 0.0015%
    testSplitMinimumLinearVelocity(sessionManager, 3.9637066297236805) // Theoretical value: 3.964612583835829, error: -0.023%
    testSplitAverageLinearVelocity(sessionManager, 4.060026324813939) // Theoretical value: 4.0601547566710945, error: -0.0032%
    testSplitMaximumLinearVelocity(sessionManager, 3.964552903515627) // Theoretical value: 3.964612583835829, error: -0.0015%
    testSplitMinimumPower(sessionManager, 174.36629546621555) // Theoretical value: 174.48588343261864, error: -0.069%
    testSplitAveragePower(sessionManager, 174.40361480903076) // Theoretical value: 174.48588343261864, error: -0.047%
    testSplitMaximumPower(sessionManager, 174.4780250638085) // Theoretical value: 174.48588343261864, error: -0.0045%
    testSplitMinimumaverageForce(sessionManager, 421.6613412557541) // Theoretical value: 443.3153946513404, error: -4.88%
    testSplitAverageaverageForce(sessionManager, 421.81339739719425) // Theoretical value: 443.3153946513404, error: -4.85%
    testSplitMaximumaverageForce(sessionManager, 422.1175096800745) // Theoretical value: 443.3153946513404, error: -4.78%
    testSplitMinimumStrokedistance(sessionManager, 11.635366988874658) // Theoretical value: 11.637665430710003, error: -0.020%
    testSplitAverageStrokedistance(sessionManager, 11.64147479306834) // Theoretical value: 11.637665430710003, error: 0.033%
    testSplitMaximumStrokedistance(sessionManager, 11.653690401455645) // Theoretical value: 11.637665430710003, error: 0.14%
    testSplitMinimumStrokerate(sessionManager, 20.411831476371816) // Theoretical value: 20.440246924647763, error: -0.14%
    testSplitAverageStrokerate(sessionManager, 20.430355693211183) // Theoretical value: 20.440246924647763, error: -0.048%
    testSplitMaximumStrokerate(sessionManager, 20.439622271303378) // Theoretical value: 20.440246924647763, error: -0.0031%
    testSplitMinimumDragfactor(sessionManager, 119.99999999999065) // Theoretical value: 120, error: -7.8e-12%
    testSplitAverageDragfactor(sessionManager, 119.99999999999079) // Theoretical value: 120, error: -7.7e-12%
    testSplitMaximumDragfactor(sessionManager, 119.99999999999088) // Theoretical value: 120, error: -7.6e-12%
  }, 120000)

  test('TheoreticalModel_04: Correct SessionManager behaviour for a 60 seconds interval followed by an unlimited run, with clean data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.noNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 60
    }
    intervalSettings[1] = {
      type: 'justrow'
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'time')
    testSplitType(sessionManager, 'time')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 196.02973248975843) // Theoretical value: 196.06748524434448, error: -0.019%
    testTotalLinearDistance(sessionManager, 773.9443005923204) // Theoretical value: 774.0759429471925, error: -0.017%
    testTotalWork(sessionManager, 34173.789826231514) // Theoretical value: 34157.53509973953, error: 0.048%
    testTotalCalories(sessionManager, 48.88227754198607) // Theoretical value: 48.86994291297112, error: 0.025%
    testTotalCaloriesPerMinute(sessionManager, 15.234232778932473) // Theoretical value: 15.229867425289362, error: 0.029%
    testTotalCaloriesPerHour(sessionManager, 914.0539667359483) // Theoretical value: 913.7920455173617, error: 0.029%
    testTotalNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testStrokeState(sessionManager, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 190.03371729920087) // Theoretical value: 190.06748524434448, error: -0.018%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.00000000006126) // Theoretical value: 120, error: 5.1e-11%

    // Session metrics
    testSessionType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testSessionState(sessionManager, 'Paused') // Theoretical value: 'Paused'
    testSessionTime(sessionManager, 196.02973248975843) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionTimeSpentTotal(sessionManager, 196.02973248975843) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionTimeSpentMoving(sessionManager, 196.02973248975843) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 773.9443005923204) // Theoretical value: 774.0759429471925, error: -0.017%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionWorkSinceStart(sessionManager, 34173.789826231514) // Theoretical value: 34157.53509973953, error: 0.048%
    testSessionCaloriesSinceStart(sessionManager, 48.88227754198607) // Theoretical value: 48.86994291297112, error: 0.025%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testSessionMinimumPace(sessionManager, 126.4345451499692) // Theoretical value: 126.11572743287861, error: 0.25%
    testSessionAveragePace(sessionManager, 126.64330775466117) // Theoretical value: 126.64615599461939, error: -0.0022%
    testSessionMaximumPace(sessionManager, 126.02192113301459) // Theoretical value: 126.11572743287861, error: -0.074%
    testSessionMinimumLinearVelocity(sessionManager, 3.954615405203772) // Theoretical value: 3.964612583835829, error: -0.25%
    testSessionAverageLinearVelocity(sessionManager, 3.9480964992530154) // Theoretical value: 3.9480077075631312, error: 0.0022%
    testSessionMaximumLinearVelocity(sessionManager, 3.9675637024471015) // Theoretical value: 3.964612583835829, error: 0.074%
    testSessionMinimumPower(sessionManager, 173.16925669590472) // Theoretical value: 174.48588343261864, error: -0.75%
    testSessionAveragePower(sessionManager, 174.47730523566173) // Theoretical value: 174.48588343261864, error: -0.0049%
    testSessionMaximumPower(sessionManager, 174.87598023551152) // Theoretical value: 174.48588343261864, error: 0.22%
    testSessionMinimumaverageForce(sessionManager, 416.81806953246775) // Theoretical value: 443.3153946513404, error: -5.98%
    testSessionAverageaverageForce(sessionManager, 420.36913086349693) // Theoretical value: 443.3153946513404, error: -5.18%
    testSessionMaximumaverageForce(sessionManager, 435.78991940121205) // Theoretical value: 443.3153946513404, error: -1.70%
    testSessionMinimumStrokedistance(sessionManager, 11.598720163713253) // Theoretical value: 11.637665430710003, error: -0.33%
    testSessionAverageStrokedistance(sessionManager, 11.637071492371362) // Theoretical value: 11.637665430710003, error: -0.0051%
    testSessionMaximumStrokedistance(sessionManager, 11.653690401458768) // Theoretical value: 11.637665430710003, error: 0.14%
    testSessionMinimumStrokerate(sessionManager, 20.360668263727092) // Theoretical value: 20.440246924647763, error: -0.39%
    testSessionAverageStrokerate(sessionManager, 20.44097468109787) // Theoretical value: 20.440246924647763, error: 0.0036%
    testSessionMaximumStrokerate(sessionManager, 20.524085032517718) // Theoretical value: 20.440246924647763, error: 0.41%
    testSessionMinimumDragfactor(sessionManager, 119.9999999999743) // Theoretical value: 120, error: -2.1e-11%
    testSessionAverageDragfactor(sessionManager, 120.00000000001407) // Theoretical value: 120, error: 1.2e-11%
    testSessionMaximumDragfactor(sessionManager, 120.00000000009433) // Theoretical value: 120, error: 7.9e-11%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testIntervalTime(sessionManager, 136.02973248975843) // Theoretical value: 136.06748524434448, error: -0.028%
    testIntervalMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalTimeSpentTotal(sessionManager, 136.02973248975843) // Theoretical value: 136.06748524434448, error: -0.028%
    testIntervalTimeSpentMoving(sessionManager, 136.02973248975843) // Theoretical value: 136.06748524434448, error: -0.028%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 535.8221888645081) // Theoretical value: 535.9171801466697, error: -0.018%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalWorkSinceStart(sessionManager, 23662.953511968226) // Theoretical value: 23647.524299819674, error: 0.065%
    testIntervalCaloriesSinceStart(sessionManager, 33.8719572426877) // Theoretical value: 33.86040881780935, error: 0.034%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 45) // Theoretical value: 45, error: 0%
    testIntervalMinimumPace(sessionManager, 126.14455329201907) // Theoretical value: 126.11572743287861, error: 0.023%
    testIntervalAveragePace(sessionManager, 126.93551640519678) // Theoretical value: 126.94823965813669, error: -0.010%
    testIntervalMaximumPace(sessionManager, 126.08634226288034) // Theoretical value: 126.11572743287861, error: -0.023%
    testIntervalMinimumLinearVelocity(sessionManager, 3.963706612385571) // Theoretical value: 3.964612583835829, error: -0.023%
    testIntervalAverageLinearVelocity(sessionManager, 3.9390078849478716) // Theoretical value: 3.938613102052201, error: 0.010%
    testIntervalMaximumLinearVelocity(sessionManager, 3.965536560316251) // Theoretical value: 3.964612583835829, error: 0.023%
    testIntervalMinimumPower(sessionManager, 174.36629317510472) // Theoretical value: 174.48588343261864, error: -0.069%
    testIntervalAveragePower(sessionManager, 174.48732402054986) // Theoretical value: 174.48588343261864, error: 0.00083%
    testIntervalMaximumPower(sessionManager, 174.60790792324056) // Theoretical value: 174.48588343261864, error: 0.070%
    testIntervalMinimumaverageForce(sessionManager, 417.13484158380544) // Theoretical value: 443.3153946513404, error: -5.91%
    testIntervalAverageaverageForce(sessionManager, 420.10922032123415) // Theoretical value: 443.3153946513404, error: -5.23%
    testIntervalMaximumaverageForce(sessionManager, 422.5090786872023) // Theoretical value: 443.3153946513404, error: -4.69%
    testIntervalMinimumStrokedistance(sessionManager, 11.61704357629365) // Theoretical value: 11.637665430710003, error: -0.18%
    testIntervalAverageStrokedistance(sessionManager, 11.637606517080112) // Theoretical value: 11.637665430710003, error: -0.00051%
    testIntervalMaximumStrokedistance(sessionManager, 11.653690401458768) // Theoretical value: 11.637665430710003, error: 0.14%
    testIntervalMinimumStrokerate(sessionManager, 20.411823028074384) // Theoretical value: 20.440246924647763, error: -0.14%
    testIntervalAverageStrokerate(sessionManager, 20.44042624078524) // Theoretical value: 20.440246924647763, error: 0.00088%
    testIntervalMaximumStrokerate(sessionManager, 20.47693822640457) // Theoretical value: 20.440246924647763, error: 0.18%
    testIntervalMinimumDragfactor(sessionManager, 119.99999999997894) // Theoretical value: 120, error: -1.8e-11%
    testIntervalAverageDragfactor(sessionManager, 120.00000000002407) // Theoretical value: 120, error: 2.0e-11%
    testIntervalMaximumDragfactor(sessionManager, 120.00000000009433) // Theoretical value: 120, error: 7.9e-11%

    // Split metrics
    testSplitNumber(sessionManager, 2) // Theoretical value: 2, error: 0%
    testSplitType(sessionManager, 'rest') // Theoretical value: 'rest'
    testSplitTime(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitTimeSpentTotal(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentMoving(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 0) // Theoretical value: 0
    testSplitDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitWorkSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 0) // Theoretical value: 0
    testSplitMinimumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitAveragePace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMaximumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMinimumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitAveragePower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumDragfactor(sessionManager, undefined) // Theoretical value: undefined
  }, 120000)

  test('TheoreticalModel_05: Correct SessionManager behaviour for a 60 seconds interval followed by a 100 seconds interval with 25 seconds splits, with clean data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.noNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 60
    }
    intervalSettings[1] = {
      type: 'time',
      targetTime: 100,
      split: {
        type: 'time',
        targetTime: 25
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'time')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'time')
    testSplitType(sessionManager, 'time')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 160.0084283040713) // Theoretical value: 160, error: 0.0053%
    testTotalLinearDistance(sessionManager, 634.5764245019341) // Theoretical value: 634.5817135763349, error: -0.00083%
    testTotalWork(sessionManager, 28389.038244882646) // Theoretical value: 28377.02915978361, error: 0.042%
    testTotalCalories(sessionManager, 40.37121497284656) // Theoretical value: 40.35907539027011, error: 0.030%
    testTotalCaloriesPerMinute(sessionManager, 15.232606151364497) // Theoretical value: 15.229867425289362, error: 0.018%
    testTotalCaloriesPerHour(sessionManager, 913.9563690818698) // Theoretical value: 913.7920455173617, error: 0.018%
    testTotalNumberOfStrokes(sessionManager, 54) // Theoretical value: 54, error: 0%
    testStrokeState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 157.74651106162725) // Theoretical value: 157.77824713322644, error: -0.020%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.0000000000665) // Theoretical value: 120, error: 5.5e-11%

    // Session metrics
    testSessionType(sessionManager, 'time') // Theoretical value: 'time'
    testSessionState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testSessionTime(sessionManager, 160.0084283040713) // Theoretical value: 160, error: 0.0053%
    testSessionMovingTimeTarget(sessionManager, 160) // Theoretical value: 160, error: 0%
    testSessionMovingTimeToEnd(sessionManager, -0.008428304071287585) // Theoretical value: 0
    testSessionMovingTimeProjectedEnd(sessionManager, 160) // Theoretical value: 160, error: 0%
    testSessionTimeSpentTotal(sessionManager, 160.0084283040713) // Theoretical value: 160, error: 0.0053%
    testSessionTimeSpentMoving(sessionManager, 160.0084283040713) // Theoretical value: 160, error: 0.0053%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 634.5764245019341) // Theoretical value: 634.5817135763349, error: -0.00083%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, 634.3736181347653) // Theoretical value: 634.5817135763349, error: -0.033%
    testSessionWorkSinceStart(sessionManager, 28389.038244882646) // Theoretical value: 28377.02915978361, error: 0.042%
    testSessionCaloriesSinceStart(sessionManager, 40.37121497284656) // Theoretical value: 40.35907539027011, error: 0.030%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 54) // Theoretical value: 54, error: 0%
    testSessionMinimumPace(sessionManager, 126.4345451499692) // Theoretical value: 126.11572743287861, error: 0.25%
    testSessionAveragePace(sessionManager, 126.07498649958404) // Theoretical value: 126.06729486284932, error: 0.0061%
    testSessionMaximumPace(sessionManager, 126.02192113301459) // Theoretical value: 126.11572743287861, error: -0.074%
    testSessionMinimumLinearVelocity(sessionManager, 3.954615405203772) // Theoretical value: 3.964612583835829, error: -0.25%
    testSessionAverageLinearVelocity(sessionManager, 3.965893742147255) // Theoretical value: 3.966135709852093, error: -0.0061%
    testSessionMaximumLinearVelocity(sessionManager, 3.9675637024471015) // Theoretical value: 3.964612583835829, error: 0.074%
    testSessionMinimumPower(sessionManager, 173.16925669590472) // Theoretical value: 174.48588343261864, error: -0.75%
    testSessionAveragePower(sessionManager, 174.4754621194379) // Theoretical value: 174.48588343261864, error: -0.0060%
    testSessionMaximumPower(sessionManager, 174.87598023551152) // Theoretical value: 174.48588343261864, error: 0.22%
    testSessionMinimumaverageForce(sessionManager, 416.81806953246775) // Theoretical value: 443.3153946513404, error: -5.98%
    testSessionAverageaverageForce(sessionManager, 420.4437040643685) // Theoretical value: 443.3153946513404, error: -5.16%
    testSessionMaximumaverageForce(sessionManager, 435.78991940121205) // Theoretical value: 443.3153946513404, error: -1.70%
    testSessionMinimumStrokedistance(sessionManager, 11.598720163713253) // Theoretical value: 11.637665430710003, error: -0.33%
    testSessionAverageStrokedistance(sessionManager, 11.63707945734074) // Theoretical value: 11.637665430710003, error: -0.0050%
    testSessionMaximumStrokedistance(sessionManager, 11.653690401458473) // Theoretical value: 11.637665430710003, error: 0.14%
    testSessionMinimumStrokerate(sessionManager, 20.360668263727092) // Theoretical value: 20.440246924647763, error: -0.39%
    testSessionAverageStrokerate(sessionManager, 20.440888408601708) // Theoretical value: 20.440246924647763, error: 0.0031%
    testSessionMaximumStrokerate(sessionManager, 20.524085032517718) // Theoretical value: 20.440246924647763, error: 0.41%
    testSessionMinimumDragfactor(sessionManager, 119.9999999999743) // Theoretical value: 120, error: -2.1e-11%
    testSessionAverageDragfactor(sessionManager, 120.00000000000692) // Theoretical value: 120, error: 5.8e-12%
    testSessionMaximumDragfactor(sessionManager, 120.00000000008446) // Theoretical value: 120, error: 7.0e-11%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'time') // Theoretical value: 'time'
    testIntervalTime(sessionManager, 100.00842830407129) // Theoretical value: 100, error: 0.0084%
    testIntervalMovingTimeTarget(sessionManager, 100) // Theoretical value: 100, error: 0%
    testIntervalMovingTimeToEnd(sessionManager, -0.008428304071287585) // Theoretical value: 0
    testIntervalMovingTimeProjectedEnd(sessionManager, 100) // Theoretical value: 100, error: 0%
    testIntervalTimeSpentTotal(sessionManager, 100.00842830407129) // Theoretical value: 100, error: 0.0084%
    testIntervalTimeSpentMoving(sessionManager, 100.00842830407129) // Theoretical value: 100, error: 0.0084%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 396.45431277412183) // Theoretical value: 396.42295077581207, error: 0.0079%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, 396.251506406953) // Theoretical value: 396.42295077581207, error: -0.043%
    testIntervalWorkSinceStart(sessionManager, 17878.201930619358) // Theoretical value: 17867.018359863756, error: 0.063%
    testIntervalCaloriesSinceStart(sessionManager, 25.360894673548188) // Theoretical value: 25.349541295108338, error: 0.045%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 34) // Theoretical value: 34, error: 0%
    testIntervalMinimumPace(sessionManager, 126.14455329201907) // Theoretical value: 126.11572743287861, error: 0.023%
    testIntervalAveragePace(sessionManager, 126.12856649771227) // Theoretical value: 126.12791439584524, error: 0.00052%
    testIntervalMaximumPace(sessionManager, 126.08634226288034) // Theoretical value: 126.11572743287861, error: -0.023%
    testIntervalMinimumLinearVelocity(sessionManager, 3.963706612385571) // Theoretical value: 3.964612583835829, error: -0.023%
    testIntervalAverageLinearVelocity(sessionManager, 3.964209012151653) // Theoretical value: 3.964229507758121, error: -0.00052%
    testIntervalMaximumLinearVelocity(sessionManager, 3.965536560316251) // Theoretical value: 3.964612583835829, error: 0.023%
    testIntervalMinimumPower(sessionManager, 174.36629317510472) // Theoretical value: 174.48588343261864, error: -0.069%
    testIntervalAveragePower(sessionManager, 174.48766519454375) // Theoretical value: 174.48588343261864, error: 0.0010%
    testIntervalMaximumPower(sessionManager, 174.60790792324056) // Theoretical value: 174.48588343261864, error: 0.070%
    testIntervalMinimumaverageForce(sessionManager, 417.13484158380544) // Theoretical value: 443.3153946513404, error: -5.91%
    testIntervalAverageaverageForce(sessionManager, 420.1424747412854) // Theoretical value: 443.3153946513404, error: -5.23%
    testIntervalMaximumaverageForce(sessionManager, 422.5090786872023) // Theoretical value: 443.3153946513404, error: -4.69%
    testIntervalMinimumStrokedistance(sessionManager, 11.61704357629365) // Theoretical value: 11.637665430710003, error: -0.18%
    testIntervalAverageStrokedistance(sessionManager, 11.63779214642298) // Theoretical value: 11.637665430710003, error: 0.0011%
    testIntervalMaximumStrokedistance(sessionManager, 11.653690401458473) // Theoretical value: 11.637665430710003, error: 0.14%
    testIntervalMinimumStrokerate(sessionManager, 20.411823028074384) // Theoretical value: 20.440246924647763, error: -0.14%
    testIntervalAverageStrokerate(sessionManager, 20.440113051903378) // Theoretical value: 20.440246924647763, error: -0.00065%
    testIntervalMaximumStrokerate(sessionManager, 20.47693822640457) // Theoretical value: 20.440246924647763, error: 0.18%
    testIntervalMinimumDragfactor(sessionManager, 119.99999999997894) // Theoretical value: 120, error: -1.8e-11%
    testIntervalAverageDragfactor(sessionManager, 120.00000000001599) // Theoretical value: 120, error: 1.3e-11%
    testIntervalMaximumDragfactor(sessionManager, 120.00000000008446) // Theoretical value: 120, error: 7.0e-11%

    // Split metrics
    testSplitNumber(sessionManager, 4) // Theoretical value: 4, error: 0%
    testSplitType(sessionManager, 'time') // Theoretical value: 'time'
    testSplitTime(sessionManager, 25.008428304071288) // Theoretical value: 25, error: 0.034%
    testSplitMovingTimeTarget(sessionManager, 25) // Theoretical value: 25, error: 0%
    testSplitMovingTimeToEnd(sessionManager, -0.008428304071287585) // Theoretical value: 0
    testSplitMovingTimeProjectedEnd(sessionManager, 25) // Theoretical value: 25, error: 0%
    testSplitTimeSpentTotal(sessionManager, 25.008428304071288) // Theoretical value: 25, error: 0.034%
    testSplitTimeSpentMoving(sessionManager, 25.008428304071288) // Theoretical value: 25, error: 0.034%
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 99.40806923172909) // Theoretical value: 99.37670962158177, error: 0.032%
    testSplitDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceProjectedEnd(sessionManager, 99.20526286456027) // Theoretical value: 99.37670962158177, error: -0.17%
    testSplitWorkSinceStart(sessionManager, 4212.246136603502) // Theoretical value: 4206.60687733291, error: 0.13%
    testSplitCaloriesSinceStart(sessionManager, 6.095175750835658) // Theoretical value: 6.089625597459914, error: 0.091%
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 8) // Theoretical value: 8, error: 0%
    testSplitMinimumPace(sessionManager, 126.1445527085385) // Theoretical value: 126.11572743287861, error: 0.023%
    testSplitAveragePace(sessionManager, 125.78671176971766) // Theoretical value: 125.78399956689005, error: 0.0022%
    testSplitMaximumPace(sessionManager, 126.08635110477026) // Theoretical value: 126.11572743287861, error: -0.023%
    testSplitMinimumLinearVelocity(sessionManager, 3.9637066307196624) // Theoretical value: 3.964612583835829, error: -0.023%
    testSplitAverageLinearVelocity(sessionManager, 3.9749826747627233) // Theoretical value: 3.975068384863271, error: -0.0022%
    testSplitMaximumLinearVelocity(sessionManager, 3.96553628223034) // Theoretical value: 3.964612583835829, error: 0.023%
    testSplitMinimumPower(sessionManager, 174.3662955978293) // Theoretical value: 174.48588343261864, error: -0.069%
    testSplitAveragePower(sessionManager, 174.4854859838975) // Theoretical value: 174.48588343261864, error: -0.00023%
    testSplitMaximumPower(sessionManager, 174.60787117692146) // Theoretical value: 174.48588343261864, error: 0.070%
    testSplitMinimumaverageForce(sessionManager, 417.4196659141495) // Theoretical value: 443.3153946513404, error: -5.84%
    testSplitAverageaverageForce(sessionManager, 419.96016671689284) // Theoretical value: 443.3153946513404, error: -5.27%
    testSplitMaximumaverageForce(sessionManager, 422.5090786872023) // Theoretical value: 443.3153946513404, error: -4.69%
    testSplitMinimumStrokedistance(sessionManager, 11.617043576294359) // Theoretical value: 11.637665430710003, error: -0.18%
    testSplitAverageStrokedistance(sessionManager, 11.63860053227281) // Theoretical value: 11.637665430710003, error: 0.0080%
    testSplitMaximumStrokedistance(sessionManager, 11.653690401458473) // Theoretical value: 11.637665430710003, error: 0.14%
    testSplitMinimumStrokerate(sessionManager, 20.411827622140102) // Theoretical value: 20.440246924647763, error: -0.14%
    testSplitAverageStrokerate(sessionManager, 20.438606827809643) // Theoretical value: 20.440246924647763, error: -0.0080%
    testSplitMaximumStrokerate(sessionManager, 20.47692946438435) // Theoretical value: 20.440246924647763, error: 0.18%
    testSplitMinimumDragfactor(sessionManager, 119.99999999999787) // Theoretical value: 120, error: -1.8e-12%
    testSplitAverageDragfactor(sessionManager, 120.00000000003908) // Theoretical value: 120, error: 3.3e-11%
    testSplitMaximumDragfactor(sessionManager, 120.00000000008446) // Theoretical value: 120, error: 7.0e-11%
  }, 120000)

  test('TheoreticalModel_06: Correct SessionManager behaviour for a 200 meter interval followed by a 500 meter interval, both with 100 meter splits, with clean data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.noNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'distance',
      targetDistance: 200,
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    intervalSettings[1] = {
      type: 'distance',
      targetDistance: 500,
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'distance')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'distance')
    testSplitType(sessionManager, 'distance')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 176.52817552789278) // Theoretical value: 176.51330645549942, error: 0.0084%
    testTotalLinearDistance(sessionManager, 700.0276542409332) // Theoretical value: 700, error: 0.0040%
    testTotalWork(sessionManager, 31545.355777238903) // Theoretical value: 31530.032399759566, error: 0.049%
    testTotalCalories(sessionManager, 44.75387727231383) // Theoretical value: 44.738044490110255, error: 0.035%
    testTotalCaloriesPerMinute(sessionManager, 15.23362852596205) // Theoretical value: 15.229867425289362, error: 0.025%
    testTotalCaloriesPerHour(sessionManager, 914.0177115577235) // Theoretical value: 913.7920455173617, error: 0.025%
    testTotalNumberOfStrokes(sessionManager, 60) // Theoretical value: 60, error: 0%
    testStrokeState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 175.35479692460783) // Theoretical value: 175.39055883019992, error: -0.020%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.00000000000439) // Theoretical value: 120, error: 3.7e-12%

    // Session metrics
    testSessionType(sessionManager, 'distance') // Theoretical value: 'distance'
    testSessionState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testSessionTime(sessionManager, 176.52817552789278) // Theoretical value: 176.51330645549942, error: 0.0084%
    testSessionMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeProjectedEnd(sessionManager, 176.5637418419595) // Theoretical value: 176.51330645549942, error: 0.029%
    testSessionTimeSpentTotal(sessionManager, 176.52817552789278) // Theoretical value: 176.51330645549942, error: 0.0084%
    testSessionTimeSpentMoving(sessionManager, 176.52817552789278) // Theoretical value: 176.51330645549942, error: 0.0084%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 700.0276542409332) // Theoretical value: 700, error: 0.0040%
    testSessionDistanceToEnd(sessionManager, -0.027654240933202345) // Theoretical value: 0
    testSessionDistanceTarget(sessionManager, 700) // Theoretical value: 700, error: 0%
    testSessionDistanceProjectedEnd(sessionManager, 700) // Theoretical value: 700, error: 0%
    testSessionWorkSinceStart(sessionManager, 31545.355777238903) // Theoretical value: 31530.032399759566, error: 0.049%
    testSessionCaloriesSinceStart(sessionManager, 44.75387727231383) // Theoretical value: 44.738044490110255, error: 0.035%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 60) // Theoretical value: 60, error: 0%
    testSessionMinimumPace(sessionManager, 126.4345451499692) // Theoretical value: 126.11572743287861, error: 0.25%
    testSessionAveragePace(sessionManager, 126.08657276497814) // Theoretical value: 126.08093318249959, error: 0.0045%
    testSessionMaximumPace(sessionManager, 126.02192113301459) // Theoretical value: 126.11572743287861, error: -0.074%
    testSessionMinimumLinearVelocity(sessionManager, 3.954615405203772) // Theoretical value: 3.964612583835829, error: -0.25%
    testSessionAverageLinearVelocity(sessionManager, 3.965529310817148) // Theoretical value: 3.9657066883876895, error: -0.0045%
    testSessionMaximumLinearVelocity(sessionManager, 3.9675637024471015) // Theoretical value: 3.964612583835829, error: 0.074%
    testSessionMinimumPower(sessionManager, 173.16925669590472) // Theoretical value: 174.48588343261864, error: -0.75%
    testSessionAveragePower(sessionManager, 174.47757246275742) // Theoretical value: 174.48588343261864, error: -0.0048%
    testSessionMaximumPower(sessionManager, 174.87598023551152) // Theoretical value: 174.48588343261864, error: 0.22%
    testSessionMinimumaverageForce(sessionManager, 416.81806953246775) // Theoretical value: 443.3153946513404, error: -5.98%
    testSessionAverageaverageForce(sessionManager, 420.4276197806696) // Theoretical value: 443.3153946513404, error: -5.16%
    testSessionMaximumaverageForce(sessionManager, 435.78991940121205) // Theoretical value: 443.3153946513404, error: -1.70%
    testSessionMinimumStrokedistance(sessionManager, 11.598720163713253) // Theoretical value: 11.637665430710003, error: -0.33%
    testSessionAverageStrokedistance(sessionManager, 11.63706074970213) // Theoretical value: 11.637665430710003, error: -0.0052%
    testSessionMaximumStrokedistance(sessionManager, 11.653690401458473) // Theoretical value: 11.637665430710003, error: 0.14%
    testSessionMinimumStrokerate(sessionManager, 20.360668263727092) // Theoretical value: 20.440246924647763, error: -0.39%
    testSessionAverageStrokerate(sessionManager, 20.44100367160644) // Theoretical value: 20.440246924647763, error: 0.0037%
    testSessionMaximumStrokerate(sessionManager, 20.524085032517718) // Theoretical value: 20.440246924647763, error: 0.41%
    testSessionMinimumDragfactor(sessionManager, 119.9999999999743) // Theoretical value: 120, error: -2.1e-11%
    testSessionAverageDragfactor(sessionManager, 120.00000000000927) // Theoretical value: 120, error: 7.7e-12%
    testSessionMaximumDragfactor(sessionManager, 120.00000000008446) // Theoretical value: 120, error: 7.0e-11%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'distance') // Theoretical value: 'distance'
    testIntervalTime(sessionManager, 126.13021681479995) // Theoretical value: 126.12394197667776, error: 0.0050%
    testIntervalMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeProjectedEnd(sessionManager, 126.16578312886668) // Theoretical value: 126.12394197667776, error: 0.033%
    testIntervalTimeSpentTotal(sessionManager, 126.13021681479995) // Theoretical value: 126.12394197667776, error: 0.0050%
    testIntervalTimeSpentMoving(sessionManager, 126.13021681479995) // Theoretical value: 126.12394197667776, error: 0.0050%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 500.0276542409332) // Theoretical value: 500, error: 0.0055%
    testIntervalDistanceToEnd(sessionManager, -0.027654240933202345) // Theoretical value: 0
    testIntervalDistanceTarget(sessionManager, 500) // Theoretical value: 500, error: 0%
    testIntervalDistanceProjectedEnd(sessionManager, 500) // Theoretical value: 500, error: 0%
    testIntervalWorkSinceStart(sessionManager, 22611.01113722509) // Theoretical value: 22596.52321982769, error: 0.064%
    testIntervalCaloriesSinceStart(sessionManager, 32.045147722400074) // Theoretical value: 32.03082680265428, error: 0.045%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 43) // Theoretical value: 43, error: 0%
    testIntervalMinimumPace(sessionManager, 126.14455329201907) // Theoretical value: 126.11572743287861, error: 0.023%
    testIntervalAveragePace(sessionManager, 126.12324112980498) // Theoretical value: 126.12394197667776, error: -0.00056%
    testIntervalMaximumPace(sessionManager, 126.08634226288034) // Theoretical value: 126.11572743287861, error: -0.023%
    testIntervalMinimumLinearVelocity(sessionManager, 3.963706612385571) // Theoretical value: 3.964612583835829, error: -0.023%
    testIntervalAverageLinearVelocity(sessionManager, 3.964376395032571) // Theoretical value: 3.964354365743323, error: 0.00056%
    testIntervalMaximumLinearVelocity(sessionManager, 3.965536560316251) // Theoretical value: 3.964612583835829, error: 0.023%
    testIntervalMinimumPower(sessionManager, 174.36629317510472) // Theoretical value: 174.48588343261864, error: -0.069%
    testIntervalAveragePower(sessionManager, 174.48733218475468) // Theoretical value: 174.48588343261864, error: 0.00083%
    testIntervalMaximumPower(sessionManager, 174.60790792324056) // Theoretical value: 174.48588343261864, error: 0.070%
    testIntervalMinimumaverageForce(sessionManager, 416.99554872997044) // Theoretical value: 443.3153946513404, error: -5.94%
    testIntervalAverageaverageForce(sessionManager, 420.1702078318593) // Theoretical value: 443.3153946513404, error: -5.22%
    testIntervalMaximumaverageForce(sessionManager, 422.5090786872023) // Theoretical value: 443.3153946513404, error: -4.69%
    testIntervalMinimumStrokedistance(sessionManager, 11.617043576293383) // Theoretical value: 11.637665430710003, error: -0.18%
    testIntervalAverageStrokedistance(sessionManager, 11.637710681182389) // Theoretical value: 11.637665430710003, error: 0.00039%
    testIntervalMaximumStrokedistance(sessionManager, 11.653690401458473) // Theoretical value: 11.637665430710003, error: 0.14%
    testIntervalMinimumStrokerate(sessionManager, 20.411823028074384) // Theoretical value: 20.440246924647763, error: -0.14%
    testIntervalAverageStrokerate(sessionManager, 20.440243379089917) // Theoretical value: 20.440246924647763, error: -0.000017%
    testIntervalMaximumStrokerate(sessionManager, 20.47693822640457) // Theoretical value: 20.440246924647763, error: 0.18%
    testIntervalMinimumDragfactor(sessionManager, 119.99999999997894) // Theoretical value: 120, error: -1.8e-11%
    testIntervalAverageDragfactor(sessionManager, 120.00000000001597) // Theoretical value: 120, error: 1.3e-11%
    testIntervalMaximumDragfactor(sessionManager, 120.00000000008446) // Theoretical value: 120, error: 7.0e-11%

    // Split metrics
    testSplitNumber(sessionManager, 6) // Theoretical value: 6, error: 0%
    testSplitType(sessionManager, 'distance') // Theoretical value: 'distance'
    testSplitTime(sessionManager, 25.234865692720433) // Theoretical value: 25.229961401617174, error: 0.019%
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeProjectedEnd(sessionManager, 25.27043200678716) // Theoretical value: 25.229961401617174, error: 0.16%
    testSplitTimeSpentTotal(sessionManager, 25.234865692720433) // Theoretical value: 25.229961401617174, error: 0.019%
    testSplitTimeSpentMoving(sessionManager, 25.234865692720433) // Theoretical value: 25.229961401617174, error: 0.019%
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 100.0276542409332) // Theoretical value: 100, error: 0.028%
    testSplitDistanceToEnd(sessionManager, -0.027654240933202345) // Theoretical value: 0
    testSplitDistanceTarget(sessionManager, 100) // Theoretical value: 100, error: 0%
    testSplitDistanceProjectedEnd(sessionManager, 100) // Theoretical value: 100, error: 0%
    testSplitWorkSinceStart(sessionManager, 4734.843182355176) // Theoretical value: 4729.504859963934, error: 0.11%
    testSplitCaloriesSinceStart(sessionManager, 6.612279933779249) // Theoretical value: 6.6067871262908895, error: 0.083%
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 9) // Theoretical value: 9, error: 0%
    testSplitMinimumPace(sessionManager, 126.14455298444909) // Theoretical value: 126.11572743287861, error: 0.023%
    testSplitAveragePace(sessionManager, 126.13944555741591) // Theoretical value: 126.14980700808587, error: -0.0082%
    testSplitMaximumPace(sessionManager, 126.08634692399721) // Theoretical value: 126.11572743287861, error: -0.023%
    testSplitMinimumLinearVelocity(sessionManager, 3.963706622050016) // Theoretical value: 3.964612583835829, error: -0.023%
    testSplitAverageLinearVelocity(sessionManager, 3.9638671138158044) // Theoretical value: 3.963541537308506, error: 0.0082%
    testSplitMaximumLinearVelocity(sessionManager, 3.965536413719654) // Theoretical value: 3.964612583835829, error: 0.023%
    testSplitMinimumPower(sessionManager, 174.36629445218665) // Theoretical value: 174.48588343261864, error: -0.069%
    testSplitAveragePower(sessionManager, 174.49227883493688) // Theoretical value: 174.48588343261864, error: 0.0037%
    testSplitMaximumPower(sessionManager, 174.6078885519319) // Theoretical value: 174.48588343261864, error: 0.070%
    testSplitMinimumaverageForce(sessionManager, 417.487474584864) // Theoretical value: 443.3153946513404, error: -5.83%
    testSplitAverageaverageForce(sessionManager, 420.45834369829925) // Theoretical value: 443.3153946513404, error: -5.16%
    testSplitMaximumaverageForce(sessionManager, 422.5090786872023) // Theoretical value: 443.3153946513404, error: -4.69%
    testSplitMinimumStrokedistance(sessionManager, 11.617043576296076) // Theoretical value: 11.637665430710003, error: -0.18%
    testSplitAverageStrokedistance(sessionManager, 11.638420890973274) // Theoretical value: 11.637665430710003, error: 0.0065%
    testSplitMaximumStrokedistance(sessionManager, 11.653690401458473) // Theoretical value: 11.637665430710003, error: 0.14%
    testSplitMinimumStrokerate(sessionManager, 20.411827622140102) // Theoretical value: 20.440246924647763, error: -0.14%
    testSplitAverageStrokerate(sessionManager, 20.43918655310063) // Theoretical value: 20.440246924647763, error: -0.0052%
    testSplitMaximumStrokerate(sessionManager, 20.476932277189093) // Theoretical value: 20.440246924647763, error: 0.18%
    testSplitMinimumDragfactor(sessionManager, 119.9999999999893) // Theoretical value: 120, error: -8.9e-12%
    testSplitAverageDragfactor(sessionManager, 120.00000000004235) // Theoretical value: 120, error: 3.5e-11%
    testSplitMaximumDragfactor(sessionManager, 120.00000000008446) // Theoretical value: 120, error: 7.0e-11%
  }, 120000)
})

describe('Test of the SessionManager with the stroke chain and random noisy data', () => {
  test('Noisy_TheoreticalModel_01: Correct SessionManager behaviour for an unlimited run, with random noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.randomNoise)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 1)
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 196.02928633212534) // Theoretical value: 196.06748524434448, error: -0.019%
    testTotalLinearDistance(sessionManager, 773.9669121328795) // Theoretical value: 774.0759429471925, error: -0.014%
    testTotalWork(sessionManager, 34095.450531283605) // Theoretical value: 34157.53509973953, error: -0.18%
    testTotalCalories(sessionManager, 48.80763150985197) // Theoretical value: 48.86994291297112, error: -0.13%
    testTotalCaloriesPerMinute(sessionManager, 15.209886291196398) // Theoretical value: 15.229867425289362, error: -0.13%
    testTotalCaloriesPerHour(sessionManager, 912.5931774717836) // Theoretical value: 913.7920455173617, error: -0.13%
    testTotalNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testStrokeState(sessionManager, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 190.03339863537659) // Theoretical value: 190.06748524434448, error: -0.018%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.05142356870309) // Theoretical value: 120, error: 0.043%

    // Session metrics
    testSessionType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testSessionState(sessionManager, 'Paused') // Theoretical value: 'Paused'
    testSessionTime(sessionManager, 196.02928633212534) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionTimeSpentTotal(sessionManager, 196.02928633212534) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionTimeSpentMoving(sessionManager, 196.02928633212534) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 773.9669121328795) // Theoretical value: 774.0759429471925, error: -0.014%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionWorkSinceStart(sessionManager, 34095.450531283605) // Theoretical value: 34157.53509973953, error: -0.18%
    testSessionCaloriesSinceStart(sessionManager, 48.80763150985197) // Theoretical value: 48.86994291297112, error: -0.13%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testSessionMinimumPace(sessionManager, 126.42943567997236) // Theoretical value: 126.11572743287861, error: 0.25%
    testSessionAveragePace(sessionManager, 126.63931962667016) // Theoretical value: 126.64615599461939, error: -0.0054%
    testSessionMaximumPace(sessionManager, 125.92162054936988) // Theoretical value: 126.11572743287861, error: -0.15%
    testSessionMinimumLinearVelocity(sessionManager, 3.954775225491296) // Theoretical value: 3.964612583835829, error: -0.25%
    testSessionAverageLinearVelocity(sessionManager, 3.948220832787073) // Theoretical value: 3.9480077075631312, error: 0.0054%
    testSessionMaximumLinearVelocity(sessionManager, 3.9707239933746394) // Theoretical value: 3.964612583835829, error: 0.15%
    testSessionMinimumPower(sessionManager, 173.19025272919257) // Theoretical value: 174.48588343261864, error: -0.74%
    testSessionAveragePower(sessionManager, 174.49519356438202) // Theoretical value: 174.48588343261864, error: 0.0053%
    testSessionMaximumPower(sessionManager, 175.2945034683264) // Theoretical value: 174.48588343261864, error: 0.46%
    testSessionMinimumaverageForce(sessionManager, 392.90764116046944) // Theoretical value: 443.3153946513404, error: -11.37%
    testSessionAverageaverageForce(sessionManager, 413.9993952102937) // Theoretical value: 443.3153946513404, error: -6.61%
    testSessionMaximumaverageForce(sessionManager, 436.82338597290845) // Theoretical value: 443.3153946513404, error: -1.46%
    testSessionMinimumStrokedistance(sessionManager, 11.563496945003902) // Theoretical value: 11.637665430710003, error: -0.64%
    testSessionAverageStrokedistance(sessionManager, 11.638082877602983) // Theoretical value: 11.637665430710003, error: 0.0036%
    testSessionMaximumStrokedistance(sessionManager, 11.761978815283301) // Theoretical value: 11.637665430710003, error: 1.07%
    testSessionMinimumStrokerate(sessionManager, 20.245755307267242) // Theoretical value: 20.440246924647763, error: -0.95%
    testSessionAverageStrokerate(sessionManager, 20.4401739092507) // Theoretical value: 20.440246924647763, error: -0.00036%
    testSessionMaximumStrokerate(sessionManager, 20.562007738465034) // Theoretical value: 20.440246924647763, error: 0.60%
    testSessionMinimumDragfactor(sessionManager, 119.92864728069523) // Theoretical value: 120, error: -0.059%
    testSessionAverageDragfactor(sessionManager, 120.00980912476874) // Theoretical value: 120, error: 0.0082%
    testSessionMaximumDragfactor(sessionManager, 120.08628351102612) // Theoretical value: 120, error: 0.072%
    testSessionNumberOfIntervals(sessionManager, 1) // Theoretical value: 1, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 0) // Theoretical value: 0
    testIntervalWorkoutStepNumber(sessionManager, 0) // Theoretical value: 0
    testIntervalType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testIntervalTime(sessionManager, 196.02928633212534) // Theoretical value: 196.06748524434448, error: -0.019%
    testIntervalMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalTimeSpentTotal(sessionManager, 196.02928633212534) // Theoretical value: 196.06748524434448, error: -0.019%
    testIntervalTimeSpentMoving(sessionManager, 196.02928633212534) // Theoretical value: 196.06748524434448, error: -0.019%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 773.9669121328795) // Theoretical value: 774.0759429471925, error: -0.014%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalWorkSinceStart(sessionManager, 34095.450531283605) // Theoretical value: 34157.53509973953, error: -0.18%
    testIntervalCaloriesSinceStart(sessionManager, 48.80763150985197) // Theoretical value: 48.86994291297112, error: -0.13%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testIntervalMinimumPace(sessionManager, 126.42943567997236) // Theoretical value: 126.11572743287861, error: 0.25%
    testIntervalAveragePace(sessionManager, 126.63931962667016) // Theoretical value: 126.64615599461939, error: -0.0054%
    testIntervalMaximumPace(sessionManager, 125.92162054936988) // Theoretical value: 126.11572743287861, error: -0.15%
    testIntervalMinimumLinearVelocity(sessionManager, 3.954775225491296) // Theoretical value: 3.964612583835829, error: -0.25%
    testIntervalAverageLinearVelocity(sessionManager, 3.948220832787073) // Theoretical value: 3.9480077075631312, error: 0.0054%
    testIntervalMaximumLinearVelocity(sessionManager, 3.9707239933746394) // Theoretical value: 3.964612583835829, error: 0.15%
    testIntervalMinimumPower(sessionManager, 173.19025272919257) // Theoretical value: 174.48588343261864, error: -0.74%
    testIntervalAveragePower(sessionManager, 174.49519356438202) // Theoretical value: 174.48588343261864, error: 0.0053%
    testIntervalMaximumPower(sessionManager, 175.2945034683264) // Theoretical value: 174.48588343261864, error: 0.46%
    testIntervalMinimumaverageForce(sessionManager, 392.90764116046944) // Theoretical value: 443.3153946513404, error: -11.37%
    testIntervalAverageaverageForce(sessionManager, 413.9993952102937) // Theoretical value: 443.3153946513404, error: -6.61%
    testIntervalMaximumaverageForce(sessionManager, 436.82338597290845) // Theoretical value: 443.3153946513404, error: -1.46%
    testIntervalMinimumStrokedistance(sessionManager, 11.563496945003902) // Theoretical value: 11.637665430710003, error: -0.64%
    testIntervalAverageStrokedistance(sessionManager, 11.638082877602983) // Theoretical value: 11.637665430710003, error: 0.0036%
    testIntervalMaximumStrokedistance(sessionManager, 11.761978815283301) // Theoretical value: 11.637665430710003, error: 1.07%
    testIntervalMinimumStrokerate(sessionManager, 20.245755307267242) // Theoretical value: 20.440246924647763, error: -0.95%
    testIntervalAverageStrokerate(sessionManager, 20.4401739092507) // Theoretical value: 20.440246924647763, error: -0.00036%
    testIntervalMaximumStrokerate(sessionManager, 20.562007738465034) // Theoretical value: 20.440246924647763, error: 0.60%
    testIntervalMinimumDragfactor(sessionManager, 119.92864728069523) // Theoretical value: 120, error: -0.059%
    testIntervalAverageDragfactor(sessionManager, 120.00980912476874) // Theoretical value: 120, error: 0.0082%
    testIntervalMaximumDragfactor(sessionManager, 120.08628351102612) // Theoretical value: 120, error: 0.072%

    // Split metrics
    testSplitNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testSplitType(sessionManager, 'rest') // Theoretical value: 'rest'
    testSplitTime(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitTimeSpentTotal(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentMoving(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 0) // Theoretical value: 0
    testSplitDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitWorkSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 0) // Theoretical value: 0
    testSplitMinimumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitAveragePace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMaximumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMinimumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitAveragePower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumDragfactor(sessionManager, undefined) // Theoretical value: undefined
  }, 120000)

  test('Noisy_TheoreticalModel_02: Correct SessionManager behaviour for a 30 seconds interval followed by an unlimited run with 100 meter splits, with random noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.randomNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 30
    }
    intervalSettings[1] = {
      type: 'justrow',
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'time')
    testSplitType(sessionManager, 'time')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 196.02928633212534) // Theoretical value: 196.06748524434448, error: -0.019%
    testTotalLinearDistance(sessionManager, 773.9669121328795) // Theoretical value: 774.0759429471925, error: -0.014%
    testTotalWork(sessionManager, 34095.450531283605) // Theoretical value: 34157.53509973953, error: -0.18%
    testTotalCalories(sessionManager, 48.80763150985197) // Theoretical value: 48.86994291297112, error: -0.13%
    testTotalCaloriesPerMinute(sessionManager, 15.209886291196398) // Theoretical value: 15.229867425289362, error: -0.13%
    testTotalCaloriesPerHour(sessionManager, 912.5931774717836) // Theoretical value: 913.7920455173617, error: -0.13%
    testTotalNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testStrokeState(sessionManager, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 190.03339863537659) // Theoretical value: 190.06748524434448, error: -0.018%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.05142356870309) // Theoretical value: 120, error: 0.043%

    // Session metrics
    testSessionType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testSessionState(sessionManager, 'Paused') // Theoretical value: 'Paused'
    testSessionTime(sessionManager, 196.02928633212534) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionTimeSpentTotal(sessionManager, 196.02928633212534) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionTimeSpentMoving(sessionManager, 196.02928633212534) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 773.9669121328795) // Theoretical value: 774.0759429471925, error: -0.014%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionWorkSinceStart(sessionManager, 34095.450531283605) // Theoretical value: 34157.53509973953, error: -0.18%
    testSessionCaloriesSinceStart(sessionManager, 48.80763150985197) // Theoretical value: 48.86994291297112, error: -0.13%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testSessionMinimumPace(sessionManager, 126.42943567997236) // Theoretical value: 126.11572743287861, error: 0.25%
    testSessionAveragePace(sessionManager, 126.63931962667016) // Theoretical value: 126.64615599461939, error: -0.0054%
    testSessionMaximumPace(sessionManager, 125.92162054936988) // Theoretical value: 126.11572743287861, error: -0.15%
    testSessionMinimumLinearVelocity(sessionManager, 3.954775225491296) // Theoretical value: 3.964612583835829, error: -0.25%
    testSessionAverageLinearVelocity(sessionManager, 3.948220832787073) // Theoretical value: 3.9480077075631312, error: 0.0054%
    testSessionMaximumLinearVelocity(sessionManager, 3.9707239933746394) // Theoretical value: 3.964612583835829, error: 0.15%
    testSessionMinimumPower(sessionManager, 173.19025272919257) // Theoretical value: 174.48588343261864, error: -0.74%
    testSessionAveragePower(sessionManager, 174.49519356438202) // Theoretical value: 174.48588343261864, error: 0.0053%
    testSessionMaximumPower(sessionManager, 175.2945034683264) // Theoretical value: 174.48588343261864, error: 0.46%
    testSessionMinimumaverageForce(sessionManager, 392.90764116046944) // Theoretical value: 443.3153946513404, error: -11.37%
    testSessionAverageaverageForce(sessionManager, 413.9993952102937) // Theoretical value: 443.3153946513404, error: -6.61%
    testSessionMaximumaverageForce(sessionManager, 436.82338597290845) // Theoretical value: 443.3153946513404, error: -1.46%
    testSessionMinimumStrokedistance(sessionManager, 11.563496945003902) // Theoretical value: 11.637665430710003, error: -0.64%
    testSessionAverageStrokedistance(sessionManager, 11.638082877602983) // Theoretical value: 11.637665430710003, error: 0.0036%
    testSessionMaximumStrokedistance(sessionManager, 11.761978815283301) // Theoretical value: 11.637665430710003, error: 1.07%
    testSessionMinimumStrokerate(sessionManager, 20.245755307267242) // Theoretical value: 20.440246924647763, error: -0.95%
    testSessionAverageStrokerate(sessionManager, 20.4401739092507) // Theoretical value: 20.440246924647763, error: -0.00036%
    testSessionMaximumStrokerate(sessionManager, 20.562007738465034) // Theoretical value: 20.440246924647763, error: 0.60%
    testSessionMinimumDragfactor(sessionManager, 119.92864728069523) // Theoretical value: 120, error: -0.059%
    testSessionAverageDragfactor(sessionManager, 120.00980912476874) // Theoretical value: 120, error: 0.0082%
    testSessionMaximumDragfactor(sessionManager, 120.08628351102612) // Theoretical value: 120, error: 0.072%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testIntervalTime(sessionManager, 166.02928633212534) // Theoretical value: 166.06748524434448, error: -0.023%
    testIntervalMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalTimeSpentTotal(sessionManager, 166.02928633212534) // Theoretical value: 166.06748524434448, error: -0.023%
    testIntervalTimeSpentMoving(sessionManager, 166.02928633212534) // Theoretical value: 166.06748524434448, error: -0.023%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 654.7989674071425) // Theoretical value: 654.8716236087985, error: -0.011%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalWorkSinceStart(sessionManager, 28850.41608853445) // Theoretical value: 28902.529699779603, error: -0.18%
    testIntervalCaloriesSinceStart(sessionManager, 41.312360611995636) // Theoretical value: 41.365175865390235, error: -0.13%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 55) // Theoretical value: 55, error: 0%
    testIntervalMinimumPace(sessionManager, 126.22341362385681) // Theoretical value: 126.11572743287861, error: 0.085%
    testIntervalAveragePace(sessionManager, 126.77882418596671) // Theoretical value: 126.7939236160494, error: -0.012%
    testIntervalMaximumPace(sessionManager, 125.92162054936988) // Theoretical value: 126.11572743287861, error: -0.15%
    testIntervalMinimumLinearVelocity(sessionManager, 3.9612302158931443) // Theoretical value: 3.964612583835829, error: -0.085%
    testIntervalAverageLinearVelocity(sessionManager, 3.9438762996142818) // Theoretical value: 3.9434066376404076, error: 0.012%
    testIntervalMaximumLinearVelocity(sessionManager, 3.9707239933746394) // Theoretical value: 3.964612583835829, error: 0.15%
    testIntervalMinimumPower(sessionManager, 174.03969297220306) // Theoretical value: 174.48588343261864, error: -0.26%
    testIntervalAveragePower(sessionManager, 174.50056509781447) // Theoretical value: 174.48588343261864, error: 0.0084%
    testIntervalMaximumPower(sessionManager, 175.2945034683264) // Theoretical value: 174.48588343261864, error: 0.46%
    testIntervalMinimumaverageForce(sessionManager, 392.90764116046944) // Theoretical value: 443.3153946513404, error: -11.37%
    testIntervalAverageaverageForce(sessionManager, 413.8893174276545) // Theoretical value: 443.3153946513404, error: -6.64%
    testIntervalMaximumaverageForce(sessionManager, 430.79166861871084) // Theoretical value: 443.3153946513404, error: -2.83%
    testIntervalMinimumStrokedistance(sessionManager, 11.563496945003902) // Theoretical value: 11.637665430710003, error: -0.64%
    testIntervalAverageStrokedistance(sessionManager, 11.637733476950451) // Theoretical value: 11.637665430710003, error: 0.00058%
    testIntervalMaximumStrokedistance(sessionManager, 11.761978815283301) // Theoretical value: 11.637665430710003, error: 1.07%
    testIntervalMinimumStrokerate(sessionManager, 20.245755307267242) // Theoretical value: 20.440246924647763, error: -0.95%
    testIntervalAverageStrokerate(sessionManager, 20.44100154759495) // Theoretical value: 20.440246924647763, error: 0.0037%
    testIntervalMaximumStrokerate(sessionManager, 20.562007738465034) // Theoretical value: 20.440246924647763, error: 0.60%
    testIntervalMinimumDragfactor(sessionManager, 119.92864728069523) // Theoretical value: 120, error: -0.059%
    testIntervalAverageDragfactor(sessionManager, 120.01158549854779) // Theoretical value: 120, error: 0.0097%
    testIntervalMaximumDragfactor(sessionManager, 120.08628351102612) // Theoretical value: 120, error: 0.072%

    // Split metrics
    testSplitNumber(sessionManager, 8) // Theoretical value: 8, error: 0%
    testSplitType(sessionManager, 'rest') // Theoretical value: 'rest'
    testSplitTime(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitTimeSpentTotal(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentMoving(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 0) // Theoretical value: 0
    testSplitDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitWorkSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 0) // Theoretical value: 0
    testSplitMinimumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitAveragePace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMaximumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMinimumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitAveragePower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumDragfactor(sessionManager, undefined) // Theoretical value: undefined
  }, 120000)

  test('Noisy_TheoreticalModel_03: Correct SessionManager behaviour for a 30 seconds interval followed by a 30 seconds interval with 100 meter splits, with random noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.randomNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 30
    }
    intervalSettings[1] = {
      type: 'time',
      targetTime: 30,
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'time')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'time')
    testSplitType(sessionManager, 'time')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 60.00224387921507) // Theoretical value: 60, error: 0.0037%
    testTotalLinearDistance(sessionManager, 238.13121629322464) // Theoretical value: 238.15876280052285, error: -0.012%
    testTotalWork(sessionManager, 10491.205847220963) // Theoretical value: 10510.010799919855, error: -0.18%
    testTotalCalories(sessionManager, 14.991811606335506) // Theoretical value: 15.009534095161767, error: -0.12%
    testTotalCaloriesPerMinute(sessionManager, 15.198254132161747) // Theoretical value: 15.229867425289362, error: -0.21%
    testTotalCaloriesPerHour(sessionManager, 911.8952479297047) // Theoretical value: 913.7920455173617, error: -0.21%
    testTotalNumberOfStrokes(sessionManager, 20) // Theoretical value: 20, error: 0%
    testStrokeState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 57.93411136023312) // Theoretical value: 57.97514751704338, error: -0.071%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 119.95324165292766) // Theoretical value: 120, error: -0.039%

    // Session metrics
    testSessionType(sessionManager, 'time') // Theoretical value: 'time'
    testSessionState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testSessionTime(sessionManager, 60.00224387921507) // Theoretical value: 60, error: 0.0037%
    testSessionMovingTimeTarget(sessionManager, 60) // Theoretical value: 60, error: 0%
    testSessionMovingTimeToEnd(sessionManager, -0.0022438792150722975) // Theoretical value: 0
    testSessionMovingTimeProjectedEnd(sessionManager, 60) // Theoretical value: 60, error: 0%
    testSessionTimeSpentTotal(sessionManager, 60.00224387921507) // Theoretical value: 60, error: 0.0037%
    testSessionTimeSpentMoving(sessionManager, 60.00224387921507) // Theoretical value: 60, error: 0.0037%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 238.13121629322464) // Theoretical value: 238.15876280052285, error: -0.012%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, 237.9539666188913) // Theoretical value: 238.15876280052285, error: -0.086%
    testSessionWorkSinceStart(sessionManager, 10491.205847220963) // Theoretical value: 10510.010799919855, error: -0.18%
    testSessionCaloriesSinceStart(sessionManager, 14.991811606335506) // Theoretical value: 15.009534095161767, error: -0.12%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 20) // Theoretical value: 20, error: 0%
    testSessionMinimumPace(sessionManager, 126.42943567997236) // Theoretical value: 126.11572743287861, error: 0.25%
    testSessionAveragePace(sessionManager, 125.98567464865855) // Theoretical value: 125.9663916927861, error: 0.015%
    testSessionMaximumPace(sessionManager, 125.98788011265667) // Theoretical value: 126.11572743287861, error: -0.10%
    testSessionMinimumLinearVelocity(sessionManager, 3.954775225491296) // Theoretical value: 3.964612583835829, error: -0.25%
    testSessionAverageLinearVelocity(sessionManager, 3.9687051833025513) // Theoretical value: 3.9693127133420476, error: -0.015%
    testSessionMaximumLinearVelocity(sessionManager, 3.968635709664348) // Theoretical value: 3.964612583835829, error: 0.10%
    testSessionMinimumPower(sessionManager, 173.19025272919257) // Theoretical value: 174.48588343261864, error: -0.74%
    testSessionAveragePower(sessionManager, 174.4801281912569) // Theoretical value: 174.48588343261864, error: -0.0033%
    testSessionMaximumPower(sessionManager, 175.01794954824567) // Theoretical value: 174.48588343261864, error: 0.30%
    testSessionMinimumaverageForce(sessionManager, 392.9360275336204) // Theoretical value: 443.3153946513404, error: -11.36%
    testSessionAverageaverageForce(sessionManager, 414.3010502431533) // Theoretical value: 443.3153946513404, error: -6.54%
    testSessionMaximumaverageForce(sessionManager, 436.82338597290845) // Theoretical value: 443.3153946513404, error: -1.46%
    testSessionMinimumStrokedistance(sessionManager, 11.564042645256489) // Theoretical value: 11.637665430710003, error: -0.63%
    testSessionAverageStrokedistance(sessionManager, 11.637785838119921) // Theoretical value: 11.637665430710003, error: 0.0010%
    testSessionMaximumStrokedistance(sessionManager, 11.726813534871924) // Theoretical value: 11.637665430710003, error: 0.77%
    testSessionMinimumStrokerate(sessionManager, 20.292053740041432) // Theoretical value: 20.440246924647763, error: -0.73%
    testSessionAverageStrokerate(sessionManager, 20.44011155906931) // Theoretical value: 20.440246924647763, error: -0.00066%
    testSessionMaximumStrokerate(sessionManager, 20.562007738465034) // Theoretical value: 20.440246924647763, error: 0.60%
    testSessionMinimumDragfactor(sessionManager, 119.92864728069523) // Theoretical value: 120, error: -0.059%
    testSessionAverageDragfactor(sessionManager, 120.00146798432085) // Theoretical value: 120, error: 0.0012%
    testSessionMaximumDragfactor(sessionManager, 120.07311192927136) // Theoretical value: 120, error: 0.061%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'time') // Theoretical value: 'time'
    testIntervalTime(sessionManager, 30.002243879215072) // Theoretical value: 30, error: 0.0075%
    testIntervalMovingTimeTarget(sessionManager, 30) // Theoretical value: 30, error: 0%
    testIntervalMovingTimeToEnd(sessionManager, -0.0022438792150722975) // Theoretical value: 0
    testIntervalMovingTimeProjectedEnd(sessionManager, 30) // Theoretical value: 30, error: 0%
    testIntervalTimeSpentTotal(sessionManager, 30.002243879215072) // Theoretical value: 30, error: 0.0075%
    testIntervalTimeSpentMoving(sessionManager, 30.002243879215072) // Theoretical value: 30, error: 0.0075%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 118.96327156748767) // Theoretical value: 118.95444346212884, error: 0.0074%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, 118.78602189315431) // Theoretical value: 118.95444346212884, error: -0.14%
    testIntervalWorkSinceStart(sessionManager, 5246.171404471808) // Theoretical value: 5255.005399959928, error: -0.17%
    testIntervalCaloriesSinceStart(sessionManager, 7.496540708479169) // Theoretical value: 7.504767047580883, error: -0.11%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 10) // Theoretical value: 10, error: 0%
    testIntervalMinimumPace(sessionManager, 126.19186460997767) // Theoretical value: 126.11572743287861, error: 0.060%
    testIntervalAveragePace(sessionManager, 126.09876764441051) // Theoretical value: 126.09869428522444, error: 0.000058%
    testIntervalMaximumPace(sessionManager, 126.01332265076908) // Theoretical value: 126.11572743287861, error: -0.081%
    testIntervalMinimumLinearVelocity(sessionManager, 3.9622205563358186) // Theoretical value: 3.964612583835829, error: -0.060%
    testIntervalAverageLinearVelocity(sessionManager, 3.9651458086407643) // Theoretical value: 3.9651481154042947, error: -0.000058%
    testIntervalMaximumLinearVelocity(sessionManager, 3.967834427996875) // Theoretical value: 3.964612583835829, error: 0.081%
    testIntervalMinimumPower(sessionManager, 174.17032972199456) // Theoretical value: 174.48588343261864, error: -0.18%
    testIntervalAveragePower(sessionManager, 174.49535952066702) // Theoretical value: 174.48588343261864, error: 0.0054%
    testIntervalMaximumPower(sessionManager, 174.91180127944568) // Theoretical value: 174.48588343261864, error: 0.24%
    testIntervalMinimumaverageForce(sessionManager, 392.9360275336204) // Theoretical value: 443.3153946513404, error: -11.36%
    testIntervalAverageaverageForce(sessionManager, 413.9821947198544) // Theoretical value: 443.3153946513404, error: -6.62%
    testIntervalMaximumaverageForce(sessionManager, 425.88073455279516) // Theoretical value: 443.3153946513404, error: -3.93%
    testIntervalMinimumStrokedistance(sessionManager, 11.564042645256489) // Theoretical value: 11.637665430710003, error: -0.63%
    testIntervalAverageStrokedistance(sessionManager, 11.6355819470221) // Theoretical value: 11.637665430710003, error: -0.018%
    testIntervalMaximumStrokedistance(sessionManager, 11.72666132921799) // Theoretical value: 11.637665430710003, error: 0.76%
    testIntervalMinimumStrokerate(sessionManager, 20.292082331052292) // Theoretical value: 20.440246924647763, error: -0.72%
    testIntervalAverageStrokerate(sessionManager, 20.44460433729039) // Theoretical value: 20.440246924647763, error: 0.021%
    testIntervalMaximumStrokerate(sessionManager, 20.562007738465034) // Theoretical value: 20.440246924647763, error: 0.60%
    testIntervalMinimumDragfactor(sessionManager, 119.92864728069523) // Theoretical value: 120, error: -0.059%
    testIntervalAverageDragfactor(sessionManager, 120.00289689965739) // Theoretical value: 120, error: 0.0024%
    testIntervalMaximumDragfactor(sessionManager, 120.07311192927136) // Theoretical value: 120, error: 0.061%

    // Split metrics
    testSplitNumber(sessionManager, 2) // Theoretical value: 2, error: 0%
    testSplitType(sessionManager, 'distance') // Theoretical value: 'distance'
    testSplitTime(sessionManager, 4.6713627112926375) // Theoretical value: 4.668404186068393, error: 0.063%
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeProjectedEnd(sessionManager, 24.825881641118748) // Theoretical value: 25.10738515238274, error: -1.12%
    testSplitTimeSpentTotal(sessionManager, 4.6713627112926375) // Theoretical value: 4.668404186068393, error: 0.063%
    testSplitTimeSpentMoving(sessionManager, 4.6713627112926375) // Theoretical value: 4.668404186068393, error: 0.063%
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 18.96327156748768) // Theoretical value: 18.954443462128836, error: 0.047%
    testSplitDistanceToEnd(sessionManager, 81.03672843251232) // Theoretical value: 81.04555653787119, error: -0.011%
    testSplitDistanceTarget(sessionManager, 100) // Theoretical value: 100, error: 0%
    testSplitDistanceProjectedEnd(sessionManager, 100) // Theoretical value: 100, error: 0%
    testSplitWorkSinceStart(sessionManager, 887.8365715649343) // Theoretical value: 889.2659118565425, error: -0.16%
    testSplitCaloriesSinceStart(sessionManager, 1.2306561895014596) // Theoretical value: 1.2359535982262155, error: -0.43%
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 1) // Theoretical value: 1, error: 0%
    testSplitMinimumPace(sessionManager, 126.1135346736894) // Theoretical value: 126.11572743287861, error: -0.0017%
    testSplitAveragePace(sessionManager, 123.16869203364774) // Theoretical value: 123.14801527662658, error: 0.017%
    testSplitMaximumPace(sessionManager, 126.0343975429015) // Theoretical value: 126.11572743287861, error: -0.064%
    testSplitMinimumLinearVelocity(sessionManager, 3.9646815172829593) // Theoretical value: 3.964612583835829, error: 0.0017%
    testSplitAverageLinearVelocity(sessionManager, 4.059473164360695) // Theoretical value: 4.0601547566710945, error: -0.017%
    testSplitMaximumLinearVelocity(sessionManager, 3.9671709449779566) // Theoretical value: 3.964612583835829, error: 0.065%
    testSplitMinimumPower(sessionManager, 174.49506909615522) // Theoretical value: 174.48588343261864, error: 0.0053%
    testSplitAveragePower(sessionManager, 174.68685902493175) // Theoretical value: 174.48588343261864, error: 0.12%
    testSplitMaximumPower(sessionManager, 174.8244424367104) // Theoretical value: 174.48588343261864, error: 0.19%
    testSplitMinimumaverageForce(sessionManager, 392.9360275336204) // Theoretical value: 443.3153946513404, error: -11.36%
    testSplitAverageaverageForce(sessionManager, 405.59448071327733) // Theoretical value: 443.3153946513404, error: -8.51%
    testSplitMaximumaverageForce(sessionManager, 411.9237073031058) // Theoretical value: 443.3153946513404, error: -7.08%
    testSplitMinimumStrokedistance(sessionManager, 11.63333647256126) // Theoretical value: 11.637665430710003, error: -0.037%
    testSplitAverageStrokedistance(sessionManager, 11.676225811526615) // Theoretical value: 11.637665430710003, error: 0.33%
    testSplitMaximumStrokedistance(sessionManager, 11.725351759305678) // Theoretical value: 11.637665430710003, error: 0.75%
    testSplitMinimumStrokerate(sessionManager, 20.300399318478572) // Theoretical value: 20.440246924647763, error: -0.68%
    testSplitAverageStrokerate(sessionManager, 20.3808329685442) // Theoretical value: 20.440246924647763, error: -0.29%
    testSplitMaximumStrokerate(sessionManager, 20.458295077397086) // Theoretical value: 20.440246924647763, error: 0.088%
    testSplitMinimumDragfactor(sessionManager, 119.92864728069523) // Theoretical value: 120, error: -0.059%
    testSplitAverageDragfactor(sessionManager, 119.94504352885019) // Theoretical value: 120, error: -0.046%
    testSplitMaximumDragfactor(sessionManager, 119.95324165292766) // Theoretical value: 120, error: -0.039%
  }, 120000)

  test('Noisy_TheoreticalModel_04: Correct SessionManager behaviour for a 60 seconds interval followed by an unlimited run, with random noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.randomNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 60
    }
    intervalSettings[1] = {
      type: 'justrow'
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'time')
    testSplitType(sessionManager, 'time')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 196.02928633212534) // Theoretical value: 196.06748524434448, error: -0.019%
    testTotalLinearDistance(sessionManager, 773.9669121328795) // Theoretical value: 774.0759429471925, error: -0.014%
    testTotalWork(sessionManager, 34095.450531283605) // Theoretical value: 34157.53509973953, error: -0.18%
    testTotalCalories(sessionManager, 48.80763150985197) // Theoretical value: 48.86994291297112, error: -0.13%
    testTotalCaloriesPerMinute(sessionManager, 15.209886291196398) // Theoretical value: 15.229867425289362, error: -0.13%
    testTotalCaloriesPerHour(sessionManager, 912.5931774717836) // Theoretical value: 913.7920455173617, error: -0.13%
    testTotalNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testStrokeState(sessionManager, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 190.03339863537659) // Theoretical value: 190.06748524434448, error: -0.018%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.05142356870309) // Theoretical value: 120, error: 0.043%

    // Session metrics
    testSessionType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testSessionState(sessionManager, 'Paused') // Theoretical value: 'Paused'
    testSessionTime(sessionManager, 196.02928633212534) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionTimeSpentTotal(sessionManager, 196.02928633212534) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionTimeSpentMoving(sessionManager, 196.02928633212534) // Theoretical value: 196.06748524434448, error: -0.019%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 773.9669121328795) // Theoretical value: 774.0759429471925, error: -0.014%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionWorkSinceStart(sessionManager, 34095.450531283605) // Theoretical value: 34157.53509973953, error: -0.18%
    testSessionCaloriesSinceStart(sessionManager, 48.80763150985197) // Theoretical value: 48.86994291297112, error: -0.13%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testSessionMinimumPace(sessionManager, 126.42943567997236) // Theoretical value: 126.11572743287861, error: 0.25%
    testSessionAveragePace(sessionManager, 126.63931962667016) // Theoretical value: 126.64615599461939, error: -0.0054%
    testSessionMaximumPace(sessionManager, 125.92162054936988) // Theoretical value: 126.11572743287861, error: -0.15%
    testSessionMinimumLinearVelocity(sessionManager, 3.954775225491296) // Theoretical value: 3.964612583835829, error: -0.25%
    testSessionAverageLinearVelocity(sessionManager, 3.948220832787073) // Theoretical value: 3.9480077075631312, error: 0.0054%
    testSessionMaximumLinearVelocity(sessionManager, 3.9707239933746394) // Theoretical value: 3.964612583835829, error: 0.15%
    testSessionMinimumPower(sessionManager, 173.19025272919257) // Theoretical value: 174.48588343261864, error: -0.74%
    testSessionAveragePower(sessionManager, 174.49519356438202) // Theoretical value: 174.48588343261864, error: 0.0053%
    testSessionMaximumPower(sessionManager, 175.2945034683264) // Theoretical value: 174.48588343261864, error: 0.46%
    testSessionMinimumaverageForce(sessionManager, 392.90764116046944) // Theoretical value: 443.3153946513404, error: -11.37%
    testSessionAverageaverageForce(sessionManager, 413.9993952102937) // Theoretical value: 443.3153946513404, error: -6.61%
    testSessionMaximumaverageForce(sessionManager, 436.82338597290845) // Theoretical value: 443.3153946513404, error: -1.46%
    testSessionMinimumStrokedistance(sessionManager, 11.563496945003902) // Theoretical value: 11.637665430710003, error: -0.64%
    testSessionAverageStrokedistance(sessionManager, 11.638082877602983) // Theoretical value: 11.637665430710003, error: 0.0036%
    testSessionMaximumStrokedistance(sessionManager, 11.761978815283301) // Theoretical value: 11.637665430710003, error: 1.07%
    testSessionMinimumStrokerate(sessionManager, 20.245755307267242) // Theoretical value: 20.440246924647763, error: -0.95%
    testSessionAverageStrokerate(sessionManager, 20.4401739092507) // Theoretical value: 20.440246924647763, error: -0.00036%
    testSessionMaximumStrokerate(sessionManager, 20.562007738465034) // Theoretical value: 20.440246924647763, error: 0.60%
    testSessionMinimumDragfactor(sessionManager, 119.92864728069523) // Theoretical value: 120, error: -0.059%
    testSessionAverageDragfactor(sessionManager, 120.00980912476874) // Theoretical value: 120, error: 0.0082%
    testSessionMaximumDragfactor(sessionManager, 120.08628351102612) // Theoretical value: 120, error: 0.072%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testIntervalTime(sessionManager, 136.02928633212534) // Theoretical value: 136.06748524434448, error: -0.028%
    testIntervalMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalTimeSpentTotal(sessionManager, 136.02928633212534) // Theoretical value: 136.06748524434448, error: -0.028%
    testIntervalTimeSpentMoving(sessionManager, 136.02928633212534) // Theoretical value: 136.06748524434448, error: -0.028%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 535.8442562648092) // Theoretical value: 535.9171801466697, error: -0.014%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalWorkSinceStart(sessionManager, 23604.244684062644) // Theoretical value: 23647.524299819674, error: -0.18%
    testIntervalCaloriesSinceStart(sessionManager, 33.81600689345105) // Theoretical value: 33.86040881780935, error: -0.13%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 45) // Theoretical value: 45, error: 0%
    testIntervalMinimumPace(sessionManager, 126.22341362385681) // Theoretical value: 126.11572743287861, error: 0.085%
    testIntervalAveragePace(sessionManager, 126.9298725718737) // Theoretical value: 126.94823965813669, error: -0.014%
    testIntervalMaximumPace(sessionManager, 125.92162054936988) // Theoretical value: 126.11572743287861, error: -0.15%
    testIntervalMinimumLinearVelocity(sessionManager, 3.9612302158931443) // Theoretical value: 3.964612583835829, error: -0.085%
    testIntervalAverageLinearVelocity(sessionManager, 3.9391830297227814) // Theoretical value: 3.938613102052201, error: 0.014%
    testIntervalMaximumLinearVelocity(sessionManager, 3.9707239933746394) // Theoretical value: 3.964612583835829, error: 0.15%
    testIntervalMinimumPower(sessionManager, 174.03969297220306) // Theoretical value: 174.48588343261864, error: -0.26%
    testIntervalAveragePower(sessionManager, 174.50172189273627) // Theoretical value: 174.48588343261864, error: 0.0091%
    testIntervalMaximumPower(sessionManager, 175.2945034683264) // Theoretical value: 174.48588343261864, error: 0.46%
    testIntervalMinimumaverageForce(sessionManager, 392.90764116046944) // Theoretical value: 443.3153946513404, error: -11.37%
    testIntervalAverageaverageForce(sessionManager, 413.8686780293878) // Theoretical value: 443.3153946513404, error: -6.64%
    testIntervalMaximumaverageForce(sessionManager, 430.79166861871084) // Theoretical value: 443.3153946513404, error: -2.83%
    testIntervalMinimumStrokedistance(sessionManager, 11.563496945003902) // Theoretical value: 11.637665430710003, error: -0.64%
    testIntervalAverageStrokedistance(sessionManager, 11.638211594712308) // Theoretical value: 11.637665430710003, error: 0.0047%
    testIntervalMaximumStrokedistance(sessionManager, 11.761978815283301) // Theoretical value: 11.637665430710003, error: 1.07%
    testIntervalMinimumStrokerate(sessionManager, 20.245755307267242) // Theoretical value: 20.440246924647763, error: -0.95%
    testIntervalAverageStrokerate(sessionManager, 20.440200927662634) // Theoretical value: 20.440246924647763, error: -0.00023%
    testIntervalMaximumStrokerate(sessionManager, 20.56197927756095) // Theoretical value: 20.440246924647763, error: 0.60%
    testIntervalMinimumDragfactor(sessionManager, 119.93691792210524) // Theoretical value: 120, error: -0.053%
    testIntervalAverageDragfactor(sessionManager, 120.01351629830121) // Theoretical value: 120, error: 0.011%
    testIntervalMaximumDragfactor(sessionManager, 120.08628351102612) // Theoretical value: 120, error: 0.072%

    // Split metrics
    testSplitNumber(sessionManager, 2) // Theoretical value: 2, error: 0%
    testSplitType(sessionManager, 'rest') // Theoretical value: 'rest'
    testSplitTime(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitTimeSpentTotal(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentMoving(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 0) // Theoretical value: 0
    testSplitDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitWorkSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 0) // Theoretical value: 0
    testSplitMinimumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitAveragePace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMaximumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMinimumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitAveragePower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumDragfactor(sessionManager, undefined) // Theoretical value: undefined
  }, 120000)

  test('Noisy_TheoreticalModel_05: Correct SessionManager behaviour for a 60 seconds interval followed by a 100 seconds interval with 25 seconds splits, with random noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.randomNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 60
    }
    intervalSettings[1] = {
      type: 'time',
      targetTime: 100,
      split: {
        type: 'time',
        targetTime: 25
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'time')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'time')
    testSplitType(sessionManager, 'time')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 160.0081397176136) // Theoretical value: 160, error: 0.0051%
    testTotalLinearDistance(sessionManager, 634.5919954276774) // Theoretical value: 634.5817135763349, error: 0.0016%
    testTotalWork(sessionManager, 28325.493963903595) // Theoretical value: 28377.02915978361, error: -0.18%
    testTotalCalories(sessionManager, 40.310672561137885) // Theoretical value: 40.35907539027011, error: -0.12%
    testTotalCaloriesPerMinute(sessionManager, 15.209451188555704) // Theoretical value: 15.229867425289362, error: -0.13%
    testTotalCaloriesPerHour(sessionManager, 912.567071313342) // Theoretical value: 913.7920455173617, error: -0.13%
    testTotalNumberOfStrokes(sessionManager, 54) // Theoretical value: 54, error: 0%
    testStrokeState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 157.7462644029496) // Theoretical value: 157.77824713322644, error: -0.020%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.05086718636713) // Theoretical value: 120, error: 0.042%

    // Session metrics
    testSessionType(sessionManager, 'time') // Theoretical value: 'time'
    testSessionState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testSessionTime(sessionManager, 160.0081397176136) // Theoretical value: 160, error: 0.0051%
    testSessionMovingTimeTarget(sessionManager, 160) // Theoretical value: 160, error: 0%
    testSessionMovingTimeToEnd(sessionManager, -0.008139717613602215) // Theoretical value: 0
    testSessionMovingTimeProjectedEnd(sessionManager, 160) // Theoretical value: 160, error: 0%
    testSessionTimeSpentTotal(sessionManager, 160.0081397176136) // Theoretical value: 160, error: 0.0051%
    testSessionTimeSpentMoving(sessionManager, 160.0081397176136) // Theoretical value: 160, error: 0.0051%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 634.5919954276774) // Theoretical value: 634.5817135763349, error: 0.0016%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, 634.4039738527453) // Theoretical value: 634.5817135763349, error: -0.028%
    testSessionWorkSinceStart(sessionManager, 28325.493963903595) // Theoretical value: 28377.02915978361, error: -0.18%
    testSessionCaloriesSinceStart(sessionManager, 40.310672561137885) // Theoretical value: 40.35907539027011, error: -0.12%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 54) // Theoretical value: 54, error: 0%
    testSessionMinimumPace(sessionManager, 126.42943567997236) // Theoretical value: 126.11572743287861, error: 0.25%
    testSessionAveragePace(sessionManager, 126.07166562964413) // Theoretical value: 126.06729486284932, error: 0.0035%
    testSessionMaximumPace(sessionManager, 125.922558393526) // Theoretical value: 126.11572743287861, error: -0.15%
    testSessionMinimumLinearVelocity(sessionManager, 3.954775225491296) // Theoretical value: 3.964612583835829, error: -0.25%
    testSessionAverageLinearVelocity(sessionManager, 3.965998208263788) // Theoretical value: 3.966135709852093, error: -0.0035%
    testSessionMaximumLinearVelocity(sessionManager, 3.970694420275583) // Theoretical value: 3.964612583835829, error: 0.15%
    testSessionMinimumPower(sessionManager, 173.19025272919257) // Theoretical value: 174.48588343261864, error: -0.74%
    testSessionAveragePower(sessionManager, 174.4925393521053) // Theoretical value: 174.48588343261864, error: 0.0038%
    testSessionMaximumPower(sessionManager, 175.29058394525285) // Theoretical value: 174.48588343261864, error: 0.46%
    testSessionMinimumaverageForce(sessionManager, 392.90764116046944) // Theoretical value: 443.3153946513404, error: -11.37%
    testSessionAverageaverageForce(sessionManager, 413.95973052736304) // Theoretical value: 443.3153946513404, error: -6.62%
    testSessionMaximumaverageForce(sessionManager, 436.82338597290845) // Theoretical value: 443.3153946513404, error: -1.46%
    testSessionMinimumStrokedistance(sessionManager, 11.563496945003902) // Theoretical value: 11.637665430710003, error: -0.64%
    testSessionAverageStrokedistance(sessionManager, 11.638197822810003) // Theoretical value: 11.637665430710003, error: 0.0046%
    testSessionMaximumStrokedistance(sessionManager, 11.76192729292702) // Theoretical value: 11.637665430710003, error: 1.07%
    testSessionMinimumStrokerate(sessionManager, 20.245755307267242) // Theoretical value: 20.440246924647763, error: -0.95%
    testSessionAverageStrokerate(sessionManager, 20.439856024260397) // Theoretical value: 20.440246924647763, error: -0.0019%
    testSessionMaximumStrokerate(sessionManager, 20.562007738465034) // Theoretical value: 20.440246924647763, error: 0.60%
    testSessionMinimumDragfactor(sessionManager, 119.92864728069523) // Theoretical value: 120, error: -0.059%
    testSessionAverageDragfactor(sessionManager, 120.00866192015026) // Theoretical value: 120, error: 0.0072%
    testSessionMaximumDragfactor(sessionManager, 120.08628351102612) // Theoretical value: 120, error: 0.072%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'time') // Theoretical value: 'time'
    testIntervalTime(sessionManager, 100.0081397176136) // Theoretical value: 100, error: 0.0081%
    testIntervalMovingTimeTarget(sessionManager, 100) // Theoretical value: 100, error: 0%
    testIntervalMovingTimeToEnd(sessionManager, -0.008139717613602215) // Theoretical value: 0
    testIntervalMovingTimeProjectedEnd(sessionManager, 100) // Theoretical value: 100, error: 0%
    testIntervalTimeSpentTotal(sessionManager, 100.0081397176136) // Theoretical value: 100, error: 0.0081%
    testIntervalTimeSpentMoving(sessionManager, 100.0081397176136) // Theoretical value: 100, error: 0.0081%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 396.4693395596071) // Theoretical value: 396.42295077581207, error: 0.012%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, 396.28131798467496) // Theoretical value: 396.42295077581207, error: -0.036%
    testIntervalWorkSinceStart(sessionManager, 17834.288116682634) // Theoretical value: 17867.018359863756, error: -0.18%
    testIntervalCaloriesSinceStart(sessionManager, 25.319047944736965) // Theoretical value: 25.349541295108338, error: -0.12%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 34) // Theoretical value: 34, error: 0%
    testIntervalMinimumPace(sessionManager, 126.22341362385681) // Theoretical value: 126.11572743287861, error: 0.085%
    testIntervalAveragePace(sessionManager, 126.12342208946262) // Theoretical value: 126.12791439584524, error: -0.0036%
    testIntervalMaximumPace(sessionManager, 125.922558393526) // Theoretical value: 126.11572743287861, error: -0.15%
    testIntervalMinimumLinearVelocity(sessionManager, 3.9612302158931443) // Theoretical value: 3.964612583835829, error: -0.085%
    testIntervalAverageLinearVelocity(sessionManager, 3.9643707070153633) // Theoretical value: 3.964229507758121, error: 0.0036%
    testIntervalMaximumLinearVelocity(sessionManager, 3.970694420275583) // Theoretical value: 3.964612583835829, error: 0.15%
    testIntervalMinimumPower(sessionManager, 174.03969297220306) // Theoretical value: 174.48588343261864, error: -0.26%
    testIntervalAveragePower(sessionManager, 174.499657517886) // Theoretical value: 174.48588343261864, error: 0.0079%
    testIntervalMaximumPower(sessionManager, 175.29058394525285) // Theoretical value: 174.48588343261864, error: 0.46%
    testIntervalMinimumaverageForce(sessionManager, 392.90764116046944) // Theoretical value: 443.3153946513404, error: -11.37%
    testIntervalAverageaverageForce(sessionManager, 413.76397363154206) // Theoretical value: 443.3153946513404, error: -6.67%
    testIntervalMaximumaverageForce(sessionManager, 430.79166861871084) // Theoretical value: 443.3153946513404, error: -2.83%
    testIntervalMinimumStrokedistance(sessionManager, 11.563496945003902) // Theoretical value: 11.637665430710003, error: -0.64%
    testIntervalAverageStrokedistance(sessionManager, 11.638434108146962) // Theoretical value: 11.637665430710003, error: 0.0066%
    testIntervalMaximumStrokedistance(sessionManager, 11.76192729292702) // Theoretical value: 11.637665430710003, error: 1.07%
    testIntervalMinimumStrokerate(sessionManager, 20.245755307267242) // Theoretical value: 20.440246924647763, error: -0.95%
    testIntervalAverageStrokerate(sessionManager, 20.439709467531756) // Theoretical value: 20.440246924647763, error: -0.0026%
    testIntervalMaximumStrokerate(sessionManager, 20.56197927756095) // Theoretical value: 20.440246924647763, error: 0.60%
    testIntervalMinimumDragfactor(sessionManager, 119.93691792210524) // Theoretical value: 120, error: -0.053%
    testIntervalAverageDragfactor(sessionManager, 120.01289364710885) // Theoretical value: 120, error: 0.011%
    testIntervalMaximumDragfactor(sessionManager, 120.08628351102612) // Theoretical value: 120, error: 0.072%

    // Split metrics
    testSplitNumber(sessionManager, 4) // Theoretical value: 4, error: 0%
    testSplitType(sessionManager, 'time') // Theoretical value: 'time'
    testSplitTime(sessionManager, 25.008139717613602) // Theoretical value: 25, error: 0.033%
    testSplitMovingTimeTarget(sessionManager, 25) // Theoretical value: 25, error: 0%
    testSplitMovingTimeToEnd(sessionManager, -0.008139717613602215) // Theoretical value: 0
    testSplitMovingTimeProjectedEnd(sessionManager, 25) // Theoretical value: 25, error: 0%
    testSplitTimeSpentTotal(sessionManager, 25.008139717613602) // Theoretical value: 25, error: 0.033%
    testSplitTimeSpentMoving(sessionManager, 25.008139717613602) // Theoretical value: 25, error: 0.033%
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 99.40773655893611) // Theoretical value: 99.37670962158177, error: 0.031%
    testSplitDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceProjectedEnd(sessionManager, 99.21971498400399) // Theoretical value: 99.37670962158177, error: -0.16%
    testSplitWorkSinceStart(sessionManager, 4200.206672949236) // Theoretical value: 4206.60687733291, error: -0.15%
    testSplitCaloriesSinceStart(sessionManager, 6.083521526687548) // Theoretical value: 6.089625597459914, error: -0.10%
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 8) // Theoretical value: 8, error: 0%
    testSplitMinimumPace(sessionManager, 126.20463725066432) // Theoretical value: 126.11572743287861, error: 0.070%
    testSplitAveragePace(sessionManager, 125.78568119186058) // Theoretical value: 125.78399956689005, error: 0.0013%
    testSplitMaximumPace(sessionManager, 125.922558393526) // Theoretical value: 126.11572743287861, error: -0.15%
    testSplitMinimumLinearVelocity(sessionManager, 3.9618195566531615) // Theoretical value: 3.964612583835829, error: -0.070%
    testSplitAverageLinearVelocity(sessionManager, 3.975015242294163) // Theoretical value: 3.975068384863271, error: -0.0013%
    testSplitMaximumLinearVelocity(sessionManager, 3.970694420275583) // Theoretical value: 3.964612583835829, error: 0.15%
    testSplitMinimumPower(sessionManager, 174.1175834558515) // Theoretical value: 174.48588343261864, error: -0.21%
    testSplitAveragePower(sessionManager, 174.52528212761334) // Theoretical value: 174.48588343261864, error: 0.023%
    testSplitMaximumPower(sessionManager, 175.29058394525285) // Theoretical value: 174.48588343261864, error: 0.46%
    testSplitMinimumaverageForce(sessionManager, 397.1047844418747) // Theoretical value: 443.3153946513404, error: -10.42%
    testSplitAverageaverageForce(sessionManager, 412.3439524555521) // Theoretical value: 443.3153946513404, error: -6.99%
    testSplitMaximumaverageForce(sessionManager, 425.88770469265296) // Theoretical value: 443.3153946513404, error: -3.93%
    testSplitMinimumStrokedistance(sessionManager, 11.581603387560946) // Theoretical value: 11.637665430710003, error: -0.48%
    testSplitAverageStrokedistance(sessionManager, 11.646046119017486) // Theoretical value: 11.637665430710003, error: 0.072%
    testSplitMaximumStrokedistance(sessionManager, 11.76192729292702) // Theoretical value: 11.637665430710003, error: 1.07%
    testSplitMinimumStrokerate(sessionManager, 20.24579831167744) // Theoretical value: 20.440246924647763, error: -0.95%
    testSplitAverageStrokerate(sessionManager, 20.42736604890764) // Theoretical value: 20.440246924647763, error: -0.063%
    testSplitMaximumStrokerate(sessionManager, 20.524033811395725) // Theoretical value: 20.440246924647763, error: 0.41%
    testSplitMinimumDragfactor(sessionManager, 119.94284783746659) // Theoretical value: 120, error: -0.048%
    testSplitAverageDragfactor(sessionManager, 119.9993808869542) // Theoretical value: 120, error: -0.00052%
    testSplitMaximumDragfactor(sessionManager, 120.05086718636713) // Theoretical value: 120, error: 0.042%
  }, 120000)

  test('Noisy_TheoreticalModel_06: Correct SessionManager behaviour for a 200 meter interval followed by a 500 meter interval, both with 100 meter splits, with random noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.randomNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'distance',
      targetDistance: 200,
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    intervalSettings[1] = {
      type: 'distance',
      targetDistance: 500,
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'distance')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'distance')
    testSplitType(sessionManager, 'distance')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 176.51926830775653) // Theoretical value: 176.51330645549942, error: 0.0034%
    testTotalLinearDistance(sessionManager, 700.0108655692292) // Theoretical value: 700, error: 0.0016%
    testTotalWork(sessionManager, 31473.80820848069) // Theoretical value: 31530.032399759566, error: -0.18%
    testTotalCalories(sessionManager, 44.684994462294654) // Theoretical value: 44.738044490110255, error: -0.12%
    testTotalCaloriesPerMinute(sessionManager, 15.209821713166516) // Theoretical value: 15.229867425289362, error: -0.13%
    testTotalCaloriesPerHour(sessionManager, 912.5893027899908) // Theoretical value: 913.7920455173617, error: -0.13%
    testTotalNumberOfStrokes(sessionManager, 60) // Theoretical value: 60, error: 0%
    testStrokeState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 175.35446468137988) // Theoretical value: 175.39055883019992, error: -0.021%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.04622600461425) // Theoretical value: 120, error: 0.039%

    // Session metrics
    testSessionType(sessionManager, 'distance') // Theoretical value: 'distance'
    testSessionState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testSessionTime(sessionManager, 176.51926830775653) // Theoretical value: 176.51330645549942, error: 0.0034%
    testSessionMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeProjectedEnd(sessionManager, 176.55350331145104) // Theoretical value: 176.51330645549942, error: 0.023%
    testSessionTimeSpentTotal(sessionManager, 176.51926830775653) // Theoretical value: 176.51330645549942, error: 0.0034%
    testSessionTimeSpentMoving(sessionManager, 176.51926830775653) // Theoretical value: 176.51330645549942, error: 0.0034%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 700.0108655692292) // Theoretical value: 700, error: 0.0016%
    testSessionDistanceToEnd(sessionManager, -0.010865569229167704) // Theoretical value: 0
    testSessionDistanceTarget(sessionManager, 700) // Theoretical value: 700, error: 0%
    testSessionDistanceProjectedEnd(sessionManager, 700) // Theoretical value: 700, error: 0%
    testSessionWorkSinceStart(sessionManager, 31473.80820848069) // Theoretical value: 31530.032399759566, error: -0.18%
    testSessionCaloriesSinceStart(sessionManager, 44.684994462294654) // Theoretical value: 44.738044490110255, error: -0.12%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 60) // Theoretical value: 60, error: 0%
    testSessionMinimumPace(sessionManager, 126.42943567997236) // Theoretical value: 126.11572743287861, error: 0.25%
    testSessionAveragePace(sessionManager, 126.08323455394941) // Theoretical value: 126.08093318249959, error: 0.0018%
    testSessionMaximumPace(sessionManager, 125.922558393526) // Theoretical value: 126.11572743287861, error: -0.15%
    testSessionMinimumLinearVelocity(sessionManager, 3.954775225491296) // Theoretical value: 3.964612583835829, error: -0.25%
    testSessionAverageLinearVelocity(sessionManager, 3.965634303155955) // Theoretical value: 3.9657066883876895, error: -0.0018%
    testSessionMaximumLinearVelocity(sessionManager, 3.970694420275583) // Theoretical value: 3.964612583835829, error: 0.15%
    testSessionMinimumPower(sessionManager, 173.19025272919257) // Theoretical value: 174.48588343261864, error: -0.74%
    testSessionAveragePower(sessionManager, 174.49678705714248) // Theoretical value: 174.48588343261864, error: 0.0062%
    testSessionMaximumPower(sessionManager, 175.29058394525285) // Theoretical value: 174.48588343261864, error: 0.46%
    testSessionMinimumaverageForce(sessionManager, 392.90764116046944) // Theoretical value: 443.3153946513404, error: -11.37%
    testSessionAverageaverageForce(sessionManager, 414.171107730644) // Theoretical value: 443.3153946513404, error: -6.57%
    testSessionMaximumaverageForce(sessionManager, 436.82338597290845) // Theoretical value: 443.3153946513404, error: -1.46%
    testSessionMinimumStrokedistance(sessionManager, 11.563496945003902) // Theoretical value: 11.637665430710003, error: -0.64%
    testSessionAverageStrokedistance(sessionManager, 11.6381501842848) // Theoretical value: 11.637665430710003, error: 0.0042%
    testSessionMaximumStrokedistance(sessionManager, 11.76192729292702) // Theoretical value: 11.637665430710003, error: 1.07%
    testSessionMinimumStrokerate(sessionManager, 20.245755307267242) // Theoretical value: 20.440246924647763, error: -0.95%
    testSessionAverageStrokerate(sessionManager, 20.440100737884922) // Theoretical value: 20.440246924647763, error: -0.00072%
    testSessionMaximumStrokerate(sessionManager, 20.562007738465034) // Theoretical value: 20.440246924647763, error: 0.60%
    testSessionMinimumDragfactor(sessionManager, 119.92864728069523) // Theoretical value: 120, error: -0.059%
    testSessionAverageDragfactor(sessionManager, 120.01035158278152) // Theoretical value: 120, error: 0.0086%
    testSessionMaximumDragfactor(sessionManager, 120.08628351102612) // Theoretical value: 120, error: 0.072%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'distance') // Theoretical value: 'distance'
    testIntervalTime(sessionManager, 126.12262573568182) // Theoretical value: 126.12394197667776, error: -0.0010%
    testIntervalMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeProjectedEnd(sessionManager, 126.15686073937633) // Theoretical value: 126.12394197667776, error: 0.026%
    testIntervalTimeSpentTotal(sessionManager, 126.12262573568182) // Theoretical value: 126.12394197667776, error: -0.0010%
    testIntervalTimeSpentMoving(sessionManager, 126.12262573568182) // Theoretical value: 126.12394197667776, error: -0.0010%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 500.01086556922917) // Theoretical value: 500, error: 0.0022%
    testIntervalDistanceToEnd(sessionManager, -0.010865569229167704) // Theoretical value: 0
    testIntervalDistanceTarget(sessionManager, 500) // Theoretical value: 500, error: 0%
    testIntervalDistanceProjectedEnd(sessionManager, 500) // Theoretical value: 500, error: 0%
    testIntervalWorkSinceStart(sessionManager, 22556.28857215778) // Theoretical value: 22596.52321982769, error: -0.18%
    testIntervalCaloriesSinceStart(sessionManager, 31.99239840383804) // Theoretical value: 32.03082680265428, error: -0.12%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 43) // Theoretical value: 43, error: 0%
    testIntervalMinimumPace(sessionManager, 126.22341362385681) // Theoretical value: 126.11572743287861, error: 0.085%
    testIntervalAveragePace(sessionManager, 126.11988500699837) // Theoretical value: 126.12394197667776, error: -0.0032%
    testIntervalMaximumPace(sessionManager, 125.922558393526) // Theoretical value: 126.11572743287861, error: -0.15%
    testIntervalMinimumLinearVelocity(sessionManager, 3.9612302158931443) // Theoretical value: 3.964612583835829, error: -0.085%
    testIntervalAverageLinearVelocity(sessionManager, 3.9644818893726) // Theoretical value: 3.964354365743323, error: 0.0032%
    testIntervalMaximumLinearVelocity(sessionManager, 3.970694420275583) // Theoretical value: 3.964612583835829, error: 0.15%
    testIntervalMinimumPower(sessionManager, 174.03969297220306) // Theoretical value: 174.48588343261864, error: -0.26%
    testIntervalAveragePower(sessionManager, 174.5064710397765) // Theoretical value: 174.48588343261864, error: 0.012%
    testIntervalMaximumPower(sessionManager, 175.29058394525285) // Theoretical value: 174.48588343261864, error: 0.46%
    testIntervalMinimumaverageForce(sessionManager, 392.90764116046944) // Theoretical value: 443.3153946513404, error: -11.37%
    testIntervalAverageaverageForce(sessionManager, 414.1554024059733) // Theoretical value: 443.3153946513404, error: -6.58%
    testIntervalMaximumaverageForce(sessionManager, 430.79166861871084) // Theoretical value: 443.3153946513404, error: -2.83%
    testIntervalMinimumStrokedistance(sessionManager, 11.563496945003902) // Theoretical value: 11.637665430710003, error: -0.64%
    testIntervalAverageStrokedistance(sessionManager, 11.638688409442697) // Theoretical value: 11.637665430710003, error: 0.0088%
    testIntervalMaximumStrokedistance(sessionManager, 11.76192729292702) // Theoretical value: 11.637665430710003, error: 1.07%
    testIntervalMinimumStrokerate(sessionManager, 20.245755307267242) // Theoretical value: 20.440246924647763, error: -0.95%
    testIntervalAverageStrokerate(sessionManager, 20.439537908304764) // Theoretical value: 20.440246924647763, error: -0.0035%
    testIntervalMaximumStrokerate(sessionManager, 20.56197927756095) // Theoretical value: 20.440246924647763, error: 0.60%
    testIntervalMinimumDragfactor(sessionManager, 119.92864728069523) // Theoretical value: 120, error: -0.059%
    testIntervalAverageDragfactor(sessionManager, 120.01085660123431) // Theoretical value: 120, error: 0.0090%
    testIntervalMaximumDragfactor(sessionManager, 120.08628351102612) // Theoretical value: 120, error: 0.072%

    // Split metrics
    testSplitNumber(sessionManager, 6) // Theoretical value: 6, error: 0%
    testSplitType(sessionManager, 'distance') // Theoretical value: 'distance'
    testSplitTime(sessionManager, 25.23072937945159) // Theoretical value: 25.229961401617174, error: 0.0030%
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeProjectedEnd(sessionManager, 25.264964383146093) // Theoretical value: 25.229961401617174, error: 0.14%
    testSplitTimeSpentTotal(sessionManager, 25.23072937945159) // Theoretical value: 25.229961401617174, error: 0.0030%
    testSplitTimeSpentMoving(sessionManager, 25.23072937945159) // Theoretical value: 25.229961401617174, error: 0.0030%
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 100.01086556922917) // Theoretical value: 100, error: 0.011%
    testSplitDistanceToEnd(sessionManager, -0.010865569229167704) // Theoretical value: 0
    testSplitDistanceTarget(sessionManager, 100) // Theoretical value: 100, error: 0%
    testSplitDistanceProjectedEnd(sessionManager, 100) // Theoretical value: 100, error: 0%
    testSplitWorkSinceStart(sessionManager, 4722.177976915991) // Theoretical value: 4729.504859963934, error: -0.15%
    testSplitCaloriesSinceStart(sessionManager, 6.599873140588578) // Theoretical value: 6.6067871262908895, error: -0.10%
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 9) // Theoretical value: 9, error: 0%
    testSplitMinimumPace(sessionManager, 126.20463725066432) // Theoretical value: 126.11572743287861, error: 0.070%
    testSplitAveragePace(sessionManager, 126.13994107463485) // Theoretical value: 126.14980700808587, error: -0.0078%
    testSplitMaximumPace(sessionManager, 125.922558393526) // Theoretical value: 126.11572743287861, error: -0.15%
    testSplitMinimumLinearVelocity(sessionManager, 3.9618195566531615) // Theoretical value: 3.964612583835829, error: -0.070%
    testSplitAverageLinearVelocity(sessionManager, 3.963851542503564) // Theoretical value: 3.963541537308506, error: 0.0078%
    testSplitMaximumLinearVelocity(sessionManager, 3.970694420275583) // Theoretical value: 3.964612583835829, error: 0.15%
    testSplitMinimumPower(sessionManager, 174.1175834558515) // Theoretical value: 174.48588343261864, error: -0.21%
    testSplitAveragePower(sessionManager, 174.5500176591859) // Theoretical value: 174.48588343261864, error: 0.037%
    testSplitMaximumPower(sessionManager, 175.29058394525285) // Theoretical value: 174.48588343261864, error: 0.46%
    testSplitMinimumaverageForce(sessionManager, 397.1047844418747) // Theoretical value: 443.3153946513404, error: -10.42%
    testSplitAverageaverageForce(sessionManager, 413.5414202139325) // Theoretical value: 443.3153946513404, error: -6.72%
    testSplitMaximumaverageForce(sessionManager, 427.32066260417855) // Theoretical value: 443.3153946513404, error: -3.61%
    testSplitMinimumStrokedistance(sessionManager, 11.563998548160251) // Theoretical value: 11.637665430710003, error: -0.63%
    testSplitAverageStrokedistance(sessionManager, 11.641785502143117) // Theoretical value: 11.637665430710003, error: 0.035%
    testSplitMaximumStrokedistance(sessionManager, 11.76192729292702) // Theoretical value: 11.637665430710003, error: 1.07%
    testSplitMinimumStrokerate(sessionManager, 20.24579831167744) // Theoretical value: 20.440246924647763, error: -0.95%
    testSplitAverageStrokerate(sessionManager, 20.43585713707206) // Theoretical value: 20.440246924647763, error: -0.021%
    testSplitMaximumStrokerate(sessionManager, 20.56180012769148) // Theoretical value: 20.440246924647763, error: 0.59%
    testSplitMinimumDragfactor(sessionManager, 119.94284783746659) // Theoretical value: 120, error: -0.048%
    testSplitAverageDragfactor(sessionManager, 120.01157665032477) // Theoretical value: 120, error: 0.0096%
    testSplitMaximumDragfactor(sessionManager, 120.07568943090939) // Theoretical value: 120, error: 0.063%
  }, 120000)
})

describe('Test of the SessionManager with the stroke chain and systematic noisy data', () => {
  test('Biased_TheoreticalModel_01: Correct SessionManager behaviour for an unlimited run, with systematic noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.systematicNoise)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 1)
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 196.0291679783748) // Theoretical value: 196.06748524434448, error: -0.020%
    testTotalLinearDistance(sessionManager, 774.0459822065225) // Theoretical value: 774.0759429471925, error: -0.0039%
    testTotalWork(sessionManager, 34207.149284179206) // Theoretical value: 34157.53509973953, error: 0.15%
    testTotalCalories(sessionManager, 48.9140014117019) // Theoretical value: 48.86994291297112, error: 0.090%
    testTotalCaloriesPerMinute(sessionManager, 15.23357983446018) // Theoretical value: 15.229867425289362, error: 0.024%
    testTotalCaloriesPerHour(sessionManager, 914.014790067611) // Theoretical value: 913.7920455173617, error: 0.024%
    testTotalNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testStrokeState(sessionManager, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 190.03315278781733) // Theoretical value: 190.06748524434448, error: -0.018%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.00000000005942) // Theoretical value: 120, error: 5.0e-11%

    // Session metrics
    testSessionType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testSessionState(sessionManager, 'Paused') // Theoretical value: 'Paused'
    testSessionTime(sessionManager, 196.0291679783748) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionTimeSpentTotal(sessionManager, 196.0291679783748) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionTimeSpentMoving(sessionManager, 196.0291679783748) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 774.0459822065225) // Theoretical value: 774.0759429471925, error: -0.0039%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionWorkSinceStart(sessionManager, 34207.149284179206) // Theoretical value: 34157.53509973953, error: 0.15%
    testSessionCaloriesSinceStart(sessionManager, 48.9140014117019) // Theoretical value: 48.86994291297112, error: 0.090%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testSessionMinimumPace(sessionManager, 126.1449824977738) // Theoretical value: 126.11572743287861, error: 0.023%
    testSessionAveragePace(sessionManager, 126.62630675994674) // Theoretical value: 126.64615599461939, error: -0.016%
    testSessionMaximumPace(sessionManager, 125.64509949441874) // Theoretical value: 126.11572743287861, error: -0.37%
    testSessionMinimumLinearVelocity(sessionManager, 3.963693125953892) // Theoretical value: 3.964612583835829, error: -0.023%
    testSessionAverageLinearVelocity(sessionManager, 3.9486265752651275) // Theoretical value: 3.9480077075631312, error: 0.016%
    testSessionMaximumLinearVelocity(sessionManager, 3.9794628044543066) // Theoretical value: 3.964612583835829, error: 0.37%
    testSessionMinimumPower(sessionManager, 174.3645133515313) // Theoretical value: 174.48588343261864, error: -0.070%
    testSessionAveragePower(sessionManager, 174.56427304019752) // Theoretical value: 174.48588343261864, error: 0.045%
    testSessionMaximumPower(sessionManager, 176.45398172637732) // Theoretical value: 174.48588343261864, error: 1.13%
    testSessionMinimumaverageForce(sessionManager, 408.89553750800366) // Theoretical value: 443.3153946513404, error: -7.76%
    testSessionAverageaverageForce(sessionManager, 419.55512755114563) // Theoretical value: 443.3153946513404, error: -5.36%
    testSessionMaximumaverageForce(sessionManager, 422.39850542640323) // Theoretical value: 443.3153946513404, error: -4.72%
    testSessionMinimumStrokedistance(sessionManager, 11.6139141551389) // Theoretical value: 11.637665430710003, error: -0.20%
    testSessionAverageStrokedistance(sessionManager, 11.63849145303013) // Theoretical value: 11.637665430710003, error: 0.0071%
    testSessionMaximumStrokedistance(sessionManager, 11.691616563480133) // Theoretical value: 11.637665430710003, error: 0.46%
    testSessionMinimumStrokerate(sessionManager, 20.411773553623366) // Theoretical value: 20.440246924647763, error: -0.14%
    testSessionAverageStrokerate(sessionManager, 20.442011867931075) // Theoretical value: 20.440246924647763, error: 0.0086%
    testSessionMaximumStrokerate(sessionManager, 20.528529826055934) // Theoretical value: 20.440246924647763, error: 0.43%
    testSessionMinimumDragfactor(sessionManager, 119.99528475243268) // Theoretical value: 120, error: -0.0039%
    testSessionAverageDragfactor(sessionManager, 120.05453831870176) // Theoretical value: 120, error: 0.045%
    testSessionMaximumDragfactor(sessionManager, 121.17541312694517) // Theoretical value: 120, error: 0.98%
    testSessionNumberOfIntervals(sessionManager, 1) // Theoretical value: 1, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 0) // Theoretical value: 0
    testIntervalWorkoutStepNumber(sessionManager, 0) // Theoretical value: 0
    testIntervalType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testIntervalTime(sessionManager, 196.0291679783748) // Theoretical value: 196.06748524434448, error: -0.020%
    testIntervalMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalTimeSpentTotal(sessionManager, 196.0291679783748) // Theoretical value: 196.06748524434448, error: -0.020%
    testIntervalTimeSpentMoving(sessionManager, 196.0291679783748) // Theoretical value: 196.06748524434448, error: -0.020%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 774.0459822065225) // Theoretical value: 774.0759429471925, error: -0.0039%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalWorkSinceStart(sessionManager, 34207.149284179206) // Theoretical value: 34157.53509973953, error: 0.15%
    testIntervalCaloriesSinceStart(sessionManager, 48.9140014117019) // Theoretical value: 48.86994291297112, error: 0.090%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testIntervalMinimumPace(sessionManager, 126.1449824977738) // Theoretical value: 126.11572743287861, error: 0.023%
    testIntervalAveragePace(sessionManager, 126.62630675994674) // Theoretical value: 126.64615599461939, error: -0.016%
    testIntervalMaximumPace(sessionManager, 125.64509949441874) // Theoretical value: 126.11572743287861, error: -0.37%
    testIntervalMinimumLinearVelocity(sessionManager, 3.963693125953892) // Theoretical value: 3.964612583835829, error: -0.023%
    testIntervalAverageLinearVelocity(sessionManager, 3.9486265752651275) // Theoretical value: 3.9480077075631312, error: 0.016%
    testIntervalMaximumLinearVelocity(sessionManager, 3.9794628044543066) // Theoretical value: 3.964612583835829, error: 0.37%
    testIntervalMinimumPower(sessionManager, 174.3645133515313) // Theoretical value: 174.48588343261864, error: -0.070%
    testIntervalAveragePower(sessionManager, 174.56427304019752) // Theoretical value: 174.48588343261864, error: 0.045%
    testIntervalMaximumPower(sessionManager, 176.45398172637732) // Theoretical value: 174.48588343261864, error: 1.13%
    testIntervalMinimumaverageForce(sessionManager, 408.89553750800366) // Theoretical value: 443.3153946513404, error: -7.76%
    testIntervalAverageaverageForce(sessionManager, 419.55512755114563) // Theoretical value: 443.3153946513404, error: -5.36%
    testIntervalMaximumaverageForce(sessionManager, 422.39850542640323) // Theoretical value: 443.3153946513404, error: -4.72%
    testIntervalMinimumStrokedistance(sessionManager, 11.6139141551389) // Theoretical value: 11.637665430710003, error: -0.20%
    testIntervalAverageStrokedistance(sessionManager, 11.63849145303013) // Theoretical value: 11.637665430710003, error: 0.0071%
    testIntervalMaximumStrokedistance(sessionManager, 11.691616563480133) // Theoretical value: 11.637665430710003, error: 0.46%
    testIntervalMinimumStrokerate(sessionManager, 20.411773553623366) // Theoretical value: 20.440246924647763, error: -0.14%
    testIntervalAverageStrokerate(sessionManager, 20.442011867931075) // Theoretical value: 20.440246924647763, error: 0.0086%
    testIntervalMaximumStrokerate(sessionManager, 20.528529826055934) // Theoretical value: 20.440246924647763, error: 0.43%
    testIntervalMinimumDragfactor(sessionManager, 119.99528475243268) // Theoretical value: 120, error: -0.0039%
    testIntervalAverageDragfactor(sessionManager, 120.05453831870176) // Theoretical value: 120, error: 0.045%
    testIntervalMaximumDragfactor(sessionManager, 121.17541312694517) // Theoretical value: 120, error: 0.98%

    // Split metrics
    testSplitNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testSplitType(sessionManager, 'rest') // Theoretical value: 'rest'
    testSplitTime(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitTimeSpentTotal(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentMoving(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 0) // Theoretical value: 0
    testSplitDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitWorkSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 0) // Theoretical value: 0
    testSplitMinimumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitAveragePace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMaximumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMinimumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitAveragePower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumDragfactor(sessionManager, undefined) // Theoretical value: undefined
  }, 120000)

  test('Biased_TheoreticalModel_02: Correct SessionManager behaviour for a 30 seconds interval followed by an unlimited run with 100 meter splits, with systematic noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.systematicNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 30
    }
    intervalSettings[1] = {
      type: 'justrow',
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'time')
    testSplitType(sessionManager, 'time')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 196.0291679783748) // Theoretical value: 196.06748524434448, error: -0.020%
    testTotalLinearDistance(sessionManager, 774.0459822065225) // Theoretical value: 774.0759429471925, error: -0.0039%
    testTotalWork(sessionManager, 34207.149284179206) // Theoretical value: 34157.53509973953, error: 0.15%
    testTotalCalories(sessionManager, 48.9140014117019) // Theoretical value: 48.86994291297112, error: 0.090%
    testTotalCaloriesPerMinute(sessionManager, 15.23357983446018) // Theoretical value: 15.229867425289362, error: 0.024%
    testTotalCaloriesPerHour(sessionManager, 914.014790067611) // Theoretical value: 913.7920455173617, error: 0.024%
    testTotalNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testStrokeState(sessionManager, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 190.03315278781733) // Theoretical value: 190.06748524434448, error: -0.018%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.00000000005942) // Theoretical value: 120, error: 5.0e-11%

    // Session metrics
    testSessionType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testSessionState(sessionManager, 'Paused') // Theoretical value: 'Paused'
    testSessionTime(sessionManager, 196.0291679783748) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionTimeSpentTotal(sessionManager, 196.0291679783748) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionTimeSpentMoving(sessionManager, 196.0291679783748) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 774.0459822065225) // Theoretical value: 774.0759429471925, error: -0.0039%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionWorkSinceStart(sessionManager, 34207.149284179206) // Theoretical value: 34157.53509973953, error: 0.15%
    testSessionCaloriesSinceStart(sessionManager, 48.9140014117019) // Theoretical value: 48.86994291297112, error: 0.090%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testSessionMinimumPace(sessionManager, 126.1449824977738) // Theoretical value: 126.11572743287861, error: 0.023%
    testSessionAveragePace(sessionManager, 126.62630675994674) // Theoretical value: 126.64615599461939, error: -0.016%
    testSessionMaximumPace(sessionManager, 125.64509949441874) // Theoretical value: 126.11572743287861, error: -0.37%
    testSessionMinimumLinearVelocity(sessionManager, 3.963693125953892) // Theoretical value: 3.964612583835829, error: -0.023%
    testSessionAverageLinearVelocity(sessionManager, 3.9486265752651275) // Theoretical value: 3.9480077075631312, error: 0.016%
    testSessionMaximumLinearVelocity(sessionManager, 3.9794628044543066) // Theoretical value: 3.964612583835829, error: 0.37%
    testSessionMinimumPower(sessionManager, 174.3645133515313) // Theoretical value: 174.48588343261864, error: -0.070%
    testSessionAveragePower(sessionManager, 174.56427304019752) // Theoretical value: 174.48588343261864, error: 0.045%
    testSessionMaximumPower(sessionManager, 176.45398172637732) // Theoretical value: 174.48588343261864, error: 1.13%
    testSessionMinimumaverageForce(sessionManager, 408.89553750800366) // Theoretical value: 443.3153946513404, error: -7.76%
    testSessionAverageaverageForce(sessionManager, 419.55512755114563) // Theoretical value: 443.3153946513404, error: -5.36%
    testSessionMaximumaverageForce(sessionManager, 422.39850542640323) // Theoretical value: 443.3153946513404, error: -4.72%
    testSessionMinimumStrokedistance(sessionManager, 11.6139141551389) // Theoretical value: 11.637665430710003, error: -0.20%
    testSessionAverageStrokedistance(sessionManager, 11.63849145303013) // Theoretical value: 11.637665430710003, error: 0.0071%
    testSessionMaximumStrokedistance(sessionManager, 11.691616563480133) // Theoretical value: 11.637665430710003, error: 0.46%
    testSessionMinimumStrokerate(sessionManager, 20.411773553623366) // Theoretical value: 20.440246924647763, error: -0.14%
    testSessionAverageStrokerate(sessionManager, 20.442011867931075) // Theoretical value: 20.440246924647763, error: 0.0086%
    testSessionMaximumStrokerate(sessionManager, 20.528529826055934) // Theoretical value: 20.440246924647763, error: 0.43%
    testSessionMinimumDragfactor(sessionManager, 119.99528475243268) // Theoretical value: 120, error: -0.0039%
    testSessionAverageDragfactor(sessionManager, 120.05453831870176) // Theoretical value: 120, error: 0.045%
    testSessionMaximumDragfactor(sessionManager, 121.17541312694517) // Theoretical value: 120, error: 0.98%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testIntervalTime(sessionManager, 166.0291679783748) // Theoretical value: 166.06748524434448, error: -0.023%
    testIntervalMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalTimeSpentTotal(sessionManager, 166.0291679783748) // Theoretical value: 166.06748524434448, error: -0.023%
    testIntervalTimeSpentMoving(sessionManager, 166.0291679783748) // Theoretical value: 166.06748524434448, error: -0.023%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 654.7742764559399) // Theoretical value: 654.8716236087985, error: -0.015%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalWorkSinceStart(sessionManager, 28917.20788674318) // Theoretical value: 28902.529699779603, error: 0.051%
    testIntervalCaloriesSinceStart(sessionManager, 41.37596198557236) // Theoretical value: 41.365175865390235, error: 0.026%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 55) // Theoretical value: 55, error: 0%
    testIntervalMinimumPace(sessionManager, 126.14455330786608) // Theoretical value: 126.11572743287861, error: 0.023%
    testIntervalAveragePace(sessionManager, 126.7835145242965) // Theoretical value: 126.7939236160494, error: -0.0082%
    testIntervalMaximumPace(sessionManager, 126.0863420228873) // Theoretical value: 126.11572743287861, error: -0.023%
    testIntervalMinimumLinearVelocity(sessionManager, 3.963706611887627) // Theoretical value: 3.964612583835829, error: -0.023%
    testIntervalAverageLinearVelocity(sessionManager, 3.943730396463975) // Theoretical value: 3.9434066376404076, error: 0.0082%
    testIntervalMaximumLinearVelocity(sessionManager, 3.9655365678642625) // Theoretical value: 3.964612583835829, error: 0.023%
    testIntervalMinimumPower(sessionManager, 174.36629310930581) // Theoretical value: 174.48588343261864, error: -0.069%
    testIntervalAveragePower(sessionManager, 174.4859358980391) // Theoretical value: 174.48588343261864, error: 0.000030%
    testIntervalMaximumPower(sessionManager, 174.60790892063727) // Theoretical value: 174.48588343261864, error: 0.070%
    testIntervalMinimumaverageForce(sessionManager, 416.6818658219486) // Theoretical value: 443.3153946513404, error: -6.01%
    testIntervalAverageaverageForce(sessionManager, 419.8814452582884) // Theoretical value: 443.3153946513404, error: -5.29%
    testIntervalMaximumaverageForce(sessionManager, 422.39850542640323) // Theoretical value: 443.3153946513404, error: -4.72%
    testIntervalMinimumStrokedistance(sessionManager, 11.617043572402638) // Theoretical value: 11.637665430710003, error: -0.18%
    testIntervalAverageStrokedistance(sessionManager, 11.637699060585168) // Theoretical value: 11.637665430710003, error: 0.00029%
    testIntervalMaximumStrokedistance(sessionManager, 11.653690415903295) // Theoretical value: 11.637665430710003, error: 0.14%
    testIntervalMinimumStrokerate(sessionManager, 20.411822903376923) // Theoretical value: 20.440246924647763, error: -0.14%
    testIntervalAverageStrokerate(sessionManager, 20.440210510237122) // Theoretical value: 20.440246924647763, error: -0.00018%
    testIntervalMaximumStrokerate(sessionManager, 20.476938387885212) // Theoretical value: 20.440246924647763, error: 0.18%
    testIntervalMinimumDragfactor(sessionManager, 119.99999936515978) // Theoretical value: 120, error: -5.3e-7%
    testIntervalAverageDragfactor(sessionManager, 119.99999997954536) // Theoretical value: 120, error: -1.7e-8%
    testIntervalMaximumDragfactor(sessionManager, 120.00000002164218) // Theoretical value: 120, error: 1.8e-8%

    // Split metrics
    testSplitNumber(sessionManager, 8) // Theoretical value: 8, error: 0%
    testSplitType(sessionManager, 'rest') // Theoretical value: 'rest'
    testSplitTime(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitTimeSpentTotal(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentMoving(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 0) // Theoretical value: 0
    testSplitDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitWorkSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 0) // Theoretical value: 0
    testSplitMinimumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitAveragePace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMaximumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMinimumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitAveragePower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumDragfactor(sessionManager, undefined) // Theoretical value: undefined
  }, 120000)

  test('Biased_TheoreticalModel_03: Correct SessionManager behaviour for a 30 seconds interval followed by a 30 seconds interval with 100 meter splits, with systematic noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.systematicNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 30
    }
    intervalSettings[1] = {
      type: 'time',
      targetTime: 30,
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'time')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'time')
    testSplitType(sessionManager, 'time')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 60.00178078819006) // Theoretical value: 60, error: 0.0030%
    testTotalLinearDistance(sessionManager, 238.23275151564533) // Theoretical value: 238.15876280052285, error: 0.031%
    testTotalWork(sessionManager, 10545.652770611265) // Theoretical value: 10510.010799919855, error: 0.34%
    testTotalCalories(sessionManager, 15.043627228169424) // Theoretical value: 15.009534095161767, error: 0.23%
    testTotalCaloriesPerMinute(sessionManager, 15.217671141767758) // Theoretical value: 15.229867425289362, error: -0.080%
    testTotalCaloriesPerHour(sessionManager, 913.0602685060654) // Theoretical value: 913.7920455173617, error: -0.080%
    testTotalNumberOfStrokes(sessionManager, 20) // Theoretical value: 20, error: 0%
    testStrokeState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 57.94426420656997) // Theoretical value: 57.97514751704338, error: -0.053%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 119.99999999999066) // Theoretical value: 120, error: -7.8e-12%

    // Session metrics
    testSessionType(sessionManager, 'time') // Theoretical value: 'time'
    testSessionState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testSessionTime(sessionManager, 60.00178078819006) // Theoretical value: 60, error: 0.0030%
    testSessionMovingTimeTarget(sessionManager, 60) // Theoretical value: 60, error: 0%
    testSessionMovingTimeToEnd(sessionManager, -0.001780788190060889) // Theoretical value: 0
    testSessionMovingTimeProjectedEnd(sessionManager, 60) // Theoretical value: 60, error: 0%
    testSessionTimeSpentTotal(sessionManager, 60.00178078819006) // Theoretical value: 60, error: 0.0030%
    testSessionTimeSpentMoving(sessionManager, 60.00178078819006) // Theoretical value: 60, error: 0.0030%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 238.23275151564533) // Theoretical value: 238.15876280052285, error: 0.031%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, 238.0107217388383) // Theoretical value: 238.15876280052285, error: -0.062%
    testSessionWorkSinceStart(sessionManager, 10545.652770611265) // Theoretical value: 10510.010799919855, error: 0.34%
    testSessionCaloriesSinceStart(sessionManager, 15.043627228169424) // Theoretical value: 15.009534095161767, error: 0.23%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 20) // Theoretical value: 20, error: 0%
    testSessionMinimumPace(sessionManager, 126.1449824977738) // Theoretical value: 126.11572743287861, error: 0.023%
    testSessionAveragePace(sessionManager, 125.93100740023479) // Theoretical value: 125.9663916927861, error: -0.028%
    testSessionMaximumPace(sessionManager, 125.64509949441874) // Theoretical value: 126.11572743287861, error: -0.37%
    testSessionMinimumLinearVelocity(sessionManager, 3.963693125953892) // Theoretical value: 3.964612583835829, error: -0.023%
    testSessionAverageLinearVelocity(sessionManager, 3.970428017072051) // Theoretical value: 3.9693127133420476, error: 0.028%
    testSessionMaximumLinearVelocity(sessionManager, 3.9794628044543066) // Theoretical value: 3.964612583835829, error: 0.37%
    testSessionMinimumPower(sessionManager, 174.3645133515313) // Theoretical value: 174.48588343261864, error: -0.070%
    testSessionAveragePower(sessionManager, 174.74470697395918) // Theoretical value: 174.48588343261864, error: 0.15%
    testSessionMaximumPower(sessionManager, 176.45398172637732) // Theoretical value: 174.48588343261864, error: 1.13%
    testSessionMinimumaverageForce(sessionManager, 408.89553750800366) // Theoretical value: 443.3153946513404, error: -7.76%
    testSessionAverageaverageForce(sessionManager, 418.86454672453164) // Theoretical value: 443.3153946513404, error: -5.52%
    testSessionMaximumaverageForce(sessionManager, 422.39850542640323) // Theoretical value: 443.3153946513404, error: -4.72%
    testSessionMinimumStrokedistance(sessionManager, 11.6139141551389) // Theoretical value: 11.637665430710003, error: -0.20%
    testSessionAverageStrokedistance(sessionManager, 11.641003444006655) // Theoretical value: 11.637665430710003, error: 0.029%
    testSessionMaximumStrokedistance(sessionManager, 11.691616563480133) // Theoretical value: 11.637665430710003, error: 0.46%
    testSessionMinimumStrokerate(sessionManager, 20.411773553623366) // Theoretical value: 20.440246924647763, error: -0.14%
    testSessionAverageStrokerate(sessionManager, 20.444953228200543) // Theoretical value: 20.440246924647763, error: 0.023%
    testSessionMaximumStrokerate(sessionManager, 20.528529826055934) // Theoretical value: 20.440246924647763, error: 0.43%
    testSessionMinimumDragfactor(sessionManager, 119.99528475243268) // Theoretical value: 120, error: -0.0039%
    testSessionAverageDragfactor(sessionManager, 120.17724953572736) // Theoretical value: 120, error: 0.15%
    testSessionMaximumDragfactor(sessionManager, 121.17541312694517) // Theoretical value: 120, error: 0.98%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'time') // Theoretical value: 'time'
    testIntervalTime(sessionManager, 30.00178078819006) // Theoretical value: 30, error: 0.0059%
    testIntervalMovingTimeTarget(sessionManager, 30) // Theoretical value: 30, error: 0%
    testIntervalMovingTimeToEnd(sessionManager, -0.001780788190060889) // Theoretical value: 0
    testIntervalMovingTimeProjectedEnd(sessionManager, 30) // Theoretical value: 30, error: 0%
    testIntervalTimeSpentTotal(sessionManager, 30.00178078819006) // Theoretical value: 30, error: 0.0059%
    testIntervalTimeSpentMoving(sessionManager, 30.00178078819006) // Theoretical value: 30, error: 0.0059%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 118.9610457650628) // Theoretical value: 118.95444346212884, error: 0.0056%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, 118.73901598825577) // Theoretical value: 118.95444346212884, error: -0.18%
    testIntervalWorkSinceStart(sessionManager, 5255.71137317524) // Theoretical value: 5255.005399959928, error: 0.013%
    testIntervalCaloriesSinceStart(sessionManager, 7.5055878020398765) // Theoretical value: 7.504767047580883, error: 0.011%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 10) // Theoretical value: 10, error: 0%
    testIntervalMinimumPace(sessionManager, 126.14455330786608) // Theoretical value: 126.11572743287861, error: 0.023%
    testIntervalAveragePace(sessionManager, 126.09918059833147) // Theoretical value: 126.09869428522444, error: 0.00039%
    testIntervalMaximumPace(sessionManager, 126.0863420228873) // Theoretical value: 126.11572743287861, error: -0.023%
    testIntervalMinimumLinearVelocity(sessionManager, 3.963706611887627) // Theoretical value: 3.964612583835829, error: -0.023%
    testIntervalAverageLinearVelocity(sessionManager, 3.965132823445293) // Theoretical value: 3.9651481154042947, error: -0.00039%
    testIntervalMaximumLinearVelocity(sessionManager, 3.9655365678642625) // Theoretical value: 3.964612583835829, error: 0.023%
    testIntervalMinimumPower(sessionManager, 174.36629310930581) // Theoretical value: 174.48588343261864, error: -0.069%
    testIntervalAveragePower(sessionManager, 174.48526492916181) // Theoretical value: 174.48588343261864, error: -0.00035%
    testIntervalMaximumPower(sessionManager, 174.60790892063727) // Theoretical value: 174.48588343261864, error: 0.070%
    testIntervalMinimumaverageForce(sessionManager, 416.6818658219486) // Theoretical value: 443.3153946513404, error: -6.01%
    testIntervalAverageaverageForce(sessionManager, 420.00324232853416) // Theoretical value: 443.3153946513404, error: -5.26%
    testIntervalMaximumaverageForce(sessionManager, 422.39850542640323) // Theoretical value: 443.3153946513404, error: -4.72%
    testIntervalMinimumStrokedistance(sessionManager, 11.617043572402638) // Theoretical value: 11.637665430710003, error: -0.18%
    testIntervalAverageStrokedistance(sessionManager, 11.639031676987042) // Theoretical value: 11.637665430710003, error: 0.012%
    testIntervalMaximumStrokedistance(sessionManager, 11.653690415903295) // Theoretical value: 11.637665430710003, error: 0.14%
    testIntervalMinimumStrokerate(sessionManager, 20.411822903376923) // Theoretical value: 20.440246924647763, error: -0.14%
    testIntervalAverageStrokerate(sessionManager, 20.437840053139894) // Theoretical value: 20.440246924647763, error: -0.012%
    testIntervalMaximumStrokerate(sessionManager, 20.476935574693364) // Theoretical value: 20.440246924647763, error: 0.18%
    testIntervalMinimumDragfactor(sessionManager, 119.99999936515978) // Theoretical value: 120, error: -5.3e-7%
    testIntervalAverageDragfactor(sessionManager, 119.99999988739326) // Theoretical value: 120, error: -9.4e-8%
    testIntervalMaximumDragfactor(sessionManager, 120.00000002164218) // Theoretical value: 120, error: 1.8e-8%

    // Split metrics
    testSplitNumber(sessionManager, 2) // Theoretical value: 2, error: 0%
    testSplitType(sessionManager, 'distance') // Theoretical value: 'distance'
    testSplitTime(sessionManager, 4.670143717027059) // Theoretical value: 4.668404186068393, error: 0.037%
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeProjectedEnd(sessionManager, 24.933226967656438) // Theoretical value: 25.10738515238274, error: -0.69%
    testSplitTimeSpentTotal(sessionManager, 4.670143717027059) // Theoretical value: 4.668404186068393, error: 0.037%
    testSplitTimeSpentMoving(sessionManager, 4.670143717027059) // Theoretical value: 4.668404186068393, error: 0.037%
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 18.961045765062806) // Theoretical value: 18.954443462128836, error: 0.035%
    testSplitDistanceToEnd(sessionManager, 81.03895423493722) // Theoretical value: 81.04555653787119, error: -0.0081%
    testSplitDistanceTarget(sessionManager, 100) // Theoretical value: 100, error: 0%
    testSplitDistanceProjectedEnd(sessionManager, 100) // Theoretical value: 100, error: 0%
    testSplitWorkSinceStart(sessionManager, 888.9316835628088) // Theoretical value: 889.2659118565425, error: -0.038%
    testSplitCaloriesSinceStart(sessionManager, 1.2304836316042707) // Theoretical value: 1.2359535982262155, error: -0.44%
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 1) // Theoretical value: 1, error: 0%
    testSplitMinimumPace(sessionManager, 126.14449960480138) // Theoretical value: 126.11572743287861, error: 0.023%
    testSplitAveragePace(sessionManager, 123.15100588049212) // Theoretical value: 123.14801527662658, error: 0.0024%
    testSplitMaximumPace(sessionManager, 126.08638318422693) // Theoretical value: 126.11572743287861, error: -0.023%
    testSplitMinimumLinearVelocity(sessionManager, 3.963708299342833) // Theoretical value: 3.964612583835829, error: -0.023%
    testSplitAverageLinearVelocity(sessionManager, 4.060056159713455) // Theoretical value: 4.0601547566710945, error: -0.0024%
    testSplitMaximumLinearVelocity(sessionManager, 3.965535273301016) // Theoretical value: 3.964612583835829, error: 0.023%
    testSplitMinimumPower(sessionManager, 174.3665158043607) // Theoretical value: 174.48588343261864, error: -0.068%
    testSplitAveragePower(sessionManager, 174.48401959364074) // Theoretical value: 174.48588343261864, error: -0.0011%
    testSplitMaximumPower(sessionManager, 174.60773793266787) // Theoretical value: 174.48588343261864, error: 0.070%
    testSplitMinimumaverageForce(sessionManager, 417.2161127908846) // Theoretical value: 443.3153946513404, error: -5.89%
    testSplitAverageaverageForce(sessionManager, 418.7026327263864) // Theoretical value: 443.3153946513404, error: -5.55%
    testSplitMaximumaverageForce(sessionManager, 421.6756725973902) // Theoretical value: 443.3153946513404, error: -4.88%
    testSplitMinimumStrokedistance(sessionManager, 11.63536698887481) // Theoretical value: 11.637665430710003, error: -0.020%
    testSplitAverageStrokedistance(sessionManager, 11.641474793068634) // Theoretical value: 11.637665430710003, error: 0.033%
    testSplitMaximumStrokedistance(sessionManager, 11.653690401455965) // Theoretical value: 11.637665430710003, error: 0.14%
    testSplitMinimumStrokerate(sessionManager, 20.411822903376923) // Theoretical value: 20.440246924647763, error: -0.14%
    testSplitAverageStrokerate(sessionManager, 20.433495323397242) // Theoretical value: 20.440246924647763, error: -0.033%
    testSplitMaximumStrokerate(sessionManager, 20.449041138501613) // Theoretical value: 20.440246924647763, error: 0.043%
    testSplitMinimumDragfactor(sessionManager, 119.99999999999066) // Theoretical value: 120, error: -7.8e-12%
    testSplitAverageDragfactor(sessionManager, 119.99999999999619) // Theoretical value: 120, error: -3.2e-12%
    testSplitMaximumDragfactor(sessionManager, 120.00000000000722) // Theoretical value: 120, error: 6.0e-12%
  }, 120000)

  test('Biased_TheoreticalModel_04: Correct SessionManager behaviour for a 60 seconds interval followed by an unlimited run, with systematic noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.systematicNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 60
    }
    intervalSettings[1] = {
      type: 'justrow'
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'time')
    testSplitType(sessionManager, 'time')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 196.0291679783748) // Theoretical value: 196.06748524434448, error: -0.020%
    testTotalLinearDistance(sessionManager, 774.0459822065225) // Theoretical value: 774.0759429471925, error: -0.0039%
    testTotalWork(sessionManager, 34207.149284179206) // Theoretical value: 34157.53509973953, error: 0.15%
    testTotalCalories(sessionManager, 48.9140014117019) // Theoretical value: 48.86994291297112, error: 0.090%
    testTotalCaloriesPerMinute(sessionManager, 15.23357983446018) // Theoretical value: 15.229867425289362, error: 0.024%
    testTotalCaloriesPerHour(sessionManager, 914.014790067611) // Theoretical value: 913.7920455173617, error: 0.024%
    testTotalNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testStrokeState(sessionManager, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 190.03315278781733) // Theoretical value: 190.06748524434448, error: -0.018%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.00000000005942) // Theoretical value: 120, error: 5.0e-11%

    // Session metrics
    testSessionType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testSessionState(sessionManager, 'Paused') // Theoretical value: 'Paused'
    testSessionTime(sessionManager, 196.0291679783748) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionTimeSpentTotal(sessionManager, 196.0291679783748) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionTimeSpentMoving(sessionManager, 196.0291679783748) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 774.0459822065225) // Theoretical value: 774.0759429471925, error: -0.0039%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionWorkSinceStart(sessionManager, 34207.149284179206) // Theoretical value: 34157.53509973953, error: 0.15%
    testSessionCaloriesSinceStart(sessionManager, 48.9140014117019) // Theoretical value: 48.86994291297112, error: 0.090%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testSessionMinimumPace(sessionManager, 126.1449824977738) // Theoretical value: 126.11572743287861, error: 0.023%
    testSessionAveragePace(sessionManager, 126.62630675994674) // Theoretical value: 126.64615599461939, error: -0.016%
    testSessionMaximumPace(sessionManager, 125.64509949441874) // Theoretical value: 126.11572743287861, error: -0.37%
    testSessionMinimumLinearVelocity(sessionManager, 3.963693125953892) // Theoretical value: 3.964612583835829, error: -0.023%
    testSessionAverageLinearVelocity(sessionManager, 3.9486265752651275) // Theoretical value: 3.9480077075631312, error: 0.016%
    testSessionMaximumLinearVelocity(sessionManager, 3.9794628044543066) // Theoretical value: 3.964612583835829, error: 0.37%
    testSessionMinimumPower(sessionManager, 174.3645133515313) // Theoretical value: 174.48588343261864, error: -0.070%
    testSessionAveragePower(sessionManager, 174.56427304019752) // Theoretical value: 174.48588343261864, error: 0.045%
    testSessionMaximumPower(sessionManager, 176.45398172637732) // Theoretical value: 174.48588343261864, error: 1.13%
    testSessionMinimumaverageForce(sessionManager, 408.89553750800366) // Theoretical value: 443.3153946513404, error: -7.76%
    testSessionAverageaverageForce(sessionManager, 419.55512755114563) // Theoretical value: 443.3153946513404, error: -5.36%
    testSessionMaximumaverageForce(sessionManager, 422.39850542640323) // Theoretical value: 443.3153946513404, error: -4.72%
    testSessionMinimumStrokedistance(sessionManager, 11.6139141551389) // Theoretical value: 11.637665430710003, error: -0.20%
    testSessionAverageStrokedistance(sessionManager, 11.63849145303013) // Theoretical value: 11.637665430710003, error: 0.0071%
    testSessionMaximumStrokedistance(sessionManager, 11.691616563480133) // Theoretical value: 11.637665430710003, error: 0.46%
    testSessionMinimumStrokerate(sessionManager, 20.411773553623366) // Theoretical value: 20.440246924647763, error: -0.14%
    testSessionAverageStrokerate(sessionManager, 20.442011867931075) // Theoretical value: 20.440246924647763, error: 0.0086%
    testSessionMaximumStrokerate(sessionManager, 20.528529826055934) // Theoretical value: 20.440246924647763, error: 0.43%
    testSessionMinimumDragfactor(sessionManager, 119.99528475243268) // Theoretical value: 120, error: -0.0039%
    testSessionAverageDragfactor(sessionManager, 120.05453831870176) // Theoretical value: 120, error: 0.045%
    testSessionMaximumDragfactor(sessionManager, 121.17541312694517) // Theoretical value: 120, error: 0.98%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testIntervalTime(sessionManager, 136.0291679783748) // Theoretical value: 136.06748524434448, error: -0.028%
    testIntervalMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalTimeSpentTotal(sessionManager, 136.0291679783748) // Theoretical value: 136.06748524434448, error: -0.028%
    testIntervalTimeSpentMoving(sessionManager, 136.0291679783748) // Theoretical value: 136.06748524434448, error: -0.028%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 535.820032640609) // Theoretical value: 535.9171801466697, error: -0.018%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalWorkSinceStart(sessionManager, 23661.49651356794) // Theoretical value: 23647.524299819674, error: 0.059%
    testIntervalCaloriesSinceStart(sessionManager, 33.87052258254832) // Theoretical value: 33.86040881780935, error: 0.030%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 45) // Theoretical value: 45, error: 0%
    testIntervalMinimumPace(sessionManager, 126.14455301611568) // Theoretical value: 126.11572743287861, error: 0.023%
    testIntervalAveragePace(sessionManager, 126.93550044032577) // Theoretical value: 126.94823965813669, error: -0.010%
    testIntervalMaximumPace(sessionManager, 126.0863464440374) // Theoretical value: 126.11572743287861, error: -0.023%
    testIntervalMinimumLinearVelocity(sessionManager, 3.9637066210549907) // Theoretical value: 3.964612583835829, error: -0.023%
    testIntervalAverageLinearVelocity(sessionManager, 3.939008380362886) // Theoretical value: 3.938613102052201, error: 0.010%
    testIntervalMaximumLinearVelocity(sessionManager, 3.9655364288148496) // Theoretical value: 3.964612583835829, error: 0.023%
    testIntervalMinimumPower(sessionManager, 174.36629432070083) // Theoretical value: 174.48588343261864, error: -0.069%
    testIntervalAveragePower(sessionManager, 174.486085002234) // Theoretical value: 174.48588343261864, error: 0.00012%
    testIntervalMaximumPower(sessionManager, 174.60789054661367) // Theoretical value: 174.48588343261864, error: 0.070%
    testIntervalMinimumaverageForce(sessionManager, 417.09204636422555) // Theoretical value: 443.3153946513404, error: -5.92%
    testIntervalAverageaverageForce(sessionManager, 419.8543792426785) // Theoretical value: 443.3153946513404, error: -5.29%
    testIntervalMaximumaverageForce(sessionManager, 422.3888837270547) // Theoretical value: 443.3153946513404, error: -4.72%
    testIntervalMinimumStrokedistance(sessionManager, 11.617043576293645) // Theoretical value: 11.637665430710003, error: -0.18%
    testIntervalAverageStrokedistance(sessionManager, 11.637402923606974) // Theoretical value: 11.637665430710003, error: -0.0023%
    testIntervalMaximumStrokedistance(sessionManager, 11.653690401458677) // Theoretical value: 11.637665430710003, error: 0.14%
    testIntervalMinimumStrokerate(sessionManager, 20.411823028074384) // Theoretical value: 20.440246924647763, error: -0.14%
    testIntervalAverageStrokerate(sessionManager, 20.440737278480945) // Theoretical value: 20.440246924647763, error: 0.0024%
    testIntervalMaximumStrokerate(sessionManager, 20.476938387885212) // Theoretical value: 20.440246924647763, error: 0.18%
    testIntervalMinimumDragfactor(sessionManager, 119.99999999997901) // Theoretical value: 120, error: -1.7e-11%
    testIntervalAverageDragfactor(sessionManager, 120.0000000000237) // Theoretical value: 120, error: 2.0e-11%
    testIntervalMaximumDragfactor(sessionManager, 120.00000000009102) // Theoretical value: 120, error: 7.6e-11%

    // Split metrics
    testSplitNumber(sessionManager, 2) // Theoretical value: 2, error: 0%
    testSplitType(sessionManager, 'rest') // Theoretical value: 'rest'
    testSplitTime(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitTimeSpentTotal(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentMoving(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 0) // Theoretical value: 0
    testSplitDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitWorkSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 0) // Theoretical value: 0
    testSplitMinimumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitAveragePace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMaximumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMinimumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitAveragePower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumDragfactor(sessionManager, undefined) // Theoretical value: undefined
  }, 120000)

  test('Biased_TheoreticalModel_05: Correct SessionManager behaviour for a 60 seconds interval followed by a 100 seconds interval with 25 seconds splits, with systematic noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.systematicNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 60
    }
    intervalSettings[1] = {
      type: 'time',
      targetTime: 100,
      split: {
        type: 'time',
        targetTime: 25
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'time')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'time')
    testSplitType(sessionManager, 'time')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 160.00786379268774) // Theoretical value: 160, error: 0.0049%
    testTotalLinearDistance(sessionManager, 634.6781061161366) // Theoretical value: 634.5817135763349, error: 0.015%
    testTotalWork(sessionManager, 28423.18844403351) // Theoretical value: 28377.02915978361, error: 0.16%
    testTotalCalories(sessionManager, 40.40369192942256) // Theoretical value: 40.35907539027011, error: 0.11%
    testTotalCaloriesPerMinute(sessionManager, 15.232758778951784) // Theoretical value: 15.229867425289362, error: 0.019%
    testTotalCaloriesPerHour(sessionManager, 913.9655267371069) // Theoretical value: 913.7920455173617, error: 0.019%
    testTotalNumberOfStrokes(sessionManager, 54) // Theoretical value: 54, error: 0%
    testStrokeState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 157.7459465502437) // Theoretical value: 157.77824713322644, error: -0.020%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.00000000006612) // Theoretical value: 120, error: 5.5e-11%

    // Session metrics
    testSessionType(sessionManager, 'time') // Theoretical value: 'time'
    testSessionState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testSessionTime(sessionManager, 160.00786379268774) // Theoretical value: 160, error: 0.0049%
    testSessionMovingTimeTarget(sessionManager, 160) // Theoretical value: 160, error: 0%
    testSessionMovingTimeToEnd(sessionManager, -0.007863792687743398) // Theoretical value: 0
    testSessionMovingTimeProjectedEnd(sessionManager, 160) // Theoretical value: 160, error: 0%
    testSessionTimeSpentTotal(sessionManager, 160.00786379268774) // Theoretical value: 160, error: 0.0049%
    testSessionTimeSpentMoving(sessionManager, 160.00786379268774) // Theoretical value: 160, error: 0.0049%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 634.6781061161366) // Theoretical value: 634.5817135763349, error: 0.015%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, 634.477562363177) // Theoretical value: 634.5817135763349, error: -0.016%
    testSessionWorkSinceStart(sessionManager, 28423.18844403351) // Theoretical value: 28377.02915978361, error: 0.16%
    testSessionCaloriesSinceStart(sessionManager, 40.40369192942256) // Theoretical value: 40.35907539027011, error: 0.11%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 54) // Theoretical value: 54, error: 0%
    testSessionMinimumPace(sessionManager, 126.1449824977738) // Theoretical value: 126.11572743287861, error: 0.023%
    testSessionAveragePace(sessionManager, 126.05434333621766) // Theoretical value: 126.06729486284932, error: -0.010%
    testSessionMaximumPace(sessionManager, 125.64509949441874) // Theoretical value: 126.11572743287861, error: -0.37%
    testSessionMinimumLinearVelocity(sessionManager, 3.963693125953892) // Theoretical value: 3.964612583835829, error: -0.023%
    testSessionAverageLinearVelocity(sessionManager, 3.966543212766403) // Theoretical value: 3.966135709852093, error: 0.010%
    testSessionMaximumLinearVelocity(sessionManager, 3.9794628044543066) // Theoretical value: 3.964612583835829, error: 0.37%
    testSessionMinimumPower(sessionManager, 174.3645133515313) // Theoretical value: 174.48588343261864, error: -0.070%
    testSessionAveragePower(sessionManager, 174.58031115481333) // Theoretical value: 174.48588343261864, error: 0.054%
    testSessionMaximumPower(sessionManager, 176.45398172637732) // Theoretical value: 174.48588343261864, error: 1.13%
    testSessionMinimumaverageForce(sessionManager, 408.89553750800366) // Theoretical value: 443.3153946513404, error: -7.76%
    testSessionAverageaverageForce(sessionManager, 419.48042186210375) // Theoretical value: 443.3153946513404, error: -5.38%
    testSessionMaximumaverageForce(sessionManager, 422.39850542640323) // Theoretical value: 443.3153946513404, error: -4.72%
    testSessionMinimumStrokedistance(sessionManager, 11.6139141551389) // Theoretical value: 11.637665430710003, error: -0.20%
    testSessionAverageStrokedistance(sessionManager, 11.638791372527487) // Theoretical value: 11.637665430710003, error: 0.0097%
    testSessionMaximumStrokedistance(sessionManager, 11.691616563480133) // Theoretical value: 11.637665430710003, error: 0.46%
    testSessionMinimumStrokerate(sessionManager, 20.411773553623366) // Theoretical value: 20.440246924647763, error: -0.14%
    testSessionAverageStrokerate(sessionManager, 20.442138848802486) // Theoretical value: 20.440246924647763, error: 0.0093%
    testSessionMaximumStrokerate(sessionManager, 20.528529826055934) // Theoretical value: 20.440246924647763, error: 0.43%
    testSessionMinimumDragfactor(sessionManager, 119.99528475243268) // Theoretical value: 120, error: -0.0039%
    testSessionAverageDragfactor(sessionManager, 120.06564797620555) // Theoretical value: 120, error: 0.055%
    testSessionMaximumDragfactor(sessionManager, 121.17541312694517) // Theoretical value: 120, error: 0.98%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'time') // Theoretical value: 'time'
    testIntervalTime(sessionManager, 100.00786379268774) // Theoretical value: 100, error: 0.0079%
    testIntervalMovingTimeTarget(sessionManager, 100) // Theoretical value: 100, error: 0%
    testIntervalMovingTimeToEnd(sessionManager, -0.007863792687743398) // Theoretical value: 0
    testIntervalMovingTimeProjectedEnd(sessionManager, 100) // Theoretical value: 100, error: 0%
    testIntervalTimeSpentTotal(sessionManager, 100.00786379268774) // Theoretical value: 100, error: 0.0079%
    testIntervalTimeSpentMoving(sessionManager, 100.00786379268774) // Theoretical value: 100, error: 0.0079%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 396.4521565502232) // Theoretical value: 396.42295077581207, error: 0.0074%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, 396.25161279726353) // Theoretical value: 396.42295077581207, error: -0.043%
    testIntervalWorkSinceStart(sessionManager, 17877.535673422244) // Theoretical value: 17867.018359863756, error: 0.059%
    testIntervalCaloriesSinceStart(sessionManager, 25.36021310026897) // Theoretical value: 25.349541295108338, error: 0.042%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 34) // Theoretical value: 34, error: 0%
    testIntervalMinimumPace(sessionManager, 126.14455301611568) // Theoretical value: 126.11572743287861, error: 0.023%
    testIntervalAveragePace(sessionManager, 126.12854053174836) // Theoretical value: 126.12791439584524, error: 0.00050%
    testIntervalMaximumPace(sessionManager, 126.0863464440374) // Theoretical value: 126.11572743287861, error: -0.023%
    testIntervalMinimumLinearVelocity(sessionManager, 3.9637066210549907) // Theoretical value: 3.964612583835829, error: -0.023%
    testIntervalAverageLinearVelocity(sessionManager, 3.9642098282596305) // Theoretical value: 3.964229507758121, error: -0.00050%
    testIntervalMaximumLinearVelocity(sessionManager, 3.9655364288148496) // Theoretical value: 3.964612583835829, error: 0.023%
    testIntervalMinimumPower(sessionManager, 174.36629432070083) // Theoretical value: 174.48588343261864, error: -0.069%
    testIntervalAveragePower(sessionManager, 174.486025317362) // Theoretical value: 174.48588343261864, error: 0.000081%
    testIntervalMaximumPower(sessionManager, 174.60789054661367) // Theoretical value: 174.48588343261864, error: 0.070%
    testIntervalMinimumaverageForce(sessionManager, 417.09204636422555) // Theoretical value: 443.3153946513404, error: -5.92%
    testIntervalAverageaverageForce(sessionManager, 419.8336443674758) // Theoretical value: 443.3153946513404, error: -5.30%
    testIntervalMaximumaverageForce(sessionManager, 422.3210389115866) // Theoretical value: 443.3153946513404, error: -4.74%
    testIntervalMinimumStrokedistance(sessionManager, 11.617043576293645) // Theoretical value: 11.637665430710003, error: -0.18%
    testIntervalAverageStrokedistance(sessionManager, 11.637522684473266) // Theoretical value: 11.637665430710003, error: -0.0012%
    testIntervalMaximumStrokedistance(sessionManager, 11.653690401458388) // Theoretical value: 11.637665430710003, error: 0.14%
    testIntervalMinimumStrokerate(sessionManager, 20.411823028074384) // Theoretical value: 20.440246924647763, error: -0.14%
    testIntervalAverageStrokerate(sessionManager, 20.440524719441814) // Theoretical value: 20.440246924647763, error: 0.0014%
    testIntervalMaximumStrokerate(sessionManager, 20.476938387885212) // Theoretical value: 20.440246924647763, error: 0.18%
    testIntervalMinimumDragfactor(sessionManager, 119.99999999997901) // Theoretical value: 120, error: -1.7e-11%
    testIntervalAverageDragfactor(sessionManager, 120.00000000001624) // Theoretical value: 120, error: 1.4e-11%
    testIntervalMaximumDragfactor(sessionManager, 120.00000000008178) // Theoretical value: 120, error: 6.8e-11%

    // Split metrics
    testSplitNumber(sessionManager, 4) // Theoretical value: 4, error: 0%
    testSplitType(sessionManager, 'time') // Theoretical value: 'time'
    testSplitTime(sessionManager, 25.007863792687743) // Theoretical value: 25, error: 0.031%
    testSplitMovingTimeTarget(sessionManager, 25) // Theoretical value: 25, error: 0%
    testSplitMovingTimeToEnd(sessionManager, -0.007863792687743398) // Theoretical value: 0
    testSplitMovingTimeProjectedEnd(sessionManager, 25) // Theoretical value: 25, error: 0%
    testSplitTimeSpentTotal(sessionManager, 25.007863792687743) // Theoretical value: 25, error: 0.031%
    testSplitTimeSpentMoving(sessionManager, 25.007863792687743) // Theoretical value: 25, error: 0.031%
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 99.405467889335) // Theoretical value: 99.37670962158177, error: 0.029%
    testSplitDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceProjectedEnd(sessionManager, 99.20492413637533) // Theoretical value: 99.37670962158177, error: -0.17%
    testSplitWorkSinceStart(sessionManager, 4211.334251512548) // Theoretical value: 4206.60687733291, error: 0.11%
    testSplitCaloriesSinceStart(sessionManager, 6.094160854514982) // Theoretical value: 6.089625597459914, error: 0.074%
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 8) // Theoretical value: 8, error: 0%
    testSplitMinimumPace(sessionManager, 126.14455270853935) // Theoretical value: 126.11572743287861, error: 0.023%
    testSplitAveragePace(sessionManager, 125.78716404477979) // Theoretical value: 125.78399956689005, error: 0.0025%
    testSplitMaximumPace(sessionManager, 126.08635110477117) // Theoretical value: 126.11572743287861, error: -0.023%
    testSplitMinimumLinearVelocity(sessionManager, 3.963706630719636) // Theoretical value: 3.964612583835829, error: -0.023%
    testSplitAverageLinearVelocity(sessionManager, 3.9749683824813933) // Theoretical value: 3.975068384863271, error: -0.0025%
    testSplitMaximumLinearVelocity(sessionManager, 3.9655362822303117) // Theoretical value: 3.964612583835829, error: 0.023%
    testSplitMinimumPower(sessionManager, 174.36629559782568) // Theoretical value: 174.48588343261864, error: -0.069%
    testSplitAveragePower(sessionManager, 174.48548598389684) // Theoretical value: 174.48588343261864, error: -0.00023%
    testSplitMaximumPower(sessionManager, 174.60787117691763) // Theoretical value: 174.48588343261864, error: 0.070%
    testSplitMinimumaverageForce(sessionManager, 417.2973137284686) // Theoretical value: 443.3153946513404, error: -5.87%
    testSplitAverageaverageForce(sessionManager, 419.9171680165942) // Theoretical value: 443.3153946513404, error: -5.28%
    testSplitMaximumaverageForce(sessionManager, 422.3210389115866) // Theoretical value: 443.3153946513404, error: -4.74%
    testSplitMinimumStrokedistance(sessionManager, 11.61704357629441) // Theoretical value: 11.637665430710003, error: -0.18%
    testSplitAverageStrokedistance(sessionManager, 11.638600532272797) // Theoretical value: 11.637665430710003, error: 0.0080%
    testSplitMaximumStrokedistance(sessionManager, 11.653690401458388) // Theoretical value: 11.637665430710003, error: 0.14%
    testSplitMinimumStrokerate(sessionManager, 20.411827622140102) // Theoretical value: 20.440246924647763, error: -0.14%
    testSplitAverageStrokerate(sessionManager, 20.438606827809643) // Theoretical value: 20.440246924647763, error: -0.0080%
    testSplitMaximumStrokerate(sessionManager, 20.47692946438435) // Theoretical value: 20.440246924647763, error: 0.18%
    testSplitMinimumDragfactor(sessionManager, 119.99999999999733) // Theoretical value: 120, error: -2.2e-12%
    testSplitAverageDragfactor(sessionManager, 120.00000000003867) // Theoretical value: 120, error: 3.2e-11%
    testSplitMaximumDragfactor(sessionManager, 120.00000000008178) // Theoretical value: 120, error: 6.8e-11%
  }, 120000)

  test('Biased_TheoreticalModel_06: Correct SessionManager behaviour for a 200 meter interval followed by a 500 meter interval, both with 100 meter splits, with systematic noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.systematicNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'distance',
      targetDistance: 200,
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    intervalSettings[1] = {
      type: 'distance',
      targetDistance: 500,
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'distance')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'distance')
    testSplitType(sessionManager, 'distance')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 176.50220807623884) // Theoretical value: 176.51330645549942, error: -0.0063%
    testTotalLinearDistance(sessionManager, 700.0193953796503) // Theoretical value: 700, error: 0.0028%
    testTotalWork(sessionManager, 31577.601490152727) // Theoretical value: 31530.032399759566, error: 0.15%
    testTotalCalories(sessionManager, 44.782423520784405) // Theoretical value: 44.738044490110255, error: 0.099%
    testTotalCaloriesPerMinute(sessionManager, 15.233258241525572) // Theoretical value: 15.229867425289362, error: 0.022%
    testTotalCaloriesPerHour(sessionManager, 913.9954944915343) // Theoretical value: 913.7920455173617, error: 0.022%
    testTotalNumberOfStrokes(sessionManager, 60) // Theoretical value: 60, error: 0%
    testStrokeState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 175.35423241322428) // Theoretical value: 175.39055883019992, error: -0.021%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.00000000000242) // Theoretical value: 120, error: 2.0e-12%

    // Session metrics
    testSessionType(sessionManager, 'distance') // Theoretical value: 'distance'
    testSessionState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testSessionTime(sessionManager, 176.50220807623884) // Theoretical value: 176.51330645549942, error: -0.0063%
    testSessionMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeProjectedEnd(sessionManager, 176.53781249428218) // Theoretical value: 176.51330645549942, error: 0.014%
    testSessionTimeSpentTotal(sessionManager, 176.50220807623884) // Theoretical value: 176.51330645549942, error: -0.0063%
    testSessionTimeSpentMoving(sessionManager, 176.50220807623884) // Theoretical value: 176.51330645549942, error: -0.0063%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 700.0193953796503) // Theoretical value: 700, error: 0.0028%
    testSessionDistanceToEnd(sessionManager, -0.019395379650291034) // Theoretical value: 0
    testSessionDistanceTarget(sessionManager, 700) // Theoretical value: 700, error: 0%
    testSessionDistanceProjectedEnd(sessionManager, 700) // Theoretical value: 700, error: 0%
    testSessionWorkSinceStart(sessionManager, 31577.601490152727) // Theoretical value: 31530.032399759566, error: 0.15%
    testSessionCaloriesSinceStart(sessionManager, 44.782423520784405) // Theoretical value: 44.738044490110255, error: 0.099%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 60) // Theoretical value: 60, error: 0%
    testSessionMinimumPace(sessionManager, 126.1449824977738) // Theoretical value: 126.11572743287861, error: 0.023%
    testSessionAveragePace(sessionManager, 126.06951267436968) // Theoretical value: 126.08093318249959, error: -0.0091%
    testSessionMaximumPace(sessionManager, 125.64509949441874) // Theoretical value: 126.11572743287861, error: -0.37%
    testSessionMinimumLinearVelocity(sessionManager, 3.963693125953892) // Theoretical value: 3.964612583835829, error: -0.023%
    testSessionAverageLinearVelocity(sessionManager, 3.9660659376979694) // Theoretical value: 3.9657066883876895, error: 0.0091%
    testSessionMaximumLinearVelocity(sessionManager, 3.9794628044543066) // Theoretical value: 3.964612583835829, error: 0.37%
    testSessionMinimumPower(sessionManager, 174.3645133515313) // Theoretical value: 174.48588343261864, error: -0.070%
    testSessionAveragePower(sessionManager, 174.571848486162) // Theoretical value: 174.48588343261864, error: 0.049%
    testSessionMaximumPower(sessionManager, 176.45398172637732) // Theoretical value: 174.48588343261864, error: 1.13%
    testSessionMinimumaverageForce(sessionManager, 408.89553750800366) // Theoretical value: 443.3153946513404, error: -7.76%
    testSessionAverageaverageForce(sessionManager, 419.5339564069653) // Theoretical value: 443.3153946513404, error: -5.36%
    testSessionMaximumaverageForce(sessionManager, 422.39850542640323) // Theoretical value: 443.3153946513404, error: -4.72%
    testSessionMinimumStrokedistance(sessionManager, 11.6139141551389) // Theoretical value: 11.637665430710003, error: -0.20%
    testSessionAverageStrokedistance(sessionManager, 11.638600034786007) // Theoretical value: 11.637665430710003, error: 0.0080%
    testSessionMaximumStrokedistance(sessionManager, 11.691616563480133) // Theoretical value: 11.637665430710003, error: 0.46%
    testSessionMinimumStrokerate(sessionManager, 20.411773553623366) // Theoretical value: 20.440246924647763, error: -0.14%
    testSessionAverageStrokerate(sessionManager, 20.442128016997057) // Theoretical value: 20.440246924647763, error: 0.0092%
    testSessionMaximumStrokerate(sessionManager, 20.528529826055934) // Theoretical value: 20.440246924647763, error: 0.43%
    testSessionMinimumDragfactor(sessionManager, 119.99528475243268) // Theoretical value: 120, error: -0.0039%
    testSessionAverageDragfactor(sessionManager, 120.05908317858787) // Theoretical value: 120, error: 0.049%
    testSessionMaximumDragfactor(sessionManager, 121.17541312694517) // Theoretical value: 120, error: 0.98%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'distance') // Theoretical value: 'distance'
    testIntervalTime(sessionManager, 126.12862974768942) // Theoretical value: 126.12394197667776, error: 0.0037%
    testIntervalMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeProjectedEnd(sessionManager, 126.16423416573275) // Theoretical value: 126.12394197667776, error: 0.032%
    testIntervalTimeSpentTotal(sessionManager, 126.12862974768942) // Theoretical value: 126.12394197667776, error: 0.0037%
    testIntervalTimeSpentMoving(sessionManager, 126.12862974768942) // Theoretical value: 126.12394197667776, error: 0.0037%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 500.0193953796503) // Theoretical value: 500, error: 0.0039%
    testIntervalDistanceToEnd(sessionManager, -0.019395379650291034) // Theoretical value: 0
    testIntervalDistanceTarget(sessionManager, 500) // Theoretical value: 500, error: 0%
    testIntervalDistanceProjectedEnd(sessionManager, 500) // Theoretical value: 500, error: 0%
    testIntervalWorkSinceStart(sessionManager, 22608.511849544862) // Theoretical value: 22596.52321982769, error: 0.053%
    testIntervalCaloriesSinceStart(sessionManager, 32.04263519282637) // Theoretical value: 32.03082680265428, error: 0.037%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 43) // Theoretical value: 43, error: 0%
    testIntervalMinimumPace(sessionManager, 126.14455330786608) // Theoretical value: 126.11572743287861, error: 0.023%
    testIntervalAveragePace(sessionManager, 126.12373731215325) // Theoretical value: 126.12394197667776, error: -0.00016%
    testIntervalMaximumPace(sessionManager, 126.0863420228873) // Theoretical value: 126.11572743287861, error: -0.023%
    testIntervalMinimumLinearVelocity(sessionManager, 3.963706611887627) // Theoretical value: 3.964612583835829, error: -0.023%
    testIntervalAverageLinearVelocity(sessionManager, 3.9643607988122955) // Theoretical value: 3.964354365743323, error: 0.00016%
    testIntervalMaximumLinearVelocity(sessionManager, 3.9655365678642625) // Theoretical value: 3.964612583835829, error: 0.023%
    testIntervalMinimumPower(sessionManager, 174.36629310930581) // Theoretical value: 174.48588343261864, error: -0.069%
    testIntervalAveragePower(sessionManager, 174.48733219955204) // Theoretical value: 174.48588343261864, error: 0.00083%
    testIntervalMaximumPower(sessionManager, 174.60790892063727) // Theoretical value: 174.48588343261864, error: 0.070%
    testIntervalMinimumaverageForce(sessionManager, 417.09204636422555) // Theoretical value: 443.3153946513404, error: -5.92%
    testIntervalAverageaverageForce(sessionManager, 419.9001245801095) // Theoretical value: 443.3153946513404, error: -5.28%
    testIntervalMaximumaverageForce(sessionManager, 422.39850542640323) // Theoretical value: 443.3153946513404, error: -4.72%
    testIntervalMinimumStrokedistance(sessionManager, 11.617043576293645) // Theoretical value: 11.637665430710003, error: -0.18%
    testIntervalAverageStrokedistance(sessionManager, 11.637710681182405) // Theoretical value: 11.637665430710003, error: 0.00039%
    testIntervalMaximumStrokedistance(sessionManager, 11.653690401458388) // Theoretical value: 11.637665430710003, error: 0.14%
    testIntervalMinimumStrokerate(sessionManager, 20.411822903376923) // Theoretical value: 20.440246924647763, error: -0.14%
    testIntervalAverageStrokerate(sessionManager, 20.44024455997806) // Theoretical value: 20.440246924647763, error: -0.000012%
    testIntervalMaximumStrokerate(sessionManager, 20.476938387885212) // Theoretical value: 20.440246924647763, error: 0.18%
    testIntervalMinimumDragfactor(sessionManager, 119.99999999997901) // Theoretical value: 120, error: -1.7e-11%
    testIntervalAverageDragfactor(sessionManager, 120.00000000001629) // Theoretical value: 120, error: 1.4e-11%
    testIntervalMaximumDragfactor(sessionManager, 120.00000000008178) // Theoretical value: 120, error: 6.8e-11%

    // Split metrics
    testSplitNumber(sessionManager, 6) // Theoretical value: 6, error: 0%
    testSplitType(sessionManager, 'distance') // Theoretical value: 'distance'
    testSplitTime(sessionManager, 25.23707660356945) // Theoretical value: 25.229961401617174, error: 0.028%
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeProjectedEnd(sessionManager, 25.272681021612783) // Theoretical value: 25.229961401617174, error: 0.17%
    testSplitTimeSpentTotal(sessionManager, 25.23707660356945) // Theoretical value: 25.229961401617174, error: 0.028%
    testSplitTimeSpentMoving(sessionManager, 25.23707660356945) // Theoretical value: 25.229961401617174, error: 0.028%
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 100.01939537965029) // Theoretical value: 100, error: 0.019%
    testSplitDistanceToEnd(sessionManager, -0.019395379650291034) // Theoretical value: 0
    testSplitDistanceTarget(sessionManager, 100) // Theoretical value: 100, error: 0%
    testSplitDistanceProjectedEnd(sessionManager, 100) // Theoretical value: 100, error: 0%
    testSplitWorkSinceStart(sessionManager, 4731.672854802615) // Theoretical value: 4729.504859963934, error: 0.046%
    testSplitCaloriesSinceStart(sessionManager, 6.60944481677614) // Theoretical value: 6.6067871262908895, error: 0.040%
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 9) // Theoretical value: 9, error: 0%
    testSplitMinimumPace(sessionManager, 126.14455298445014) // Theoretical value: 126.11572743287861, error: 0.023%
    testSplitAveragePace(sessionManager, 126.1609136296785) // Theoretical value: 126.14980700808587, error: 0.0088%
    testSplitMaximumPace(sessionManager, 126.08634692399798) // Theoretical value: 126.11572743287861, error: -0.023%
    testSplitMinimumLinearVelocity(sessionManager, 3.9637066220499833) // Theoretical value: 3.964612583835829, error: -0.023%
    testSplitAverageLinearVelocity(sessionManager, 3.9631926054978917) // Theoretical value: 3.963541537308506, error: -0.0088%
    testSplitMaximumLinearVelocity(sessionManager, 3.96553641371963) // Theoretical value: 3.964612583835829, error: 0.023%
    testSplitMinimumPower(sessionManager, 174.36629445218236) // Theoretical value: 174.48588343261864, error: -0.069%
    testSplitAveragePower(sessionManager, 174.49227883493444) // Theoretical value: 174.48588343261864, error: 0.0037%
    testSplitMaximumPower(sessionManager, 174.60788855192874) // Theoretical value: 174.48588343261864, error: 0.070%
    testSplitMinimumaverageForce(sessionManager, 417.313109063051) // Theoretical value: 443.3153946513404, error: -5.87%
    testSplitAverageaverageForce(sessionManager, 420.1386069280019) // Theoretical value: 443.3153946513404, error: -5.23%
    testSplitMaximumaverageForce(sessionManager, 422.1925197268491) // Theoretical value: 443.3153946513404, error: -4.76%
    testSplitMinimumStrokedistance(sessionManager, 11.617043576296034) // Theoretical value: 11.637665430710003, error: -0.18%
    testSplitAverageStrokedistance(sessionManager, 11.638420890973217) // Theoretical value: 11.637665430710003, error: 0.0065%
    testSplitMaximumStrokedistance(sessionManager, 11.653690401458388) // Theoretical value: 11.637665430710003, error: 0.14%
    testSplitMinimumStrokerate(sessionManager, 20.411827622140102) // Theoretical value: 20.440246924647763, error: -0.14%
    testSplitAverageStrokerate(sessionManager, 20.43918655310063) // Theoretical value: 20.440246924647763, error: -0.0052%
    testSplitMaximumStrokerate(sessionManager, 20.476932277189093) // Theoretical value: 20.440246924647763, error: 0.18%
    testSplitMinimumDragfactor(sessionManager, 119.99999999998691) // Theoretical value: 120, error: -1.1e-11%
    testSplitAverageDragfactor(sessionManager, 120.00000000004063) // Theoretical value: 120, error: 3.4e-11%
    testSplitMaximumDragfactor(sessionManager, 120.00000000008178) // Theoretical value: 120, error: 6.8e-11%
  }, 120000)
})

describe('Test of the SessionManager with the stroke chain and random and systematic noisy data', () => {
  test('RandomAndSystematic_TheoreticalModel_01: Correct SessionManager behaviour for an unlimited run, with random and systematic noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.systematicPlusRandomNoise)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 1)
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 196.02877548261011) // Theoretical value: 196.06748524434448, error: -0.020%
    testTotalLinearDistance(sessionManager, 773.9686632613311) // Theoretical value: 774.0759429471925, error: -0.014%
    testTotalWork(sessionManager, 34137.61871925841) // Theoretical value: 34157.53509973953, error: -0.058%
    testTotalCalories(sessionManager, 48.84774911808267) // Theoretical value: 48.86994291297112, error: -0.045%
    testTotalCaloriesPerMinute(sessionManager, 15.210181475984982) // Theoretical value: 15.229867425289362, error: -0.13%
    testTotalCaloriesPerHour(sessionManager, 912.6108885590992) // Theoretical value: 913.7920455173617, error: -0.13%
    testTotalNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testStrokeState(sessionManager, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 190.0328827158964) // Theoretical value: 190.06748524434448, error: -0.018%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.05204529325903) // Theoretical value: 120, error: 0.043%

    // Session metrics
    testSessionType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testSessionState(sessionManager, 'Paused') // Theoretical value: 'Paused'
    testSessionTime(sessionManager, 196.02877548261011) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionTimeSpentTotal(sessionManager, 196.02877548261011) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionTimeSpentMoving(sessionManager, 196.02877548261011) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 773.9686632613311) // Theoretical value: 774.0759429471925, error: -0.014%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionWorkSinceStart(sessionManager, 34137.61871925841) // Theoretical value: 34157.53509973953, error: -0.058%
    testSessionCaloriesSinceStart(sessionManager, 48.84774911808267) // Theoretical value: 48.86994291297112, error: -0.045%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testSessionMinimumPace(sessionManager, 126.22329264217494) // Theoretical value: 126.11572743287861, error: 0.085%
    testSessionAveragePace(sessionManager, 126.63870308171691) // Theoretical value: 126.64615599461939, error: -0.0059%
    testSessionMaximumPace(sessionManager, 125.92144491129947) // Theoretical value: 126.11572743287861, error: -0.15%
    testSessionMinimumLinearVelocity(sessionManager, 3.961234012627359) // Theoretical value: 3.964612583835829, error: -0.085%
    testSessionAverageLinearVelocity(sessionManager, 3.9482400548382275) // Theoretical value: 3.9480077075631312, error: 0.0059%
    testSessionMaximumLinearVelocity(sessionManager, 3.9707295318299898) // Theoretical value: 3.964612583835829, error: 0.15%
    testSessionMinimumPower(sessionManager, 174.04019337490783) // Theoretical value: 174.48588343261864, error: -0.26%
    testSessionAveragePower(sessionManager, 174.52032933185492) // Theoretical value: 174.48588343261864, error: 0.020%
    testSessionMaximumPower(sessionManager, 175.29523691766815) // Theoretical value: 174.48588343261864, error: 0.46%
    testSessionMinimumaverageForce(sessionManager, 392.898333503201) // Theoretical value: 443.3153946513404, error: -11.37%
    testSessionAverageaverageForce(sessionManager, 413.7984119918401) // Theoretical value: 443.3153946513404, error: -6.66%
    testSessionMaximumaverageForce(sessionManager, 430.7928303222379) // Theoretical value: 443.3153946513404, error: -2.82%
    testSessionMinimumStrokedistance(sessionManager, 11.563547655103257) // Theoretical value: 11.637665430710003, error: -0.64%
    testSessionAverageStrokedistance(sessionManager, 11.63772977982139) // Theoretical value: 11.637665430710003, error: 0.00055%
    testSessionMaximumStrokedistance(sessionManager, 11.761985977978343) // Theoretical value: 11.637665430710003, error: 1.07%
    testSessionMinimumStrokerate(sessionManager, 20.24574931223288) // Theoretical value: 20.440246924647763, error: -0.95%
    testSessionAverageStrokerate(sessionManager, 20.441793173181985) // Theoretical value: 20.440246924647763, error: 0.0076%
    testSessionMaximumStrokerate(sessionManager, 20.59525114719673) // Theoretical value: 20.440246924647763, error: 0.76%
    testSessionMinimumDragfactor(sessionManager, 119.92761344981103) // Theoretical value: 120, error: -0.060%
    testSessionAverageDragfactor(sessionManager, 120.01663998385115) // Theoretical value: 120, error: 0.014%
    testSessionMaximumDragfactor(sessionManager, 120.14197697499466) // Theoretical value: 120, error: 0.12%
    testSessionNumberOfIntervals(sessionManager, 1) // Theoretical value: 1, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 0) // Theoretical value: 0
    testIntervalWorkoutStepNumber(sessionManager, 0) // Theoretical value: 0
    testIntervalType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testIntervalTime(sessionManager, 196.02877548261011) // Theoretical value: 196.06748524434448, error: -0.020%
    testIntervalMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalTimeSpentTotal(sessionManager, 196.02877548261011) // Theoretical value: 196.06748524434448, error: -0.020%
    testIntervalTimeSpentMoving(sessionManager, 196.02877548261011) // Theoretical value: 196.06748524434448, error: -0.020%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 773.9686632613311) // Theoretical value: 774.0759429471925, error: -0.014%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalWorkSinceStart(sessionManager, 34137.61871925841) // Theoretical value: 34157.53509973953, error: -0.058%
    testIntervalCaloriesSinceStart(sessionManager, 48.84774911808267) // Theoretical value: 48.86994291297112, error: -0.045%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testIntervalMinimumPace(sessionManager, 126.22329264217494) // Theoretical value: 126.11572743287861, error: 0.085%
    testIntervalAveragePace(sessionManager, 126.63870308171691) // Theoretical value: 126.64615599461939, error: -0.0059%
    testIntervalMaximumPace(sessionManager, 125.92144491129947) // Theoretical value: 126.11572743287861, error: -0.15%
    testIntervalMinimumLinearVelocity(sessionManager, 3.961234012627359) // Theoretical value: 3.964612583835829, error: -0.085%
    testIntervalAverageLinearVelocity(sessionManager, 3.9482400548382275) // Theoretical value: 3.9480077075631312, error: 0.0059%
    testIntervalMaximumLinearVelocity(sessionManager, 3.9707295318299898) // Theoretical value: 3.964612583835829, error: 0.15%
    testIntervalMinimumPower(sessionManager, 174.04019337490783) // Theoretical value: 174.48588343261864, error: -0.26%
    testIntervalAveragePower(sessionManager, 174.52032933185492) // Theoretical value: 174.48588343261864, error: 0.020%
    testIntervalMaximumPower(sessionManager, 175.29523691766815) // Theoretical value: 174.48588343261864, error: 0.46%
    testIntervalMinimumaverageForce(sessionManager, 392.898333503201) // Theoretical value: 443.3153946513404, error: -11.37%
    testIntervalAverageaverageForce(sessionManager, 413.7984119918401) // Theoretical value: 443.3153946513404, error: -6.66%
    testIntervalMaximumaverageForce(sessionManager, 430.7928303222379) // Theoretical value: 443.3153946513404, error: -2.82%
    testIntervalMinimumStrokedistance(sessionManager, 11.563547655103257) // Theoretical value: 11.637665430710003, error: -0.64%
    testIntervalAverageStrokedistance(sessionManager, 11.63772977982139) // Theoretical value: 11.637665430710003, error: 0.00055%
    testIntervalMaximumStrokedistance(sessionManager, 11.761985977978343) // Theoretical value: 11.637665430710003, error: 1.07%
    testIntervalMinimumStrokerate(sessionManager, 20.24574931223288) // Theoretical value: 20.440246924647763, error: -0.95%
    testIntervalAverageStrokerate(sessionManager, 20.441793173181985) // Theoretical value: 20.440246924647763, error: 0.0076%
    testIntervalMaximumStrokerate(sessionManager, 20.59525114719673) // Theoretical value: 20.440246924647763, error: 0.76%
    testIntervalMinimumDragfactor(sessionManager, 119.92761344981103) // Theoretical value: 120, error: -0.060%
    testIntervalAverageDragfactor(sessionManager, 120.01663998385115) // Theoretical value: 120, error: 0.014%
    testIntervalMaximumDragfactor(sessionManager, 120.14197697499466) // Theoretical value: 120, error: 0.12%

    // Split metrics
    testSplitNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testSplitType(sessionManager, 'rest') // Theoretical value: 'rest'
    testSplitTime(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitTimeSpentTotal(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentMoving(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 0) // Theoretical value: 0
    testSplitDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitWorkSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 0) // Theoretical value: 0
    testSplitMinimumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitAveragePace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMaximumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMinimumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitAveragePower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumDragfactor(sessionManager, undefined) // Theoretical value: undefined
  }, 120000)

  test('RandomAndSystematic_TheoreticalModel_02: Correct SessionManager behaviour for a 30 seconds interval followed by an unlimited run with 100 meter splits, with random and systematic noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.systematicPlusRandomNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 30
    }
    intervalSettings[1] = {
      type: 'justrow',
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'time')
    testSplitType(sessionManager, 'time')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 196.02877548261011) // Theoretical value: 196.06748524434448, error: -0.020%
    testTotalLinearDistance(sessionManager, 773.9686632613311) // Theoretical value: 774.0759429471925, error: -0.014%
    testTotalWork(sessionManager, 34137.61871925841) // Theoretical value: 34157.53509973953, error: -0.058%
    testTotalCalories(sessionManager, 48.84774911808267) // Theoretical value: 48.86994291297112, error: -0.045%
    testTotalCaloriesPerMinute(sessionManager, 15.210181475984982) // Theoretical value: 15.229867425289362, error: -0.13%
    testTotalCaloriesPerHour(sessionManager, 912.6108885590992) // Theoretical value: 913.7920455173617, error: -0.13%
    testTotalNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testStrokeState(sessionManager, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 190.0328827158964) // Theoretical value: 190.06748524434448, error: -0.018%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.05204529325903) // Theoretical value: 120, error: 0.043%

    // Session metrics
    testSessionType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testSessionState(sessionManager, 'Paused') // Theoretical value: 'Paused'
    testSessionTime(sessionManager, 196.02877548261011) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionTimeSpentTotal(sessionManager, 196.02877548261011) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionTimeSpentMoving(sessionManager, 196.02877548261011) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 773.9686632613311) // Theoretical value: 774.0759429471925, error: -0.014%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionWorkSinceStart(sessionManager, 34137.61871925841) // Theoretical value: 34157.53509973953, error: -0.058%
    testSessionCaloriesSinceStart(sessionManager, 48.84774911808267) // Theoretical value: 48.86994291297112, error: -0.045%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testSessionMinimumPace(sessionManager, 126.22329264217494) // Theoretical value: 126.11572743287861, error: 0.085%
    testSessionAveragePace(sessionManager, 126.63870308171691) // Theoretical value: 126.64615599461939, error: -0.0059%
    testSessionMaximumPace(sessionManager, 125.92144491129947) // Theoretical value: 126.11572743287861, error: -0.15%
    testSessionMinimumLinearVelocity(sessionManager, 3.961234012627359) // Theoretical value: 3.964612583835829, error: -0.085%
    testSessionAverageLinearVelocity(sessionManager, 3.9482400548382275) // Theoretical value: 3.9480077075631312, error: 0.0059%
    testSessionMaximumLinearVelocity(sessionManager, 3.9707295318299898) // Theoretical value: 3.964612583835829, error: 0.15%
    testSessionMinimumPower(sessionManager, 174.04019337490783) // Theoretical value: 174.48588343261864, error: -0.26%
    testSessionAveragePower(sessionManager, 174.52032933185492) // Theoretical value: 174.48588343261864, error: 0.020%
    testSessionMaximumPower(sessionManager, 175.29523691766815) // Theoretical value: 174.48588343261864, error: 0.46%
    testSessionMinimumaverageForce(sessionManager, 392.898333503201) // Theoretical value: 443.3153946513404, error: -11.37%
    testSessionAverageaverageForce(sessionManager, 413.7984119918401) // Theoretical value: 443.3153946513404, error: -6.66%
    testSessionMaximumaverageForce(sessionManager, 430.7928303222379) // Theoretical value: 443.3153946513404, error: -2.82%
    testSessionMinimumStrokedistance(sessionManager, 11.563547655103257) // Theoretical value: 11.637665430710003, error: -0.64%
    testSessionAverageStrokedistance(sessionManager, 11.63772977982139) // Theoretical value: 11.637665430710003, error: 0.00055%
    testSessionMaximumStrokedistance(sessionManager, 11.761985977978343) // Theoretical value: 11.637665430710003, error: 1.07%
    testSessionMinimumStrokerate(sessionManager, 20.24574931223288) // Theoretical value: 20.440246924647763, error: -0.95%
    testSessionAverageStrokerate(sessionManager, 20.441793173181985) // Theoretical value: 20.440246924647763, error: 0.0076%
    testSessionMaximumStrokerate(sessionManager, 20.59525114719673) // Theoretical value: 20.440246924647763, error: 0.76%
    testSessionMinimumDragfactor(sessionManager, 119.92761344981103) // Theoretical value: 120, error: -0.060%
    testSessionAverageDragfactor(sessionManager, 120.01663998385115) // Theoretical value: 120, error: 0.014%
    testSessionMaximumDragfactor(sessionManager, 120.14197697499466) // Theoretical value: 120, error: 0.12%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testIntervalTime(sessionManager, 166.02877548261011) // Theoretical value: 166.06748524434448, error: -0.023%
    testIntervalMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalTimeSpentTotal(sessionManager, 166.02877548261011) // Theoretical value: 166.06748524434448, error: -0.023%
    testIntervalTimeSpentMoving(sessionManager, 166.02877548261011) // Theoretical value: 166.06748524434448, error: -0.023%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 654.796989975871) // Theoretical value: 654.8716236087985, error: -0.011%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalWorkSinceStart(sessionManager, 28850.720531473467) // Theoretical value: 28902.529699779603, error: -0.18%
    testIntervalCaloriesSinceStart(sessionManager, 41.312607986858914) // Theoretical value: 41.365175865390235, error: -0.13%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 55) // Theoretical value: 55, error: 0%
    testIntervalMinimumPace(sessionManager, 126.22329264217494) // Theoretical value: 126.11572743287861, error: 0.085%
    testIntervalAveragePace(sessionManager, 126.7788169648796) // Theoretical value: 126.7939236160494, error: -0.012%
    testIntervalMaximumPace(sessionManager, 125.92144491129947) // Theoretical value: 126.11572743287861, error: -0.15%
    testIntervalMinimumLinearVelocity(sessionManager, 3.961234012627359) // Theoretical value: 3.964612583835829, error: -0.085%
    testIntervalAverageLinearVelocity(sessionManager, 3.943876524250187) // Theoretical value: 3.9434066376404076, error: 0.012%
    testIntervalMaximumLinearVelocity(sessionManager, 3.9707295318299898) // Theoretical value: 3.964612583835829, error: 0.15%
    testIntervalMinimumPower(sessionManager, 174.04019337490783) // Theoretical value: 174.48588343261864, error: -0.26%
    testIntervalAveragePower(sessionManager, 174.50069309703105) // Theoretical value: 174.48588343261864, error: 0.0085%
    testIntervalMaximumPower(sessionManager, 175.29523691766815) // Theoretical value: 174.48588343261864, error: 0.46%
    testIntervalMinimumaverageForce(sessionManager, 392.898333503201) // Theoretical value: 443.3153946513404, error: -11.37%
    testIntervalAverageaverageForce(sessionManager, 413.8931923861446) // Theoretical value: 443.3153946513404, error: -6.64%
    testIntervalMaximumaverageForce(sessionManager, 430.7928303222379) // Theoretical value: 443.3153946513404, error: -2.82%
    testIntervalMinimumStrokedistance(sessionManager, 11.563547655103257) // Theoretical value: 11.637665430710003, error: -0.64%
    testIntervalAverageStrokedistance(sessionManager, 11.637736615571898) // Theoretical value: 11.637665430710003, error: 0.00061%
    testIntervalMaximumStrokedistance(sessionManager, 11.761985977978343) // Theoretical value: 11.637665430710003, error: 1.07%
    testIntervalMinimumStrokerate(sessionManager, 20.24574931223288) // Theoretical value: 20.440246924647763, error: -0.95%
    testIntervalAverageStrokerate(sessionManager, 20.44100111651084) // Theoretical value: 20.440246924647763, error: 0.0037%
    testIntervalMaximumStrokerate(sessionManager, 20.561996056274666) // Theoretical value: 20.440246924647763, error: 0.60%
    testIntervalMinimumDragfactor(sessionManager, 119.92761344981103) // Theoretical value: 120, error: -0.060%
    testIntervalAverageDragfactor(sessionManager, 120.01167717113563) // Theoretical value: 120, error: 0.0097%
    testIntervalMaximumDragfactor(sessionManager, 120.0876196874351) // Theoretical value: 120, error: 0.073%

    // Split metrics
    testSplitNumber(sessionManager, 8) // Theoretical value: 8, error: 0%
    testSplitType(sessionManager, 'rest') // Theoretical value: 'rest'
    testSplitTime(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitTimeSpentTotal(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentMoving(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 0) // Theoretical value: 0
    testSplitDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitWorkSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 0) // Theoretical value: 0
    testSplitMinimumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitAveragePace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMaximumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMinimumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitAveragePower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumDragfactor(sessionManager, undefined) // Theoretical value: undefined
  }, 120000)

  test('RandomAndSystematic_TheoreticalModel_03: Correct SessionManager behaviour for a 30 seconds interval followed by a 30 seconds interval with 100 meter splits, with random and systematic noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.systematicPlusRandomNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 30
    }
    intervalSettings[1] = {
      type: 'time',
      targetTime: 30,
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'time')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'time')
    testSplitType(sessionManager, 'time')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 60.00173052987472) // Theoretical value: 60, error: 0.0029%
    testTotalLinearDistance(sessionManager, 238.13258323920581) // Theoretical value: 238.15876280052285, error: -0.011%
    testTotalWork(sessionManager, 10533.092294867783) // Theoretical value: 10510.010799919855, error: 0.22%
    testTotalCalories(sessionManager, 15.031660682125544) // Theoretical value: 15.009534095161767, error: 0.15%
    testTotalCaloriesPerMinute(sessionManager, 15.200815786383274) // Theoretical value: 15.229867425289362, error: -0.19%
    testTotalCaloriesPerHour(sessionManager, 912.0489471829965) // Theoretical value: 913.7920455173617, error: -0.19%
    testTotalNumberOfStrokes(sessionManager, 20) // Theoretical value: 20, error: 0%
    testStrokeState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 57.93359609456435) // Theoretical value: 57.97514751704338, error: -0.072%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 119.95121419259175) // Theoretical value: 120, error: -0.041%

    // Session metrics
    testSessionType(sessionManager, 'time') // Theoretical value: 'time'
    testSessionState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testSessionTime(sessionManager, 60.00173052987472) // Theoretical value: 60, error: 0.0029%
    testSessionMovingTimeTarget(sessionManager, 60) // Theoretical value: 60, error: 0%
    testSessionMovingTimeToEnd(sessionManager, -0.0017305298747203324) // Theoretical value: 0
    testSessionMovingTimeProjectedEnd(sessionManager, 60) // Theoretical value: 60, error: 0%
    testSessionTimeSpentTotal(sessionManager, 60.00173052987472) // Theoretical value: 60, error: 0.0029%
    testSessionTimeSpentMoving(sessionManager, 60.00173052987472) // Theoretical value: 60, error: 0.0029%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 238.13258323920581) // Theoretical value: 238.15876280052285, error: -0.011%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, 237.95740884749347) // Theoretical value: 238.15876280052285, error: -0.085%
    testSessionWorkSinceStart(sessionManager, 10533.092294867783) // Theoretical value: 10510.010799919855, error: 0.22%
    testSessionCaloriesSinceStart(sessionManager, 15.031660682125544) // Theoretical value: 15.009534095161767, error: 0.15%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 20) // Theoretical value: 20, error: 0%
    testSessionMinimumPace(sessionManager, 126.20248037638092) // Theoretical value: 126.11572743287861, error: 0.069%
    testSessionAveragePace(sessionManager, 125.98387359196992) // Theoretical value: 125.9663916927861, error: 0.014%
    testSessionMaximumPace(sessionManager, 125.92514115330289) // Theoretical value: 126.11572743287861, error: -0.15%
    testSessionMinimumLinearVelocity(sessionManager, 3.9618872664690996) // Theoretical value: 3.964612583835829, error: -0.069%
    testSessionAverageLinearVelocity(sessionManager, 3.968761919635637) // Theoretical value: 3.9693127133420476, error: -0.014%
    testSessionMaximumLinearVelocity(sessionManager, 3.97061298022524) // Theoretical value: 3.964612583835829, error: 0.15%
    testSessionMinimumPower(sessionManager, 174.12650705315338) // Theoretical value: 174.48588343261864, error: -0.21%
    testSessionAveragePower(sessionManager, 174.56256514832054) // Theoretical value: 174.48588343261864, error: 0.044%
    testSessionMaximumPower(sessionManager, 175.27974487234212) // Theoretical value: 174.48588343261864, error: 0.45%
    testSessionMinimumaverageForce(sessionManager, 392.9223453424377) // Theoretical value: 443.3153946513404, error: -11.37%
    testSessionAverageaverageForce(sessionManager, 413.6261710218025) // Theoretical value: 443.3153946513404, error: -6.70%
    testSessionMaximumaverageForce(sessionManager, 427.646799997619) // Theoretical value: 443.3153946513404, error: -3.53%
    testSessionMinimumStrokedistance(sessionManager, 11.564076580714243) // Theoretical value: 11.637665430710003, error: -0.63%
    testSessionAverageStrokedistance(sessionManager, 11.63660296302754) // Theoretical value: 11.637665430710003, error: -0.0091%
    testSessionMaximumStrokedistance(sessionManager, 11.726680756179865) // Theoretical value: 11.637665430710003, error: 0.76%
    testSessionMinimumStrokerate(sessionManager, 20.292099344665566) // Theoretical value: 20.440246924647763, error: -0.72%
    testSessionAverageStrokerate(sessionManager, 20.445467362061404) // Theoretical value: 20.440246924647763, error: 0.026%
    testSessionMaximumStrokerate(sessionManager, 20.59525114719673) // Theoretical value: 20.440246924647763, error: 0.76%
    testSessionMinimumDragfactor(sessionManager, 119.92761344981103) // Theoretical value: 120, error: -0.060%
    testSessionAverageDragfactor(sessionManager, 120.02316704486402) // Theoretical value: 120, error: 0.019%
    testSessionMaximumDragfactor(sessionManager, 120.14197697499466) // Theoretical value: 120, error: 0.12%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'time') // Theoretical value: 'time'
    testIntervalTime(sessionManager, 30.00173052987472) // Theoretical value: 30, error: 0.0058%
    testIntervalMovingTimeTarget(sessionManager, 30) // Theoretical value: 30, error: 0%
    testIntervalMovingTimeToEnd(sessionManager, -0.0017305298747203324) // Theoretical value: 0
    testIntervalMovingTimeProjectedEnd(sessionManager, 30) // Theoretical value: 30, error: 0%
    testIntervalTimeSpentTotal(sessionManager, 30.00173052987472) // Theoretical value: 30, error: 0.0058%
    testIntervalTimeSpentMoving(sessionManager, 30.00173052987472) // Theoretical value: 30, error: 0.0058%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 118.9609099537457) // Theoretical value: 118.95444346212884, error: 0.0054%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, 118.78573556203335) // Theoretical value: 118.95444346212884, error: -0.14%
    testIntervalWorkSinceStart(sessionManager, 5246.19410708284) // Theoretical value: 5255.005399959928, error: -0.17%
    testIntervalCaloriesSinceStart(sessionManager, 7.496519550901788) // Theoretical value: 7.504767047580883, error: -0.11%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 10) // Theoretical value: 10, error: 0%
    testIntervalMinimumPace(sessionManager, 126.1917678743875) // Theoretical value: 126.11572743287861, error: 0.060%
    testIntervalAveragePace(sessionManager, 126.09911332024936) // Theoretical value: 126.09869428522444, error: 0.00033%
    testIntervalMaximumPace(sessionManager, 126.01375830784399) // Theoretical value: 126.11572743287861, error: -0.081%
    testIntervalMinimumLinearVelocity(sessionManager, 3.962223593679303) // Theoretical value: 3.964612583835829, error: -0.060%
    testIntervalAverageLinearVelocity(sessionManager, 3.9651349389758836) // Theoretical value: 3.9651481154042947, error: -0.00033%
    testIntervalMaximumLinearVelocity(sessionManager, 3.967820710326965) // Theoretical value: 3.964612583835829, error: 0.081%
    testIntervalMinimumPower(sessionManager, 174.17072977819862) // Theoretical value: 174.48588343261864, error: -0.18%
    testIntervalAveragePower(sessionManager, 174.4946898824311) // Theoretical value: 174.48588343261864, error: 0.0050%
    testIntervalMaximumPower(sessionManager, 174.9099872416911) // Theoretical value: 174.48588343261864, error: 0.24%
    testIntervalMinimumaverageForce(sessionManager, 392.9223453424377) // Theoretical value: 443.3153946513404, error: -11.37%
    testIntervalAverageaverageForce(sessionManager, 413.9838342689395) // Theoretical value: 443.3153946513404, error: -6.62%
    testIntervalMaximumaverageForce(sessionManager, 425.89506863628884) // Theoretical value: 443.3153946513404, error: -3.93%
    testIntervalMinimumStrokedistance(sessionManager, 11.564076580714243) // Theoretical value: 11.637665430710003, error: -0.63%
    testIntervalAverageStrokedistance(sessionManager, 11.635570083701186) // Theoretical value: 11.637665430710003, error: -0.018%
    testIntervalMaximumStrokedistance(sessionManager, 11.726619806625628) // Theoretical value: 11.637665430710003, error: 0.76%
    testIntervalMinimumStrokerate(sessionManager, 20.292099344665566) // Theoretical value: 20.440246924647763, error: -0.72%
    testIntervalAverageStrokerate(sessionManager, 20.44460152980559) // Theoretical value: 20.440246924647763, error: 0.021%
    testIntervalMaximumStrokerate(sessionManager, 20.561996056274666) // Theoretical value: 20.440246924647763, error: 0.60%
    testIntervalMinimumDragfactor(sessionManager, 119.92761344981103) // Theoretical value: 120, error: -0.060%
    testIntervalAverageDragfactor(sessionManager, 120.00239863594122) // Theoretical value: 120, error: 0.0020%
    testIntervalMaximumDragfactor(sessionManager, 120.07341724038584) // Theoretical value: 120, error: 0.061%

    // Split metrics
    testSplitNumber(sessionManager, 2) // Theoretical value: 2, error: 0%
    testSplitType(sessionManager, 'distance') // Theoretical value: 'distance'
    testSplitTime(sessionManager, 4.6707753219947605) // Theoretical value: 4.668404186068393, error: 0.051%
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeProjectedEnd(sessionManager, 24.82599651866864) // Theoretical value: 25.10738515238274, error: -1.12%
    testSplitTimeSpentTotal(sessionManager, 4.6707753219947605) // Theoretical value: 4.668404186068393, error: 0.051%
    testSplitTimeSpentMoving(sessionManager, 4.6707753219947605) // Theoretical value: 4.668404186068393, error: 0.051%
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 18.9609099537457) // Theoretical value: 18.954443462128836, error: 0.034%
    testSplitDistanceToEnd(sessionManager, 81.03909004625427) // Theoretical value: 81.04555653787119, error: -0.0080%
    testSplitDistanceTarget(sessionManager, 100) // Theoretical value: 100, error: 0%
    testSplitDistanceProjectedEnd(sessionManager, 100) // Theoretical value: 100, error: 0%
    testSplitWorkSinceStart(sessionManager, 887.8234712535814) // Theoretical value: 889.2659118565425, error: -0.16%
    testSplitCaloriesSinceStart(sessionManager, 1.2300445672844713) // Theoretical value: 1.2359535982262155, error: -0.48%
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 1) // Theoretical value: 1, error: 0%
    testSplitMinimumPace(sessionManager, 126.11411885200648) // Theoretical value: 126.11572743287861, error: -0.0013%
    testSplitAveragePace(sessionManager, 123.16854342404741) // Theoretical value: 123.14801527662658, error: 0.017%
    testSplitMaximumPace(sessionManager, 126.03512165927111) // Theoretical value: 126.11572743287861, error: -0.064%
    testSplitMinimumLinearVelocity(sessionManager, 3.9646631523211484) // Theoretical value: 3.964612583835829, error: 0.0013%
    testSplitAverageLinearVelocity(sessionManager, 4.059478062337628) // Theoretical value: 4.0601547566710945, error: -0.017%
    testSplitMaximumLinearVelocity(sessionManager, 3.9671481521771526) // Theoretical value: 3.964612583835829, error: 0.064%
    testSplitMinimumPower(sessionManager, 174.49264473052955) // Theoretical value: 174.48588343261864, error: 0.0039%
    testSplitAveragePower(sessionManager, 174.68441691384976) // Theoretical value: 174.48588343261864, error: 0.11%
    testSplitMaximumPower(sessionManager, 174.82142920170278) // Theoretical value: 174.48588343261864, error: 0.19%
    testSplitMinimumaverageForce(sessionManager, 392.9223453424377) // Theoretical value: 443.3153946513404, error: -11.37%
    testSplitAverageaverageForce(sessionManager, 405.59736229270834) // Theoretical value: 443.3153946513404, error: -8.51%
    testSplitMaximumaverageForce(sessionManager, 411.9348707678436) // Theoretical value: 443.3153946513404, error: -7.08%
    testSplitMinimumStrokedistance(sessionManager, 11.633308109126354) // Theoretical value: 11.637665430710003, error: -0.037%
    testSplitAverageStrokedistance(sessionManager, 11.676180731021574) // Theoretical value: 11.637665430710003, error: 0.33%
    testSplitMaximumStrokedistance(sessionManager, 11.725290097844013) // Theoretical value: 11.637665430710003, error: 0.75%
    testSplitMinimumStrokerate(sessionManager, 20.30039706175149) // Theoretical value: 20.440246924647763, error: -0.68%
    testSplitAverageStrokerate(sessionManager, 20.380824669783255) // Theoretical value: 20.440246924647763, error: -0.29%
    testSplitMaximumStrokerate(sessionManager, 20.45828016542099) // Theoretical value: 20.440246924647763, error: 0.088%
    testSplitMinimumDragfactor(sessionManager, 119.92761344981103) // Theoretical value: 120, error: -0.060%
    testSplitAverageDragfactor(sessionManager, 119.9433472783315) // Theoretical value: 120, error: -0.047%
    testSplitMaximumDragfactor(sessionManager, 119.95121419259175) // Theoretical value: 120, error: -0.041%
  }, 120000)

  test('RandomAndSystematic_TheoreticalModel_04: Correct SessionManager behaviour for a 60 seconds interval followed by an unlimited run, with random and systematic noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.systematicPlusRandomNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 60
    }
    intervalSettings[1] = {
      type: 'justrow'
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'time')
    testSplitType(sessionManager, 'time')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 196.02877548261011) // Theoretical value: 196.06748524434448, error: -0.020%
    testTotalLinearDistance(sessionManager, 773.9686632613311) // Theoretical value: 774.0759429471925, error: -0.014%
    testTotalWork(sessionManager, 34137.61871925841) // Theoretical value: 34157.53509973953, error: -0.058%
    testTotalCalories(sessionManager, 48.84774911808267) // Theoretical value: 48.86994291297112, error: -0.045%
    testTotalCaloriesPerMinute(sessionManager, 15.210181475984982) // Theoretical value: 15.229867425289362, error: -0.13%
    testTotalCaloriesPerHour(sessionManager, 912.6108885590992) // Theoretical value: 913.7920455173617, error: -0.13%
    testTotalNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testStrokeState(sessionManager, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 190.0328827158964) // Theoretical value: 190.06748524434448, error: -0.018%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.05204529325903) // Theoretical value: 120, error: 0.043%

    // Session metrics
    testSessionType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testSessionState(sessionManager, 'Paused') // Theoretical value: 'Paused'
    testSessionTime(sessionManager, 196.02877548261011) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionTimeSpentTotal(sessionManager, 196.02877548261011) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionTimeSpentMoving(sessionManager, 196.02877548261011) // Theoretical value: 196.06748524434448, error: -0.020%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 773.9686632613311) // Theoretical value: 774.0759429471925, error: -0.014%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionWorkSinceStart(sessionManager, 34137.61871925841) // Theoretical value: 34157.53509973953, error: -0.058%
    testSessionCaloriesSinceStart(sessionManager, 48.84774911808267) // Theoretical value: 48.86994291297112, error: -0.045%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 65) // Theoretical value: 65, error: 0%
    testSessionMinimumPace(sessionManager, 126.22329264217494) // Theoretical value: 126.11572743287861, error: 0.085%
    testSessionAveragePace(sessionManager, 126.63870308171691) // Theoretical value: 126.64615599461939, error: -0.0059%
    testSessionMaximumPace(sessionManager, 125.92144491129947) // Theoretical value: 126.11572743287861, error: -0.15%
    testSessionMinimumLinearVelocity(sessionManager, 3.961234012627359) // Theoretical value: 3.964612583835829, error: -0.085%
    testSessionAverageLinearVelocity(sessionManager, 3.9482400548382275) // Theoretical value: 3.9480077075631312, error: 0.0059%
    testSessionMaximumLinearVelocity(sessionManager, 3.9707295318299898) // Theoretical value: 3.964612583835829, error: 0.15%
    testSessionMinimumPower(sessionManager, 174.04019337490783) // Theoretical value: 174.48588343261864, error: -0.26%
    testSessionAveragePower(sessionManager, 174.52032933185492) // Theoretical value: 174.48588343261864, error: 0.020%
    testSessionMaximumPower(sessionManager, 175.29523691766815) // Theoretical value: 174.48588343261864, error: 0.46%
    testSessionMinimumaverageForce(sessionManager, 392.898333503201) // Theoretical value: 443.3153946513404, error: -11.37%
    testSessionAverageaverageForce(sessionManager, 413.7984119918401) // Theoretical value: 443.3153946513404, error: -6.66%
    testSessionMaximumaverageForce(sessionManager, 430.7928303222379) // Theoretical value: 443.3153946513404, error: -2.82%
    testSessionMinimumStrokedistance(sessionManager, 11.563547655103257) // Theoretical value: 11.637665430710003, error: -0.64%
    testSessionAverageStrokedistance(sessionManager, 11.63772977982139) // Theoretical value: 11.637665430710003, error: 0.00055%
    testSessionMaximumStrokedistance(sessionManager, 11.761985977978343) // Theoretical value: 11.637665430710003, error: 1.07%
    testSessionMinimumStrokerate(sessionManager, 20.24574931223288) // Theoretical value: 20.440246924647763, error: -0.95%
    testSessionAverageStrokerate(sessionManager, 20.441793173181985) // Theoretical value: 20.440246924647763, error: 0.0076%
    testSessionMaximumStrokerate(sessionManager, 20.59525114719673) // Theoretical value: 20.440246924647763, error: 0.76%
    testSessionMinimumDragfactor(sessionManager, 119.92761344981103) // Theoretical value: 120, error: -0.060%
    testSessionAverageDragfactor(sessionManager, 120.01663998385115) // Theoretical value: 120, error: 0.014%
    testSessionMaximumDragfactor(sessionManager, 120.14197697499466) // Theoretical value: 120, error: 0.12%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'justrow') // Theoretical value: 'justrow'
    testIntervalTime(sessionManager, 136.02877548261011) // Theoretical value: 136.06748524434448, error: -0.028%
    testIntervalMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalTimeSpentTotal(sessionManager, 136.02877548261011) // Theoretical value: 136.06748524434448, error: -0.028%
    testIntervalTimeSpentMoving(sessionManager, 136.02877548261011) // Theoretical value: 136.06748524434448, error: -0.028%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 535.842681975383) // Theoretical value: 535.9171801466697, error: -0.014%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalWorkSinceStart(sessionManager, 23604.526424390628) // Theoretical value: 23647.524299819674, error: -0.18%
    testIntervalCaloriesSinceStart(sessionManager, 33.816232646780016) // Theoretical value: 33.86040881780935, error: -0.13%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 45) // Theoretical value: 45, error: 0%
    testIntervalMinimumPace(sessionManager, 126.22329264217494) // Theoretical value: 126.11572743287861, error: 0.085%
    testIntervalAveragePace(sessionManager, 126.92976880932692) // Theoretical value: 126.94823965813669, error: -0.015%
    testIntervalMaximumPace(sessionManager, 125.92144491129947) // Theoretical value: 126.11572743287861, error: -0.15%
    testIntervalMinimumLinearVelocity(sessionManager, 3.961234012627359) // Theoretical value: 3.964612583835829, error: -0.085%
    testIntervalAverageLinearVelocity(sessionManager, 3.939186249926105) // Theoretical value: 3.938613102052201, error: 0.015%
    testIntervalMaximumLinearVelocity(sessionManager, 3.9707295318299898) // Theoretical value: 3.964612583835829, error: 0.15%
    testIntervalMinimumPower(sessionManager, 174.04019337490783) // Theoretical value: 174.48588343261864, error: -0.26%
    testIntervalAveragePower(sessionManager, 174.50202714471985) // Theoretical value: 174.48588343261864, error: 0.0093%
    testIntervalMaximumPower(sessionManager, 175.29523691766815) // Theoretical value: 174.48588343261864, error: 0.46%
    testIntervalMinimumaverageForce(sessionManager, 392.898333503201) // Theoretical value: 443.3153946513404, error: -11.37%
    testIntervalAverageaverageForce(sessionManager, 413.8730497455233) // Theoretical value: 443.3153946513404, error: -6.64%
    testIntervalMaximumaverageForce(sessionManager, 430.7928303222379) // Theoretical value: 443.3153946513404, error: -2.82%
    testIntervalMinimumStrokedistance(sessionManager, 11.563547655103257) // Theoretical value: 11.637665430710003, error: -0.64%
    testIntervalAverageStrokedistance(sessionManager, 11.638218067098713) // Theoretical value: 11.637665430710003, error: 0.0047%
    testIntervalMaximumStrokedistance(sessionManager, 11.761985977978343) // Theoretical value: 11.637665430710003, error: 1.07%
    testIntervalMinimumStrokerate(sessionManager, 20.24574931223288) // Theoretical value: 20.440246924647763, error: -0.95%
    testIntervalAverageStrokerate(sessionManager, 20.44020102466756) // Theoretical value: 20.440246924647763, error: -0.00022%
    testIntervalMaximumStrokerate(sessionManager, 20.561970281902767) // Theoretical value: 20.440246924647763, error: 0.60%
    testIntervalMinimumDragfactor(sessionManager, 119.93716233453812) // Theoretical value: 120, error: -0.052%
    testIntervalAverageDragfactor(sessionManager, 120.01373906784556) // Theoretical value: 120, error: 0.011%
    testIntervalMaximumDragfactor(sessionManager, 120.0876196874351) // Theoretical value: 120, error: 0.073%

    // Split metrics
    testSplitNumber(sessionManager, 2) // Theoretical value: 2, error: 0%
    testSplitType(sessionManager, 'rest') // Theoretical value: 'rest'
    testSplitTime(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, 0) // Theoretical value: 0
    testSplitMovingTimeProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitTimeSpentTotal(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentMoving(sessionManager, 0) // Theoretical value: 0
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 0) // Theoretical value: 0
    testSplitDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceProjectedEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitWorkSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesSinceStart(sessionManager, 0) // Theoretical value: 0
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 0) // Theoretical value: 0
    testSplitMinimumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitAveragePace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMaximumPace(sessionManager, Infinity) // Theoretical value: Infinity
    testSplitMinimumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitAveragePower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumPower(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumaverageForce(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokedistance(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumStrokerate(sessionManager, undefined) // Theoretical value: undefined
    testSplitMinimumDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitAverageDragfactor(sessionManager, undefined) // Theoretical value: undefined
    testSplitMaximumDragfactor(sessionManager, undefined) // Theoretical value: undefined
  }, 120000)

  test('RandomAndSystematic_TheoreticalModel_05: Correct SessionManager behaviour for a 60 seconds interval followed by a 100 seconds interval with 25 seconds splits, with random and systematic noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.systematicPlusRandomNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 60
    }
    intervalSettings[1] = {
      type: 'time',
      targetTime: 100,
      split: {
        type: 'time',
        targetTime: 25
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'time')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'time')
    testSplitType(sessionManager, 'time')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 160.00762311021748) // Theoretical value: 160, error: 0.0048%
    testTotalLinearDistance(sessionManager, 634.5933943493419) // Theoretical value: 634.5817135763349, error: 0.0018%
    testTotalWork(sessionManager, 28367.455880375142) // Theoretical value: 28377.02915978361, error: -0.034%
    testTotalCalories(sessionManager, 40.35059324049445) // Theoretical value: 40.35907539027011, error: -0.021%
    testTotalCaloriesPerMinute(sessionManager, 15.20978791369956) // Theoretical value: 15.229867425289362, error: -0.13%
    testTotalCaloriesPerHour(sessionManager, 912.5872748219733) // Theoretical value: 913.7920455173617, error: -0.13%
    testTotalNumberOfStrokes(sessionManager, 54) // Theoretical value: 54, error: 0%
    testStrokeState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 157.74574890551688) // Theoretical value: 157.77824713322644, error: -0.021%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.05297921111095) // Theoretical value: 120, error: 0.044%

    // Session metrics
    testSessionType(sessionManager, 'time') // Theoretical value: 'time'
    testSessionState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testSessionTime(sessionManager, 160.00762311021748) // Theoretical value: 160, error: 0.0048%
    testSessionMovingTimeTarget(sessionManager, 160) // Theoretical value: 160, error: 0%
    testSessionMovingTimeToEnd(sessionManager, -0.007623110217480189) // Theoretical value: 0
    testSessionMovingTimeProjectedEnd(sessionManager, 160) // Theoretical value: 160, error: 0%
    testSessionTimeSpentTotal(sessionManager, 160.00762311021748) // Theoretical value: 160, error: 0.0048%
    testSessionTimeSpentMoving(sessionManager, 160.00762311021748) // Theoretical value: 160, error: 0.0048%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 634.5933943493419) // Theoretical value: 634.5817135763349, error: 0.0018%
    testSessionDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionDistanceProjectedEnd(sessionManager, 634.4074416102267) // Theoretical value: 634.5817135763349, error: -0.027%
    testSessionWorkSinceStart(sessionManager, 28367.455880375142) // Theoretical value: 28377.02915978361, error: -0.034%
    testSessionCaloriesSinceStart(sessionManager, 40.35059324049445) // Theoretical value: 40.35907539027011, error: -0.021%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 54) // Theoretical value: 54, error: 0%
    testSessionMinimumPace(sessionManager, 126.22329264217494) // Theoretical value: 126.11572743287861, error: 0.085%
    testSessionAveragePace(sessionManager, 126.07098067438575) // Theoretical value: 126.06729486284932, error: 0.0029%
    testSessionMaximumPace(sessionManager, 125.92202328327976) // Theoretical value: 126.11572743287861, error: -0.15%
    testSessionMinimumLinearVelocity(sessionManager, 3.961234012627359) // Theoretical value: 3.964612583835829, error: -0.085%
    testSessionAverageLinearVelocity(sessionManager, 3.9660197558976127) // Theoretical value: 3.966135709852093, error: -0.0029%
    testSessionMaximumLinearVelocity(sessionManager, 3.9707112938868354) // Theoretical value: 3.964612583835829, error: 0.15%
    testSessionMinimumPower(sessionManager, 174.04019337490783) // Theoretical value: 174.48588343261864, error: -0.26%
    testSessionAveragePower(sessionManager, 174.52253103204652) // Theoretical value: 174.48588343261864, error: 0.021%
    testSessionMaximumPower(sessionManager, 175.29281859085035) // Theoretical value: 174.48588343261864, error: 0.46%
    testSessionMinimumaverageForce(sessionManager, 392.898333503201) // Theoretical value: 443.3153946513404, error: -11.37%
    testSessionAverageaverageForce(sessionManager, 413.71421469388343) // Theoretical value: 443.3153946513404, error: -6.68%
    testSessionMaximumaverageForce(sessionManager, 430.7928303222379) // Theoretical value: 443.3153946513404, error: -2.82%
    testSessionMinimumStrokedistance(sessionManager, 11.563547655103257) // Theoretical value: 11.637665430710003, error: -0.64%
    testSessionAverageStrokedistance(sessionManager, 11.637765093782924) // Theoretical value: 11.637665430710003, error: 0.00086%
    testSessionMaximumStrokedistance(sessionManager, 11.761974921369946) // Theoretical value: 11.637665430710003, error: 1.07%
    testSessionMinimumStrokerate(sessionManager, 20.24574931223288) // Theoretical value: 20.440246924647763, error: -0.95%
    testSessionAverageStrokerate(sessionManager, 20.441808158797752) // Theoretical value: 20.440246924647763, error: 0.0076%
    testSessionMaximumStrokerate(sessionManager, 20.59525114719673) // Theoretical value: 20.440246924647763, error: 0.76%
    testSessionMinimumDragfactor(sessionManager, 119.92761344981103) // Theoretical value: 120, error: -0.060%
    testSessionAverageDragfactor(sessionManager, 120.01667951348117) // Theoretical value: 120, error: 0.014%
    testSessionMaximumDragfactor(sessionManager, 120.14197697499466) // Theoretical value: 120, error: 0.12%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'time') // Theoretical value: 'time'
    testIntervalTime(sessionManager, 100.00762311021748) // Theoretical value: 100, error: 0.0076%
    testIntervalMovingTimeTarget(sessionManager, 100) // Theoretical value: 100, error: 0%
    testIntervalMovingTimeToEnd(sessionManager, -0.007623110217480189) // Theoretical value: 0
    testIntervalMovingTimeProjectedEnd(sessionManager, 100) // Theoretical value: 100, error: 0%
    testIntervalTimeSpentTotal(sessionManager, 100.00762311021748) // Theoretical value: 100, error: 0.0076%
    testIntervalTimeSpentMoving(sessionManager, 100.00762311021748) // Theoretical value: 100, error: 0.0076%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 396.4674130633938) // Theoretical value: 396.42295077581207, error: 0.011%
    testIntervalDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalDistanceProjectedEnd(sessionManager, 396.28146032427856) // Theoretical value: 396.42295077581207, error: -0.036%
    testIntervalWorkSinceStart(sessionManager, 17834.36358550736) // Theoretical value: 17867.018359863756, error: -0.18%
    testIntervalCaloriesSinceStart(sessionManager, 25.319076769191796) // Theoretical value: 25.349541295108338, error: -0.12%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 34) // Theoretical value: 34, error: 0%
    testIntervalMinimumPace(sessionManager, 126.22329264217494) // Theoretical value: 126.11572743287861, error: 0.085%
    testIntervalAveragePace(sessionManager, 126.12338342953119) // Theoretical value: 126.12791439584524, error: -0.0036%
    testIntervalMaximumPace(sessionManager, 125.92202328327976) // Theoretical value: 126.11572743287861, error: -0.15%
    testIntervalMinimumLinearVelocity(sessionManager, 3.961234012627359) // Theoretical value: 3.964612583835829, error: -0.085%
    testIntervalAverageLinearVelocity(sessionManager, 3.9643719221928784) // Theoretical value: 3.964229507758121, error: 0.0036%
    testIntervalMaximumLinearVelocity(sessionManager, 3.9707112938868354) // Theoretical value: 3.964612583835829, error: 0.15%
    testIntervalMinimumPower(sessionManager, 174.04019337490783) // Theoretical value: 174.48588343261864, error: -0.26%
    testIntervalAveragePower(sessionManager, 174.49957028888952) // Theoretical value: 174.48588343261864, error: 0.0078%
    testIntervalMaximumPower(sessionManager, 175.29281859085035) // Theoretical value: 174.48588343261864, error: 0.46%
    testIntervalMinimumaverageForce(sessionManager, 392.898333503201) // Theoretical value: 443.3153946513404, error: -11.37%
    testIntervalAverageaverageForce(sessionManager, 413.764710329342) // Theoretical value: 443.3153946513404, error: -6.67%
    testIntervalMaximumaverageForce(sessionManager, 430.7928303222379) // Theoretical value: 443.3153946513404, error: -2.82%
    testIntervalMinimumStrokedistance(sessionManager, 11.563547655103257) // Theoretical value: 11.637665430710003, error: -0.64%
    testIntervalAverageStrokedistance(sessionManager, 11.638431609951445) // Theoretical value: 11.637665430710003, error: 0.0066%
    testIntervalMaximumStrokedistance(sessionManager, 11.761974921369946) // Theoretical value: 11.637665430710003, error: 1.07%
    testIntervalMinimumStrokerate(sessionManager, 20.24574931223288) // Theoretical value: 20.440246924647763, error: -0.95%
    testIntervalAverageStrokerate(sessionManager, 20.439709498102413) // Theoretical value: 20.440246924647763, error: -0.0026%
    testIntervalMaximumStrokerate(sessionManager, 20.561970281902767) // Theoretical value: 20.440246924647763, error: 0.60%
    testIntervalMinimumDragfactor(sessionManager, 119.93716233453812) // Theoretical value: 120, error: -0.052%
    testIntervalAverageDragfactor(sessionManager, 120.01286331855026) // Theoretical value: 120, error: 0.011%
    testIntervalMaximumDragfactor(sessionManager, 120.0876196874351) // Theoretical value: 120, error: 0.073%

    // Split metrics
    testSplitNumber(sessionManager, 4) // Theoretical value: 4, error: 0%
    testSplitType(sessionManager, 'time') // Theoretical value: 'time'
    testSplitTime(sessionManager, 25.00762311021748) // Theoretical value: 25, error: 0.030%
    testSplitMovingTimeTarget(sessionManager, 25) // Theoretical value: 25, error: 0%
    testSplitMovingTimeToEnd(sessionManager, -0.007623110217480189) // Theoretical value: 0
    testSplitMovingTimeProjectedEnd(sessionManager, 25) // Theoretical value: 25, error: 0%
    testSplitTimeSpentTotal(sessionManager, 25.00762311021748) // Theoretical value: 25, error: 0.030%
    testSplitTimeSpentMoving(sessionManager, 25.00762311021748) // Theoretical value: 25, error: 0.030%
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 99.40562137054712) // Theoretical value: 99.37670962158177, error: 0.029%
    testSplitDistanceToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitDistanceProjectedEnd(sessionManager, 99.21966863143189) // Theoretical value: 99.37670962158177, error: -0.16%
    testSplitWorkSinceStart(sessionManager, 4200.2566543161665) // Theoretical value: 4206.60687733291, error: -0.15%
    testSplitCaloriesSinceStart(sessionManager, 6.083424931566292) // Theoretical value: 6.089625597459914, error: -0.10%
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 8) // Theoretical value: 8, error: 0%
    testSplitMinimumPace(sessionManager, 126.20388070244258) // Theoretical value: 126.11572743287861, error: 0.070%
    testSplitAveragePace(sessionManager, 125.7857592228028) // Theoretical value: 125.78399956689005, error: 0.0014%
    testSplitMaximumPace(sessionManager, 125.92202328327976) // Theoretical value: 126.11572743287861, error: -0.15%
    testSplitMinimumLinearVelocity(sessionManager, 3.9618433063787943) // Theoretical value: 3.964612583835829, error: -0.070%
    testSplitAverageLinearVelocity(sessionManager, 3.975012776401469) // Theoretical value: 3.975068384863271, error: -0.0014%
    testSplitMaximumLinearVelocity(sessionManager, 3.9707112938868354) // Theoretical value: 3.964612583835829, error: 0.15%
    testSplitMinimumPower(sessionManager, 174.12071479511474) // Theoretical value: 174.48588343261864, error: -0.21%
    testSplitAveragePower(sessionManager, 174.526590289886) // Theoretical value: 174.48588343261864, error: 0.023%
    testSplitMaximumPower(sessionManager, 175.29281859085035) // Theoretical value: 174.48588343261864, error: 0.46%
    testSplitMinimumaverageForce(sessionManager, 397.11185629602625) // Theoretical value: 443.3153946513404, error: -10.42%
    testSplitAverageaverageForce(sessionManager, 412.34511206596875) // Theoretical value: 443.3153946513404, error: -6.99%
    testSplitMaximumaverageForce(sessionManager, 425.9123217104989) // Theoretical value: 443.3153946513404, error: -3.93%
    testSplitMinimumStrokedistance(sessionManager, 11.581670312222972) // Theoretical value: 11.637665430710003, error: -0.48%
    testSplitAverageStrokedistance(sessionManager, 11.646074835462644) // Theoretical value: 11.637665430710003, error: 0.072%
    testSplitMaximumStrokedistance(sessionManager, 11.761974921369946) // Theoretical value: 11.637665430710003, error: 1.07%
    testSplitMinimumStrokerate(sessionManager, 20.245806800363066) // Theoretical value: 20.440246924647763, error: -0.95%
    testSplitAverageStrokerate(sessionManager, 20.427366310446228) // Theoretical value: 20.440246924647763, error: -0.063%
    testSplitMaximumStrokerate(sessionManager, 20.52403648814339) // Theoretical value: 20.440246924647763, error: 0.41%
    testSplitMinimumDragfactor(sessionManager, 119.9440677872023) // Theoretical value: 120, error: -0.047%
    testSplitAverageDragfactor(sessionManager, 120.0002838268431) // Theoretical value: 120, error: 0.00024%
    testSplitMaximumDragfactor(sessionManager, 120.05297921111095) // Theoretical value: 120, error: 0.044%
  }, 120000)

  test('RandomAndSystematic_TheoreticalModel_06: Correct SessionManager behaviour for a 200 meter interval followed by a 500 meter interval, both with 100 meter splits, with random and systematic noisy data', async () => {
    const sessionManager = createSessionManager(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 65, cleanSimulatorDwell), 6, fuzzing.systematicPlusRandomNoise)
    const intervalSettings = []
    intervalSettings[0] = {
      type: 'distance',
      targetDistance: 200,
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    intervalSettings[1] = {
      type: 'distance',
      targetDistance: 500,
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testStrokeState(sessionManager, 'WaitingForDrive')
    testSessionType(sessionManager, 'distance')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionNumberOfIntervals(sessionManager, 2)
    testIntervalType(sessionManager, 'distance')
    testSplitType(sessionManager, 'distance')

    feedImpulses(sessionManager, stream, 0, stream.currentDt.length)

    // Instantaneous metrics
    testIsMoving(sessionManager, false) // Theoretical value: false
    testIsDriveStart(sessionManager, false) // Theoretical value: false
    testIsRecoveryStart(sessionManager, false) // Theoretical value: false
    testIsSessionStart(sessionManager, false) // Theoretical value: false
    testIsIntervalEnd(sessionManager, false) // Theoretical value: false
    testIsSplitEnd(sessionManager, false) // Theoretical value: false
    testIsPauseStart(sessionManager, false) // Theoretical value: false
    testIsPauseEnd(sessionManager, false) // Theoretical value: false
    testIsSessionStop(sessionManager, false) // Theoretical value: false
    testTotalMovingTime(sessionManager, 176.5187617935995) // Theoretical value: 176.51330645549942, error: 0.0031%
    testTotalLinearDistance(sessionManager, 700.0125948808684) // Theoretical value: 700, error: 0.0018%
    testTotalWork(sessionManager, 31515.890368916538) // Theoretical value: 31530.032399759566, error: -0.045%
    testTotalCalories(sessionManager, 44.72503050081571) // Theoretical value: 44.738044490110255, error: -0.029%
    testTotalCaloriesPerMinute(sessionManager, 15.210132356528074) // Theoretical value: 15.229867425289362, error: -0.13%
    testTotalCaloriesPerHour(sessionManager, 912.6079413916844) // Theoretical value: 913.7920455173617, error: -0.13%
    testTotalNumberOfStrokes(sessionManager, 60) // Theoretical value: 60, error: 0%
    testStrokeState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testStrokeWork(sessionManager, undefined) // Theoretical value: undefined
    testStrokeCalories(sessionManager, undefined) // Theoretical value: undefined
    testCycleDistance(sessionManager, undefined) // Theoretical value: undefined
    testCycleStrokeRate(sessionManager, undefined) // Theoretical value: undefined
    testCycleDuration(sessionManager, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(sessionManager, undefined) // Theoretical value: undefined
    testCyclePace(sessionManager, Infinity) // Theoretical value: Infinity
    testCyclePower(sessionManager, undefined) // Theoretical value: undefined
    testDriveLastStartTime(sessionManager, 175.35395711089996) // Theoretical value: 175.39055883019992, error: -0.021%
    testDriveDuration(sessionManager, undefined) // Theoretical value: undefined
    testDriveLength(sessionManager, undefined) // Theoretical value: undefined
    testDriveDistance(sessionManager, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForce(sessionManager, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(sessionManager, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined) // Theoretical value: undefined
    testDragFactor(sessionManager, 120.04657087384003) // Theoretical value: 120, error: 0.039%

    // Session metrics
    testSessionType(sessionManager, 'distance') // Theoretical value: 'distance'
    testSessionState(sessionManager, 'Stopped') // Theoretical value: 'Stopped'
    testSessionTime(sessionManager, 176.5187617935995) // Theoretical value: 176.51330645549942, error: 0.0031%
    testSessionMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionMovingTimeProjectedEnd(sessionManager, 176.55256721965628) // Theoretical value: 176.51330645549942, error: 0.022%
    testSessionTimeSpentTotal(sessionManager, 176.5187617935995) // Theoretical value: 176.51330645549942, error: 0.0031%
    testSessionTimeSpentMoving(sessionManager, 176.5187617935995) // Theoretical value: 176.51330645549942, error: 0.0031%
    testSessionTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSessionDistance(sessionManager, 700.0125948808684) // Theoretical value: 700, error: 0.0018%
    testSessionDistanceToEnd(sessionManager, -0.012594880868391556) // Theoretical value: 0
    testSessionDistanceTarget(sessionManager, 700) // Theoretical value: 700, error: 0%
    testSessionDistanceProjectedEnd(sessionManager, 700) // Theoretical value: 700, error: 0%
    testSessionWorkSinceStart(sessionManager, 31515.890368916538) // Theoretical value: 31530.032399759566, error: -0.045%
    testSessionCaloriesSinceStart(sessionManager, 44.72503050081571) // Theoretical value: 44.738044490110255, error: -0.029%
    testSessionCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSessionCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSessionNumberOfStrokes(sessionManager, 60) // Theoretical value: 60, error: 0%
    testSessionMinimumPace(sessionManager, 126.22329264217494) // Theoretical value: 126.11572743287861, error: 0.085%
    testSessionAveragePace(sessionManager, 126.08256128851534) // Theoretical value: 126.08093318249959, error: 0.0013%
    testSessionMaximumPace(sessionManager, 125.92202328327976) // Theoretical value: 126.11572743287861, error: -0.15%
    testSessionMinimumLinearVelocity(sessionManager, 3.961234012627359) // Theoretical value: 3.964612583835829, error: -0.085%
    testSessionAverageLinearVelocity(sessionManager, 3.9656554791574035) // Theoretical value: 3.9657066883876895, error: -0.0013%
    testSessionMaximumLinearVelocity(sessionManager, 3.9707112938868354) // Theoretical value: 3.964612583835829, error: 0.15%
    testSessionMinimumPower(sessionManager, 174.04019337490783) // Theoretical value: 174.48588343261864, error: -0.26%
    testSessionAveragePower(sessionManager, 174.52401797779996) // Theoretical value: 174.48588343261864, error: 0.022%
    testSessionMaximumPower(sessionManager, 175.29281859085035) // Theoretical value: 174.48588343261864, error: 0.46%
    testSessionMinimumaverageForce(sessionManager, 392.898333503201) // Theoretical value: 443.3153946513404, error: -11.37%
    testSessionAverageaverageForce(sessionManager, 413.9520429245311) // Theoretical value: 443.3153946513404, error: -6.62%
    testSessionMaximumaverageForce(sessionManager, 430.7928303222379) // Theoretical value: 443.3153946513404, error: -2.82%
    testSessionMinimumStrokedistance(sessionManager, 11.563547655103257) // Theoretical value: 11.637665430710003, error: -0.64%
    testSessionAverageStrokedistance(sessionManager, 11.637767584467076) // Theoretical value: 11.637665430710003, error: 0.00088%
    testSessionMaximumStrokedistance(sessionManager, 11.761974921369946) // Theoretical value: 11.637665430710003, error: 1.07%
    testSessionMinimumStrokerate(sessionManager, 20.24574931223288) // Theoretical value: 20.440246924647763, error: -0.95%
    testSessionAverageStrokerate(sessionManager, 20.44185514248487) // Theoretical value: 20.440246924647763, error: 0.0079%
    testSessionMaximumStrokerate(sessionManager, 20.59525114719673) // Theoretical value: 20.440246924647763, error: 0.76%
    testSessionMinimumDragfactor(sessionManager, 119.92761344981103) // Theoretical value: 120, error: -0.060%
    testSessionAverageDragfactor(sessionManager, 120.01775519060448) // Theoretical value: 120, error: 0.015%
    testSessionMaximumDragfactor(sessionManager, 120.14197697499466) // Theoretical value: 120, error: 0.12%
    testSessionNumberOfIntervals(sessionManager, 2) // Theoretical value: 2, error: 0%

    // Interval metrics
    testIntervalNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalWorkoutStepNumber(sessionManager, 1) // Theoretical value: 1, error: 0%
    testIntervalType(sessionManager, 'distance') // Theoretical value: 'distance'
    testIntervalTime(sessionManager, 126.12298935574452) // Theoretical value: 126.12394197667776, error: -0.00076%
    testIntervalMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalMovingTimeProjectedEnd(sessionManager, 126.1567947818013) // Theoretical value: 126.12394197667776, error: 0.026%
    testIntervalTimeSpentTotal(sessionManager, 126.12298935574452) // Theoretical value: 126.12394197667776, error: -0.00076%
    testIntervalTimeSpentMoving(sessionManager, 126.12298935574452) // Theoretical value: 126.12394197667776, error: -0.00076%
    testIntervalTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testIntervalDistance(sessionManager, 500.0125948808684) // Theoretical value: 500, error: 0.0025%
    testIntervalDistanceToEnd(sessionManager, -0.012594880868391556) // Theoretical value: 0
    testIntervalDistanceTarget(sessionManager, 500) // Theoretical value: 500, error: 0%
    testIntervalDistanceProjectedEnd(sessionManager, 500) // Theoretical value: 500, error: 0%
    testIntervalWorkSinceStart(sessionManager, 22556.500138887994) // Theoretical value: 22596.52321982769, error: -0.18%
    testIntervalCaloriesSinceStart(sessionManager, 31.992630197633943) // Theoretical value: 32.03082680265428, error: -0.12%
    testIntervalCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testIntervalCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testIntervalNumberOfStrokes(sessionManager, 43) // Theoretical value: 43, error: 0%
    testIntervalMinimumPace(sessionManager, 126.22329264217494) // Theoretical value: 126.11572743287861, error: 0.085%
    testIntervalAveragePace(sessionManager, 126.11981242771918) // Theoretical value: 126.12394197667776, error: -0.0033%
    testIntervalMaximumPace(sessionManager, 125.92202328327976) // Theoretical value: 126.11572743287861, error: -0.15%
    testIntervalMinimumLinearVelocity(sessionManager, 3.961234012627359) // Theoretical value: 3.964612583835829, error: -0.085%
    testIntervalAverageLinearVelocity(sessionManager, 3.9644841708479084) // Theoretical value: 3.964354365743323, error: 0.0033%
    testIntervalMaximumLinearVelocity(sessionManager, 3.9707112938868354) // Theoretical value: 3.964612583835829, error: 0.15%
    testIntervalMinimumPower(sessionManager, 174.04019337490783) // Theoretical value: 174.48588343261864, error: -0.26%
    testIntervalAveragePower(sessionManager, 174.50667131716807) // Theoretical value: 174.48588343261864, error: 0.012%
    testIntervalMaximumPower(sessionManager, 175.29281859085035) // Theoretical value: 174.48588343261864, error: 0.46%
    testIntervalMinimumaverageForce(sessionManager, 392.898333503201) // Theoretical value: 443.3153946513404, error: -11.37%
    testIntervalAverageaverageForce(sessionManager, 414.15870689332166) // Theoretical value: 443.3153946513404, error: -6.58%
    testIntervalMaximumaverageForce(sessionManager, 430.7928303222379) // Theoretical value: 443.3153946513404, error: -2.82%
    testIntervalMinimumStrokedistance(sessionManager, 11.563547655103257) // Theoretical value: 11.637665430710003, error: -0.64%
    testIntervalAverageStrokedistance(sessionManager, 11.638694073403116) // Theoretical value: 11.637665430710003, error: 0.0088%
    testIntervalMaximumStrokedistance(sessionManager, 11.761974921369946) // Theoretical value: 11.637665430710003, error: 1.07%
    testIntervalMinimumStrokerate(sessionManager, 20.24574931223288) // Theoretical value: 20.440246924647763, error: -0.95%
    testIntervalAverageStrokerate(sessionManager, 20.439535866526136) // Theoretical value: 20.440246924647763, error: -0.0035%
    testIntervalMaximumStrokerate(sessionManager, 20.561970281902767) // Theoretical value: 20.440246924647763, error: 0.60%
    testIntervalMinimumDragfactor(sessionManager, 119.92761344981103) // Theoretical value: 120, error: -0.060%
    testIntervalAverageDragfactor(sessionManager, 120.01102692927579) // Theoretical value: 120, error: 0.0092%
    testIntervalMaximumDragfactor(sessionManager, 120.0876196874351) // Theoretical value: 120, error: 0.073%

    // Split metrics
    testSplitNumber(sessionManager, 6) // Theoretical value: 6, error: 0%
    testSplitType(sessionManager, 'distance') // Theoretical value: 'distance'
    testSplitTime(sessionManager, 25.231063311644277) // Theoretical value: 25.229961401617174, error: 0.0044%
    testSplitMovingTimeTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitMovingTimeProjectedEnd(sessionManager, 25.26486873770105) // Theoretical value: 25.229961401617174, error: 0.14%
    testSplitTimeSpentTotal(sessionManager, 25.231063311644277) // Theoretical value: 25.229961401617174, error: 0.0044%
    testSplitTimeSpentMoving(sessionManager, 25.231063311644277) // Theoretical value: 25.229961401617174, error: 0.0044%
    testSplitTimeSpentRest(sessionManager, 0) // Theoretical value: 0
    testSplitDistance(sessionManager, 100.01259488086839) // Theoretical value: 100, error: 0.013%
    testSplitDistanceToEnd(sessionManager, -0.012594880868391556) // Theoretical value: 0
    testSplitDistanceTarget(sessionManager, 100) // Theoretical value: 100, error: 0%
    testSplitDistanceProjectedEnd(sessionManager, 100) // Theoretical value: 100, error: 0%
    testSplitWorkSinceStart(sessionManager, 4722.339886324302) // Theoretical value: 4729.504859963934, error: -0.15%
    testSplitCaloriesSinceStart(sessionManager, 6.6000551677077866) // Theoretical value: 6.6067871262908895, error: -0.10%
    testSplitCaloriesTarget(sessionManager, undefined) // Theoretical value: undefined
    testSplitCaloriesToEnd(sessionManager, undefined) // Theoretical value: undefined
    testSplitNumberOfStrokes(sessionManager, 9) // Theoretical value: 9, error: 0%
    testSplitMinimumPace(sessionManager, 126.20388070244258) // Theoretical value: 126.11572743287861, error: 0.070%
    testSplitAveragePace(sessionManager, 126.13942944735443) // Theoretical value: 126.14980700808587, error: -0.0082%
    testSplitMaximumPace(sessionManager, 125.92202328327976) // Theoretical value: 126.11572743287861, error: -0.15%
    testSplitMinimumLinearVelocity(sessionManager, 3.9618433063787943) // Theoretical value: 3.964612583835829, error: -0.070%
    testSplitAverageLinearVelocity(sessionManager, 3.9638676200662544) // Theoretical value: 3.963541537308506, error: 0.0082%
    testSplitMaximumLinearVelocity(sessionManager, 3.9707112938868354) // Theoretical value: 3.964612583835829, error: 0.15%
    testSplitMinimumPower(sessionManager, 174.12071479511474) // Theoretical value: 174.48588343261864, error: -0.21%
    testSplitAveragePower(sessionManager, 174.5525825107756) // Theoretical value: 174.48588343261864, error: 0.038%
    testSplitMaximumPower(sessionManager, 175.29281859085035) // Theoretical value: 174.48588343261864, error: 0.46%
    testSplitMinimumaverageForce(sessionManager, 397.11185629602625) // Theoretical value: 443.3153946513404, error: -10.42%
    testSplitAverageaverageForce(sessionManager, 413.5550305923914) // Theoretical value: 443.3153946513404, error: -6.71%
    testSplitMaximumaverageForce(sessionManager, 427.3264680621222) // Theoretical value: 443.3153946513404, error: -3.61%
    testSplitMinimumStrokedistance(sessionManager, 11.564068218910492) // Theoretical value: 11.637665430710003, error: -0.63%
    testSplitAverageStrokedistance(sessionManager, 11.641844254310904) // Theoretical value: 11.637665430710003, error: 0.036%
    testSplitMaximumStrokedistance(sessionManager, 11.761974921369946) // Theoretical value: 11.637665430710003, error: 1.07%
    testSplitMinimumStrokerate(sessionManager, 20.245806800363066) // Theoretical value: 20.440246924647763, error: -0.95%
    testSplitAverageStrokerate(sessionManager, 20.43585380708389) // Theoretical value: 20.440246924647763, error: -0.021%
    testSplitMaximumStrokerate(sessionManager, 20.56180221369629) // Theoretical value: 20.440246924647763, error: 0.59%
    testSplitMinimumDragfactor(sessionManager, 119.9440677872023) // Theoretical value: 120, error: -0.047%
    testSplitAverageDragfactor(sessionManager, 120.01340911679264) // Theoretical value: 120, error: 0.011%
    testSplitMaximumDragfactor(sessionManager, 120.07795989991179) // Theoretical value: 120, error: 0.065%
  }, 120000)
})

/**
 * From this point on, the reference machine (Concept2 RowErg with a PM5) will be used
 */
describe('Test of the SessionManager with recorded data on a Concept2 RowErg (reference machine)', () => {
  /**
   * @description Test behaviour for the C2 RowErg in a 'Just Row' session
   */
  test('C2_RowErg_01: A full session for a Concept2 RowErg should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Concept2_RowErg)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    testSessionType(sessionManager, 'justrow')
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/Concept2_RowErg_Session_2000meters.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, true)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 590.0291217750203)
    testTotalLinearDistance(sessionManager, 2028.6230386830207)
    testTotalWork(sessionManager, 67764.71213837298)
    testTotalCalories(sessionManager, 113.70691456541644)
    testTotalCaloriesPerMinute(sessionManager, 11.54301522098261)
    testTotalCaloriesPerHour (sessionManager, 692.5809132589559)
    testTotalNumberOfStrokes(sessionManager, 205)
    testStrokeState(sessionManager, 'Recovery')
    testStrokeWork(sessionManager, 330.97072182034026)
    testStrokeCalories(sessionManager, 0.5620130656234577)
    testCycleDistance(sessionManager, 10.263032519002039)
    testCycleStrokeRate(sessionManager, 20.25908498037613)
    testCycleDuration(sessionManager, 2.961634252391889)
    testCycleLinearVelocity(sessionManager, 3.4651443510772646)
    testCyclePace(sessionManager, 144.29413304082325)
    testCyclePower(sessionManager, 116.4990962509086)
    testDriveLastStartTime (sessionManager, 587.3644945034027) // Since the last drive is witin 6 seconds, the session has not been able to pause yet
    testDriveDuration(sessionManager, 0.7333322207695119)
    testDriveLength(sessionManager, 1.1728612573401769)
    testDriveDistance(sessionManager, 2.569654538707861)
    testDriveAverageHandleForce(sessionManager, 304.5354181700774)
    testDrivePeakHandleForce(sessionManager, 444.42800986157073)
    testDrivePeakHandleForcePosition(sessionManager, 0.4383561643835616)
    testDriveHandleForceCurve(sessionManager, [32.87491114268555, 50.27003600771199, 72.61365416162329, 98.50366061785041, 126.64737716370256, 156.32304423064647, 186.55820576097636, 217.06357026356991, 247.59957609675553, 277.1887945600778, 304.8668498344579, 329.7482711240056, 351.365482835875, 368.3705376534384, 381.64259864649864, 392.7547713166362, 402.51501434688026, 411.24570863018414, 418.79009789025986, 425.57762131453995, 431.3866748795392, 435.9224339143476, 439.25714337335893, 441.1149311314359, 441.82477324084766, 441.42943769487664, 440.6333665793507, 440.56499168958703, 440.71590196156353, 441.4413828694869, 442.8535315449875, 444.12720248453974, 444.42800986157073, 443.2269514444175, 440.63205745705403, 437.0292185865273, 431.469678136246, 424.88191078508163, 417.11894519866115, 407.54965089280597, 397.8460789941719, 387.86670511870557, 377.4659846355844, 367.5434228775493, 358.94618011792073, 352.0365897726439, 345.65708455104476, 339.51081318091224, 334.44535262163885, 329.19584499774925, 323.7956562960184, 318.5797050177973, 312.82796789252143, 306.93168399980743, 301.05675287482484, 295.12236909514945, 288.5855817047793, 280.9702219030493, 273.3413053278407, 264.81523464006426, 254.64760038015206, 242.64434006701532, 229.10090615706488, 213.89250683092973, 196.86746791458523, 177.28179609101767, 156.54339402344834, 134.93056179961275, 113.06771477212645, 92.18200781093009, 71.99008452099574, 53.489905399951496, 37.45393465825695, 24.860211215214157])
    testDriveHandleVelocityCurve(sessionManager, [1.427177564149, 1.4260393784397636, 1.4250406657198316, 1.4242908936644625, 1.4240272419280908, 1.4243678885796542, 1.4254430915194678, 1.4272953074764627, 1.4300551533894756, 1.4337465084855574, 1.438338879068724, 1.4437274864928475, 1.4496389666019238, 1.4559075402813468, 1.4622204296678463, 1.4685746760226537, 1.4749917769392704, 1.4814943475351754, 1.488054824993691, 1.4947352898554598, 1.5015173040907102, 1.5084232461641875, 1.5154578789205113, 1.5225903944663004, 1.5297425510373868, 1.5368600650610387, 1.5438934795476742, 1.5508013889762513, 1.5574543392157718, 1.5639314872434187, 1.570271038872066, 1.576565470641988, 1.582945971251247, 1.5895113256310576, 1.5963080927748086, 1.60324170690593, 1.6101413685129444, 1.6169674406471384, 1.6235478744199934, 1.629782384185433, 1.6355431803306564, 1.640876901987387, 1.6458635988767418, 1.650659097839496, 1.655328257869616, 1.6599619940047632, 1.6646072962880496, 1.6692268814538838, 1.6737102019303856, 1.6780610395415276, 1.6822387799996503, 1.6862611674437502, 1.6901357242008306, 1.6938682929992281, 1.6975252692900102, 1.7012188166433186, 1.704885489686836, 1.7085024620907605, 1.7120443040083118, 1.7153905496812474, 1.7185169435486203, 1.7214299323941158, 1.7242308562292163, 1.7268593332560012, 1.7292666175319316, 1.7314912913377045, 1.7335536570579642, 1.735319071994201, 1.7366388226973375, 1.7374673223633192, 1.7377311013099386, 1.737366492784067, 1.7364754235645077, 1.735176320220722, 1.7335955609932296, 1.731858717176572, 1.7300836802468982, 1.7284195852449173, 1.7269372841363255, 1.725568340259746])
    testDriveHandlePowerCurve(sessionManager, [30.435383691394193, 46.88091785217776, 71.63684557818979, 103.42296637810064, 140.2718961494582, 180.39245720481412, 222.82960344386723, 266.27365165386993, 310.4128772685367, 354.9950277312273, 398.69142005795305, 440.1446508264943, 478.0159429909745, 511.5556558553465, 538.6389258445863, 560.4706556637254, 579.310058045702, 596.3237185529432, 611.956160985095, 625.9803383585939, 639.0121626375452, 650.7136884737696, 660.622087073704, 668.8087072009829, 674.7922800496839, 679.0228497485077, 681.5200305375163, 683.3348369205388, 686.1598580135078, 689.2494760065728, 693.1826188795906, 698.1875863856898, 703.0293658959889, 706.4233551026381, 707.5267695266308, 706.4396919149192, 703.6788240950538, 697.6724211728102, 689.8161231346246, 679.8131089947871, 666.5650521638686, 652.816441567786, 638.3756911711367, 623.0676616636708, 608.4050138833293, 595.8370168889365, 586.002675895906, 576.9800972975819, 568.242711686574, 561.2197160901001, 553.7860166699677, 546.0040413989393, 538.4429404559418, 529.8893759765226, 521.0242895354094, 512.1634128681895, 503.14984475232296, 493.04917686650975, 481.03346800506694, 468.8870919969143, 455.08946763875394, 438.35800150672895, 418.374858232923, 395.6250380547347, 369.87717180294743, 340.8743062418093, 307.32750594338796, 271.6527372435929, 234.32565198956985, 196.45145963086605, 160.1875419542489, 125.07316065947091, 92.88390613580621, 64.98918051810166, 43.09755180804936, 26.523963244948266, 14.609851902085936, 7.640381103270933, 5.777425598601712, 6.350870103713623])
    testRecoveryDuration(sessionManager, 2.258854318368435)
    testDragFactor(sessionManager, 80.80280554265215)

    // Test session metrics
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'Rowing')
    testSessionTime(sessionManager, 590.0291217750203)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, undefined)
    testSessionTimeSpentTotal(sessionManager, 590.0291217750203)
    testSessionTimeSpentMoving(sessionManager, 590.0291217750203)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 2028.6230386830207)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, undefined)
    testSessionWorkSinceStart(sessionManager, 67764.71213837298)
    testSessionCaloriesSinceStart(sessionManager, 113.70691456541644)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 205)
    testSessionMinimumPace(sessionManager, 179.51310646443144)
    testSessionAveragePace(sessionManager, 145.4260132424766)
    testSessionMaximumPace(sessionManager, 142.0209837047934)
    testSessionMinimumLinearVelocity(sessionManager, 2.7853119465629077)
    testSessionAverageLinearVelocity(sessionManager, 3.4381744287132667)
    testSessionMaximumLinearVelocity(sessionManager, 3.5206065114948526)
    testSessionMinimumPower(sessionManager, 60.50336885950153)
    testSessionAveragePower(sessionManager, 113.91655970972784)
    testSessionMaximumPower(sessionManager, 122.18307866647041)
    testSessionMinimumaverageForce(sessionManager, 270.4395717143841)
    testSessionAverageaverageForce(sessionManager, 300.74972439254583)
    testSessionMaximumaverageForce(sessionManager, 335.20024794609725)
    testSessionMinimumStrokedistance(sessionManager, 7.108709148750548)
    testSessionAverageStrokedistance(sessionManager, 9.862455798727497)
    testSessionMaximumStrokedistance(sessionManager, 10.525804249797577)
    testSessionMinimumStrokerate(sessionManager, 19.7341602979019)
    testSessionAverageStrokerate(sessionManager, 20.931274089459976)
    testSessionMaximumStrokerate(sessionManager, 23.509010327584978)
    testSessionMinimumDragfactor(sessionManager, 80.62912248450716)
    testSessionAverageDragfactor(sessionManager, 81.64505710327535)
    testSessionMaximumDragfactor(sessionManager, 86.91268374590678)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'justrow')
    testIntervalTime(sessionManager, 590.0291217750203)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined)
    testIntervalTimeSpentTotal(sessionManager, 590.0291217750203)
    testIntervalTimeSpentMoving(sessionManager, 590.0291217750203)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 2028.6230386830207)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, undefined)
    testIntervalWorkSinceStart(sessionManager, 67764.71213837298)
    testIntervalCaloriesSinceStart(sessionManager, 113.70691456541644)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 205)
    testIntervalMinimumPace(sessionManager, 179.51310646443144)
    testIntervalAveragePace(sessionManager, 145.4260132424766)
    testIntervalMaximumPace(sessionManager, 142.0209837047934)
    testIntervalMinimumLinearVelocity(sessionManager, 2.7853119465629077)
    testIntervalAverageLinearVelocity(sessionManager, 3.4381744287132667)
    testIntervalMaximumLinearVelocity(sessionManager, 3.5206065114948526)
    testIntervalMinimumPower(sessionManager, 60.50336885950153)
    testIntervalAveragePower(sessionManager, 113.91655970972784)
    testIntervalMaximumPower(sessionManager, 122.18307866647041)
    testIntervalMinimumaverageForce(sessionManager, 270.4395717143841)
    testIntervalAverageaverageForce(sessionManager, 300.74972439254583)
    testIntervalMaximumaverageForce(sessionManager, 335.20024794609725)
    testIntervalMinimumStrokedistance(sessionManager, 7.108709148750548)
    testIntervalAverageStrokedistance(sessionManager, 9.862455798727497)
    testIntervalMaximumStrokedistance(sessionManager, 10.525804249797577)
    testIntervalMinimumStrokerate(sessionManager, 19.7341602979019)
    testIntervalAverageStrokerate(sessionManager, 20.931274089459976)
    testIntervalMaximumStrokerate(sessionManager, 23.509010327584978)
    testIntervalMinimumDragfactor(sessionManager, 80.62912248450716)
    testIntervalAverageDragfactor(sessionManager, 81.64505710327535)
    testIntervalMaximumDragfactor(sessionManager, 86.91268374590678)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'justrow')
    testSplitTime(sessionManager, 590.0291217750203)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, undefined)
    testSplitTimeSpentTotal(sessionManager, 590.0291217750203)
    testSplitTimeSpentMoving(sessionManager, 590.0291217750203)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 2028.6230386830207)
    testSplitDistanceToEnd(sessionManager, undefined)
    testSplitDistanceTarget(sessionManager, undefined)
    testSplitDistanceProjectedEnd(sessionManager, undefined)
    testSplitWorkSinceStart(sessionManager, 67764.71213837298)
    testSplitCaloriesSinceStart(sessionManager, 113.70691456541644)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 205)
    testSplitMinimumPace(sessionManager, 179.51310646443144)
    testSplitAveragePace(sessionManager, 145.4260132424766)
    testSplitMaximumPace(sessionManager, 142.0209837047934)
    testSplitMinimumLinearVelocity(sessionManager, 2.7853119465629077)
    testSplitAverageLinearVelocity(sessionManager, 3.4381744287132667)
    testSplitMaximumLinearVelocity(sessionManager, 3.5206065114948526)
    testSplitMinimumPower(sessionManager, 60.50336885950153)
    testSplitAveragePower(sessionManager, 113.91655970972784)
    testSplitMaximumPower(sessionManager, 122.18307866647041)
    testSplitMinimumaverageForce(sessionManager, 270.4395717143841)
    testSplitAverageaverageForce(sessionManager, 300.74972439254583)
    testSplitMaximumaverageForce(sessionManager, 335.20024794609725)
    testSplitMinimumStrokedistance(sessionManager, 7.108709148750548)
    testSplitAverageStrokedistance(sessionManager, 9.862455798727497)
    testSplitMaximumStrokedistance(sessionManager, 10.525804249797577)
    testSplitMinimumStrokerate(sessionManager, 19.7341602979019)
    testSplitAverageStrokerate(sessionManager, 20.931274089459976)
    testSplitMaximumStrokerate(sessionManager, 23.509010327584978)
    testSplitMinimumDragfactor(sessionManager, 80.62912248450716)
    testSplitAverageDragfactor(sessionManager, 81.64505710327535)
    testSplitMaximumDragfactor(sessionManager, 86.91268374590678)
  }, 150000)

  /**
   * @description Test behaviour for the C2 RowErg in a single interval session with a Distance target
   */
  test('C2_RowErg_02: A 2000 meter session for a Concept2 RowErg should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Concept2_RowErg)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'distance',
      targetDistance: 2000,
      targetTime: 0
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'distance')
    testSessionDistanceTarget(sessionManager, 2000)
    testIntervalType(sessionManager, 'distance')
    testIntervalDistanceTarget(sessionManager, 2000)
    testSplitType(sessionManager, 'distance')
    testSplitDistanceTarget(sessionManager, 2000)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/Concept2_RowErg_Session_2000meters.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, false)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 581.8050184569771)
    testTotalLinearDistance(sessionManager, 2000.031898477679)
    testTotalWork(sessionManager, 66866.02917730079)
    testTotalCalories(sessionManager, 112.16568408789172)
    testTotalCaloriesPerMinute(sessionManager, 11.540230813226742)
    testTotalCaloriesPerHour (sessionManager, 692.4138487936043)
    testTotalNumberOfStrokes(sessionManager, 203)
    testStrokeState(sessionManager, 'Stopped')
    testStrokeWork(sessionManager, undefined)
    testStrokeCalories(sessionManager, undefined)
    testCycleDistance(sessionManager, undefined)
    testCycleStrokeRate(sessionManager, undefined)
    testCycleDuration(sessionManager, undefined)
    testCycleLinearVelocity(sessionManager, undefined)
    testCyclePace(sessionManager, Infinity)
    testCyclePower(sessionManager, undefined)
    testDriveLastStartTime (sessionManager, 581.5455238274538)
    testDriveDuration(sessionManager, undefined)
    testDriveLength(sessionManager, undefined)
    testDriveDistance(sessionManager, undefined)
    testDriveAverageHandleForce(sessionManager, undefined)
    testDrivePeakHandleForce(sessionManager, undefined)
    testDrivePeakHandleForcePosition(sessionManager, undefined)
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined)
    testDragFactor(sessionManager, 80.76518443067687)

    // Test session metrics
    testSessionType(sessionManager, 'distance')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 581.8050184569771)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, 581.7771944539166)
    testSessionTimeSpentTotal(sessionManager, 581.8050184569771)
    testSessionTimeSpentMoving(sessionManager, 581.8050184569771)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 2000.031898477679)
    testSessionDistanceToEnd(sessionManager, -0.031898477679078496) // This is a testing artifact
    testSessionDistanceTarget(sessionManager, 2000)
    testSessionDistanceProjectedEnd(sessionManager, 2000)
    testSessionWorkSinceStart(sessionManager, 66866.02917730079)
    testSessionCaloriesSinceStart(sessionManager, 112.16568408789172)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 203)
    testSessionMinimumPace(sessionManager, 179.51310646443144)
    testSessionAveragePace(sessionManager, 145.44893481444396)
    testSessionMaximumPace(sessionManager, 142.0209837047934)
    testSessionMinimumLinearVelocity(sessionManager, 2.7853119465629077)
    testSessionAverageLinearVelocity(sessionManager, 3.4376326003203355)
    testSessionMaximumLinearVelocity(sessionManager, 3.5206065114948526)
    testSessionMinimumPower(sessionManager, 60.50336885950153)
    testSessionAveragePower(sessionManager, 113.87858220632312)
    testSessionMaximumPower(sessionManager, 122.18307866647041)
    testSessionMinimumaverageForce(sessionManager, 270.4395717143841)
    testSessionAverageaverageForce(sessionManager, 300.630138233025)
    testSessionMaximumaverageForce(sessionManager, 335.20024794609725)
    testSessionMinimumStrokedistance(sessionManager, 7.108709148750548)
    testSessionAverageStrokedistance(sessionManager, 9.860193704608546)
    testSessionMaximumStrokedistance(sessionManager, 10.525804249797577)
    testSessionMinimumStrokerate(sessionManager, 19.7341602979019)
    testSessionAverageStrokerate(sessionManager, 20.933783177363143)
    testSessionMaximumStrokerate(sessionManager, 23.509010327584978)
    testSessionMinimumDragfactor(sessionManager, 80.62912248450716)
    testSessionAverageDragfactor(sessionManager, 81.65506327065621)
    testSessionMaximumDragfactor(sessionManager, 86.91268374590678)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'distance')
    testIntervalTime(sessionManager, 581.8050184569771)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, 581.7771944539166) // @ToDo find out why this deviates from the session projection
    testIntervalTimeSpentTotal(sessionManager, 581.8050184569771)
    testIntervalTimeSpentMoving(sessionManager, 581.8050184569771)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 2000.031898477679)
    testIntervalDistanceToEnd(sessionManager, -0.031898477679078496) // This is a testing artifact
    testIntervalDistanceTarget(sessionManager, 2000)
    testIntervalDistanceProjectedEnd(sessionManager, 2000)
    testIntervalWorkSinceStart(sessionManager, 66866.02917730079)
    testIntervalCaloriesSinceStart(sessionManager, 112.16568408789172)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 203)
    testIntervalMinimumPace(sessionManager, 179.51310646443144)
    testIntervalAveragePace(sessionManager, 145.44893481444396)
    testIntervalMaximumPace(sessionManager, 142.0209837047934)
    testIntervalMinimumLinearVelocity(sessionManager, 2.7853119465629077)
    testIntervalAverageLinearVelocity(sessionManager, 3.4376326003203355)
    testIntervalMaximumLinearVelocity(sessionManager, 3.5206065114948526)
    testIntervalMinimumPower(sessionManager, 60.50336885950153)
    testIntervalAveragePower(sessionManager, 113.87858220632312)
    testIntervalMaximumPower(sessionManager, 122.18307866647041)
    testIntervalMinimumaverageForce(sessionManager, 270.4395717143841)
    testIntervalAverageaverageForce(sessionManager, 300.630138233025)
    testIntervalMaximumaverageForce(sessionManager, 335.20024794609725)
    testIntervalMinimumStrokedistance(sessionManager, 7.108709148750548)
    testIntervalAverageStrokedistance(sessionManager, 9.860193704608546)
    testIntervalMaximumStrokedistance(sessionManager, 10.525804249797577)
    testIntervalMinimumStrokerate(sessionManager, 19.7341602979019)
    testIntervalAverageStrokerate(sessionManager, 20.933783177363143)
    testIntervalMaximumStrokerate(sessionManager, 23.509010327584978)
    testIntervalMinimumDragfactor(sessionManager, 80.62912248450716)
    testIntervalAverageDragfactor(sessionManager, 81.65506327065621)
    testIntervalMaximumDragfactor(sessionManager, 86.91268374590678)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'distance')
    testSplitTime(sessionManager, 581.8050184569771)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, 581.7771944539166) // @ToDo find out why this deviates from the session projection
    testSplitTimeSpentTotal(sessionManager, 581.8050184569771)
    testSplitTimeSpentMoving(sessionManager, 581.8050184569771)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 2000.031898477679)
    testSplitDistanceToEnd(sessionManager, -0.031898477679078496) // This is a testing artifact
    testSplitDistanceTarget(sessionManager, 2000)
    testSplitDistanceProjectedEnd(sessionManager, 2000)
    testSplitWorkSinceStart(sessionManager, 66866.02917730079)
    testSplitCaloriesSinceStart(sessionManager, 112.16568408789172)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 203)
    testSplitMinimumPace(sessionManager, 179.51310646443144)
    testSplitAveragePace(sessionManager, 145.44893481444396)
    testSplitMaximumPace(sessionManager, 142.0209837047934)
    testSplitMinimumLinearVelocity(sessionManager, 2.7853119465629077)
    testSplitAverageLinearVelocity(sessionManager, 3.4376326003203355)
    testSplitMaximumLinearVelocity(sessionManager, 3.5206065114948526)
    testSplitMinimumPower(sessionManager, 60.50336885950153)
    testSplitAveragePower(sessionManager, 113.87858220632312)
    testSplitMaximumPower(sessionManager, 122.18307866647041)
    testSplitMinimumaverageForce(sessionManager, 270.4395717143841)
    testSplitAverageaverageForce(sessionManager, 300.630138233025)
    testSplitMaximumaverageForce(sessionManager, 335.20024794609725)
    testSplitMinimumStrokedistance(sessionManager, 7.108709148750548)
    testSplitAverageStrokedistance(sessionManager, 9.860193704608546)
    testSplitMaximumStrokedistance(sessionManager, 10.525804249797577)
    testSplitMinimumStrokerate(sessionManager, 19.7341602979019)
    testSplitAverageStrokerate(sessionManager, 20.933783177363143)
    testSplitMaximumStrokerate(sessionManager, 23.509010327584978)
    testSplitMinimumDragfactor(sessionManager, 80.62912248450716)
    testSplitAverageDragfactor(sessionManager, 81.65506327065621)
    testSplitMaximumDragfactor(sessionManager, 86.91268374590678)
  }, 150000)

  /**
   * @description Test behaviour for the C2 RowErg in a single interval session with a Time target
   * This also tests the repeated updating of the workout plan
   */
  test('C2_RowErg_03: A 580 seconds session for a Concept2 RowErg should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Concept2_RowErg)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'distance',
      targetDistance: 2000,
      targetTime: 0
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'distance')
    testSessionDistanceTarget(sessionManager, 2000)
    testIntervalType(sessionManager, 'distance')
    testIntervalDistanceTarget(sessionManager, 2000)
    testSplitType(sessionManager, 'distance')
    testSplitDistanceTarget(sessionManager, 2000)

    // Let's reset that workout plan
    intervalSettings[0] = {
      type: 'time',
      targetDistance: 0,
      targetTime: 580
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'time')
    testSessionMovingTimeTarget(sessionManager, 580)
    testIntervalType(sessionManager, 'time')
    testIntervalMovingTimeTarget(sessionManager, 580)
    testSplitType(sessionManager, 'time')
    testSplitMovingTimeTarget(sessionManager, 580)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/Concept2_RowErg_Session_2000meters.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, false)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 580.0003328793508)
    testTotalLinearDistance(sessionManager, 1993.9945473329226)
    testTotalWork(sessionManager, 66756.55848949579)
    testTotalCalories(sessionManager, 111.91103582517998)
    testTotalCaloriesPerMinute(sessionManager, 11.539885740898043)
    testTotalCaloriesPerHour (sessionManager, 692.393144453882)
    testTotalNumberOfStrokes(sessionManager, 202)
    testStrokeState(sessionManager, 'Stopped')
    testStrokeWork(sessionManager, undefined)
    testStrokeCalories(sessionManager, undefined)
    testCycleDistance(sessionManager, undefined)
    testCycleStrokeRate(sessionManager, undefined)
    testCycleDuration(sessionManager, undefined)
    testCycleLinearVelocity(sessionManager, undefined)
    testCyclePace(sessionManager, Infinity)
    testCyclePower(sessionManager, undefined)
    testDriveLastStartTime (sessionManager, 578.6819961060266)
    testDriveDuration(sessionManager, undefined)
    testDriveLength(sessionManager, undefined)
    testDriveDistance(sessionManager, undefined)
    testDriveAverageHandleForce(sessionManager, undefined)
    testDrivePeakHandleForce(sessionManager, undefined)
    testDrivePeakHandleForcePosition(sessionManager, undefined)
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined)
    testDragFactor(sessionManager, 80.80707265108249)

    // Test session metrics
    testSessionType(sessionManager, 'time')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 580.0003328793508)
    testSessionMovingTimeTarget(sessionManager, 580)
    testSessionMovingTimeToEnd(sessionManager, -0.00033287935082171316) // This is a testing artifact
    testSessionMovingTimeProjectedEnd(sessionManager, 580)
    testSessionTimeSpentTotal(sessionManager, 580.0003328793508)
    testSessionTimeSpentMoving(sessionManager, 580.0003328793508)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 1993.9945473329226)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, 1993.865636875282)
    testSessionWorkSinceStart(sessionManager, 66756.55848949579)
    testSessionCaloriesSinceStart(sessionManager, 111.91103582517998)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 202)
    testSessionMinimumPace(sessionManager, 179.51310646443144)
    testSessionAveragePace(sessionManager, 145.4367900993343)
    testSessionMaximumPace(sessionManager, 142.0209837047934)
    testSessionMinimumLinearVelocity(sessionManager, 2.7853119465629077)
    testSessionAverageLinearVelocity(sessionManager, 3.4379196602076862)
    testSessionMaximumLinearVelocity(sessionManager, 3.5206065114948526)
    testSessionMinimumPower(sessionManager, 60.50336885950153)
    testSessionAveragePower(sessionManager, 113.86904086231016)
    testSessionMaximumPower(sessionManager, 122.18307866647041)
    testSessionMinimumaverageForce(sessionManager, 270.4395717143841)
    testSessionAverageaverageForce(sessionManager, 300.61452145357646)
    testSessionMaximumaverageForce(sessionManager, 335.20024794609725)
    testSessionMinimumStrokedistance(sessionManager, 7.108709148750548)
    testSessionAverageStrokedistance(sessionManager, 9.85995364650274)
    testSessionMaximumStrokedistance(sessionManager, 10.525804249797577)
    testSessionMinimumStrokerate(sessionManager, 19.7341602979019)
    testSessionAverageStrokerate(sessionManager, 20.93373264262131)
    testSessionMaximumStrokerate(sessionManager, 23.509010327584978)
    testSessionMinimumDragfactor(sessionManager, 80.62912248450716)
    testSessionAverageDragfactor(sessionManager, 81.65726594105222)
    testSessionMaximumDragfactor(sessionManager, 86.91268374590678)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'time')
    testIntervalTime(sessionManager, 580.0003328793508)
    testIntervalMovingTimeTarget(sessionManager, 580)
    testIntervalMovingTimeToEnd(sessionManager, -0.00033287935082171316)
    testIntervalMovingTimeProjectedEnd(sessionManager, 580)
    testIntervalTimeSpentTotal(sessionManager, 580.0003328793508)
    testIntervalTimeSpentMoving(sessionManager, 580.0003328793508)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 1993.9945473329226)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, 1993.865636875282)
    testIntervalWorkSinceStart(sessionManager, 66756.55848949579)
    testIntervalCaloriesSinceStart(sessionManager, 111.91103582517998)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 202)
    testIntervalMinimumPace(sessionManager, 179.51310646443144)
    testIntervalAveragePace(sessionManager, 145.4367900993343)
    testIntervalMaximumPace(sessionManager, 142.0209837047934)
    testIntervalMinimumLinearVelocity(sessionManager, 2.7853119465629077)
    testIntervalAverageLinearVelocity(sessionManager, 3.4379196602076862)
    testIntervalMaximumLinearVelocity(sessionManager, 3.5206065114948526)
    testIntervalMinimumPower(sessionManager, 60.50336885950153)
    testIntervalAveragePower(sessionManager, 113.86904086231016)
    testIntervalMaximumPower(sessionManager, 122.18307866647041)
    testIntervalMinimumaverageForce(sessionManager, 270.4395717143841)
    testIntervalAverageaverageForce(sessionManager, 300.61452145357646)
    testIntervalMaximumaverageForce(sessionManager, 335.20024794609725)
    testIntervalMinimumStrokedistance(sessionManager, 7.108709148750548)
    testIntervalAverageStrokedistance(sessionManager, 9.85995364650274)
    testIntervalMaximumStrokedistance(sessionManager, 10.525804249797577)
    testIntervalMinimumStrokerate(sessionManager, 19.7341602979019)
    testIntervalAverageStrokerate(sessionManager, 20.93373264262131)
    testIntervalMaximumStrokerate(sessionManager, 23.509010327584978)
    testIntervalMinimumDragfactor(sessionManager, 80.62912248450716)
    testIntervalAverageDragfactor(sessionManager, 81.65726594105222)
    testIntervalMaximumDragfactor(sessionManager, 86.91268374590678)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'time')
    testSplitTime(sessionManager, 580.0003328793508)
    testSplitMovingTimeTarget(sessionManager, 580)
    testSplitMovingTimeToEnd(sessionManager, -0.00033287935082171316)
    testSplitMovingTimeProjectedEnd(sessionManager, 580)
    testSplitTimeSpentTotal(sessionManager, 580.0003328793508)
    testSplitTimeSpentMoving(sessionManager, 580.0003328793508)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 1993.9945473329226)
    testSplitDistanceToEnd(sessionManager, undefined)
    testSplitDistanceTarget(sessionManager, undefined)
    testSplitDistanceProjectedEnd(sessionManager, 1993.865636875282)
    testSplitWorkSinceStart(sessionManager, 66756.55848949579)
    testSplitCaloriesSinceStart(sessionManager, 111.91103582517998)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 202)
    testSplitMinimumPace(sessionManager, 179.51310646443144)
    testSplitAveragePace(sessionManager, 145.4367900993343)
    testSplitMaximumPace(sessionManager, 142.0209837047934)
    testSplitMinimumLinearVelocity(sessionManager, 2.7853119465629077)
    testSplitAverageLinearVelocity(sessionManager, 3.4379196602076862)
    testSplitMaximumLinearVelocity(sessionManager, 3.5206065114948526)
    testSplitMinimumPower(sessionManager, 60.50336885950153)
    testSplitAveragePower(sessionManager, 113.86904086231016)
    testSplitMaximumPower(sessionManager, 122.18307866647041)
    testSplitMinimumaverageForce(sessionManager, 270.4395717143841)
    testSplitAverageaverageForce(sessionManager, 300.61452145357646)
    testSplitMaximumaverageForce(sessionManager, 335.20024794609725)
    testSplitMinimumStrokedistance(sessionManager, 7.108709148750548)
    testSplitAverageStrokedistance(sessionManager, 9.85995364650274)
    testSplitMaximumStrokedistance(sessionManager, 10.525804249797577)
    testSplitMinimumStrokerate(sessionManager, 19.7341602979019)
    testSplitAverageStrokerate(sessionManager, 20.93373264262131)
    testSplitMaximumStrokerate(sessionManager, 23.509010327584978)
    testSplitMinimumDragfactor(sessionManager, 80.62912248450716)
    testSplitAverageDragfactor(sessionManager, 81.65726594105222)
    testSplitMaximumDragfactor(sessionManager, 86.91268374590678)
  }, 150000)

  /**
   * @description Test behaviour for the C2 RowErg in a single interval session with a Calorie target
   */
  test('C2_RowErg_04: A 100 calories session for a Concept2 RowErg should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Concept2_RowErg)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'calories',
      targetCalories: 100
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'calories')
    testSessionCaloriesTarget(sessionManager, 100)
    testIntervalType(sessionManager, 'calories')
    testIntervalCaloriesTarget(sessionManager, 100)
    testSplitType(sessionManager, 'calories')
    testSplitCaloriesTarget(sessionManager, 100)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/Concept2_RowErg_Session_2000meters.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, false)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 518.8692513421349)
    testTotalLinearDistance(sessionManager, 1781.547347008411)
    testTotalWork(sessionManager, 59599.469953371)
    testTotalCalories(sessionManager, 100.00050423410266)
    testTotalCaloriesPerMinute(sessionManager, 11.518310302533763)
    testTotalCaloriesPerHour (sessionManager, 691.0986181520258)
    testTotalNumberOfStrokes(sessionManager, 181)
    testStrokeState(sessionManager, 'Stopped')
    testStrokeWork(sessionManager, undefined)
    testStrokeCalories(sessionManager, undefined)
    testCycleDistance(sessionManager, undefined)
    testCycleStrokeRate(sessionManager, undefined)
    testCycleDuration(sessionManager, undefined)
    testCycleLinearVelocity(sessionManager, undefined)
    testCyclePace(sessionManager, Infinity)
    testCyclePower(sessionManager, undefined)
    testDriveLastStartTime (sessionManager, 517.9801881932922)
    testDriveDuration(sessionManager, undefined)
    testDriveLength(sessionManager, undefined)
    testDriveDistance(sessionManager, undefined)
    testDriveAverageHandleForce(sessionManager, undefined)
    testDrivePeakHandleForce(sessionManager, undefined)
    testDrivePeakHandleForcePosition(sessionManager, undefined)
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined)
    testDragFactor(sessionManager, 80.78152332814142)

    // Test session metrics
    testSessionType(sessionManager, 'calories')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 518.8692513421349)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, 518.7033740352476)
    testSessionTimeSpentTotal(sessionManager, 518.8692513421349)
    testSessionTimeSpentMoving(sessionManager, 518.8692513421349)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 1781.547347008411)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, 1780.9074433359337)
    testSessionWorkSinceStart(sessionManager, 59599.469953371)
    testSessionCaloriesSinceStart(sessionManager, 100.00050423410266)
    testSessionCaloriesTarget(sessionManager, 100)
    testSessionCaloriesToEnd(sessionManager, -0.0005042341026637587)
    testSessionNumberOfStrokes(sessionManager, 181)
    testSessionMinimumPace(sessionManager, 179.51310646443144)
    testSessionAveragePace(sessionManager, 145.62320002705079)
    testSessionMaximumPace(sessionManager, 143.12361465040104)
    testSessionMinimumLinearVelocity(sessionManager, 2.7853119465629077)
    testSessionAverageLinearVelocity(sessionManager, 3.433518834273115)
    testSessionMaximumLinearVelocity(sessionManager, 3.4934835961299484)
    testSessionMinimumPower(sessionManager, 60.50336885950153)
    testSessionAveragePower(sessionManager, 113.4578663636835)
    testSessionMaximumPower(sessionManager, 119.38099133254963)
    testSessionMinimumaverageForce(sessionManager, 270.4395717143841)
    testSessionAverageaverageForce(sessionManager, 299.43839595541004)
    testSessionMaximumaverageForce(sessionManager, 335.20024794609725)
    testSessionMinimumStrokedistance(sessionManager, 7.108709148750548)
    testSessionAverageStrokedistance(sessionManager, 9.838869246199303)
    testSessionMaximumStrokedistance(sessionManager, 10.525804249797577)
    testSessionMinimumStrokerate(sessionManager, 19.7341602979019)
    testSessionAverageStrokerate(sessionManager, 20.9536719800635)
    testSessionMaximumStrokerate(sessionManager, 23.509010327584978)
    testSessionMinimumDragfactor(sessionManager, 80.62912248450716)
    testSessionAverageDragfactor(sessionManager, 81.7519824912403)
    testSessionMaximumDragfactor(sessionManager, 86.91268374590678)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'calories')
    testIntervalTime(sessionManager, 518.8692513421349)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, 518.7033740352476)
    testIntervalTimeSpentTotal(sessionManager, 518.8692513421349)
    testIntervalTimeSpentMoving(sessionManager, 518.8692513421349)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 1781.547347008411)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, 1780.9074433359337)
    testIntervalWorkSinceStart(sessionManager, 59599.469953371)
    testIntervalCaloriesSinceStart(sessionManager, 100.00050423410266)
    testIntervalCaloriesTarget(sessionManager, 100)
    testIntervalCaloriesToEnd(sessionManager, -0.0005042341026637587)
    testIntervalNumberOfStrokes(sessionManager, 181)
    testIntervalMinimumPace(sessionManager, 179.51310646443144)
    testIntervalAveragePace(sessionManager, 145.62320002705079)
    testIntervalMaximumPace(sessionManager, 143.12361465040104)
    testIntervalMinimumLinearVelocity(sessionManager, 2.7853119465629077)
    testIntervalAverageLinearVelocity(sessionManager, 3.433518834273115)
    testIntervalMaximumLinearVelocity(sessionManager, 3.4934835961299484)
    testIntervalMinimumPower(sessionManager, 60.50336885950153)
    testIntervalAveragePower(sessionManager, 113.4578663636835)
    testIntervalMaximumPower(sessionManager, 119.38099133254963)
    testIntervalMinimumaverageForce(sessionManager, 270.4395717143841)
    testIntervalAverageaverageForce(sessionManager, 299.43839595541004)
    testIntervalMaximumaverageForce(sessionManager, 335.20024794609725)
    testIntervalMinimumStrokedistance(sessionManager, 7.108709148750548)
    testIntervalAverageStrokedistance(sessionManager, 9.838869246199303)
    testIntervalMaximumStrokedistance(sessionManager, 10.525804249797577)
    testIntervalMinimumStrokerate(sessionManager, 19.7341602979019)
    testIntervalAverageStrokerate(sessionManager, 20.9536719800635)
    testIntervalMaximumStrokerate(sessionManager, 23.509010327584978)
    testIntervalMinimumDragfactor(sessionManager, 80.62912248450716)
    testIntervalAverageDragfactor(sessionManager, 81.7519824912403)
    testIntervalMaximumDragfactor(sessionManager, 86.91268374590678)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'calories')
    testSplitTime(sessionManager, 518.8692513421349)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, 518.7033740352476)
    testSplitTimeSpentTotal(sessionManager, 518.8692513421349)
    testSplitTimeSpentMoving(sessionManager, 518.8692513421349)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 1781.547347008411)
    testSplitDistanceToEnd(sessionManager, undefined)
    testSplitDistanceTarget(sessionManager, undefined)
    testSplitDistanceProjectedEnd(sessionManager, 1780.9074433359337)
    testSplitWorkSinceStart(sessionManager, 59599.469953371)
    testSplitCaloriesSinceStart(sessionManager, 100.00050423410266)
    testSplitCaloriesTarget(sessionManager, 100)
    testSplitCaloriesToEnd(sessionManager, -0.0005042341026637587)
    testSplitNumberOfStrokes(sessionManager, 181)
    testSplitMinimumPace(sessionManager, 179.51310646443144)
    testSplitAveragePace(sessionManager, 145.62320002705079)
    testSplitMaximumPace(sessionManager, 143.12361465040104)
    testSplitMinimumLinearVelocity(sessionManager, 2.7853119465629077)
    testSplitAverageLinearVelocity(sessionManager, 3.433518834273115)
    testSplitMaximumLinearVelocity(sessionManager, 3.4934835961299484)
    testSplitMinimumPower(sessionManager, 60.50336885950153)
    testSplitAveragePower(sessionManager, 113.4578663636835)
    testSplitMaximumPower(sessionManager, 119.38099133254963)
    testSplitMinimumaverageForce(sessionManager, 270.4395717143841)
    testSplitAverageaverageForce(sessionManager, 299.43839595541004)
    testSplitMaximumaverageForce(sessionManager, 335.20024794609725)
    testSplitMinimumStrokedistance(sessionManager, 7.108709148750548)
    testSplitAverageStrokedistance(sessionManager, 9.838869246199303)
    testSplitMaximumStrokedistance(sessionManager, 10.525804249797577)
    testSplitMinimumStrokerate(sessionManager, 19.7341602979019)
    testSplitAverageStrokerate(sessionManager, 20.9536719800635)
    testSplitMaximumStrokerate(sessionManager, 23.509010327584978)
    testSplitMinimumDragfactor(sessionManager, 80.62912248450716)
    testSplitAverageDragfactor(sessionManager, 81.7519824912403)
    testSplitMaximumDragfactor(sessionManager, 86.91268374590678)
  }, 150000)
})

/**
 * @desciption Tests based on a Conept2 Model C
 */
describe('Test of the SessionManager with recorded data on a Concept2 Model C', () => {
  /**
   * @description Test behaviour for the C2 Model C in a 'Just Row' session
   * As a side test, this tests the SessionManager's watchdog functionality by suddenly stopping sending data
   */
  test('C2_ModelC_01: A full session for a Concept2 Model C should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Concept2_Model_C)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    testSessionType(sessionManager, 'justrow')
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/Concept2_Model_C.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, true) // As data has stopped abrubtly and the last drive is 4 sec ago, SessionManager's watchdog hasn't been triggered yet
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 181.45985005705145)
    testTotalLinearDistance(sessionManager, 552.6630398605455)
    testTotalWork(sessionManager, 19895.337975459785)
    testTotalCalories(sessionManager, 34.06959510043027)
    testTotalCaloriesPerMinute(sessionManager, 12.107743356249625)
    testTotalCaloriesPerHour (sessionManager, 726.4646013749774)
    testTotalNumberOfStrokes(sessionManager, 80)
    testStrokeState(sessionManager, 'Drive')
    testStrokeWork(sessionManager, 7.180056846143998)
    testStrokeCalories(sessionManager, 0.3082445976649235)
    testCycleDistance(sessionManager, 3.581957014829335)
    testCycleStrokeRate(sessionManager, 18.426802854424935)
    testCycleDuration(sessionManager, 3.256126441141788)
    testCycleLinearVelocity(sessionManager, 1.084382074781499)
    testCyclePace(sessionManager, 461.09209256409844)
    testCyclePower(sessionManager, 3.727719024237757)
    testDriveLastStartTime (sessionManager, 178.63812924714787)
    testDriveDuration(sessionManager, 1.016137500658317)
    testDriveLength(sessionManager, 0.46914450293606563)
    testDriveDistance(sessionManager, 1.1816765409746068)
    testDriveAverageHandleForce(sessionManager, 269.1653919252215)
    testDrivePeakHandleForce(sessionManager, 563.7241837354503)
    testDrivePeakHandleForcePosition(sessionManager, 0.5)
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [0.5312922239199319, 0.5995129578507866, 0.5890141955521007, 0.5884344700586175, 0.5875229974572136, 0.5848586215568955, 0.5850906362883588, 0.5134926447759062, 0.41976860447915665, 0.3554604279754976, 0.5248760814070419, 0.5330196172396426, 0.5839097337041402, 0.5282356808103031, 0.45792495682040313, 0.4395140633544542])
    testDriveHandlePowerCurve(sessionManager, [19.897589622416845, 60.43573013353122, 0, 0, 0, 0, 0, 0, 5.291980880915219, 46.728202331769715])
    testRecoveryDuration(sessionManager, 1.851492110833135)
    testDragFactor(sessionManager, 122.77730154762885)

    // Test session metrics
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'Rowing')
    testSessionTime(sessionManager, 181.45985005705145)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, undefined)
    testSessionTimeSpentTotal(sessionManager, 181.45985005705145)
    testSessionTimeSpentMoving(sessionManager, 181.45985005705145)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 552.6630398605455)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, undefined)
    testSessionWorkSinceStart(sessionManager, 19895.337975459785)
    testSessionCaloriesSinceStart(sessionManager, 34.06959510043027)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 80)
    testSessionMinimumPace(sessionManager, 461.09209256409844)
    testSessionAveragePace(sessionManager, 164.1686135758595)
    testSessionMaximumPace(sessionManager, 140.4312187602682)
    testSessionMinimumLinearVelocity(sessionManager, 1.084382074781499)
    testSessionAverageLinearVelocity(sessionManager, 3.045649159782656)
    testSessionMaximumLinearVelocity(sessionManager, 3.560461871754855)
    testSessionMinimumPower(sessionManager, 3.727719024237757)
    testSessionAveragePower(sessionManager, 87.37852841814781)
    testSessionMaximumPower(sessionManager, 126.62719884246735)
    testSessionMinimumaverageForce(sessionManager, 29.04075171691927)
    testSessionAverageaverageForce(sessionManager, 341.0096240620165)
    testSessionMaximumaverageForce(sessionManager, 748.9837559391541)
    testSessionMinimumStrokedistance(sessionManager, 2.584917433382013)
    testSessionAverageStrokedistance(sessionManager, 6.96177329983749)
    testSessionMaximumStrokedistance(sessionManager, 13.038763066795095)
    testSessionMinimumStrokerate(sessionManager, 15.784767652155383)
    testSessionAverageStrokerate(sessionManager, 29.476932080160093)
    testSessionMaximumStrokerate(sessionManager, 44.755446225109196)
    testSessionMinimumDragfactor(sessionManager, 122.3086022436284)
    testSessionAverageDragfactor(sessionManager, 123.74770066645878)
    testSessionMaximumDragfactor(sessionManager, 125.07091180411764)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'justrow')
    testIntervalTime(sessionManager, 181.45985005705145)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined)
    testIntervalTimeSpentTotal(sessionManager, 181.45985005705145)
    testIntervalTimeSpentMoving(sessionManager, 181.45985005705145)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 552.6630398605455)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, undefined)
    testIntervalWorkSinceStart(sessionManager, 19895.337975459785)
    testIntervalCaloriesSinceStart(sessionManager, 34.06959510043027)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 80)
    testIntervalMinimumPace(sessionManager, 461.09209256409844)
    testIntervalAveragePace(sessionManager, 164.1686135758595)
    testIntervalMaximumPace(sessionManager, 140.4312187602682)
    testIntervalMinimumLinearVelocity(sessionManager, 1.084382074781499)
    testIntervalAverageLinearVelocity(sessionManager, 3.045649159782656)
    testIntervalMaximumLinearVelocity(sessionManager, 3.560461871754855)
    testIntervalMinimumPower(sessionManager, 3.727719024237757)
    testIntervalAveragePower(sessionManager, 87.37852841814781)
    testIntervalMaximumPower(sessionManager, 126.62719884246735)
    testIntervalMinimumaverageForce(sessionManager, 29.04075171691927)
    testIntervalAverageaverageForce(sessionManager, 341.0096240620165)
    testIntervalMaximumaverageForce(sessionManager, 748.9837559391541)
    testIntervalMinimumStrokedistance(sessionManager, 2.584917433382013)
    testIntervalAverageStrokedistance(sessionManager, 6.96177329983749)
    testIntervalMaximumStrokedistance(sessionManager, 13.038763066795095)
    testIntervalMinimumStrokerate(sessionManager, 15.784767652155383)
    testIntervalAverageStrokerate(sessionManager, 29.476932080160093)
    testIntervalMaximumStrokerate(sessionManager, 44.755446225109196)
    testIntervalMinimumDragfactor(sessionManager, 122.3086022436284)
    testIntervalAverageDragfactor(sessionManager, 123.74770066645878)
    testIntervalMaximumDragfactor(sessionManager, 125.07091180411764)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'justrow')
    testSplitTime(sessionManager, 181.45985005705145)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, undefined)
    testSplitTimeSpentTotal(sessionManager, 181.45985005705145)
    testSplitTimeSpentMoving(sessionManager, 181.45985005705145)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 552.6630398605455)
    testSplitDistanceToEnd(sessionManager, undefined)
    testSplitDistanceTarget(sessionManager, undefined)
    testSplitDistanceProjectedEnd(sessionManager, undefined)
    testSplitWorkSinceStart(sessionManager, 19895.337975459785)
    testSplitCaloriesSinceStart(sessionManager, 34.06959510043027)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 80)
    testSplitMinimumPace(sessionManager, 461.09209256409844)
    testSplitAveragePace(sessionManager, 164.1686135758595)
    testSplitMaximumPace(sessionManager, 140.4312187602682)
    testSplitMinimumLinearVelocity(sessionManager, 1.084382074781499)
    testSplitAverageLinearVelocity(sessionManager, 3.045649159782656)
    testSplitMaximumLinearVelocity(sessionManager, 3.560461871754855)
    testSplitMinimumPower(sessionManager, 3.727719024237757)
    testSplitAveragePower(sessionManager, 87.37852841814781)
    testSplitMaximumPower(sessionManager, 126.62719884246735)
    testSplitMinimumaverageForce(sessionManager, 29.04075171691927)
    testSplitAverageaverageForce(sessionManager, 341.0096240620165)
    testSplitMaximumaverageForce(sessionManager, 748.9837559391541)
    testSplitMinimumStrokedistance(sessionManager, 2.584917433382013)
    testSplitAverageStrokedistance(sessionManager, 6.96177329983749)
    testSplitMaximumStrokedistance(sessionManager, 13.038763066795095)
    testSplitMinimumStrokerate(sessionManager, 15.784767652155383)
    testSplitAverageStrokerate(sessionManager, 29.476932080160093)
    testSplitMaximumStrokerate(sessionManager, 44.755446225109196)
    testSplitMinimumDragfactor(sessionManager, 122.3086022436284)
    testSplitAverageDragfactor(sessionManager, 123.74770066645878)
    testSplitMaximumDragfactor(sessionManager, 125.07091180411764)
  }, 90000)

  /**
   * @description Test behaviour for the C2 Model C in a single interval session with a Distance target
   */
  test('C2_ModelC_02: A 500 meter session for a Concept2 Model C should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Concept2_Model_C)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'distance',
      targetDistance: 500,
      targetTime: 0
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'distance')
    testSessionDistanceTarget(sessionManager, 500)
    testIntervalType(sessionManager, 'distance')
    testIntervalDistanceTarget(sessionManager, 500)
    testSplitType(sessionManager, 'distance')
    testSplitDistanceTarget(sessionManager, 500)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/Concept2_Model_C.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, false)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 156.708771194275)
    testTotalLinearDistance(sessionManager, 500.0369450553675)
    testTotalWork(sessionManager, 18781.733722912126)
    testTotalCalories(sessionManager, 30.94642971658208)
    testTotalCaloriesPerMinute(sessionManager, 12.12233861892857)
    testTotalCaloriesPerHour (sessionManager, 727.3403171357143)
    testTotalNumberOfStrokes(sessionManager, 71)
    testStrokeState(sessionManager, 'Stopped')
    testStrokeWork(sessionManager, undefined)
    testStrokeCalories(sessionManager, undefined)
    testCycleDistance(sessionManager, undefined)
    testCycleStrokeRate(sessionManager, undefined)
    testCycleDuration(sessionManager, undefined)
    testCycleLinearVelocity(sessionManager, undefined)
    testCyclePace(sessionManager, Infinity)
    testCyclePower(sessionManager, undefined)
    testDriveLastStartTime (sessionManager, 155.29916317695142)
    testDriveDuration(sessionManager, undefined)
    testDriveLength(sessionManager, undefined)
    testDriveDistance(sessionManager, undefined)
    testDriveAverageHandleForce(sessionManager, undefined)
    testDrivePeakHandleForce(sessionManager, undefined)
    testDrivePeakHandleForcePosition(sessionManager, undefined)
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined)
    testDragFactor(sessionManager, 123.38191823443186)

    // Test session metrics
    testSessionType(sessionManager, 'distance')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 156.708771194275)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, 156.76842075618177)
    testSessionTimeSpentTotal(sessionManager, 156.708771194275)
    testSessionTimeSpentMoving(sessionManager, 156.708771194275)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 500.0369450553675)
    testSessionDistanceToEnd(sessionManager, -0.03694505536748238) // This is a testing artifact
    testSessionDistanceTarget(sessionManager, 500)
    testSessionDistanceProjectedEnd(sessionManager, 500)
    testSessionWorkSinceStart(sessionManager, 18781.733722912126)
    testSessionCaloriesSinceStart(sessionManager, 30.94642971658208)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 71)
    testSessionMinimumPace(sessionManager, 183.53252963862406)
    testSessionAveragePace(sessionManager, 156.69719282134554)
    testSessionMaximumPace(sessionManager, 140.4312187602682)
    testSessionMinimumLinearVelocity(sessionManager, 2.724312692602783)
    testSessionAverageLinearVelocity(sessionManager, 3.1908676281780153)
    testSessionMaximumLinearVelocity(sessionManager, 3.560461871754855)
    testSessionMinimumPower(sessionManager, 56.61465859140309)
    testSessionAveragePower(sessionManager, 90.73225315812715)
    testSessionMaximumPower(sessionManager, 126.62719884246735)
    testSessionMinimumaverageForce(sessionManager, 29.04075171691927)
    testSessionAverageaverageForce(sessionManager, 346.8902100736305)
    testSessionMaximumaverageForce(sessionManager, 748.9837559391541)
    testSessionMinimumStrokedistance(sessionManager, 3.8837304424236425)
    testSessionAverageStrokedistance(sessionManager, 7.001898389632968)
    testSessionMaximumStrokedistance(sessionManager, 12.318230467107632)
    testSessionMinimumStrokerate(sessionManager, 15.784767652155383)
    testSessionAverageStrokerate(sessionManager, 29.909043378508542)
    testSessionMaximumStrokerate(sessionManager, 44.755446225109196)
    testSessionMinimumDragfactor(sessionManager, 122.3086022436284)
    testSessionAverageDragfactor(sessionManager, 123.79979339208984)
    testSessionMaximumDragfactor(sessionManager, 125.07091180411764)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'distance')
    testIntervalTime(sessionManager, 156.708771194275)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, 156.76842075618177)
    testIntervalTimeSpentTotal(sessionManager, 156.708771194275)
    testIntervalTimeSpentMoving(sessionManager, 156.708771194275)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 500.0369450553675)
    testIntervalDistanceToEnd(sessionManager, -0.03694505536748238) // This is a testing artifact
    testIntervalDistanceTarget(sessionManager, 500)
    testIntervalDistanceProjectedEnd(sessionManager, 500)
    testIntervalWorkSinceStart(sessionManager, 18781.733722912126)
    testIntervalCaloriesSinceStart(sessionManager, 30.94642971658208)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 71)
    testIntervalMinimumPace(sessionManager, 183.53252963862406)
    testIntervalAveragePace(sessionManager, 156.69719282134554)
    testIntervalMaximumPace(sessionManager, 140.4312187602682)
    testIntervalMinimumLinearVelocity(sessionManager, 2.724312692602783)
    testIntervalAverageLinearVelocity(sessionManager, 3.1908676281780153)
    testIntervalMaximumLinearVelocity(sessionManager, 3.560461871754855)
    testIntervalMinimumPower(sessionManager, 56.61465859140309)
    testIntervalAveragePower(sessionManager, 90.73225315812715)
    testIntervalMaximumPower(sessionManager, 126.62719884246735)
    testIntervalMinimumaverageForce(sessionManager, 29.04075171691927)
    testIntervalAverageaverageForce(sessionManager, 346.8902100736305)
    testIntervalMaximumaverageForce(sessionManager, 748.9837559391541)
    testIntervalMinimumStrokedistance(sessionManager, 3.8837304424236425)
    testIntervalAverageStrokedistance(sessionManager, 7.001898389632968)
    testIntervalMaximumStrokedistance(sessionManager, 12.318230467107632)
    testIntervalMinimumStrokerate(sessionManager, 15.784767652155383)
    testIntervalAverageStrokerate(sessionManager, 29.909043378508542)
    testIntervalMaximumStrokerate(sessionManager, 44.755446225109196)
    testIntervalMinimumDragfactor(sessionManager, 122.3086022436284)
    testIntervalAverageDragfactor(sessionManager, 123.79979339208984)
    testIntervalMaximumDragfactor(sessionManager, 125.07091180411764)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'distance')
    testSplitTime(sessionManager, 156.708771194275)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, 156.76842075618177)
    testSplitTimeSpentTotal(sessionManager, 156.708771194275)
    testSplitTimeSpentMoving(sessionManager, 156.708771194275)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 500.0369450553675)
    testSplitDistanceToEnd(sessionManager, -0.03694505536748238) // This is a testing artifact
    testSplitDistanceTarget(sessionManager, 500)
    testSplitDistanceProjectedEnd(sessionManager, 500)
    testSplitWorkSinceStart(sessionManager, 18781.733722912126)
    testSplitCaloriesSinceStart(sessionManager, 30.94642971658208)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 71)
    testSplitMinimumPace(sessionManager, 183.53252963862406)
    testSplitAveragePace(sessionManager, 156.69719282134554)
    testSplitMaximumPace(sessionManager, 140.4312187602682)
    testSplitMinimumLinearVelocity(sessionManager, 2.724312692602783)
    testSplitAverageLinearVelocity(sessionManager, 3.1908676281780153)
    testSplitMaximumLinearVelocity(sessionManager, 3.560461871754855)
    testSplitMinimumPower(sessionManager, 56.61465859140309)
    testSplitAveragePower(sessionManager, 90.73225315812715)
    testSplitMaximumPower(sessionManager, 126.62719884246735)
    testSplitMinimumaverageForce(sessionManager, 29.04075171691927)
    testSplitAverageaverageForce(sessionManager, 346.8902100736305)
    testSplitMaximumaverageForce(sessionManager, 748.9837559391541)
    testSplitMinimumStrokedistance(sessionManager, 3.8837304424236425)
    testSplitAverageStrokedistance(sessionManager, 7.001898389632968)
    testSplitMaximumStrokedistance(sessionManager, 12.318230467107632)
    testSplitMinimumStrokerate(sessionManager, 15.784767652155383)
    testSplitAverageStrokerate(sessionManager, 29.909043378508542)
    testSplitMaximumStrokerate(sessionManager, 44.755446225109196)
    testSplitMinimumDragfactor(sessionManager, 122.3086022436284)
    testSplitAverageDragfactor(sessionManager, 123.79979339208984)
    testSplitMaximumDragfactor(sessionManager, 125.07091180411764)
  }, 90000)

  /**
   * @description Test behaviour for the C2 Model C in a single interval session with a Time target
   */
  test('C2_ModelC_03: A 3 minute session for a Concept2 Model C should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Concept2_Model_C)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetDistance: 0,
      targetTime: 180
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'time')
    testSessionMovingTimeTarget(sessionManager, 180)
    testIntervalType(sessionManager, 'time')
    testIntervalMovingTimeTarget(sessionManager, 180)
    testSplitType(sessionManager, 'time')
    testSplitMovingTimeTarget(sessionManager, 180)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/Concept2_Model_C.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, false)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 180.95375610820716)
    testTotalLinearDistance(sessionManager, 552.4414755091127)
    testTotalWork(sessionManager, 19884.258171065732)
    testTotalCalories(sessionManager, 34.016868410032245)
    testTotalCaloriesPerMinute(sessionManager, 12.107743356249621)
    testTotalCaloriesPerHour (sessionManager, 726.4646013749774)
    testTotalNumberOfStrokes(sessionManager, 80)
    testStrokeState(sessionManager, 'Stopped')
    testStrokeWork(sessionManager, undefined)
    testStrokeCalories(sessionManager, undefined)
    testCycleDistance(sessionManager, undefined)
    testCycleStrokeRate(sessionManager, undefined)
    testCycleDuration(sessionManager, undefined)
    testCycleLinearVelocity(sessionManager, undefined)
    testCyclePace(sessionManager, Infinity)
    testCyclePower(sessionManager, undefined)
    testDriveLastStartTime (sessionManager, 178.63812924714787)
    testDriveDuration(sessionManager, undefined)
    testDriveLength(sessionManager, undefined)
    testDriveDistance(sessionManager, undefined)
    testDriveAverageHandleForce(sessionManager, undefined)
    testDrivePeakHandleForce(sessionManager, undefined)
    testDrivePeakHandleForcePosition(sessionManager, undefined)
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined)
    testDragFactor(sessionManager, 122.77730154762885)

    // Test session metrics
    testSessionType(sessionManager, 'time')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 180.95375610820716)
    testSessionMovingTimeTarget(sessionManager, 180)
    testSessionMovingTimeToEnd(sessionManager, -0.9537561082071591) // This is a testing artifact
    testSessionMovingTimeProjectedEnd(sessionManager, 180)
    testSessionTimeSpentTotal(sessionManager, 180.95375610820716)
    testSessionTimeSpentMoving(sessionManager, 180.95375610820716)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 552.4414755091127)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, 553.5084271366138)
    testSessionWorkSinceStart(sessionManager, 19884.258171065732)
    testSessionCaloriesSinceStart(sessionManager, 34.016868410032245)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 80)
    testSessionMinimumPace(sessionManager, 461.09209256409844)
    testSessionAveragePace(sessionManager, 163.77640359229534)
    testSessionMaximumPace(sessionManager, 140.4312187602682)
    testSessionMinimumLinearVelocity(sessionManager, 1.084382074781499)
    testSessionAverageLinearVelocity(sessionManager, 3.0529428478885094)
    testSessionMaximumLinearVelocity(sessionManager, 3.560461871754855)
    testSessionMinimumPower(sessionManager, 3.727719024237757)
    testSessionAveragePower(sessionManager, 87.37852841814781)
    testSessionMaximumPower(sessionManager, 126.62719884246735)
    testSessionMinimumaverageForce(sessionManager, 29.04075171691927)
    testSessionAverageaverageForce(sessionManager, 341.0096240620165)
    testSessionMaximumaverageForce(sessionManager, 748.9837559391541)
    testSessionMinimumStrokedistance(sessionManager, 2.584917433382013)
    testSessionAverageStrokedistance(sessionManager, 6.96177329983749)
    testSessionMaximumStrokedistance(sessionManager, 13.038763066795095)
    testSessionMinimumStrokerate(sessionManager, 15.784767652155383)
    testSessionAverageStrokerate(sessionManager, 29.476932080160093)
    testSessionMaximumStrokerate(sessionManager, 44.755446225109196)
    testSessionMinimumDragfactor(sessionManager, 122.3086022436284)
    testSessionAverageDragfactor(sessionManager, 123.74770066645878)
    testSessionMaximumDragfactor(sessionManager, 125.07091180411764)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'time')
    testIntervalTime(sessionManager, 180.95375610820716)
    testIntervalMovingTimeTarget(sessionManager, 180)
    testIntervalMovingTimeToEnd(sessionManager, -0.9537561082071591) // This is a testing artifact
    testIntervalMovingTimeProjectedEnd(sessionManager, 180)
    testIntervalTimeSpentTotal(sessionManager, 180.95375610820716)
    testIntervalTimeSpentMoving(sessionManager, 180.95375610820716)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 552.4414755091127)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, 553.5084271366138)
    testIntervalWorkSinceStart(sessionManager, 19884.258171065732)
    testIntervalCaloriesSinceStart(sessionManager, 34.016868410032245)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 80)
    testIntervalMinimumPace(sessionManager, 461.09209256409844)
    testIntervalAveragePace(sessionManager, 163.77640359229534)
    testIntervalMaximumPace(sessionManager, 140.4312187602682)
    testIntervalMinimumLinearVelocity(sessionManager, 1.084382074781499)
    testIntervalAverageLinearVelocity(sessionManager, 3.0529428478885094)
    testIntervalMaximumLinearVelocity(sessionManager, 3.560461871754855)
    testIntervalMinimumPower(sessionManager, 3.727719024237757)
    testIntervalAveragePower(sessionManager, 87.37852841814781)
    testIntervalMaximumPower(sessionManager, 126.62719884246735)
    testIntervalMinimumaverageForce(sessionManager, 29.04075171691927)
    testIntervalAverageaverageForce(sessionManager, 341.0096240620165)
    testIntervalMaximumaverageForce(sessionManager, 748.9837559391541)
    testIntervalMinimumStrokedistance(sessionManager, 2.584917433382013)
    testIntervalAverageStrokedistance(sessionManager, 6.96177329983749)
    testIntervalMaximumStrokedistance(sessionManager, 13.038763066795095)
    testIntervalMinimumStrokerate(sessionManager, 15.784767652155383)
    testIntervalAverageStrokerate(sessionManager, 29.476932080160093)
    testIntervalMaximumStrokerate(sessionManager, 44.755446225109196)
    testIntervalMinimumDragfactor(sessionManager, 122.3086022436284)
    testIntervalAverageDragfactor(sessionManager, 123.74770066645878)
    testIntervalMaximumDragfactor(sessionManager, 125.07091180411764)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'time')
    testSplitTime(sessionManager, 180.95375610820716)
    testSplitMovingTimeTarget(sessionManager, 180)
    testSplitMovingTimeToEnd(sessionManager, -0.9537561082071591) // This is a testing artifact
    testSplitMovingTimeProjectedEnd(sessionManager, 180)
    testSplitTimeSpentTotal(sessionManager, 180.95375610820716)
    testSplitTimeSpentMoving(sessionManager, 180.95375610820716)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 552.4414755091127)
    testSplitDistanceToEnd(sessionManager, undefined)
    testSplitDistanceTarget(sessionManager, undefined)
    testSplitDistanceProjectedEnd(sessionManager, 553.5084271366138)
    testSplitWorkSinceStart(sessionManager, 19884.258171065732)
    testSplitCaloriesSinceStart(sessionManager, 34.016868410032245)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 80)
    testSplitMinimumPace(sessionManager, 461.09209256409844)
    testSplitAveragePace(sessionManager, 163.77640359229534)
    testSplitMaximumPace(sessionManager, 140.4312187602682)
    testSplitMinimumLinearVelocity(sessionManager, 1.084382074781499)
    testSplitAverageLinearVelocity(sessionManager, 3.0529428478885094)
    testSplitMaximumLinearVelocity(sessionManager, 3.560461871754855)
    testSplitMinimumPower(sessionManager, 3.727719024237757)
    testSplitAveragePower(sessionManager, 87.37852841814781)
    testSplitMaximumPower(sessionManager, 126.62719884246735)
    testSplitMinimumaverageForce(sessionManager, 29.04075171691927)
    testSplitAverageaverageForce(sessionManager, 341.0096240620165)
    testSplitMaximumaverageForce(sessionManager, 748.9837559391541)
    testSplitMinimumStrokedistance(sessionManager, 2.584917433382013)
    testSplitAverageStrokedistance(sessionManager, 6.96177329983749)
    testSplitMaximumStrokedistance(sessionManager, 13.038763066795095)
    testSplitMinimumStrokerate(sessionManager, 15.784767652155383)
    testSplitAverageStrokerate(sessionManager, 29.476932080160093)
    testSplitMaximumStrokerate(sessionManager, 44.755446225109196)
    testSplitMinimumDragfactor(sessionManager, 122.3086022436284)
    testSplitAverageDragfactor(sessionManager, 123.74770066645878)
    testSplitMaximumDragfactor(sessionManager, 125.07091180411764)
  }, 90000)

  /**
   * @description Test behaviour for the C2 Model C in a single interval session with a Calorie target
   */
  test('C2_ModelC_04: A 30 calorie session for a Concept2 Model C should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Concept2_Model_C)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'calories',
      targetCalories: 30
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'calories')
    testSessionCaloriesTarget(sessionManager, 30)
    testIntervalType(sessionManager, 'calories')
    testIntervalCaloriesTarget(sessionManager, 30)
    testSplitType(sessionManager, 'calories')
    testSplitCaloriesTarget(sessionManager, 30)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/Concept2_Model_C.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, false)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 152.4921400694363)
    testTotalLinearDistance(sessionManager, 485.9075638267405)
    testTotalWork(sessionManager, 18179.35547038363)
    testTotalCalories(sessionManager, 30.02135021567553)
    testTotalCaloriesPerMinute(sessionManager, 12.083575803217848)
    testTotalCaloriesPerHour (sessionManager, 725.0145481930709)
    testTotalNumberOfStrokes(sessionManager, 69)
    testStrokeState(sessionManager, 'Stopped')
    testStrokeWork(sessionManager, undefined)
    testStrokeCalories(sessionManager, undefined)
    testCycleDistance(sessionManager, undefined)
    testCycleStrokeRate(sessionManager, undefined)
    testCycleDuration(sessionManager, undefined)
    testCycleLinearVelocity(sessionManager, undefined)
    testCyclePace(sessionManager, Infinity)
    testCyclePower(sessionManager, undefined)
    testDriveLastStartTime (sessionManager, 152.02041403407523)
    testDriveDuration(sessionManager, undefined)
    testDriveLength(sessionManager, undefined)
    testDriveDistance(sessionManager, undefined)
    testDriveAverageHandleForce(sessionManager, undefined)
    testDrivePeakHandleForce(sessionManager, undefined)
    testDrivePeakHandleForcePosition(sessionManager, undefined)
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined)
    testDragFactor(sessionManager, 123.38191823443186)

    // Test session metrics
    testSessionType(sessionManager, 'calories')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 152.4921400694363)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, 156.01525047916815)
    testSessionTimeSpentTotal(sessionManager, 152.4921400694363)
    testSessionTimeSpentMoving(sessionManager, 152.4921400694363)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 485.9075638267405)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, 495.64414725334626)
    testSessionWorkSinceStart(sessionManager, 18179.35547038363)
    testSessionCaloriesSinceStart(sessionManager, 30.02135021567553)
    testSessionCaloriesTarget(sessionManager, 30)
    testSessionCaloriesToEnd(sessionManager, -0.021350215675528972) // This is a testing artifact
    testSessionNumberOfStrokes(sessionManager, 69)
    testSessionMinimumPace(sessionManager, 183.53252963862406)
    testSessionAveragePace(sessionManager, 156.91476262325713)
    testSessionMaximumPace(sessionManager, 140.4312187602682)
    testSessionMinimumLinearVelocity(sessionManager, 2.724312692602783)
    testSessionAverageLinearVelocity(sessionManager, 3.186443338033591)
    testSessionMaximumLinearVelocity(sessionManager, 3.560461871754855)
    testSessionMinimumPower(sessionManager, 56.61465859140309)
    testSessionAveragePower(sessionManager, 90.79019140226433)
    testSessionMaximumPower(sessionManager, 126.62719884246735)
    testSessionMinimumaverageForce(sessionManager, 29.04075171691927)
    testSessionAverageaverageForce(sessionManager, 336.39726927551663)
    testSessionMaximumaverageForce(sessionManager, 642.5964555177449)
    testSessionMinimumStrokedistance(sessionManager, 4.031682078325501)
    testSessionAverageStrokedistance(sessionManager, 7.073837639830755)
    testSessionMaximumStrokedistance(sessionManager, 12.318230467107632)
    testSessionMinimumStrokerate(sessionManager, 15.784767652155383)
    testSessionAverageStrokerate(sessionManager, 29.600235041881696)
    testSessionMaximumStrokerate(sessionManager, 44.755446225109196)
    testSessionMinimumDragfactor(sessionManager, 122.3086022436284)
    testSessionAverageDragfactor(sessionManager, 123.81504431025259)
    testSessionMaximumDragfactor(sessionManager, 125.07091180411764)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'calories')
    testIntervalTime(sessionManager, 152.4921400694363)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, 156.01525047916815)
    testIntervalTimeSpentTotal(sessionManager, 152.4921400694363)
    testIntervalTimeSpentMoving(sessionManager, 152.4921400694363)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 485.9075638267405)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, 495.64414725334626)
    testIntervalWorkSinceStart(sessionManager, 18179.35547038363)
    testIntervalCaloriesSinceStart(sessionManager, 30.02135021567553)
    testIntervalCaloriesTarget(sessionManager, 30)
    testIntervalCaloriesToEnd(sessionManager, -0.021350215675528972) // This is a testing artifact
    testIntervalNumberOfStrokes(sessionManager, 69)
    testIntervalMinimumPace(sessionManager, 183.53252963862406)
    testIntervalAveragePace(sessionManager, 156.91476262325713)
    testIntervalMaximumPace(sessionManager, 140.4312187602682)
    testIntervalMinimumLinearVelocity(sessionManager, 2.724312692602783)
    testIntervalAverageLinearVelocity(sessionManager, 3.186443338033591)
    testIntervalMaximumLinearVelocity(sessionManager, 3.560461871754855)
    testIntervalMinimumPower(sessionManager, 56.61465859140309)
    testIntervalAveragePower(sessionManager, 90.79019140226433)
    testIntervalMaximumPower(sessionManager, 126.62719884246735)
    testIntervalMinimumaverageForce(sessionManager, 29.04075171691927)
    testIntervalAverageaverageForce(sessionManager, 336.39726927551663)
    testIntervalMaximumaverageForce(sessionManager, 642.5964555177449)
    testIntervalMinimumStrokedistance(sessionManager, 4.031682078325501)
    testIntervalAverageStrokedistance(sessionManager, 7.073837639830755)
    testIntervalMaximumStrokedistance(sessionManager, 12.318230467107632)
    testIntervalMinimumStrokerate(sessionManager, 15.784767652155383)
    testIntervalAverageStrokerate(sessionManager, 29.600235041881696)
    testIntervalMaximumStrokerate(sessionManager, 44.755446225109196)
    testIntervalMinimumDragfactor(sessionManager, 122.3086022436284)
    testIntervalAverageDragfactor(sessionManager, 123.81504431025259)
    testIntervalMaximumDragfactor(sessionManager, 125.07091180411764)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'calories')
    testSplitTime(sessionManager, 152.4921400694363)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, 156.01525047916815)
    testSplitTimeSpentTotal(sessionManager, 152.4921400694363)
    testSplitTimeSpentMoving(sessionManager, 152.4921400694363)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 485.9075638267405)
    testSplitDistanceToEnd(sessionManager, undefined)
    testSplitDistanceTarget(sessionManager, undefined)
    testSplitDistanceProjectedEnd(sessionManager, 495.64414725334626)
    testSplitWorkSinceStart(sessionManager, 18179.35547038363)
    testSplitCaloriesSinceStart(sessionManager, 30.02135021567553)
    testSplitCaloriesTarget(sessionManager, 30)
    testSplitCaloriesToEnd(sessionManager, -0.021350215675528972) // This is a testing artifact
    testSplitNumberOfStrokes(sessionManager, 69)
    testSplitMinimumPace(sessionManager, 183.53252963862406)
    testSplitAveragePace(sessionManager, 156.91476262325713)
    testSplitMaximumPace(sessionManager, 140.4312187602682)
    testSplitMinimumLinearVelocity(sessionManager, 2.724312692602783)
    testSplitAverageLinearVelocity(sessionManager, 3.186443338033591)
    testSplitMaximumLinearVelocity(sessionManager, 3.560461871754855)
    testSplitMinimumPower(sessionManager, 56.61465859140309)
    testSplitAveragePower(sessionManager, 90.79019140226433)
    testSplitMaximumPower(sessionManager, 126.62719884246735)
    testSplitMinimumaverageForce(sessionManager, 29.04075171691927)
    testSplitAverageaverageForce(sessionManager, 336.39726927551663)
    testSplitMaximumaverageForce(sessionManager, 642.5964555177449)
    testSplitMinimumStrokedistance(sessionManager, 4.031682078325501)
    testSplitAverageStrokedistance(sessionManager, 7.073837639830755)
    testSplitMaximumStrokedistance(sessionManager, 12.318230467107632)
    testSplitMinimumStrokerate(sessionManager, 15.784767652155383)
    testSplitAverageStrokerate(sessionManager, 29.600235041881696)
    testSplitMaximumStrokerate(sessionManager, 44.755446225109196)
    testSplitMinimumDragfactor(sessionManager, 122.3086022436284)
    testSplitAverageDragfactor(sessionManager, 123.81504431025259)
    testSplitMaximumDragfactor(sessionManager, 125.07091180411764)
  }, 30000)
})

/**
 * @description Tests based on a recording of the DKN R-320
 */
describe('Test of the SessionManager with recorded data of a DKN R-320', () => {
  /**
   * @description Test behaviour for the DKN R-320 in a 'Just Row' session
   */
  test('DKN_R320_01: sample data for DKN R-320 should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.DKN_R320)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    testSessionType(sessionManager, 'justrow')
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/DKNR320.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, true) // The recording stops abrubtly, and SessionManager's watchdog hasn't kicked in yet
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 21.701535821)
    testTotalLinearDistance(sessionManager, 69.20242183779045)
    testTotalWork(sessionManager, 5171.509140332509)
    testTotalCalories(sessionManager, 6.733708118733341)
    testTotalCaloriesPerMinute(sessionManager, 19.726851654534485)
    testTotalCaloriesPerHour (sessionManager, 1183.611099272069)
    testTotalNumberOfStrokes(sessionManager, 9)
    testStrokeState(sessionManager, 'Recovery')
    testStrokeWork(sessionManager, 646.2206494139764)
    testStrokeCalories(sessionManager, 0.803890365578787)
    testCycleDistance(sessionManager, 7.284465456609526)
    testCycleStrokeRate(sessionManager, 26.533345021949888)
    testCycleDuration(sessionManager, 2.2613055365)
    testCycleLinearVelocity(sessionManager, 3.2218652746225382)
    testCyclePace(sessionManager, 155.189605207368)
    testCyclePower(sessionManager, 93.68863152770354)
    testDriveLastStartTime (sessionManager, 19.511980053000002)
    testDriveDuration(sessionManager, 1.2778628719999965)
    testDriveLength(sessionManager, 1.7592918860102824)
    testDriveDistance(sessionManager, 3.642232728304757)
    testDriveAverageHandleForce(sessionManager, 422.1768303183281)
    testDrivePeakHandleForce(sessionManager, 604.6392224521107)
    testDrivePeakHandleForcePosition(sessionManager, 1)
    testDriveHandleForceCurve(sessionManager, [142.01246373152915, 519.8788047713444, 604.6392224521107])
    testDriveHandleVelocityCurve(sessionManager, [1.1048319986144108, 0.7104878927302131, 1.5041622784769983, 2.5378609176767783])
    testDriveHandlePowerCurve(sessionManager, [100.89813609803996, 781.9820875167641, 1534.4902519556874])
    testRecoveryDuration(sessionManager, 1.011930944000003)
    testDragFactor(sessionManager, rowerProfiles.DKN_R320.dragFactor) // This is a fixed-drag machine

    // Test session metrics
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'Rowing')
    testSessionTime(sessionManager, 21.701535821)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, undefined)
    testSessionTimeSpentTotal(sessionManager, 21.701535821)
    testSessionTimeSpentMoving(sessionManager, 21.701535821)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 69.20242183779045)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, undefined)
    testSessionWorkSinceStart(sessionManager, 5171.509140332509)
    testSessionCaloriesSinceStart(sessionManager, 6.733708118733341)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 9)
    testSessionMinimumPace(sessionManager, 183.18916429517017)
    testSessionAveragePace(sessionManager, 156.79751694144542)
    testSessionMaximumPace(sessionManager, 149.0674414849483)
    testSessionMinimumLinearVelocity(sessionManager, 2.7294190784906736)
    testSessionAverageLinearVelocity(sessionManager, 3.1888260079189927)
    testSessionMaximumLinearVelocity(sessionManager, 3.3541865012185523)
    testSessionMinimumPower(sessionManager, 56.93360711900691)
    testSessionAveragePower(sessionManager, 92.49881644788539)
    testSessionMaximumPower(sessionManager, 105.68200941707414)
    testSessionMinimumaverageForce(sessionManager, 243.45636456568238)
    testSessionAverageaverageForce(sessionManager, 385.04317082160264)
    testSessionMaximumaverageForce(sessionManager, 479.32527481693853)
    testSessionMinimumStrokedistance(sessionManager, 5.463349092457141)
    testSessionAverageStrokedistance(sessionManager, 7.123778718596076)
    testSessionMaximumStrokedistance(sessionManager, 7.739744547647621)
    testSessionMinimumStrokerate(sessionManager, 24.844269740570216)
    testSessionAverageStrokerate(sessionManager, 27.108243568576246)
    testSessionMaximumStrokerate(sessionManager, 33.14364602350064)
    testSessionMinimumDragfactor(sessionManager, rowerProfiles.DKN_R320.dragFactor)
    testSessionAverageDragfactor(sessionManager, rowerProfiles.DKN_R320.dragFactor)
    testSessionMaximumDragfactor(sessionManager, rowerProfiles.DKN_R320.dragFactor)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'justrow')
    testIntervalTime(sessionManager, 21.701535821)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined)
    testIntervalTimeSpentTotal(sessionManager, 21.701535821)
    testIntervalTimeSpentMoving(sessionManager, 21.701535821)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 69.20242183779045)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, undefined)
    testIntervalWorkSinceStart(sessionManager, 5171.509140332509)
    testIntervalCaloriesSinceStart(sessionManager, 6.733708118733341)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 9)
    testIntervalMinimumPace(sessionManager, 183.18916429517017)
    testIntervalAveragePace(sessionManager, 156.79751694144542)
    testIntervalMaximumPace(sessionManager, 149.0674414849483)
    testIntervalMinimumLinearVelocity(sessionManager, 2.7294190784906736)
    testIntervalAverageLinearVelocity(sessionManager, 3.1888260079189927)
    testIntervalMaximumLinearVelocity(sessionManager, 3.3541865012185523)
    testIntervalMinimumPower(sessionManager, 56.93360711900691)
    testIntervalAveragePower(sessionManager, 92.49881644788539)
    testIntervalMaximumPower(sessionManager, 105.68200941707414)
    testIntervalMinimumaverageForce(sessionManager, 243.45636456568238)
    testIntervalAverageaverageForce(sessionManager, 385.04317082160264)
    testIntervalMaximumaverageForce(sessionManager, 479.32527481693853)
    testIntervalMinimumStrokedistance(sessionManager, 5.463349092457141)
    testIntervalAverageStrokedistance(sessionManager, 7.123778718596076)
    testIntervalMaximumStrokedistance(sessionManager, 7.739744547647621)
    testIntervalMinimumStrokerate(sessionManager, 24.844269740570216)
    testIntervalAverageStrokerate(sessionManager, 27.108243568576246)
    testIntervalMaximumStrokerate(sessionManager, 33.14364602350064)
    testIntervalMinimumDragfactor(sessionManager, rowerProfiles.DKN_R320.dragFactor)
    testIntervalAverageDragfactor(sessionManager, rowerProfiles.DKN_R320.dragFactor)
    testIntervalMaximumDragfactor(sessionManager, rowerProfiles.DKN_R320.dragFactor)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'justrow')
    testSplitTime(sessionManager, 21.701535821)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, undefined)
    testSplitTimeSpentTotal(sessionManager, 21.701535821)
    testSplitTimeSpentMoving(sessionManager, 21.701535821)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 69.20242183779045)
    testSplitDistanceToEnd(sessionManager, undefined)
    testSplitDistanceTarget(sessionManager, undefined)
    testSplitDistanceProjectedEnd(sessionManager, undefined)
    testSplitWorkSinceStart(sessionManager, 5171.509140332509)
    testSplitCaloriesSinceStart(sessionManager, 6.733708118733341)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 9)
    testSplitMinimumPace(sessionManager, 183.18916429517017)
    testSplitAveragePace(sessionManager, 156.79751694144542)
    testSplitMaximumPace(sessionManager, 149.0674414849483)
    testSplitMinimumLinearVelocity(sessionManager, 2.7294190784906736)
    testSplitAverageLinearVelocity(sessionManager, 3.1888260079189927)
    testSplitMaximumLinearVelocity(sessionManager, 3.3541865012185523)
    testSplitMinimumPower(sessionManager, 56.93360711900691)
    testSplitAveragePower(sessionManager, 92.49881644788539)
    testSplitMaximumPower(sessionManager, 105.68200941707414)
    testSplitMinimumaverageForce(sessionManager, 243.45636456568238)
    testSplitAverageaverageForce(sessionManager, 385.04317082160264)
    testSplitMaximumaverageForce(sessionManager, 479.32527481693853)
    testSplitMinimumStrokedistance(sessionManager, 5.463349092457141)
    testSplitAverageStrokedistance(sessionManager, 7.123778718596076)
    testSplitMaximumStrokedistance(sessionManager, 7.739744547647621)
    testSplitMinimumStrokerate(sessionManager, 24.844269740570216)
    testSplitAverageStrokerate(sessionManager, 27.108243568576246)
    testSplitMaximumStrokerate(sessionManager, 33.14364602350064)
    testSplitMinimumDragfactor(sessionManager, rowerProfiles.DKN_R320.dragFactor)
    testSplitAverageDragfactor(sessionManager, rowerProfiles.DKN_R320.dragFactor)
    testSplitMaximumDragfactor(sessionManager, rowerProfiles.DKN_R320.dragFactor)
  }, 30000)
})

/**
 * @description Test behaviour for the NordicTrack RX800
 */
describe('Test of the SessionManager with recorded data of a NordicTrack RX800', () => {
  /**
   * @description Test behaviour for the NordicTrack RX800 in a 'Just Row' session
   */
  test('NordicT_RX800_01: sample data for NordicTrack RX800 should produce plausible results without interval settings', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.NordicTrack_RX800)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    testSessionType(sessionManager, 'justrow')
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/RX800.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, true) // The recording stops abrubtly, and SessionManager's watchdog hasn't kicked in yet
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 22.368358745999995)
    testTotalLinearDistance(sessionManager, 80.8951112109101)
    testTotalWork(sessionManager, 3134.975721539266)
    testTotalCalories(sessionManager, 4.849721058870729)
    testTotalCaloriesPerMinute(sessionManager, 12.921205274284567)
    testTotalCaloriesPerHour (sessionManager, 775.2723164570741)
    testTotalNumberOfStrokes(sessionManager, 9)
    testStrokeState(sessionManager, 'Recovery')
    testStrokeWork(sessionManager, 298.6148298176545)
    testStrokeCalories(sessionManager, 0.4715955231834801)
    testCycleDistance(sessionManager, 8.15069733654915)
    testCycleStrokeRate(sessionManager, 26.709337908517135)
    testCycleDuration(sessionManager, 2.246405365999996)
    testCycleLinearVelocity(sessionManager, 3.629807237917114)
    testCyclePace(sessionManager, 137.7483616146278)
    testCyclePower(sessionManager, 133.9095289083616)
    testDriveLastStartTime (sessionManager, 20.24632183399998)
    testDriveDuration(sessionManager, 0.6251555590000031)
    testDriveLength(sessionManager, 1.2252211349000253)
    testDriveDistance(sessionManager, 2.29195350544066)
    testDriveAverageHandleForce(sessionManager, 251.8547031912841)
    testDrivePeakHandleForce(sessionManager, 389.7848119323022)
    testDrivePeakHandleForcePosition(sessionManager, 0.3333333333333333)
    testDriveHandleForceCurve(sessionManager, [52.028355592830344, 96.50752419710216, 153.2713901940417, 215.46710793873268, 275.55357213666775, 326.7594064913643, 364.7498743601221, 385.63492243941454, 389.7848119323022, 384.02961462219, 373.53059023482297, 359.13963396733436, 343.41023150029787, 327.12379594534684, 311.11402094857385, 293.84144018540763, 275.45651478300755, 256.6039517412229, 239.66939059315848, 217.1004531476181, 189.5418563161183, 160.3099359737345, 129.64618866115663, 101.71877184464978, 74.37422403488556])
    testDriveHandleVelocityCurve(sessionManager, [1.6675717979799187, 1.6594264355831077, 1.6552006582451881, 1.659661834017876, 1.6772927705851304, 1.7082527593133545, 1.7494581258719448, 1.796595815444158, 1.8441655920663993, 1.8889494363964898, 1.9302863122204144, 1.9685658374172386, 2.0040998396683074, 2.0366207047607974, 2.065984931781312, 2.092905562856456, 2.1180391343579354, 2.1407875305209063, 2.1611909172082844, 2.178786051242348, 2.1948484153435857, 2.2088217145668936, 2.219339606911393, 2.2264210122165284, 2.227981502125633, 2.2259841359570456])
    testDriveHandlePowerCurve(sessionManager, [37.922271733470474, 86.3372286706609, 159.73931757665693, 254.3786765519127, 361.4014224445223, 470.71514994111413, 571.6518988914112, 655.3080979591778, 711.1746550619629, 736.283800815434, 741.2871085924941, 735.3195591665697, 719.7516828524693, 699.3963877002052, 675.8328332501912, 651.1322651259102, 622.3676696087899, 589.6938720482102, 554.5701298228838, 522.1883251341277, 476.5025855614239, 418.6641680503602, 355.7821902879385, 288.64699858898734, 226.62754208881734, 165.55584282577047])
    testRecoveryDuration(sessionManager, 1.612378919999994)
    testDragFactor(sessionManager, 494.87528651957496)

    // Test session metrics
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'Rowing')
    testSessionTime(sessionManager, 22.368358745999995)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, undefined)
    testSessionTimeSpentTotal(sessionManager, 22.368358745999995)
    testSessionTimeSpentMoving(sessionManager, 22.368358745999995)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 80.8951112109101)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, undefined)
    testSessionWorkSinceStart(sessionManager, 3134.975721539266)
    testSessionCaloriesSinceStart(sessionManager, 4.849721058870729)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 9)
    testSessionMinimumPace(sessionManager, 147.552517903513)
    testSessionAveragePace(sessionManager, 138.25531859200433)
    testSessionMaximumPace(sessionManager, 132.0931712708641)
    testSessionMinimumLinearVelocity(sessionManager, 3.388623976765738)
    testSessionAverageLinearVelocity(sessionManager, 3.616497398378686)
    testSessionMaximumLinearVelocity(sessionManager, 3.7852070261431097)
    testSessionMinimumPower(sessionManager, 108.95023457877265)
    testSessionAveragePower(sessionManager, 137.68946461917886)
    testSessionMaximumPower(sessionManager, 151.85661245533947)
    testSessionMinimumaverageForce(sessionManager, 236.3649553001614)
    testSessionAverageaverageForce(sessionManager, 270.36914331951226)
    testSessionMaximumaverageForce(sessionManager, 323.6150615110707)
    testSessionMinimumStrokedistance(sessionManager, 7.783690683957188)
    testSessionAverageStrokedistance(sessionManager, 8.276282756662464)
    testSessionMaximumStrokedistance(sessionManager, 8.648876538818074)
    testSessionMinimumStrokerate(sessionManager, 26.06112916090677)
    testSessionAverageStrokerate(sessionManager, 26.56482741163621)
    testSessionMaximumStrokerate(sessionManager, 27.7589108235975)
    testSessionMinimumDragfactor(sessionManager, 487.3247748342583)
    testSessionAverageDragfactor(sessionManager, 505.78219471999313)
    testSessionMaximumDragfactor(sessionManager, 554.7513025707027)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'justrow')
    testIntervalTime(sessionManager, 22.368358745999995)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined)
    testIntervalTimeSpentTotal(sessionManager, 22.368358745999995)
    testIntervalTimeSpentMoving(sessionManager, 22.368358745999995)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 80.8951112109101)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, undefined)
    testIntervalWorkSinceStart(sessionManager, 3134.975721539266)
    testIntervalCaloriesSinceStart(sessionManager, 4.849721058870729)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 9)
    testIntervalMinimumPace(sessionManager, 147.552517903513)
    testIntervalAveragePace(sessionManager, 138.25531859200433)
    testIntervalMaximumPace(sessionManager, 132.0931712708641)
    testIntervalMinimumLinearVelocity(sessionManager, 3.388623976765738)
    testIntervalAverageLinearVelocity(sessionManager, 3.616497398378686)
    testIntervalMaximumLinearVelocity(sessionManager, 3.7852070261431097)
    testIntervalMinimumPower(sessionManager, 108.95023457877265)
    testIntervalAveragePower(sessionManager, 137.68946461917886)
    testIntervalMaximumPower(sessionManager, 151.85661245533947)
    testIntervalMinimumaverageForce(sessionManager, 236.3649553001614)
    testIntervalAverageaverageForce(sessionManager, 270.36914331951226)
    testIntervalMaximumaverageForce(sessionManager, 323.6150615110707)
    testIntervalMinimumStrokedistance(sessionManager, 7.783690683957188)
    testIntervalAverageStrokedistance(sessionManager, 8.276282756662464)
    testIntervalMaximumStrokedistance(sessionManager, 8.648876538818074)
    testIntervalMinimumStrokerate(sessionManager, 26.06112916090677)
    testIntervalAverageStrokerate(sessionManager, 26.56482741163621)
    testIntervalMaximumStrokerate(sessionManager, 27.7589108235975)
    testIntervalMinimumDragfactor(sessionManager, 487.3247748342583)
    testIntervalAverageDragfactor(sessionManager, 505.78219471999313)
    testIntervalMaximumDragfactor(sessionManager, 554.7513025707027)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'justrow')
    testSplitTime(sessionManager, 22.368358745999995)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, undefined)
    testSplitTimeSpentTotal(sessionManager, 22.368358745999995)
    testSplitTimeSpentMoving(sessionManager, 22.368358745999995)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 80.8951112109101)
    testSplitDistanceToEnd(sessionManager, undefined)
    testSplitDistanceTarget(sessionManager, undefined)
    testSplitDistanceProjectedEnd(sessionManager, undefined)
    testSplitWorkSinceStart(sessionManager, 3134.975721539266)
    testSplitCaloriesSinceStart(sessionManager, 4.849721058870729)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 9)
    testSplitMinimumPace(sessionManager, 147.552517903513)
    testSplitAveragePace(sessionManager, 138.25531859200433)
    testSplitMaximumPace(sessionManager, 132.0931712708641)
    testSplitMinimumLinearVelocity(sessionManager, 3.388623976765738)
    testSplitAverageLinearVelocity(sessionManager, 3.616497398378686)
    testSplitMaximumLinearVelocity(sessionManager, 3.7852070261431097)
    testSplitMinimumPower(sessionManager, 108.95023457877265)
    testSplitAveragePower(sessionManager, 137.68946461917886)
    testSplitMaximumPower(sessionManager, 151.85661245533947)
    testSplitMinimumaverageForce(sessionManager, 236.3649553001614)
    testSplitAverageaverageForce(sessionManager, 270.36914331951226)
    testSplitMaximumaverageForce(sessionManager, 323.6150615110707)
    testSplitMinimumStrokedistance(sessionManager, 7.783690683957188)
    testSplitAverageStrokedistance(sessionManager, 8.276282756662464)
    testSplitMaximumStrokedistance(sessionManager, 8.648876538818074)
    testSplitMinimumStrokerate(sessionManager, 26.06112916090677)
    testSplitAverageStrokerate(sessionManager, 26.56482741163621)
    testSplitMaximumStrokerate(sessionManager, 27.7589108235975)
    testSplitMinimumDragfactor(sessionManager, 487.3247748342583)
    testSplitAverageDragfactor(sessionManager, 505.78219471999313)
    testSplitMaximumDragfactor(sessionManager, 554.7513025707027)
  }, 30000)

  /**
   * @description Test behaviour for the NordicTrack RX800 in a single interval session with a float Time target
   */
  test('NordicT_RX800_02: sample data for NordicTrack RX800 should produce plausible results for a 20.1 seconds session', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.NordicTrack_RX800)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 20.1
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'time')
    testSessionMovingTimeTarget(sessionManager, 20.1)
    testIntervalType(sessionManager, 'time')
    testIntervalMovingTimeTarget(sessionManager, 20.1)
    testSplitType(sessionManager, 'time')
    testSplitMovingTimeTarget(sessionManager, 20.1)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/RX800.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, false)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 20.10698646999998)
    testTotalLinearDistance(sessionManager, 72.6817513682815)
    testTotalWork(sessionManager, 2836.3608917216116)
    testTotalCalories(sessionManager, 4.376878293187247)
    testTotalCaloriesPerMinute(sessionManager, 12.971063531053067)
    testTotalCaloriesPerHour (sessionManager, 778.2638118631841)
    testTotalNumberOfStrokes(sessionManager, 8)
    testStrokeState(sessionManager, 'Stopped')
    testStrokeWork(sessionManager, undefined)
    testStrokeCalories(sessionManager, undefined)
    testCycleDistance(sessionManager, undefined)
    testCycleStrokeRate(sessionManager, undefined)
    testCycleDuration(sessionManager, undefined)
    testCycleLinearVelocity(sessionManager, undefined)
    testCyclePace(sessionManager, Infinity)
    testCyclePower(sessionManager, undefined)
    testDriveLastStartTime (sessionManager, 17.991045580999984)
    testDriveDuration(sessionManager, undefined)
    testDriveLength(sessionManager, undefined)
    testDriveDistance(sessionManager, undefined)
    testDriveAverageHandleForce(sessionManager, undefined)
    testDrivePeakHandleForce(sessionManager, undefined)
    testDrivePeakHandleForcePosition(sessionManager, undefined)
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined)
    testDragFactor(sessionManager, 490.6854634924072)

    // Test session metrics
    testSessionType(sessionManager, 'time')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 20.10698646999998)
    testSessionMovingTimeTarget(sessionManager, 20.1)
    testSessionMovingTimeToEnd(sessionManager, -0.006986469999979761) // This is a test artifact
    testSessionMovingTimeProjectedEnd(sessionManager, 20.1)
    testSessionTimeSpentTotal(sessionManager, 20.10698646999998)
    testSessionTimeSpentMoving(sessionManager, 20.10698646999998)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 72.6817513682815)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, 72.73190403691461)
    testSessionWorkSinceStart(sessionManager, 2836.3608917216116)
    testSessionCaloriesSinceStart(sessionManager, 4.376878293187247)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 8)
    testSessionMinimumPace(sessionManager, 147.552517903513)
    testSessionAveragePace(sessionManager, 138.32211037483833)
    testSessionMaximumPace(sessionManager, 132.0931712708641)
    testSessionMinimumLinearVelocity(sessionManager, 3.388623976765738)
    testSessionAverageLinearVelocity(sessionManager, 3.61475109543263)
    testSessionMaximumLinearVelocity(sessionManager, 3.7852070261431097)
    testSessionMinimumPower(sessionManager, 108.95023457877265)
    testSessionAveragePower(sessionManager, 138.2059987730289)
    testSessionMaximumPower(sessionManager, 151.85661245533947)
    testSessionMinimumaverageForce(sessionManager, 236.3649553001614)
    testSessionAverageaverageForce(sessionManager, 273.2622440812829)
    testSessionMaximumaverageForce(sessionManager, 323.6150615110707)
    testSessionMinimumStrokedistance(sessionManager, 7.783690683957188)
    testSessionAverageStrokedistance(sessionManager, 8.311373075279393)
    testSessionMaximumStrokedistance(sessionManager, 8.648876538818074)
    testSessionMinimumStrokerate(sessionManager, 26.06112916090677)
    testSessionAverageStrokerate(sessionManager, 26.48410788084941)
    testSessionMaximumStrokerate(sessionManager, 27.7589108235975)
    testSessionMinimumDragfactor(sessionManager, 487.3247748342583)
    testSessionAverageDragfactor(sessionManager, 507.14555824504544)
    testSessionMaximumDragfactor(sessionManager, 554.7513025707027)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'time')
    testIntervalTime(sessionManager, 20.10698646999998)
    testIntervalMovingTimeTarget(sessionManager, 20.1)
    testIntervalMovingTimeToEnd(sessionManager, -0.006986469999979761) // This is a test artifact
    testIntervalMovingTimeProjectedEnd(sessionManager, 20.1)
    testIntervalTimeSpentTotal(sessionManager, 20.10698646999998)
    testIntervalTimeSpentMoving(sessionManager, 20.10698646999998)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 72.6817513682815)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, 72.73190403691461)
    testIntervalWorkSinceStart(sessionManager, 2836.3608917216116)
    testIntervalCaloriesSinceStart(sessionManager, 4.376878293187247)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 8)
    testIntervalMinimumPace(sessionManager, 147.552517903513)
    testIntervalAveragePace(sessionManager, 138.32211037483833)
    testIntervalMaximumPace(sessionManager, 132.0931712708641)
    testIntervalMinimumLinearVelocity(sessionManager, 3.388623976765738)
    testIntervalAverageLinearVelocity(sessionManager, 3.61475109543263)
    testIntervalMaximumLinearVelocity(sessionManager, 3.7852070261431097)
    testIntervalMinimumPower(sessionManager, 108.95023457877265)
    testIntervalAveragePower(sessionManager, 138.2059987730289)
    testIntervalMaximumPower(sessionManager, 151.85661245533947)
    testIntervalMinimumaverageForce(sessionManager, 236.3649553001614)
    testIntervalAverageaverageForce(sessionManager, 273.2622440812829)
    testIntervalMaximumaverageForce(sessionManager, 323.6150615110707)
    testIntervalMinimumStrokedistance(sessionManager, 7.783690683957188)
    testIntervalAverageStrokedistance(sessionManager, 8.311373075279393)
    testIntervalMaximumStrokedistance(sessionManager, 8.648876538818074)
    testIntervalMinimumStrokerate(sessionManager, 26.06112916090677)
    testIntervalAverageStrokerate(sessionManager, 26.48410788084941)
    testIntervalMaximumStrokerate(sessionManager, 27.7589108235975)
    testIntervalMinimumDragfactor(sessionManager, 487.3247748342583)
    testIntervalAverageDragfactor(sessionManager, 507.14555824504544)
    testIntervalMaximumDragfactor(sessionManager, 554.7513025707027)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'time')
    testSplitTime(sessionManager, 20.10698646999998)
    testSplitMovingTimeTarget(sessionManager, 20.1)
    testSplitMovingTimeToEnd(sessionManager, -0.006986469999979761) // This is a test artifact
    testSplitMovingTimeProjectedEnd(sessionManager, 20.1)
    testSplitTimeSpentTotal(sessionManager, 20.10698646999998)
    testSplitTimeSpentMoving(sessionManager, 20.10698646999998)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 72.6817513682815)
    testSplitDistanceToEnd(sessionManager, undefined)
    testSplitDistanceTarget(sessionManager, undefined)
    testSplitDistanceProjectedEnd(sessionManager, 72.73190403691461)
    testSplitWorkSinceStart(sessionManager, 2836.3608917216116)
    testSplitCaloriesSinceStart(sessionManager, 4.376878293187247)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 8)
    testSplitMinimumPace(sessionManager, 147.552517903513)
    testSplitAveragePace(sessionManager, 138.32211037483833)
    testSplitMaximumPace(sessionManager, 132.0931712708641)
    testSplitMinimumLinearVelocity(sessionManager, 3.388623976765738)
    testSplitAverageLinearVelocity(sessionManager, 3.61475109543263)
    testSplitMaximumLinearVelocity(sessionManager, 3.7852070261431097)
    testSplitMinimumPower(sessionManager, 108.95023457877265)
    testSplitAveragePower(sessionManager, 138.2059987730289)
    testSplitMaximumPower(sessionManager, 151.85661245533947)
    testSplitMinimumaverageForce(sessionManager, 236.3649553001614)
    testSplitAverageaverageForce(sessionManager, 273.2622440812829)
    testSplitMaximumaverageForce(sessionManager, 323.6150615110707)
    testSplitMinimumStrokedistance(sessionManager, 7.783690683957188)
    testSplitAverageStrokedistance(sessionManager, 8.311373075279393)
    testSplitMaximumStrokedistance(sessionManager, 8.648876538818074)
    testSplitMinimumStrokerate(sessionManager, 26.06112916090677)
    testSplitAverageStrokerate(sessionManager, 26.48410788084941)
    testSplitMaximumStrokerate(sessionManager, 27.7589108235975)
    testSplitMinimumDragfactor(sessionManager, 487.3247748342583)
    testSplitAverageDragfactor(sessionManager, 507.14555824504544)
    testSplitMaximumDragfactor(sessionManager, 554.7513025707027)
  }, 20000)

  /**
   * @description Test behaviour for the NordicTrack RX800 in a single interval session with a float Calorie target
   */
  test('NordicT_RX800_03: sample data for NordicTrack RX800 should produce plausible results for a 4.8 calories session', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.NordicTrack_RX800)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'calories',
      targetCalories: 4.8
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'calories')
    testSessionCaloriesTarget(sessionManager, 4.8)
    testIntervalType(sessionManager, 'calories')
    testIntervalCaloriesTarget(sessionManager, 4.8)
    testSplitType(sessionManager, 'calories')
    testSplitCaloriesTarget(sessionManager, 4.8)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/RX800.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, false)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 21.791067501999994)
    testTotalLinearDistance(sessionManager, 78.95576593707571)
    testTotalWork(sessionManager, 3134.975721539266)
    testTotalCalories(sessionManager, 4.801613455204062)
    testTotalCaloriesPerMinute(sessionManager, 12.921205274284567)
    testTotalCaloriesPerHour (sessionManager, 775.2723164570741)
    testTotalNumberOfStrokes(sessionManager, 9)
    testStrokeState(sessionManager, 'Stopped')
    testStrokeWork(sessionManager, undefined)
    testStrokeCalories(sessionManager, undefined)
    testCycleDistance(sessionManager, undefined)
    testCycleStrokeRate(sessionManager, undefined)
    testCycleDuration(sessionManager, undefined)
    testCycleLinearVelocity(sessionManager, undefined)
    testCyclePace(sessionManager, Infinity)
    testCyclePower(sessionManager, undefined)
    testDriveLastStartTime (sessionManager, 20.24632183399998)
    testDriveDuration(sessionManager, undefined)
    testDriveLength(sessionManager, undefined)
    testDriveDistance(sessionManager, undefined)
    testDriveAverageHandleForce(sessionManager, undefined)
    testDrivePeakHandleForce(sessionManager, undefined)
    testDrivePeakHandleForcePosition(sessionManager, undefined)
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined)
    testDragFactor(sessionManager, 494.87528651957496)

    // Test session metrics
    testSessionType(sessionManager, 'calories')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 21.791067501999994)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, 21.010852670889154)
    testSessionTimeSpentTotal(sessionManager, 21.791067501999994)
    testSessionTimeSpentMoving(sessionManager, 21.791067501999994)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 78.95576593707571)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, 75.94066309185234)
    testSessionWorkSinceStart(sessionManager, 3134.975721539266)
    testSessionCaloriesSinceStart(sessionManager, 4.801613455204062)
    testSessionCaloriesTarget(sessionManager, 4.8)
    testSessionCaloriesToEnd(sessionManager, -0.0016134552040618644) // This is atesting artifact
    testSessionNumberOfStrokes(sessionManager, 9)
    testSessionMinimumPace(sessionManager, 147.552517903513)
    testSessionAveragePace(sessionManager, 137.99541580893865)
    testSessionMaximumPace(sessionManager, 132.0931712708641)
    testSessionMinimumLinearVelocity(sessionManager, 3.388623976765738)
    testSessionAverageLinearVelocity(sessionManager, 3.623308767678734)
    testSessionMaximumLinearVelocity(sessionManager, 3.7852070261431097)
    testSessionMinimumPower(sessionManager, 108.95023457877265)
    testSessionAveragePower(sessionManager, 137.68946461917886)
    testSessionMaximumPower(sessionManager, 151.85661245533947)
    testSessionMinimumaverageForce(sessionManager, 236.3649553001614)
    testSessionAverageaverageForce(sessionManager, 270.36914331951226)
    testSessionMaximumaverageForce(sessionManager, 323.6150615110707)
    testSessionMinimumStrokedistance(sessionManager, 7.783690683957188)
    testSessionAverageStrokedistance(sessionManager, 8.276282756662464)
    testSessionMaximumStrokedistance(sessionManager, 8.648876538818074)
    testSessionMinimumStrokerate(sessionManager, 26.06112916090677)
    testSessionAverageStrokerate(sessionManager, 26.56482741163621)
    testSessionMaximumStrokerate(sessionManager, 27.7589108235975)
    testSessionMinimumDragfactor(sessionManager, 487.3247748342583)
    testSessionAverageDragfactor(sessionManager, 505.78219471999313)
    testSessionMaximumDragfactor(sessionManager, 554.7513025707027)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'calories')
    testIntervalTime(sessionManager, 21.791067501999994)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, 21.010852670889154)
    testIntervalTimeSpentTotal(sessionManager, 21.791067501999994)
    testIntervalTimeSpentMoving(sessionManager, 21.791067501999994)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 78.95576593707571)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, 75.94066309185234)
    testIntervalWorkSinceStart(sessionManager, 3134.975721539266)
    testIntervalCaloriesSinceStart(sessionManager, 4.801613455204062)
    testIntervalCaloriesTarget(sessionManager, 4.8)
    testIntervalCaloriesToEnd(sessionManager, -0.0016134552040618644) // This is a testing artifact
    testIntervalNumberOfStrokes(sessionManager, 9)
    testIntervalMinimumPace(sessionManager, 147.552517903513)
    testIntervalAveragePace(sessionManager, 137.99541580893865)
    testIntervalMaximumPace(sessionManager, 132.0931712708641)
    testIntervalMinimumLinearVelocity(sessionManager, 3.388623976765738)
    testIntervalAverageLinearVelocity(sessionManager, 3.623308767678734)
    testIntervalMaximumLinearVelocity(sessionManager, 3.7852070261431097)
    testIntervalMinimumPower(sessionManager, 108.95023457877265)
    testIntervalAveragePower(sessionManager, 137.68946461917886)
    testIntervalMaximumPower(sessionManager, 151.85661245533947)
    testIntervalMinimumaverageForce(sessionManager, 236.3649553001614)
    testIntervalAverageaverageForce(sessionManager, 270.36914331951226)
    testIntervalMaximumaverageForce(sessionManager, 323.6150615110707)
    testIntervalMinimumStrokedistance(sessionManager, 7.783690683957188)
    testIntervalAverageStrokedistance(sessionManager, 8.276282756662464)
    testIntervalMaximumStrokedistance(sessionManager, 8.648876538818074)
    testIntervalMinimumStrokerate(sessionManager, 26.06112916090677)
    testIntervalAverageStrokerate(sessionManager, 26.56482741163621)
    testIntervalMaximumStrokerate(sessionManager, 27.7589108235975)
    testIntervalMinimumDragfactor(sessionManager, 487.3247748342583)
    testIntervalAverageDragfactor(sessionManager, 505.78219471999313)
    testIntervalMaximumDragfactor(sessionManager, 554.7513025707027)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'calories')
    testSplitTime(sessionManager, 21.791067501999994)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, 21.010852670889154)
    testSplitTimeSpentTotal(sessionManager, 21.791067501999994)
    testSplitTimeSpentMoving(sessionManager, 21.791067501999994)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 78.95576593707571)
    testSplitDistanceToEnd(sessionManager, undefined)
    testSplitDistanceTarget(sessionManager, undefined)
    testSplitDistanceProjectedEnd(sessionManager, 75.94066309185234)
    testSplitWorkSinceStart(sessionManager, 3134.975721539266)
    testSplitCaloriesSinceStart(sessionManager, 4.801613455204062)
    testSplitCaloriesTarget(sessionManager, 4.8)
    testSplitCaloriesToEnd(sessionManager, -0.0016134552040618644) // This is a testing artifact
    testSplitNumberOfStrokes(sessionManager, 9)
    testSplitMinimumPace(sessionManager, 147.552517903513)
    testSplitAveragePace(sessionManager, 137.99541580893865)
    testSplitMaximumPace(sessionManager, 132.0931712708641)
    testSplitMinimumLinearVelocity(sessionManager, 3.388623976765738)
    testSplitAverageLinearVelocity(sessionManager, 3.623308767678734)
    testSplitMaximumLinearVelocity(sessionManager, 3.7852070261431097)
    testSplitMinimumPower(sessionManager, 108.95023457877265)
    testSplitAveragePower(sessionManager, 137.68946461917886)
    testSplitMaximumPower(sessionManager, 151.85661245533947)
    testSplitMinimumaverageForce(sessionManager, 236.3649553001614)
    testSplitAverageaverageForce(sessionManager, 270.36914331951226)
    testSplitMaximumaverageForce(sessionManager, 323.6150615110707)
    testSplitMinimumStrokedistance(sessionManager, 7.783690683957188)
    testSplitAverageStrokedistance(sessionManager, 8.276282756662464)
    testSplitMaximumStrokedistance(sessionManager, 8.648876538818074)
    testSplitMinimumStrokerate(sessionManager, 26.06112916090677)
    testSplitAverageStrokerate(sessionManager, 26.56482741163621)
    testSplitMaximumStrokerate(sessionManager, 27.7589108235975)
    testSplitMinimumDragfactor(sessionManager, 487.3247748342583)
    testSplitAverageDragfactor(sessionManager, 505.78219471999313)
    testSplitMaximumDragfactor(sessionManager, 554.7513025707027)
  }, 15000)

  /**
   * @description Test behaviour for the NordicTrack RX800 in a single interval session with a float Distance target
   */
  test('NordicT_RX800_04: sample data for NordicTrack RX800 should produce plausible results for a 78.9 meter session', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.NordicTrack_RX800)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'distance',
      targetDistance: 78.9
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'distance')
    testSessionDistanceTarget(sessionManager, 78.9)
    testIntervalType(sessionManager, 'distance')
    testIntervalDistanceTarget(sessionManager, 78.9)
    testSplitType(sessionManager, 'distance')
    testSplitDistanceTarget(sessionManager, 78.9)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/RX800.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, false)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 21.791067501999994)
    testTotalLinearDistance(sessionManager, 78.95576593707571)
    testTotalWork(sessionManager, 3134.975721539266)
    testTotalCalories(sessionManager, 4.801613455204062)
    testTotalCaloriesPerMinute(sessionManager, 12.921205274284567)
    testTotalCaloriesPerHour (sessionManager, 775.2723164570741)
    testTotalNumberOfStrokes(sessionManager, 9)
    testStrokeState(sessionManager, 'Stopped')
    testStrokeWork(sessionManager, undefined)
    testStrokeCalories(sessionManager, undefined)
    testCycleDistance(sessionManager, undefined)
    testCycleStrokeRate(sessionManager, undefined)
    testCycleDuration(sessionManager, undefined)
    testCycleLinearVelocity(sessionManager, undefined)
    testCyclePace(sessionManager, Infinity)
    testCyclePower(sessionManager, undefined)
    testDriveLastStartTime (sessionManager, 20.24632183399998)
    testDriveDuration(sessionManager, undefined)
    testDriveLength(sessionManager, undefined)
    testDriveDistance(sessionManager, undefined)
    testDriveAverageHandleForce(sessionManager, undefined)
    testDrivePeakHandleForce(sessionManager, undefined)
    testDrivePeakHandleForcePosition(sessionManager, undefined)
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined)
    testDragFactor(sessionManager, 494.87528651957496)

    // Test session metrics
    testSessionType(sessionManager, 'distance')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 21.791067501999994)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, 21.818044402610806)
    testSessionTimeSpentTotal(sessionManager, 21.791067501999994)
    testSessionTimeSpentMoving(sessionManager, 21.791067501999994)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 78.95576593707571)
    testSessionDistanceToEnd(sessionManager, -0.055765937075705097) // This is a testing artifact)
    testSessionDistanceTarget(sessionManager, 78.9)
    testSessionDistanceProjectedEnd(sessionManager, 78.9)
    testSessionWorkSinceStart(sessionManager, 3134.975721539266)
    testSessionCaloriesSinceStart(sessionManager, 4.801613455204062)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 9)
    testSessionMinimumPace(sessionManager, 147.552517903513)
    testSessionAveragePace(sessionManager, 137.99541580893865)
    testSessionMaximumPace(sessionManager, 132.0931712708641)
    testSessionMinimumLinearVelocity(sessionManager, 3.388623976765738)
    testSessionAverageLinearVelocity(sessionManager, 3.623308767678734)
    testSessionMaximumLinearVelocity(sessionManager, 3.7852070261431097)
    testSessionMinimumPower(sessionManager, 108.95023457877265)
    testSessionAveragePower(sessionManager, 137.68946461917886)
    testSessionMaximumPower(sessionManager, 151.85661245533947)
    testSessionMinimumaverageForce(sessionManager, 236.3649553001614)
    testSessionAverageaverageForce(sessionManager, 270.36914331951226)
    testSessionMaximumaverageForce(sessionManager, 323.6150615110707)
    testSessionMinimumStrokedistance(sessionManager, 7.783690683957188)
    testSessionAverageStrokedistance(sessionManager, 8.276282756662464)
    testSessionMaximumStrokedistance(sessionManager, 8.648876538818074)
    testSessionMinimumStrokerate(sessionManager, 26.06112916090677)
    testSessionAverageStrokerate(sessionManager, 26.56482741163621)
    testSessionMaximumStrokerate(sessionManager, 27.7589108235975)
    testSessionMinimumDragfactor(sessionManager, 487.3247748342583)
    testSessionAverageDragfactor(sessionManager, 505.78219471999313)
    testSessionMaximumDragfactor(sessionManager, 554.7513025707027)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'distance')
    testIntervalTime(sessionManager, 21.791067501999994)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, 21.818044402610806)
    testIntervalTimeSpentTotal(sessionManager, 21.791067501999994)
    testIntervalTimeSpentMoving(sessionManager, 21.791067501999994)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 78.95576593707571)
    testIntervalDistanceToEnd(sessionManager, -0.055765937075705097) // This is a testing artifact
    testIntervalDistanceTarget(sessionManager, 78.9)
    testIntervalDistanceProjectedEnd(sessionManager, 78.9)
    testIntervalWorkSinceStart(sessionManager, 3134.975721539266)
    testIntervalCaloriesSinceStart(sessionManager, 4.801613455204062)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 9)
    testIntervalMinimumPace(sessionManager, 147.552517903513)
    testIntervalAveragePace(sessionManager, 137.99541580893865)
    testIntervalMaximumPace(sessionManager, 132.0931712708641)
    testIntervalMinimumLinearVelocity(sessionManager, 3.388623976765738)
    testIntervalAverageLinearVelocity(sessionManager, 3.623308767678734)
    testIntervalMaximumLinearVelocity(sessionManager, 3.7852070261431097)
    testIntervalMinimumPower(sessionManager, 108.95023457877265)
    testIntervalAveragePower(sessionManager, 137.68946461917886)
    testIntervalMaximumPower(sessionManager, 151.85661245533947)
    testIntervalMinimumaverageForce(sessionManager, 236.3649553001614)
    testIntervalAverageaverageForce(sessionManager, 270.36914331951226)
    testIntervalMaximumaverageForce(sessionManager, 323.6150615110707)
    testIntervalMinimumStrokedistance(sessionManager, 7.783690683957188)
    testIntervalAverageStrokedistance(sessionManager, 8.276282756662464)
    testIntervalMaximumStrokedistance(sessionManager, 8.648876538818074)
    testIntervalMinimumStrokerate(sessionManager, 26.06112916090677)
    testIntervalAverageStrokerate(sessionManager, 26.56482741163621)
    testIntervalMaximumStrokerate(sessionManager, 27.7589108235975)
    testIntervalMinimumDragfactor(sessionManager, 487.3247748342583)
    testIntervalAverageDragfactor(sessionManager, 505.78219471999313)
    testIntervalMaximumDragfactor(sessionManager, 554.7513025707027)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'distance')
    testSplitTime(sessionManager, 21.791067501999994)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, 21.818044402610806)
    testSplitTimeSpentTotal(sessionManager, 21.791067501999994)
    testSplitTimeSpentMoving(sessionManager, 21.791067501999994)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 78.95576593707571)
    testSplitDistanceToEnd(sessionManager, -0.055765937075705097) // This is a testing artifact
    testSplitDistanceTarget(sessionManager, 78.9)
    testSplitDistanceProjectedEnd(sessionManager, 78.9)
    testSplitWorkSinceStart(sessionManager, 3134.975721539266)
    testSplitCaloriesSinceStart(sessionManager, 4.801613455204062)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 9)
    testSplitMinimumPace(sessionManager, 147.552517903513)
    testSplitAveragePace(sessionManager, 137.99541580893865)
    testSplitMaximumPace(sessionManager, 132.0931712708641)
    testSplitMinimumLinearVelocity(sessionManager, 3.388623976765738)
    testSplitAverageLinearVelocity(sessionManager, 3.623308767678734)
    testSplitMaximumLinearVelocity(sessionManager, 3.7852070261431097)
    testSplitMinimumPower(sessionManager, 108.95023457877265)
    testSplitAveragePower(sessionManager, 137.68946461917886)
    testSplitMaximumPower(sessionManager, 151.85661245533947)
    testSplitMinimumaverageForce(sessionManager, 236.3649553001614)
    testSplitAverageaverageForce(sessionManager, 270.36914331951226)
    testSplitMaximumaverageForce(sessionManager, 323.6150615110707)
    testSplitMinimumStrokedistance(sessionManager, 7.783690683957188)
    testSplitAverageStrokedistance(sessionManager, 8.276282756662464)
    testSplitMaximumStrokedistance(sessionManager, 8.648876538818074)
    testSplitMinimumStrokerate(sessionManager, 26.06112916090677)
    testSplitAverageStrokerate(sessionManager, 26.56482741163621)
    testSplitMaximumStrokerate(sessionManager, 27.7589108235975)
    testSplitMinimumDragfactor(sessionManager, 487.3247748342583)
    testSplitAverageDragfactor(sessionManager, 505.78219471999313)
    testSplitMaximumDragfactor(sessionManager, 554.7513025707027)
  }, 15000)
})

/**
 * @description Test against the Merarch R50
 * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/discussions/140|this discussion}
 */
describe('Test of the SessionManager with recorded data of a Merarch R50', () => {
  /**
   * @description Test against the Merarch R50 for 500 meters
   */
  test('Merarch_R50_01: Data with Merarch R50 should produce plausible results for a 500 meter session', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Merach_R50)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    testSessionType(sessionManager, 'justrow')
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'distance',
      targetDistance: 500,
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'distance')
    testSessionDistanceTarget(sessionManager, 500)
    testIntervalType(sessionManager, 'distance')
    testIntervalDistanceTarget(sessionManager, 500)
    testSplitType(sessionManager, 'distance')
    testSplitDistanceTarget(sessionManager, 100)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/Merach_R50_510m.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, false)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 125.54233700000009)
    testTotalLinearDistance(sessionManager, 500.10982375428705)
    testTotalWork(sessionManager, 22858.271611266235)
    testTotalCalories(sessionManager, 32.2316439035869)
    testTotalCaloriesPerMinute(sessionManager, 15.53667429236037)
    testTotalCaloriesPerHour (sessionManager, 932.2004575416219)
    testTotalNumberOfStrokes(sessionManager, 49)
    testStrokeState(sessionManager, 'Stopped')
    testStrokeWork(sessionManager, undefined)
    testStrokeCalories(sessionManager, undefined)
    testCycleDistance(sessionManager, undefined)
    testCycleStrokeRate(sessionManager, undefined)
    testCycleDuration(sessionManager, undefined)
    testCycleLinearVelocity(sessionManager, undefined)
    testCyclePace(sessionManager, Infinity)
    testCyclePower(sessionManager, undefined)
    testDriveLastStartTime (sessionManager, 123.22668199999998)
    testDriveDuration(sessionManager, undefined)
    testDriveLength(sessionManager, undefined)
    testDriveDistance(sessionManager, undefined)
    testDriveAverageHandleForce(sessionManager, undefined)
    testDrivePeakHandleForce(sessionManager, undefined)
    testDrivePeakHandleForcePosition(sessionManager, undefined)
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined)
    testDragFactor(sessionManager, 123.72036867724047)

    // Test session metrics
    testSessionType(sessionManager, 'distance')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 125.54233700000009)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, 125.52988130937784)
    testSessionTimeSpentTotal(sessionManager, 125.54233700000009)
    testSessionTimeSpentMoving(sessionManager, 125.54233700000009)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 500.10982375428705)
    testSessionDistanceToEnd(sessionManager, -0.10982375428704927)
    testSessionDistanceTarget(sessionManager, 500)
    testSessionDistanceProjectedEnd(sessionManager, 500)
    testSessionWorkSinceStart(sessionManager, 22858.271611266235)
    testSessionCaloriesSinceStart(sessionManager, 32.2316439035869)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 49)
    testSessionMinimumPace(sessionManager, 155.62861836885733)
    testSessionAveragePace(sessionManager, 125.51476799392097)
    testSessionMaximumPace(sessionManager, 121.38265698811483)
    testSessionMinimumLinearVelocity(sessionManager, 3.2127767067554616)
    testSessionAverageLinearVelocity(sessionManager, 3.9835949824184547)
    testSessionMaximumLinearVelocity(sessionManager, 4.119204608026973)
    testSessionMinimumPower(sessionManager, 92.8537950533548)
    testSessionAveragePower(sessionManager, 178.8197541331474)
    testSessionMaximumPower(sessionManager, 195.7032937134411)
    testSessionMinimumaverageForce(sessionManager, 316.64221209923386)
    testSessionAverageaverageForce(sessionManager, 367.88995394034066)
    testSessionMaximumaverageForce(sessionManager, 399.4569825652094)
    testSessionMinimumStrokedistance(sessionManager, 9.35909805835184)
    testSessionAverageStrokedistance(sessionManager, 10.055172213422887)
    testSessionMaximumStrokedistance(sessionManager, 10.439915834519544)
    testSessionMinimumStrokerate(sessionManager, 20.5967072044199)
    testSessionAverageStrokerate(sessionManager, 23.823259550880916)
    testSessionMaximumStrokerate(sessionManager, 25.503578789694632)
    testSessionMinimumDragfactor(sessionManager, 123.57572960646846)
    testSessionAverageDragfactor(sessionManager, 124.01114100501454)
    testSessionMaximumDragfactor(sessionManager, 124.90290740776851)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'distance')
    testIntervalTime(sessionManager, 125.54233700000009)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, 125.52988130937784)
    testIntervalTimeSpentTotal(sessionManager, 125.54233700000009)
    testIntervalTimeSpentMoving(sessionManager, 125.54233700000009)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 500.10982375428705)
    testIntervalDistanceToEnd(sessionManager, -0.10982375428704927)
    testIntervalDistanceTarget(sessionManager, 500)
    testIntervalDistanceProjectedEnd(sessionManager, 500)
    testIntervalWorkSinceStart(sessionManager, 22858.271611266235)
    testIntervalCaloriesSinceStart(sessionManager, 32.2316439035869)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 49)
    testIntervalMinimumPace(sessionManager, 155.62861836885733)
    testIntervalAveragePace(sessionManager, 125.51476799392097)
    testIntervalMaximumPace(sessionManager, 121.38265698811483)
    testIntervalMinimumLinearVelocity(sessionManager, 3.2127767067554616)
    testIntervalAverageLinearVelocity(sessionManager, 3.9835949824184547)
    testIntervalMaximumLinearVelocity(sessionManager, 4.119204608026973)
    testIntervalMinimumPower(sessionManager, 92.8537950533548)
    testIntervalAveragePower(sessionManager, 178.8197541331474)
    testIntervalMaximumPower(sessionManager, 195.7032937134411)
    testIntervalMinimumaverageForce(sessionManager, 316.64221209923386)
    testIntervalAverageaverageForce(sessionManager, 367.88995394034066)
    testIntervalMaximumaverageForce(sessionManager, 399.4569825652094)
    testIntervalMinimumStrokedistance(sessionManager, 9.35909805835184)
    testIntervalAverageStrokedistance(sessionManager, 10.055172213422887)
    testIntervalMaximumStrokedistance(sessionManager, 10.439915834519544)
    testIntervalMinimumStrokerate(sessionManager, 20.5967072044199)
    testIntervalAverageStrokerate(sessionManager, 23.823259550880916)
    testIntervalMaximumStrokerate(sessionManager, 25.503578789694632)
    testIntervalMinimumDragfactor(sessionManager, 123.57572960646846)
    testIntervalAverageDragfactor(sessionManager, 124.01114100501454)
    testIntervalMaximumDragfactor(sessionManager, 124.90290740776851)

    // Test split metrics
    testSplitNumber(sessionManager, 4)
    testSplitType(sessionManager, 'distance')
    testSplitTime(sessionManager, 24.70586360135742)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, 24.693407910735175)
    testSplitTimeSpentTotal(sessionManager, 24.70586360135742)
    testSplitTimeSpentMoving(sessionManager, 24.70586360135742)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 100.10982375428705)
    testSplitDistanceToEnd(sessionManager, -0.10982375428704927)
    testSplitDistanceTarget(sessionManager, 100)
    testSplitDistanceProjectedEnd(sessionManager, 100)
    testSplitWorkSinceStart(sessionManager, 4411.1972829795595)
    testSplitCaloriesSinceStart(sessionManager, 6.249361686289088)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 9)
    testSplitMinimumPace(sessionManager, 124.68779498666021)
    testSplitAveragePace(sessionManager, 123.3938023005431)
    testSplitMaximumPace(sessionManager, 123.08980669277861)
    testSplitMinimumLinearVelocity(sessionManager, 4.01001557573051)
    testSplitAverageLinearVelocity(sessionManager, 4.052067370305837)
    testSplitMaximumLinearVelocity(sessionManager, 4.0620747845348095)
    testSplitMinimumPower(sessionManager, 180.54950605537562)
    testSplitAveragePower(sessionManager, 184.342352697116)
    testSplitMaximumPower(sessionManager, 187.67389856037664)
    testSplitMinimumaverageForce(sessionManager, 366.2403163826712)
    testSplitAverageaverageForce(sessionManager, 378.5978735388072)
    testSplitMaximumaverageForce(sessionManager, 396.76279726106765)
    testSplitMinimumStrokedistance(sessionManager, 10.219157657007262)
    testSplitAverageStrokedistance(sessionManager, 10.307277068890379)
    testSplitMaximumStrokedistance(sessionManager, 10.439915834519544)
    testSplitMinimumStrokerate(sessionManager, 23.20711050394371)
    testSplitAverageStrokerate(sessionManager, 23.50680028833368)
    testSplitMaximumStrokerate(sessionManager, 23.725763391265964)
    testSplitMinimumDragfactor(sessionManager, 123.57572960646846)
    testSplitAverageDragfactor(sessionManager, 123.7726440834291)
    testSplitMaximumDragfactor(sessionManager, 123.91828514329394)
  })
})

/**
 * @description Test against the Oartec Slider
 * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/discussions/218|this discussion}
 */
describe('Test of the SessionManager with recorded data of an Oartec Slider', () => {
  test('Oartec_Slider_01: Test for the Oartec Slider on a 190 meters run', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Oartec_Slider)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    testSessionType(sessionManager, 'justrow')
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'distance',
      targetDistance: 190,
      split: {
        type: 'distance',
        targetDistance: 85
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'distance')
    testSessionDistanceTarget(sessionManager, 190)
    testIntervalType(sessionManager, 'distance')
    testIntervalDistanceTarget(sessionManager, 190)
    testSplitType(sessionManager, 'distance')
    testSplitDistanceTarget(sessionManager, 85)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/Oartec_Slider.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, false)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 54.92918354993049)
    testTotalLinearDistance(sessionManager, 190.07481053869824)
    testTotalWork(sessionManager, 7153.571419575379)
    testTotalCalories(sessionManager, 11.39035712399457)
    testTotalCaloriesPerMinute(sessionManager, 13.95182404835462)
    testTotalCaloriesPerHour (sessionManager, 837.1094429012772)
    testTotalNumberOfStrokes(sessionManager, 13)
    testStrokeState(sessionManager, 'Stopped')
    testStrokeWork(sessionManager, undefined)
    testStrokeCalories(sessionManager, undefined)
    testCycleDistance(sessionManager, undefined)
    testCycleStrokeRate(sessionManager, undefined)
    testCycleDuration(sessionManager, undefined)
    testCycleLinearVelocity(sessionManager, undefined)
    testCyclePace(sessionManager, Infinity)
    testCyclePower(sessionManager, undefined)
    testDriveLastStartTime (sessionManager, 44.95099715770728)
    testDriveDuration(sessionManager, undefined)
    testDriveLength(sessionManager, undefined)
    testDriveDistance(sessionManager, undefined)
    testDriveAverageHandleForce(sessionManager, undefined)
    testDrivePeakHandleForce(sessionManager, undefined)
    testDrivePeakHandleForcePosition(sessionManager, undefined)
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined)
    testDragFactor(sessionManager, 171.94929026380075)

    // Test session metrics
    testSessionType(sessionManager, 'distance')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 54.92918354993049)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, 52.16540546804679)
    testSessionTimeSpentTotal(sessionManager, 54.92918354993049)
    testSessionTimeSpentMoving(sessionManager, 54.92918354993049)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 190.07481053869824)
    testSessionDistanceToEnd(sessionManager, -0.0748105386982445)
    testSessionDistanceTarget(sessionManager, 190)
    testSessionDistanceProjectedEnd(sessionManager, 190)
    testSessionWorkSinceStart(sessionManager, 7153.571419575379)
    testSessionCaloriesSinceStart(sessionManager, 11.39035712399457)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 13)
    testSessionMinimumPace(sessionManager, 173.84368253472977)
    testSessionAveragePace(sessionManager, 144.49359016656024)
    testSessionMaximumPace(sessionManager, 130.11026969831894)
    testSessionMinimumLinearVelocity(sessionManager, 2.87614708058265)
    testSessionAverageLinearVelocity(sessionManager, 3.4603611096079865)
    testSessionMaximumLinearVelocity(sessionManager, 3.84289419397353)
    testSessionMinimumPower(sessionManager, 66.61795626935199)
    testSessionAveragePower(sessionManager, 136.9110276444812)
    testSessionMaximumPower(sessionManager, 158.90648830238928)
    testSessionMinimumaverageForce(sessionManager, 276.5957388517892)
    testSessionAverageaverageForce(sessionManager, 355.03571490483915)
    testSessionMaximumaverageForce(sessionManager, 403.71480263629695)
    testSessionMinimumStrokedistance(sessionManager, 9.981892953126978)
    testSessionAverageStrokedistance(sessionManager, 12.648162887298414)
    testSessionMaximumStrokedistance(sessionManager, 13.50802218544164)
    testSessionMinimumStrokerate(sessionManager, 16.873667591512298)
    testSessionAverageStrokerate(sessionManager, 17.268244785504283)
    testSessionMaximumStrokerate(sessionManager, 17.75547384664301)
    testSessionMinimumDragfactor(sessionManager, 171.4284485597983)
    testSessionAverageDragfactor(sessionManager, 172.9495669297777)
    testSessionMaximumDragfactor(sessionManager, 176.21230476534285)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'distance')
    testIntervalTime(sessionManager, 54.92918354993049)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, 52.16540546804679)
    testIntervalTimeSpentTotal(sessionManager, 54.92918354993049)
    testIntervalTimeSpentMoving(sessionManager, 54.92918354993049)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 190.07481053869824)
    testIntervalDistanceToEnd(sessionManager, -0.0748105386982445)
    testIntervalDistanceTarget(sessionManager, 190)
    testIntervalDistanceProjectedEnd(sessionManager, 190)
    testIntervalWorkSinceStart(sessionManager, 7153.571419575379)
    testIntervalCaloriesSinceStart(sessionManager, 11.39035712399457)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 13)
    testIntervalMinimumPace(sessionManager, 173.84368253472977)
    testIntervalAveragePace(sessionManager, 144.49359016656024)
    testIntervalMaximumPace(sessionManager, 130.11026969831894)
    testIntervalMinimumLinearVelocity(sessionManager, 2.87614708058265)
    testIntervalAverageLinearVelocity(sessionManager, 3.4603611096079865)
    testIntervalMaximumLinearVelocity(sessionManager, 3.84289419397353)
    testIntervalMinimumPower(sessionManager, 66.61795626935199)
    testIntervalAveragePower(sessionManager, 136.9110276444812)
    testIntervalMaximumPower(sessionManager, 158.90648830238928)
    testIntervalMinimumaverageForce(sessionManager, 276.5957388517892)
    testIntervalAverageaverageForce(sessionManager, 355.03571490483915)
    testIntervalMaximumaverageForce(sessionManager, 403.71480263629695)
    testIntervalMinimumStrokedistance(sessionManager, 9.981892953126978)
    testIntervalAverageStrokedistance(sessionManager, 12.648162887298414)
    testIntervalMaximumStrokedistance(sessionManager, 13.50802218544164)
    testIntervalMinimumStrokerate(sessionManager, 16.873667591512298)
    testIntervalAverageStrokerate(sessionManager, 17.268244785504283)
    testIntervalMaximumStrokerate(sessionManager, 17.75547384664301)
    testIntervalMinimumDragfactor(sessionManager, 171.4284485597983)
    testIntervalAverageDragfactor(sessionManager, 172.9495669297777)
    testIntervalMaximumDragfactor(sessionManager, 176.21230476534285)

    // Test split metrics
    testSplitNumber(sessionManager, 2)
    testSplitType(sessionManager, 'distance')
    testSplitTime(sessionManager, 7.97663516996078)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, 21.899727527351374)
    testSplitTimeSpentTotal(sessionManager, 7.97663516996078)
    testSplitTimeSpentMoving(sessionManager, 7.97663516996078)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 20.074810538698244)
    testSplitDistanceToEnd(sessionManager, 64.92518946130176)
    testSplitDistanceTarget(sessionManager, 85)
    testSplitDistanceProjectedEnd(sessionManager, 85)
    testSplitWorkSinceStart(sessionManager, 0) // ToDo: explain this
    testSplitCaloriesSinceStart(sessionManager, 0.6647195974967328)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 0)
    testSplitMinimumPace(sessionManager, Infinity)
    testSplitAveragePace(sessionManager, 198.67273851935505) // ToDo: explain this
    testSplitMaximumPace(sessionManager, Infinity)
    testSplitMinimumLinearVelocity(sessionManager, undefined)
    testSplitAverageLinearVelocity(sessionManager, 2.5167016054962623)
    testSplitMaximumLinearVelocity(sessionManager, undefined)
    testSplitMinimumPower(sessionManager, undefined)
    testSplitAveragePower(sessionManager, undefined)
    testSplitMaximumPower(sessionManager, undefined)
    testSplitMinimumaverageForce(sessionManager, undefined)
    testSplitAverageaverageForce(sessionManager, undefined)
    testSplitMaximumaverageForce(sessionManager, undefined)
    testSplitMinimumStrokedistance(sessionManager, undefined)
    testSplitAverageStrokedistance(sessionManager, undefined)
    testSplitMaximumStrokedistance(sessionManager, undefined)
    testSplitMinimumStrokerate(sessionManager, undefined)
    testSplitAverageStrokerate(sessionManager, undefined)
    testSplitMaximumStrokerate(sessionManager, undefined)
    testSplitMinimumDragfactor(sessionManager, undefined)
    testSplitAverageDragfactor(sessionManager, undefined)
    testSplitMaximumDragfactor(sessionManager, undefined)
  })
})

/**
 * @description Test against the Schwinn Windrigger
 * Additionally tests the calorie split
 * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/discussions/159|this discussion}
 */
describe('Test of the SessionManager with recorded data of a Schwinn Windrigger', () => {
  test('Schwinn_Wndrggr_01: Data for the Schwinn Windrigger should produce plausible results for 120 seconds run', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Schwinn_Windrigger)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    testSessionType(sessionManager, 'justrow')
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetTime: 120,
      split: {
        type: 'calories',
        targetCalories: 3.14
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'time')
    testSessionMovingTimeTarget(sessionManager, 120)
    testIntervalType(sessionManager, 'time')
    testIntervalMovingTimeTarget(sessionManager, 120)
    testSplitType(sessionManager, 'calories')
    testSplitCaloriesTarget(sessionManager, 3.14)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/Schwinn_Windrigger.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, false)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 120.01874599999996)
    testTotalLinearDistance(sessionManager, 432.4700898995197)
    testTotalWork(sessionManager, 18505.714584455673)
    testTotalCalories(sessionManager, 27.62605224710064)
    testTotalCaloriesPerMinute(sessionManager, 14.984433186874735)
    testTotalCaloriesPerHour (sessionManager, 899.0659912124843)
    testTotalNumberOfStrokes(sessionManager, 46)
    testStrokeState(sessionManager, 'Stopped')
    testStrokeWork(sessionManager, undefined)
    testStrokeCalories(sessionManager, undefined)
    testCycleDistance(sessionManager, undefined)
    testCycleStrokeRate(sessionManager, undefined)
    testCycleDuration(sessionManager, undefined)
    testCycleLinearVelocity(sessionManager, undefined)
    testCyclePace(sessionManager, Infinity)
    testCyclePower(sessionManager, undefined)
    testDriveLastStartTime (sessionManager, 111.44649600000002)
    testDriveDuration(sessionManager, undefined)
    testDriveLength(sessionManager, undefined)
    testDriveDistance(sessionManager, undefined)
    testDriveAverageHandleForce(sessionManager, undefined)
    testDrivePeakHandleForce(sessionManager, undefined)
    testDrivePeakHandleForcePosition(sessionManager, undefined)
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined)
    testDragFactor(sessionManager, 231.77198760013684)

    // Test session metrics
    testSessionType(sessionManager, 'time')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 120.01874599999996)
    testSessionMovingTimeTarget(sessionManager, 120)
    testSessionMovingTimeToEnd(sessionManager, -0.018745999999964624)
    testSessionMovingTimeProjectedEnd(sessionManager, 120)
    testSessionTimeSpentTotal(sessionManager, 120.01874599999996)
    testSessionTimeSpentMoving(sessionManager, 120.01874599999996)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 432.4700898995197)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, 440.9596220124339)
    testSessionWorkSinceStart(sessionManager, 18505.714584455673)
    testSessionCaloriesSinceStart(sessionManager, 27.62605224710064)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 46)
    testSessionMinimumPace(sessionManager, 185.62267180949195)
    testSessionAveragePace(sessionManager, 138.7595914758928)
    testSessionMaximumPace(sessionManager, 112.91557638205104)
    testSessionMinimumLinearVelocity(sessionManager, 2.693636478377811)
    testSessionAverageLinearVelocity(sessionManager, 3.6033545117986803)
    testSessionMaximumLinearVelocity(sessionManager, 4.428087036532894)
    testSessionMinimumPower(sessionManager, 54.81379046546646)
    testSessionAveragePower(sessionManager, 165.57263324733944)
    testSessionMaximumPower(sessionManager, 243.1133954549973)
    testSessionMinimumaverageForce(sessionManager, 233.74133055645098)
    testSessionAverageaverageForce(sessionManager, 426.33344641852705)
    testSessionMaximumaverageForce(sessionManager, 592.4561449782775)
    testSessionMinimumStrokedistance(sessionManager, 6.51828805330089)
    testSessionAverageStrokedistance(sessionManager, 8.880336917368908)
    testSessionMaximumStrokedistance(sessionManager, 16.115793211309366)
    testSessionMinimumStrokerate(sessionManager, 10.96166204373795)
    testSessionAverageStrokerate(sessionManager, 26.21202909627133)
    testSessionMaximumStrokerate(sessionManager, 28.94477481688812)
    testSessionMinimumDragfactor(sessionManager, 212.41999284501904)
    testSessionAverageDragfactor(sessionManager, 219.19542458269484)
    testSessionMaximumDragfactor(sessionManager, 233.87086745783043)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'time')
    testIntervalTime(sessionManager, 120.01874599999996)
    testIntervalMovingTimeTarget(sessionManager, 120)
    testIntervalMovingTimeToEnd(sessionManager, -0.018745999999964624)
    testIntervalMovingTimeProjectedEnd(sessionManager, 120)
    testIntervalTimeSpentTotal(sessionManager, 120.01874599999996)
    testIntervalTimeSpentMoving(sessionManager, 120.01874599999996)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 432.4700898995197)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, 440.9596220124339)
    testIntervalWorkSinceStart(sessionManager, 18505.714584455673)
    testIntervalCaloriesSinceStart(sessionManager, 27.62605224710064)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 46)
    testIntervalMinimumPace(sessionManager, 185.62267180949195)
    testIntervalAveragePace(sessionManager, 138.7595914758928)
    testIntervalMaximumPace(sessionManager, 112.91557638205104)
    testIntervalMinimumLinearVelocity(sessionManager, 2.693636478377811)
    testIntervalAverageLinearVelocity(sessionManager, 3.6033545117986803)
    testIntervalMaximumLinearVelocity(sessionManager, 4.428087036532894)
    testIntervalMinimumPower(sessionManager, 54.81379046546646)
    testIntervalAveragePower(sessionManager, 165.57263324733944)
    testIntervalMaximumPower(sessionManager, 243.1133954549973)
    testIntervalMinimumaverageForce(sessionManager, 233.74133055645098)
    testIntervalAverageaverageForce(sessionManager, 426.33344641852705)
    testIntervalMaximumaverageForce(sessionManager, 592.4561449782775)
    testIntervalMinimumStrokedistance(sessionManager, 6.51828805330089)
    testIntervalAverageStrokedistance(sessionManager, 8.880336917368908)
    testIntervalMaximumStrokedistance(sessionManager, 16.115793211309366)
    testIntervalMinimumStrokerate(sessionManager, 10.96166204373795)
    testIntervalAverageStrokerate(sessionManager, 26.21202909627133)
    testIntervalMaximumStrokerate(sessionManager, 28.94477481688812)
    testIntervalMinimumDragfactor(sessionManager, 212.41999284501904)
    testIntervalAverageDragfactor(sessionManager, 219.19542458269484)
    testIntervalMaximumDragfactor(sessionManager, 233.87086745783043)

    // Test split metrics
    testSplitNumber(sessionManager, 8)
    testSplitType(sessionManager, 'calories')
    testSplitTime(sessionManager, 19.26747744616017)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, 15.293977359347352)
    testSplitTimeSpentTotal(sessionManager, 19.26747744616017)
    testSplitTimeSpentMoving(sessionManager, 19.26747744616017)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 48.62501971699868)
    testSplitDistanceToEnd(sessionManager, undefined)
    testSplitDistanceTarget(sessionManager, undefined)
    testSplitDistanceProjectedEnd(sessionManager, 45.21316122954579)
    testSplitWorkSinceStart(sessionManager, 945.4505829166555)
    testSplitCaloriesSinceStart(sessionManager, 2.5060522471006372)
    testSplitCaloriesTarget(sessionManager, 3.14)
    testSplitCaloriesToEnd(sessionManager, 0.6339477528993633)
    testSplitNumberOfStrokes(sessionManager, 5)
    testSplitMinimumPace(sessionManager, 185.62267180949195)
    testSplitAveragePace(sessionManager, 198.1230810629832) // ToDo: Find out why this isn't between Min and Max pace
    testSplitMaximumPace(sessionManager, 166.7416501815793)
    testSplitMinimumLinearVelocity(sessionManager, 2.693636478377811)
    testSplitAverageLinearVelocity(sessionManager, 2.5236837490986237) // ToDo: Find out why this isn't between Min and Max velocity
    testSplitMaximumLinearVelocity(sessionManager, 2.9986509036914715)
    testSplitMinimumPower(sessionManager, 54.81379046546646)
    testSplitAveragePower(sessionManager, 69.01996621236127)
    testSplitMaximumPower(sessionManager, 75.4983777072854)
    testSplitMinimumaverageForce(sessionManager, 251.95578132186637)
    testSplitAverageaverageForce(sessionManager, 260.10714874927856)
    testSplitMaximumaverageForce(sessionManager, 271.78336864397187)
    testSplitMinimumStrokedistance(sessionManager, 6.51828805330089)
    testSplitAverageStrokedistance(sessionManager, 7.631750875535699)
    testSplitMaximumStrokedistance(sessionManager, 11.183020781436447)
    testSplitMinimumStrokerate(sessionManager, 14.862162729535287)
    testSplitAverageStrokerate(sessionManager, 23.316353272640193)
    testSplitMaximumStrokerate(sessionManager, 24.818001323626664)
    testSplitMinimumDragfactor(sessionManager, 227.5280464182547)
    testSplitAverageDragfactor(sessionManager, 231.41264380092215)
    testSplitMaximumDragfactor(sessionManager, 233.87086745783043)
  })
})

/**
 * @description Test behaviour for the Sportstech WRX700
 */
describe('Test of the SessionManager with recorded data of a Sportstech WRX700', () => {
  /**
   * @description Test behaviour for the Sportstech WRX700 in a 'Just Row' session
   */
  test('Sportstech_WRX700_01: sample data for Sportstech WRX700 should produce plausible results for a short unlimited run', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Sportstech_WRX700)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    testSessionType(sessionManager, 'justrow')
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/WRX700_2magnets.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, true) // The recording stops abrubtly, and SessionManager's watchdog hasn't kicked in yet
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 46.302522627)
    testTotalLinearDistance(sessionManager, 165.58832475070278)
    testTotalWork(sessionManager, 9746.777196770621)
    testTotalCalories(sessionManager, 13.141188501555353)
    testTotalCaloriesPerMinute(sessionManager, 16.06317491734452)
    testTotalCaloriesPerHour (sessionManager, 963.7904950406711)
    testTotalNumberOfStrokes(sessionManager, 15)
    testStrokeState(sessionManager, 'Recovery')
    testStrokeWork(sessionManager, 763.087631138962)
    testStrokeCalories(sessionManager, 0.9544143736859164)
    testCycleDistance(sessionManager, 10.968457408700388)
    testCycleStrokeRate(sessionManager, 21.96216589358063)
    testCycleDuration(sessionManager, 2.731970985500002)
    testCycleLinearVelocity(sessionManager, 4.015620240977591)
    testCyclePace(sessionManager, 124.51376624156981)
    testCyclePower(sessionManager, 181.32184485208828)
    testDriveLastStartTime (sessionManager, 42.953401899000006)
    testDriveDuration(sessionManager, 1.297822779999997)
    testDriveLength(sessionManager, 1.7592918860102864)
    testDriveDistance(sessionManager, 5.661139307716341)
    testDriveAverageHandleForce(sessionManager, 479.6985572882585)
    testDrivePeakHandleForce(sessionManager, 634.0186435722229)
    testDrivePeakHandleForcePosition(sessionManager, 0.3333333333333333)
    testDriveHandleForceCurve(sessionManager, [151.7892581072506, 432.7694936039692, 634.0186435722229, 628.555731718176, 603.5135514908408, 546.7321858115961, 360.51103671375336])
    testDriveHandleVelocityCurve(sessionManager, [0.7292359631806299, 0.5734175339510126, 1.0880162236479578, 1.684324682069787, 1.9274225658685376, 2.108316763790339, 2.2206385162946702, 2.2474105077938162])
    testDriveHandlePowerCurve(sessionManager, [11.32779606799953, 87.03862206411337, 470.8602301410296, 1067.893250261102, 1211.492501219623, 1272.3977377827835, 1214.094549911205, 810.2162920861316])
    testRecoveryDuration(sessionManager, 1.332040928000005)
    testDragFactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test session metrics
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'Rowing')
    testSessionTime(sessionManager, 46.302522627)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, undefined)
    testSessionTimeSpentTotal(sessionManager, 46.302522627)
    testSessionTimeSpentMoving(sessionManager, 46.302522627)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 165.58832475070278)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, undefined)
    testSessionWorkSinceStart(sessionManager, 9746.777196770621)
    testSessionCaloriesSinceStart(sessionManager, 13.141188501555353)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 15)
    testSessionMinimumPace(sessionManager, 180.24261586109614)
    testSessionAveragePace(sessionManager, 139.81215975434733)
    testSessionMaximumPace(sessionManager, 115.80722039956261)
    testSessionMinimumLinearVelocity(sessionManager, 2.7740387455612865)
    testSessionAverageLinearVelocity(sessionManager, 3.5762268523604077)
    testSessionMaximumLinearVelocity(sessionManager, 4.317520084454841)
    testSessionMinimumPower(sessionManager, 59.79167863880113)
    testSessionAveragePower(sessionManager, 141.54132092961044)
    testSessionMaximumPower(sessionManager, 225.37999917458814)
    testSessionMinimumaverageForce(sessionManager, 170.24085327791036)
    testSessionAverageaverageForce(sessionManager, 367.086220651925)
    testSessionMaximumaverageForce(sessionManager, 512.2138267191765)
    testSessionMinimumStrokedistance(sessionManager, 8.491708961574506)
    testSessionAverageStrokedistance(sessionManager, 10.370621576635525)
    testSessionMaximumStrokedistance(sessionManager, 11.32227861543267)
    testSessionMinimumStrokerate(sessionManager, 17.11018345586753)
    testSessionAverageStrokerate(sessionManager, 20.973328465999273)
    testSessionMaximumStrokerate(sessionManager, 23.947414069812904)
    testSessionMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'justrow')
    testIntervalTime(sessionManager, 46.302522627)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined)
    testIntervalTimeSpentTotal(sessionManager, 46.302522627)
    testIntervalTimeSpentMoving(sessionManager, 46.302522627)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 165.58832475070278)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, undefined)
    testIntervalWorkSinceStart(sessionManager, 9746.777196770621)
    testIntervalCaloriesSinceStart(sessionManager, 13.141188501555353)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 15)
    testIntervalMinimumPace(sessionManager, 180.24261586109614)
    testIntervalAveragePace(sessionManager, 139.81215975434733)
    testIntervalMaximumPace(sessionManager, 115.80722039956261)
    testIntervalMinimumLinearVelocity(sessionManager, 2.7740387455612865)
    testIntervalAverageLinearVelocity(sessionManager, 3.5762268523604077)
    testIntervalMaximumLinearVelocity(sessionManager, 4.317520084454841)
    testIntervalMinimumPower(sessionManager, 59.79167863880113)
    testIntervalAveragePower(sessionManager, 141.54132092961044)
    testIntervalMaximumPower(sessionManager, 225.37999917458814)
    testIntervalMinimumaverageForce(sessionManager, 170.24085327791036)
    testIntervalAverageaverageForce(sessionManager, 367.086220651925)
    testIntervalMaximumaverageForce(sessionManager, 512.2138267191765)
    testIntervalMinimumStrokedistance(sessionManager, 8.491708961574506)
    testIntervalAverageStrokedistance(sessionManager, 10.370621576635525)
    testIntervalMaximumStrokedistance(sessionManager, 11.32227861543267)
    testIntervalMinimumStrokerate(sessionManager, 17.11018345586753)
    testIntervalAverageStrokerate(sessionManager, 20.973328465999273)
    testIntervalMaximumStrokerate(sessionManager, 23.947414069812904)
    testIntervalMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'justrow')
    testSplitTime(sessionManager, 46.302522627)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, undefined)
    testSplitTimeSpentTotal(sessionManager, 46.302522627)
    testSplitTimeSpentMoving(sessionManager, 46.302522627)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 165.58832475070278)
    testSplitDistanceToEnd(sessionManager, undefined)
    testSplitDistanceTarget(sessionManager, undefined)
    testSplitDistanceProjectedEnd(sessionManager, undefined)
    testSplitWorkSinceStart(sessionManager, 9746.777196770621)
    testSplitCaloriesSinceStart(sessionManager, 13.141188501555353)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 15)
    testSplitMinimumPace(sessionManager, 180.24261586109614)
    testSplitAveragePace(sessionManager, 139.81215975434733)
    testSplitMaximumPace(sessionManager, 115.80722039956261)
    testSplitMinimumLinearVelocity(sessionManager, 2.7740387455612865)
    testSplitAverageLinearVelocity(sessionManager, 3.5762268523604077)
    testSplitMaximumLinearVelocity(sessionManager, 4.317520084454841)
    testSplitMinimumPower(sessionManager, 59.79167863880113)
    testSplitAveragePower(sessionManager, 141.54132092961044)
    testSplitMaximumPower(sessionManager, 225.37999917458814)
    testSplitMinimumaverageForce(sessionManager, 170.24085327791036)
    testSplitAverageaverageForce(sessionManager, 367.086220651925)
    testSplitMaximumaverageForce(sessionManager, 512.2138267191765)
    testSplitMinimumStrokedistance(sessionManager, 8.491708961574506)
    testSplitAverageStrokedistance(sessionManager, 10.370621576635525)
    testSplitMaximumStrokedistance(sessionManager, 11.32227861543267)
    testSplitMinimumStrokerate(sessionManager, 17.11018345586753)
    testSplitAverageStrokerate(sessionManager, 20.973328465999273)
    testSplitMaximumStrokerate(sessionManager, 23.947414069812904)
    testSplitMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
  })

  /**
   * @description Test behaviour for the Sportstech WRX700 in a single interval session with a Distance target
   */
  test('Sportstech_WRX700_02: sample data for Sportstech WRX700 should produce plausible results for a 150 meter session, with sessionManager reset', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Sportstech_WRX700)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    testSessionType(sessionManager, 'justrow')
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'distance',
      targetDistance: 100
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'distance')
    testSessionDistanceTarget(sessionManager, 100)
    testIntervalType(sessionManager, 'distance')
    testIntervalDistanceTarget(sessionManager, 100)
    testSplitType(sessionManager, 'distance')
    testSplitDistanceTarget(sessionManager, 100)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    sessionManager.handleCommand('reset')

    testSessionType(sessionManager, 'justrow')
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    intervalSettings[0] = {
      type: 'distance',
      targetDistance: 165
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'distance')
    testSessionDistanceTarget(sessionManager, 165)
    testIntervalType(sessionManager, 'distance')
    testIntervalDistanceTarget(sessionManager, 165)
    testSplitType(sessionManager, 'distance')
    testSplitDistanceTarget(sessionManager, 165)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/WRX700_2magnets.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, true) // The recording stops abrubtly, and SessionManager's watchdog hasn't kicked in yet
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 46.302522627)
    testTotalLinearDistance(sessionManager, 165.58832475070278)
    testTotalWork(sessionManager, 9746.777196770621)
    testTotalCalories(sessionManager, 13.141188501555353)
    testTotalCaloriesPerMinute(sessionManager, 16.06317491734452)
    testTotalCaloriesPerHour (sessionManager, 963.7904950406711)
    testTotalNumberOfStrokes(sessionManager, 15)
    testStrokeState(sessionManager, 'Recovery')
    testStrokeWork(sessionManager, 763.087631138962)
    testStrokeCalories(sessionManager, 0.9544143736859164)
    testCycleDistance(sessionManager, 10.968457408700388)
    testCycleStrokeRate(sessionManager, 21.96216589358063)
    testCycleDuration(sessionManager, 2.731970985500002)
    testCycleLinearVelocity(sessionManager, 4.015620240977591)
    testCyclePace(sessionManager, 124.51376624156981)
    testCyclePower(sessionManager, 181.32184485208828)
    testDriveLastStartTime (sessionManager, 42.953401899000006)
    testDriveDuration(sessionManager, 1.297822779999997)
    testDriveLength(sessionManager, 1.7592918860102864)
    testDriveDistance(sessionManager, 5.661139307716341)
    testDriveAverageHandleForce(sessionManager, 479.6985572882585)
    testDrivePeakHandleForce(sessionManager, 634.0186435722229)
    testDrivePeakHandleForcePosition(sessionManager, 0.3333333333333333)
    testDriveHandleForceCurve(sessionManager, [151.7892581072506, 432.7694936039692, 634.0186435722229, 628.555731718176, 603.5135514908408, 546.7321858115961, 360.51103671375336])
    testDriveHandleVelocityCurve(sessionManager, [0.7292359631806299, 0.5734175339510126, 1.0880162236479578, 1.684324682069787, 1.9274225658685376, 2.108316763790339, 2.2206385162946702, 2.2474105077938162])
    testDriveHandlePowerCurve(sessionManager, [11.32779606799953, 87.03862206411337, 470.8602301410296, 1067.893250261102, 1211.492501219623, 1272.3977377827835, 1214.094549911205, 810.2162920861316])
    testRecoveryDuration(sessionManager, 1.332040928000005)
    testDragFactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test session metrics
    testSessionType(sessionManager, 'distance')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 46.302522627)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, 45.576401172160246)
    testSessionTimeSpentTotal(sessionManager, 46.302522627)
    testSessionTimeSpentMoving(sessionManager, 46.302522627)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 165.58832475070278)
    testSessionDistanceToEnd(sessionManager, -0.5883247507027818) // This is a testing artifact
    testSessionDistanceTarget(sessionManager, 165)
    testSessionDistanceProjectedEnd(sessionManager, 165)
    testSessionWorkSinceStart(sessionManager, 9746.777196770621)
    testSessionCaloriesSinceStart(sessionManager, 13.141188501555353)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 15)
    testSessionMinimumPace(sessionManager, 180.24261586109614)
    testSessionAveragePace(sessionManager, 139.81215975434733)
    testSessionMaximumPace(sessionManager, 115.80722039956261)
    testSessionMinimumLinearVelocity(sessionManager, 2.7740387455612865)
    testSessionAverageLinearVelocity(sessionManager, 3.5762268523604077)
    testSessionMaximumLinearVelocity(sessionManager, 4.317520084454841)
    testSessionMinimumPower(sessionManager, 59.79167863880113)
    testSessionAveragePower(sessionManager, 141.54132092961044)
    testSessionMaximumPower(sessionManager, 225.37999917458814)
    testSessionMinimumaverageForce(sessionManager, 170.24085327791036)
    testSessionAverageaverageForce(sessionManager, 367.086220651925)
    testSessionMaximumaverageForce(sessionManager, 512.2138267191765)
    testSessionMinimumStrokedistance(sessionManager, 8.491708961574506)
    testSessionAverageStrokedistance(sessionManager, 10.370621576635525)
    testSessionMaximumStrokedistance(sessionManager, 11.32227861543267)
    testSessionMinimumStrokerate(sessionManager, 17.11018345586753)
    testSessionAverageStrokerate(sessionManager, 20.973328465999273)
    testSessionMaximumStrokerate(sessionManager, 23.947414069812904)
    testSessionMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'distance')
    testIntervalTime(sessionManager, 46.302522627)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, 45.576401172160246)
    testIntervalTimeSpentTotal(sessionManager, 46.302522627)
    testIntervalTimeSpentMoving(sessionManager, 46.302522627)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 165.58832475070278)
    testIntervalDistanceToEnd(sessionManager, -0.5883247507027818) // This is a testing artifact
    testIntervalDistanceTarget(sessionManager, 165)
    testIntervalDistanceProjectedEnd(sessionManager, 165)
    testIntervalWorkSinceStart(sessionManager, 9746.777196770621)
    testIntervalCaloriesSinceStart(sessionManager, 13.141188501555353)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 15)
    testIntervalMinimumPace(sessionManager, 180.24261586109614)
    testIntervalAveragePace(sessionManager, 139.81215975434733)
    testIntervalMaximumPace(sessionManager, 115.80722039956261)
    testIntervalMinimumLinearVelocity(sessionManager, 2.7740387455612865)
    testIntervalAverageLinearVelocity(sessionManager, 3.5762268523604077)
    testIntervalMaximumLinearVelocity(sessionManager, 4.317520084454841)
    testIntervalMinimumPower(sessionManager, 59.79167863880113)
    testIntervalAveragePower(sessionManager, 141.54132092961044)
    testIntervalMaximumPower(sessionManager, 225.37999917458814)
    testIntervalMinimumaverageForce(sessionManager, 170.24085327791036)
    testIntervalAverageaverageForce(sessionManager, 367.086220651925)
    testIntervalMaximumaverageForce(sessionManager, 512.2138267191765)
    testIntervalMinimumStrokedistance(sessionManager, 8.491708961574506)
    testIntervalAverageStrokedistance(sessionManager, 10.370621576635525)
    testIntervalMaximumStrokedistance(sessionManager, 11.32227861543267)
    testIntervalMinimumStrokerate(sessionManager, 17.11018345586753)
    testIntervalAverageStrokerate(sessionManager, 20.973328465999273)
    testIntervalMaximumStrokerate(sessionManager, 23.947414069812904)
    testIntervalMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'distance')
    testSplitTime(sessionManager, 46.302522627)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, 45.576401172160246)
    testSplitTimeSpentTotal(sessionManager, 46.302522627)
    testSplitTimeSpentMoving(sessionManager, 46.302522627)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 165.58832475070278)
    testSplitDistanceToEnd(sessionManager, -0.5883247507027818) // This is a testing artifact
    testSplitDistanceTarget(sessionManager, 165)
    testSplitDistanceProjectedEnd(sessionManager, 165)
    testSplitWorkSinceStart(sessionManager, 9746.777196770621)
    testSplitCaloriesSinceStart(sessionManager, 13.141188501555353)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 15)
    testSplitMinimumPace(sessionManager, 180.24261586109614)
    testSplitAveragePace(sessionManager, 139.81215975434733)
    testSplitMaximumPace(sessionManager, 115.80722039956261)
    testSplitMinimumLinearVelocity(sessionManager, 2.7740387455612865)
    testSplitAverageLinearVelocity(sessionManager, 3.5762268523604077)
    testSplitMaximumLinearVelocity(sessionManager, 4.317520084454841)
    testSplitMinimumPower(sessionManager, 59.79167863880113)
    testSplitAveragePower(sessionManager, 141.54132092961044)
    testSplitMaximumPower(sessionManager, 225.37999917458814)
    testSplitMinimumaverageForce(sessionManager, 170.24085327791036)
    testSplitAverageaverageForce(sessionManager, 367.086220651925)
    testSplitMaximumaverageForce(sessionManager, 512.2138267191765)
    testSplitMinimumStrokedistance(sessionManager, 8.491708961574506)
    testSplitAverageStrokedistance(sessionManager, 10.370621576635525)
    testSplitMaximumStrokedistance(sessionManager, 11.32227861543267)
    testSplitMinimumStrokerate(sessionManager, 17.11018345586753)
    testSplitAverageStrokerate(sessionManager, 20.973328465999273)
    testSplitMaximumStrokerate(sessionManager, 23.947414069812904)
    testSplitMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
  })

  /**
   * @description Test behaviour for the Sportstech WRX700 in a single interval session with overwriting a distance session with a Time interval
   */
  test('Sportstech_WRX700_03: sample data for Sportstech WRX700 should produce plausible results for a 46 seconds session after a interval overwrite', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Sportstech_WRX700)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'distance',
      targetDistance: 100
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'distance')
    testSessionDistanceTarget(sessionManager, 100)
    testIntervalType(sessionManager, 'distance')
    testIntervalDistanceTarget(sessionManager, 100)
    testSplitType(sessionManager, 'distance')
    testSplitDistanceTarget(sessionManager, 100)

    // overwrite the interval settings
    intervalSettings[0] = {
      type: 'time',
      targetTime: 46
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'time')
    testSessionState(sessionManager, 'WaitingForStart')
    testSessionMovingTimeTarget(sessionManager, 46)
    testIntervalType(sessionManager, 'time')
    testIntervalMovingTimeTarget(sessionManager, 46)
    testSplitType(sessionManager, 'time')
    testSplitMovingTimeTarget(sessionManager, 46)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/WRX700_2magnets.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, true) // The recording stops abrubtly, and SessionManager's watchdog hasn't kicked in yet
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 46.302522627)
    testTotalLinearDistance(sessionManager, 165.58832475070278)
    testTotalWork(sessionManager, 9746.777196770621)
    testTotalCalories(sessionManager, 13.141188501555353)
    testTotalCaloriesPerMinute(sessionManager, 16.06317491734452)
    testTotalCaloriesPerHour (sessionManager, 963.7904950406711)
    testTotalNumberOfStrokes(sessionManager, 15)
    testStrokeState(sessionManager, 'Recovery')
    testStrokeWork(sessionManager, 763.087631138962)
    testStrokeCalories(sessionManager, 0.9544143736859164)
    testCycleDistance(sessionManager, 10.968457408700388)
    testCycleStrokeRate(sessionManager, 21.96216589358063)
    testCycleDuration(sessionManager, 2.731970985500002)
    testCycleLinearVelocity(sessionManager, 4.015620240977591)
    testCyclePace(sessionManager, 124.51376624156981)
    testCyclePower(sessionManager, 181.32184485208828)
    testDriveLastStartTime (sessionManager, 42.953401899000006)
    testDriveDuration(sessionManager, 1.297822779999997)
    testDriveLength(sessionManager, 1.7592918860102864)
    testDriveDistance(sessionManager, 5.661139307716341)
    testDriveAverageHandleForce(sessionManager, 479.6985572882585)
    testDrivePeakHandleForce(sessionManager, 634.0186435722229)
    testDrivePeakHandleForcePosition(sessionManager, 0.3333333333333333)
    testDriveHandleForceCurve(sessionManager, [151.7892581072506, 432.7694936039692, 634.0186435722229, 628.555731718176, 603.5135514908408, 546.7321858115961, 360.51103671375336])
    testDriveHandleVelocityCurve(sessionManager, [0.7292359631806299, 0.5734175339510126, 1.0880162236479578, 1.684324682069787, 1.9274225658685376, 2.108316763790339, 2.2206385162946702, 2.2474105077938162])
    testDriveHandlePowerCurve(sessionManager, [11.32779606799953, 87.03862206411337, 470.8602301410296, 1067.893250261102, 1211.492501219623, 1272.3977377827835, 1214.094549911205, 810.2162920861316])
    testRecoveryDuration(sessionManager, 1.332040928000005)
    testDragFactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test session metrics
    testSessionType(sessionManager, 'time')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 46.302522627)
    testSessionMovingTimeTarget(sessionManager, 46)
    testSessionMovingTimeToEnd(sessionManager, -0.3025226270000019) // This is a testing artifact
    testSessionMovingTimeProjectedEnd(sessionManager, 46)
    testSessionTimeSpentTotal(sessionManager, 46.302522627)
    testSessionTimeSpentMoving(sessionManager, 46.302522627)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 165.58832475070278)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, 166.84774994856178)
    testSessionWorkSinceStart(sessionManager, 9746.777196770621)
    testSessionCaloriesSinceStart(sessionManager, 13.141188501555353)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 15)
    testSessionMinimumPace(sessionManager, 180.24261586109614)
    testSessionAveragePace(sessionManager, 139.81215975434733)
    testSessionMaximumPace(sessionManager, 115.80722039956261)
    testSessionMinimumLinearVelocity(sessionManager, 2.7740387455612865)
    testSessionAverageLinearVelocity(sessionManager, 3.5762268523604077)
    testSessionMaximumLinearVelocity(sessionManager, 4.317520084454841)
    testSessionMinimumPower(sessionManager, 59.79167863880113)
    testSessionAveragePower(sessionManager, 141.54132092961044)
    testSessionMaximumPower(sessionManager, 225.37999917458814)
    testSessionMinimumaverageForce(sessionManager, 170.24085327791036)
    testSessionAverageaverageForce(sessionManager, 367.086220651925)
    testSessionMaximumaverageForce(sessionManager, 512.2138267191765)
    testSessionMinimumStrokedistance(sessionManager, 8.491708961574506)
    testSessionAverageStrokedistance(sessionManager, 10.370621576635525)
    testSessionMaximumStrokedistance(sessionManager, 11.32227861543267)
    testSessionMinimumStrokerate(sessionManager, 17.11018345586753)
    testSessionAverageStrokerate(sessionManager, 20.973328465999273)
    testSessionMaximumStrokerate(sessionManager, 23.947414069812904)
    testSessionMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'time')
    testIntervalTime(sessionManager, 46.302522627)
    testIntervalMovingTimeTarget(sessionManager, 46)
    testIntervalMovingTimeToEnd(sessionManager, -0.3025226270000019) // This is a testing artifact
    testIntervalMovingTimeProjectedEnd(sessionManager, 46)
    testIntervalTimeSpentTotal(sessionManager, 46.302522627)
    testIntervalTimeSpentMoving(sessionManager, 46.302522627)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 165.58832475070278)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, 166.84774994856178)
    testIntervalWorkSinceStart(sessionManager, 9746.777196770621)
    testIntervalCaloriesSinceStart(sessionManager, 13.141188501555353)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 15)
    testIntervalMinimumPace(sessionManager, 180.24261586109614)
    testIntervalAveragePace(sessionManager, 139.81215975434733)
    testIntervalMaximumPace(sessionManager, 115.80722039956261)
    testIntervalMinimumLinearVelocity(sessionManager, 2.7740387455612865)
    testIntervalAverageLinearVelocity(sessionManager, 3.5762268523604077)
    testIntervalMaximumLinearVelocity(sessionManager, 4.317520084454841)
    testIntervalMinimumPower(sessionManager, 59.79167863880113)
    testIntervalAveragePower(sessionManager, 141.54132092961044)
    testIntervalMaximumPower(sessionManager, 225.37999917458814)
    testIntervalMinimumaverageForce(sessionManager, 170.24085327791036)
    testIntervalAverageaverageForce(sessionManager, 367.086220651925)
    testIntervalMaximumaverageForce(sessionManager, 512.2138267191765)
    testIntervalMinimumStrokedistance(sessionManager, 8.491708961574506)
    testIntervalAverageStrokedistance(sessionManager, 10.370621576635525)
    testIntervalMaximumStrokedistance(sessionManager, 11.32227861543267)
    testIntervalMinimumStrokerate(sessionManager, 17.11018345586753)
    testIntervalAverageStrokerate(sessionManager, 20.973328465999273)
    testIntervalMaximumStrokerate(sessionManager, 23.947414069812904)
    testIntervalMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'time')
    testSplitTime(sessionManager, 46.302522627)
    testSplitMovingTimeTarget(sessionManager, 46)
    testSplitMovingTimeToEnd(sessionManager, -0.3025226270000019) // This is a testing artifact
    testSplitMovingTimeProjectedEnd(sessionManager, 46)
    testSplitTimeSpentTotal(sessionManager, 46.302522627)
    testSplitTimeSpentMoving(sessionManager, 46.302522627)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 165.58832475070278)
    testSplitDistanceToEnd(sessionManager, undefined)
    testSplitDistanceTarget(sessionManager, undefined)
    testSplitDistanceProjectedEnd(sessionManager, 166.84774994856178)
    testSplitWorkSinceStart(sessionManager, 9746.777196770621)
    testSplitCaloriesSinceStart(sessionManager, 13.141188501555353)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 15)
    testSplitMinimumPace(sessionManager, 180.24261586109614)
    testSplitAveragePace(sessionManager, 139.81215975434733)
    testSplitMaximumPace(sessionManager, 115.80722039956261)
    testSplitMinimumLinearVelocity(sessionManager, 2.7740387455612865)
    testSplitAverageLinearVelocity(sessionManager, 3.5762268523604077)
    testSplitMaximumLinearVelocity(sessionManager, 4.317520084454841)
    testSplitMinimumPower(sessionManager, 59.79167863880113)
    testSplitAveragePower(sessionManager, 141.54132092961044)
    testSplitMaximumPower(sessionManager, 225.37999917458814)
    testSplitMinimumaverageForce(sessionManager, 170.24085327791036)
    testSplitAverageaverageForce(sessionManager, 367.086220651925)
    testSplitMaximumaverageForce(sessionManager, 512.2138267191765)
    testSplitMinimumStrokedistance(sessionManager, 8.491708961574506)
    testSplitAverageStrokedistance(sessionManager, 10.370621576635525)
    testSplitMaximumStrokedistance(sessionManager, 11.32227861543267)
    testSplitMinimumStrokerate(sessionManager, 17.11018345586753)
    testSplitAverageStrokerate(sessionManager, 20.973328465999273)
    testSplitMaximumStrokerate(sessionManager, 23.947414069812904)
    testSplitMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
  })

  /**
   * @description Test behaviour for the SportsTech WRX700 in a single interval session with a Calorie target after a complex intervallan
   */
  test('Sportstech_WRX700_04: sample data for Sportstech WRX700 should produce plausible results for a 13.14 calories session', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Sportstech_WRX700)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    let intervalSettings = []
    intervalSettings[0] = {
      type: 'distance',
      targetDistance: 10,
      split: {
        type: 'distance',
        targetDistance: 5
      }
    }
    intervalSettings[1] = {
      type: 'distance',
      targetDistance: 30,
      split: {
        type: 'distance',
        targetDistance: 15
      }
    }
    intervalSettings[2] = {
      type: 'distance',
      targetDistance: 50,
      split: {
        type: 'distance',
        targetDistance: 25
      }
    }
    intervalSettings[3] = {
      type: 'distance',
      targetDistance: 70,
      split: {
        type: 'distance',
        targetDistance: 35
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'distance')
    testSessionDistanceTarget(sessionManager, 160)
    testIntervalType(sessionManager, 'distance')
    testIntervalDistanceTarget(sessionManager, 10)
    testSplitType(sessionManager, 'distance')
    testSplitDistanceTarget(sessionManager, 5)

    intervalSettings = []
    intervalSettings[0] = {
      type: 'calories',
      targetCalories: 13.14
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'calories')
    testSessionCaloriesTarget(sessionManager, 13.14)
    testIntervalType(sessionManager, 'calories')
    testIntervalCaloriesTarget(sessionManager, 13.14)
    testSplitType(sessionManager, 'calories')
    testSplitCaloriesTarget(sessionManager, 13.14)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/WRX700_2magnets.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, true)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 46.302522627)
    testTotalLinearDistance(sessionManager, 165.58832475070278)
    testTotalWork(sessionManager, 9746.777196770621)
    testTotalCalories(sessionManager, 13.141188501555353)
    testTotalCaloriesPerMinute(sessionManager, 16.06317491734452)
    testTotalCaloriesPerHour (sessionManager, 963.7904950406711)
    testTotalNumberOfStrokes(sessionManager, 15)
    testStrokeState(sessionManager, 'Recovery')
    testStrokeWork(sessionManager, 763.087631138962)
    testStrokeCalories(sessionManager, 0.9544143736859164)
    testCycleDistance(sessionManager, 10.968457408700388)
    testCycleStrokeRate(sessionManager, 21.96216589358063)
    testCycleDuration(sessionManager, 2.731970985500002)
    testCycleLinearVelocity(sessionManager, 4.015620240977591)
    testCyclePace(sessionManager, 124.51376624156981)
    testCyclePower(sessionManager, 181.32184485208828)
    testDriveLastStartTime (sessionManager, 42.953401899000006)
    testDriveDuration(sessionManager, 1.297822779999997)
    testDriveLength(sessionManager, 1.7592918860102864)
    testDriveDistance(sessionManager, 5.661139307716341)
    testDriveAverageHandleForce(sessionManager, 479.6985572882585)
    testDrivePeakHandleForce(sessionManager, 634.0186435722229)
    testDrivePeakHandleForcePosition(sessionManager, 0.3333333333333333)
    testDriveHandleForceCurve(sessionManager, [151.7892581072506, 432.7694936039692, 634.0186435722229, 628.555731718176, 603.5135514908408, 546.7321858115961, 360.51103671375336])
    testDriveHandleVelocityCurve(sessionManager, [0.7292359631806299, 0.5734175339510126, 1.0880162236479578, 1.684324682069787, 1.9274225658685376, 2.108316763790339, 2.2206385162946702, 2.2474105077938162])
    testDriveHandlePowerCurve(sessionManager, [11.32779606799953, 87.03862206411337, 470.8602301410296, 1067.893250261102, 1211.492501219623, 1272.3977377827835, 1214.094549911205, 810.2162920861316])
    testRecoveryDuration(sessionManager, 1.332040928000005)
    testDragFactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test session metrics
    testSessionType(sessionManager, 'calories')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 46.302522627)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, 44.51509911767776)
    testSessionTimeSpentTotal(sessionManager, 46.302522627)
    testSessionTimeSpentMoving(sessionManager, 46.302522627)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 165.58832475070278)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, 160.37057071999175)
    testSessionWorkSinceStart(sessionManager, 9746.777196770621)
    testSessionCaloriesSinceStart(sessionManager, 13.141188501555353)
    testSessionCaloriesTarget(sessionManager, 13.14)
    testSessionCaloriesToEnd(sessionManager, -0.0011885015553527722) // This is a testing artifact
    testSessionNumberOfStrokes(sessionManager, 15)
    testSessionMinimumPace(sessionManager, 180.24261586109614)
    testSessionAveragePace(sessionManager, 139.81215975434733)
    testSessionMaximumPace(sessionManager, 115.80722039956261)
    testSessionMinimumLinearVelocity(sessionManager, 2.7740387455612865)
    testSessionAverageLinearVelocity(sessionManager, 3.5762268523604077)
    testSessionMaximumLinearVelocity(sessionManager, 4.317520084454841)
    testSessionMinimumPower(sessionManager, 59.79167863880113)
    testSessionAveragePower(sessionManager, 141.54132092961044)
    testSessionMaximumPower(sessionManager, 225.37999917458814)
    testSessionMinimumaverageForce(sessionManager, 170.24085327791036)
    testSessionAverageaverageForce(sessionManager, 367.086220651925)
    testSessionMaximumaverageForce(sessionManager, 512.2138267191765)
    testSessionMinimumStrokedistance(sessionManager, 8.491708961574506)
    testSessionAverageStrokedistance(sessionManager, 10.370621576635525)
    testSessionMaximumStrokedistance(sessionManager, 11.32227861543267)
    testSessionMinimumStrokerate(sessionManager, 17.11018345586753)
    testSessionAverageStrokerate(sessionManager, 20.973328465999273)
    testSessionMaximumStrokerate(sessionManager, 23.947414069812904)
    testSessionMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionNumberOfIntervals(sessionManager, 1)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'calories')
    testIntervalTime(sessionManager, 46.302522627)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, 44.51509911767776)
    testIntervalTimeSpentTotal(sessionManager, 46.302522627)
    testIntervalTimeSpentMoving(sessionManager, 46.302522627)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 165.58832475070278)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, 160.37057071999175)
    testIntervalWorkSinceStart(sessionManager, 9746.777196770621)
    testIntervalCaloriesSinceStart(sessionManager, 13.141188501555353)
    testIntervalCaloriesTarget(sessionManager, 13.14)
    testIntervalCaloriesToEnd(sessionManager, -0.0011885015553527722)
    testIntervalNumberOfStrokes(sessionManager, 15)
    testIntervalMinimumPace(sessionManager, 180.24261586109614)
    testIntervalAveragePace(sessionManager, 139.81215975434733)
    testIntervalMaximumPace(sessionManager, 115.80722039956261)
    testIntervalMinimumLinearVelocity(sessionManager, 2.7740387455612865)
    testIntervalAverageLinearVelocity(sessionManager, 3.5762268523604077)
    testIntervalMaximumLinearVelocity(sessionManager, 4.317520084454841)
    testIntervalMinimumPower(sessionManager, 59.79167863880113)
    testIntervalAveragePower(sessionManager, 141.54132092961044)
    testIntervalMaximumPower(sessionManager, 225.37999917458814)
    testIntervalMinimumaverageForce(sessionManager, 170.24085327791036)
    testIntervalAverageaverageForce(sessionManager, 367.086220651925)
    testIntervalMaximumaverageForce(sessionManager, 512.2138267191765)
    testIntervalMinimumStrokedistance(sessionManager, 8.491708961574506)
    testIntervalAverageStrokedistance(sessionManager, 10.370621576635525)
    testIntervalMaximumStrokedistance(sessionManager, 11.32227861543267)
    testIntervalMinimumStrokerate(sessionManager, 17.11018345586753)
    testIntervalAverageStrokerate(sessionManager, 20.973328465999273)
    testIntervalMaximumStrokerate(sessionManager, 23.947414069812904)
    testIntervalMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'calories')
    testSplitTime(sessionManager, 46.302522627)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, 44.51509911767776)
    testSplitTimeSpentTotal(sessionManager, 46.302522627)
    testSplitTimeSpentMoving(sessionManager, 46.302522627)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 165.58832475070278)
    testSplitDistanceToEnd(sessionManager, undefined)
    testSplitDistanceTarget(sessionManager, undefined)
    testSplitDistanceProjectedEnd(sessionManager, 160.37057071999175)
    testSplitWorkSinceStart(sessionManager, 9746.777196770621)
    testSplitCaloriesSinceStart(sessionManager, 13.141188501555353)
    testSplitCaloriesTarget(sessionManager, 13.14)
    testSplitCaloriesToEnd(sessionManager, -0.0011885015553527722)
    testSplitNumberOfStrokes(sessionManager, 15)
    testSplitMinimumPace(sessionManager, 180.24261586109614)
    testSplitAveragePace(sessionManager, 139.81215975434733)
    testSplitMaximumPace(sessionManager, 115.80722039956261)
    testSplitMinimumLinearVelocity(sessionManager, 2.7740387455612865)
    testSplitAverageLinearVelocity(sessionManager, 3.5762268523604077)
    testSplitMaximumLinearVelocity(sessionManager, 4.317520084454841)
    testSplitMinimumPower(sessionManager, 59.79167863880113)
    testSplitAveragePower(sessionManager, 141.54132092961044)
    testSplitMaximumPower(sessionManager, 225.37999917458814)
    testSplitMinimumaverageForce(sessionManager, 170.24085327791036)
    testSplitAverageaverageForce(sessionManager, 367.086220651925)
    testSplitMaximumaverageForce(sessionManager, 512.2138267191765)
    testSplitMinimumStrokedistance(sessionManager, 8.491708961574506)
    testSplitAverageStrokedistance(sessionManager, 10.370621576635525)
    testSplitMaximumStrokedistance(sessionManager, 11.32227861543267)
    testSplitMinimumStrokerate(sessionManager, 17.11018345586753)
    testSplitAverageStrokerate(sessionManager, 20.973328465999273)
    testSplitMaximumStrokerate(sessionManager, 23.947414069812904)
    testSplitMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
  })

  /**
   * @description Test behaviour for the SportsTech WRX700 in a 'Just Row' session
   */
  test('Sportstech_WRX700_05: A full unlimited session for SportsTech WRX700 should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Sportstech_WRX700)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    testSessionType(sessionManager, 'justrow')
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/WRX700_2magnets_session.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, true) // There were no timeouts yet
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 2340.0100514160117)
    testTotalLinearDistance(sessionManager, 8406.084229545408)
    testTotalWork(sessionManager, 487699.7572971972)
    testTotalCalories(sessionManager, 659.476796948665)
    testTotalCaloriesPerMinute(sessionManager, 17.19931718051498)
    testTotalCaloriesPerHour (sessionManager, 1031.9590308308975)
    testTotalNumberOfStrokes(sessionManager, 845)
    testStrokeState(sessionManager, 'Recovery')
    testStrokeWork(sessionManager, 395.8094999365276)
    testStrokeCalories(sessionManager, 0.596606665052659)
    testCycleDistance(sessionManager, 9.553172581771296)
    testCycleStrokeRate(sessionManager, 22.763981039266426)
    testCycleDuration(sessionManager, 2.635742838500164)
    testCycleLinearVelocity(sessionManager, 3.624974543637083)
    testCyclePace(sessionManager, 137.93200310265624)
    testCyclePower(sessionManager, 134.02976389064236)
    testDriveLastStartTime (sessionManager, 2336.8188294280117)
    testDriveDuration(sessionManager, 1.3936550620001071)
    testDriveLength(sessionManager, 1.5393804002590334)
    testDriveDistance(sessionManager, 4.953496894251904)
    testDriveAverageHandleForce(sessionManager, 280.18928356128356)
    testDrivePeakHandleForce(sessionManager, 352.6832706636685)
    testDrivePeakHandleForcePosition(sessionManager, 0.4)
    testDriveHandleForceCurve(sessionManager, [106.3604816491101, 261.93500077885767, 352.6832706636685, 347.2971475367831, 338.6453211071219, 274.21447963216013])
    testDriveHandleVelocityCurve(sessionManager, [0.6914263815000141, 0.6015761528840449, 0.9445045288111579, 1.3141183899953468, 1.4627467323026213, 1.6076993171285359, 1.6824013789698031])
    testDriveHandlePowerCurve(sessionManager, [10.40681411815922, 63.98392936936571, 247.39879448978522, 463.4675718228332, 508.00776769745084, 544.4398514926937, 461.33881866663324])
    testRecoveryDuration(sessionManager, 1.251141552000263)
    testDragFactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test session metrics
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'Rowing')
    testSessionTime(sessionManager, 2340.0100514160117)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, undefined)
    testSessionTimeSpentTotal(sessionManager, 2340.0100514160117)
    testSessionTimeSpentMoving(sessionManager, 2340.0100514160117)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 8406.084229545408)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, undefined)
    testSessionWorkSinceStart(sessionManager, 487699.7572971972)
    testSessionCaloriesSinceStart(sessionManager, 659.476796948665)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 845)
    testSessionMinimumPace(sessionManager, 241.8898638189788)
    testSessionAveragePace(sessionManager, 139.1854987124342)
    testSessionMaximumPace(sessionManager, 114.36541624043336)
    testSessionMinimumLinearVelocity(sessionManager, 2.067056436784722)
    testSessionAverageLinearVelocity(sessionManager, 3.5923282570767716)
    testSessionMaximumLinearVelocity(sessionManager, 4.37195103586942)
    testSessionMinimumPower(sessionManager, 24.73144671899844)
    testSessionAveragePower(sessionManager, 137.31551165546605)
    testSessionMaximumPower(sessionManager, 234.15919484264248)
    testSessionMinimumaverageForce(sessionManager, 153.87069199910718)
    testSessionAverageaverageForce(sessionManager, 355.84088754998385)
    testSessionMaximumaverageForce(sessionManager, 490.6505275011695)
    testSessionMinimumStrokedistance(sessionManager, 8.137887754842472)
    testSessionAverageStrokedistance(sessionManager, 9.936566278218478)
    testSessionMaximumStrokedistance(sessionManager, 12.383742235629555)
    testSessionMinimumStrokerate(sessionManager, 11.507551179373843)
    testSessionAverageStrokerate(sessionManager, 21.978699599238304)
    testSessionMaximumStrokerate(sessionManager, 28.507568204527697)
    testSessionMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'justrow')
    testIntervalTime(sessionManager, 2340.0100514160117)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined)
    testIntervalTimeSpentTotal(sessionManager, 2340.0100514160117)
    testIntervalTimeSpentMoving(sessionManager, 2340.0100514160117)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 8406.084229545408)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, undefined)
    testIntervalWorkSinceStart(sessionManager, 487699.7572971972)
    testIntervalCaloriesSinceStart(sessionManager, 659.476796948665)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 845)
    testIntervalMinimumPace(sessionManager, 241.8898638189788)
    testIntervalAveragePace(sessionManager, 139.1854987124342)
    testIntervalMaximumPace(sessionManager, 114.36541624043336)
    testIntervalMinimumLinearVelocity(sessionManager, 2.067056436784722)
    testIntervalAverageLinearVelocity(sessionManager, 3.5923282570767716)
    testIntervalMaximumLinearVelocity(sessionManager, 4.37195103586942)
    testIntervalMinimumPower(sessionManager, 24.73144671899844)
    testIntervalAveragePower(sessionManager, 137.31551165546605)
    testIntervalMaximumPower(sessionManager, 234.15919484264248)
    testIntervalMinimumaverageForce(sessionManager, 153.87069199910718)
    testIntervalAverageaverageForce(sessionManager, 355.84088754998385)
    testIntervalMaximumaverageForce(sessionManager, 490.6505275011695)
    testIntervalMinimumStrokedistance(sessionManager, 8.137887754842472)
    testIntervalAverageStrokedistance(sessionManager, 9.936566278218478)
    testIntervalMaximumStrokedistance(sessionManager, 12.383742235629555)
    testIntervalMinimumStrokerate(sessionManager, 11.507551179373843)
    testIntervalAverageStrokerate(sessionManager, 21.978699599238304)
    testIntervalMaximumStrokerate(sessionManager, 28.507568204527697)
    testIntervalMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'justrow')
    testSplitTime(sessionManager, 2340.0100514160117)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, undefined)
    testSplitTimeSpentTotal(sessionManager, 2340.0100514160117)
    testSplitTimeSpentMoving(sessionManager, 2340.0100514160117)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 8406.084229545408)
    testSplitDistanceToEnd(sessionManager, undefined)
    testSplitDistanceTarget(sessionManager, undefined)
    testSplitDistanceProjectedEnd(sessionManager, undefined)
    testSplitWorkSinceStart(sessionManager, 487699.7572971972)
    testSplitCaloriesSinceStart(sessionManager, 659.476796948665)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 845)
    testSplitMinimumPace(sessionManager, 241.8898638189788)
    testSplitAveragePace(sessionManager, 139.1854987124342)
    testSplitMaximumPace(sessionManager, 114.36541624043336)
    testSplitMinimumLinearVelocity(sessionManager, 2.067056436784722)
    testSplitAverageLinearVelocity(sessionManager, 3.5923282570767716)
    testSplitMaximumLinearVelocity(sessionManager, 4.37195103586942)
    testSplitMinimumPower(sessionManager, 24.73144671899844)
    testSplitAveragePower(sessionManager, 137.31551165546605)
    testSplitMaximumPower(sessionManager, 234.15919484264248)
    testSplitMinimumaverageForce(sessionManager, 153.87069199910718)
    testSplitAverageaverageForce(sessionManager, 355.84088754998385)
    testSplitMaximumaverageForce(sessionManager, 490.6505275011695)
    testSplitMinimumStrokedistance(sessionManager, 8.137887754842472)
    testSplitAverageStrokedistance(sessionManager, 9.936566278218478)
    testSplitMaximumStrokedistance(sessionManager, 12.383742235629555)
    testSplitMinimumStrokerate(sessionManager, 11.507551179373843)
    testSplitAverageStrokerate(sessionManager, 21.978699599238304)
    testSplitMaximumStrokerate(sessionManager, 28.507568204527697)
    testSplitMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
  })

  /**
   * @description Test behaviour for the SportsTech WRX700 in a 'Just Row' session with a reset
   */
  test('Sportstech_WRX700_06: a succesfull session with a reset for SportsTech WRX700 should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Sportstech_WRX700)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    testSessionType(sessionManager, 'justrow')
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/WRX700_2magnets.csv', realtime: false, loop: false })

    testSessionState(sessionManager, 'Rowing')
    testTotalMovingTime(sessionManager, 46.302522627)
    testTotalLinearDistance(sessionManager, 165.58832475070278)
    testTotalCalories(sessionManager, 13.141188501555353)
    testTotalNumberOfStrokes(sessionManager, 15)
    testDragFactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    sessionManager.handleCommand('reset')

    testSessionType(sessionManager, 'justrow')
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/WRX700_2magnets_session.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, true) // There were no timeouts yet
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 2340.0100514160117)
    testTotalLinearDistance(sessionManager, 8406.084229545408)
    testTotalWork(sessionManager, 487699.7572971972)
    testTotalCalories(sessionManager, 659.476796948665)
    testTotalCaloriesPerMinute(sessionManager, 17.19931718051498)
    testTotalCaloriesPerHour (sessionManager, 1031.9590308308975)
    testTotalNumberOfStrokes(sessionManager, 845)
    testStrokeState(sessionManager, 'Recovery')
    testStrokeWork(sessionManager, 395.8094999365276)
    testStrokeCalories(sessionManager, 0.596606665052659)
    testCycleDistance(sessionManager, 9.553172581771296)
    testCycleStrokeRate(sessionManager, 22.763981039266426)
    testCycleDuration(sessionManager, 2.635742838500164)
    testCycleLinearVelocity(sessionManager, 3.624974543637083)
    testCyclePace(sessionManager, 137.93200310265624)
    testCyclePower(sessionManager, 134.02976389064236)
    testDriveLastStartTime (sessionManager, 2336.8188294280117)
    testDriveDuration(sessionManager, 1.3936550620001071)
    testDriveLength(sessionManager, 1.5393804002590334)
    testDriveDistance(sessionManager, 4.953496894251904)
    testDriveAverageHandleForce(sessionManager, 280.18928356128356)
    testDrivePeakHandleForce(sessionManager, 352.6832706636685)
    testDrivePeakHandleForcePosition(sessionManager, 0.4)
    testDriveHandleForceCurve(sessionManager, [106.3604816491101, 261.93500077885767, 352.6832706636685, 347.2971475367831, 338.6453211071219, 274.21447963216013])
    testDriveHandleVelocityCurve(sessionManager, [0.6914263815000141, 0.6015761528840449, 0.9445045288111579, 1.3141183899953468, 1.4627467323026213, 1.6076993171285359, 1.6824013789698031])
    testDriveHandlePowerCurve(sessionManager, [10.40681411815922, 63.98392936936571, 247.39879448978522, 463.4675718228332, 508.00776769745084, 544.4398514926937, 461.33881866663324])
    testRecoveryDuration(sessionManager, 1.251141552000263)
    testDragFactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test session metrics
    testSessionType(sessionManager, 'justrow')
    testSessionState(sessionManager, 'Rowing')
    testSessionTime(sessionManager, 2340.0100514160117)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, undefined)
    testSessionTimeSpentTotal(sessionManager, 2340.0100514160117)
    testSessionTimeSpentMoving(sessionManager, 2340.0100514160117)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 8406.084229545408)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, undefined)
    testSessionWorkSinceStart(sessionManager, 487699.7572971972)
    testSessionCaloriesSinceStart(sessionManager, 659.476796948665)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 845)
    testSessionMinimumPace(sessionManager, 241.8898638189788)
    testSessionAveragePace(sessionManager, 139.1854987124342)
    testSessionMaximumPace(sessionManager, 114.36541624043336)
    testSessionMinimumLinearVelocity(sessionManager, 2.067056436784722)
    testSessionAverageLinearVelocity(sessionManager, 3.5923282570767716)
    testSessionMaximumLinearVelocity(sessionManager, 4.37195103586942)
    testSessionMinimumPower(sessionManager, 24.73144671899844)
    testSessionAveragePower(sessionManager, 137.31551165546605)
    testSessionMaximumPower(sessionManager, 234.15919484264248)
    testSessionMinimumaverageForce(sessionManager, 153.87069199910718)
    testSessionAverageaverageForce(sessionManager, 355.84088754998385)
    testSessionMaximumaverageForce(sessionManager, 490.6505275011695)
    testSessionMinimumStrokedistance(sessionManager, 8.137887754842472)
    testSessionAverageStrokedistance(sessionManager, 9.936566278218478)
    testSessionMaximumStrokedistance(sessionManager, 12.383742235629555)
    testSessionMinimumStrokerate(sessionManager, 11.507551179373843)
    testSessionAverageStrokerate(sessionManager, 21.978699599238304)
    testSessionMaximumStrokerate(sessionManager, 28.507568204527697)
    testSessionMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'justrow')
    testIntervalTime(sessionManager, 2340.0100514160117)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, undefined)
    testIntervalTimeSpentTotal(sessionManager, 2340.0100514160117)
    testIntervalTimeSpentMoving(sessionManager, 2340.0100514160117)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 8406.084229545408)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, undefined)
    testIntervalWorkSinceStart(sessionManager, 487699.7572971972)
    testIntervalCaloriesSinceStart(sessionManager, 659.476796948665)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 845)
    testIntervalMinimumPace(sessionManager, 241.8898638189788)
    testIntervalAveragePace(sessionManager, 139.1854987124342)
    testIntervalMaximumPace(sessionManager, 114.36541624043336)
    testIntervalMinimumLinearVelocity(sessionManager, 2.067056436784722)
    testIntervalAverageLinearVelocity(sessionManager, 3.5923282570767716)
    testIntervalMaximumLinearVelocity(sessionManager, 4.37195103586942)
    testIntervalMinimumPower(sessionManager, 24.73144671899844)
    testIntervalAveragePower(sessionManager, 137.31551165546605)
    testIntervalMaximumPower(sessionManager, 234.15919484264248)
    testIntervalMinimumaverageForce(sessionManager, 153.87069199910718)
    testIntervalAverageaverageForce(sessionManager, 355.84088754998385)
    testIntervalMaximumaverageForce(sessionManager, 490.6505275011695)
    testIntervalMinimumStrokedistance(sessionManager, 8.137887754842472)
    testIntervalAverageStrokedistance(sessionManager, 9.936566278218478)
    testIntervalMaximumStrokedistance(sessionManager, 12.383742235629555)
    testIntervalMinimumStrokerate(sessionManager, 11.507551179373843)
    testIntervalAverageStrokerate(sessionManager, 21.978699599238304)
    testIntervalMaximumStrokerate(sessionManager, 28.507568204527697)
    testIntervalMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test split metrics
    testSplitNumber(sessionManager, 0)
    testSplitType(sessionManager, 'justrow')
    testSplitTime(sessionManager, 2340.0100514160117)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, undefined)
    testSplitTimeSpentTotal(sessionManager, 2340.0100514160117)
    testSplitTimeSpentMoving(sessionManager, 2340.0100514160117)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 8406.084229545408)
    testSplitDistanceToEnd(sessionManager, undefined)
    testSplitDistanceTarget(sessionManager, undefined)
    testSplitDistanceProjectedEnd(sessionManager, undefined)
    testSplitWorkSinceStart(sessionManager, 487699.7572971972)
    testSplitCaloriesSinceStart(sessionManager, 659.476796948665)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 845)
    testSplitMinimumPace(sessionManager, 241.8898638189788)
    testSplitAveragePace(sessionManager, 139.1854987124342)
    testSplitMaximumPace(sessionManager, 114.36541624043336)
    testSplitMinimumLinearVelocity(sessionManager, 2.067056436784722)
    testSplitAverageLinearVelocity(sessionManager, 3.5923282570767716)
    testSplitMaximumLinearVelocity(sessionManager, 4.37195103586942)
    testSplitMinimumPower(sessionManager, 24.73144671899844)
    testSplitAveragePower(sessionManager, 137.31551165546605)
    testSplitMaximumPower(sessionManager, 234.15919484264248)
    testSplitMinimumaverageForce(sessionManager, 153.87069199910718)
    testSplitAverageaverageForce(sessionManager, 355.84088754998385)
    testSplitMaximumaverageForce(sessionManager, 490.6505275011695)
    testSplitMinimumStrokedistance(sessionManager, 8.137887754842472)
    testSplitAverageStrokedistance(sessionManager, 9.936566278218478)
    testSplitMaximumStrokedistance(sessionManager, 12.383742235629555)
    testSplitMinimumStrokerate(sessionManager, 11.507551179373843)
    testSplitAverageStrokerate(sessionManager, 21.978699599238304)
    testSplitMaximumStrokerate(sessionManager, 28.507568204527697)
    testSplitMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
  })

  /**
   * @description Test behaviour for the SportsTech WRX700 in a single interval session with a Distance target
   */
  test('Sportstech_WRX700_07: A 8000 meter session for SportsTech WRX700 should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Sportstech_WRX700)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    testSessionType(sessionManager, 'justrow')
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/WRX700_2magnets.csv', realtime: false, loop: false })

    testSessionState(sessionManager, 'Rowing')
    testTotalMovingTime(sessionManager, 46.302522627)
    testTotalLinearDistance(sessionManager, 165.58832475070278)
    testTotalCalories(sessionManager, 13.141188501555353)
    testTotalNumberOfStrokes(sessionManager, 15)
    testDragFactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    sessionManager.handleCommand('reset')

    testSessionType(sessionManager, 'justrow')
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'distance',
      targetDistance: 4000,
      split: {
        type: 'distance',
        targetDistance: 500
      }
    }
    intervalSettings[1] = {
      type: 'distance',
      targetDistance: 4000,
      split: {
        type: 'distance',
        targetDistance: 500
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'distance')
    testSessionDistanceTarget(sessionManager, 8000)
    testIntervalType(sessionManager, 'distance')
    testIntervalDistanceTarget(sessionManager, 4000)
    testSplitType(sessionManager, 'distance')
    testSplitDistanceTarget(sessionManager, 500)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/WRX700_2magnets_session.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, false)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 2236.631120457007)
    testTotalLinearDistance(sessionManager, 8000.605126630226)
    testTotalWork(sessionManager, 461137.2890041636)
    testTotalCalories(sessionManager, 625.5642971849063)
    testTotalCaloriesPerMinute(sessionManager, 17.21458857852042)
    testTotalCaloriesPerHour (sessionManager, 1032.87531471123)
    testTotalNumberOfStrokes(sessionManager, 804)
    testStrokeState(sessionManager, 'Stopped')
    testStrokeWork(sessionManager, undefined)
    testStrokeCalories(sessionManager, undefined)
    testCycleDistance(sessionManager, undefined)
    testCycleStrokeRate(sessionManager, undefined)
    testCycleDuration(sessionManager, undefined)
    testCycleLinearVelocity(sessionManager, undefined)
    testCyclePace(sessionManager, Infinity)
    testCyclePower(sessionManager, undefined)
    testDriveLastStartTime (sessionManager, 2235.5285743140066)
    testDriveDuration(sessionManager, undefined)
    testDriveLength(sessionManager, undefined)
    testDriveDistance(sessionManager, undefined)
    testDriveAverageHandleForce(sessionManager, undefined)
    testDrivePeakHandleForce(sessionManager, undefined)
    testDrivePeakHandleForcePosition(sessionManager, undefined)
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined)
    testDragFactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test session metrics
    testSessionType(sessionManager, 'distance')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 2236.631120457007)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, 2236.242109454437)
    testSessionTimeSpentTotal(sessionManager, 2236.631120457007)
    testSessionTimeSpentMoving(sessionManager, 2236.631120457007)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 8000.605126630226)
    testSessionDistanceToEnd(sessionManager, -0.6051266302256408) // This is a testing artifact
    testSessionDistanceTarget(sessionManager, 8000)
    testSessionDistanceProjectedEnd(sessionManager, 8000)
    testSessionWorkSinceStart(sessionManager, 461137.2890041636)
    testSessionCaloriesSinceStart(sessionManager, 625.5642971849063)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 804)
    testSessionMinimumPace(sessionManager, 241.8898638189788)
    testSessionAveragePace(sessionManager, 139.77887203883623)
    testSessionMaximumPace(sessionManager, 114.36541624043336)
    testSessionMinimumLinearVelocity(sessionManager, 2.067056436784722)
    testSessionAverageLinearVelocity(sessionManager, 3.577078514849367)
    testSessionMaximumLinearVelocity(sessionManager, 4.37195103586942)
    testSessionMinimumPower(sessionManager, 24.73144671899844)
    testSessionAveragePower(sessionManager, 135.516891789812)
    testSessionMaximumPower(sessionManager, 234.15919484264248)
    testSessionMinimumaverageForce(sessionManager, 153.87069199910718)
    testSessionAverageaverageForce(sessionManager, 353.2991284681389)
    testSessionMaximumaverageForce(sessionManager, 490.6505275011695)
    testSessionMinimumStrokedistance(sessionManager, 8.137887754842472)
    testSessionAverageStrokedistance(sessionManager, 9.947140583781062)
    testSessionMaximumStrokedistance(sessionManager, 12.383742235629555)
    testSessionMinimumStrokerate(sessionManager, 11.507551179373843)
    testSessionAverageStrokerate(sessionManager, 21.857286283686076)
    testSessionMaximumStrokerate(sessionManager, 28.507568204527697)
    testSessionMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test interval metrics
    testIntervalNumber(sessionManager, 1)
    testIntervalWorkoutStepNumber(sessionManager, 1)
    testIntervalType(sessionManager, 'distance')
    testIntervalTime(sessionManager, 1109.77121002217) // Should be roughly 50% of 2236.631120457007
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, 1109.3821990196)
    testIntervalTimeSpentTotal(sessionManager, 1109.77121002217)
    testIntervalTimeSpentMoving(sessionManager, 1109.77121002217)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 4000.6051266302256) // Should be 4000
    testIntervalDistanceToEnd(sessionManager, -0.6051266302256408) // This is a testing artifact
    testIntervalDistanceTarget(sessionManager, 4000)
    testIntervalDistanceProjectedEnd(sessionManager, 4000)
    testIntervalWorkSinceStart(sessionManager, 230548.01176744452) // Should be roughly 50% of 461137.2889902551
    testIntervalCaloriesSinceStart(sessionManager, 312.05046918512795) // Should be roughly 50% of 625.5642971716602
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 403)
    testIntervalMinimumPace(sessionManager, 241.8898638189788)
    testIntervalAveragePace(sessionManager, 138.70041842356835)
    testIntervalMaximumPace(sessionManager, 114.36541624043336)
    testIntervalMinimumLinearVelocity(sessionManager, 2.067056436784722)
    testIntervalAverageLinearVelocity(sessionManager, 3.6048917925617348)
    testIntervalMaximumLinearVelocity(sessionManager, 4.37195103586942)
    testIntervalMinimumPower(sessionManager, 24.73144671899844)
    testIntervalAveragePower(sessionManager, 137.0830201085619)
    testIntervalMaximumPower(sessionManager, 234.15919484264248)
    testIntervalMinimumaverageForce(sessionManager, 153.87069199910718)
    testIntervalAverageaverageForce(sessionManager, 352.26199166047655)
    testIntervalMaximumaverageForce(sessionManager, 483.29513824166287)
    testIntervalMinimumStrokedistance(sessionManager, 8.137887754842472)
    testIntervalAverageStrokedistance(sessionManager, 9.94039802665476)
    testIntervalMaximumStrokedistance(sessionManager, 12.029921028897247)
    testIntervalMinimumStrokerate(sessionManager, 11.992139312176349)
    testIntervalAverageStrokerate(sessionManager, 21.93977467966958)
    testIntervalMaximumStrokerate(sessionManager, 28.507568204527697)
    testIntervalMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test split metrics
    testSplitNumber(sessionManager, 15)
    testSplitType(sessionManager, 'distance')
    testSplitTime(sessionManager, 142.36663269382916)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, 141.97762169125917)
    testSplitTimeSpentTotal(sessionManager, 142.36663269382916)
    testSplitTimeSpentMoving(sessionManager, 142.36663269382916)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 500.60512663022564)
    testSplitDistanceToEnd(sessionManager, -0.6051266302256408)
    testSplitDistanceTarget(sessionManager, 500)
    testSplitDistanceProjectedEnd(sessionManager, 500)
    testSplitWorkSinceStart(sessionManager, 27314.177411655604)
    testSplitCaloriesSinceStart(sessionManager, 37.82466829364273)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 50)
    testSplitMinimumPace(sessionManager, 150.38315673744688)
    testSplitAveragePace(sessionManager, 142.19454128661866)
    testSplitMaximumPace(sessionManager, 121.87524493832613)
    testSplitMinimumLinearVelocity(sessionManager, 3.324840433247104)
    testSplitAverageLinearVelocity(sessionManager, 3.5163093848459352)
    testSplitMaximumLinearVelocity(sessionManager, 4.102555857450957)
    testSplitMinimumPower(sessionManager, 102.92907911021074)
    testSplitAveragePower(sessionManager, 123.03929847828749)
    testSplitMaximumPower(sessionManager, 193.544929845238)
    testSplitMinimumaverageForce(sessionManager, 277.40254712437445)
    testSplitAverageaverageForce(sessionManager, 331.9334385261123)
    testSplitMaximumaverageForce(sessionManager, 469.34791289973185)
    testSplitMinimumStrokedistance(sessionManager, 9.199351375038782)
    testSplitAverageStrokedistance(sessionManager, 9.984834453984668)
    testSplitMaximumStrokedistance(sessionManager, 10.614636201968015)
    testSplitMinimumStrokerate(sessionManager, 18.829658892542405)
    testSplitAverageStrokerate(sessionManager, 21.1481094708077)
    testSplitMaximumStrokerate(sessionManager, 26.497167887310965)
    testSplitMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
  })

  /**
   * @description Test behaviour for the SportsTech WRX700 in a single interval session with a Time target
   * Additional check is the behaviour with providing a second workoutplan, overwriting the second one
   */
  test('Sportstech_WRX700_08: A 2300 sec session for SportsTech WRX700 should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Sportstech_WRX700)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'distance',
      targetDistance: 8000,
      split: {
        type: 'distance',
        targetDistance: 500
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'distance')
    testSessionDistanceTarget(sessionManager, 8000)
    testIntervalType(sessionManager, 'distance')
    testIntervalDistanceTarget(sessionManager, 8000)
    testSplitType(sessionManager, 'distance')
    testSplitDistanceTarget(sessionManager, 500)

    intervalSettings[0] = {
      type: 'time',
      targetDistance: 0,
      targetTime: 2300,
      split: {
        type: 'distance',
        targetDistance: 500
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'time')
    testSessionMovingTimeTarget(sessionManager, 2300)
    testIntervalType(sessionManager, 'time')
    testIntervalMovingTimeTarget(sessionManager, 2300)
    testSplitType(sessionManager, 'distance')
    testSplitDistanceTarget(sessionManager, 500)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/WRX700_2magnets_session.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, false)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 2300.00695516701)
    testTotalLinearDistance(sessionManager, 8251.818183410143)
    testTotalWork(sessionManager, 477911.60716100567)
    testTotalCalories(sessionManager, 646.8211578458277)
    testTotalCaloriesPerMinute(sessionManager, 17.199995626035616)
    testTotalCaloriesPerHour (sessionManager, 1031.9997375621333)
    testTotalNumberOfStrokes(sessionManager, 830)
    testStrokeState(sessionManager, 'Stopped')
    testStrokeWork(sessionManager, undefined)
    testStrokeCalories(sessionManager, undefined)
    testCycleDistance(sessionManager, undefined)
    testCycleStrokeRate(sessionManager, undefined)
    testCycleDuration(sessionManager, undefined)
    testCycleLinearVelocity(sessionManager, undefined)
    testCyclePace(sessionManager, Infinity)
    testCyclePower(sessionManager, undefined)
    testDriveLastStartTime (sessionManager, 2299.40197893501)
    testDriveDuration(sessionManager, undefined)
    testDriveLength(sessionManager, undefined)
    testDriveDistance(sessionManager, undefined)
    testDriveAverageHandleForce(sessionManager, undefined)
    testDrivePeakHandleForce(sessionManager, undefined)
    testDrivePeakHandleForcePosition(sessionManager, undefined)
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined)
    testDragFactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test session metrics
    testSessionType(sessionManager, 'time')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 2300.00695516701)
    testSessionMovingTimeTarget(sessionManager, 2300)
    testSessionMovingTimeToEnd(sessionManager, -0.006955167009891738) // This is a testing artifact
    testSessionMovingTimeProjectedEnd(sessionManager, 2300)
    testSessionTimeSpentTotal(sessionManager, 2300.00695516701)
    testSessionTimeSpentMoving(sessionManager, 2300.00695516701)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 8251.818183410143)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, 8252.623184768261)
    testSessionWorkSinceStart(sessionManager, 477911.60716100567)
    testSessionCaloriesSinceStart(sessionManager, 646.8211578458277)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 830)
    testSessionMinimumPace(sessionManager, 241.8898638189788)
    testSessionAveragePace(sessionManager, 139.3636471408844)
    testSessionMaximumPace(sessionManager, 114.36541624043336)
    testSessionMinimumLinearVelocity(sessionManager, 2.067056436784722)
    testSessionAverageLinearVelocity(sessionManager, 3.587736187002511)
    testSessionMaximumLinearVelocity(sessionManager, 4.37195103586942)
    testSessionMinimumPower(sessionManager, 24.73144671899844)
    testSessionAveragePower(sessionManager, 136.77890471179293)
    testSessionMaximumPower(sessionManager, 234.15919484264248)
    testSessionMinimumaverageForce(sessionManager, 153.87069199910718)
    testSessionAverageaverageForce(sessionManager, 355.06882821499636)
    testSessionMaximumaverageForce(sessionManager, 490.6505275011695)
    testSessionMinimumStrokedistance(sessionManager, 8.137887754842472)
    testSessionAverageStrokedistance(sessionManager, 9.940752092044336)
    testSessionMaximumStrokedistance(sessionManager, 12.383742235629555)
    testSessionMinimumStrokerate(sessionManager, 11.507551179373843)
    testSessionAverageStrokerate(sessionManager, 21.939270673844135)
    testSessionMaximumStrokerate(sessionManager, 28.507568204527697)
    testSessionMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'time')
    testIntervalTime(sessionManager, 2300.00695516701)
    testIntervalMovingTimeTarget(sessionManager, 2300)
    testIntervalMovingTimeToEnd(sessionManager, -0.006955167009891738) // This is a testing artifact
    testIntervalMovingTimeProjectedEnd(sessionManager, 2300)
    testIntervalTimeSpentTotal(sessionManager, 2300.00695516701)
    testIntervalTimeSpentMoving(sessionManager, 2300.00695516701)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 8251.818183410143)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, 8252.623184768261)
    testIntervalWorkSinceStart(sessionManager, 477911.60716100567)
    testIntervalCaloriesSinceStart(sessionManager, 646.8211578458277)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 830)
    testIntervalMinimumPace(sessionManager, 241.8898638189788)
    testIntervalAveragePace(sessionManager, 139.3636471408844)
    testIntervalMaximumPace(sessionManager, 114.36541624043336)
    testIntervalMinimumLinearVelocity(sessionManager, 2.067056436784722)
    testIntervalAverageLinearVelocity(sessionManager, 3.587736187002511)
    testIntervalMaximumLinearVelocity(sessionManager, 4.37195103586942)
    testIntervalMinimumPower(sessionManager, 24.73144671899844)
    testIntervalAveragePower(sessionManager, 136.77890471179293)
    testIntervalMaximumPower(sessionManager, 234.15919484264248)
    testIntervalMinimumaverageForce(sessionManager, 153.87069199910718)
    testIntervalAverageaverageForce(sessionManager, 355.06882821499636)
    testIntervalMaximumaverageForce(sessionManager, 490.6505275011695)
    testIntervalMinimumStrokedistance(sessionManager, 8.137887754842472)
    testIntervalAverageStrokedistance(sessionManager, 9.940752092044336)
    testIntervalMaximumStrokedistance(sessionManager, 12.383742235629555)
    testIntervalMinimumStrokerate(sessionManager, 11.507551179373843)
    testIntervalAverageStrokerate(sessionManager, 21.939270673844135)
    testIntervalMaximumStrokerate(sessionManager, 28.507568204527697)
    testIntervalMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test split metrics
    testSplitNumber(sessionManager, 16)
    testSplitType(sessionManager, 'distance')
    testSplitTime(sessionManager, 63.47999194274462)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, 130.10253167974724)
    testSplitTimeSpentTotal(sessionManager, 63.47999194274462)
    testSplitTimeSpentMoving(sessionManager, 63.47999194274462)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 251.81818341014332)
    testSplitDistanceToEnd(sessionManager, 248.18181658985668)
    testSplitDistanceTarget(sessionManager, 500)
    testSplitDistanceProjectedEnd(sessionManager, 500)
    testSplitWorkSinceStart(sessionManager, 16915.973108040285)
    testSplitCaloriesSinceStart(sessionManager, 21.380905642815947)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 26)
    testSplitMinimumPace(sessionManager, 132.3175856307246)
    testSplitAveragePace(sessionManager, 126.04330450464926)
    testSplitMaximumPace(sessionManager, 121.4244967719201)
    testSplitMinimumLinearVelocity(sessionManager, 3.7787872081902485)
    testSplitAverageLinearVelocity(sessionManager, 3.9668906013294576)
    testSplitMaximumLinearVelocity(sessionManager, 4.117785235208213)
    testSplitMinimumPower(sessionManager, 151.08898444599478)
    testSplitAveragePower(sessionManager, 175.70714945905289)
    testSplitMaximumPower(sessionManager, 195.68893992339216)
    testSplitMinimumaverageForce(sessionManager, 369.1631458683798)
    testSplitAverageaverageForce(sessionManager, 409.7933896178289)
    testSplitMaximumaverageForce(sessionManager, 448.80792881096414)
    testSplitMinimumStrokedistance(sessionManager, 9.199351375038782)
    testSplitAverageStrokedistance(sessionManager, 9.743691693088714)
    testSplitMaximumStrokedistance(sessionManager, 9.906993788503808)
    testSplitMinimumStrokerate(sessionManager, 23.174387764436602)
    testSplitAverageStrokerate(sessionManager, 24.46817378564251)
    testSplitMaximumStrokerate(sessionManager, 26.84163443333606)
    testSplitMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
  })

  /**
   * @description Test behaviour for the SportsTech WRX700 in a single interval session with a Time target, which will not be reached (test of stopping behaviour)
   */
  test('Sportstech_WRX700_09: A 2400 sec session with premature stop for SportsTech WRX700 should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Sportstech_WRX700)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'time',
      targetDistance: 0,
      targetTime: 2400,
      split: {
        type: 'distance',
        targetDistance: 500
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'time')
    testSessionMovingTimeTarget(sessionManager, 2400)
    testIntervalType(sessionManager, 'time')
    testIntervalMovingTimeTarget(sessionManager, 2400)
    testSplitType(sessionManager, 'distance')
    testSplitDistanceTarget(sessionManager, 500)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/WRX700_2magnets_session.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, true) // There were no timeouts yet
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 2340.0100514160117)
    testTotalLinearDistance(sessionManager, 8406.084229545408)
    testTotalWork(sessionManager, 487699.7572971972)
    testTotalCalories(sessionManager, 659.476796948665)
    testTotalCaloriesPerMinute(sessionManager, 17.19931718051498)
    testTotalCaloriesPerHour (sessionManager, 1031.9590308308975)
    testTotalNumberOfStrokes(sessionManager, 845)
    testStrokeState(sessionManager, 'Recovery')
    testStrokeWork(sessionManager, 395.8094999365276)
    testStrokeCalories(sessionManager, 0.596606665052659)
    testCycleDistance(sessionManager, 9.553172581771296)
    testCycleStrokeRate(sessionManager, 22.763981039266426)
    testCycleDuration(sessionManager, 2.635742838500164)
    testCycleLinearVelocity(sessionManager, 3.624974543637083)
    testCyclePace(sessionManager, 137.93200310265624)
    testCyclePower(sessionManager, 134.02976389064236)
    testDriveLastStartTime (sessionManager, 2336.8188294280117)
    testDriveDuration(sessionManager, 1.3936550620001071)
    testDriveLength(sessionManager, 1.5393804002590334)
    testDriveDistance(sessionManager, 4.953496894251904)
    testDriveAverageHandleForce(sessionManager, 280.18928356128356)
    testDrivePeakHandleForce(sessionManager, 352.6832706636685)
    testDrivePeakHandleForcePosition(sessionManager, 0.4)
    testDriveHandleForceCurve(sessionManager, [106.3604816491101, 261.93500077885767, 352.6832706636685, 347.2971475367831, 338.6453211071219, 274.21447963216013])
    testDriveHandleVelocityCurve(sessionManager, [0.6914263815000141, 0.6015761528840449, 0.9445045288111579, 1.3141183899953468, 1.4627467323026213, 1.6076993171285359, 1.6824013789698031])
    testDriveHandlePowerCurve(sessionManager, [10.40681411815922, 63.98392936936571, 247.39879448978522, 463.4675718228332, 508.00776769745084, 544.4398514926937, 461.33881866663324])
    testRecoveryDuration(sessionManager, 1.251141552000263)
    testDragFactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test session metrics
    testSessionType(sessionManager, 'time')
    testSessionState(sessionManager, 'Rowing')
    testSessionTime(sessionManager, 2340.0100514160117)
    testSessionMovingTimeTarget(sessionManager, 2400)
    testSessionMovingTimeToEnd(sessionManager, 59.98994858398828)
    testSessionMovingTimeProjectedEnd(sessionManager, 2400)
    testSessionTimeSpentTotal(sessionManager, 2340.0100514160117)
    testSessionTimeSpentMoving(sessionManager, 2340.0100514160117)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 8406.084229545408)
    testSessionDistanceToEnd(sessionManager, undefined)
    testSessionDistanceTarget(sessionManager, undefined)
    testSessionDistanceProjectedEnd(sessionManager, 8620.743372892788)
    testSessionWorkSinceStart(sessionManager, 487699.7572971972)
    testSessionCaloriesSinceStart(sessionManager, 659.476796948665)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 845)
    testSessionMinimumPace(sessionManager, 241.8898638189788)
    testSessionAveragePace(sessionManager, 139.1854987124342)
    testSessionMaximumPace(sessionManager, 114.36541624043336)
    testSessionMinimumLinearVelocity(sessionManager, 2.067056436784722)
    testSessionAverageLinearVelocity(sessionManager, 3.5923282570767716)
    testSessionMaximumLinearVelocity(sessionManager, 4.37195103586942)
    testSessionMinimumPower(sessionManager, 24.73144671899844)
    testSessionAveragePower(sessionManager, 137.31551165546605)
    testSessionMaximumPower(sessionManager, 234.15919484264248)
    testSessionMinimumaverageForce(sessionManager, 153.87069199910718)
    testSessionAverageaverageForce(sessionManager, 355.84088754998385)
    testSessionMaximumaverageForce(sessionManager, 490.6505275011695)
    testSessionMinimumStrokedistance(sessionManager, 8.137887754842472)
    testSessionAverageStrokedistance(sessionManager, 9.936566278218478)
    testSessionMaximumStrokedistance(sessionManager, 12.383742235629555)
    testSessionMinimumStrokerate(sessionManager, 11.507551179373843)
    testSessionAverageStrokerate(sessionManager, 21.978699599238304)
    testSessionMaximumStrokerate(sessionManager, 28.507568204527697)
    testSessionMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSessionMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test interval metrics
    testIntervalNumber(sessionManager, 0)
    testIntervalWorkoutStepNumber(sessionManager, 0)
    testIntervalType(sessionManager, 'time')
    testIntervalTime(sessionManager, 2340.0100514160117)
    testIntervalMovingTimeTarget(sessionManager, 2400)
    testIntervalMovingTimeToEnd(sessionManager, 59.98994858398828)
    testIntervalMovingTimeProjectedEnd(sessionManager, 2400)
    testIntervalTimeSpentTotal(sessionManager, 2340.0100514160117)
    testIntervalTimeSpentMoving(sessionManager, 2340.0100514160117)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 8406.084229545408)
    testIntervalDistanceToEnd(sessionManager, undefined)
    testIntervalDistanceTarget(sessionManager, undefined)
    testIntervalDistanceProjectedEnd(sessionManager, 8620.743372892788)
    testIntervalWorkSinceStart(sessionManager, 487699.7572971972)
    testIntervalCaloriesSinceStart(sessionManager, 659.476796948665)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 845)
    testIntervalMinimumPace(sessionManager, 241.8898638189788)
    testIntervalAveragePace(sessionManager, 139.1854987124342)
    testIntervalMaximumPace(sessionManager, 114.36541624043336)
    testIntervalMinimumLinearVelocity(sessionManager, 2.067056436784722)
    testIntervalAverageLinearVelocity(sessionManager, 3.5923282570767716)
    testIntervalMaximumLinearVelocity(sessionManager, 4.37195103586942)
    testIntervalMinimumPower(sessionManager, 24.73144671899844)
    testIntervalAveragePower(sessionManager, 137.31551165546605)
    testIntervalMaximumPower(sessionManager, 234.15919484264248)
    testIntervalMinimumaverageForce(sessionManager, 153.87069199910718)
    testIntervalAverageaverageForce(sessionManager, 355.84088754998385)
    testIntervalMaximumaverageForce(sessionManager, 490.6505275011695)
    testIntervalMinimumStrokedistance(sessionManager, 8.137887754842472)
    testIntervalAverageStrokedistance(sessionManager, 9.936566278218478)
    testIntervalMaximumStrokedistance(sessionManager, 12.383742235629555)
    testIntervalMinimumStrokerate(sessionManager, 11.507551179373843)
    testIntervalAverageStrokerate(sessionManager, 21.978699599238304)
    testIntervalMaximumStrokerate(sessionManager, 28.507568204527697)
    testIntervalMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testIntervalMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)

    // Test split metrics
    testSplitNumber(sessionManager, 16)
    testSplitType(sessionManager, 'distance')
    testSplitTime(sessionManager, 103.48308819174645)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, 129.5021641631215)
    testSplitTimeSpentTotal(sessionManager, 103.48308819174645)
    testSplitTimeSpentMoving(sessionManager, 103.48308819174645)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 406.08422954540765)
    testSplitDistanceToEnd(sessionManager, 93.91577045459235)
    testSplitDistanceTarget(sessionManager, 500)
    testSplitDistanceProjectedEnd(sessionManager, 500)
    testSplitWorkSinceStart(sessionManager, 26704.1232442318)
    testSplitCaloriesSinceStart(sessionManager, 34.03654474565326)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 41)
    testSplitMinimumPace(sessionManager, 137.93200310265624)
    testSplitAveragePace(sessionManager, 127.41579291024296)
    testSplitMaximumPace(sessionManager, 121.4244967719201)
    testSplitMinimumLinearVelocity(sessionManager, 3.624974543637083)
    testSplitAverageLinearVelocity(sessionManager, 3.924160330362038)
    testSplitMaximumLinearVelocity(sessionManager, 4.117785235208213)
    testSplitMinimumPower(sessionManager, 134.02976389064236)
    testSplitAveragePower(sessionManager, 172.0743823122024)
    testSplitMaximumPower(sessionManager, 195.68893992339216)
    testSplitMinimumaverageForce(sessionManager, 280.18928356128356)
    testSplitAverageaverageForce(sessionManager, 405.08364181031345)
    testSplitMaximumaverageForce(sessionManager, 448.80792881096414)
    testSplitMinimumStrokedistance(sessionManager, 9.199351375038782)
    testSplitAverageStrokedistance(sessionManager, 9.732214638190051)
    testSplitMaximumStrokedistance(sessionManager, 9.906993788503808)
    testSplitMinimumStrokerate(sessionManager, 22.763981039266426)
    testSplitAverageStrokerate(sessionManager, 24.325048492560988)
    testSplitMaximumStrokerate(sessionManager, 26.84163443333606)
    testSplitMinimumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitAverageDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
    testSplitMaximumDragfactor(sessionManager, rowerProfiles.Sportstech_WRX700.dragFactor)
  })
})

/**
 * @description Test against the Topiom V2
 * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/discussions/144|this discussion}
 */
describe('Test of the SessionManager with recorded data of a Topiom V2', () => {
  test('TopiomV2_01: Data for the Topiom V2 should produce plausible results for 9750 meter run', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Topiom_V2)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      userSettings: {
        sex: 'male'
      },
      rowerSettings: rowerProfile
    }
    const sessionManager = createSessionManager(testConfig)

    testSessionType(sessionManager, 'justrow')
    testIntervalType(sessionManager, 'justrow')
    testSplitType(sessionManager, 'justrow')

    const intervalSettings = []
    intervalSettings[0] = {
      type: 'distance',
      targetDistance: 500,
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    intervalSettings[1] = {
      type: 'distance',
      targetDistance: 9000,
      split: {
        type: 'distance',
        targetDistance: 100
      }
    }
    intervalSettings[2] = {
      type: 'distance',
      targetDistance: 250,
      split: {
        type: 'distance',
        targetDistance: 50
      }
    }
    sessionManager.handleCommand('updateIntervalSettings', intervalSettings)

    testSessionType(sessionManager, 'distance')
    testSessionDistanceTarget(sessionManager, 9750)
    testIntervalType(sessionManager, 'distance')
    testIntervalDistanceTarget(sessionManager, 500)
    testSplitType(sessionManager, 'distance')
    testSplitDistanceTarget(sessionManager, 100)

    testSessionState(sessionManager, 'WaitingForStart')
    testTotalMovingTime(sessionManager, 0)
    testTotalLinearDistance(sessionManager, 0)
    testTotalCalories(sessionManager, 0)
    testTotalNumberOfStrokes(sessionManager, 0)
    testDragFactor(sessionManager, undefined)

    await replayRowingSession(sessionManager.handleRotationImpulse, { filename: 'recordings/Topiom_V2_1magnet.csv', realtime: false, loop: false })

    // Test Instantanuous metrics
    testIsMoving(sessionManager, false)
    testIsDriveStart(sessionManager, false)
    testIsRecoveryStart(sessionManager, false)
    testIsSessionStart(sessionManager, false)
    testIsIntervalEnd(sessionManager, false)
    testIsSplitEnd(sessionManager, false)
    testIsPauseStart(sessionManager, false)
    testIsPauseEnd(sessionManager, false)
    testIsSessionStop(sessionManager, false)
    testTotalMovingTime(sessionManager, 2432.9268559999937)
    testTotalLinearDistance(sessionManager, 9750.329250674864)
    testTotalWork(sessionManager, 389611.5830531245)
    testTotalCalories(sessionManager, 573.8025551934513)
    testTotalCaloriesPerMinute(sessionManager, 14.089655132662756)
    testTotalCaloriesPerHour (sessionManager, 845.3793079597668)
    testTotalNumberOfStrokes(sessionManager, 1197)
    testStrokeState(sessionManager, 'Stopped')
    testStrokeWork(sessionManager, undefined)
    testStrokeCalories(sessionManager, undefined)
    testCycleDistance(sessionManager, undefined)
    testCycleStrokeRate(sessionManager, undefined)
    testCycleDuration(sessionManager, undefined)
    testCycleLinearVelocity(sessionManager, undefined)
    testCyclePace(sessionManager, Infinity)
    testCyclePower(sessionManager, undefined)
    testDriveLastStartTime (sessionManager, 2431.921153999994)
    testDriveDuration(sessionManager, undefined)
    testDriveLength(sessionManager, undefined)
    testDriveDistance(sessionManager, undefined)
    testDriveAverageHandleForce(sessionManager, undefined)
    testDrivePeakHandleForce(sessionManager, undefined)
    testDrivePeakHandleForcePosition(sessionManager, undefined)
    testDriveHandleForceCurve(sessionManager, [])
    testDriveHandleVelocityCurve(sessionManager, [])
    testDriveHandlePowerCurve(sessionManager, [])
    testRecoveryDuration(sessionManager, undefined)
    testDragFactor(sessionManager, rowerProfiles.Topiom_V2.dragFactor)

    // Test session metrics
    testSessionType(sessionManager, 'distance')
    testSessionState(sessionManager, 'Stopped')
    testSessionTime(sessionManager, 2432.9268559999937)
    testSessionMovingTimeTarget(sessionManager, undefined)
    testSessionMovingTimeToEnd(sessionManager, undefined)
    testSessionMovingTimeProjectedEnd(sessionManager, 2432.8197454699375)
    testSessionTimeSpentTotal(sessionManager, 2432.9268559999937)
    testSessionTimeSpentMoving(sessionManager, 2432.9268559999937)
    testSessionTimeSpentRest(sessionManager, 0)
    testSessionDistance(sessionManager, 9750.329250674864)
    testSessionDistanceToEnd(sessionManager, -0.32925067486394255)
    testSessionDistanceTarget(sessionManager, 9750)
    testSessionDistanceProjectedEnd(sessionManager, 9750)
    testSessionWorkSinceStart(sessionManager, 389611.5830531245)
    testSessionCaloriesSinceStart(sessionManager, 573.8025551934513)
    testSessionCaloriesTarget(sessionManager, undefined)
    testSessionCaloriesToEnd(sessionManager, undefined)
    testSessionNumberOfStrokes(sessionManager, 1197)
    testSessionMinimumPace(sessionManager, 143.42106607869735)
    testSessionAveragePace(sessionManager, 124.76126669422985)
    testSessionMaximumPace(sessionManager, 111.12145640036523)
    testSessionMinimumLinearVelocity(sessionManager, 3.4862382052413574)
    testSessionAverageLinearVelocity(sessionManager, 4.007654084062973)
    testSessionMaximumLinearVelocity(sessionManager, 4.499581054792192)
    testSessionMinimumPower(sessionManager, 118.63947199933416)
    testSessionAveragePower(sessionManager, 181.21378028880912)
    testSessionMaximumPower(sessionManager, 255.10016027427878)
    testSessionMinimumaverageForce(sessionManager, 149.81617293201916)
    testSessionAverageaverageForce(sessionManager, 191.09187887938498)
    testSessionMaximumaverageForce(sessionManager, 252.12064841346958)
    testSessionMinimumStrokedistance(sessionManager, 6.972670768262592)
    testSessionAverageStrokedistance(sessionManager, 8.147149213266767)
    testSessionMaximumStrokedistance(sessionManager, 10.142066572018862)
    testSessionMinimumStrokerate(sessionManager, 20.624425094149608)
    testSessionAverageStrokerate(sessionManager, 29.606209223247507)
    testSessionMaximumStrokerate(sessionManager, 34.282599466678214)
    testSessionMinimumDragfactor(sessionManager, rowerProfiles.Topiom_V2.dragFactor)
    testSessionAverageDragfactor(sessionManager, rowerProfiles.Topiom_V2.dragFactor)
    testSessionMaximumDragfactor(sessionManager, rowerProfiles.Topiom_V2.dragFactor)
    testSessionNumberOfIntervals(sessionManager, 3)

    // Test interval metrics
    testIntervalNumber(sessionManager, 2)
    testIntervalWorkoutStepNumber(sessionManager, 2)
    testIntervalType(sessionManager, 'distance')
    testIntervalTime(sessionManager, 64.53136905418933)
    testIntervalMovingTimeTarget(sessionManager, undefined)
    testIntervalMovingTimeToEnd(sessionManager, undefined)
    testIntervalMovingTimeProjectedEnd(sessionManager, 64.42425852413317)
    testIntervalTimeSpentTotal(sessionManager, 64.53136905418933)
    testIntervalTimeSpentMoving(sessionManager, 64.53136905418933)
    testIntervalTimeSpentRest(sessionManager, 0)
    testIntervalDistance(sessionManager, 250.32925067486394)
    testIntervalDistanceToEnd(sessionManager, -0.32925067486394255)
    testIntervalDistanceTarget(sessionManager, 250)
    testIntervalDistanceProjectedEnd(sessionManager, 250)
    testIntervalWorkSinceStart(sessionManager, 9180.17586408538)
    testIntervalCaloriesSinceStart(sessionManager, 14.120638720311263)
    testIntervalCaloriesTarget(sessionManager, undefined)
    testIntervalCaloriesToEnd(sessionManager, undefined)
    testIntervalNumberOfStrokes(sessionManager, 32)
    testIntervalMinimumPace(sessionManager, 133.61334401030524)
    testIntervalAveragePace(sessionManager, 128.89298569827312)
    testIntervalMaximumPace(sessionManager, 123.55398008653286)
    testIntervalMinimumLinearVelocity(sessionManager, 3.742141203811472)
    testIntervalAverageLinearVelocity(sessionManager, 3.8791870425785233)
    testIntervalMaximumLinearVelocity(sessionManager, 4.046814191253229)
    testIntervalMinimumPower(sessionManager, 146.73036836998688)
    testIntervalAveragePower(sessionManager, 163.62595963000675)
    testIntervalMaximumPower(sessionManager, 185.5762542666879)
    testIntervalMinimumaverageForce(sessionManager, 153.2659646086292)
    testIntervalAverageaverageForce(sessionManager, 178.7546809989068)
    testIntervalMaximumaverageForce(sessionManager, 204.50412747876467)
    testIntervalMinimumStrokedistance(sessionManager, 7.606549929013469)
    testIntervalAverageStrokedistance(sessionManager, 7.8882740004591065)
    testIntervalMaximumStrokedistance(sessionManager, 8.874308250516695)
    testIntervalMinimumStrokerate(sessionManager, 25.698286695229694)
    testIntervalAverageStrokerate(sessionManager, 29.575893792406)
    testIntervalMaximumStrokerate(sessionManager, 31.92042026424608)
    testIntervalMinimumDragfactor(sessionManager, rowerProfiles.Topiom_V2.dragFactor)
    testIntervalAverageDragfactor(sessionManager, rowerProfiles.Topiom_V2.dragFactor)
    testIntervalMaximumDragfactor(sessionManager, rowerProfiles.Topiom_V2.dragFactor)

    // Test split metrics
    testSplitNumber(sessionManager, 99)
    testSplitType(sessionManager, 'distance')
    testSplitTime(sessionManager, 12.740152302415026)
    testSplitMovingTimeTarget(sessionManager, undefined)
    testSplitMovingTimeToEnd(sessionManager, undefined)
    testSplitMovingTimeProjectedEnd(sessionManager, 12.633041772358865)
    testSplitTimeSpentTotal(sessionManager, 12.740152302415026)
    testSplitTimeSpentMoving(sessionManager, 12.740152302415026)
    testSplitTimeSpentRest(sessionManager, 0)
    testSplitDistance(sessionManager, 50.32925067486394)
    testSplitDistanceToEnd(sessionManager, -0.32925067486394255)
    testSplitDistanceTarget(sessionManager, 50)
    testSplitDistanceProjectedEnd(sessionManager, 50)
    testSplitWorkSinceStart(sessionManager, 2070.5230173650198)
    testSplitCaloriesSinceStart(sessionManager, 3.00843311170604)
    testSplitCaloriesTarget(sessionManager, undefined)
    testSplitCaloriesToEnd(sessionManager, undefined)
    testSplitNumberOfStrokes(sessionManager, 6)
    testSplitMinimumPace(sessionManager, 130.6385551199076)
    testSplitAveragePace(sessionManager, 126.56807057111493)
    testSplitMaximumPace(sessionManager, 124.33928429501961)
    testSplitMinimumLinearVelocity(sessionManager, 3.827354026849663)
    testSplitAverageLinearVelocity(sessionManager, 3.9504434075975308)
    testSplitMaximumLinearVelocity(sessionManager, 4.021255251989796)
    testSplitMinimumPower(sessionManager, 156.9840950793057)
    testSplitAveragePower(sessionManager, 170.9721210619971)
    testSplitMaximumPower(sessionManager, 182.07372213347855)
    testSplitMinimumaverageForce(sessionManager, 165.46941961618163)
    testSplitAverageaverageForce(sessionManager, 181.3474585946068)
    testSplitMaximumaverageForce(sessionManager, 201.15263174264157)
    testSplitMinimumStrokedistance(sessionManager, 7.60654992901347)
    testSplitAverageStrokedistance(sessionManager, 8.029136036181638)
    testSplitMaximumStrokedistance(sessionManager, 8.874308250516695)
    testSplitMinimumStrokerate(sessionManager, 26.504301316804746)
    testSplitAverageStrokerate(sessionManager, 29.51268662403047)
    testSplitMaximumStrokerate(sessionManager, 31.490574870944158)
    testSplitMinimumDragfactor(sessionManager, rowerProfiles.Topiom_V2.dragFactor)
    testSplitAverageDragfactor(sessionManager, rowerProfiles.Topiom_V2.dragFactor)
    testSplitMaximumDragfactor(sessionManager, rowerProfiles.Topiom_V2.dragFactor)
  })
})

/**
 * @todo Add tests for rest intervals
 */

/**
 * @description Feeds the impulses from firstImpulse up to lastImpulse of the stream to the session manager
 */
function feedImpulses (sessionManager, stream, firstImpulse: Readonly<number>, lastImpulse: Readonly<number>) {
  let impulse = firstImpulse
  while (impulse < lastImpulse) {
    sessionManager.handleRotationImpulse(stream.currentDt[impulse])
    impulse++
  }
}

function testSessionState (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().sessionState, expectedValue, `session state should be ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime} is ${sessionManager.getMetrics().sessionState}`)

  switch (expectedValue) {
    case ('Stopped'):
      if (sessionManager.getMetrics().metricsContext.isSessionStop) { assert.ok(!sessionManager.getMetrics().metricsContext.isMoving, `isMoving must be false if session state is ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime}`) }
      break
    case ('Paused'):
      assert.ok(!sessionManager.getMetrics().metricsContext.isSessionStop, `isSessionStop must be false if session state is ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime}`)
      break
    case ('WaitingForStart'):
      assert.ok(!sessionManager.getMetrics().metricsContext.isSessionStop, `isSessionStop must be false if session state is ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime}`)
      break
    // No default
  }
}

function testTotalMovingTime (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().totalMovingTime, expectedValue, `totalMovingTime should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().totalMovingTime}`)
}

function testIsMoving (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().metricsContext.isMoving, expectedValue, `isMoving should be ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().metricsContext.isMoving}`)
}

function testIsDriveStart (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().metricsContext.isDriveStart, expectedValue, `isDriveStart should be ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().metricsContext.isDriveStart}`)
}

function testIsRecoveryStart (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().metricsContext.isRecoveryStart, expectedValue, `isRecoveryStart should be ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().metricsContext.isRecoveryStart}`)
}

function testIsSessionStart (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().metricsContext.isSessionStart, expectedValue, `isSessionStart should be ${expectedValue} at ${sessionManager.getMetrics().metricsContext.isSessionStart} seconds, is ${sessionManager.getMetrics().metricsContext.isSessionStart}`)
}

function testIsIntervalEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().metricsContext.isIntervalEnd, expectedValue, `isIntervalEnd should be ${expectedValue} at ${sessionManager.getMetrics().metricsContext.isSessionStart} seconds, is ${sessionManager.getMetrics().metricsContext.isIntervalEnd}`)
}

function testIsSplitEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().metricsContext.isSplitEnd, expectedValue, `isSplitEnd should be ${expectedValue} at ${sessionManager.getMetrics().metricsContext.isSessionStart} seconds, is ${sessionManager.getMetrics().metricsContext.isSplitEnd}`)
}

function testIsPauseStart (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().metricsContext.isPauseStart, expectedValue, `isPauseStart should be ${expectedValue} at ${sessionManager.getMetrics().metricsContext.isSessionStart} seconds, is ${sessionManager.getMetrics().metricsContext.isPauseStart}`)
}

function testIsPauseEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().metricsContext.isPauseEnd, expectedValue, `isPauseEnd should be ${expectedValue} at ${sessionManager.getMetrics().metricsContext.isSessionStart} seconds, is ${sessionManager.getMetrics().metricsContext.isPauseEnd}`)
}

function testIsSessionStop (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().metricsContext.isSessionStop, expectedValue, `isSessionStop should be ${expectedValue} at ${sessionManager.getMetrics().metricsContext.isSessionStart} seconds, is ${sessionManager.getMetrics().metricsContext.isSessionStop}`)
}

function testStrokeState (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().strokeState, expectedValue, `strokeState should be ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().strokeState}`)
}

function testTotalNumberOfStrokes (sessionManager, expectedValue) {
  // Please note there is a stroke 0
  assert.strictEqual(sessionManager.getMetrics().totalNumberOfStrokes, expectedValue, `totalNumberOfStrokes should be ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().totalNumberOfStrokes}`)
}

function testTotalLinearDistance (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().totalLinearDistance, expectedValue, `totalLinearDistance should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().totalLinearDistance}`)
}

function testTotalWork (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().totalWork, expectedValue, `totalWork should be ${expectedValue} Joules at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().totalWork}`)
}

function testTotalCalories (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().totalCalories, expectedValue, `totalCalories should be ${expectedValue} kCal at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().totalCalories}`)
}

function testTotalCaloriesPerMinute (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().totalCaloriesPerMinute, expectedValue, `totalCaloriesPerMinute should be ${expectedValue} kCal/min at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().totalCaloriesPerMinute}`)
}

function testTotalCaloriesPerHour (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().totalCaloriesPerHour, expectedValue, `totalCaloriesPerHour should be ${expectedValue} kCal/h at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().totalCaloriesPerHour}`)
}

function testStrokeWork (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().strokeWork, expectedValue, ` should be ${expectedValue} Joules at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().strokeWork}`)
}

function testStrokeCalories (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().strokeCalories, expectedValue, `strokeCalories should be ${expectedValue} kCal at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().strokeCalories}`)
}

function testCycleDistance (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().cycleDistance, expectedValue, `cycleDistance should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().cycleDistance}`)
}

function testCycleStrokeRate (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().cycleStrokeRate, expectedValue, ` should be ${expectedValue} SPM at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().cycleStrokeRate}`)
}

function testCycleDuration (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().cycleDuration, expectedValue, `cycleDuration should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().cycleDuration}`)
}

function testCycleLinearVelocity (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().cycleLinearVelocity, expectedValue, `cycleLinearVelocity should be ${expectedValue} m/s at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().cycleLinearVelocity}`)
}

function testCyclePace (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().cyclePace, expectedValue, `cyclePace should be ${expectedValue} sec/500m at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().cyclePace}`)
}

function testCyclePower (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().cyclePower, expectedValue, `cyclePower should be ${expectedValue} Watt at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().cyclePower}`)
}

function testDriveLastStartTime (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().driveLastStartTime, expectedValue, `driveLastStartTime should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().driveLastStartTime}`)
}

function testDriveDuration (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().driveDuration, expectedValue, `driveDuration should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().driveDuration}`)
}

function testDriveLength (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().driveLength, expectedValue, `driveLength should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().driveLength}`)
}

function testDriveDistance (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().driveDistance, expectedValue, `driveDistance should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().driveDistance}`)
}

function testDriveAverageHandleForce (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().driveAverageHandleForce, expectedValue, `driveAverageHandleForce should be ${expectedValue} Newton at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().driveAverageHandleForce}`)
}

function testDrivePeakHandleForce (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().drivePeakHandleForce, expectedValue, `drivePeakHandleForce should be ${expectedValue} Newton at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().drivePeakHandleForce}`)
}

function testDrivePeakHandleForcePosition (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().drivePeakHandleForceNormalizedPosition, expectedValue, `DrivePeakHandleForcePosition should be ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().drivePeakHandleForceNormalizedPosition}`)
}

function testDriveHandleForceCurve (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().driveHandleForceCurve.toString(), expectedValue.toString(), `driveHandleForceCurve should be ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().driveHandleForceCurve.toString()}`)
}

function testDriveHandleVelocityCurve (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().driveHandleVelocityCurve.toString(), expectedValue.toString(), `driveHandleVelocityCurve should be ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().driveHandleVelocityCurve}`)
}

function testDriveHandlePowerCurve (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().driveHandlePowerCurve.toString(), expectedValue.toString(), `drivePeakHandleForce should be ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().driveHandlePowerCurve}`)
}

function testRecoveryDuration (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().recoveryDuration, expectedValue, `recoveryDuration should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().recoveryDuration}`)
}

function testDragFactor (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().dragFactor, expectedValue, `dragFactor should be ${expectedValue} N*m*s^2 at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().dragFactor}`)
}

function testSessionType (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.type, expectedValue, `Session type should be ${expectedValue}, is ${sessionManager.getMetrics().workout.type}`)
}

function testSessionTime (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.movingTime.sinceStart, expectedValue, `Session moving time should be ${expectedValue} seconds at ${sessionManager.getMetrics().workout.movingTime.sinceStart} seconds`)
}

function testSessionMovingTimeTarget (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.movingTime.target, expectedValue, `workout.movingTime.target should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().workout.movingTime.target}`)
}

function testSessionMovingTimeToEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.movingTime.toEnd, expectedValue, `workout.movingTime.toEnd should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().workout.movingTime.toEnd}`)
}

function testSessionMovingTimeProjectedEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.movingTime.projectedEnd, expectedValue, `workout.movingTime.projectedEnd should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().workout.movingTime.projectedEnd}`)
}

function testSessionTimeSpentTotal (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.timeSpent.total, expectedValue, `workout.timeSpent.total should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().workout.timeSpent.total}`)
}

function testSessionTimeSpentMoving (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.timeSpent.moving, expectedValue, `workout.timeSpent.moving should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().workout.timeSpent.moving}`)
}

function testSessionTimeSpentRest (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.timeSpent.rest, expectedValue, `workout.timeSpent.rest should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().workout.timeSpent.rest}`)
}

function testSessionDistance (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.distance.fromStart, expectedValue, `Session distance should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.distance.fromStart} meters`)
}

function testSessionDistanceToEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.distance.toEnd, expectedValue, `workout.distance.toEnd should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().workout.distance.toEnd}`)
}

function testSessionDistanceTarget (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.distance.target, expectedValue, `workout.distance.target should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().workout.distance.target}`)
}

function testSessionDistanceProjectedEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.distance.projectedEnd, expectedValue, `workout.distance.projectedEnd should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().workout.distance.projectedEnd}`)
}

function testSessionWorkSinceStart (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.work.sinceStart, expectedValue, `workout.work.sinceStart should be ${expectedValue} Joules at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().workout.work.sinceStart}`)
}

function testSessionCaloriesSinceStart (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.calories.sinceStart, expectedValue, `workout.calories.sinceStart should be ${expectedValue} kCal at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().workout.calories.sinceStart}`)
}

function testSessionCaloriesTarget (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.calories.target, expectedValue, `workout.calories.target should be ${expectedValue} kCal at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().workout.calories.target}`)
}

function testSessionCaloriesToEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.calories.toEnd, expectedValue, `workout.calories.toEnd should be ${expectedValue} kCal at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().workout.calories.toEnd}`)
}

function testSessionNumberOfStrokes (sessionManager, expectedValue) {
  // Please note there is a stroke 0
  assert.strictEqual(sessionManager.getMetrics().workout.numberOfStrokes, expectedValue, `Session numberOfStrokes should be ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.numberOfStrokes}`)
}

function testSessionAveragePace (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.pace.average, expectedValue, `Session average pace should be ${expectedValue} sec/500m at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.pace.average} sec/500 meters`)
}

function testSessionMinimumPace (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.pace.minimum, expectedValue, `Session minimum pace should be ${expectedValue} sec/500m at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.pace.minimum} sec/500 meters`)
}

function testSessionMaximumPace (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.pace.maximum, expectedValue, `Session maximum pace should be ${expectedValue} sec/500m at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.pace.maximum} sec/500 meters`)
}

function testSessionMinimumLinearVelocity (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.linearVelocity.minimum, expectedValue, `workout.linearVelocity.minimum should be ${expectedValue} m/s at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().workout.linearVelocity.minimum}`)
}

function testSessionAverageLinearVelocity (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.linearVelocity.average, expectedValue, `workout.linearVelocity.average should be ${expectedValue} m/s at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().workout.linearVelocity.average}`)
}

function testSessionMaximumLinearVelocity (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.linearVelocity.maximum, expectedValue, `workout.linearVelocity.maximum should be ${expectedValue} m/s at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().workout.linearVelocity.maximum}`)
}

function testSessionAveragePower (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.power.average, expectedValue, `Session average power should be ${expectedValue} Watt at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.power.average} Watt`)
}

function testSessionMinimumPower (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.power.minimum, expectedValue, `Session minimum power should be ${expectedValue} Watt at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.power.minimum} Watt`)
}

function testSessionMaximumPower (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.power.maximum, expectedValue, `Session maximum power should be ${expectedValue} Watt at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.power.maximum} Watt`)
}

function testSessionAverageaverageForce (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.averageForce.average, expectedValue, `Session average averageForce should be ${expectedValue} N at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.averageForce.average} N`)
}

function testSessionMinimumaverageForce (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.averageForce.minimum, expectedValue, `Session minimum averageForce should be ${expectedValue} N at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.averageForce.minimum} N`)
}

function testSessionMaximumaverageForce (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.averageForce.maximum, expectedValue, `Session maximum averageForce should be ${expectedValue} N at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.averageForce.maximum} N`)
}

function testSessionAverageStrokedistance (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.strokeDistance.average, expectedValue, `Session average strokeDistance should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.strokeDistance.average} meters`)
}

function testSessionMinimumStrokedistance (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.strokeDistance.minimum, expectedValue, `Session minimum strokeDistance should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.strokeDistance.minimum} meters`)
}

function testSessionMaximumStrokedistance (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.strokeDistance.maximum, expectedValue, `Session maximum strokeDistance should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.strokeDistance.maximum} meters`)
}

function testSessionAverageStrokerate (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.strokerate.average, expectedValue, `Session average strokerate should be ${expectedValue} SPM at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.strokerate.average} SPM`)
}

function testSessionMinimumStrokerate (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.strokerate.minimum, expectedValue, `Session minimum strokerate should be ${expectedValue} SPM at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.strokerate.minimum} SPM`)
}

function testSessionMaximumStrokerate (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.strokerate.maximum, expectedValue, `Session maximum strokerate should be ${expectedValue} SPM at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.strokerate.maximum} SPM`)
}

function testSessionAverageDragfactor (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.dragfactor.average, expectedValue, `Session average dragfactor should be ${expectedValue} N*m*s^2 at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.dragfactor.average}`)
}

function testSessionMinimumDragfactor (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.dragfactor.minimum, expectedValue, `Session minimum dragfactor should be ${expectedValue} N*m*s^2 at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.dragfactor.minimum}`)
}

function testSessionMaximumDragfactor (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.dragfactor.maximum, expectedValue, `Session maximum dragfactor should be ${expectedValue} N*m*s^2 at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().workout.dragfactor.maximum}`)
}

function testSessionNumberOfIntervals (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().workout.numberOfIntervals, expectedValue, `workout.numberOfIntervals should be ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().workout.numberOfIntervals}`)
}

function testIntervalNumber (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.number, expectedValue, `Last interval number should be ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.number}`)
}

function testIntervalWorkoutStepNumber (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.number, expectedValue, `interval.workoutStepNumber should be ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().interval.number}`)
}

function testIntervalType (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.type, expectedValue, `Interval type should be ${expectedValue}, is ${sessionManager.getMetrics().interval.type}`)
}

function testIntervalTime (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.movingTime.sinceStart, expectedValue, `Last interval moving time should be ${expectedValue} seconds at ${sessionManager.getMetrics().interval.movingTime.sinceStart} seconds`)
}

function testIntervalMovingTimeTarget (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.movingTime.target, expectedValue, `interval.movingTime.target should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().interval.movingTime.target}`)
}

function testIntervalMovingTimeToEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.movingTime.toEnd, expectedValue, `interval.movingTime.toEnd should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().interval.movingTime.toEnd}`)
}

function testIntervalMovingTimeProjectedEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.movingTime.projectedEnd, expectedValue, `interval.movingTime.projectedEnd should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().interval.movingTime.projectedEnd}`)
}

function testIntervalTimeSpentTotal (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.timeSpent.total, expectedValue, `interval.timeSpent.total should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().interval.timeSpent.total}`)
}

function testIntervalTimeSpentMoving (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.timeSpent.moving, expectedValue, `interval.timeSpent.moving should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().interval.timeSpent.moving}`)
}

function testIntervalTimeSpentRest (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.timeSpent.rest, expectedValue, `interval.timeSpent.rest should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().interval.timeSpent.rest}`)
}

function testIntervalDistance (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.distance.fromStart, expectedValue, `Last interval distance should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.distance.fromStart} meters`)
}

function testIntervalDistanceToEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.distance.toEnd, expectedValue, `interval.distance.toEnd should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().interval.distance.toEnd}`)
}

function testIntervalDistanceTarget (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.distance.target, expectedValue, `interval.distance.target should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().interval.distance.target}`)
}

function testIntervalDistanceProjectedEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.distance.projectedEnd, expectedValue, `interval.distance.projectedEnd should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().interval.distance.projectedEnd}`)
}

function testIntervalWorkSinceStart (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.work.sinceStart, expectedValue, `interval.work.sinceStart should be ${expectedValue} Joules at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().interval.work.sinceStart}`)
}

function testIntervalCaloriesSinceStart (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.calories.sinceStart, expectedValue, `interval.calories.sinceStart should be ${expectedValue} kCal at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().interval.calories.sinceStart}`)
}

function testIntervalCaloriesTarget (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.calories.target, expectedValue, `interval.calories.target should be ${expectedValue} kCal at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().interval.calories.target}`)
}

function testIntervalCaloriesToEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.calories.toEnd, expectedValue, `interval.calories.toEnd should be ${expectedValue} kCal at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().interval.calories.toEnd}`)
}

function testIntervalNumberOfStrokes (sessionManager, expectedValue) {
  // Please note there is a stroke 0
  assert.strictEqual(sessionManager.getMetrics().interval.numberOfStrokes, expectedValue, `Interval numberOfStrokes should be ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.numberOfStrokes}`)
}

function testIntervalAveragePace (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.pace.average, expectedValue, `Last interval average pace should be ${expectedValue} sec/500m at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.pace.average} sec/500 meters`)
}

function testIntervalMinimumPace (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.pace.minimum, expectedValue, `Last interval minimum pace should be ${expectedValue} sec/500m at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.pace.minimum} sec/500 meters`)
}

function testIntervalMaximumPace (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.pace.maximum, expectedValue, `Last interval maximum pace should be ${expectedValue} sec/500m at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.pace.maximum} sec/500 meters`)
}

function testIntervalMinimumLinearVelocity (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.linearVelocity.minimum, expectedValue, `interval.linearVelocity.minimum should be ${expectedValue} m/s at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().interval.linearVelocity.minimum}`)
}

function testIntervalAverageLinearVelocity (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.linearVelocity.average, expectedValue, `interval.linearVelocity.average should be ${expectedValue} m/s at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().interval.linearVelocity.average}`)
}

function testIntervalMaximumLinearVelocity (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.linearVelocity.maximum, expectedValue, `interval.linearVelocity.maximum should be ${expectedValue} m/s at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().interval.linearVelocity.maximum}`)
}

function testIntervalAveragePower (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.power.average, expectedValue, `Last interval average power should be ${expectedValue} Watt at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.power.average} Watt`)
}

function testIntervalMinimumPower (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.power.minimum, expectedValue, `Last interval minimum power should be ${expectedValue} Watt at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.power.minimum} Watt`)
}

function testIntervalMaximumPower (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.power.maximum, expectedValue, `Last interval maximum power should be ${expectedValue} Watt at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.power.maximum} Watt`)
}

function testIntervalAverageaverageForce (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.averageForce.average, expectedValue, `Interval average averageForce should be ${expectedValue} N at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.averageForce.average} N`)
}

function testIntervalMinimumaverageForce (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.averageForce.minimum, expectedValue, `Interval minimum averageForce should be ${expectedValue} N at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.averageForce.minimum} N`)
}

function testIntervalMaximumaverageForce (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.averageForce.maximum, expectedValue, `Interval maximum averageForce should be ${expectedValue} N at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.averageForce.maximum} N`)
}

function testIntervalAverageStrokedistance (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.strokeDistance.average, expectedValue, `Last interval average strokeDistance should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.strokeDistance.average} meters`)
}

function testIntervalMinimumStrokedistance (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.strokeDistance.minimum, expectedValue, `Last interval minimum strokeDistance should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.strokeDistance.minimum} meters`)
}

function testIntervalMaximumStrokedistance (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.strokeDistance.maximum, expectedValue, `Last interval maximum strokeDistance should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.strokeDistance.maximum} meters`)
}

function testIntervalAverageStrokerate (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.strokerate.average, expectedValue, `Last interval average strokerate should be ${expectedValue} SPM at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.strokerate.average} SPM`)
}

function testIntervalMinimumStrokerate (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.strokerate.minimum, expectedValue, `Last interval minimum strokerate should be ${expectedValue} SPM at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.strokerate.minimum} SPM`)
}

function testIntervalMaximumStrokerate (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.strokerate.maximum, expectedValue, `Last interval maximum strokerate should be ${expectedValue} SPM at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.strokerate.maximum} SPM`)
}

function testIntervalAverageDragfactor (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.dragfactor.average, expectedValue, `Last interval average dragfactor should be ${expectedValue} N*m*s^2 at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.dragfactor.average}`)
}

function testIntervalMinimumDragfactor (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.dragfactor.minimum, expectedValue, `Last interval minimum dragfactor should be ${expectedValue} N*m*s^2 at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.dragfactor.minimum}`)
}

function testIntervalMaximumDragfactor (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().interval.dragfactor.maximum, expectedValue, `Last interval maximum dragfactor should be ${expectedValue} N*m*s^2 at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().interval.dragfactor.maximum}`)
}

function testSplitNumber (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.number, expectedValue, `Last split number should be ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.number}`)
}

function testSplitType (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.type, expectedValue, `Split type should be ${expectedValue}, is ${sessionManager.getMetrics().split.type}`)
}

function testSplitTime (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.movingTime.sinceStart, expectedValue, `Last split moving time should be ${expectedValue} seconds at ${sessionManager.getMetrics().split.movingTime.sinceStart} seconds`)
}

function testSplitMovingTimeTarget (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.movingTime.target, expectedValue, `split.movingTime.target should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().split.movingTime.target}`)
}

function testSplitMovingTimeToEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.movingTime.toEnd, expectedValue, `split.movingTime.toEnd should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().split.movingTime.toEnd}`)
}

function testSplitMovingTimeProjectedEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.movingTime.projectedEnd, expectedValue, `split.movingTime.projectedEnd should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().split.movingTime.projectedEnd}`)
}

function testSplitTimeSpentTotal (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.timeSpent.total, expectedValue, `split.timeSpent.total should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().split.timeSpent.total}`)
}

function testSplitTimeSpentMoving (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.timeSpent.moving, expectedValue, `split.timeSpent.moving should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().split.timeSpent.moving}`)
}

function testSplitTimeSpentRest (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.timeSpent.rest, expectedValue, `split.timeSpent.rest should be ${expectedValue} sec at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().split.timeSpent.rest}`)
}

function testSplitDistance (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.distance.fromStart, expectedValue, `Last split distance should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.distance.fromStart} meters`)
}

function testSplitDistanceToEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.distance.toEnd, expectedValue, `split.distance.toEnd should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().split.distance.toEnd}`)
}

function testSplitDistanceTarget (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.distance.target, expectedValue, `split.distance.target should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().split.distance.target}`)
}

function testSplitDistanceProjectedEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.distance.projectedEnd, expectedValue, `split.distance.projectedEnd should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().split.distance.projectedEnd}`)
}

function testSplitWorkSinceStart (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.work.sinceStart, expectedValue, `split.work.sinceStart should be ${expectedValue} Joules at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().split.work.sinceStart}`)
}

function testSplitCaloriesSinceStart (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.calories.sinceStart, expectedValue, `split.calories.sinceStart should be ${expectedValue} kCal at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().split.calories.sinceStart}`)
}

function testSplitCaloriesTarget (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.calories.target, expectedValue, `split.calories.target should be ${expectedValue} kCal at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().split.calories.target}`)
}

function testSplitCaloriesToEnd (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.calories.toEnd, expectedValue, `split.calories.toEnd should be ${expectedValue} kCal at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().split.calories.toEnd}`)
}

function testSplitNumberOfStrokes (sessionManager, expectedValue) {
  // Please note there is a stroke 0
  assert.strictEqual(sessionManager.getMetrics().split.numberOfStrokes, expectedValue, `Split numberOfStrokes should be ${expectedValue} at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.numberOfStrokes}`)
}

function testSplitAveragePace (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.pace.average, expectedValue, `Last split average pace should be ${expectedValue} sec/500m at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.pace.average} sec/500 meters`)
}

function testSplitMinimumPace (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.pace.minimum, expectedValue, `Last split minimum pace should be ${expectedValue} sec/500m at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.pace.minimum} sec/500 meters`)
}

function testSplitMaximumPace (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.pace.maximum, expectedValue, `Last split maximum pace should be ${expectedValue} sec/500m at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.pace.maximum} sec/500 meters`)
}

function testSplitMinimumLinearVelocity (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.linearVelocity.minimum, expectedValue, `split.linearVelocity.minimum should be ${expectedValue} m/s at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().split.linearVelocity.minimum}`)
}

function testSplitAverageLinearVelocity (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.linearVelocity.average, expectedValue, `split.linearVelocity.average should be ${expectedValue} m/s at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().split.linearVelocity.average}`)
}

function testSplitMaximumLinearVelocity (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.linearVelocity.maximum, expectedValue, `split.linearVelocity.maximum should be ${expectedValue} m/s at ${sessionManager.getMetrics().totalMovingTime} seconds, is ${sessionManager.getMetrics().split.linearVelocity.maximum}`)
}

function testSplitAveragePower (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.power.average, expectedValue, `Last split average power should be ${expectedValue} Watt at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.power.average} Watt`)
}

function testSplitMinimumPower (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.power.minimum, expectedValue, `Last split minimum power should be ${expectedValue} Watt at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.power.minimum} Watt`)
}

function testSplitMaximumPower (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.power.maximum, expectedValue, `Last split maximum power should be ${expectedValue} Watt at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.power.maximum} Watt`)
}

function testSplitAverageaverageForce (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.averageForce.average, expectedValue, `Split average averageForce should be ${expectedValue} N at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.averageForce.average} N`)
}

function testSplitMinimumaverageForce (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.averageForce.minimum, expectedValue, `Split minimum averageForce should be ${expectedValue} N at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.averageForce.minimum} N`)
}

function testSplitMaximumaverageForce (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.averageForce.maximum, expectedValue, `Split maximum averageForce should be ${expectedValue} N at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.averageForce.maximum} N`)
}

function testSplitAverageStrokedistance (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.strokeDistance.average, expectedValue, `Last split average strokeDistance should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.strokeDistance.average} meters`)
}

function testSplitMinimumStrokedistance (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.strokeDistance.minimum, expectedValue, `Last split minimum strokeDistance should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.strokeDistance.minimum} meters`)
}

function testSplitMaximumStrokedistance (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.strokeDistance.maximum, expectedValue, `Last split maximum strokeDistance should be ${expectedValue} meters at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.strokeDistance.maximum} meters`)
}

function testSplitAverageStrokerate (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.strokerate.average, expectedValue, `Last split average strokerate should be ${expectedValue} SPM at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.strokerate.average} SPM`)
}

function testSplitMinimumStrokerate (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.strokerate.minimum, expectedValue, `Last split minimum strokerate should be ${expectedValue} SPM at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.strokerate.minimum} SPM`)
}

function testSplitMaximumStrokerate (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.strokerate.maximum, expectedValue, `Last split maximum strokerate should be ${expectedValue} SPM at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.strokerate.maximum} SPM`)
}

function testSplitAverageDragfactor (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.dragfactor.average, expectedValue, `Last split average dragfactor should be ${expectedValue} N*m*s^2 at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.dragfactor.average}`)
}

function testSplitMinimumDragfactor (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.dragfactor.minimum, expectedValue, `Last split minimum dragfactor should be ${expectedValue} N*m*s^2 at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.dragfactor.minimum}`)
}

function testSplitMaximumDragfactor (sessionManager, expectedValue) {
  assert.strictEqual(sessionManager.getMetrics().split.dragfactor.maximum, expectedValue, `Last split maximum dragfactor should be ${expectedValue} N*m*s^2 at ${sessionManager.getMetrics().totalMovingTime} sec, is ${sessionManager.getMetrics().split.dragfactor.maximum}`)
}
