'use strict' /**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file This test is a test of the Rowingstatistics object, that tests wether this object fills all fields correctly, given one validated rower, (the
 * Concept2 RowErg) using a validated cycle of strokes. The combination with all possible known rowers is tested.
 *
 * The tests, in order of appearance:
 * - Init_01: Behaviour at initialisation
 * - Data_Behaviour_01: Three perfect identical strokes, including the settling behaviour of the metrics (identical to Rower.test.ts)
 * - Theoretical_01 to _04: Six strokes of the cleanSimulatorDrive and a dwell, with clean data, random, systematic, and random and systematic noise,
 *   checked halfway the fourth drive and after the dwell
 * - CurveFidelity_01 to _08: All metrics, including the handle force, velocity and power curves, after three strokes of the pyramid, parabola,
 *   dromedaryLeft, dromedaryRight, camel, alps, artificialStroke and cleanSimulatorDrive, with clean data
 * - Noisy_CurveFidelity_01 to _08, Biased_CurveFidelity_01 to _08 and RandomAndSystematic_CurveFidelity_01 to _08: The same with random, systematic,
 *   and random and systematic noise
 * - Totals_01 to _04: All metrics after 200 strokes, with the same four noise variants
 * - C2_ModelC_01, C2_RowErg_01, DKN_R320_01, NordicT_RX800_01, Merarch_R50_01, Oartec_Slider_01, Schwinn_Wndrggr_01, Sportstech_WRX700_01 and _02,
 *   TopiomV2_01: Recorded sessions with the supported machine profiles
 */
// @vitest-environment node
import { test, assert, describe } from 'vitest'
import rowerProfiles from '../../config/rowerProfiles.js'
import { replayRowingSession } from '../recorders/RowingReplayer.js'
import { deepMerge } from '../tools/Helper.js'
import { alps, artificialStroke, camel, cleanSimulatorDrive, cleanSimulatorDwell, cleanSimulatorRecovery, createImpulseStream, createStrokeChain, dromedaryLeft, dromedaryRight, parabola, pyramid, fuzzing } from './utils/BasicCurves.ts'

import { createRowingStatistics } from './RowingStatistics.ts'

const baseConfig = {
  loglevel: {
    default: 'silent',
    RowingEngine: 'silent'
  },
  numOfPhasesForAveragingScreenData: 2,
  rowerSettings: { // Based on Concept 2 settings, as this is the validation system
    numOfImpulsesPerRevolution: 6,
    sprocketRadius: 1.4,
    maximumStrokeTimeBeforePause: 0.3, // Modification to standard settings to shorten test cases
    dragFactor: 110,
    autoAdjustDragFactor: true,
    minimumDragQuality: 0.95,
    dragFactorSmoothing: 3,
    minimumTimeBetweenImpulses: 0.005,
    maximumTimeBetweenImpulses: 0.017,
    flankLength: 12,
    systematicErrorAgressiveness: 0,
    systematicErrorNumberOfDatapoints: 1,
    minimumStrokeQuality: 0.36,
    minimumForceBeforeStroke: 20, // Modification to standard settings to shorten test cases
    minimumRecoverySlope: 0.00070,
    autoAdjustRecoverySlope: false, // Modification to standard settings to shorten test cases
    autoAdjustRecoverySlopeMargin: 0.04,
    minimumDriveTime: 0.04, // Modification to standard settings to shorten test cases
    minimumRecoveryTime: 0.09, // Modification to standard settings to shorten test cases
    flywheelInertia: 0.10138,
    magicConstant: 2.8
  }
}

const theoreticalConfig = {
  loglevel: {
    default: 'silent',
    RowingEngine: 'silent'
  },
  numOfPhasesForAveragingScreenData: 2,
  rowerSettings: deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
}

describe('Initialisation of the RowingStatistics object', () => {
  /**
   * @description Test behaviour for no datapoints
   */
  test('Init_01: Correct rower behaviour at initialisation', () => {
    const rowingStatistics = createRowingStatistics(baseConfig)
    testStrokeState(rowingStatistics, 'WaitingForDrive')
    testTotalMovingTime(rowingStatistics, 0)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testTotalLinearDistance(rowingStatistics, 0)
    testCycleDuration(rowingStatistics, undefined) // Default value
    testCycleDistance(rowingStatistics, undefined)
    testCycleLinearVelocity(rowingStatistics, undefined)
    testCyclePower(rowingStatistics, undefined)
    testDriveDuration(rowingStatistics, undefined)
    testDriveDistance(rowingStatistics, undefined)
    testDriveLength(rowingStatistics, undefined)
    testDriveAverageHandleForce(rowingStatistics, undefined)
    testDrivePeakHandleForce(rowingStatistics, undefined)
    testDrivePeakHandleForcePosition(rowingStatistics, undefined)
    testDriveHandleForceCurve(rowingStatistics, [])
    testDriveHandleVelocityCurve(rowingStatistics, [])
    testDriveHandlePowerCurve(rowingStatistics, [])
    testRecoveryDuration(rowingStatistics, undefined)
    testDragFactor(rowingStatistics, undefined)
  })

  /**
   * @todo Test behaviour for one datapoint
   */
})

describe('Data behaviour of the RowingStatistics object', () => {
  /**
   * @description Test behaviour for three perfect identical strokes, including settingling behaviour of metrics
   */
  test('Data_Behaviour_01: Test behaviour for three perfect identical strokes, including settingling behaviour of metrics (identical to Rower.test.js)', () => {
    const rowingStatistics = createRowingStatistics(baseConfig)
    testStrokeState(rowingStatistics, 'WaitingForDrive')
    testTotalMovingTime(rowingStatistics, 0)
    testTotalLinearDistance(rowingStatistics, 0)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testCycleDuration(rowingStatistics, undefined) // Default value
    testCycleDistance(rowingStatistics, undefined)
    testCycleLinearVelocity(rowingStatistics, undefined)
    testCyclePower(rowingStatistics, undefined)
    testDriveDuration(rowingStatistics, undefined)
    testDriveDistance(rowingStatistics, undefined)
    testDriveLength(rowingStatistics, undefined)
    testDriveAverageHandleForce(rowingStatistics, undefined)
    testDrivePeakHandleForce(rowingStatistics, undefined)
    testRecoveryDuration(rowingStatistics, undefined)
    testDragFactor(rowingStatistics, undefined)
    // Drive initial stroke starts here
    rowingStatistics.handleRotationImpulse(0.011221636)
    rowingStatistics.handleRotationImpulse(0.011175504)
    rowingStatistics.handleRotationImpulse(0.01116456)
    rowingStatistics.handleRotationImpulse(0.011130263)
    rowingStatistics.handleRotationImpulse(0.011082613)
    rowingStatistics.handleRotationImpulse(0.011081761)
    rowingStatistics.handleRotationImpulse(0.011062297)
    rowingStatistics.handleRotationImpulse(0.011051853)
    rowingStatistics.handleRotationImpulse(0.010973313)
    rowingStatistics.handleRotationImpulse(0.010919756)
    rowingStatistics.handleRotationImpulse(0.01086431)
    rowingStatistics.handleRotationImpulse(0.010800864)
    rowingStatistics.handleRotationImpulse(0.010956987)
    rowingStatistics.handleRotationImpulse(0.010653396)
    rowingStatistics.handleRotationImpulse(0.010648619)
    rowingStatistics.handleRotationImpulse(0.010536818)
    rowingStatistics.handleRotationImpulse(0.010526151)
    rowingStatistics.handleRotationImpulse(0.010511225)
    rowingStatistics.handleRotationImpulse(0.010386684)
    testStrokeState(rowingStatistics, 'Drive')
    testTotalMovingTime(rowingStatistics, 0.077918634)
    testTotalLinearDistance(rowingStatistics, 0.2135951659708087)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testCycleDuration(rowingStatistics, undefined) // still default value
    testCycleDistance(rowingStatistics, undefined)
    testCycleLinearVelocity(rowingStatistics, undefined) // This isn't filled after the first drive, as we haven't survived a complete cycle yet
    testCyclePower(rowingStatistics, undefined) // This isn't filled after the first drive, as we haven't survived a complete cycle yet
    testDriveDuration(rowingStatistics, undefined) // Shouldn't this one be filled after the first drive?
    testDriveDistance(rowingStatistics, undefined)
    testDriveLength(rowingStatistics, undefined) // Shouldn't this one be filled after the first drive?
    testDriveAverageHandleForce(rowingStatistics, undefined)
    testDrivePeakHandleForce(rowingStatistics, undefined)
    testDrivePeakHandleForcePosition(rowingStatistics, undefined)
    testDriveHandleForceCurve(rowingStatistics, [])
    testDriveHandleVelocityCurve(rowingStatistics, [])
    testDriveHandlePowerCurve(rowingStatistics, [])
    testRecoveryDuration(rowingStatistics, undefined)
    testDragFactor(rowingStatistics, undefined)
    // Recovery initial stroke starts here
    rowingStatistics.handleRotationImpulse(0.010769)
    rowingStatistics.handleRotationImpulse(0.010707554)
    rowingStatistics.handleRotationImpulse(0.010722165)
    rowingStatistics.handleRotationImpulse(0.01089567)
    rowingStatistics.handleRotationImpulse(0.010917504)
    rowingStatistics.handleRotationImpulse(0.010997969)
    rowingStatistics.handleRotationImpulse(0.011004655)
    rowingStatistics.handleRotationImpulse(0.011013618)
    rowingStatistics.handleRotationImpulse(0.011058193)
    rowingStatistics.handleRotationImpulse(0.010807149)
    rowingStatistics.handleRotationImpulse(0.0110626)
    rowingStatistics.handleRotationImpulse(0.011090787)
    rowingStatistics.handleRotationImpulse(0.011099509)
    rowingStatistics.handleRotationImpulse(0.011131862)
    rowingStatistics.handleRotationImpulse(0.011209919)
    testStrokeState(rowingStatistics, 'Recovery')
    testTotalMovingTime(rowingStatistics, 0.23894732900000007)
    testTotalLinearDistance(rowingStatistics, 0.7475830808978304)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testCycleDuration(rowingStatistics, undefined)
    testCycleDistance(rowingStatistics, undefined)
    testCycleLinearVelocity(rowingStatistics, undefined)
    testCyclePower(rowingStatistics, undefined)
    testDriveDuration(rowingStatistics, undefined)
    testDriveDistance(rowingStatistics, 0.4271903319416174)
    testDriveLength(rowingStatistics, 0.1759291886010284)
    testDriveAverageHandleForce(rowingStatistics, 270.6332050191824)
    testDrivePeakHandleForce(rowingStatistics, 333.19513219729004)
    testDrivePeakHandleForcePosition(rowingStatistics, 0.9090909090909091)
    testDriveHandleForceCurve(rowingStatistics, [207.7161201866405, 212.78265882888064, 221.340708461272, 234.43302185628286, 246.26680164337506, 258.5187614618056, 274.34639342684244, 294.45031197166253, 313.50854037651646, 328.52089702705723, 333.19513219729004, 322.5191127925636])
    testDriveHandleVelocityCurve(rowingStatistics, [1.30951589926936, 1.3123176700394579, 1.3152290102571285, 1.3183296120815213, 1.3214035621407256, 1.324581994609861, 1.3282892618705004, 1.3325569158525195, 1.3378008932901944, 1.343779116331463, 1.3508926989825274, 1.3591418423050923])
    testDriveHandlePowerCurve(rowingStatistics, [272.007561918951, 279.2384430591175, 291.1137209191304, 309.0599947628922, 325.41782892855935, 342.42929670114927, 364.4113684217744, 392.3717995927708, 419.41200536980864, 441.45952070343856, 450.11087142183715, 438.34922113948875])
    testRecoveryDuration(rowingStatistics, undefined)
    testDragFactor(rowingStatistics, undefined)
    // Drive second stroke starts here
    rowingStatistics.handleRotationImpulse(0.011221636)
    rowingStatistics.handleRotationImpulse(0.011175504)
    rowingStatistics.handleRotationImpulse(0.01116456)
    rowingStatistics.handleRotationImpulse(0.011130263)
    rowingStatistics.handleRotationImpulse(0.011082613)
    rowingStatistics.handleRotationImpulse(0.011081761)
    rowingStatistics.handleRotationImpulse(0.011062297)
    rowingStatistics.handleRotationImpulse(0.011051853)
    rowingStatistics.handleRotationImpulse(0.010973313)
    rowingStatistics.handleRotationImpulse(0.010919756)
    rowingStatistics.handleRotationImpulse(0.01086431)
    rowingStatistics.handleRotationImpulse(0.010800864)
    rowingStatistics.handleRotationImpulse(0.010956987)
    rowingStatistics.handleRotationImpulse(0.010653396)
    rowingStatistics.handleRotationImpulse(0.010648619)
    rowingStatistics.handleRotationImpulse(0.010536818)
    rowingStatistics.handleRotationImpulse(0.010526151)
    rowingStatistics.handleRotationImpulse(0.010511225)
    rowingStatistics.handleRotationImpulse(0.010386684)
    testStrokeState(rowingStatistics, 'Drive')
    testTotalMovingTime(rowingStatistics, 0.44915539800000004)
    testTotalLinearDistance(rowingStatistics, 1.7914184596855676)
    testTotalNumberOfStrokes(rowingStatistics, 1)
    testCycleDuration(rowingStatistics, undefined)
    testCycleDistance(rowingStatistics, undefined)
    testCycleLinearVelocity(rowingStatistics, undefined)
    testCyclePower(rowingStatistics, undefined)
    testDriveDuration(rowingStatistics, 0.143485717)
    testDriveDistance(rowingStatistics, 0.4271903319416174)
    testDriveLength(rowingStatistics, 0.1759291886010284)
    testDriveHandleForceCurve(rowingStatistics, [207.7161201866405, 212.78265882888064, 221.340708461272, 234.43302185628286, 246.26680164337506, 258.5187614618056, 274.34639342684244, 294.45031197166253, 313.50854037651646, 328.52089702705723, 333.19513219729004, 322.5191127925636])
    testDrivePeakHandleForce(rowingStatistics, 333.19513219729004)
    testDrivePeakHandleForcePosition(rowingStatistics, 0.9090909090909091)
    testDriveAverageHandleForce(rowingStatistics, 270.6332050191824)
    testDriveHandleVelocityCurve(rowingStatistics, [1.30951589926936, 1.3123176700394579, 1.3152290102571285, 1.3183296120815213, 1.3214035621407256, 1.324581994609861, 1.3282892618705004, 1.3325569158525195, 1.3378008932901944, 1.343779116331463, 1.3508926989825274, 1.3591418423050923])
    testDriveHandlePowerCurve(rowingStatistics, [272.007561918951, 279.2384430591175, 291.1137209191304, 309.0599947628922, 325.41782892855935, 342.42929670114927, 364.4113684217744, 392.3717995927708, 419.41200536980864, 441.45952070343856, 450.11087142183715, 438.34922113948875])
    testRecoveryDuration(rowingStatistics, 0.21654112800000003)
    testDragFactor(rowingStatistics, 282.0064763976415)
    // Recovery second stroke starts here
    rowingStatistics.handleRotationImpulse(0.010769)
    rowingStatistics.handleRotationImpulse(0.010707554)
    rowingStatistics.handleRotationImpulse(0.010722165)
    rowingStatistics.handleRotationImpulse(0.01089567)
    rowingStatistics.handleRotationImpulse(0.010917504)
    rowingStatistics.handleRotationImpulse(0.010997969)
    rowingStatistics.handleRotationImpulse(0.011004655)
    rowingStatistics.handleRotationImpulse(0.011013618)
    rowingStatistics.handleRotationImpulse(0.011058193)
    rowingStatistics.handleRotationImpulse(0.010807149)
    rowingStatistics.handleRotationImpulse(0.0110626)
    rowingStatistics.handleRotationImpulse(0.011090787)
    rowingStatistics.handleRotationImpulse(0.011099509)
    rowingStatistics.handleRotationImpulse(0.011131862)
    rowingStatistics.handleRotationImpulse(0.011209919)
    testStrokeState(rowingStatistics, 'Recovery')
    testTotalMovingTime(rowingStatistics, 0.6101840930000001)
    testTotalLinearDistance(rowingStatistics, 2.5222549566912553)
    testTotalNumberOfStrokes(rowingStatistics, 1)
    testCycleDuration(rowingStatistics, undefined)
    testCycleDistance(rowingStatistics, undefined)
    testCycleLinearVelocity(rowingStatistics, undefined)
    testCyclePower(rowingStatistics, undefined)
    testDriveDuration(rowingStatistics, 0.22872752900000004)
    testDriveDistance(rowingStatistics, 1.0231710958079627)
    testDriveLength(rowingStatistics, 0.3078760800517996)
    testDriveHandleForceCurve(rowingStatistics, [148.9889396299051, 179.88649526540675, 213.17474140699204, 248.45234561875705, 284.21040563540015, 318.9223225184001, 351.3013421643113, 378.8659171738342, 403.79861323184286, 424.84310042451926, 441.2804206660102, 447.3814024341998, 438.3142329833226, 411.7604064988463, 371.35456517659054, 319.33183582427773, 259.2205442763451, 194.7584013456271, 132.23539895138626, 75.65564624944999])
    testDrivePeakHandleForce(rowingStatistics, 447.3814024341998)
    testDrivePeakHandleForcePosition(rowingStatistics, 0.5789473684210527)
    testDriveAverageHandleForce(rowingStatistics, 302.1868538737712)
    testDriveHandleVelocityCurve(rowingStatistics, [1.3131326075582002, 1.3112515994309741, 1.3105844367094541, 1.3112497545631219, 1.3131274346879827, 1.3159655252233282, 1.3194727548724523, 1.3235333577498418, 1.3278785268590165, 1.3323905142928525, 1.337709301309963, 1.343734523460573, 1.3508679158564256, 1.3591418423050918, 1.3682169244321996, 1.3768142679335154, 1.3839461382784657, 1.3886941521617153, 1.3905029302004563, 1.3888828247216045, 1.3843402190902718])
    testDriveHandlePowerCurve(rowingStatistics, [17.70803828837604, 195.3619853872379, 235.756441069051, 279.52532734897534, 326.24959124457047, 374.0110957259246, 420.8093154836741, 464.95904497675696, 503.08791597388114, 538.0174419547158, 568.3165670352421, 592.9637357761225, 604.3531826992123, 595.7312141254964, 563.3775569828038, 511.28626379737636, 441.93806101838214, 359.9780539567374, 270.812127752251, 183.65947442378965, 104.7331539043797])
    testRecoveryDuration(rowingStatistics, 0.21654112800000003)
    testDragFactor(rowingStatistics, 282.0064763976415)
    // Drive third stroke starts here
    rowingStatistics.handleRotationImpulse(0.011221636)
    rowingStatistics.handleRotationImpulse(0.011175504)
    rowingStatistics.handleRotationImpulse(0.01116456)
    rowingStatistics.handleRotationImpulse(0.011130263)
    rowingStatistics.handleRotationImpulse(0.011082613)
    rowingStatistics.handleRotationImpulse(0.011081761)
    rowingStatistics.handleRotationImpulse(0.011062297)
    rowingStatistics.handleRotationImpulse(0.011051853)
    rowingStatistics.handleRotationImpulse(0.010973313)
    rowingStatistics.handleRotationImpulse(0.010919756)
    rowingStatistics.handleRotationImpulse(0.01086431)
    rowingStatistics.handleRotationImpulse(0.010800864)
    rowingStatistics.handleRotationImpulse(0.010956987)
    rowingStatistics.handleRotationImpulse(0.010653396)
    rowingStatistics.handleRotationImpulse(0.010648619)
    rowingStatistics.handleRotationImpulse(0.010536818)
    rowingStatistics.handleRotationImpulse(0.010526151)
    rowingStatistics.handleRotationImpulse(0.010511225)
    rowingStatistics.handleRotationImpulse(0.010386684)
    testStrokeState(rowingStatistics, 'Drive')
    testTotalMovingTime(rowingStatistics, 0.8203921620000004)
    testTotalLinearDistance(rowingStatistics, 3.447981186231793)
    testTotalNumberOfStrokes(rowingStatistics, 2)
    testCycleDuration(rowingStatistics, undefined)
    testCycleDistance(rowingStatistics, undefined)
    testCycleLinearVelocity(rowingStatistics, undefined)
    testCyclePower(rowingStatistics, undefined)
    testDriveDuration(rowingStatistics, 0.22872752900000004)
    testDriveDistance(rowingStatistics, 1.0231710958079627)
    testDriveLength(rowingStatistics, 0.3078760800517996)
    testDriveHandleForceCurve(rowingStatistics, [148.9889396299051, 179.88649526540675, 213.17474140699204, 248.45234561875705, 284.21040563540015, 318.9223225184001, 351.3013421643113, 378.8659171738342, 403.79861323184286, 424.84310042451926, 441.2804206660102, 447.3814024341998, 438.3142329833226, 411.7604064988463, 371.35456517659054, 319.33183582427773, 259.2205442763451, 194.7584013456271, 132.23539895138626, 75.65564624944999])
    testDrivePeakHandleForce(rowingStatistics, 447.3814024341998)
    testDrivePeakHandleForcePosition(rowingStatistics, 0.5789473684210527)
    testDriveAverageHandleForce(rowingStatistics, 302.1868538737712)
    testDriveHandleVelocityCurve(rowingStatistics, [1.3131326075582002, 1.3112515994309741, 1.3105844367094541, 1.3112497545631219, 1.3131274346879827, 1.3159655252233282, 1.3194727548724523, 1.3235333577498418, 1.3278785268590165, 1.3323905142928525, 1.337709301309963, 1.343734523460573, 1.3508679158564256, 1.3591418423050918, 1.3682169244321996, 1.3768142679335154, 1.3839461382784657, 1.3886941521617153, 1.3905029302004563, 1.3888828247216045, 1.3843402190902718])
    testDriveHandlePowerCurve(rowingStatistics, [17.70803828837604, 195.3619853872379, 235.756441069051, 279.52532734897534, 326.24959124457047, 374.0110957259246, 420.8093154836741, 464.95904497675696, 503.08791597388114, 538.0174419547158, 568.3165670352421, 592.9637357761225, 604.3531826992123, 595.7312141254964, 563.3775569828038, 511.28626379737636, 441.93806101838214, 359.9780539567374, 270.812127752251, 183.65947442378965, 104.7331539043797])
    testRecoveryDuration(rowingStatistics, 0.09812447700000015)
    testDragFactor(rowingStatistics, 282.0064763976415)
    // Recovery third stroke starts here
    rowingStatistics.handleRotationImpulse(0.010769)
    rowingStatistics.handleRotationImpulse(0.010707554)
    rowingStatistics.handleRotationImpulse(0.010722165)
    rowingStatistics.handleRotationImpulse(0.01089567)
    rowingStatistics.handleRotationImpulse(0.010917504)
    rowingStatistics.handleRotationImpulse(0.010997969)
    rowingStatistics.handleRotationImpulse(0.011004655)
    rowingStatistics.handleRotationImpulse(0.011013618)
    rowingStatistics.handleRotationImpulse(0.011058193)
    rowingStatistics.handleRotationImpulse(0.010807149)
    rowingStatistics.handleRotationImpulse(0.0110626)
    rowingStatistics.handleRotationImpulse(0.011090787)
    rowingStatistics.handleRotationImpulse(0.011099509)
    rowingStatistics.handleRotationImpulse(0.011131862)
    rowingStatistics.handleRotationImpulse(0.011209919)
    testStrokeState(rowingStatistics, 'Recovery')
    testTotalMovingTime(rowingStatistics, 0.9814208570000005)
    testTotalLinearDistance(rowingStatistics, 4.178817683237481)
    testTotalNumberOfStrokes(rowingStatistics, 2)
    testCycleDuration(rowingStatistics, undefined)
    testCycleDistance(rowingStatistics, undefined)
    testCycleLinearVelocity(rowingStatistics, undefined)
    testCyclePower(rowingStatistics, undefined)
    testDriveDuration(rowingStatistics, 0.27311228700000023)
    testDriveDistance(rowingStatistics, 1.2180608283428125)
    testDriveLength(rowingStatistics, 0.36651914291880905)
    testDriveHandleForceCurve(rowingStatistics, [30.132752714007047, 52.59246485479833, 74.03650009041712, 96.978787147989, 121.57343424414125, 148.98893962993205, 179.88649526543574, 213.1747414070285, 248.45234561879778, 284.2104056354567, 318.92232251846633, 351.3013421643863, 378.8659171739206, 403.79861323190744, 424.8431004245504, 441.28042066604496, 447.38140243422896, 438.31423298334545, 411.7604064988689, 371.35456517661964, 319.3318358242967, 259.22054427634356, 194.7584013456227, 132.23539895137677, 75.65564624942317])
    testDrivePeakHandleForce(rowingStatistics, 447.38140243422896)
    testDrivePeakHandleForcePosition(rowingStatistics, 0.6666666666666666)
    testDriveAverageHandleForce(rowingStatistics, 256.7620406610962)
    testDriveHandleVelocityCurve(rowingStatistics, [1.326174437056038, 1.3228715373497204, 1.3192892305204205, 1.3159131537408104, 1.3131326075581893, 1.3112515994309633, 1.3105844367094448, 1.311249754563114, 1.3131274346879764, 1.3159655252233236, 1.319472754872451, 1.3235333577498412, 1.3278785268590152, 1.3323905142928527, 1.3377093013099608, 1.343734523460573, 1.3508679158564258, 1.3591418423050927, 1.368216924432202, 1.3768142679335178, 1.3839461382784684, 1.3886941521617178, 1.390502930200457, 1.3888828247216038, 1.3843402190902692])
    testDriveHandlePowerCurve(rowingStatistics, [39.961286367447094, 69.57307483547821, 97.67555723471145, 127.61566164186897, 159.64204071881326, 195.36198538727166, 235.75644106908734, 279.52532734902144, 326.2495912446224, 374.0110957259976, 420.80931548376105, 464.95904497685603, 503.08791597399534, 538.0174419548018, 568.3165670352828, 592.9637357761692, 604.3531826992518, 595.7312141255278, 563.3775569828357, 511.28626379741735, 441.93806101840926, 359.978053956736, 270.812127752245, 183.65947442377637, 104.73315390434237])
    testRecoveryDuration(rowingStatistics, 0.09812447700000015)
    testDragFactor(rowingStatistics, 282.0064763976415)
    // Dwelling state starts here
    rowingStatistics.handleRotationImpulse(0.020769)
    rowingStatistics.handleRotationImpulse(0.020707554)
    rowingStatistics.handleRotationImpulse(0.020722165)
    rowingStatistics.handleRotationImpulse(0.02089567)
    rowingStatistics.handleRotationImpulse(0.020917504)
    rowingStatistics.handleRotationImpulse(0.020997969)
    rowingStatistics.handleRotationImpulse(0.021004655)
    rowingStatistics.handleRotationImpulse(0.021013618)
    rowingStatistics.handleRotationImpulse(0.021058193)
    rowingStatistics.handleRotationImpulse(0.020807149)
    rowingStatistics.handleRotationImpulse(0.0210626)
    rowingStatistics.handleRotationImpulse(0.021090787)
    rowingStatistics.handleRotationImpulse(0.021099509)
    rowingStatistics.handleRotationImpulse(0.021131862)
    rowingStatistics.handleRotationImpulse(0.021209919)
    testStrokeState(rowingStatistics, 'WaitingForDrive')
    testTotalMovingTime(rowingStatistics, 1.1344792920000004)
    testTotalNumberOfStrokes(rowingStatistics, 2)
    testTotalLinearDistance(rowingStatistics, 4.812209313975744)
    testCycleDuration(rowingStatistics, undefined)
    testCycleDistance(rowingStatistics, undefined)
    testCycleLinearVelocity(rowingStatistics, undefined)
    testCyclePower(rowingStatistics, undefined)
    testDriveDuration(rowingStatistics, undefined)
    testDriveDistance(rowingStatistics, undefined)
    testDriveLength(rowingStatistics, undefined)
    testDriveAverageHandleForce(rowingStatistics, undefined)
    testDrivePeakHandleForce(rowingStatistics, undefined)
    testDrivePeakHandleForcePosition(rowingStatistics, undefined)
    testDriveHandleForceCurve(rowingStatistics, [])
    testDriveHandleVelocityCurve(rowingStatistics, [])
    testDriveHandlePowerCurve(rowingStatistics, [])
    testRecoveryDuration(rowingStatistics, undefined)
    testDragFactor(rowingStatistics, 282.0064763976415)
  })
})

/**
 * @todo Test the effects of smoothing parameters
 */

/**
 * @todo Test force curve behaviour
 */

/**
 * @todo Test behaviour after reset
 */

/**
 * Six strokes of the cleanSimulatorDrive followed by the 30 s spin-down of the dwell, with the Theoretical_Model profile, the streams of the
 * Theoretical tests of Rower.test.ts. All strokes of the chain are identical, so the smoothing leaves the theoretical per-stroke values unchanged.
 * Halfway the fourth drive the per-stroke values are those of the third stroke, as they are taken from the rower at its phase changes, and the
 * totals those of the datapoint the rower reports. The rower pauses maximumStrokeTimeBeforePause after the catch of the sixth drive, so the totals
 * end there; as isMoving is false from then on, the per-stroke values are cleared. The calories per minute and per hour come from the regression
 * of the total calories over time, whose slope over whole strokes is the average rate: (4 * work per stroke / cycle duration + 350) / 4200 per second
 */
describe('Test of RowingStatistics with six strokes and a dwell', () => {
  test('Theoretical_01: Correct RowingStatistics behaviour with six strokes and a dwell with clean data', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.noNoise)
    // The rower reports the datapoint 12 impulses behind the last one pushed, so it reports the first datapoint halfway the fourth drive
    const checkpoint = findImpulse(stream, 4 * cleanSimulatorRecovery.duration + 3.5 * 63 / 86) + 13
    testTotalMovingTime(rowingStatistics, 0)
    testTotalLinearDistance(rowingStatistics, 0)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testDragFactor(rowingStatistics, undefined)

    feedImpulses(rowingStatistics, stream, 0, checkpoint)

    // Halfway the fourth drive
    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Drive') // Theoretical value: 'Drive'
    testTotalMovingTime(rowingStatistics, 11.383548311528473) // Theoretical value: 11.383548311528473, error: 0%
    testTotalLinearDistance(rowingStatistics, 44.929007648380534) // Theoretical value: 44.965654473542195, error: -0.081%
    testTotalWork(rowingStatistics, 1826.4253065575942) // Theoretical value: 1823.8835708986117, error: 0.14%
    testTotalCalories(rowingStatistics, 2.6880816988727005) // Theoretical value: 2.685660998245098, error: 0.090%
    testTotalCaloriesPerMinute(rowingStatistics, 13.50502770850689) // Theoretical value: 15.229867425289282, error: -11.33%
    testTotalCaloriesPerHour(rowingStatistics, 810.3016625104134) // Theoretical value: 913.7920455173569, error: -11.33%
    testTotalNumberOfStrokes(rowingStatistics, 4) // Theoretical value: 4, error: 0%
    testStrokeWork(rowingStatistics, 525.8302883709771) // Theoretical value: 525.5005399959887, error: 0.063%
    testStrokeCalories(rowingStatistics, 0.7449679399990018) // Theoretical value: 0.7450921449938273, error: -0.017%
    testCycleDistance(rowingStatistics, 11.635366988875038) // Theoretical value: 11.637665430710003, error: -0.020%
    testCycleStrokeRate(rowingStatistics, 20.439613329174946) // Theoretical value: 20.440246924647763, error: -0.0031%
    testCycleDuration(rowingStatistics, 2.9354762750994725) // Theoretical value: 2.9353852828289133, error: 0.0031%
    testCycleLinearVelocity(rowingStatistics, 3.9637066292262237) // Theoretical value: 3.964612583835829, error: -0.023%
    testCyclePace(rowingStatistics, 126.14455275606703) // Theoretical value: 126.11572743287861, error: 0.023%
    testCyclePower(rowingStatistics, 174.3662954004792) // Theoretical value: 174.48588343261864, error: -0.069%
    testDriveLastStartTime(rowingStatistics, 10.978701645513953) // Theoretical value: 11.008982991780769, error: -0.28%
    testDriveDuration(rowingStatistics, 0.7779888965960531) // Theoretical value: 0.7325581395348837, error: 6.20%
    testDriveLength(rowingStatistics, 1.2595168547017075) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveDistance(rowingStatistics, 3.11498013875395) // Theoretical value: 2.9473762315627403, error: 5.69%
    testDriveHandleForceCurve(rowingStatistics, [21.446158777344472, 33.365080640680056, 48.382493773815895, 66.50048778835483, 87.5898864675299, 111.40933029875637, 137.60716309079854, 165.63368854768223, 194.79543043417735, 224.3732176799266, 253.6928208684133, 282.0846794338489, 309.87415737663804, 336.0372608375817, 361.1164895632746, 385.0894764470377, 407.95943950427625, 429.7302148368582, 450.4085832672318, 470.00165822042493, 488.5188092711177, 505.9705052162427, 522.3672465492974, 537.7217015945324, 552.0459699691559, 565.367499323556, 577.6948073531408, 589.045042095676, 599.4291511719968, 608.8687879915699, 617.3712244884609, 624.9249075165819, 631.5546107122975, 637.2972919055361, 642.1825557662598, 646.2077815344167, 649.3867139433205, 651.7226567325876, 653.2288997764774, 653.9207273971749, 653.8134323418926, 652.8860100491805, 651.2373081100353, 648.8574830676293, 645.7385438496312, 641.867074771254, 637.1781563666726, 631.6761215691328, 625.5821274424393, 618.7859755627316, 611.3044391475541, 602.937416798594, 593.8419061889874, 584.0454631789964, 573.7183676496958, 562.741132156287, 551.1241614913145, 538.8751685775213, 526.054343013627, 512.6642674877153, 498.49791640085357, 483.7021491645037, 468.2715011510483, 452.3708561790033, 435.79919203007745, 418.1857562018625, 399.98755019962414, 381.1450099117876, 361.6623048244707, 341.5424984292979, 320.37209505835995, 298.48026466752714, 276.30097745203585, 253.51087579777243, 230.11112556251496, 206.12189924406493, 181.63593064433485, 157.49624150610478, 133.56688082939658, 110.72120541212571, 89.50573912143425, 70.27922800790378, 53.63930680292503, 39.359122987905614])
    testDrivePeakHandleForce(rowingStatistics, 653.9207273971749) // Theoretical value: 659.2587883639692, error: -0.81%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.46987951807228917) // Theoretical value: 0.45569620253164556, error: 3.11%
    testDriveAverageHandleForce(rowingStatistics, 422.1323706496651) // Theoretical value: 443.3153946513404, error: -4.78%
    testDriveHandleVelocityCurve(rowingStatistics, [1.384685705490938, 1.3827714275124015, 1.3809082540368873, 1.3792814170854808, 1.3780207136677116, 1.377257653510243, 1.3771134964984593, 1.3776860355543987, 1.3790268501998466, 1.3811336054504522, 1.3839783892757378, 1.3875076824214687, 1.3916350451249138, 1.3963962495875433, 1.4016333188023022, 1.4073843930945424, 1.413613816790658, 1.4202952698420874, 1.4273914529021492, 1.4348765527101448, 1.4427159273942922, 1.450883423929426, 1.4593530594243354, 1.4680916961330297, 1.4770775412965327, 1.4862791944343827, 1.4956742082222068, 1.5052386642679698, 1.5149509490656405, 1.52478437091874, 1.5347218473687465, 1.5447391868028326, 1.5548224901024446, 1.5649508529142468, 1.5751032997516112, 1.5852610306792076, 1.5954091207473589, 1.6055318151574822, 1.6156113004928017, 1.6256362881914708, 1.6355925377864702, 1.6454672196054618, 1.6552500621239032, 1.664920869706642, 1.6744741229015454, 1.6838980851902443, 1.6931800178677865, 1.7023144268992247, 1.711294938678705, 1.7200913404646982, 1.7287063971246657, 1.737132526607749, 1.7453799940844796, 1.753422174496513, 1.7612525312528802, 1.7688312791673557, 1.7761769978307036, 1.7832818774631667, 1.7901395883051274, 1.7967503875088253, 1.803109999956869, 1.809190251439799, 1.8149988440496798, 1.8205289068996324, 1.8257913730080553, 1.8307605761958237, 1.8354606260839867, 1.8397941268597333, 1.8438060579357238, 1.8474896038353985, 1.850837185008255, 1.8538786513279395, 1.8565714564988856, 1.8588644822906233, 1.8607860936974008, 1.862330777176028, 1.8634945284493896, 1.864274090017007, 1.8646604651755625, 1.8645582672350915, 1.8639995990194829, 1.86298706733895, 1.8615607070009412, 1.8598169590182636, 1.8577855742808926])
    testDriveHandlePowerCurve(rowingStatistics, [17.961650677411242, 29.655135587206235, 46.07411525332144, 66.73307457447824, 91.63904964135966, 120.63384150749881, 153.42329239027214, 189.5794669824498, 228.4133038048926, 269.0385151608281, 310.5276844012793, 352.00073793009693, 392.55892559297115, 432.70711120483753, 471.00102114901455, 508.22971150044094, 544.3678046062132, 579.4228622153528, 613.3932357119357, 646.2807152695458, 678.0788782163355, 708.7838426492054, 738.3896047658004, 766.8830169908986, 794.2566488930397, 820.4944395365045, 845.6055869053286, 869.5685601747838, 892.3743455652544, 914.0002011801473, 934.4442311115919, 953.6775232717741, 971.6473008319717, 988.3519266961351, 1003.8090674031756, 1018.0269802382288, 1030.965788557925, 1042.611029576572, 1052.9304890043595, 1061.912603972031, 1069.5478620347199, 1075.8285706563179, 1080.6896086937334, 1084.2585854039723, 1086.4950648477732, 1087.3578975219307, 1086.7965051299357, 1084.6775680880369, 1080.984149725451, 1076.058400163223, 1069.699274406321, 1061.9168249029237, 1052.3549049652413, 1041.2555664570486, 1028.6515503907683, 1014.8109941316187, 999.5278546692051, 982.8097294195447, 964.6617724252202, 945.188344660435, 924.3900673276625, 901.8775707154762, 877.9188415979199, 852.501804122768, 825.9348066118919, 797.843979906659, 767.5634898976759, 735.8947456742811, 702.7574782273255, 668.1673482623585, 632.1395563535681, 593.9309875098987, 554.1499397099637, 513.6060734077718, 471.72951228554393, 428.54303130568906, 384.10703143491133, 338.6191593163595, 293.67701495017604, 249.04323187925567, 206.3842824911561, 166.74803443584594, 130.82904937787373, 99.75929246206368, 73.12081090327852])
    testRecoveryDuration(rowingStatistics, 2.162075093071774) // Theoretical value: 2.2028271432940296, error: -1.85%
    testDragFactor(rowingStatistics, 119.99999999999989) // Theoretical value: 120, error: -9.5e-14%

    feedImpulses(rowingStatistics, stream, checkpoint, stream.currentDt.length)

    // After the dwell
    testIsMoving(rowingStatistics, false) // Theoretical value: false
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testTotalMovingTime(rowingStatistics, 22.84491511859704) // Theoretical value: 22.879753557438594, error: -0.15%
    testTotalLinearDistance(rowingStatistics, 87.32938436059587) // Theoretical value: 87.45368253530188, error: -0.14%
    testTotalWork(rowingStatistics, 3152.4577795504024) // Theoretical value: 3153.003239975932, error: -0.017%
    testTotalCalories(rowingStatistics, 4.906083668978708) // Theoretical value: 4.909506358335056, error: -0.070%
    testTotalCaloriesPerMinute(rowingStatistics, 15.062476216000643) // Theoretical value: 15.229867425289282, error: -1.10%
    testTotalCaloriesPerHour(rowingStatistics, 903.7485729600386) // Theoretical value: 913.7920455173569, error: -1.10%
    testTotalNumberOfStrokes(rowingStatistics, 6) // Theoretical value: 6, error: 0%
    testStrokeWork(rowingStatistics, undefined) // Theoretical value: undefined
    testStrokeCalories(rowingStatistics, undefined) // Theoretical value: undefined
    testCycleDistance(rowingStatistics, undefined) // Theoretical value: undefined
    testCycleStrokeRate(rowingStatistics, undefined) // Theoretical value: undefined
    testCycleDuration(rowingStatistics, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(rowingStatistics, undefined) // Theoretical value: undefined
    testCyclePace(rowingStatistics, Infinity) // Theoretical value: Infinity
    testCyclePower(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveLastStartTime(rowingStatistics, 16.848129826123166) // Theoretical value: 16.879753557438594, error: -0.19%
    testDriveDuration(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveLength(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveDistance(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(rowingStatistics, [])
    testDrivePeakHandleForce(rowingStatistics, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveHandleVelocityCurve(rowingStatistics, [])
    testDriveHandlePowerCurve(rowingStatistics, [])
    testRecoveryDuration(rowingStatistics, undefined) // Theoretical value: undefined
    testDragFactor(rowingStatistics, 119.99999999999883) // Theoretical value: 120, error: -9.7e-13%
  }, 60000)

  test('Theoretical_02: Correct RowingStatistics behaviour with six strokes and a dwell with random noisy data', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.randomNoise)
    // The rower reports the datapoint 12 impulses behind the last one pushed, so it reports the first datapoint halfway the fourth drive
    const checkpoint = findImpulse(stream, 4 * cleanSimulatorRecovery.duration + 3.5 * 63 / 86) + 13
    testTotalMovingTime(rowingStatistics, 0)
    testTotalLinearDistance(rowingStatistics, 0)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testDragFactor(rowingStatistics, undefined)

    feedImpulses(rowingStatistics, stream, 0, checkpoint)

    // Halfway the fourth drive
    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Drive') // Theoretical value: 'Drive'
    testTotalMovingTime(rowingStatistics, 11.383532056892548) // Theoretical value: 11.383548311528473, error: -0.00014%
    testTotalLinearDistance(rowingStatistics, 44.92928016088656) // Theoretical value: 44.965654473542195, error: -0.081%
    testTotalWork(rowingStatistics, 1824.7160034507224) // Theoretical value: 1823.8835708986117, error: 0.046%
    testTotalCalories(rowingStatistics, 2.6864524365988767) // Theoretical value: 2.685660998245098, error: 0.029%
    testTotalCaloriesPerMinute(rowingStatistics, 13.494225776834947) // Theoretical value: 15.229867425289282, error: -11.40%
    testTotalCaloriesPerHour(rowingStatistics, 809.6535466100968) // Theoretical value: 913.7920455173569, error: -11.40%
    testTotalNumberOfStrokes(rowingStatistics, 4) // Theoretical value: 4, error: 0%
    testStrokeWork(rowingStatistics, 523.7399947094989) // Theoretical value: 525.5005399959887, error: -0.34%
    testStrokeCalories(rowingStatistics, 0.7443157210420009) // Theoretical value: 0.7450921449938273, error: -0.10%
    testCycleDistance(rowingStatistics, 11.726813534871924) // Theoretical value: 11.637665430710003, error: 0.77%
    testCycleStrokeRate(rowingStatistics, 20.292053740041432) // Theoretical value: 20.440246924647763, error: -0.73%
    testCycleDuration(rowingStatistics, 2.9568224472816467) // Theoretical value: 2.9353852828289133, error: 0.73%
    testCycleLinearVelocity(rowingStatistics, 3.9660165127805045) // Theoretical value: 3.964612583835829, error: 0.035%
    testCyclePace(rowingStatistics, 126.07108376597726) // Theoretical value: 126.11572743287861, error: -0.035%
    testCyclePower(rowingStatistics, 174.67189883727576) // Theoretical value: 174.48588343261864, error: 0.11%
    testDriveLastStartTime(rowingStatistics, 10.978742947842761) // Theoretical value: 11.008982991780769, error: -0.27%
    testDriveDuration(rowingStatistics, 0.8206081384751922) // Theoretical value: 0.7325581395348837, error: 12.02%
    testDriveLength(rowingStatistics, 1.333606081448866) // Theoretical value: 1.1917475795802224, error: 11.90%
    testDriveDistance(rowingStatistics, 3.2981529384944377) // Theoretical value: 2.9473762315627403, error: 11.90%
    testDriveHandleForceCurve(rowingStatistics, [23.14124929900671, 31.324344508044142, 41.21817884889455, 53.2495651088421, 67.5794274516869, 84.89547855094843, 106.106069209929, 131.5241785622681, 159.51102105909223, 188.95229842965443, 218.94186261217908, 247.90605606216388, 275.73858456692, 301.6428458441308, 327.61689968284435, 353.8590722170279, 380.125764572774, 404.9153952021357, 427.4259916142912, 447.4328129446953, 465.9591773604996, 483.10731383289703, 499.6747804640005, 516.1011714055358, 532.6890797875955, 549.2822918233104, 564.1534649968352, 577.1036935671008, 588.6313314672307, 598.3804086716083, 607.0510496180422, 614.5147299825173, 621.3239515103985, 628.3584820420315, 634.8697351036076, 640.2891152441722, 644.3358252536049, 647.162452328899, 649.2561285973061, 650.729490417034, 651.4432496734722, 652.039271520182, 651.9200959757231, 651.3150052004771, 649.9736126747164, 646.6083532015006, 641.3939573778421, 635.4246271982815, 629.2642604764602, 622.9710619954783, 617.6957563457751, 612.2160144658496, 606.4951246276557, 600.3120014687137, 593.5450894583776, 584.3631220300567, 572.7825383743993, 559.5756623114445, 545.5357153373461, 530.3780143699211, 513.9714893430262, 496.3535165297826, 477.5231857485633, 459.42319862686816, 441.83900850116095, 423.85622775538474, 405.3005291062468, 386.99339558273954, 369.2501560833154, 351.6499477863339, 333.4215569693071, 314.52716719138795, 295.209825777588, 275.16417490205487, 254.43228035604807, 231.65550389016408, 207.0449690321984, 182.2340411818837, 157.5666372399324, 133.48215038994402, 109.69726088127418, 87.27626138840085, 66.94396106646559, 48.3496416399445, 32.17960999356705, 19.866486259393564])
    testDrivePeakHandleForce(rowingStatistics, 652.039271520182) // Theoretical value: 659.2587883639692, error: -1.10%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.4823529411764706) // Theoretical value: 0.45569620253164556, error: 5.85%
    testDriveAverageHandleForce(rowingStatistics, 410.6575056642836) // Theoretical value: 443.3153946513404, error: -7.37%
    testDriveHandleVelocityCurve(rowingStatistics, [1.386963976023958, 1.3854657681405447, 1.3837667874274848, 1.3821010259937567, 1.3805730847299866, 1.3794411174422974, 1.378713522578874, 1.37848750499078, 1.378750559537018, 1.3797520909361096, 1.3815151418301903, 1.3841291686316897, 1.3875183737952372, 1.391633172534389, 1.396362247450579, 1.4016368476571837, 1.40738815760569, 1.4136403800498003, 1.4203209819142872, 1.4273698548108271, 1.4346855087374681, 1.4423829729957054, 1.4505683579531197, 1.4591131793865502, 1.4679531439698115, 1.4770240133484414, 1.4862356538165136, 1.495534461700917, 1.5049043436400895, 1.51445618191582, 1.5243152513435099, 1.534402638608581, 1.5446633979669107, 1.5550168264076865, 1.5653101811865449, 1.575543183306644, 1.5856287485972997, 1.5955817785221205, 1.6053959810421343, 1.6152277274357012, 1.625108125022638, 1.635076873976814, 1.6451434101222855, 1.655163697414114, 1.6650658497274329, 1.674732762844049, 1.6841819103330375, 1.6934445356164554, 1.7024795224959757, 1.711276379036863, 1.7199087746276394, 1.7282989818657752, 1.7366071166582178, 1.7448441102714098, 1.7529884270503238, 1.760934614376672, 1.7688105043020106, 1.7765697492726495, 1.7841666808310173, 1.7915161194261038, 1.7985148458539282, 1.8050749289106636, 1.8112244357006515, 1.8168688052560937, 1.822066926059833, 1.8268761566309737, 1.8314441608138885, 1.8357023894064166, 1.8398233432669024, 1.8437065284407868, 1.847364657999811, 1.8507492756830735, 1.8537786681081978, 1.8564136899539627, 1.858730779498376, 1.860656353236504, 1.8622358586824797, 1.8635037991333494, 1.8644349075843842, 1.864960037790954, 1.8650670494546462, 1.864665838592128, 1.8637130378327322, 1.8622236542904211, 1.8602882809505137, 1.8579379339562465, 1.8552979994071586, 1.8524487317268774, 1.849659362171138, 1.8470420450144736])
    testDriveHandlePowerCurve(rowingStatistics, [23.986388996659223, 32.06140873578017, 43.34558756816802, 56.96768727665132, 73.5149163628444, 93.22184092006565, 117.04654428399736, 146.2658906095741, 181.33903478537383, 220.08566483363632, 261.0404613641845, 303.04381827606903, 343.97420776136454, 383.72696123100474, 421.20268215029904, 459.1999185106817, 498.0170676995817, 537.3611302973771, 575.1098317057091, 610.0949755928647, 641.9253728653966, 672.0915835358707, 700.7801829417278, 729.0820575821042, 757.6123371712588, 786.7945624947623, 816.3629261178507, 843.7109485907489, 868.4858551798691, 891.4563588098877, 912.1203830432947, 931.4607323040325, 949.2184109155137, 966.1691992487831, 983.5759293753147, 1000.2646834301838, 1015.260828545089, 1028.090502023665, 1038.9520000501864, 1048.6965011179282, 1057.505782068563, 1065.1597922493982, 1072.6981106823628, 1079.034476473742, 1084.4823725743597, 1088.5321041304555, 1089.0060915322028, 1086.1650922989204, 1081.7974158947136, 1076.8450651254661, 1071.4533958651223, 1067.562946795213, 1063.178687653525, 1058.23944611489, 1052.3399911940721, 1045.1940932205553, 1033.627628573482, 1017.5881305875585, 998.3762521000281, 977.336027749506, 953.892732758831, 927.7570495879708, 899.0076178846895, 867.5969799730759, 837.0998152826338, 807.185149700241, 776.2690133472009, 744.0111497080221, 711.9994828832469, 680.788923398588, 649.6256855279521, 617.0797050580678, 583.0637530798956, 548.0315619824386, 511.45612130572397, 473.4110389129321, 431.39718620542226, 385.8290863829484, 339.7635077296742, 293.8554817415778, 248.95316038263425, 204.54873495244055, 162.65790624286015, 124.66462780986923, 89.94427173094573, 59.78771810696575, 36.85825221230268, 21.106629009894768, 12.344205263392125, 9.767823965820126])
    testRecoveryDuration(rowingStatistics, 2.1301165288360373) // Theoretical value: 2.2028271432940296, error: -3.30%
    testDragFactor(rowingStatistics, 119.9973842188238) // Theoretical value: 120, error: -0.0022%

    feedImpulses(rowingStatistics, stream, checkpoint, stream.currentDt.length)

    // After the dwell
    testIsMoving(rowingStatistics, false) // Theoretical value: false
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testTotalMovingTime(rowingStatistics, 22.844897027295893) // Theoretical value: 22.879753557438594, error: -0.15%
    testTotalLinearDistance(rowingStatistics, 87.33325794455162) // Theoretical value: 87.45368253530188, error: -0.14%
    testTotalWork(rowingStatistics, 3146.7772283873496) // Theoretical value: 3153.003239975932, error: -0.20%
    testTotalCalories(rowingStatistics, 4.900672112643562) // Theoretical value: 4.909506358335056, error: -0.18%
    testTotalCaloriesPerMinute(rowingStatistics, 15.03684848840496) // Theoretical value: 15.229867425289282, error: -1.27%
    testTotalCaloriesPerHour(rowingStatistics, 902.2109093042975) // Theoretical value: 913.7920455173569, error: -1.27%
    testTotalNumberOfStrokes(rowingStatistics, 6) // Theoretical value: 6, error: 0%
    testStrokeWork(rowingStatistics, undefined) // Theoretical value: undefined
    testStrokeCalories(rowingStatistics, undefined) // Theoretical value: undefined
    testCycleDistance(rowingStatistics, undefined) // Theoretical value: undefined
    testCycleStrokeRate(rowingStatistics, undefined) // Theoretical value: undefined
    testCycleDuration(rowingStatistics, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(rowingStatistics, undefined) // Theoretical value: undefined
    testCyclePace(rowingStatistics, Infinity) // Theoretical value: Infinity
    testCyclePower(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveLastStartTime(rowingStatistics, 16.84807334384048) // Theoretical value: 16.879753557438594, error: -0.19%
    testDriveDuration(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveLength(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveDistance(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(rowingStatistics, [])
    testDrivePeakHandleForce(rowingStatistics, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveHandleVelocityCurve(rowingStatistics, [])
    testDriveHandlePowerCurve(rowingStatistics, [])
    testRecoveryDuration(rowingStatistics, undefined) // Theoretical value: undefined
    testDragFactor(rowingStatistics, 120.0328762127089) // Theoretical value: 120, error: 0.027%
  }, 60000)

  test('Theoretical_03: Correct RowingStatistics behaviour with six strokes and a dwell with systematic noisy data', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.systematicNoise)
    // The rower reports the datapoint 12 impulses behind the last one pushed, so it reports the first datapoint halfway the fourth drive
    const checkpoint = findImpulse(stream, 4 * cleanSimulatorRecovery.duration + 3.5 * 63 / 86) + 13
    testTotalMovingTime(rowingStatistics, 0)
    testTotalLinearDistance(rowingStatistics, 0)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testDragFactor(rowingStatistics, undefined)

    feedImpulses(rowingStatistics, stream, 0, checkpoint)

    // Halfway the fourth drive
    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Drive') // Theoretical value: 'Drive'
    testTotalMovingTime(rowingStatistics, 11.382975071430044) // Theoretical value: 11.383548311528473, error: -0.0050%
    testTotalLinearDistance(rowingStatistics, 45.0172854194217) // Theoretical value: 44.965654473542195, error: 0.11%
    testTotalWork(rowingStatistics, 1864.57400242842) // Theoretical value: 1823.8835708986117, error: 2.23%
    testTotalCalories(rowingStatistics, 2.7243660201700464) // Theoretical value: 2.685660998245098, error: 1.44%
    testTotalCaloriesPerMinute(rowingStatistics, 13.574594412843956) // Theoretical value: 15.229867425289282, error: -10.87%
    testTotalCaloriesPerHour(rowingStatistics, 814.4756647706373) // Theoretical value: 913.7920455173569, error: -10.87%
    testTotalNumberOfStrokes(rowingStatistics, 4) // Theoretical value: 4, error: 0%
    testStrokeWork(rowingStatistics, 528.3253693116283) // Theoretical value: 525.5005399959887, error: 0.54%
    testStrokeCalories(rowingStatistics, 0.7477757390698365) // Theoretical value: 0.7450921449938273, error: 0.36%
    testCycleDistance(rowingStatistics, 11.636268871027333) // Theoretical value: 11.637665430710003, error: -0.012%
    testCycleStrokeRate(rowingStatistics, 20.477628066860532) // Theoretical value: 20.440246924647763, error: 0.18%
    testCycleDuration(rowingStatistics, 2.930026847059476) // Theoretical value: 2.9353852828289133, error: -0.18%
    testCycleLinearVelocity(rowingStatistics, 3.9710108177912984) // Theoretical value: 3.964612583835829, error: 0.16%
    testCyclePace(rowingStatistics, 125.91252528445722) // Theoretical value: 126.11572743287861, error: -0.16%
    testCyclePower(rowingStatistics, 175.33202801329736) // Theoretical value: 174.48588343261864, error: 0.48%
    testDriveLastStartTime(rowingStatistics, 10.967439323190362) // Theoretical value: 11.008982991780769, error: -0.38%
    testDriveDuration(rowingStatistics, 0.793966036810362) // Theoretical value: 0.7325581395348837, error: 8.38%
    testDriveLength(rowingStatistics, 1.2891525454005721) // Theoretical value: 1.1917475795802224, error: 8.17%
    testDriveDistance(rowingStatistics, 3.1943484366589) // Theoretical value: 2.9473762315627403, error: 8.38%
    testDriveHandleForceCurve(rowingStatistics, [26.25369469236746, 39.21662629180516, 53.95183375584861, 70.70393143795083, 90.47180044186733, 113.92775923629583, 140.38538661816966, 167.98978947061235, 196.04374221709674, 224.40384020666167, 253.08514594361085, 281.0995080969232, 308.66143593234534, 335.3690992877368, 360.928281962441, 385.7780537011, 409.4550508884337, 431.8224105951011, 453.0809226361669, 473.16291008005715, 491.95653053736515, 509.654349869665, 526.1932171562515, 541.4341601501663, 555.9151356462221, 569.606240011817, 582.2967924510367, 593.5158428994926, 603.5380278863084, 612.5839047467574, 620.6248551693407, 627.7132263042638, 633.9260382957418, 638.9847066324038, 643.1590288276981, 647.0453941852384, 650.2681343709041, 652.8507170116745, 654.2892671353488, 654.7240215864241, 654.112772788615, 653.5768184462218, 653.1358902465257, 651.7347226634571, 649.0997202160236, 644.8625074030293, 639.2873892931863, 633.4887821628033, 628.1732457818734, 621.7787355809473, 614.5712061334283, 606.0156367880065, 596.2617936027374, 586.1931520973156, 576.4487364127756, 565.8993682963229, 554.5555460386685, 542.1537451301168, 528.4991171582906, 514.6049595719116, 500.3998050671282, 485.7204968397917, 470.52663995892016, 454.40059816404624, 436.91333413994886, 418.9548833262149, 400.1745611552601, 381.31362163932533, 361.8757170590586, 341.70581171795, 320.53080283507586, 297.4913821900067, 273.7613788713022, 250.19485889303263, 226.48185878325646, 202.6367579793443, 178.55975628550638, 153.96504684298, 130.66221757580985, 109.07867538353533, 89.41726990566812, 70.54023643445173, 54.61321767337844, 40.854645106126384, 29.201711246272684, 20.331382921733578])
    testDrivePeakHandleForce(rowingStatistics, 654.7240215864241) // Theoretical value: 659.2587883639692, error: -0.69%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.4588235294117647) // Theoretical value: 0.45569620253164556, error: 0.69%
    testDriveAverageHandleForce(rowingStatistics, 414.4282712578383) // Theoretical value: 443.3153946513404, error: -6.52%
    testDriveHandleVelocityCurve(rowingStatistics, [1.384236183175987, 1.382496500929195, 1.3808855728493112, 1.3793550536211092, 1.3780920452819017, 1.3773077699927152, 1.3772917222724403, 1.37810936974838, 1.3795304242238056, 1.3815511802787905, 1.3842001254804386, 1.387575795102947, 1.3916107273029699, 1.3963038662632368, 1.401543873569025, 1.4072921461276386, 1.4135014416620513, 1.4201674963518038, 1.4273218256780607, 1.434867195767575, 1.442713695983765, 1.4508910668131103, 1.4593251641037333, 1.4680743984080271, 1.4771226561827653, 1.4863457953397248, 1.4957164150424143, 1.5052661587235507, 1.5149622236538407, 1.524803801073662, 1.5347959319004463, 1.5448525109942697, 1.5549549239774207, 1.565117888532027, 1.575292627477843, 1.5854740158999063, 1.5956206321930284, 1.6056449707051936, 1.615586788203986, 1.6255698126925324, 1.6355712536695652, 1.645537858520128, 1.6553150857982522, 1.6648940617628618, 1.6743739217921134, 1.6838394403095367, 1.6932759855782824, 1.7025911163192384, 1.7115584064427392, 1.7201515603817454, 1.7286031930915893, 1.7370732602499896, 1.745503424399195, 1.7537758706017668, 1.761563350573743, 1.7688479455089232, 1.7760356112249092, 1.7831954549748434, 1.790308552015034, 1.7972398022539613, 1.803574400656267, 1.8092992031624766, 1.8149079168993365, 1.8204821112376874, 1.82598628461553, 1.8312845706857737, 1.8358926167699923, 1.839876044856666, 1.8436866148129345, 1.8474215371760379, 1.8510387254101879, 1.8543883542347035, 1.8570657849808458, 1.8590578747004525, 1.8607872306565032, 1.8623431135304036, 1.863697907624925, 1.8647179033348864, 1.864930151518131, 1.8643919587518059, 1.8635642993108334, 1.8625182923093908, 1.8613994016042368, 1.859921906468179, 1.8579516583078106, 1.8555104324061296, 1.8530154459725505])
    testDriveHandlePowerCurve(rowingStatistics, [22.15974214701591, 36.295641048661395, 54.15367346217673, 74.41873454325572, 97.43652548479699, 124.60751371381423, 156.9117597331978, 193.46641667424845, 231.74702553366166, 270.84446344630095, 310.61982377235336, 351.17482261145125, 391.18109090726637, 430.9851563586962, 470.0345064910896, 507.9315365210851, 545.2978350680851, 581.4947544888273, 616.3495514593009, 650.1109529187424, 682.6386108040331, 713.7753354170343, 743.7514177597304, 772.4907907230483, 799.7646647890984, 826.282124433475, 851.9694032962639, 876.5116560098168, 899.1540811327988, 920.2770790135448, 940.1912849530137, 958.7738658938107, 976.065772087568, 992.1689825429042, 1006.587897429118, 1019.711928297734, 1032.4389809274373, 1044.0997595624913, 1054.7369930735606, 1063.5928814239435, 1070.8477887936872, 1076.3673313652405, 1081.8755673020562, 1087.402065195641, 1091.247623554108, 1092.979709593626, 1091.930197785347, 1088.4450297854976, 1084.2530504979193, 1080.5531889217552, 1074.8087077216765, 1067.5552086939626, 1057.8023692529243, 1045.7095461822116, 1032.6163730919309, 1019.650163094953, 1005.0574304639498, 988.8809292272462, 970.622486413427, 949.8396488129594, 928.1283315346532, 905.3729685706138, 881.5379751148172, 856.5853309059902, 829.7292599686411, 800.1126475373662, 769.1561770583314, 736.271588830592, 703.0228202622678, 668.536993475927, 632.5106901876477, 594.3885879508645, 552.4610671917217, 508.93824717954845, 465.55939860406073, 421.78693004456306, 377.6537018540023, 332.96357436069775, 287.13405813737484, 243.60558776101874, 203.27512526087185, 166.54130084767286, 131.30355388810983, 101.57631993343166, 75.9059556245046, 54.18407986157036, 37.67436659195484])
    testRecoveryDuration(rowingStatistics, 2.1353587176960023) // Theoretical value: 2.2028271432940296, error: -3.06%
    testDragFactor(rowingStatistics, 120.43797129693229) // Theoretical value: 120, error: 0.36%

    feedImpulses(rowingStatistics, stream, checkpoint, stream.currentDt.length)

    // After the dwell
    testIsMoving(rowingStatistics, false) // Theoretical value: false
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testTotalMovingTime(rowingStatistics, 22.844350704934165) // Theoretical value: 22.879753557438594, error: -0.15%
    testTotalLinearDistance(rowingStatistics, 87.43757983326869) // Theoretical value: 87.45368253530188, error: -0.018%
    testTotalWork(rowingStatistics, 3189.725410882916) // Theoretical value: 3153.003239975932, error: 1.16%
    testTotalCalories(rowingStatistics, 4.941529616728244) // Theoretical value: 4.909506358335056, error: 0.65%
    testTotalCaloriesPerMinute(rowingStatistics, 15.088300588006602) // Theoretical value: 15.229867425289282, error: -0.93%
    testTotalCaloriesPerHour(rowingStatistics, 905.2980352803961) // Theoretical value: 913.7920455173569, error: -0.93%
    testTotalNumberOfStrokes(rowingStatistics, 6) // Theoretical value: 6, error: 0%
    testStrokeWork(rowingStatistics, undefined) // Theoretical value: undefined
    testStrokeCalories(rowingStatistics, undefined) // Theoretical value: undefined
    testCycleDistance(rowingStatistics, undefined) // Theoretical value: undefined
    testCycleStrokeRate(rowingStatistics, undefined) // Theoretical value: undefined
    testCycleDuration(rowingStatistics, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(rowingStatistics, undefined) // Theoretical value: undefined
    testCyclePace(rowingStatistics, Infinity) // Theoretical value: Infinity
    testCyclePower(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveLastStartTime(rowingStatistics, 16.847564703130107) // Theoretical value: 16.879753557438594, error: -0.19%
    testDriveDuration(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveLength(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveDistance(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(rowingStatistics, [])
    testDrivePeakHandleForce(rowingStatistics, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveHandleVelocityCurve(rowingStatistics, [])
    testDriveHandlePowerCurve(rowingStatistics, [])
    testRecoveryDuration(rowingStatistics, undefined) // Theoretical value: undefined
    testDragFactor(rowingStatistics, 120.13014526237028) // Theoretical value: 120, error: 0.11%
  }, 60000)

  test('Theoretical_04: Correct RowingStatistics behaviour with six strokes and a dwell with random and systematic noisy data', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.systematicPlusRandomNoise)
    // The rower reports the datapoint 12 impulses behind the last one pushed, so it reports the first datapoint halfway the fourth drive
    const checkpoint = findImpulse(stream, 4 * cleanSimulatorRecovery.duration + 3.5 * 63 / 86) + 13
    testTotalMovingTime(rowingStatistics, 0)
    testTotalLinearDistance(rowingStatistics, 0)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testDragFactor(rowingStatistics, undefined)

    feedImpulses(rowingStatistics, stream, 0, checkpoint)

    // Halfway the fourth drive
    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Drive') // Theoretical value: 'Drive'
    testTotalMovingTime(rowingStatistics, 11.383016990491553) // Theoretical value: 11.383548311528473, error: -0.0047%
    testTotalLinearDistance(rowingStatistics, 44.92929542807615) // Theoretical value: 44.965654473542195, error: -0.081%
    testTotalWork(rowingStatistics, 1866.411137008225) // Theoretical value: 1823.8835708986117, error: 2.33%
    testTotalCalories(rowingStatistics, 2.7261191654059393) // Theoretical value: 2.685660998245098, error: 1.51%
    testTotalCaloriesPerMinute(rowingStatistics, 13.568934427146777) // Theoretical value: 15.229867425289282, error: -10.91%
    testTotalCaloriesPerHour(rowingStatistics, 814.1360656288066) // Theoretical value: 913.7920455173569, error: -10.91%
    testTotalNumberOfStrokes(rowingStatistics, 4) // Theoretical value: 4, error: 0%
    testStrokeWork(rowingStatistics, 525.4905845672977) // Theoretical value: 525.5005399959887, error: -0.0019%
    testStrokeCalories(rowingStatistics, 0.7445224602761975) // Theoretical value: 0.7450921449938273, error: -0.076%
    testCycleDistance(rowingStatistics, 11.692985134683932) // Theoretical value: 11.637665430710003, error: 0.48%
    testCycleStrokeRate(rowingStatistics, 20.33826772761223) // Theoretical value: 20.440246924647763, error: -0.50%
    testCycleDuration(rowingStatistics, 2.950103755323324) // Theoretical value: 2.9353852828289133, error: 0.50%
    testCycleLinearVelocity(rowingStatistics, 3.9635396526781133) // Theoretical value: 3.964612583835829, error: -0.027%
    testCyclePace(rowingStatistics, 126.14986699127795) // Theoretical value: 126.11572743287861, error: 0.027%
    testCyclePower(rowingStatistics, 174.34455802537985) // Theoretical value: 174.48588343261864, error: -0.081%
    testDriveLastStartTime(rowingStatistics, 10.978228900360698) // Theoretical value: 11.008982991780769, error: -0.28%
    testDriveDuration(rowingStatistics, 0.8152755868075783) // Theoretical value: 0.7325581395348837, error: 11.29%
    testDriveLength(rowingStatistics, 1.3187882360994352) // Theoretical value: 1.1917475795802224, error: 10.66%
    testDriveDistance(rowingStatistics, 3.2624262622677076) // Theoretical value: 2.9473762315627403, error: 10.69%
    testDriveHandleForceCurve(rowingStatistics, [20.930571476439237, 25.947040077915315, 33.18656195313369, 42.46011324249803, 53.2956887932889, 66.98825592783578, 84.01387528747605, 106.02451137462015, 131.47759528441608, 159.6666205034795, 188.7041901363248, 218.72826193321515, 248.31368300127778, 277.9200248716594, 306.8444925261614, 334.7731015731136, 361.7024849657852, 387.26130466094014, 411.67367618512816, 433.7211198997609, 454.2238822729256, 473.03945614889955, 490.2719049598454, 505.91232827795324, 521.3689419527423, 536.6466747191458, 552.0606747718767, 566.544774060222, 580.0697572475057, 592.2377988109336, 601.737833327894, 610.0010903001155, 617.2110955096174, 623.3839869079657, 629.6856662260266, 635.007189670768, 639.089872673508, 642.7291731269153, 645.1266556274409, 646.7381488219943, 647.347289806492, 647.1698795290301, 647.2641155254753, 647.2278578873604, 647.0246400324353, 646.7210621569486, 643.4646011964936, 638.3655100996228, 632.8722203309189, 627.793390624668, 623.4066338276501, 620.9334454733939, 617.5359036959139, 612.9162455905097, 606.9162656348864, 598.818445698973, 589.638361940403, 577.6690726943581, 563.5710364944632, 548.628233010339, 531.7364446909799, 513.9447298819586, 495.9041285642283, 476.96479635302086, 459.7895416320181, 443.94666209261317, 428.0044864459947, 412.8594802842533, 396.41646768306373, 378.91692106981856, 361.4817732798763, 342.6047624212567, 321.8899744519401, 299.7053388392459, 276.2690705266483, 251.72253221768878, 226.57064427806293, 200.3326795849614, 174.4670416005691, 148.62247719060937, 123.8942299637602, 101.4945305377411, 80.96875458308321, 61.97544574387485, 45.061867935109454, 30.419867056863648, 18.70493455259468])
    testDrivePeakHandleForce(rowingStatistics, 647.347289806492) // Theoretical value: 659.2587883639692, error: -1.81%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.46511627906976744) // Theoretical value: 0.45569620253164556, error: 2.07%
    testDriveAverageHandleForce(rowingStatistics, 407.4330330321948) // Theoretical value: 443.3153946513404, error: -8.09%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3884315112391215, 1.386882048690523, 1.3854097830201784, 1.3839822864797164, 1.382508328846763, 1.3809770780222868, 1.379568636504445, 1.378528947537844, 1.3781538804737778, 1.3786055204797316, 1.3798196857145475, 1.3816182938572985, 1.384041751237265, 1.3871975510983423, 1.3912778412537723, 1.396090283886725, 1.401399725632052, 1.4071846635026533, 1.4134108733729325, 1.4200500974540382, 1.4271449329498709, 1.4347277917549706, 1.4426628735563851, 1.4509176639352137, 1.4593907286140053, 1.4680885053467698, 1.4770724084789824, 1.4861282159612628, 1.495337778252405, 1.5046974952284131, 1.5142869209521301, 1.5242226286605318, 1.5344592838880566, 1.5448677972469318, 1.5553148697735815, 1.5655896180499926, 1.5758312859456938, 1.585895058826588, 1.5958370773385324, 1.6055826365502963, 1.6153524962083299, 1.625200716203433, 1.635197489101867, 1.6453312397476898, 1.655370037239938, 1.6652470007077287, 1.6748266197446913, 1.684229414711214, 1.6935587991492396, 1.7025944903428232, 1.7112483429388785, 1.7196465540656258, 1.7278471828294506, 1.7361968434649562, 1.7446314758089871, 1.7530400353191131, 1.7612226001722169, 1.7690544713684757, 1.7767277202127054, 1.784442108022553, 1.791989994057494, 1.799119127583983, 1.8055236301387596, 1.8112991840364872, 1.816537425759258, 1.8216224103180767, 1.8265116366946668, 1.8311959538027016, 1.8355403933607926, 1.8395108480028164, 1.8434194642889983, 1.8473498104207637, 1.8511091376184876, 1.8545610710479743, 1.857347468727471, 1.859529544018685, 1.8613237499973465, 1.8627984899478105, 1.8639853998993932, 1.8647953514834361, 1.8650119175236417, 1.8647081733250708, 1.8640894927656149, 1.8631471211907313, 1.8618662763394396, 1.8602291564552247, 1.858023805635344, 1.8554180896660322, 1.852639252417653])
    testDriveHandlePowerCurve(rowingStatistics, [22.993415036880137, 29.02823384950747, 35.94728316436053, 45.929613892298725, 58.70146020153027, 73.60012458094124, 92.41489689217521, 115.81555907862003, 146.11809177626893, 181.2557386784959, 220.311146122215, 260.7171612198723, 302.72904669113024, 344.4601329635826, 386.66397224463697, 428.38261467992675, 469.15093269355253, 508.9821895946519, 547.3593388443608, 584.5972439859534, 618.9828985782872, 651.6876275758043, 682.4364611133211, 711.344167037406, 738.32376138037, 765.4157507256281, 792.6659963296457, 820.4329457011, 847.1758037237232, 872.8295107880755, 896.8179528328757, 917.1824220795355, 936.0218361928489, 953.5095455563084, 969.5583844166988, 985.82934167836, 1000.6641962836474, 1013.5294712190297, 1025.691045163068, 1035.8041566511815, 1044.7100830927627, 1052.0692790258622, 1058.250562028228, 1064.963869641722, 1071.4016032137251, 1077.4558411980106, 1083.1456504500186, 1083.742008660555, 1081.109526702609, 1077.5247554264517, 1074.310399414443, 1072.0390696433699, 1072.8781044857878, 1072.163886723125, 1069.3129740918746, 1063.9485117443253, 1054.6525799650308, 1043.1023806810535, 1026.3606545656344, 1005.659888382635, 983.1363040119709, 956.6572084770445, 927.939354387158, 898.2307434287119, 866.4244033449053, 837.5629330667605, 810.873744383913, 783.7600837893087, 757.8202528436907, 729.2123926299536, 698.5028276485616, 667.783285339141, 634.1988063095993, 596.9646157791951, 556.6569524571823, 513.7304987428843, 468.53712762625634, 422.05545402767814, 373.4171898690913, 325.3453281638085, 277.1826911723721, 231.02658324123954, 189.19488794858202, 150.85670200787033, 115.38999239162524, 83.8254005772254, 56.52083715591503, 34.705473934903374, 20.13340066882373])
    testRecoveryDuration(rowingStatistics, 2.1461530728505736) // Theoretical value: 2.2028271432940296, error: -2.57%
    testDragFactor(rowingStatistics, 120.05820151962547) // Theoretical value: 120, error: 0.049%

    feedImpulses(rowingStatistics, stream, checkpoint, stream.currentDt.length)

    // After the dwell
    testIsMoving(rowingStatistics, false) // Theoretical value: false
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testTotalMovingTime(rowingStatistics, 22.84437327805236) // Theoretical value: 22.879753557438594, error: -0.15%
    testTotalLinearDistance(rowingStatistics, 87.3347536411785) // Theoretical value: 87.45368253530188, error: -0.14%
    testTotalWork(rowingStatistics, 3188.726021807049) // Theoretical value: 3153.003239975932, error: 1.13%
    testTotalCalories(rowingStatistics, 4.940579698701553) // Theoretical value: 4.909506358335056, error: 0.63%
    testTotalCaloriesPerMinute(rowingStatistics, 15.066927256475635) // Theoretical value: 15.229867425289282, error: -1.07%
    testTotalCaloriesPerHour(rowingStatistics, 904.0156353885382) // Theoretical value: 913.7920455173569, error: -1.07%
    testTotalNumberOfStrokes(rowingStatistics, 6) // Theoretical value: 6, error: 0%
    testStrokeWork(rowingStatistics, undefined) // Theoretical value: undefined
    testStrokeCalories(rowingStatistics, undefined) // Theoretical value: undefined
    testCycleDistance(rowingStatistics, undefined) // Theoretical value: undefined
    testCycleStrokeRate(rowingStatistics, undefined) // Theoretical value: undefined
    testCycleDuration(rowingStatistics, undefined) // Theoretical value: undefined
    testCycleLinearVelocity(rowingStatistics, undefined) // Theoretical value: undefined
    testCyclePace(rowingStatistics, Infinity) // Theoretical value: Infinity
    testCyclePower(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveLastStartTime(rowingStatistics, 16.847555142702358) // Theoretical value: 16.879753557438594, error: -0.19%
    testDriveDuration(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveLength(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveDistance(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveHandleForceCurve(rowingStatistics, [])
    testDrivePeakHandleForce(rowingStatistics, undefined) // Theoretical value: undefined
    testDrivePeakHandleForcePosition(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveAverageHandleForce(rowingStatistics, undefined) // Theoretical value: undefined
    testDriveHandleVelocityCurve(rowingStatistics, [])
    testDriveHandlePowerCurve(rowingStatistics, [])
    testRecoveryDuration(rowingStatistics, undefined) // Theoretical value: undefined
    testDragFactor(rowingStatistics, 120.035318519167) // Theoretical value: 120, error: 0.029%
  }, 60000)
})

/**
 * Three strokes of each drive, with the Theoretical_Model profile, the streams of the curve fidelity tests of Rower.test.ts. At the end of the
 * stream the rower is in the last recovery, so the drive values are those of the third drive, the recovery values those of the second recovery,
 * and the cycle values those of the second recovery and the third drive. The totals are those of the datapoint the rower reports. The force on
 * the handle is trimmed at minimumForceBeforeStroke (17.5 N); its perfect values are those at the impulses of the third drive: force = torque /
 * sprocket radius, with torque = inertia * acceleration + drag factor * velocity^2, with the chain's 0.1001 and 120 * 10^-6
 */
describe('Test of Curve fidelity with clean data', () => {
  test('CurveFidelity_01: Test with the Pyramid', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.noNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.872345897019454) // Theoretical value: 10.872345897019454, error: 0%
    testTotalLinearDistance(rowingStatistics, 43.096666390289904) // Theoretical value: 43.13331321545164, error: -0.085%
    testTotalWork(rowingStatistics, 1578.4910689811627) // Theoretical value: 1578.3440909192273, error: 0.0093%
    testTotalCalories(rowingStatistics, 2.409353652352728) // Theoretical value: 2.409213673246123, error: 0.0058%
    testTotalCaloriesPerMinute(rowingStatistics, 14.417995612479254) // Theoretical value: 15.241823158872288, error: -5.41%
    testTotalCaloriesPerHour(rowingStatistics, 865.0797367487553) // Theoretical value: 914.5093895323373, error: -5.41%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 527.1575108457175) // Theoretical value: 526.1146969730758, error: 0.20%
    testStrokeCalories(rowingStatistics, 0.7470108026355443) // Theoretical value: 0.7456770564005768, error: 0.18%
    testCycleDistance(rowingStatistics, 11.653690401455934) // Theoretical value: 11.637665430710003, error: 0.14%
    testCycleStrokeRate(rowingStatistics, 20.411826529863703) // Theoretical value: 20.440246924647763, error: -0.14%
    testCycleDuration(rowingStatistics, 2.939472364818331) // Theoretical value: 2.9353852828289133, error: 0.14%
    testCycleLinearVelocity(rowingStatistics, 3.9645519441886448) // Theoretical value: 3.964612583835829, error: -0.0015%
    testCyclePace(rowingStatistics, 126.11765643099078) // Theoretical value: 126.11572743287861, error: 0.0015%
    testCyclePower(rowingStatistics, 174.47789859334617) // Theoretical value: 174.48588343261864, error: -0.0046%
    testDriveLastStartTime(rowingStatistics, 8.049340972308526) // Theoretical value: 8.073597708951855, error: -0.30%
    testDriveDuration(rowingStatistics, 0.7672855801336524) // Theoretical value: 0.7325581395348837, error: 4.74%
    testDriveLength(rowingStatistics, 1.2446990093522752) // Theoretical value: 1.191747579580222, error: 4.44%
    testDriveDistance(rowingStatistics, 3.078333313592131) // Theoretical value: 2.9473762315627394, error: 4.44%
    testDriveHandleForceCurve(rowingStatistics, [23.715689060805396, 34.607077017332315, 47.90656418073337, 63.1215542506062, 81.01703508565085, 101.04577684929015, 122.90583044635417, 146.20667504818962, 170.47233034693167, 195.33919431967564, 220.32116755882413, 245.33347048309886, 270.3649753863951, 295.40103366244995, 320.4278619424634, 345.83353023550205, 370.72180663122435, 395.5718185094844, 420.3762617772643, 445.12813528032723, 469.8207130526842, 494.4476942131419, 519.003075993959, 543.4810827647168, 567.8763098127802, 592.1839680098511, 616.3992842828485, 640.5099662247325, 664.3153808093952, 687.8566645841491, 710.9375344839855, 732.7774220199447, 752.993367421204, 771.2355570650091, 786.6593479677689, 798.5140347086719, 806.5132478277634, 810.8484849384238, 810.812069259824, 806.9299367111589, 799.2112828307307, 787.9547598074224, 773.6265435974589, 757.5539277000855, 739.8735460015419, 720.9536173317891, 701.5682434731681, 682.230994190051, 662.9523971625888, 643.4104530096487, 624.0791259830163, 604.7579247488011, 585.6145453623252, 566.4544027869308, 546.8975818674181, 527.3107158768581, 507.7604985229065, 488.2475636631623, 468.7714709951234, 449.32982830931456, 429.91813172401095, 410.5299968754665, 391.31315292405105, 371.9152650267392, 352.5171796063733, 333.11021382911406, 313.61242422982906, 294.0286770872387, 274.42534781336894, 254.8029313762905, 235.16257211682006, 215.5046098976136, 195.4491919910409, 175.68421125627125, 155.90075718644974, 136.18408723175332, 116.88408741364749, 98.34992403094651, 81.25038597676786, 65.20839673206149, 50.83941729843076, 38.27528652924185, 27.61466589101977])
    testDrivePeakHandleForce(rowingStatistics, 810.8484849384238) // Theoretical value: 874.6564215333194, error: -7.30%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.45121951219512196) // Theoretical value: 0.44871794871794873, error: 0.56%
    testDriveAverageHandleForce(rowingStatistics, 428.3972682830064) // Theoretical value: 449.27406682991557, error: -4.65%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3829589840420764, 1.3811155190195668, 1.3794284592741377, 1.3779923652678538, 1.3769596392703196, 1.3763064831590281, 1.376165685016024, 1.3765849946552, 1.3775848695314195, 1.3791605998700633, 1.3812984166360591, 1.3839588769830784, 1.3871343437725752, 1.390830767857421, 1.3950440526779428, 1.3997685780501603, 1.4050530914163433, 1.4107736019331814, 1.4169791557408618, 1.4236612116496885, 1.4308107465031532, 1.4384179749205297, 1.4464735390139587, 1.4549674584938441, 1.4638885431315294, 1.4732256199292584, 1.4829694767311459, 1.4931081408931943, 1.50363034722673, 1.514546986636424, 1.5258273562653137, 1.537469446726906, 1.5495205842088358, 1.5619561422777064, 1.5747312431067968, 1.5878306940654934, 1.6012040728247046, 1.6147420946567583, 1.6282777213325441, 1.6417468823424273, 1.6549722141744496, 1.6678865345383094, 1.6803685358151625, 1.6923510251602654, 1.7038109442704454, 1.7147630499219577, 1.7251995929626927, 1.735181058488767, 1.744757698584111, 1.753931275154142, 1.7626742444297812, 1.771083944917249, 1.7790781670731473, 1.7867150026044811, 1.793980454425789, 1.8009123050288562, 1.8074123313126749, 1.8135526762185799, 1.8193381363864864, 1.8247748275391782, 1.8298677077067704, 1.8346211085389337, 1.8390398258076355, 1.8431425905653929, 1.8469008313581388, 1.8503342827881737, 1.85344469353716, 1.8563008100371352, 1.8587661952863619, 1.8609094827273724, 1.8627327486137033, 1.8642370752845303, 1.8654241876839164, 1.8663298348817938, 1.8668873373742774, 1.867134590520687, 1.8670699734370553, 1.8666739097939906, 1.8659340881490012, 1.8648868888560368, 1.8634709263233609, 1.8617557377921972, 1.8597899897722745, 1.8576256877636619])
    testDriveHandlePowerCurve(rowingStatistics, [20.989407846749177, 32.75410620612091, 47.73798693000014, 66.01487968726502, 86.91583257109663, 111.5042706347037, 139.05573071577967, 169.1903219480874, 201.41210337088293, 235.1087213825219, 269.8217198207314, 304.91543563031087, 340.3104825840218, 376.0319263184126, 412.0974551657176, 448.524852678855, 485.9144707728195, 523.0045384563088, 560.5170214264466, 598.4733781905867, 636.8941195300015, 675.7985586449612, 715.205506105775, 755.1325864294179, 795.5957304679874, 836.6099285670726, 878.1907491681426, 920.3507894034595, 963.0902229166757, 1006.136858181098, 1049.550516011909, 1093.0447378004837, 1135.4536990633892, 1176.1426153379234, 1214.4887275051447, 1249.081858476771, 1278.5839245832128, 1302.310891165828, 1320.2865234014823, 1331.1481868729284, 1335.4466240425152, 1332.9937368844642, 1324.0543860261864, 1309.2476741483522, 1290.7286728904674, 1268.707818298178, 1243.7888871657835, 1217.3479273118767, 1190.3277793257832, 1162.7729433218744, 1134.1230341170055, 1105.2965203865094, 1075.9116202850573, 1046.3262939422689, 1016.208126923187, 984.9145847755594, 953.0678903091476, 920.8504109742973, 888.2874125701801, 855.4023801404132, 822.2141429326422, 788.7368794044924, 754.9810139426671, 721.2459384027472, 686.8906121726671, 652.2746226974685, 617.4013581846001, 582.1589971355414, 546.530565414529, 510.68073204665563, 474.6297647173864, 438.39878565944804, 402.0075118603951, 364.77265821641936, 327.9826293709203, 291.0876964311869, 254.26522013033926, 218.18447644513594, 183.51447581620772, 151.52277952256676, 121.51395146235583, 94.65057686136535, 71.18399474274958, 51.29771271816933])
    testRecoveryDuration(rowingStatistics, 2.171591853503733) // Theoretical value: 2.2028271432940296, error: -1.42%
    testDragFactor(rowingStatistics, 120.00000000000026) // Theoretical value: 120, error: 2.1e-13%
  }, 60000)

  test('CurveFidelity_02: Test with the Parabola', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.noNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.872345897019454) // Theoretical value: 10.872345897019454, error: 0%
    testTotalLinearDistance(rowingStatistics, 43.09666639029001) // Theoretical value: 43.13331321545164, error: -0.085%
    testTotalWork(rowingStatistics, 1574.365912656469) // Theoretical value: 1576.501619987966, error: -0.14%
    testTotalCalories(rowingStatistics, 2.4054249320434966) // Theoretical value: 2.4074589390258745, error: -0.084%
    testTotalCaloriesPerMinute(rowingStatistics, 14.404511575856578) // Theoretical value: 15.229867425289282, error: -5.42%
    testTotalCaloriesPerHour(rowingStatistics, 864.2706945513946) // Theoretical value: 913.7920455173569, error: -5.42%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 525.8302883709771) // Theoretical value: 525.5005399959887, error: 0.063%
    testStrokeCalories(rowingStatistics, 0.7449679399990018) // Theoretical value: 0.7450921449938273, error: -0.017%
    testCycleDistance(rowingStatistics, 11.617043576294147) // Theoretical value: 11.637665430710003, error: -0.18%
    testCycleStrokeRate(rowingStatistics, 20.47693323445199) // Theoretical value: 20.440246924647763, error: 0.18%
    testCycleDuration(rowingStatistics, 2.930126270033997) // Theoretical value: 2.9353852828289133, error: -0.18%
    testCycleLinearVelocity(rowingStatistics, 3.964690696560113) // Theoretical value: 3.964612583835829, error: 0.0020%
    testCyclePace(rowingStatistics, 126.1132426884688) // Theoretical value: 126.11572743287861, error: -0.0020%
    testCyclePower(rowingStatistics, 174.49623248325307) // Theoretical value: 174.48588343261864, error: 0.0059%
    testDriveLastStartTime(rowingStatistics, 8.038637655846125) // Theoretical value: 8.073597708951855, error: -0.43%
    testDriveDuration(rowingStatistics, 0.7779888965960531) // Theoretical value: 0.7325581395348837, error: 6.20%
    testDriveLength(rowingStatistics, 1.2595168547017075) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveDistance(rowingStatistics, 3.11498013875395) // Theoretical value: 2.9473762315627403, error: 5.69%
    testDriveHandleForceCurve(rowingStatistics, [21.446158777344472, 33.365080640680056, 48.382493773815895, 66.50048778835483, 87.5898864675299, 111.40933029875637, 137.60716309079854, 165.63368854768223, 194.79543043417735, 224.3732176799266, 253.6928208684133, 282.0846794338489, 309.87415737663804, 336.0372608375817, 361.1164895632746, 385.0894764470377, 407.95943950427625, 429.7302148368582, 450.4085832672318, 470.00165822042493, 488.5188092711177, 505.9705052162427, 522.3672465492974, 537.7217015945324, 552.0459699691559, 565.367499323556, 577.6948073531408, 589.045042095676, 599.4291511719968, 608.8687879915699, 617.3712244884609, 624.9249075165819, 631.5546107122975, 637.2972919055361, 642.1825557662598, 646.2077815344167, 649.3867139433205, 651.7226567325876, 653.2288997764774, 653.9207273971749, 653.8134323418926, 652.8860100491805, 651.2373081100353, 648.8574830676293, 645.7385438496312, 641.867074771254, 637.1781563666726, 631.6761215691328, 625.5821274424393, 618.7859755627316, 611.3044391475541, 602.937416798594, 593.8419061889874, 584.0454631789964, 573.7183676496958, 562.741132156287, 551.1241614913145, 538.8751685775213, 526.054343013627, 512.6642674877153, 498.49791640085357, 483.7021491645037, 468.2715011510483, 452.3708561790033, 435.79919203007745, 418.1857562018625, 399.98755019962414, 381.1450099117876, 361.6623048244707, 341.5424984292979, 320.37209505835995, 298.48026466752714, 276.30097745203585, 253.51087579777243, 230.11112556251496, 206.12189924406493, 181.63593064433485, 157.49624150610478, 133.56688082939658, 110.72120541212571, 89.50573912143425, 70.27922800790378, 53.63930680292503, 39.359122987905614])
    testDrivePeakHandleForce(rowingStatistics, 653.9207273971749) // Theoretical value: 659.2587883639692, error: -0.81%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.46987951807228917) // Theoretical value: 0.45569620253164556, error: 3.11%
    testDriveAverageHandleForce(rowingStatistics, 422.1323706496651) // Theoretical value: 443.3153946513404, error: -4.78%
    testDriveHandleVelocityCurve(rowingStatistics, [1.384685705490938, 1.3827714275124015, 1.3809082540368873, 1.3792814170854808, 1.3780207136677116, 1.377257653510243, 1.3771134964984593, 1.3776860355543987, 1.3790268501998466, 1.3811336054504522, 1.3839783892757378, 1.3875076824214687, 1.3916350451249138, 1.3963962495875433, 1.4016333188023022, 1.4073843930945424, 1.413613816790658, 1.4202952698420874, 1.4273914529021492, 1.4348765527101448, 1.4427159273942922, 1.450883423929426, 1.4593530594243354, 1.4680916961330297, 1.4770775412965327, 1.4862791944343827, 1.4956742082222068, 1.5052386642679698, 1.5149509490656405, 1.52478437091874, 1.5347218473687465, 1.5447391868028326, 1.5548224901024446, 1.5649508529142468, 1.5751032997516112, 1.5852610306792076, 1.5954091207473589, 1.6055318151574822, 1.6156113004928017, 1.6256362881914708, 1.6355925377864702, 1.6454672196054618, 1.6552500621239032, 1.664920869706642, 1.6744741229015454, 1.6838980851902443, 1.6931800178677865, 1.7023144268992247, 1.711294938678705, 1.7200913404646982, 1.7287063971246657, 1.737132526607749, 1.7453799940844796, 1.753422174496513, 1.7612525312528802, 1.7688312791673557, 1.7761769978307036, 1.7832818774631667, 1.7901395883051274, 1.7967503875088253, 1.803109999956869, 1.809190251439799, 1.8149988440496798, 1.8205289068996324, 1.8257913730080553, 1.8307605761958237, 1.8354606260839867, 1.8397941268597333, 1.8438060579357238, 1.8474896038353985, 1.850837185008255, 1.8538786513279395, 1.8565714564988856, 1.8588644822906233, 1.8607860936974008, 1.862330777176028, 1.8634945284493896, 1.864274090017007, 1.8646604651755625, 1.8645582672350915, 1.8639995990194829, 1.86298706733895, 1.8615607070009412, 1.8598169590182636, 1.8577855742808926])
    testDriveHandlePowerCurve(rowingStatistics, [17.961650677411242, 29.655135587206235, 46.07411525332144, 66.73307457447824, 91.63904964135966, 120.63384150749881, 153.42329239027214, 189.5794669824498, 228.4133038048926, 269.0385151608281, 310.5276844012793, 352.00073793009693, 392.55892559297115, 432.70711120483753, 471.00102114901455, 508.22971150044094, 544.3678046062132, 579.4228622153528, 613.3932357119357, 646.2807152695458, 678.0788782163355, 708.7838426492054, 738.3896047658004, 766.8830169908986, 794.2566488930397, 820.4944395365045, 845.6055869053286, 869.5685601747838, 892.3743455652544, 914.0002011801473, 934.4442311115919, 953.6775232717741, 971.6473008319717, 988.3519266961351, 1003.8090674031756, 1018.0269802382288, 1030.965788557925, 1042.611029576572, 1052.9304890043595, 1061.912603972031, 1069.5478620347199, 1075.8285706563179, 1080.6896086937334, 1084.2585854039723, 1086.4950648477732, 1087.3578975219307, 1086.7965051299357, 1084.6775680880369, 1080.984149725451, 1076.058400163223, 1069.699274406321, 1061.9168249029237, 1052.3549049652413, 1041.2555664570486, 1028.6515503907683, 1014.8109941316187, 999.5278546692051, 982.8097294195447, 964.6617724252202, 945.188344660435, 924.3900673276625, 901.8775707154762, 877.9188415979199, 852.501804122768, 825.9348066118919, 797.843979906659, 767.5634898976759, 735.8947456742811, 702.7574782273255, 668.1673482623585, 632.1395563535681, 593.9309875098987, 554.1499397099637, 513.6060734077718, 471.72951228554393, 428.54303130568906, 384.10703143491133, 338.6191593163595, 293.67701495017604, 249.04323187925567, 206.3842824911561, 166.74803443584594, 130.82904937787373, 99.75929246206368, 73.12081090327852])
    testRecoveryDuration(rowingStatistics, 2.152899663935065) // Theoretical value: 2.2028271432940296, error: -2.27%
    testDragFactor(rowingStatistics, 120.00000000000104) // Theoretical value: 120, error: 8.6e-13%
  }, 60000)

  test('CurveFidelity_03: Test with the dromedaryLeft', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.noNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.870586506158714) // Theoretical value: 10.870586506158714, error: 0%
    testTotalLinearDistance(rowingStatistics, 43.09666639029002) // Theoretical value: 43.13331321545164, error: -0.085%
    testTotalWork(rowingStatistics, 1575.038898140709) // Theoretical value: 1575.72003995195, error: -0.043%
    testTotalCalories(rowingStatistics, 2.405919254694854) // Theoretical value: 2.4065679611817496, error: -0.027%
    testTotalCaloriesPerMinute(rowingStatistics, 14.422835426982108) // Theoretical value: 15.2247957780107, error: -5.27%
    testTotalCaloriesPerHour(rowingStatistics, 865.3701256189264) // Theoretical value: 913.487746680642, error: -5.27%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 525.2665871619356) // Theoretical value: 525.2400133173167, error: 0.0051%
    testStrokeCalories(rowingStatistics, 0.7448333634206196) // Theoretical value: 0.744844024347473, error: -0.0014%
    testCycleDistance(rowingStatistics, 11.635366988875058) // Theoretical value: 11.639699148683542, error: -0.037%
    testCycleStrokeRate(rowingStatistics, 20.44325299216108) // Theoretical value: 20.440246924647763, error: 0.015%
    testCycleDuration(rowingStatistics, 2.934953650625312) // Theoretical value: 2.9353852828289133, error: -0.015%
    testCycleLinearVelocity(rowingStatistics, 3.96441229231689) // Theoretical value: 3.9653054121283993, error: -0.023%
    testCyclePace(rowingStatistics, 126.12209909877687) // Theoretical value: 126.09369217076832, error: 0.023%
    testCyclePower(rowingStatistics, 174.4594404913703) // Theoretical value: 174.57737526017073, error: -0.068%
    testDriveLastStartTime(rowingStatistics, 8.03745052156726) // Theoretical value: 8.073597708951855, error: -0.45%
    testDriveDuration(rowingStatistics, 0.7858378349371655) // Theoretical value: 0.7325581395348837, error: 7.27%
    testDriveLength(rowingStatistics, 1.2743347000511398) // Theoretical value: 1.1925698968828315, error: 6.86%
    testDriveDistance(rowingStatistics, 3.151626963915762) // Theoretical value: 2.9494099495362787, error: 6.86%
    testDriveHandleForceCurve(rowingStatistics, [24.61223940371389, 38.044129572452796, 55.11675300329964, 76.2092172811864, 100.77839988042005, 128.52015327585428, 158.9982133718552, 191.5358796512399, 225.2629062315669, 259.31215046468014, 292.7634458568632, 324.77044276240287, 355.6487016787254, 384.66484418663305, 411.8122583744597, 436.76214591349606, 460.01146137996966, 481.57275175116416, 501.46035961317165, 519.6849893862909, 536.2699557192026, 551.2443521304847, 564.6196456132759, 576.3713508169606, 586.5440396298467, 595.1984386454346, 602.3877160064166, 608.1017432895877, 612.3483092385359, 615.1522229910069, 616.5421933068519, 616.5635396748868, 615.2334968603838, 612.5195935347957, 608.5343999619342, 603.2970684838762, 596.7878723033816, 588.9851444867129, 579.8867547771677, 569.5548445188655, 558.0245038172025, 545.1500766305664, 531.3657058507018, 517.3404143208421, 503.64361918948356, 490.7377108976635, 479.27560527440374, 470.03515438060396, 463.3696899447181, 459.4998702495666, 458.4355607504546, 460.0835229465473, 464.18544176717023, 470.4869762875315, 478.13331038955516, 486.22951242139516, 494.1468326549309, 501.39823905220067, 507.25914542822517, 511.17903183481593, 513.0349529327389, 512.7333178597107, 510.3322773876041, 505.830888452446, 499.11001353346626, 490.3044864691919, 479.6358470845414, 466.89919957255626, 452.063931494855, 435.1859192308951, 415.93284673794335, 394.5725761952321, 371.53653748081814, 346.539951612165, 319.603100798301, 290.75838385205185, 260.2200210153196, 228.622118821229, 196.569544952434, 165.1803310317167, 135.31906119610272, 107.72351557868899, 83.19700068690364, 61.78464371455915, 43.37615293306239])
    testDrivePeakHandleForce(rowingStatistics, 616.5635396748868) // Theoretical value: 625.8419774650974, error: -1.48%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.36904761904761907) // Theoretical value: 0.34177215189873417, error: 7.98%
    testDriveAverageHandleForce(rowingStatistics, 416.70271376167256) // Theoretical value: 443.107349143589, error: -5.96%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3847908507514295, 1.382830859610631, 1.3809918841002848, 1.379415690360488, 1.378211214428685, 1.3775888472645956, 1.3776890127000028, 1.3786367701316573, 1.3804905992832242, 1.3832505580357546, 1.3868846765115008, 1.3913085007268888, 1.3964149111723663, 1.4022273108137384, 1.408616573094653, 1.4155390245190962, 1.4228989239230418, 1.4307016910165495, 1.4389066819364102, 1.4474656923688913, 1.4563399571146078, 1.4654872949710327, 1.4748691928333573, 1.4844500162239713, 1.4942023131311646, 1.5040813454569717, 1.5140519088921591, 1.5240783518888055, 1.5341336688526914, 1.5441879615091536, 1.5542152885946148, 1.5641886396033653, 1.5740826971307862, 1.5838732334115952, 1.5935407684335294, 1.6030553800254126, 1.6124043172879732, 1.6215636560426459, 1.6305088689659188, 1.639219241638037, 1.6476808392059046, 1.655875559417519, 1.6638081858314842, 1.671428350625485, 1.6786694851773896, 1.6855065818821249, 1.6919560930793967, 1.6980079021258752, 1.703691881273779, 1.7090857583805252, 1.7142904670719263, 1.719422299876765, 1.724592917034548, 1.7299016888906757, 1.7354543198249188, 1.7412647151077494, 1.7473093933443813, 1.7535590285324794, 1.759995956429865, 1.7665552322577476, 1.7731636040588121, 1.7797797715718744, 1.786365238026086, 1.7928830447075494, 1.7992975277920578, 1.805590278044875, 1.8117288302158239, 1.8176543273537358, 1.8233427808137426, 1.8287621199573547, 1.8338865588336402, 1.83872508108791, 1.8432224674592446, 1.8473010166770447, 1.8509659987743472, 1.8541879069779836, 1.8569440110296016, 1.8592255362495258, 1.860954438175462, 1.8620550654587644, 1.8625095418146698, 1.862306785220613, 1.8614778157374854, 1.8601334353208858, 1.8583333708665952, 1.8561552528980976])
    testDriveHandlePowerCurve(rowingStatistics, [20.374980624722724, 34.03456417158032, 52.53863417721695, 76.02891389447507, 105.03239789976345, 138.83119972043832, 177.06080307866472, 219.20078333967854, 264.41348128397965, 311.5950407495708, 359.6360479127096, 407.32427092275003, 453.51428898147077, 498.7003225493566, 541.8452746081637, 582.9363225043887, 621.4683874306322, 658.1391756833168, 692.9382503332542, 725.8466666230327, 756.8380151559363, 785.8968067811696, 813.0133126806348, 838.1496420910004, 861.2154056132364, 882.2099482962271, 901.1613322007529, 918.0860774091211, 932.9093584685728, 945.5808873766315, 956.0789897855866, 964.3882946067198, 970.5219994839504, 974.4518679753785, 976.0749437620314, 975.5143437895149, 972.75879783058, 967.729524094183, 960.3455017747586, 950.5615264017711, 938.4446041906328, 924.0191374269934, 907.0251600045972, 888.1397053089852, 868.4435669694254, 848.894635066809, 830.3066600571373, 813.8137650520993, 800.7950764315023, 791.9385379497173, 787.716247189619, 788.2443262108411, 793.4567849179174, 802.9951796714922, 816.5086554195607, 832.5566624989939, 849.5933943751622, 866.5156398227823, 882.458873292928, 896.1012974668249, 906.4040544075165, 913.0892313390174, 915.9289754023669, 914.9660872952253, 910.1402670733463, 901.1881881108727, 888.2987737203993, 871.8121730071914, 851.3172849083353, 826.7173937167873, 798.0816078712006, 764.7861573453501, 727.2850374863265, 686.3398234209842, 641.433667651025, 592.6042045328753, 539.9220395507136, 483.80770811507057, 425.45534668544394, 366.023316893604, 307.64994266667816, 252.0056058351855, 200.52493448298097, 154.75752269612414, 114.81646522186831, 80.51287411721498])
    testRecoveryDuration(rowingStatistics, 2.1446019165666854) // Theoretical value: 2.2028271432940296, error: -2.64%
    testDragFactor(rowingStatistics, 120.00000000000095) // Theoretical value: 120, error: 7.9e-13%
  }, 60000)

  test('CurveFidelity_04: Test with the dromedaryRight', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.noNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.87410565563565) // Theoretical value: 10.87410565563565, error: 0%
    testTotalLinearDistance(rowingStatistics, 43.09666639029001) // Theoretical value: 43.13331321545164, error: -0.085%
    testTotalWork(rowingStatistics, 1573.0220535790268) // Theoretical value: 1574.0746997527913, error: -0.067%
    testTotalCalories(rowingStatistics, 2.4042917128068058) // Theoretical value: 2.4052942329722957, error: -0.042%
    testTotalCaloriesPerMinute(rowingStatistics, 14.412577494008515) // Theoretical value: 15.214119219297727, error: -5.27%
    testTotalCaloriesPerHour(rowingStatistics, 864.7546496405109) // Theoretical value: 912.8471531578637, error: -5.27%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 524.5558925700557) // Theoretical value: 524.6915665842638, error: -0.026%
    testStrokeCalories(rowingStatistics, 0.7441308026449456) // Theoretical value: 0.7443216941255179, error: -0.026%
    testCycleDistance(rowingStatistics, 11.635366988875077) // Theoretical value: 11.635631712736465, error: -0.0023%
    testCycleStrokeRate(rowingStatistics, 20.445402094913785) // Theoretical value: 20.440246924647763, error: 0.025%
    testCycleDuration(rowingStatistics, 2.9346451452244238) // Theoretical value: 2.9353852828289133, error: -0.025%
    testCycleLinearVelocity(rowingStatistics, 3.964829405301537) // Theoretical value: 3.963919755543259, error: 0.023%
    testCyclePace(rowingStatistics, 126.10883064260706) // Theoretical value: 126.13777039779518, error: -0.023%
    testCyclePower(rowingStatistics, 174.51451269117285) // Theoretical value: 174.39442357643793, error: 0.069%
    testDriveLastStartTime(rowingStatistics, 8.029133577821147) // Theoretical value: 8.073597708951855, error: -0.55%
    testDriveDuration(rowingStatistics, 0.7968179685481154) // Theoretical value: 0.7325581395348837, error: 8.77%
    testDriveLength(rowingStatistics, 1.2891525454005706) // Theoretical value: 1.1909252622776132, error: 8.25%
    testDriveDistance(rowingStatistics, 3.1882737890775767) // Theoretical value: 2.945342513589202, error: 8.25%
    testDriveHandleForceCurve(rowingStatistics, [20.715614343344235, 33.990124409602984, 51.9292479860688, 74.10159501728323, 100.32242497138067, 130.14572305101328, 163.0701858376416, 198.4059318645651, 235.1130320384053, 271.9966863484762, 307.7387253575495, 341.3305219930559, 372.23560923769816, 399.81719340378845, 423.4480460369984, 443.69293380359557, 460.6475023913903, 474.4321387010591, 484.9389354129978, 492.1626262331335, 496.1962093661541, 497.1054015437839, 495.0737431122267, 490.6439402020614, 484.5859199700592, 477.58172593730046, 470.46106445011554, 464.1533162017895, 459.51080149895756, 456.9889385483156, 457.0704344602908, 459.98820777682306, 465.7842178850051, 474.40411299992047, 485.5391970422212, 498.51755345118585, 512.5315174102959, 527.0225235686274, 541.4151316293448, 555.0307631546812, 567.379141044448, 578.4574819340337, 588.2068359294553, 596.65145068953, 603.8453600595351, 609.8085019969977, 614.5364829204109, 618.0348473609756, 620.324969965881, 621.414645635122, 621.3428533598686, 620.1190715827166, 617.6801830854897, 614.1872991342202, 609.6134257529583, 603.9377794850805, 597.1371816846669, 589.037741806213, 579.8120081981787, 569.7006967423512, 558.5391043891212, 546.3519719772561, 532.8345887829327, 518.2163903054843, 502.57061176097017, 486.1092117264302, 468.656127765746, 450.2216067378808, 430.4093645702291, 409.6952276672029, 387.8998170169902, 365.27501164769785, 341.69156685762107, 317.1525518634122, 291.40408565227335, 264.618956239756, 237.07862318986815, 208.6869857414395, 180.24848830283852, 152.42354098718346, 126.21985984717227, 101.88566260743532, 79.85305282300104, 60.04077313607858, 43.12913983996609, 29.22869892304988])
    testDrivePeakHandleForce(rowingStatistics, 621.414645635122) // Theoretical value: 629.3128125136484, error: -1.26%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.5764705882352941) // Theoretical value: 0.569620253164557, error: 1.20%
    testDriveAverageHandleForce(rowingStatistics, 411.41288950436467) // Theoretical value: 442.5849936783782, error: -7.04%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3862502405950623, 1.384210851351078, 1.382221806976146, 1.3803790557666131, 1.3789247791519899, 1.378062593555513, 1.3779841786678295, 1.3788457052377625, 1.380746258547581, 1.3837134453097755, 1.3877097030723375, 1.3926362668894727, 1.3983628477734622, 1.404787978293287, 1.4117887505928912, 1.4192280327126774, 1.4270845010503475, 1.4352531629733694, 1.4436630688870145, 1.4522354515664115, 1.4609031253822198, 1.4695956363865528, 1.4782571728157512, 1.4868227128620446, 1.4951968644231555, 1.5032759226356711, 1.5110141586334875, 1.5183898960876965, 1.5253701306908631, 1.5319611672799391, 1.538255142846884, 1.5443849849760045, 1.5504851845218413, 1.5566849441905077, 1.5631106753187685, 1.5698525357294038, 1.5769423726988794, 1.584375923881439, 1.592145921959711, 1.6002201559819393, 1.608531560974757, 1.6170146480111054, 1.625652046045703, 1.634416479556417, 1.643274974684441, 1.6522005893080365, 1.6611691617209356, 1.670159838014169, 1.679148081179873, 1.6881118090789546, 1.69703320095701, 1.7058915320446977, 1.7146681497410858, 1.7233528566725962, 1.7319109741225247, 1.740334401052662, 1.7486045401259438, 1.756701917793755, 1.7646287165869015, 1.7723592739402716, 1.7798530718421819, 1.7871139962072464, 1.7941309474451896, 1.800915087815141, 1.8074293227751521, 1.8136646303827058, 1.819561562804646, 1.825143782481229, 1.83039939169497, 1.8353533237256172, 1.8399773594784656, 1.8442395441073347, 1.8480653211991616, 1.8514999719604253, 1.8545322610436188, 1.8572213958157842, 1.8594823387517985, 1.8612787652265999, 1.8625698018484111, 1.8633552403425395, 1.863602709953325, 1.8633392052667737, 1.8625358778045102, 1.861243387479983, 1.8594997455059177, 1.857430352674696, 1.8551282673852951])
    testDriveHandlePowerCurve(rowingStatistics, [15.797509423712965, 28.674778166461127, 46.981891180785446, 71.68204630167995, 102.18052554401747, 138.25058114783923, 179.33874728558135, 224.8486253945559, 273.94824809564454, 325.3290635990894, 377.4524408493036, 428.56810965926246, 477.3039207662121, 522.912108949796, 564.4574159410909, 600.9693373331165, 633.187309056669, 661.1457848230257, 684.9201573358006, 704.2455138516298, 719.001918860306, 729.2077840760485, 734.8496254775528, 736.0868858008878, 733.6092809383443, 728.4663459392463, 721.6327497958789, 714.343326763718, 708.0056045953212, 703.9527038420835, 702.9655849460852, 705.8927160569322, 713.2049012127185, 725.0792792231384, 741.5461334453071, 762.2249396727497, 786.1334535713535, 812.0425964152934, 839.096761680706, 866.3834063868923, 892.7844998462099, 917.4603820448314, 940.3705890565071, 961.3749460308393, 980.4623975272723, 997.6736597412873, 1012.9950780726523, 1026.3741527681507, 1037.7720280484778, 1047.1779072659515, 1054.561285203737, 1059.9435120430903, 1063.2984210898967, 1064.480908030431, 1063.7177235372299, 1060.9312161814362, 1056.0483431611929, 1048.9920322514122, 1039.4329143447444, 1027.6351898719747, 1013.9835351275051, 998.173050882859, 980.2269811221022, 959.5898502489597, 936.6394993808253, 911.4945428206703, 884.5056369826779, 855.3648177133799, 824.085355100949, 789.953257826601, 753.8299431940288, 715.3801816947326, 675.0520817267302, 632.6419264559992, 588.1696391030074, 541.2019027015375, 492.05427562676135, 441.26940703246015, 388.6940776807752, 335.8669652429151, 284.0569240443968, 235.19041333651353, 189.76570204023372, 148.62596653690045, 111.64580236651666, 80.10937342350451, 54.222985591043965])
    testRecoveryDuration(rowingStatistics, 2.142508281336739) // Theoretical value: 2.2028271432940296, error: -2.74%
    testDragFactor(rowingStatistics, 120.00000000000173) // Theoretical value: 120, error: 1.4e-12%
  }, 60000)

  test('CurveFidelity_05: Test with the camel', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.noNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.872345897019452) // Theoretical value: 10.872345897019452, error: 0%
    testTotalLinearDistance(rowingStatistics, 43.0966663902899) // Theoretical value: 43.13331321545164, error: -0.085%
    testTotalWork(rowingStatistics, 1575.651901197219) // Theoretical value: 1572.324101045934, error: 0.21%
    testTotalCalories(rowingStatistics, 2.406649683034687) // Theoretical value: 2.4034803495572725, error: 0.13%
    testTotalCaloriesPerMinute(rowingStatistics, 14.449953132950826) // Theoretical value: 15.202759641572607, error: -4.95%
    testTotalCaloriesPerHour(rowingStatistics, 866.9971879770495) // Theoretical value: 912.1655784943564, error: -4.95%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 525.7286122121086) // Theoretical value: 524.108033681978, error: 0.31%
    testStrokeCalories(rowingStatistics, 0.745649823389793) // Theoretical value: 0.7437659485042932, error: 0.25%
    testCycleDistance(rowingStatistics, 11.653690401455956) // Theoretical value: 11.637665430710006, error: 0.14%
    testCycleStrokeRate(rowingStatistics, 20.41183681296135) // Theoretical value: 20.440246924647763, error: -0.14%
    testCycleDuration(rowingStatistics, 2.939470883967703) // Theoretical value: 2.9353852828289133, error: 0.14%
    testCycleLinearVelocity(rowingStatistics, 3.9645539359031194) // Theoretical value: 3.96461258383583, error: -0.0015%
    testCyclePace(rowingStatistics, 126.1175930719431) // Theoretical value: 126.11572743287857, error: 0.0015%
    testCyclePower(rowingStatistics, 174.47816082333688) // Theoretical value: 174.4858834326187, error: -0.0044%
    testDriveLastStartTime(rowingStatistics, 8.027947767700528) // Theoretical value: 8.073597708951855, error: -0.57%
    testDriveDuration(rowingStatistics, 0.8046753453175786) // Theoretical value: 0.7325581395348837, error: 9.84%
    testDriveLength(rowingStatistics, 1.3039703907500029) // Theoretical value: 1.1917475795802228, error: 9.42%
    testDriveDistance(rowingStatistics, 3.2249206142393847) // Theoretical value: 2.947376231562741, error: 9.42%
    testDriveHandleForceCurve(rowingStatistics, [25.027412791746375, 41.33047741963133, 63.54146144937526, 91.11044172954433, 123.82981565977292, 161.22124403563325, 202.59752708929318, 247.08749821219152, 293.44998693744014, 340.2014866445706, 385.720539404804, 428.5471537365778, 467.58058935636535, 503.1397320894807, 533.7692808694013, 560.1462549024084, 582.3829108143002, 600.6360318268586, 614.8806732640533, 625.1316610888765, 631.4629702305331, 633.949997129323, 632.7175220651932, 627.6853231885564, 619.0379386742762, 606.9405056539051, 591.436591350659, 572.5435636648097, 549.6965782870623, 523.1948762216517, 493.7822925919008, 461.15719149125687, 424.78293941831936, 385.8852569321838, 346.20305734777907, 307.51650055325337, 270.82033319425835, 237.9436878304402, 211.62988880157596, 193.1631504230532, 183.6154972265295, 182.9936390556229, 190.83309102274643, 207.31086410596455, 232.2613995719014, 263.6114177853853, 299.01490848626617, 336.6285823953813, 375.3339128733872, 413.4412582955565, 448.9300102918439, 481.3745044460393, 510.8346288323437, 537.242571215688, 560.5487739603816, 580.7383536702033, 597.9167604622573, 612.193016909831, 623.5722297969411, 632.0458473226688, 637.6282594447999, 640.365398052517, 640.2877591312747, 637.4716379571971, 631.9189455566677, 623.6682282635056, 612.8020659321796, 599.3564946270882, 583.2556482662526, 564.4549529822101, 543.0232780007836, 519.0237178199226, 492.45077132672026, 463.3178512425826, 431.6731918586103, 397.5218359125712, 360.6844267008458, 321.771364761431, 281.6090780310771, 241.318288501456, 201.98940019651383, 164.7286689827217, 130.42929968384377, 99.68602195000032, 72.98595266733732, 50.63890288000006, 32.753551200450715])
    testDrivePeakHandleForce(rowingStatistics, 640.365398052517) // Theoretical value: 659.2467843566434, error: -2.86%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.7093023255813954) // Theoretical value: 0.7215189873417721, error: -1.69%
    testDriveAverageHandleForce(rowingStatistics, 407.58780004631967) // Theoretical value: 442.2231646577722, error: -7.83%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3863548014661569, 1.3841511194255067, 1.3820633558602815, 1.3801524657549116, 1.3787227376866824, 1.3780176834935, 1.378272967758622, 1.379692817556357, 1.3824221564092287, 1.3864994595270164, 1.3918804639797713, 1.398442616287506, 1.4059947307643768, 1.4143725465264883, 1.423543158016989, 1.4332371814139144, 1.4434446770763998, 1.4540490241351123, 1.4649429084525962, 1.4760430698394618, 1.4872624493165667, 1.4985107011863004, 1.509721661986991, 1.520820280416575, 1.531758297536668, 1.5424367640754353, 1.5527928450473114, 1.5627864357843178, 1.5723583045456304, 1.5814921818313137, 1.5900778089545304, 1.598009663289803, 1.6052834599127177, 1.6119187170154017, 1.6177772307974276, 1.6226667183689414, 1.626513587162287, 1.6293222573485198, 1.6310841681129908, 1.6318301525001342, 1.6317521642832038, 1.6312013641926797, 1.6304682806979471, 1.629845711680427, 1.6297176936890418, 1.6304396291190022, 1.6321099955088163, 1.634763004921757, 1.638387431454277, 1.6429863293745126, 1.6484476181601064, 1.654542437309179, 1.6612084879953326, 1.6683909571057007, 1.676019349914933, 1.6840385676842262, 1.692392864830379, 1.701009588234706, 1.7098256274141284, 1.718789445772062, 1.7278484552668782, 1.7369479908655236, 1.7460420790595401, 1.7550835936885316, 1.7640244520129569, 1.7728171315673227, 1.781424799380424, 1.7898084754129053, 1.7979307921971495, 1.8057419691912227, 1.8131962823476937, 1.820259925133783, 1.8269047869747215, 1.833096993150978, 1.8387987335087834, 1.8439681269603423, 1.848571417710652, 1.852599931457363, 1.8559837171236189, 1.8586508457333946, 1.8605201380089593, 1.8615637370996487, 1.8617775152992662, 1.8612110304382434, 1.8599684465852648, 1.858172472876618, 1.8559693130327537, 1.853506780852717])
    testDriveHandlePowerCurve(rowingStatistics, [18.258222607927372, 34.64172143201999, 57.12133832188326, 87.69690469702591, 125.61603765320031, 170.63967572290744, 222.2068824827293, 279.5223529797773, 341.5792321002592, 406.86824828697087, 473.5198030774528, 539.4080402810822, 602.5350400376997, 661.3331488743187, 716.2411231424811, 765.0179796385928, 808.5401300231616, 846.8133031424994, 879.8974953858644, 907.5903565496282, 929.7348454163763, 946.2540182933401, 957.0880432827297, 962.2496393316676, 961.4622020360563, 954.8268749686785, 942.4528745487812, 924.2890825893224, 900.2436270425133, 869.3408409404137, 831.9205624387608, 789.0688751232505, 740.2880119207166, 684.7155707172084, 624.2763823653021, 561.7721789558151, 500.17976642646556, 441.25359661594723, 388.1061821226508, 345.3440337166621, 315.19438876257914, 299.5138495628321, 298.3653240496822, 311.0284950501439, 337.8581833274549, 378.6881901766713, 430.2428298977779, 488.8185103134126, 551.5280384648632, 616.6684878016196, 681.5362574864275, 742.7737534095023, 799.6634126903075, 852.2718753203293, 900.4289449555446, 943.98575441739, 982.8374460847932, 1017.0621425125337, 1046.7433092364001, 1071.7893672515331, 1092.0794409543184, 1107.527124161726, 1118.1049309734067, 1123.7585412908945, 1124.5155568212465, 1120.276732444819, 1111.0180484142602, 1096.798331355953, 1077.601497193387, 1053.209202842206, 1023.4676223000856, 988.4435113596079, 948.2069146386336, 902.7100281938908, 851.9482780768719, 795.9916070505142, 734.847503783843, 668.2039441837251, 597.2024136338606, 523.412951048663, 448.9775354268148, 376.0161426843388, 306.6881320372069, 242.75645126390532, 185.4128553926067, 135.62048815312195, 93.98424979092603, 60.70892924704205])
    testRecoveryDuration(rowingStatistics, 2.134210867300461) // Theoretical value: 2.2028271432940296, error: -3.11%
    testDragFactor(rowingStatistics, 120.0000000000012) // Theoretical value: 120, error: 9.9e-13%
  }, 60000)

  test('CurveFidelity_06: Test with the alps', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.noNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.872345897019454) // Theoretical value: 10.872345897019454, error: 0%
    testTotalLinearDistance(rowingStatistics, 43.096666390289926) // Theoretical value: 43.13331321545164, error: -0.085%
    testTotalWork(rowingStatistics, 1574.0091674079083) // Theoretical value: 1576.151429687442, error: -0.14%
    testTotalCalories(rowingStatistics, 2.4050851746639146) // Theoretical value: 2.4071254244539473, error: -0.085%
    testTotalCaloriesPerMinute(rowingStatistics, 14.40786565248247) // Theoretical value: 15.227595051888226, error: -5.38%
    testTotalCaloriesPerHour(rowingStatistics, 864.4719391489483) // Theoretical value: 913.6557031132935, error: -5.38%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 525.0888307206042) // Theoretical value: 525.383809895814, error: -0.056%
    testStrokeCalories(rowingStatistics, 0.7450405691173744) // Theoretical value: 0.7449809734698514, error: 0.0080%
    testCycleDistance(rowingStatistics, 11.653690401455943) // Theoretical value: 11.637665430710003, error: 0.14%
    testCycleStrokeRate(rowingStatistics, 20.411831693771063) // Theoretical value: 20.440246924647763, error: -0.14%
    testCycleDuration(rowingStatistics, 2.939471621173017) // Theoretical value: 2.9353852828289133, error: 0.14%
    testCycleLinearVelocity(rowingStatistics, 3.964552944376215) // Theoretical value: 3.964612583835829, error: -0.0015%
    testCyclePace(rowingStatistics, 126.11762461370542) // Theoretical value: 126.11572743287861, error: 0.0015%
    testCyclePower(rowingStatistics, 174.478030278409) // Theoretical value: 174.48588343261864, error: -0.0045%
    testDriveLastStartTime(rowingStatistics, 8.038637655846125) // Theoretical value: 8.073597708951855, error: -0.43%
    testDriveDuration(rowingStatistics, 0.7859821564374059) // Theoretical value: 0.7325581395348837, error: 7.29%
    testDriveLength(rowingStatistics, 1.2743347000511398) // Theoretical value: 1.1917475795802224, error: 6.93%
    testDriveDistance(rowingStatistics, 3.151626963915758) // Theoretical value: 2.9473762315627403, error: 6.93%
    testDriveHandleForceCurve(rowingStatistics, [27.39169351404084, 42.063508629319195, 60.267485489083604, 81.86283811164357, 106.53376736622249, 133.77111696227428, 163.06593939335428, 193.59678637815315, 224.33167978361763, 254.24367886191135, 282.3689142829503, 308.27394982465273, 331.01990933965703, 350.91955113202096, 368.02405574507577, 382.4979433861447, 394.5498623344676, 404.64173848914027, 413.4583798629814, 421.94595386949277, 431.204348736762, 441.83295797468287, 454.18464429088584, 468.49656137161077, 484.97324987779143, 503.6363583002455, 524.1627961498091, 546.1114590394067, 568.9752795330514, 592.080899763142, 614.5041376042228, 635.3549566679327, 653.8047455538463, 669.722803130076, 683.2079835690109, 694.2291170788717, 702.7241476933985, 708.7237383032683, 712.3094537622231, 713.4813019371117, 712.3570838610201, 708.9466996675263, 703.2926556865845, 695.439494694238, 685.4661731537807, 673.0370416415652, 658.686221661589, 642.2231974078733, 623.7666129020383, 603.6528020217216, 582.6319205358661, 561.4586415722148, 540.8832598197059, 521.5014958169478, 503.7638923938107, 488.010722240683, 474.4789020186706, 463.4103961336363, 454.13544768241337, 446.79130277799163, 441.03307614917185, 436.29249057620166, 431.61887902017133, 426.3395336205391, 419.8295552848861, 411.9684261922531, 402.5116652919774, 391.1524860867815, 377.97822251533296, 363.05648243091457, 346.7005313725828, 328.686729583776, 309.04212435477154, 287.7612988220847, 264.9095715872587, 240.1829676456608, 214.25921834444048, 187.43310483086333, 160.53376798709823, 134.49434294298524, 109.85828098010114, 87.1813329806271, 66.6012279141225, 48.73058638891554, 33.780409540470664])
    testDrivePeakHandleForce(rowingStatistics, 713.4813019371117) // Theoretical value: 729.2436996138313, error: -2.16%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.4642857142857143) // Theoretical value: 0.45569620253164556, error: 1.88%
    testDriveAverageHandleForce(rowingStatistics, 416.6402349320873) // Theoretical value: 443.24871408343733, error: -6.00%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3845818385900326, 1.382567825847704, 1.380716584962202, 1.3791801174115137, 1.3781208144087929, 1.3776992987493661, 1.3780527093845132, 1.37927545629618, 1.381390524703159, 1.3843697306204052, 1.388144074110245, 1.3925950163571292, 1.397640767103543, 1.4031300858199351, 1.4090564163921426, 1.4153399355411893, 1.4218934586778442, 1.4286422468431044, 1.4355187626992572, 1.4424127758313807, 1.4492554037634853, 1.4559995558273728, 1.4626818811781053, 1.469392988748486, 1.4762337427198302, 1.4833210548918196, 1.4907805118348987, 1.4987065232800116, 1.5071653503740554, 1.5162001368207731, 1.5258003011717203, 1.5358944285819356, 1.5463853150542999, 1.5571680636214078, 1.5681794157982978, 1.5793616762728482, 1.5906610227552218, 1.6020236854911727, 1.6133980187935049, 1.6247434689524478, 1.6360192809878151, 1.6471814810741294, 1.6581888569392038, 1.6690072323430198, 1.6796017497217945, 1.689944322371674, 1.7000268978225015, 1.709744640275345, 1.7191039946576194, 1.7280816217551773, 1.7366437866010347, 1.744717319628607, 1.7522676321363886, 1.7592584280912265, 1.7657188976061984, 1.7717033608661663, 1.7772874773967977, 1.782559412325108, 1.7876476237795071, 1.7925872043104774, 1.7974872667683415, 1.8024118708650345, 1.8073669904139968, 1.8123248870860977, 1.8172474217655565, 1.8220792773431032, 1.8267689877105693, 1.8312960210719296, 1.8356512552684077, 1.8397854872219856, 1.8436772975650555, 1.8472690520290909, 1.8505654125593505, 1.8535430483189004, 1.856171889737688, 1.8584358316982597, 1.86033760905777, 1.8618094369533704, 1.8627973820229227, 1.8632611521141704, 1.8631954794792065, 1.8625765451941452, 1.861442143889985, 1.8598350229365446, 1.857860782408918, 1.8556167776774044])
    testDriveHandlePowerCurve(rowingStatistics, [22.470289187611936, 37.8708741479941, 58.07778398620172, 83.11971771293102, 112.8168811282334, 146.77149659357286, 184.34365016725465, 224.91284796313397, 267.43276631576236, 310.5579871116697, 352.9268561921504, 393.22554280461, 430.85623971096675, 464.46399379986013, 494.46544516002473, 520.8791433358426, 543.8713236584875, 563.6706018171514, 580.870807772407, 596.3776493889085, 611.5074537415007, 627.833340231557, 646.2610621368958, 667.3757319182528, 691.6104322449836, 719.3710326030397, 750.8112680055044, 785.5662018504098, 823.0802685064141, 862.6803966756503, 903.3972151766252, 943.813481286873, 982.5035748382521, 1018.08386962057, 1050.2455141593211, 1079.0325061725457, 1104.2831973991326, 1125.7807289714215, 1143.4534752504196, 1157.3201328732575, 1167.2691665934037, 1173.381396447843, 1175.5675175525166, 1173.8005287946387, 1168.0613921140828, 1158.3996674990703, 1144.181074021544, 1126.1852371091195, 1104.048464125664, 1077.9196200204885, 1048.3298878953274, 1016.5280027274039, 983.8258044102581, 951.5534334512743, 920.8250462938845, 892.5201812371363, 867.3353454737328, 845.786832743064, 828.4144934830151, 814.0773925393045, 803.1016776462786, 794.9232518953901, 788.5406456329367, 782.2336361844601, 774.7644182686545, 764.9627327007616, 752.5711448839386, 737.1180110842346, 718.0195520865589, 695.3988482696719, 669.3589943917037, 640.4491619266132, 608.2562933349842, 572.822881235492, 534.1344338279605, 492.31743999759686, 446.8214077663283, 398.90983466793205, 349.14989698336024, 299.11633349286956, 250.5892517868962, 204.61945744888445, 162.28300737064518, 123.86729624526404, 90.534645355756, 62.68349470011122])
    testRecoveryDuration(rowingStatistics, 2.152899663935065) // Theoretical value: 2.2028271432940296, error: -2.27%
    testDragFactor(rowingStatistics, 120.00000000000054) // Theoretical value: 120, error: 4.5e-13%
  }, 60000)

  test('CurveFidelity_07: Test with the artificialStroke', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.noNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.878538750838393) // Theoretical value: 10.878538750838393, error: 0%
    testTotalLinearDistance(rowingStatistics, 43.24325369093709) // Theoretical value: 43.279900516098884, error: -0.085%
    testTotalWork(rowingStatistics, 1593.6065319695388) // Theoretical value: 1594.8052726033193, error: -0.075%
    testTotalCalories(rowingStatistics, 2.4242654025408554) // Theoretical value: 2.4254070602873132, error: -0.047%
    testTotalCaloriesPerMinute(rowingStatistics, 14.508603398692571) // Theoretical value: 15.348639228172075, error: -5.47%
    testTotalCaloriesPerHour(rowingStatistics, 870.5162039215543) // Theoretical value: 920.9183536903246, error: -5.47%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 532.184151675975) // Theoretical value: 531.6017575344398, error: 0.11%
    testStrokeCalories(rowingStatistics, 0.7516902792093074) // Theoretical value: 0.7509028283637807, error: 0.10%
    testCycleDistance(rowingStatistics, 11.690337226617716) // Theoretical value: 11.679372789786374, error: 0.094%
    testCycleStrokeRate(rowingStatistics, 20.420813334532266) // Theoretical value: 20.440246924647763, error: -0.095%
    testCycleDuration(rowingStatistics, 2.9381787599291176) // Theoretical value: 2.9353852828289133, error: 0.095%
    testCycleLinearVelocity(rowingStatistics, 3.9787699810274413) // Theoretical value: 3.9788210624707614, error: -0.0013%
    testCyclePace(rowingStatistics, 125.66697808222746) // Theoretical value: 125.66536472728706, error: 0.0013%
    testCyclePower(rowingStatistics, 176.36181269840367) // Theoretical value: 176.36859538921746, error: -0.0038%
    testDriveLastStartTime(rowingStatistics, 8.035683996336651) // Theoretical value: 8.073597708951855, error: -0.47%
    testDriveDuration(rowingStatistics, 0.7776341439143106) // Theoretical value: 0.7325581395348837, error: 6.15%
    testDriveLength(rowingStatistics, 1.2743347000511398) // Theoretical value: 1.2086116106115072, error: 5.44%
    testDriveDistance(rowingStatistics, 3.151626963915747) // Theoretical value: 2.989083590639109, error: 5.44%
    testDriveHandleForceCurve(rowingStatistics, [21.367772203931363, 33.481951860472435, 49.09645051842629, 68.71401056961054, 91.81972606883433, 118.1792564799683, 147.44551366457753, 179.05106386813517, 212.24560745992983, 246.1984918909963, 280.1509501515712, 313.1786519131338, 345.4995514598232, 376.5150275429777, 406.1285593481433, 433.9402276374105, 460.48638255256003, 485.7733971168044, 509.8096020584639, 532.6054820303968, 554.1730583105526, 574.5261851483093, 593.6791655896888, 611.6479552358537, 628.452644889352, 644.1227460167039, 658.667387605922, 672.1098345858134, 684.4629355915299, 695.7511341121856, 705.9543562347446, 715.01385774942, 722.9389495525306, 729.6628854629706, 734.9257672872418, 738.4229610940662, 739.9777146495516, 739.46880924932, 736.76818566449, 731.8585478740343, 724.7977080579695, 715.678829667573, 704.6778617780096, 692.028613097898, 677.9110767002096, 662.5925282543858, 646.4907277575198, 629.9796847283548, 613.2396870504074, 596.3771019074078, 579.5260706935185, 562.70579510969, 545.9124705119623, 529.1425326280222, 512.3924834358569, 495.6588404829873, 478.6137756951702, 461.84316522716176, 445.0835566628263, 428.33644188810837, 411.60303444531684, 394.5542355535283, 377.45636248919146, 360.3106991732676, 343.45374359291964, 326.62217379870543, 309.82116258680355, 292.7169938732993, 275.8561493704297, 258.9693848433411, 242.11583175138577, 225.29252530481577, 208.49270023625684, 191.98464169863442, 175.08606094540247, 158.39943158075175, 141.27143472004047, 124.21294739204464, 107.43504675384597, 91.44467387614324, 76.23107967966476, 61.82564999884109, 48.802591300409894, 37.29174864609136, 27.397645809299274])
    testDrivePeakHandleForce(rowingStatistics, 739.9777146495516) // Theoretical value: 759.5927221482012, error: -2.58%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.42857142857142855) // Theoretical value: 0.45, error: -4.76%
    testDriveAverageHandleForce(rowingStatistics, 422.30481951830495) // Theoretical value: 442.9016444865949, error: -4.65%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3851633204492546, 1.3832018007285953, 1.381339360837772, 1.379696916901363, 1.378364025627487, 1.3775542229449698, 1.377406703273361, 1.3780517096525482, 1.3795605139469795, 1.3819515697524793, 1.385201976522825, 1.3892636019485578, 1.3940324477724166, 1.3995270783184628, 1.4056491899322276, 1.4123586322828852, 1.4195566860260684, 1.4272683420874177, 1.435457174433988, 1.4440862190804729, 1.4531214982642902, 1.4625287577215427, 1.4722776751618007, 1.4823322838872364, 1.4926624137528461, 1.5032366659128342, 1.5140257325886668, 1.5249996281443376, 1.5361357451365858, 1.5474093532435063, 1.5587986689931814, 1.5702787406378793, 1.5818362617335253, 1.593445905816467, 1.6050869053411805, 1.616753011771923, 1.6284335303555741, 1.6400938411335528, 1.6516911731741224, 1.6631849430792267, 1.6745148575210071, 1.6856216867447638, 1.696448170416606, 1.7069490120051962, 1.7170905823986593, 1.7268404808091276, 1.736185728382643, 1.7451408002399151, 1.753726923952333, 1.7619558357705642, 1.7698327970942256, 1.777372875765317, 1.784583862981153, 1.791470624182495, 1.7980384344787013, 1.8042919172081406, 1.8102347896076296, 1.8159001265070571, 1.821232326544363, 1.8262628830112013, 1.830995416638142, 1.835433906277554, 1.8396103454820911, 1.8434973837450646, 1.8470966551845402, 1.8503797544582963, 1.8533777767899875, 1.856093420677739, 1.8585599737033511, 1.860778246942279, 1.8626606904676015, 1.8642690234969268, 1.865605878401379, 1.8666738670927923, 1.8675035497865191, 1.8680953989361564, 1.8683889418698785, 1.8683959816559994, 1.8681302893825769, 1.8675838634176092, 1.8667782490349796, 1.8656750661083832, 1.8642476974058302, 1.8625484776867265, 1.8606162589276187, 1.8584942858571243])
    testDriveHandlePowerCurve(rowingStatistics, [17.35488904544378, 29.555940990036287, 46.24993798254605, 67.73822141107308, 94.71292022573807, 126.48665139577305, 162.78090006337013, 203.18754218606924, 247.01177769267798, 293.31315040231857, 341.0346375843468, 389.2035180968827, 436.5812027165316, 483.5359778149057, 529.248043463097, 573.5991766119622, 616.0027514783602, 657.2376357796247, 697.3069080404877, 736.2090206875276, 773.9404760317848, 810.4940345336806, 845.862076189731, 880.0297934248321, 912.9839132293422, 944.7130585875718, 975.218412414964, 1004.4675211698334, 1032.451941565106, 1059.144348482841, 1084.5359418045714, 1108.5451174561197, 1131.0348478300093, 1151.9641093197374, 1171.1723427700756, 1188.1934476904396, 1202.472709430027, 1213.632892372811, 1221.3741050746808, 1225.38175293698, 1225.5080120188197, 1221.7347352054135, 1214.112041195452, 1202.8491799439078, 1188.2758143008061, 1170.6442896348233, 1150.3836912882377, 1128.2173459864434, 1104.8123346511181, 1080.5012453245797, 1055.4877543917355, 1030.0339188495134, 1004.1956815587317, 977.9861542970729, 951.418610982584, 924.5056163015225, 897.2588768188821, 869.1148158328798, 841.1237023052765, 812.8395793719326, 784.2820618762162, 755.4701653476625, 725.8260535780486, 695.8398167267532, 665.5286872701457, 635.5198537372494, 605.3542783253575, 575.0570214640942, 544.0320884356831, 513.3071220337556, 482.3720931822677, 451.3690452323022, 420.3070595685557, 389.18787501063184, 358.5319998766928, 327.0774648699618, 295.951746363951, 263.95098095370145, 232.04596935656318, 200.64395968299914, 170.7069281820814, 142.22242462087198, 115.25832565095826, 90.89719213374593, 69.38563385475959, 50.918368182520084])
    testRecoveryDuration(rowingStatistics, 2.1601394662780837) // Theoretical value: 2.2028271432940296, error: -1.94%
    testDragFactor(rowingStatistics, 119.99999999999928) // Theoretical value: 120, error: -6.0e-13%
  }, 60000)

  test('CurveFidelity_08: Test with the cleanSimulatorDrive', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.noNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.872345897019454) // Theoretical value: 10.872345897019454, error: 0%
    testTotalLinearDistance(rowingStatistics, 43.09666639029001) // Theoretical value: 43.13331321545164, error: -0.085%
    testTotalWork(rowingStatistics, 1574.365912656469) // Theoretical value: 1576.501619987966, error: -0.14%
    testTotalCalories(rowingStatistics, 2.4054249320434966) // Theoretical value: 2.4074589390258745, error: -0.084%
    testTotalCaloriesPerMinute(rowingStatistics, 14.404511575856578) // Theoretical value: 15.229867425289282, error: -5.42%
    testTotalCaloriesPerHour(rowingStatistics, 864.2706945513946) // Theoretical value: 913.7920455173569, error: -5.42%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 525.8302883709771) // Theoretical value: 525.5005399959887, error: 0.063%
    testStrokeCalories(rowingStatistics, 0.7449679399990018) // Theoretical value: 0.7450921449938273, error: -0.017%
    testCycleDistance(rowingStatistics, 11.617043576294147) // Theoretical value: 11.637665430710003, error: -0.18%
    testCycleStrokeRate(rowingStatistics, 20.47693323445199) // Theoretical value: 20.440246924647763, error: 0.18%
    testCycleDuration(rowingStatistics, 2.930126270033997) // Theoretical value: 2.9353852828289133, error: -0.18%
    testCycleLinearVelocity(rowingStatistics, 3.964690696560113) // Theoretical value: 3.964612583835829, error: 0.0020%
    testCyclePace(rowingStatistics, 126.1132426884688) // Theoretical value: 126.11572743287861, error: -0.0020%
    testCyclePower(rowingStatistics, 174.49623248325307) // Theoretical value: 174.48588343261864, error: 0.0059%
    testDriveLastStartTime(rowingStatistics, 8.038637655846125) // Theoretical value: 8.073597708951855, error: -0.43%
    testDriveDuration(rowingStatistics, 0.7779888965960531) // Theoretical value: 0.7325581395348837, error: 6.20%
    testDriveLength(rowingStatistics, 1.2595168547017075) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveDistance(rowingStatistics, 3.11498013875395) // Theoretical value: 2.9473762315627403, error: 5.69%
    testDriveHandleForceCurve(rowingStatistics, [21.446158777344472, 33.365080640680056, 48.382493773815895, 66.50048778835483, 87.5898864675299, 111.40933029875637, 137.60716309079854, 165.63368854768223, 194.79543043417735, 224.3732176799266, 253.6928208684133, 282.0846794338489, 309.87415737663804, 336.0372608375817, 361.1164895632746, 385.0894764470377, 407.95943950427625, 429.7302148368582, 450.4085832672318, 470.00165822042493, 488.5188092711177, 505.9705052162427, 522.3672465492974, 537.7217015945324, 552.0459699691559, 565.367499323556, 577.6948073531408, 589.045042095676, 599.4291511719968, 608.8687879915699, 617.3712244884609, 624.9249075165819, 631.5546107122975, 637.2972919055361, 642.1825557662598, 646.2077815344167, 649.3867139433205, 651.7226567325876, 653.2288997764774, 653.9207273971749, 653.8134323418926, 652.8860100491805, 651.2373081100353, 648.8574830676293, 645.7385438496312, 641.867074771254, 637.1781563666726, 631.6761215691328, 625.5821274424393, 618.7859755627316, 611.3044391475541, 602.937416798594, 593.8419061889874, 584.0454631789964, 573.7183676496958, 562.741132156287, 551.1241614913145, 538.8751685775213, 526.054343013627, 512.6642674877153, 498.49791640085357, 483.7021491645037, 468.2715011510483, 452.3708561790033, 435.79919203007745, 418.1857562018625, 399.98755019962414, 381.1450099117876, 361.6623048244707, 341.5424984292979, 320.37209505835995, 298.48026466752714, 276.30097745203585, 253.51087579777243, 230.11112556251496, 206.12189924406493, 181.63593064433485, 157.49624150610478, 133.56688082939658, 110.72120541212571, 89.50573912143425, 70.27922800790378, 53.63930680292503, 39.359122987905614])
    testDrivePeakHandleForce(rowingStatistics, 653.9207273971749) // Theoretical value: 659.2587883639692, error: -0.81%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.46987951807228917) // Theoretical value: 0.45569620253164556, error: 3.11%
    testDriveAverageHandleForce(rowingStatistics, 422.1323706496651) // Theoretical value: 443.3153946513404, error: -4.78%
    testDriveHandleVelocityCurve(rowingStatistics, [1.384685705490938, 1.3827714275124015, 1.3809082540368873, 1.3792814170854808, 1.3780207136677116, 1.377257653510243, 1.3771134964984593, 1.3776860355543987, 1.3790268501998466, 1.3811336054504522, 1.3839783892757378, 1.3875076824214687, 1.3916350451249138, 1.3963962495875433, 1.4016333188023022, 1.4073843930945424, 1.413613816790658, 1.4202952698420874, 1.4273914529021492, 1.4348765527101448, 1.4427159273942922, 1.450883423929426, 1.4593530594243354, 1.4680916961330297, 1.4770775412965327, 1.4862791944343827, 1.4956742082222068, 1.5052386642679698, 1.5149509490656405, 1.52478437091874, 1.5347218473687465, 1.5447391868028326, 1.5548224901024446, 1.5649508529142468, 1.5751032997516112, 1.5852610306792076, 1.5954091207473589, 1.6055318151574822, 1.6156113004928017, 1.6256362881914708, 1.6355925377864702, 1.6454672196054618, 1.6552500621239032, 1.664920869706642, 1.6744741229015454, 1.6838980851902443, 1.6931800178677865, 1.7023144268992247, 1.711294938678705, 1.7200913404646982, 1.7287063971246657, 1.737132526607749, 1.7453799940844796, 1.753422174496513, 1.7612525312528802, 1.7688312791673557, 1.7761769978307036, 1.7832818774631667, 1.7901395883051274, 1.7967503875088253, 1.803109999956869, 1.809190251439799, 1.8149988440496798, 1.8205289068996324, 1.8257913730080553, 1.8307605761958237, 1.8354606260839867, 1.8397941268597333, 1.8438060579357238, 1.8474896038353985, 1.850837185008255, 1.8538786513279395, 1.8565714564988856, 1.8588644822906233, 1.8607860936974008, 1.862330777176028, 1.8634945284493896, 1.864274090017007, 1.8646604651755625, 1.8645582672350915, 1.8639995990194829, 1.86298706733895, 1.8615607070009412, 1.8598169590182636, 1.8577855742808926])
    testDriveHandlePowerCurve(rowingStatistics, [17.961650677411242, 29.655135587206235, 46.07411525332144, 66.73307457447824, 91.63904964135966, 120.63384150749881, 153.42329239027214, 189.5794669824498, 228.4133038048926, 269.0385151608281, 310.5276844012793, 352.00073793009693, 392.55892559297115, 432.70711120483753, 471.00102114901455, 508.22971150044094, 544.3678046062132, 579.4228622153528, 613.3932357119357, 646.2807152695458, 678.0788782163355, 708.7838426492054, 738.3896047658004, 766.8830169908986, 794.2566488930397, 820.4944395365045, 845.6055869053286, 869.5685601747838, 892.3743455652544, 914.0002011801473, 934.4442311115919, 953.6775232717741, 971.6473008319717, 988.3519266961351, 1003.8090674031756, 1018.0269802382288, 1030.965788557925, 1042.611029576572, 1052.9304890043595, 1061.912603972031, 1069.5478620347199, 1075.8285706563179, 1080.6896086937334, 1084.2585854039723, 1086.4950648477732, 1087.3578975219307, 1086.7965051299357, 1084.6775680880369, 1080.984149725451, 1076.058400163223, 1069.699274406321, 1061.9168249029237, 1052.3549049652413, 1041.2555664570486, 1028.6515503907683, 1014.8109941316187, 999.5278546692051, 982.8097294195447, 964.6617724252202, 945.188344660435, 924.3900673276625, 901.8775707154762, 877.9188415979199, 852.501804122768, 825.9348066118919, 797.843979906659, 767.5634898976759, 735.8947456742811, 702.7574782273255, 668.1673482623585, 632.1395563535681, 593.9309875098987, 554.1499397099637, 513.6060734077718, 471.72951228554393, 428.54303130568906, 384.10703143491133, 338.6191593163595, 293.67701495017604, 249.04323187925567, 206.3842824911561, 166.74803443584594, 130.82904937787373, 99.75929246206368, 73.12081090327852])
    testRecoveryDuration(rowingStatistics, 2.152899663935065) // Theoretical value: 2.2028271432940296, error: -2.27%
    testDragFactor(rowingStatistics, 120.00000000000104) // Theoretical value: 120, error: 8.6e-13%
  }, 60000)
})

describe('Test of Curve fidelity with random noisy data', () => {
  test('Noisy_CurveFidelity_01: Test with the Pyramid', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.randomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.87238974367349) // Theoretical value: 10.872345897019454, error: 0.00040%
    testTotalLinearDistance(rowingStatistics, 43.097359273145855) // Theoretical value: 43.13331321545164, error: -0.083%
    testTotalWork(rowingStatistics, 1576.972609178598) // Theoretical value: 1578.3440909192273, error: -0.087%
    testTotalCalories(rowingStatistics, 2.407911154047646) // Theoretical value: 2.409213673246123, error: -0.054%
    testTotalCaloriesPerMinute(rowingStatistics, 14.389924280944449) // Theoretical value: 15.241823158872288, error: -5.59%
    testTotalCaloriesPerHour(rowingStatistics, 863.3954568566669) // Theoretical value: 914.5093895323373, error: -5.59%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 525.7919125078929) // Theoretical value: 526.1146969730758, error: -0.061%
    testStrokeCalories(rowingStatistics, 0.7461570315946552) // Theoretical value: 0.7456770564005768, error: 0.064%
    testCycleDistance(rowingStatistics, 11.690294435190264) // Theoretical value: 11.637665430710003, error: 0.45%
    testCycleStrokeRate(rowingStatistics, 20.374663226881683) // Theoretical value: 20.440246924647763, error: -0.32%
    testCycleDuration(rowingStatistics, 2.9448339504742296) // Theoretical value: 2.9353852828289133, error: 0.32%
    testCycleLinearVelocity(rowingStatistics, 3.969748608920404) // Theoretical value: 3.964612583835829, error: 0.13%
    testCyclePace(rowingStatistics, 125.95256003779491) // Theoretical value: 126.11572743287861, error: -0.13%
    testCyclePower(rowingStatistics, 175.16504696511475) // Theoretical value: 174.48588343261864, error: 0.39%
    testDriveLastStartTime(rowingStatistics, 8.02802061803946) // Theoretical value: 8.073597708951855, error: -0.56%
    testDriveDuration(rowingStatistics, 0.8206092377711318) // Theoretical value: 0.7325581395348837, error: 12.02%
    testDriveLength(rowingStatistics, 1.333606081448866) // Theoretical value: 1.191747579580222, error: 11.90%
    testDriveDistance(rowingStatistics, 3.298206019412877) // Theoretical value: 2.9473762315627394, error: 11.90%
    testDriveHandleForceCurve(rowingStatistics, [19.0759020230062, 24.410895019863137, 30.87160741184161, 38.55619317706418, 48.14854098530705, 60.20197428091758, 75.69367277699644, 95.01265223843764, 117.13861991858329, 140.7690547313863, 165.48856297893622, 189.90040976335257, 214.0593303262631, 237.84632596269068, 262.51889839453827, 288.6226263306849, 315.46093049761566, 342.2548760349697, 368.04048934505823, 392.36449603567104, 416.2306963126106, 439.7226963708434, 463.3259192357712, 487.7117555399292, 513.3538284267352, 540.1848280614527, 566.2898152863179, 591.3569988100644, 615.8358083501109, 639.4760420775729, 662.6727288463237, 685.2072497837027, 707.4980401181506, 730.0587524446061, 751.6015478636393, 770.8963889481242, 786.9166063114361, 798.7468754034971, 806.5448958774854, 810.5520757791749, 810.5883086746622, 807.269190959428, 800.3492646579975, 790.5698496148052, 777.6379750654493, 761.2514292061921, 742.1726061290016, 722.0269859580335, 701.3390582894021, 681.8323180083339, 664.2661655058401, 647.065559535995, 630.2389110966055, 613.1460506006339, 596.1306292464676, 577.529918707884, 557.1340942718836, 535.6241079580481, 514.14045133699, 492.0767486337746, 469.6859069762095, 446.42425454522527, 422.95353649748824, 401.02646056381786, 380.30890251235905, 359.93613139793223, 339.6906706255578, 320.1383700793532, 301.8312049120285, 284.3677440114239, 266.7799190139378, 249.1969191049787, 231.80309172690968, 214.38930029572322, 196.77194338243663, 177.9070474568234, 157.68679497474315, 137.80432733250387, 118.04787416060236, 99.2400644264425, 80.71799431113202, 63.2863513824815, 47.61428477554652, 33.34576668491918, 21.00188247529908])
    testDrivePeakHandleForce(rowingStatistics, 810.5883086746622) // Theoretical value: 874.6564215333194, error: -7.32%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.47619047619047616) // Theoretical value: 0.44871794871794873, error: 6.12%
    testDriveAverageHandleForce(rowingStatistics, 417.1172467666361) // Theoretical value: 449.27406682991557, error: -7.16%
    testDriveHandleVelocityCurve(rowingStatistics, [1.387097366090298, 1.3856258914237436, 1.3840075530090177, 1.3823543115788945, 1.3807879730268575, 1.3794495087902994, 1.3783592371189026, 1.3776024952285726, 1.3771571908515867, 1.3772571096854997, 1.3779120001083591, 1.379259746629404, 1.3812775598400266, 1.3839082625546497, 1.3871507685028701, 1.3909031779563075, 1.395138670159051, 1.399893416498183, 1.4050878457066174, 1.4107117323608833, 1.4167389640940289, 1.4232613211416438, 1.4304375633271638, 1.4381427148003019, 1.4463549798553967, 1.4549432970665799, 1.463842924331473, 1.47305854650883, 1.482604308258676, 1.4925894769151615, 1.5030909975635287, 1.5141012139587695, 1.5256657070006385, 1.537596396907113, 1.5498139164204314, 1.5623616614166582, 1.575104456034629, 1.5879810366014409, 1.6010049625327163, 1.61428917274818, 1.6277279658095822, 1.6412379707462044, 1.654627781959496, 1.6677551744855141, 1.6804844156872931, 1.6925933414940253, 1.7040913147814554, 1.715039577285463, 1.7253941377481397, 1.7352027342510903, 1.7445706006685582, 1.7535376881187204, 1.7622297814127876, 1.7706518876915158, 1.7787808004773586, 1.7865675284744587, 1.7941101688334464, 1.8014064341289384, 1.8083646655056183, 1.8149546573539939, 1.8210899658492197, 1.8267369603734447, 1.831852361165413, 1.8364220686442225, 1.8405057944375625, 1.8441733120318964, 1.8475709535353162, 1.8506310099522532, 1.8535223024309913, 1.8561811367002596, 1.858615194353164, 1.8607667495687035, 1.8626151039917083, 1.8641118791573619, 1.8653085690073024, 1.8661859721721255, 1.8667589316306066, 1.8671014732002387, 1.8672000614245432, 1.8670203553591485, 1.8665071186662243, 1.8655971977223347, 1.86423943616479, 1.8624618792535979, 1.8603429690989282, 1.8578997779169881, 1.855201321014271, 1.852343550842763, 1.849566879464369, 1.8469757420502193])
    testDriveHandlePowerCurve(rowingStatistics, [20.58527625881189, 26.43206374533996, 33.7848630832008, 42.675499611130206, 53.23792782459041, 66.41848121115142, 82.97994734289735, 104.27579249060538, 130.8473572520455, 161.32999710161633, 193.96736975828756, 228.25171344439178, 262.30517461054484, 296.2384759154306, 329.92871384473057, 365.1383700505523, 402.66858707680444, 441.6116797660031, 480.89816645056095, 519.1990363029144, 555.8780696608522, 592.4050507335926, 628.9958623363596, 666.3287953270774, 705.4043263591944, 746.9007116929455, 790.7457383889707, 834.1780522084172, 876.7484341547222, 919.1900470509178, 961.1906820043561, 1003.3535832035892, 1045.3972031832159, 1087.8464373045124, 1131.455214343189, 1174.2734430435673, 1214.242337373195, 1249.6086482093224, 1278.7977113285, 1301.9966927503328, 1319.3582814907707, 1330.3683108398006, 1335.7300308814351, 1334.7866275290517, 1328.540311789927, 1316.2248586886762, 1297.2419488752419, 1272.8553926883333, 1245.7811288679493, 1216.9654515808554, 1189.5046165830347, 1164.8157561565984, 1140.2781995408595, 1115.93371762985, 1090.6524226969266, 1065.0276249407855, 1036.1522999593685, 1003.6249420939696, 968.6037108243006, 933.1416066881546, 896.1160293646757, 857.9926060399654, 817.7833247701802, 776.7212084351071, 738.0915243904934, 701.3555283414328, 665.0075414986906, 628.6420888511342, 593.3836088059875, 560.2533890252181, 528.5302098035634, 496.4152027537669, 464.1579453931332, 432.10689691353593, 399.9021989450923, 367.21304045735087, 332.10956984005526, 294.4172472015669, 257.3082484598191, 220.39778396471988, 185.23228670884967, 150.58726399261525, 117.9809120182041, 88.67979030238035, 62.034562601502664, 39.01939278669685, 22.043763365148298, 11.296858123950944, 5.995519299859324, 6.070313876719878])
    testRecoveryDuration(rowingStatistics, 2.150281554253474) // Theoretical value: 2.2028271432940296, error: -2.39%
    testDragFactor(rowingStatistics, 119.99910004433193) // Theoretical value: 120, error: -0.00075%
  }, 60000)

  test('Noisy_CurveFidelity_02: Test with the Parabola', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.randomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.872385780099659) // Theoretical value: 10.872345897019454, error: 0.00037%
    testTotalLinearDistance(rowingStatistics, 43.09686130532823) // Theoretical value: 43.13331321545164, error: -0.085%
    testTotalWork(rowingStatistics, 1573.8484450457192) // Theoretical value: 1576.501619987966, error: -0.17%
    testTotalCalories(rowingStatistics, 2.404935429337561) // Theoretical value: 2.4074589390258745, error: -0.10%
    testTotalCaloriesPerMinute(rowingStatistics, 14.390063693435312) // Theoretical value: 15.229867425289282, error: -5.51%
    testTotalCaloriesPerHour(rowingStatistics, 863.4038216061188) // Theoretical value: 913.7920455173569, error: -5.51%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 523.7399947094989) // Theoretical value: 525.5005399959887, error: -0.34%
    testStrokeCalories(rowingStatistics, 0.7443157210420009) // Theoretical value: 0.7450921449938273, error: -0.10%
    testCycleDistance(rowingStatistics, 11.69016003749323) // Theoretical value: 11.637665430710003, error: 0.45%
    testCycleStrokeRate(rowingStatistics, 20.36529423112838) // Theoretical value: 20.440246924647763, error: -0.37%
    testCycleDuration(rowingStatistics, 2.9461887129668822) // Theoretical value: 2.9353852828289133, error: 0.37%
    testCycleLinearVelocity(rowingStatistics, 3.9678655345076184) // Theoretical value: 3.964612583835829, error: 0.082%
    testCyclePace(rowingStatistics, 126.01233475570541) // Theoretical value: 126.11572743287861, error: -0.082%
    testCyclePower(rowingStatistics, 174.9159141097879) // Theoretical value: 174.48588343261864, error: 0.25%
    testDriveLastStartTime(rowingStatistics, 8.028018280531532) // Theoretical value: 8.073597708951855, error: -0.56%
    testDriveDuration(rowingStatistics, 0.8206081384751922) // Theoretical value: 0.7325581395348837, error: 12.02%
    testDriveLength(rowingStatistics, 1.333606081448866) // Theoretical value: 1.1917475795802224, error: 11.90%
    testDriveDistance(rowingStatistics, 3.2981529384944377) // Theoretical value: 2.9473762315627403, error: 11.90%
    testDriveHandleForceCurve(rowingStatistics, [23.14124929900671, 31.324344508044142, 41.21817884889455, 53.2495651088421, 67.5794274516869, 84.89547855094843, 106.106069209929, 131.5241785622681, 159.51102105909223, 188.95229842965443, 218.94186261217908, 247.90605606216388, 275.73858456692, 301.6428458441308, 327.61689968284435, 353.8590722170279, 380.125764572774, 404.9153952021357, 427.4259916142912, 447.4328129446953, 465.9591773604996, 483.10731383289703, 499.6747804640005, 516.1011714055358, 532.6890797875955, 549.2822918233104, 564.1534649968352, 577.1036935671008, 588.6313314672307, 598.3804086716083, 607.0510496180422, 614.5147299825173, 621.3239515103985, 628.3584820420315, 634.8697351036076, 640.2891152441722, 644.3358252536049, 647.162452328899, 649.2561285973061, 650.729490417034, 651.4432496734722, 652.039271520182, 651.9200959757231, 651.3150052004771, 649.9736126747164, 646.6083532015006, 641.3939573778421, 635.4246271982815, 629.2642604764602, 622.9710619954783, 617.6957563457751, 612.2160144658496, 606.4951246276557, 600.3120014687137, 593.5450894583776, 584.3631220300567, 572.7825383743993, 559.5756623114445, 545.5357153373461, 530.3780143699211, 513.9714893430262, 496.3535165297826, 477.5231857485633, 459.42319862686816, 441.83900850116095, 423.85622775538474, 405.3005291062468, 386.99339558273954, 369.2501560833154, 351.6499477863339, 333.4215569693071, 314.52716719138795, 295.209825777588, 275.16417490205487, 254.43228035604807, 231.65550389016408, 207.0449690321984, 182.2340411818837, 157.5666372399324, 133.48215038994402, 109.69726088127418, 87.27626138840085, 66.94396106646559, 48.3496416399445, 32.17960999356705, 19.866486259393564])
    testDrivePeakHandleForce(rowingStatistics, 652.039271520182) // Theoretical value: 659.2587883639692, error: -1.10%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.4823529411764706) // Theoretical value: 0.45569620253164556, error: 5.85%
    testDriveAverageHandleForce(rowingStatistics, 410.6575056642836) // Theoretical value: 443.3153946513404, error: -7.37%
    testDriveHandleVelocityCurve(rowingStatistics, [1.386963976023958, 1.3854657681405447, 1.3837667874274848, 1.3821010259937567, 1.3805730847299866, 1.3794411174422974, 1.378713522578874, 1.37848750499078, 1.378750559537018, 1.3797520909361096, 1.3815151418301903, 1.3841291686316897, 1.3875183737952372, 1.391633172534389, 1.396362247450579, 1.4016368476571837, 1.40738815760569, 1.4136403800498003, 1.4203209819142872, 1.4273698548108271, 1.4346855087374681, 1.4423829729957054, 1.4505683579531197, 1.4591131793865502, 1.4679531439698115, 1.4770240133484414, 1.4862356538165136, 1.495534461700917, 1.5049043436400895, 1.51445618191582, 1.5243152513435099, 1.534402638608581, 1.5446633979669107, 1.5550168264076865, 1.5653101811865449, 1.575543183306644, 1.5856287485972997, 1.5955817785221205, 1.6053959810421343, 1.6152277274357012, 1.625108125022638, 1.635076873976814, 1.6451434101222855, 1.655163697414114, 1.6650658497274329, 1.674732762844049, 1.6841819103330375, 1.6934445356164554, 1.7024795224959757, 1.711276379036863, 1.7199087746276394, 1.7282989818657752, 1.7366071166582178, 1.7448441102714098, 1.7529884270503238, 1.760934614376672, 1.7688105043020106, 1.7765697492726495, 1.7841666808310173, 1.7915161194261038, 1.7985148458539282, 1.8050749289106636, 1.8112244357006515, 1.8168688052560937, 1.822066926059833, 1.8268761566309737, 1.8314441608138885, 1.8357023894064166, 1.8398233432669024, 1.8437065284407868, 1.847364657999811, 1.8507492756830735, 1.8537786681081978, 1.8564136899539627, 1.858730779498376, 1.860656353236504, 1.8622358586824797, 1.8635037991333494, 1.8644349075843842, 1.864960037790954, 1.8650670494546462, 1.864665838592128, 1.8637130378327322, 1.8622236542904211, 1.8602882809505137, 1.8579379339562465, 1.8552979994071586, 1.8524487317268774, 1.849659362171138, 1.8470420450144736])
    testDriveHandlePowerCurve(rowingStatistics, [23.986388996659223, 32.06140873578017, 43.34558756816802, 56.96768727665132, 73.5149163628444, 93.22184092006565, 117.04654428399736, 146.2658906095741, 181.33903478537383, 220.08566483363632, 261.0404613641845, 303.04381827606903, 343.97420776136454, 383.72696123100474, 421.20268215029904, 459.1999185106817, 498.0170676995817, 537.3611302973771, 575.1098317057091, 610.0949755928647, 641.9253728653966, 672.0915835358707, 700.7801829417278, 729.0820575821042, 757.6123371712588, 786.7945624947623, 816.3629261178507, 843.7109485907489, 868.4858551798691, 891.4563588098877, 912.1203830432947, 931.4607323040325, 949.2184109155137, 966.1691992487831, 983.5759293753147, 1000.2646834301838, 1015.260828545089, 1028.090502023665, 1038.9520000501864, 1048.6965011179282, 1057.505782068563, 1065.1597922493982, 1072.6981106823628, 1079.034476473742, 1084.4823725743597, 1088.5321041304555, 1089.0060915322028, 1086.1650922989204, 1081.7974158947136, 1076.8450651254661, 1071.4533958651223, 1067.562946795213, 1063.178687653525, 1058.23944611489, 1052.3399911940721, 1045.1940932205553, 1033.627628573482, 1017.5881305875585, 998.3762521000281, 977.336027749506, 953.892732758831, 927.7570495879708, 899.0076178846895, 867.5969799730759, 837.0998152826338, 807.185149700241, 776.2690133472009, 744.0111497080221, 711.9994828832469, 680.788923398588, 649.6256855279521, 617.0797050580678, 583.0637530798956, 548.0315619824386, 511.45612130572397, 473.4110389129321, 431.39718620542226, 385.8290863829484, 339.7635077296742, 293.8554817415778, 248.95316038263425, 204.54873495244055, 162.65790624286015, 124.66462780986923, 89.94427173094573, 59.78771810696575, 36.85825221230268, 21.106629009894768, 12.344205263392125, 9.767823965820126])
    testRecoveryDuration(rowingStatistics, 2.1423120887768716) // Theoretical value: 2.2028271432940296, error: -2.75%
    testDragFactor(rowingStatistics, 119.99330638569499) // Theoretical value: 120, error: -0.0056%
  }, 60000)

  test('Noisy_CurveFidelity_03: Test with the dromedaryLeft', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.randomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.870621679781888) // Theoretical value: 10.870586506158714, error: 0.00032%
    testTotalLinearDistance(rowingStatistics, 43.09751811694713) // Theoretical value: 43.13331321545164, error: -0.083%
    testTotalWork(rowingStatistics, 1573.1502115479482) // Theoretical value: 1575.72003995195, error: -0.16%
    testTotalCalories(rowingStatistics, 2.4041234366941557) // Theoretical value: 2.4065679611817496, error: -0.10%
    testTotalCaloriesPerMinute(rowingStatistics, 14.399582548857218) // Theoretical value: 15.2247957780107, error: -5.42%
    testTotalCaloriesPerHour(rowingStatistics, 863.9749529314331) // Theoretical value: 913.487746680642, error: -5.42%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 523.0976480999955) // Theoretical value: 525.2400133173167, error: -0.41%
    testStrokeCalories(rowingStatistics, 0.7432164194539204) // Theoretical value: 0.744844024347473, error: -0.22%
    testCycleDistance(rowingStatistics, 11.672121260368998) // Theoretical value: 11.639699148683542, error: 0.28%
    testCycleStrokeRate(rowingStatistics, 20.405815916153326) // Theoretical value: 20.440246924647763, error: -0.17%
    testCycleDuration(rowingStatistics, 2.940338198018525) // Theoretical value: 2.9353852828289133, error: 0.17%
    testCycleLinearVelocity(rowingStatistics, 3.969642336783142) // Theoretical value: 3.9653054121283993, error: 0.11%
    testCyclePace(rowingStatistics, 125.95593194050382) // Theoretical value: 126.09369217076832, error: -0.11%
    testCyclePower(rowingStatistics, 175.1508716438338) // Theoretical value: 174.57737526017073, error: 0.33%
    testDriveLastStartTime(rowingStatistics, 8.016172908673068) // Theoretical value: 8.073597708951855, error: -0.71%
    testDriveDuration(rowingStatistics, 0.8311127486935082) // Theoretical value: 0.7325581395348837, error: 13.45%
    testDriveLength(rowingStatistics, 1.3484239267982983) // Theoretical value: 1.1925698968828315, error: 13.07%
    testDriveDistance(rowingStatistics, 3.334891230851403) // Theoretical value: 2.9494099495362787, error: 13.07%
    testDriveHandleForceCurve(rowingStatistics, [18.34453099566108, 25.16650715791742, 34.823691222174205, 46.77315906908497, 61.39752947621445, 78.88039570707599, 99.64493780435066, 124.8141055413337, 154.53955314631776, 187.08735281092672, 221.02570579060853, 255.40383027874083, 288.4473608620159, 319.7908140360503, 348.67090517024053, 377.00140690974774, 404.9348787135217, 432.194391054421, 457.45516225511415, 479.71797711099896, 498.7746805950954, 515.750140137332, 530.9797583732726, 545.0970967384968, 558.6531032166579, 571.8060099141035, 583.9710618968759, 594.0747437661715, 602.0851953578773, 608.017628021332, 611.571713687787, 613.3434999431084, 613.4999379736013, 612.463995415906, 610.9689957193672, 608.6738889864434, 605.2147619323011, 600.2708674787468, 593.8616396810606, 585.7360209521534, 576.3163029367329, 565.8299826945716, 555.2868682766419, 543.7100310373593, 531.4993394684808, 518.9968403212649, 505.47357334758186, 491.2752952691704, 477.99658293638663, 466.95294788832297, 459.06425407307574, 455.8479275888457, 456.1108933936694, 459.95852349926975, 466.85339317443476, 475.5566816641071, 484.36805898301344, 491.7556850784265, 498.0819170731988, 503.9250469594855, 508.17026385254854, 510.2662992875148, 509.910852537092, 506.41023860376293, 501.75844101971444, 495.7917437664302, 487.5188519739365, 477.9151779139524, 466.9180016431377, 455.49207034939866, 442.67611437864105, 427.71511667188497, 410.47301013666083, 391.4660741687624, 370.83657060624864, 348.09485229438025, 321.6640703171457, 291.8396844565366, 260.4024281452829, 228.08478436877022, 196.06550844449077, 163.97115851329565, 133.3209986023505, 104.73470914319262, 78.42046067209805, 55.197694484115125, 36.298053476927606, 22.676665580490113])
    testDrivePeakHandleForce(rowingStatistics, 613.4999379736013) // Theoretical value: 625.8419774650974, error: -1.97%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.367816091954023) // Theoretical value: 0.34177215189873417, error: 7.62%
    testDriveAverageHandleForce(rowingStatistics, 400.7940792724208) // Theoretical value: 443.107349143589, error: -9.55%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3885122069378528, 1.3871082970974569, 1.3855706617556098, 1.3838255927755132, 1.3821230543155167, 1.3806051618001278, 1.3795332293331488, 1.3789818952408524, 1.3790350170353614, 1.3796967328772647, 1.3812146375228154, 1.3836294262296014, 1.3870473489699564, 1.3913476379164276, 1.3964565102531032, 1.4022399598491841, 1.4086027295719417, 1.4154787489452505, 1.422878499648457, 1.4307326504151228, 1.438900811360318, 1.4473083262089812, 1.4560340493334718, 1.465187061097751, 1.474643491471491, 1.4842939168160174, 1.494118439303088, 1.5040311257405232, 1.5139057426067544, 1.5237169575935627, 1.5336277075945104, 1.5437393589712747, 1.5539639319829865, 1.5642140151837818, 1.5743871053260732, 1.5843466279062173, 1.59407862871763, 1.6034522800733109, 1.612525681399583, 1.6213761497352879, 1.6300740509712908, 1.6386327050980556, 1.6471234273005424, 1.655512168134555, 1.6636780992981628, 1.6715015901552226, 1.6788548156663672, 1.6857421430336443, 1.6922055663982114, 1.6981720389933352, 1.7037350840684518, 1.7090467491735009, 1.71414899770455, 1.7192178391955064, 1.7243977554606962, 1.7297109291685624, 1.7353155935399143, 1.7412644293293902, 1.747624239450803, 1.754319886948677, 1.7612209047521685, 1.7681570797653414, 1.7750107588221797, 1.7817463958361257, 1.7882319256710657, 1.794439739352817, 1.8003946976544922, 1.806205648428083, 1.8119106969951966, 1.817594763864455, 1.8231860254317331, 1.8286477097452347, 1.8338352351031368, 1.8386808732228122, 1.8431186929550378, 1.8471600716028893, 1.8508302075093817, 1.8540953214456417, 1.8569797476378216, 1.8594241284448265, 1.8613380183117896, 1.862609052817074, 1.8631901863391878, 1.8630358350833118, 1.8621307258698945, 1.860599088981616, 1.8584799971386066, 1.8558844803825956, 1.8530308175801296, 1.8502247353777397, 1.8475751749724658])
    testDriveHandlePowerCurve(rowingStatistics, [17.907484221963628, 25.445851150442955, 34.86997397687293, 48.18991514815665, 64.64626147254923, 84.76574611663717, 108.8181270208592, 137.40856518460032, 172.12302216144653, 213.21771657628705, 258.40779019784725, 305.81767048505236, 354.2572057049001, 401.33055419859323, 446.57396417978185, 488.92027606649674, 531.0452108255329, 573.1767155257124, 614.960106699993, 654.4960367393395, 690.2665864891469, 721.8807481275066, 750.9497649884651, 777.9846716733293, 803.8238859254301, 829.2054027148761, 854.3459031169863, 878.310653624647, 899.3731661252433, 917.4074220828307, 932.4726810394072, 944.1073252533482, 953.1136768277994, 959.645201292688, 964.2554168592894, 967.9866681232274, 970.2740382917368, 970.4329899543743, 967.9521896054849, 962.8730988215631, 954.7930884732814, 944.3707424733291, 931.9918203652894, 919.2841672373106, 904.5584710055789, 888.4019910880162, 871.3203446889842, 852.0981047818266, 831.3387892884149, 811.7204318769304, 795.5641199265233, 784.5622710853482, 781.3912681821162, 784.1539845737963, 793.1514455271566, 807.5214164932478, 825.240925303822, 843.4128718104413, 859.4041551307937, 873.7950124510343, 887.523327133264, 898.5248497571052, 905.7281710997171, 908.5318237056898, 905.5789561579508, 900.3752861214922, 892.6208266179556, 880.5593041504985, 865.9396231186528, 848.6677149406221, 830.4467773559915, 809.4986627174216, 784.3590515391518, 754.7288727124718, 721.5184389581693, 684.9945063140082, 644.2644677049553, 596.3958478521816, 541.9403835928008, 484.19855799895925, 424.54288054403855, 365.193390973891, 305.5094533846398, 248.3817979652711, 195.02971996058554, 145.90903768402424, 102.58381108689596, 67.36499411592746, 42.02056016060678, 25.9288496538622, 18.207323234829094])
    testRecoveryDuration(rowingStatistics, 2.1313575279477357) // Theoretical value: 2.2028271432940296, error: -3.24%
    testDragFactor(rowingStatistics, 120.0032537797991) // Theoretical value: 120, error: 0.0027%
  }, 60000)

  test('Noisy_CurveFidelity_04: Test with the dromedaryRight', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.randomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.874142902392949) // Theoretical value: 10.87410565563565, error: 0.00034%
    testTotalLinearDistance(rowingStatistics, 43.0954667116091) // Theoretical value: 43.13331321545164, error: -0.088%
    testTotalWork(rowingStatistics, 1572.9709408836238) // Theoretical value: 1574.0746997527913, error: -0.070%
    testTotalCalories(rowingStatistics, 2.4042461379457207) // Theoretical value: 2.4052942329722957, error: -0.044%
    testTotalCaloriesPerMinute(rowingStatistics, 14.39385459948316) // Theoretical value: 15.214119219297727, error: -5.39%
    testTotalCaloriesPerHour(rowingStatistics, 863.6312759689896) // Theoretical value: 912.8471531578637, error: -5.39%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 523.2949696345627) // Theoretical value: 524.6915665842638, error: -0.27%
    testStrokeCalories(rowingStatistics, 0.7439366525359171) // Theoretical value: 0.7443216941255179, error: -0.052%
    testCycleDistance(rowingStatistics, 11.69001202740267) // Theoretical value: 11.635631712736465, error: 0.47%
    testCycleStrokeRate(rowingStatistics, 20.36158170258631) // Theoretical value: 20.440246924647763, error: -0.38%
    testCycleDuration(rowingStatistics, 2.9467258917502885) // Theoretical value: 2.9353852828289133, error: 0.39%
    testCycleLinearVelocity(rowingStatistics, 3.9671148013791795) // Theoretical value: 3.963919755543259, error: 0.081%
    testCyclePace(rowingStatistics, 126.03618121315105) // Theoretical value: 126.13777039779518, error: -0.081%
    testCyclePower(rowingStatistics, 174.8166686723193) // Theoretical value: 174.39442357643793, error: 0.24%
    testDriveLastStartTime(rowingStatistics, 8.018543726733412) // Theoretical value: 8.073597708951855, error: -0.68%
    testDriveDuration(rowingStatistics, 0.8314174059595647) // Theoretical value: 0.7325581395348837, error: 13.50%
    testDriveLength(rowingStatistics, 1.3484239267982983) // Theoretical value: 1.1909252622776132, error: 13.22%
    testDriveDistance(rowingStatistics, 3.334776570832507) // Theoretical value: 2.945342513589202, error: 13.22%
    testDriveHandleForceCurve(rowingStatistics, [22.8065990182132, 32.35184066902207, 45.43654172661451, 61.4845155825133, 80.75232920529439, 103.1917283623135, 129.03279094042554, 159.21596126193782, 193.51926474244243, 229.71275139590594, 266.47046316190864, 302.39878951073297, 335.8635124443542, 365.882614745691, 391.8564174285784, 415.51977795950205, 436.6958292940904, 455.6403452951744, 471.43791747371347, 482.5292101156056, 488.55654971927504, 491.11606966012494, 490.5144928467561, 487.93774605444435, 484.1492421251266, 479.5398386757058, 474.76368871452377, 469.4829096913109, 464.7186696694768, 460.8571910197113, 458.19872470692627, 457.83050217331305, 460.12274630118367, 465.31272350481595, 473.86791190219884, 484.94887605584074, 497.5278804931334, 511.1293723480608, 525.0854979150007, 538.8777363263989, 552.13562505632, 564.6388734933573, 576.517222644803, 587.3135577054919, 596.9515890150313, 605.5188973626871, 611.3627187338543, 614.5751985698189, 616.6327127054777, 617.8794828869377, 618.5577376124072, 619.5857688604658, 620.0904408494513, 619.8693274004206, 618.7831018490504, 616.7556383654111, 612.286187150531, 604.9464144757497, 595.7966586909793, 585.3492389439109, 573.3346875536686, 559.5551661013675, 544.2935068490123, 527.4724662591087, 510.6643226692099, 494.0279385983501, 476.4669139435094, 458.0890115638217, 439.5405575276333, 420.9867459688406, 402.05156868211463, 382.3661148453216, 361.63489756939026, 340.1177160066599, 317.60414714043475, 293.9849325053975, 267.87309067750607, 239.64219453154823, 210.913296907796, 182.33012800239192, 154.40213187699436, 127.00632578214405, 101.270899714829, 77.70390104304153, 56.28771635598041, 37.71535899084193, 23.355525528463073])
    testDrivePeakHandleForce(rowingStatistics, 620.0904408494513) // Theoretical value: 629.3128125136484, error: -1.47%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.6046511627906976) // Theoretical value: 0.569620253164557, error: 6.15%
    testDriveAverageHandleForce(rowingStatistics, 405.5468416759184) // Theoretical value: 442.5849936783782, error: -8.37%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3879534709968313, 1.3865408376734774, 1.3849469939126353, 1.3831871243810951, 1.3815535067678852, 1.3802311300069652, 1.3795230456093948, 1.3795273170573943, 1.3803099370601286, 1.3818845928071724, 1.384515149258156, 1.3881695241936811, 1.3928419214585348, 1.3984906764327476, 1.4048196127143509, 1.4117674598465024, 1.4192112299073028, 1.4270903325485393, 1.435330409181572, 1.44376956024661, 1.452293934367392, 1.4608423363625525, 1.4694749041303192, 1.4781468448719701, 1.4866994019003323, 1.4950625822705992, 1.503115520416888, 1.5108009412126844, 1.5180332744852618, 1.5248398891827069, 1.5313416942759304, 1.537693539399606, 1.544023006226331, 1.5504718197579406, 1.5570260129289053, 1.5636877203911952, 1.5704636652143957, 1.5774600594061787, 1.5846668548247065, 1.5921460346414917, 1.5999581431100909, 1.6080903114571554, 1.6165576347934651, 1.6253222300526111, 1.634298078752235, 1.643405600655281, 1.6524733205765243, 1.6615076538852844, 1.6705037863477044, 1.6794307438629614, 1.688224097149389, 1.6969873072224269, 1.7056370861288748, 1.7142579974943224, 1.7228872197664447, 1.731487980489693, 1.7399918945872608, 1.7485347222275658, 1.7570106040021767, 1.7654041757843757, 1.773604379744505, 1.7814900284014625, 1.7889621924577064, 1.7960495973959774, 1.802668045420442, 1.8088408416627109, 1.814618095782452, 1.8201443594379443, 1.8253631821688614, 1.8304432566639437, 1.835264168643067, 1.839844615309004, 1.8441032014009167, 1.847976385239882, 1.8514142538409553, 1.8544739152848928, 1.8571072301454215, 1.8593543837094404, 1.8612077072557616, 1.86268154075814, 1.8636519683276556, 1.8641180694869113, 1.864000804552518, 1.8632596388783667, 1.8618887799259527, 1.8600109347757203, 1.8576747941925191, 1.854999429990286, 1.8521212794219466, 1.849319267001456, 1.8466833857474434])
    testDriveHandlePowerCurve(rowingStatistics, [21.843777614243304, 31.622280907196437, 44.80558448210265, 62.84723949265755, 84.94414811494595, 111.45687858971793, 142.3553673920761, 178.0042598984729, 219.76737346843325, 267.42129035895346, 318.0407842854044, 369.90617605913656, 421.1937110288643, 469.70199070738346, 513.9990731459555, 553.2101390576948, 589.7103351287143, 623.2043962498636, 653.9944432521555, 680.6477147946009, 700.7742450059828, 713.7040915371332, 721.6827393806711, 725.0524499654072, 725.4167552237387, 723.8334161359453, 720.803774171664, 717.2734277635085, 712.6906787135691, 708.6215647599399, 705.7298317153708, 704.5692187429792, 706.9008283077495, 713.4073517696174, 724.5040146437937, 740.981434928885, 761.5945893322573, 784.8303599189284, 809.9697748873278, 836.0127933531218, 862.1818223761544, 887.8839492634089, 912.7712818468683, 937.0262579727889, 959.8454189832253, 981.033584707372, 1000.6038229967551, 1015.7838364764152, 1026.6501962062746, 1035.5919353891964, 1043.1190321439317, 1049.6846295124753, 1056.7884654060836, 1062.994997395952, 1067.9649421034067, 1071.4155033817601, 1073.1498116968069, 1070.603658173029, 1062.8972650869882, 1051.8219091714334, 1038.1779738710331, 1021.3900288135286, 1001.0230367497385, 977.5781338414132, 950.8577597644075, 923.7104832240918, 896.4720372026682, 867.238565873083, 836.1788158647258, 804.5540495567666, 772.6218903502541, 739.7124137163269, 705.122576493488, 668.2927507868768, 629.6987873985602, 588.9886062582412, 545.9615437095874, 498.0710054290173, 446.02389944580204, 392.8643048505925, 339.7999019370911, 287.8238039992062, 236.73989344117572, 188.69398003153955, 144.67602150851556, 104.69576791567772, 70.06287175120926, 43.32448654242258, 24.872254943560186, 14.438389963265971, 10.688652377133172])
    testRecoveryDuration(rowingStatistics, 2.13195143493206) // Theoretical value: 2.2028271432940296, error: -3.22%
    testDragFactor(rowingStatistics, 119.99087637257522) // Theoretical value: 120, error: -0.0076%
  }, 60000)

  test('Noisy_CurveFidelity_05: Test with the camel', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.randomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.872371075421425) // Theoretical value: 10.872345897019452, error: 0.00023%
    testTotalLinearDistance(rowingStatistics, 43.09496606101182) // Theoretical value: 43.13331321545164, error: -0.089%
    testTotalWork(rowingStatistics, 1569.6829831691118) // Theoretical value: 1572.324101045934, error: -0.17%
    testTotalCalories(rowingStatistics, 2.4009670973985586) // Theoretical value: 2.4034803495572725, error: -0.10%
    testTotalCaloriesPerMinute(rowingStatistics, 14.40212583598581) // Theoretical value: 15.202759641572607, error: -5.27%
    testTotalCaloriesPerHour(rowingStatistics, 864.1275501591487) // Theoretical value: 912.1655784943564, error: -5.27%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 521.4941117964104) // Theoretical value: 524.108033681978, error: -0.50%
    testStrokeCalories(rowingStatistics, 0.7418448558643708) // Theoretical value: 0.7437659485042932, error: -0.26%
    testCycleDistance(rowingStatistics, 11.671482929595651) // Theoretical value: 11.637665430710006, error: 0.29%
    testCycleStrokeRate(rowingStatistics, 20.392864703791524) // Theoretical value: 20.440246924647763, error: -0.23%
    testCycleDuration(rowingStatistics, 2.9422055641277587) // Theoretical value: 2.9353852828289133, error: 0.23%
    testCycleLinearVelocity(rowingStatistics, 3.966915572474953) // Theoretical value: 3.96461258383583, error: 0.058%
    testCyclePace(rowingStatistics, 126.04251108073134) // Theoretical value: 126.11572743287857, error: -0.058%
    testCyclePower(rowingStatistics, 174.79020743687522) // Theoretical value: 174.4858834326187, error: 0.17%
    testDriveLastStartTime(rowingStatistics, 8.017348670086017) // Theoretical value: 8.073597708951855, error: -0.70%
    testDriveDuration(rowingStatistics, 0.831263267426646) // Theoretical value: 0.7325581395348837, error: 13.47%
    testDriveLength(rowingStatistics, 1.3484239267982983) // Theoretical value: 1.1917475795802228, error: 13.15%
    testDriveDistance(rowingStatistics, 3.3347144391061083) // Theoretical value: 2.947376231562741, error: 13.14%
    testDriveHandleForceCurve(rowingStatistics, [24.597763163313616, 36.126645585101045, 52.26604685242668, 72.79046616121624, 97.44497066561642, 126.43771677436514, 159.56212335097513, 197.99163330052738, 241.48966318719857, 287.5287563309654, 334.19490229801306, 380.03084606285614, 423.00351987092813, 461.4624416413555, 494.99120254924003, 525.1988895189598, 552.3872743144575, 576.5179274144082, 597.0713914840868, 612.0090796828565, 620.9070286038634, 625.5238299370702, 626.3397969698957, 624.0831541159232, 619.2196004014875, 611.822267251176, 602.0890367418189, 588.8783665470586, 572.4747113294555, 551.2128238219814, 524.3105032228974, 493.20205135292906, 458.67912548463755, 421.37493466707264, 382.9340783357706, 343.8625325617555, 305.2949889828427, 268.3556894089757, 234.8411340732894, 206.78493699377327, 186.02163989749977, 175.29269328268518, 175.80250844990675, 186.52020367641566, 205.59584094344757, 231.29035883856986, 261.50954569522355, 294.88062726054625, 330.4601789917999, 367.4052838726251, 404.29193842129195, 440.69809221353347, 475.36540767763756, 507.4039882046151, 536.5527458699082, 561.7575502426838, 583.276919061253, 600.7316259036593, 614.2680094018536, 624.727919199136, 632.2374624102841, 636.4477199633476, 637.2229152551507, 634.4424202247744, 629.4573886932036, 622.2866444369525, 612.3171929979544, 600.3778091191912, 586.5699634593441, 571.2254487212385, 554.0014291910505, 534.0230473521315, 511.5433168070989, 486.67771003413026, 459.84264967330995, 430.3355451451053, 396.6855267741717, 359.11531534075976, 319.7724128491928, 279.3284272683777, 239.26759573865957, 199.94496707659962, 162.3151888367096, 127.50679333184085, 95.36202508822933, 67.31364700249553, 44.36586381664923, 27.581456023550885])
    testDrivePeakHandleForce(rowingStatistics, 637.2229152551507) // Theoretical value: 659.2467843566434, error: -3.34%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.7126436781609196) // Theoretical value: 0.7215189873417721, error: -1.23%
    testDriveAverageHandleForce(rowingStatistics, 399.508122849413) // Theoretical value: 442.2231646577722, error: -9.66%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3881138993831261, 1.3866517349774827, 1.3849714269714009, 1.3831091744859365, 1.3813562102703612, 1.3800253095057164, 1.3794420519600563, 1.3797997740236216, 1.3811583708124515, 1.3835359811385646, 1.3872383787558402, 1.3922517519978121, 1.3985805821668988, 1.4060912593267345, 1.4144451775479292, 1.4235589538625795, 1.4332463820150676, 1.443485663930577, 1.4541419781750158, 1.4650807279214206, 1.4761317721148546, 1.487203712640246, 1.498355375457979, 1.509581747510918, 1.520716667156426, 1.5316585722875682, 1.5423404749618048, 1.5526359524734659, 1.5624264922294708, 1.5717138556139276, 1.5806607842715985, 1.5893388491567972, 1.5976340648933962, 1.605396300238087, 1.612406797621049, 1.6184430272562047, 1.6233672354508886, 1.6271033309310994, 1.6296608992695945, 1.6310551963477442, 1.6315124598110833, 1.6312280617647714, 1.6306391650175502, 1.6300942984604225, 1.6297298780560878, 1.6298370065531804, 1.6306956584091157, 1.6323384632628888, 1.6349199322045707, 1.6384528349964194, 1.6429396085467705, 1.6482986388138068, 1.654349876646557, 1.6610221707156654, 1.668219784899072, 1.6758003425317178, 1.6837666369089368, 1.692222401848666, 1.701183258652045, 1.710457898189702, 1.7198902921474883, 1.7293633021836066, 1.7387352094970967, 1.7479719682455368, 1.7569358241467683, 1.7655553342664354, 1.773892058521129, 1.7820336546612319, 1.7900115841521664, 1.7978927125374222, 1.805628965143957, 1.813111234758271, 1.820253836434499, 1.826907402795119, 1.8330558889772604, 1.8386995792087557, 1.8438206107098485, 1.8484237538583554, 1.8525621325884079, 1.8560967150705932, 1.8589481708400197, 1.8609526490779496, 1.8621401499586865, 1.8624122769644778, 1.8617962035084177, 1.860396191909486, 1.8583332852422052, 1.8557268849613309, 1.8528196746904484, 1.8499460569857546, 1.84726215855438])
    testDriveHandlePowerCurve(rowingStatistics, [23.044112167914047, 34.10853096697404, 50.034371887687456, 72.28964891570315, 100.54956248027064, 134.47652580259276, 174.41350347237469, 220.16378174240475, 273.4578016838527, 334.10963809252223, 398.87092577825143, 465.2834382331464, 531.5037619279685, 594.7815519549547, 652.713325199108, 704.6491584721763, 752.7394082413804, 797.3631114106065, 838.3389194237476, 874.7577888565614, 903.4060473426362, 923.415238144089, 937.2569930632719, 945.5111252454486, 949.0536541556369, 948.4330090834208, 943.638246264387, 934.8250850354655, 920.0791605939413, 899.7664357850888, 871.2804944030154, 833.307051793101, 787.9563981167416, 736.3617710494783, 679.4278090043134, 619.7569889813092, 558.2151688599181, 496.74649349055665, 437.3287741263434, 383.0388520464359, 337.3722012065909, 303.4437190963028, 285.8391310081553, 286.57466667923325, 303.97754879256155, 335.0877099630524, 377.16418398994233, 426.8720899487174, 482.1062151292536, 541.4434171225387, 603.6246932637057, 666.393851783211, 729.0688344918321, 789.5924813438468, 846.4613720596343, 899.1552753151261, 945.8686211303268, 987.0342689167237, 1021.9545849301284, 1050.6795682866666, 1074.4634834640945, 1093.3682657580327, 1106.6140597044207, 1113.8477933897047, 1114.6746164512845, 1111.3418503007065, 1103.8693366904715, 1091.1698452500516, 1074.6832331912503, 1054.5898626968967, 1031.4212158384223, 1004.4662153384326, 972.0575006871593, 934.5422723252578, 892.10744241203, 845.5124864565543, 793.4615476596036, 733.2429505011936, 665.2834344328365, 593.5285250595842, 519.2570689341703, 445.2656661283704, 372.32555097550386, 302.2978004272955, 237.39166374675372, 177.4111483269187, 125.09119077578163, 82.3309262590891, 51.10346437704446, 30.941182807068387, 21.0539952302309])
    testRecoveryDuration(rowingStatistics, 2.123663903475273) // Theoretical value: 2.2028271432940296, error: -3.59%
    testDragFactor(rowingStatistics, 119.98416968511808) // Theoretical value: 120, error: -0.013%
  }, 60000)

  test('Noisy_CurveFidelity_06: Test with the alps', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.randomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.872385968277005) // Theoretical value: 10.872345897019454, error: 0.00037%
    testTotalLinearDistance(rowingStatistics, 43.09751887459995) // Theoretical value: 43.13331321545164, error: -0.083%
    testTotalWork(rowingStatistics, 1575.416418362234) // Theoretical value: 1576.151429687442, error: -0.047%
    testTotalCalories(rowingStatistics, 2.406428752939497) // Theoretical value: 2.4071254244539473, error: -0.029%
    testTotalCaloriesPerMinute(rowingStatistics, 14.415296895434375) // Theoretical value: 15.227595051888226, error: -5.33%
    testTotalCaloriesPerHour(rowingStatistics, 864.9178137260625) // Theoretical value: 913.6557031132935, error: -5.33%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 524.4771835927304) // Theoretical value: 525.383809895814, error: -0.17%
    testStrokeCalories(rowingStatistics, 0.7445737414969517) // Theoretical value: 0.7449809734698514, error: -0.055%
    testCycleDistance(rowingStatistics, 11.672121581938509) // Theoretical value: 11.637665430710003, error: 0.30%
    testCycleStrokeRate(rowingStatistics, 20.402195674299428) // Theoretical value: 20.440246924647763, error: -0.19%
    testCycleDuration(rowingStatistics, 2.9408599426179305) // Theoretical value: 2.9353852828289133, error: 0.19%
    testCycleLinearVelocity(rowingStatistics, 3.968937458148264) // Theoretical value: 3.964612583835829, error: 0.11%
    testCyclePace(rowingStatistics, 125.97830156620269) // Theoretical value: 126.11572743287861, error: -0.11%
    testCyclePower(rowingStatistics, 175.0575940636536) // Theoretical value: 174.48588343261864, error: 0.33%
    testDriveLastStartTime(rowingStatistics, 8.017361203473827) // Theoretical value: 8.073597708951855, error: -0.70%
    testDriveDuration(rowingStatistics, 0.8312658152027677) // Theoretical value: 0.7325581395348837, error: 13.47%
    testDriveLength(rowingStatistics, 1.3484239267982983) // Theoretical value: 1.1917475795802224, error: 13.15%
    testDriveDistance(rowingStatistics, 3.3348913293291402) // Theoretical value: 2.9473762315627403, error: 13.15%
    testDriveHandleForceCurve(rowingStatistics, [19.707243668712184, 27.203602544832417, 37.60799300667278, 50.26784095832582, 65.51249427371062, 83.24710597419762, 104.13482292548672, 128.86362982871657, 157.31211679840897, 187.5434440829411, 218.2316018872532, 248.5716014074463, 276.5270895723626, 301.87712560589017, 323.68153166740615, 343.6784767559996, 361.76777970383836, 378.4575353724782, 392.6659249595563, 403.9732425192005, 412.71211711424644, 421.07093234745355, 429.5547187839624, 439.0213424926522, 450.94710076228614, 466.25658264224575, 484.7532916986267, 504.75598618868383, 525.8512620028558, 547.6748705100173, 569.3775497311426, 590.9789441743255, 611.6472224530382, 631.0374862798778, 649.6731264522539, 666.7207207525631, 681.0223984708578, 691.8158049173526, 699.7082811769334, 705.2414837336232, 708.7781843268674, 709.9521347480064, 709.5070138172739, 706.8305668395416, 702.286525877394, 695.3621765192713, 685.2950613497691, 672.2202559817312, 656.7153697187189, 639.5632950380821, 621.8358288601246, 604.4087621119937, 586.3718438208598, 568.7170623788772, 551.8289997232619, 535.5739822720243, 519.6143763564692, 503.3350928638513, 487.6033163942539, 473.75211872305493, 461.9218032392531, 451.41857426050547, 441.3610375215821, 431.4495344655554, 423.5246065173805, 416.3439677314475, 408.3980920673547, 399.68848811359896, 390.0302238183724, 380.26321655091664, 369.6786160239264, 357.1692673292052, 342.6622916729869, 326.6573421346268, 308.81116670255415, 289.641734204001, 267.02386189003016, 241.45694604533176, 214.58215127566115, 187.4170844386825, 160.27834125464955, 133.2463478412029, 107.32246981213845, 83.42906496517283, 61.48995628840766, 42.208118411460916, 27.135449035673762])
    testDrivePeakHandleForce(rowingStatistics, 709.9521347480064) // Theoretical value: 729.2436996138313, error: -2.65%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.47674418604651164) // Theoretical value: 0.45569620253164556, error: 4.62%
    testDriveAverageHandleForce(rowingStatistics, 406.37718560381086) // Theoretical value: 443.24871408343733, error: -8.32%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3882659648720261, 1.3868611550882977, 1.3853204493715807, 1.3835902813304355, 1.3819379329699841, 1.3805047104991488, 1.379585490456575, 1.3791981363138932, 1.3794503620730931, 1.3803514344812808, 1.3821250277581774, 1.3847749547812376, 1.3883073098443988, 1.3926255765675446, 1.3975917705563456, 1.4030934344854162, 1.409029739866031, 1.4153489897046736, 1.4219744479746395, 1.428714906929213, 1.4354839590045971, 1.4421835163206664, 1.4488687693696198, 1.455655608688567, 1.4624878910361545, 1.4693820480675226, 1.4762909094580543, 1.4833480458669168, 1.4907051663720334, 1.4985074219294692, 1.5068694237611675, 1.515912520452002, 1.5255925010105136, 1.5358896661516082, 1.5465880823871185, 1.5575124989356661, 1.5686529127628224, 1.5798029890135978, 1.5908694188946426, 1.6018972523528376, 1.6130151963994177, 1.624237450281722, 1.6355439717515872, 1.6468655285826612, 1.658090328833177, 1.6691453506852498, 1.679864051815705, 1.69022260249752, 1.7002326652030524, 1.7098680961742792, 1.7190842336767889, 1.727832646523611, 1.7361183932914739, 1.7440600816351792, 1.751606713174337, 1.7586885627160311, 1.765341533089448, 1.7716382646500977, 1.7777155791946737, 1.78353400073259, 1.7891197743172123, 1.7945096043256425, 1.7996596556154396, 1.804580673769825, 1.8093215009357864, 1.8139033044251833, 1.8183233648998103, 1.8226538413146973, 1.8269432303485758, 1.8312181154559042, 1.8354684681551887, 1.8396044194341978, 1.8435283434074645, 1.8471636589302416, 1.8504531028153053, 1.8534402362306979, 1.8560992218574632, 1.8584125821736686, 1.8603898702239852, 1.8619896355942853, 1.863133022899815, 1.8637656747028384, 1.8638162002238088, 1.8632227485067094, 1.8619997565719206, 1.8602483395230394, 1.8579962707550857, 1.8553827407482142, 1.8525256881736027, 1.8497387651966024, 1.8471124916021182])
    testDriveHandlePowerCurve(rowingStatistics, [19.15170586689256, 27.331210717996722, 37.68570690193312, 52.03405362437544, 69.4670362288127, 90.440306941406, 114.8464995245039, 143.62255370420857, 177.7609808252761, 217.14600608397063, 259.20848785899915, 302.2016566352581, 345.09377125368593, 385.09869755225657, 421.90098646599637, 454.1554319467209, 484.2531947010599, 512.0276615115305, 538.1569449431223, 561.0076604328659, 579.8971095033862, 595.2066122879706, 610.0765235675735, 625.283735636515, 642.0633973019402, 662.6135744881996, 688.3303544297254, 719.0578479687134, 752.4423563686818, 787.9920189422573, 825.2745165339016, 863.1265565017216, 901.593045487462, 939.4226482959555, 975.955055819984, 1011.874014671997, 1045.8534006078364, 1075.8812206894706, 1100.5886075509982, 1120.8607730658564, 1137.565230393607, 1151.2240709263795, 1161.1579342192724, 1168.4626433432902, 1171.9889270003162, 1172.2182895171484, 1168.1139233270505, 1158.3012020733045, 1142.9308374312968, 1122.8966589493336, 1099.4631769383432, 1074.4282458825924, 1049.325168969163, 1022.6677258027794, 996.1686243596295, 970.4953503883286, 945.4709949469162, 920.5687120154179, 894.7866361394663, 869.6570936591226, 847.5992837320932, 828.9231123602594, 812.399795892074, 796.4715984664456, 780.6309192772651, 768.232683267252, 757.0479643611836, 744.3683512921574, 730.2081776073968, 714.2304114315244, 697.9611435784758, 680.0624158079329, 658.4516677154675, 632.9533324640962, 604.4640923104209, 572.3630417638594, 537.6037974734925, 496.24050467703603, 449.20405651795454, 399.5497416588061, 349.1829590733124, 298.72127082872373, 248.34670172709068, 199.96566717990095, 155.34489865617476, 114.38658908285461, 78.42252660408344, 50.34664380324187, 30.276172422005402, 18.362031560175527, 13.503615912665742])
    testRecoveryDuration(rowingStatistics, 2.1316545211141493) // Theoretical value: 2.2028271432940296, error: -3.23%
    testDragFactor(rowingStatistics, 120.00326441071485) // Theoretical value: 120, error: 0.0027%
  }, 60000)

  test('Noisy_CurveFidelity_07: Test with the artificialStroke', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.randomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.878569039280652) // Theoretical value: 10.878538750838393, error: 0.00028%
    testTotalLinearDistance(rowingStatistics, 43.2427786073058) // Theoretical value: 43.279900516098884, error: -0.086%
    testTotalWork(rowingStatistics, 1592.5621051449555) // Theoretical value: 1594.8052726033193, error: -0.14%
    testTotalCalories(rowingStatistics, 2.4232732343638212) // Theoretical value: 2.4254070602873132, error: -0.088%
    testTotalCaloriesPerMinute(rowingStatistics, 14.493094191020035) // Theoretical value: 15.348639228172075, error: -5.57%
    testTotalCaloriesPerHour(rowingStatistics, 869.585651461202) // Theoretical value: 920.9183536903246, error: -5.57%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 529.8793175213445) // Theoretical value: 531.6017575344398, error: -0.32%
    testStrokeCalories(rowingStatistics, 0.749719192155975) // Theoretical value: 0.7509028283637807, error: -0.16%
    testCycleDistance(rowingStatistics, 11.708218533395279) // Theoretical value: 11.679372789786374, error: 0.25%
    testCycleStrokeRate(rowingStatistics, 20.4021489542862) // Theoretical value: 20.440246924647763, error: -0.19%
    testCycleDuration(rowingStatistics, 2.940866677056333) // Theoretical value: 2.9353852828289133, error: 0.19%
    testCycleLinearVelocity(rowingStatistics, 3.981196396831344) // Theoretical value: 3.9788210624707614, error: 0.060%
    testCyclePace(rowingStatistics, 125.5903879542222) // Theoretical value: 125.66536472728706, error: -0.060%
    testCyclePower(rowingStatistics, 176.68471096422454) // Theoretical value: 176.36859538921746, error: 0.18%
    testDriveLastStartTime(rowingStatistics, 8.025064192124292) // Theoretical value: 8.073597708951855, error: -0.60%
    testDriveDuration(rowingStatistics, 0.7962098686220571) // Theoretical value: 0.7325581395348837, error: 8.69%
    testDriveLength(rowingStatistics, 1.3039703907500029) // Theoretical value: 1.2086116106115072, error: 7.89%
    testDriveDistance(rowingStatistics, 3.2247893689584415) // Theoretical value: 2.989083590639109, error: 7.89%
    testDriveHandleForceCurve(rowingStatistics, [20.907200455237877, 27.399948596587887, 36.53634435867447, 48.94520529781475, 66.16356921265556, 88.93622687365809, 115.94783684130199, 145.69185150297187, 177.31143329168418, 209.624465442352, 241.96671769925229, 273.9317290385054, 306.26141851362485, 338.96781816309385, 371.5031347526212, 402.83943912575046, 431.56162882073016, 457.33489745909236, 481.36304136068327, 503.9828498897995, 525.8608905536183, 547.5860326299841, 569.3308764024597, 590.7995576592355, 610.3360717512925, 627.8119205073384, 643.5226441901633, 657.2899413069099, 669.8145900274023, 681.0799718163181, 691.4704664632392, 702.0287924388558, 711.9811646692706, 720.5637261247255, 727.2496400568848, 731.9207821722638, 735.06085124805, 736.4378735725223, 735.6913728827283, 733.606197974152, 729.3971626911325, 723.3086831167575, 715.2340922386552, 704.0605865467321, 690.1871146602571, 674.9789689195459, 659.0515509910471, 643.3679838723372, 628.9667916869774, 614.5734247106903, 600.6292872600068, 586.3413391920301, 572.1917599779648, 556.3846960053219, 538.7571719959791, 520.1290148927056, 501.43072894628756, 482.2712107882638, 462.5773224659315, 442.2034070054858, 421.2825714049754, 402.05452405156103, 384.02012325348636, 366.5396776015768, 349.06826856228, 332.4521119510598, 316.9380032970528, 302.32933197653335, 287.6400477455746, 272.80983586592214, 258.21727886717554, 243.49531508789764, 228.6611424717009, 212.45705987483305, 194.79648113251886, 176.8727021534298, 158.98107201566046, 141.23645228985959, 123.08035039436237, 104.68164111014066, 87.01683257651126, 69.79143554066864, 53.90061956496597, 40.723108215571685, 30.58311331781027, 23.119425338263756, 18.631418666704036])
    testDrivePeakHandleForce(rowingStatistics, 736.4378735725223) // Theoretical value: 759.5927221482012, error: -3.05%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.43023255813953487) // Theoretical value: 0.45, error: -4.39%
    testDriveAverageHandleForce(rowingStatistics, 410.8510616486862) // Theoretical value: 442.9016444865949, error: -7.24%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3880880498641406, 1.386264221834902, 1.3843628783316215, 1.3825748685560388, 1.38097133457269, 1.3796339995518414, 1.3786016097221068, 1.3782041084816035, 1.3785308344713327, 1.3798092744036177, 1.382098239484788, 1.3853040906576521, 1.389352929164331, 1.394165489411579, 1.3996283229567323, 1.4057408361319657, 1.412417847350081, 1.4195708080307035, 1.4270935587083022, 1.4350923536318543, 1.4437214276408905, 1.4528430363761118, 1.4623847265433871, 1.4722271947569483, 1.4822756620497741, 1.4925220735647484, 1.502918506872547, 1.5135574697414156, 1.5245404765853565, 1.5358140005825436, 1.5473393640405197, 1.55898666384071, 1.570619123019957, 1.5822712124344893, 1.5938095882331345, 1.6052421201041118, 1.6166040898407157, 1.6280533775271366, 1.6395822988149706, 1.6512319383694998, 1.6628905673592764, 1.6744423978664704, 1.685770286043499, 1.6966979500715602, 1.7072134602147964, 1.717325490628905, 1.7269619995962744, 1.7361485664612644, 1.744923064982383, 1.7532789313532127, 1.7614003398046671, 1.7693195133276152, 1.7769880413270238, 1.7843600844373484, 1.791558481481144, 1.7985533726748293, 1.8052636247176697, 1.8116686590941407, 1.8176531790094277, 1.8231834236150495, 1.82823106239397, 1.8327727573757806, 1.8368744289703813, 1.8405915521007072, 1.8440715269142587, 1.8472698366229063, 1.850345061566385, 1.8532420748844904, 1.8559489832581497, 1.8584255197371709, 1.860625607798319, 1.8625309511486248, 1.864181301974566, 1.8655660221852128, 1.8666778456571815, 1.8675996621181779, 1.8683205512876087, 1.8688124594240265, 1.8690352034511792, 1.8689170965893072, 1.8683934089800087, 1.867455146977157, 1.8661329512463363, 1.8643980867410563, 1.8622948527930343, 1.8598973511985049, 1.8574384897245095, 1.8550211825426641])
    testDriveHandlePowerCurve(rowingStatistics, [22.70007674784887, 28.982903969826644, 37.93147170531088, 50.51423149921253, 67.59192548105753, 91.28150961748106, 122.60762553063552, 159.79978510423703, 200.8407096280653, 244.65596011366418, 289.7216046408145, 335.1974838317795, 380.58785013069735, 426.9791004299322, 474.42895887191366, 522.237127272796, 568.9776134377065, 612.6322901400905, 652.6596863363927, 690.8004199776906, 727.610839549426, 763.9933329433651, 800.7814505865775, 838.184399054508, 875.727805468057, 910.9400593816022, 943.5501541656753, 974.0085050617689, 1002.0651203747973, 1028.710625158541, 1053.8618504509968, 1077.9932356559048, 1102.6198463150754, 1126.5473006517666, 1148.441375630582, 1167.411754049866, 1183.226129899097, 1196.71830156236, 1207.4505016864448, 1214.7970916868658, 1219.9068267675193, 1221.3335340935398, 1219.332285635483, 1213.5362181226196, 1201.9817101593055, 1185.2759253096744, 1165.6630298507305, 1144.2114054771794, 1122.627634330055, 1102.7542243856026, 1082.509839120328, 1062.7051182251876, 1041.9215478799097, 1020.9961371486363, 996.7957210946423, 968.9835287461212, 938.9699907460366, 908.4263363387183, 876.6017994340134, 843.3633064601197, 808.4500045838726, 772.1152200282559, 738.5236742821696, 706.8241946970394, 675.9253829493998, 644.8232834372837, 615.1511235559584, 587.3628428399776, 561.1078162909627, 534.5576052287942, 507.596966671391, 480.9376740114902, 453.91941350526423, 426.58245798925725, 396.5888868218122, 363.80184234490224, 330.454904395025, 297.1058081954547, 263.9759013403005, 230.0269711062263, 195.58648829139753, 162.5000318686555, 130.24009757722644, 100.49221199108011, 75.83843481959288, 56.88145145119904, 42.94291048360319, 34.56167628755679])
    testRecoveryDuration(rowingStatistics, 2.157527574800037) // Theoretical value: 2.2028271432940296, error: -2.06%
    testDragFactor(rowingStatistics, 119.98534959959045) // Theoretical value: 120, error: -0.012%
  }, 60000)

  test('Noisy_CurveFidelity_08: Test with the cleanSimulatorDrive', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.randomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.872385780099659) // Theoretical value: 10.872345897019454, error: 0.00037%
    testTotalLinearDistance(rowingStatistics, 43.09686130532823) // Theoretical value: 43.13331321545164, error: -0.085%
    testTotalWork(rowingStatistics, 1573.8484450457192) // Theoretical value: 1576.501619987966, error: -0.17%
    testTotalCalories(rowingStatistics, 2.404935429337561) // Theoretical value: 2.4074589390258745, error: -0.10%
    testTotalCaloriesPerMinute(rowingStatistics, 14.390063693435312) // Theoretical value: 15.229867425289282, error: -5.51%
    testTotalCaloriesPerHour(rowingStatistics, 863.4038216061188) // Theoretical value: 913.7920455173569, error: -5.51%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 523.7399947094989) // Theoretical value: 525.5005399959887, error: -0.34%
    testStrokeCalories(rowingStatistics, 0.7443157210420009) // Theoretical value: 0.7450921449938273, error: -0.10%
    testCycleDistance(rowingStatistics, 11.69016003749323) // Theoretical value: 11.637665430710003, error: 0.45%
    testCycleStrokeRate(rowingStatistics, 20.36529423112838) // Theoretical value: 20.440246924647763, error: -0.37%
    testCycleDuration(rowingStatistics, 2.9461887129668822) // Theoretical value: 2.9353852828289133, error: 0.37%
    testCycleLinearVelocity(rowingStatistics, 3.9678655345076184) // Theoretical value: 3.964612583835829, error: 0.082%
    testCyclePace(rowingStatistics, 126.01233475570541) // Theoretical value: 126.11572743287861, error: -0.082%
    testCyclePower(rowingStatistics, 174.9159141097879) // Theoretical value: 174.48588343261864, error: 0.25%
    testDriveLastStartTime(rowingStatistics, 8.028018280531532) // Theoretical value: 8.073597708951855, error: -0.56%
    testDriveDuration(rowingStatistics, 0.8206081384751922) // Theoretical value: 0.7325581395348837, error: 12.02%
    testDriveLength(rowingStatistics, 1.333606081448866) // Theoretical value: 1.1917475795802224, error: 11.90%
    testDriveDistance(rowingStatistics, 3.2981529384944377) // Theoretical value: 2.9473762315627403, error: 11.90%
    testDriveHandleForceCurve(rowingStatistics, [23.14124929900671, 31.324344508044142, 41.21817884889455, 53.2495651088421, 67.5794274516869, 84.89547855094843, 106.106069209929, 131.5241785622681, 159.51102105909223, 188.95229842965443, 218.94186261217908, 247.90605606216388, 275.73858456692, 301.6428458441308, 327.61689968284435, 353.8590722170279, 380.125764572774, 404.9153952021357, 427.4259916142912, 447.4328129446953, 465.9591773604996, 483.10731383289703, 499.6747804640005, 516.1011714055358, 532.6890797875955, 549.2822918233104, 564.1534649968352, 577.1036935671008, 588.6313314672307, 598.3804086716083, 607.0510496180422, 614.5147299825173, 621.3239515103985, 628.3584820420315, 634.8697351036076, 640.2891152441722, 644.3358252536049, 647.162452328899, 649.2561285973061, 650.729490417034, 651.4432496734722, 652.039271520182, 651.9200959757231, 651.3150052004771, 649.9736126747164, 646.6083532015006, 641.3939573778421, 635.4246271982815, 629.2642604764602, 622.9710619954783, 617.6957563457751, 612.2160144658496, 606.4951246276557, 600.3120014687137, 593.5450894583776, 584.3631220300567, 572.7825383743993, 559.5756623114445, 545.5357153373461, 530.3780143699211, 513.9714893430262, 496.3535165297826, 477.5231857485633, 459.42319862686816, 441.83900850116095, 423.85622775538474, 405.3005291062468, 386.99339558273954, 369.2501560833154, 351.6499477863339, 333.4215569693071, 314.52716719138795, 295.209825777588, 275.16417490205487, 254.43228035604807, 231.65550389016408, 207.0449690321984, 182.2340411818837, 157.5666372399324, 133.48215038994402, 109.69726088127418, 87.27626138840085, 66.94396106646559, 48.3496416399445, 32.17960999356705, 19.866486259393564])
    testDrivePeakHandleForce(rowingStatistics, 652.039271520182) // Theoretical value: 659.2587883639692, error: -1.10%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.4823529411764706) // Theoretical value: 0.45569620253164556, error: 5.85%
    testDriveAverageHandleForce(rowingStatistics, 410.6575056642836) // Theoretical value: 443.3153946513404, error: -7.37%
    testDriveHandleVelocityCurve(rowingStatistics, [1.386963976023958, 1.3854657681405447, 1.3837667874274848, 1.3821010259937567, 1.3805730847299866, 1.3794411174422974, 1.378713522578874, 1.37848750499078, 1.378750559537018, 1.3797520909361096, 1.3815151418301903, 1.3841291686316897, 1.3875183737952372, 1.391633172534389, 1.396362247450579, 1.4016368476571837, 1.40738815760569, 1.4136403800498003, 1.4203209819142872, 1.4273698548108271, 1.4346855087374681, 1.4423829729957054, 1.4505683579531197, 1.4591131793865502, 1.4679531439698115, 1.4770240133484414, 1.4862356538165136, 1.495534461700917, 1.5049043436400895, 1.51445618191582, 1.5243152513435099, 1.534402638608581, 1.5446633979669107, 1.5550168264076865, 1.5653101811865449, 1.575543183306644, 1.5856287485972997, 1.5955817785221205, 1.6053959810421343, 1.6152277274357012, 1.625108125022638, 1.635076873976814, 1.6451434101222855, 1.655163697414114, 1.6650658497274329, 1.674732762844049, 1.6841819103330375, 1.6934445356164554, 1.7024795224959757, 1.711276379036863, 1.7199087746276394, 1.7282989818657752, 1.7366071166582178, 1.7448441102714098, 1.7529884270503238, 1.760934614376672, 1.7688105043020106, 1.7765697492726495, 1.7841666808310173, 1.7915161194261038, 1.7985148458539282, 1.8050749289106636, 1.8112244357006515, 1.8168688052560937, 1.822066926059833, 1.8268761566309737, 1.8314441608138885, 1.8357023894064166, 1.8398233432669024, 1.8437065284407868, 1.847364657999811, 1.8507492756830735, 1.8537786681081978, 1.8564136899539627, 1.858730779498376, 1.860656353236504, 1.8622358586824797, 1.8635037991333494, 1.8644349075843842, 1.864960037790954, 1.8650670494546462, 1.864665838592128, 1.8637130378327322, 1.8622236542904211, 1.8602882809505137, 1.8579379339562465, 1.8552979994071586, 1.8524487317268774, 1.849659362171138, 1.8470420450144736])
    testDriveHandlePowerCurve(rowingStatistics, [23.986388996659223, 32.06140873578017, 43.34558756816802, 56.96768727665132, 73.5149163628444, 93.22184092006565, 117.04654428399736, 146.2658906095741, 181.33903478537383, 220.08566483363632, 261.0404613641845, 303.04381827606903, 343.97420776136454, 383.72696123100474, 421.20268215029904, 459.1999185106817, 498.0170676995817, 537.3611302973771, 575.1098317057091, 610.0949755928647, 641.9253728653966, 672.0915835358707, 700.7801829417278, 729.0820575821042, 757.6123371712588, 786.7945624947623, 816.3629261178507, 843.7109485907489, 868.4858551798691, 891.4563588098877, 912.1203830432947, 931.4607323040325, 949.2184109155137, 966.1691992487831, 983.5759293753147, 1000.2646834301838, 1015.260828545089, 1028.090502023665, 1038.9520000501864, 1048.6965011179282, 1057.505782068563, 1065.1597922493982, 1072.6981106823628, 1079.034476473742, 1084.4823725743597, 1088.5321041304555, 1089.0060915322028, 1086.1650922989204, 1081.7974158947136, 1076.8450651254661, 1071.4533958651223, 1067.562946795213, 1063.178687653525, 1058.23944611489, 1052.3399911940721, 1045.1940932205553, 1033.627628573482, 1017.5881305875585, 998.3762521000281, 977.336027749506, 953.892732758831, 927.7570495879708, 899.0076178846895, 867.5969799730759, 837.0998152826338, 807.185149700241, 776.2690133472009, 744.0111497080221, 711.9994828832469, 680.788923398588, 649.6256855279521, 617.0797050580678, 583.0637530798956, 548.0315619824386, 511.45612130572397, 473.4110389129321, 431.39718620542226, 385.8290863829484, 339.7635077296742, 293.8554817415778, 248.95316038263425, 204.54873495244055, 162.65790624286015, 124.66462780986923, 89.94427173094573, 59.78771810696575, 36.85825221230268, 21.106629009894768, 12.344205263392125, 9.767823965820126])
    testRecoveryDuration(rowingStatistics, 2.1423120887768716) // Theoretical value: 2.2028271432940296, error: -2.75%
    testDragFactor(rowingStatistics, 119.99330638569499) // Theoretical value: 120, error: -0.0056%
  }, 60000)
})

describe('Test of Curve fidelity with systematic noisy data', () => {
  test('Biased_CurveFidelity_01: Test with the Pyramid', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.systematicNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.871857393218608) // Theoretical value: 10.872345897019454, error: -0.0045%
    testTotalLinearDistance(rowingStatistics, 43.18241447763729) // Theoretical value: 43.13331321545164, error: 0.11%
    testTotalWork(rowingStatistics, 1611.1043396560324) // Theoretical value: 1578.3440909192273, error: 2.08%
    testTotalCalories(rowingStatistics, 2.4403732014882484) // Theoretical value: 2.409213673246123, error: 1.29%
    testTotalCaloriesPerMinute(rowingStatistics, 14.461836543038984) // Theoretical value: 15.241823158872288, error: -5.12%
    testTotalCaloriesPerHour(rowingStatistics, 867.7101925823391) // Theoretical value: 914.5093895323373, error: -5.12%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 528.1637487127678) // Theoretical value: 526.1146969730758, error: 0.39%
    testStrokeCalories(rowingStatistics, 0.7471768779470654) // Theoretical value: 0.7456770564005768, error: 0.20%
    testCycleDistance(rowingStatistics, 11.638165245604583) // Theoretical value: 11.637665430710003, error: 0.0043%
    testCycleStrokeRate(rowingStatistics, 20.47805747200005) // Theoretical value: 20.440246924647763, error: 0.18%
    testCycleDuration(rowingStatistics, 2.9299654072188677) // Theoretical value: 2.9353852828289133, error: -0.18%
    testCycleLinearVelocity(rowingStatistics, 3.971863357307731) // Theoretical value: 3.964612583835829, error: 0.18%
    testCyclePace(rowingStatistics, 125.88549882514529) // Theoretical value: 126.11572743287861, error: -0.18%
    testCyclePower(rowingStatistics, 175.44500758657236) // Theoretical value: 174.48588343261864, error: 0.55%
    testDriveLastStartTime(rowingStatistics, 8.03818408966376) // Theoretical value: 8.073597708951855, error: -0.44%
    testDriveDuration(rowingStatistics, 0.7939614918684335) // Theoretical value: 0.7325581395348837, error: 8.38%
    testDriveLength(rowingStatistics, 1.2891525454005721) // Theoretical value: 1.191747579580222, error: 8.17%
    testDriveDistance(rowingStatistics, 3.1938664613445638) // Theoretical value: 2.9473762315627394, error: 8.36%
    testDriveHandleForceCurve(rowingStatistics, [17.96452769643372, 27.047579930420046, 37.51821899049541, 49.66835356338953, 64.28028047515147, 82.12552768958376, 102.96078894350117, 124.85670009085136, 147.4513942727063, 170.77818370253246, 194.79761478977665, 219.69530758718216, 245.29745771200248, 270.9191510845997, 296.19617727721624, 321.2225349479867, 346.1152367580282, 371.1928924722599, 396.671641642228, 422.1534467122184, 447.4736258888899, 472.1709542725226, 496.4922200434989, 520.602606599704, 545.2828626345791, 570.3770124288183, 595.1067144286725, 619.4934222247989, 643.4232624888276, 666.4150938901839, 688.3956455130669, 710.067763097244, 730.9163461857421, 750.5260886654281, 768.557757087948, 783.97726432394, 796.0955097019362, 804.2847709097981, 809.1404577232162, 810.124882199435, 807.4688721350651, 801.8169207798454, 793.44989234299, 781.4502668831082, 766.3433952300034, 748.6040688302154, 728.6956665834775, 708.9324003987032, 689.532254935503, 669.9911820928885, 649.8746820888674, 629.0219879643049, 607.4794942272385, 586.8524431744646, 567.3076068524917, 548.1323640045132, 528.5641819246983, 508.43223757989864, 487.64871172363326, 467.4029158332459, 447.9429257595592, 428.910815823512, 409.5268244100529, 389.8761444674703, 369.22234553904417, 349.07150039704857, 329.19122467764987, 309.61596136958826, 290.32517526168294, 270.91644193128815, 250.8584857364568, 229.81894890841423, 209.20207799782395, 189.37824988503965, 170.03585450604174, 150.86879616124492, 131.90086758548756, 112.31124045424595, 94.2212729373014, 77.83516333062357, 63.179803305980066, 49.648936897828996, 38.36974147408992, 27.857001865433855, 18.80203200053064])
    testDrivePeakHandleForce(rowingStatistics, 810.124882199435) // Theoretical value: 874.6564215333194, error: -7.38%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.4642857142857143) // Theoretical value: 0.44871794871794873, error: 3.47%
    testDriveAverageHandleForce(rowingStatistics, 419.1026665284166) // Theoretical value: 449.27406682991557, error: -6.72%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3844030660994862, 1.3827301790725284, 1.3811414245973692, 1.3795333447112972, 1.378007308193441, 1.376827249328849, 1.3762324041000449, 1.3762991798976956, 1.3768196787657003, 1.377804479989411, 1.3792167662786463, 1.381220853269187, 1.3838327511548527, 1.3870850365544574, 1.3908513596286416, 1.3950817812362861, 1.399802527674714, 1.4050449555123128, 1.4107926609930108, 1.416993593735017, 1.4236339830126798, 1.430747983822615, 1.4383302314408983, 1.4464504696193163, 1.4550196673391829, 1.463926389586432, 1.4731915363214465, 1.4828984927660616, 1.493044441912963, 1.5036390937191881, 1.5146365545269356, 1.5259657884966533, 1.5376515508763293, 1.549722628876807, 1.562180949333205, 1.5749649575175169, 1.5880113052188458, 1.6011842032710537, 1.6145064185838696, 1.627950706448988, 1.6413710870632483, 1.6545939286824858, 1.6675017534725123, 1.6799699981275316, 1.6919999794068628, 1.703629325128286, 1.7148173003221125, 1.7255102006463452, 1.7355496782425848, 1.7449655230762147, 1.7540673665452622, 1.7628947462750397, 1.7714539882817606, 1.7796441971673747, 1.7872080349214403, 1.7941660243330007, 1.800841664971806, 1.8073963144449983, 1.8137723502714662, 1.8198845458224402, 1.8252917391415702, 1.830055341051232, 1.834591997537709, 1.8390522608833784, 1.843406454982703, 1.8475561227612645, 1.8509567277863097, 1.8537126740249017, 1.8562456535673841, 1.8587304423290674, 1.8611286293556015, 1.8633437516142208, 1.8648559836722047, 1.865691036197853, 1.866287273745117, 1.8668332927055662, 1.8672751708858084, 1.867537102796877, 1.8670494633429007, 1.865879079678845, 1.8645132237328859, 1.8630801554508862, 1.8616243737082345, 1.8600030249165063, 1.8579613419542256, 1.8554449303525433, 1.8528881198346183])
    testDriveHandlePowerCurve(rowingStatistics, [14.927147094682141, 24.840094598643194, 37.35653307701155, 51.75763413156905, 68.4433541962865, 88.50284175268972, 113.02381241022069, 141.70484938456036, 171.90516171083135, 203.15919160961968, 235.54013427714744, 269.0585277147377, 304.02156191418186, 340.2484330971684, 376.80826963545286, 413.2178905912776, 449.64811636627087, 486.3074674328173, 523.6762085126321, 562.0811750233895, 600.9919927854465, 640.2219880543242, 679.1377579384672, 718.1514048442559, 757.4870314706128, 798.2539723999939, 840.2745872224477, 882.4828498612416, 924.9312108543763, 967.476371286544, 1009.3766616945724, 1050.4682040030098, 1091.8367971537632, 1132.7176014999984, 1172.4575576906957, 1210.451535241778, 1244.96475878096, 1274.6955544297582, 1298.5229250031261, 1317.2407797669673, 1329.7155585526725, 1336.033093434773, 1337.0311213643229, 1332.9720141537427, 1322.2138354737062, 1305.5650812322099, 1283.719208321579, 1257.3718058565787, 1230.3873994077126, 1203.2100119114518, 1175.2096683822201, 1145.660662791626, 1114.2835092962896, 1081.0973567996766, 1048.8274017546812, 1017.844033560404, 987.0995990188195, 955.3249543583354, 922.1803345090732, 887.4643542560624, 853.1466811211064, 819.7603437723968, 786.8763503671853, 753.1412323236981, 718.7002013551036, 682.1590051609363, 646.1162421383785, 610.2259453627386, 574.7232825673852, 539.6362414334119, 504.2103462414748, 467.43559193643193, 428.57924203311296, 390.3064416745042, 353.43421768457216, 317.4285941455185, 281.7135571333248, 246.32976410699598, 209.6906412174754, 175.8055020344212, 145.12469130135665, 117.70903776466176, 92.42767105770056, 71.36783520707156, 51.75723256872285, 34.88613495571087, 22.319963781215005])
    testRecoveryDuration(rowingStatistics, 2.136755139813685) // Theoretical value: 2.2028271432940296, error: -3.00%
    testDragFactor(rowingStatistics, 120.63259805444714) // Theoretical value: 120, error: 0.53%
  }, 60000)

  test('Biased_CurveFidelity_02: Test with the Parabola', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.systematicNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.871788079105048) // Theoretical value: 10.872345897019454, error: -0.0051%
    testTotalLinearDistance(rowingStatistics, 43.18830755485958) // Theoretical value: 43.13331321545164, error: 0.13%
    testTotalWork(rowingStatistics, 1612.3079821011281) // Theoretical value: 1576.501619987966, error: 2.27%
    testTotalCalories(rowingStatistics, 2.4415137514503047) // Theoretical value: 2.4074589390258745, error: 1.41%
    testTotalCaloriesPerMinute(rowingStatistics, 14.473405441316471) // Theoretical value: 15.229867425289282, error: -4.97%
    testTotalCaloriesPerHour(rowingStatistics, 868.4043264789883) // Theoretical value: 913.7920455173569, error: -4.97%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 528.3253693116283) // Theoretical value: 525.5005399959887, error: 0.54%
    testStrokeCalories(rowingStatistics, 0.7477757390698365) // Theoretical value: 0.7450921449938273, error: 0.36%
    testCycleDistance(rowingStatistics, 11.658447523695667) // Theoretical value: 11.637665430710003, error: 0.18%
    testCycleStrokeRate(rowingStatistics, 20.440808431298045) // Theoretical value: 20.440246924647763, error: 0.0027%
    testCycleDuration(rowingStatistics, 2.935304648133716) // Theoretical value: 2.9353852828289133, error: -0.0027%
    testCycleLinearVelocity(rowingStatistics, 3.9714908907085613) // Theoretical value: 3.964612583835829, error: 0.17%
    testCyclePace(rowingStatistics, 125.89730500698543) // Theoretical value: 126.11572743287861, error: -0.17%
    testCyclePower(rowingStatistics, 175.395620014278) // Theoretical value: 174.48588343261864, error: 0.52%
    testDriveLastStartTime(rowingStatistics, 8.038114568683998) // Theoretical value: 8.073597708951855, error: -0.44%
    testDriveDuration(rowingStatistics, 0.793966036810362) // Theoretical value: 0.7325581395348837, error: 8.38%
    testDriveLength(rowingStatistics, 1.2891525454005721) // Theoretical value: 1.1917475795802224, error: 8.17%
    testDriveDistance(rowingStatistics, 3.1943484366589) // Theoretical value: 2.9473762315627403, error: 8.38%
    testDriveHandleForceCurve(rowingStatistics, [26.25369469236746, 39.21662629180516, 53.95183375584861, 70.70393143795083, 90.47180044186733, 113.92775923629583, 140.38538661816966, 167.98978947061235, 196.04374221709674, 224.40384020666167, 253.08514594361085, 281.0995080969232, 308.66143593234534, 335.3690992877368, 360.928281962441, 385.7780537011, 409.4550508884337, 431.8224105951011, 453.0809226361669, 473.16291008005715, 491.95653053736515, 509.654349869665, 526.1932171562515, 541.4341601501663, 555.9151356462221, 569.606240011817, 582.2967924510367, 593.5158428994926, 603.5380278863084, 612.5839047467574, 620.6248551693407, 627.7132263042638, 633.9260382957418, 638.9847066324038, 643.1590288276981, 647.0453941852384, 650.2681343709041, 652.8507170116745, 654.2892671353488, 654.7240215864241, 654.112772788615, 653.5768184462218, 653.1358902465257, 651.7347226634571, 649.0997202160236, 644.8625074030293, 639.2873892931863, 633.4887821628033, 628.1732457818734, 621.7787355809473, 614.5712061334283, 606.0156367880065, 596.2617936027374, 586.1931520973156, 576.4487364127756, 565.8993682963229, 554.5555460386685, 542.1537451301168, 528.4991171582906, 514.6049595719116, 500.3998050671282, 485.7204968397917, 470.52663995892016, 454.40059816404624, 436.91333413994886, 418.9548833262149, 400.1745611552601, 381.31362163932533, 361.8757170590586, 341.70581171795, 320.53080283507586, 297.4913821900067, 273.7613788713022, 250.19485889303263, 226.48185878325646, 202.6367579793443, 178.55975628550638, 153.96504684298, 130.66221757580985, 109.07867538353533, 89.41726990566812, 70.54023643445173, 54.61321767337844, 40.854645106126384, 29.201711246272684, 20.331382921733578])
    testDrivePeakHandleForce(rowingStatistics, 654.7240215864241) // Theoretical value: 659.2587883639692, error: -0.69%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.4588235294117647) // Theoretical value: 0.45569620253164556, error: 0.69%
    testDriveAverageHandleForce(rowingStatistics, 414.4282712578383) // Theoretical value: 443.3153946513404, error: -6.52%
    testDriveHandleVelocityCurve(rowingStatistics, [1.384236183175987, 1.382496500929195, 1.3808855728493112, 1.3793550536211092, 1.3780920452819017, 1.3773077699927152, 1.3772917222724403, 1.37810936974838, 1.3795304242238056, 1.3815511802787905, 1.3842001254804386, 1.387575795102947, 1.3916107273029699, 1.3963038662632368, 1.401543873569025, 1.4072921461276386, 1.4135014416620513, 1.4201674963518038, 1.4273218256780607, 1.434867195767575, 1.442713695983765, 1.4508910668131103, 1.4593251641037333, 1.4680743984080271, 1.4771226561827653, 1.4863457953397248, 1.4957164150424143, 1.5052661587235507, 1.5149622236538407, 1.524803801073662, 1.5347959319004463, 1.5448525109942697, 1.5549549239774207, 1.565117888532027, 1.575292627477843, 1.5854740158999063, 1.5956206321930284, 1.6056449707051936, 1.615586788203986, 1.6255698126925324, 1.6355712536695652, 1.645537858520128, 1.6553150857982522, 1.6648940617628618, 1.6743739217921134, 1.6838394403095367, 1.6932759855782824, 1.7025911163192384, 1.7115584064427392, 1.7201515603817454, 1.7286031930915893, 1.7370732602499896, 1.745503424399195, 1.7537758706017668, 1.761563350573743, 1.7688479455089232, 1.7760356112249092, 1.7831954549748434, 1.790308552015034, 1.7972398022539613, 1.803574400656267, 1.8092992031624766, 1.8149079168993365, 1.8204821112376874, 1.82598628461553, 1.8312845706857737, 1.8358926167699923, 1.839876044856666, 1.8436866148129345, 1.8474215371760379, 1.8510387254101879, 1.8543883542347035, 1.8570657849808458, 1.8590578747004525, 1.8607872306565032, 1.8623431135304036, 1.863697907624925, 1.8647179033348864, 1.864930151518131, 1.8643919587518059, 1.8635642993108334, 1.8625182923093908, 1.8613994016042368, 1.859921906468179, 1.8579516583078106, 1.8555104324061296, 1.8530154459725505])
    testDriveHandlePowerCurve(rowingStatistics, [22.15974214701591, 36.295641048661395, 54.15367346217673, 74.41873454325572, 97.43652548479699, 124.60751371381423, 156.9117597331978, 193.46641667424845, 231.74702553366166, 270.84446344630095, 310.61982377235336, 351.17482261145125, 391.18109090726637, 430.9851563586962, 470.0345064910896, 507.9315365210851, 545.2978350680851, 581.4947544888273, 616.3495514593009, 650.1109529187424, 682.6386108040331, 713.7753354170343, 743.7514177597304, 772.4907907230483, 799.7646647890984, 826.282124433475, 851.9694032962639, 876.5116560098168, 899.1540811327988, 920.2770790135448, 940.1912849530137, 958.7738658938107, 976.065772087568, 992.1689825429042, 1006.587897429118, 1019.711928297734, 1032.4389809274373, 1044.0997595624913, 1054.7369930735606, 1063.5928814239435, 1070.8477887936872, 1076.3673313652405, 1081.8755673020562, 1087.402065195641, 1091.247623554108, 1092.979709593626, 1091.930197785347, 1088.4450297854976, 1084.2530504979193, 1080.5531889217552, 1074.8087077216765, 1067.5552086939626, 1057.8023692529243, 1045.7095461822116, 1032.6163730919309, 1019.650163094953, 1005.0574304639498, 988.8809292272462, 970.622486413427, 949.8396488129594, 928.1283315346532, 905.3729685706138, 881.5379751148172, 856.5853309059902, 829.7292599686411, 800.1126475373662, 769.1561770583314, 736.271588830592, 703.0228202622678, 668.536993475927, 632.5106901876477, 594.3885879508645, 552.4610671917217, 508.93824717954845, 465.55939860406073, 421.78693004456306, 377.6537018540023, 332.96357436069775, 287.13405813737484, 243.60558776101874, 203.27512526087185, 166.54130084767286, 131.30355388810983, 101.57631993343166, 75.9059556245046, 54.18407986157036, 37.67436659195484])
    testRecoveryDuration(rowingStatistics, 2.136762902802226) // Theoretical value: 2.2028271432940296, error: -3.00%
    testDragFactor(rowingStatistics, 120.68721903767491) // Theoretical value: 120, error: 0.57%
  }, 60000)

  test('Biased_CurveFidelity_03: Test with the dromedaryLeft', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.systematicNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.87004523423396) // Theoretical value: 10.870586506158714, error: -0.0050%
    testTotalLinearDistance(rowingStatistics, 43.18743265776687) // Theoretical value: 43.13331321545164, error: 0.13%
    testTotalWork(rowingStatistics, 1612.508280543544) // Theoretical value: 1575.72003995195, error: 2.33%
    testTotalCalories(rowingStatistics, 2.4415592747990624) // Theoretical value: 2.4065679611817496, error: 1.45%
    testTotalCaloriesPerMinute(rowingStatistics, 14.497159181420772) // Theoretical value: 15.2247957780107, error: -4.78%
    testTotalCaloriesPerHour(rowingStatistics, 869.8295508852462) // Theoretical value: 913.487746680642, error: -4.78%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 528.7638380367114) // Theoretical value: 525.2400133173167, error: 0.67%
    testStrokeCalories(rowingStatistics, 0.7484792519730444) // Theoretical value: 0.744844024347473, error: 0.49%
    testCycleDistance(rowingStatistics, 11.676230933516925) // Theoretical value: 11.639699148683542, error: 0.31%
    testCycleStrokeRate(rowingStatistics, 20.416943024226814) // Theoretical value: 20.440246924647763, error: -0.11%
    testCycleDuration(rowingStatistics, 2.938735731828403) // Theoretical value: 2.9353852828289133, error: 0.11%
    testCycleLinearVelocity(rowingStatistics, 3.9728485481348974) // Theoretical value: 3.9653054121283993, error: 0.19%
    testCyclePace(rowingStatistics, 125.85428161733755) // Theoretical value: 126.09369217076832, error: -0.19%
    testCyclePower(rowingStatistics, 175.57557012164435) // Theoretical value: 174.57737526017073, error: 0.57%
    testDriveLastStartTime(rowingStatistics, 8.02621206469225) // Theoretical value: 8.073597708951855, error: -0.59%
    testDriveDuration(rowingStatistics, 0.8125700797765276) // Theoretical value: 0.7325581395348837, error: 10.92%
    testDriveLength(rowingStatistics, 1.3187882360994352) // Theoretical value: 1.1925698968828315, error: 10.58%
    testDriveDistance(rowingStatistics, 3.267573913075251) // Theoretical value: 2.9494099495362787, error: 10.79%
    testDriveHandleForceCurve(rowingStatistics, [17.647484924979437, 29.750970740547686, 44.74417921623346, 62.11202584117149, 81.92633313376238, 105.01460832324862, 132.31762197576234, 163.44618422887254, 195.51773288103783, 227.94522992074596, 260.62786094926247, 293.2481448048984, 325.0154938854144, 355.19509273926167, 384.0965641258248, 411.3502028130538, 437.22345545534773, 461.51671334913465, 483.73331588290847, 503.8080803030984, 522.4647310430528, 539.3934810799976, 554.3908585737144, 567.4995055451083, 578.9071944913458, 588.7393399744471, 597.277650119726, 604.4116177022017, 610.1038285096354, 614.2702573574857, 617.1994903418497, 618.8814691636538, 619.2004386357316, 618.0598047744136, 615.6202534805635, 611.9909726932044, 607.1476450017905, 601.0491665110823, 593.4041380620158, 583.9981390158879, 573.0662033296605, 561.1391394435511, 548.6748147799092, 536.0637197317483, 523.2278087831387, 509.93855535492145, 496.5364174833275, 484.6437963777381, 474.9886019069903, 468.24553977461096, 464.62970080435673, 463.1339786736705, 463.0749301006804, 465.2484631507794, 470.0000167768247, 476.79924447983575, 485.2856194320449, 493.41601879096925, 500.5199487235915, 505.11528867211973, 508.914244028114, 511.8641050643498, 512.1978997793377, 510.6790637619294, 506.93775443803, 500.0669315061273, 490.9913254357713, 480.18680359680417, 466.8049565092781, 452.34039975107856, 435.7751267364227, 417.35912450468027, 395.2811917425747, 369.9139693834095, 343.531379297702, 315.9528690189899, 287.3411827459345, 257.2370858649655, 225.97057013740374, 194.6852938084802, 164.8278181442428, 136.69645726464964, 109.81644259563541, 86.01715439577706, 66.41402305667289, 50.086338801734364, 37.05857557602304, 26.792001392268126])
    testDrivePeakHandleForce(rowingStatistics, 619.2004386357316) // Theoretical value: 625.8419774650974, error: -1.06%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.367816091954023) // Theoretical value: 0.34177215189873417, error: 7.62%
    testDriveAverageHandleForce(rowingStatistics, 405.29244514182193) // Theoretical value: 443.107349143589, error: -8.53%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3863433497203708, 1.3843697884785198, 1.3825571115176236, 1.3809092620011159, 1.3793809443241003, 1.378184839165764, 1.3775862337376383, 1.37786153210718, 1.3790507973958304, 1.381011218932951, 1.383710668062664, 1.3871939092978058, 1.3914793354191328, 1.3965600928802215, 1.4022699509810013, 1.4086044573253722, 1.4154655076306084, 1.4228115645176298, 1.4306240142722937, 1.4388836372316798, 1.4474653792725864, 1.456352886450863, 1.465502962747138, 1.4748914220154834, 1.484525596146116, 1.4943326481879953, 1.5042511439436481, 1.514214482085226, 1.5242129575119951, 1.5342045798296977, 1.54418893551842, 1.554179024790623, 1.5641171392626907, 1.5739739218473519, 1.5837655494172063, 1.5934779428398014, 1.60304228882865, 1.6124242004605727, 1.6215952207131812, 1.6305292633220223, 1.6392796304246071, 1.6477741279261942, 1.655981993950992, 1.6638466885665675, 1.6713129571435537, 1.6784420653260803, 1.685331971534511, 1.6919550488007278, 1.6981558661601597, 1.7039252945998553, 1.709294580529893, 1.7144450297059723, 1.7197068644816758, 1.7251222713622936, 1.7306076169058098, 1.7360880933892284, 1.7415926114857847, 1.7473029389647874, 1.7535324753831958, 1.7601877548145106, 1.7669414606054192, 1.7735072618859298, 1.7798441233493534, 1.7862203644989438, 1.792778703450753, 1.7994730293658652, 1.806008904286616, 1.8121030948836379, 1.8177648730990819, 1.823206184674995, 1.8286875300212966, 1.8340639017894673, 1.839140980341386, 1.843614435533501, 1.8474849596241394, 1.8510046630937642, 1.8542489373717852, 1.8571461695512885, 1.8595397601694696, 1.861093776784439, 1.8618025539235592, 1.861971196026061, 1.8617022636238674, 1.861138828626331, 1.8599727489615612, 1.8581837747221666, 1.8559785308425216, 1.8535558482050738, 1.851169374206882])
    testDriveHandlePowerCurve(rowingStatistics, [13.78782280603383, 24.430644972771653, 41.13241617189694, 61.787651500334626, 85.67614485867804, 112.90963025339511, 144.6666787674573, 182.3153613403026, 225.40059069213245, 270.0121826090492, 315.410246375333, 361.5413813021323, 408.0487336460136, 453.90366832812543, 498.0794052841767, 541.0401322709974, 582.2520236387329, 622.0865887002275, 660.2568931052945, 696.0359530077403, 729.2447540365181, 760.8930191233238, 790.4827446092289, 817.6663217541703, 842.4675417819778, 865.0799209993355, 885.6118256411905, 904.4064676371216, 921.2520193724823, 936.0240878711152, 948.5493348294816, 959.2385020007656, 968.0031130909454, 974.6053428090831, 978.8618262812404, 980.9772950867255, 981.0474096085862, 978.9795560535316, 974.6584558280119, 967.5628120864983, 957.336253494623, 944.2836634355065, 929.2363110196757, 912.9107736714267, 895.9302406422414, 878.2075640100107, 859.41575085777, 840.117298474342, 823.0007058169859, 809.3450934359419, 800.3695634940369, 796.5820811978025, 796.4546822998212, 798.8608752262211, 805.1625340824608, 815.9614330189829, 830.3900413480862, 847.9409890709594, 865.2210128242498, 881.0090847836525, 892.5091459404432, 902.5631074610483, 911.0383193522591, 914.8983192394421, 915.5345498105561, 912.2208166785309, 903.1253310393512, 889.7269003831806, 872.8667041039985, 851.0816837446579, 827.1892483496458, 799.2394292450031, 767.5822693959603, 728.7461111914964, 683.4104947907135, 635.878184999079, 585.8552716380287, 533.634576890949, 478.3425889560312, 420.5524218191537, 362.4655772239869, 306.90464968840183, 254.48810391896146, 204.3836453363516, 159.9895631193645, 123.40946005793343, 92.95916950452373, 68.69013948508722, 49.5965324510749])
    testRecoveryDuration(rowingStatistics, 2.125734601129124) // Theoretical value: 2.2028271432940296, error: -3.50%
    testDragFactor(rowingStatistics, 120.6641944819823) // Theoretical value: 120, error: 0.55%
  }, 60000)

  test('Biased_CurveFidelity_04: Test with the dromedaryRight', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.systematicNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.87358944669181) // Theoretical value: 10.87410565563565, error: -0.0047%
    testTotalLinearDistance(rowingStatistics, 43.06237855150887) // Theoretical value: 43.13331321545164, error: -0.16%
    testTotalWork(rowingStatistics, 1600.7573214215247) // Theoretical value: 1574.0746997527913, error: 1.70%
    testTotalCalories(rowingStatistics, 2.4306632361971983) // Theoretical value: 2.4052942329722957, error: 1.05%
    testTotalCaloriesPerMinute(rowingStatistics, 14.432939319124362) // Theoretical value: 15.214119219297727, error: -5.13%
    testTotalCaloriesPerHour(rowingStatistics, 865.9763591474618) // Theoretical value: 912.8471531578637, error: -5.13%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 523.4660905823132) // Theoretical value: 524.6915665842638, error: -0.23%
    testStrokeCalories(rowingStatistics, 0.7428518788750595) // Theoretical value: 0.7443216941255179, error: -0.20%
    testCycleDistance(rowingStatistics, 11.618448849776575) // Theoretical value: 11.635631712736465, error: -0.15%
    testCycleStrokeRate(rowingStatistics, 20.465571700989827) // Theoretical value: 20.440246924647763, error: 0.12%
    testCycleDuration(rowingStatistics, 2.9317529398457056) // Theoretical value: 2.9353852828289133, error: -0.12%
    testCycleLinearVelocity(rowingStatistics, 3.963087100689187) // Theoretical value: 3.963919755543259, error: -0.021%
    testCyclePace(rowingStatistics, 126.16427226972863) // Theoretical value: 126.13777039779518, error: 0.021%
    testCyclePower(rowingStatistics, 174.28457262384376) // Theoretical value: 174.39442357643793, error: -0.063%
    testDriveLastStartTime(rowingStatistics, 8.028607953631202) // Theoretical value: 8.073597708951855, error: -0.56%
    testDriveDuration(rowingStatistics, 0.7968144621087205) // Theoretical value: 0.7325581395348837, error: 8.77%
    testDriveLength(rowingStatistics, 1.2891525454005706) // Theoretical value: 1.1909252622776132, error: 8.25%
    testDriveDistance(rowingStatistics, 3.1887557596281555) // Theoretical value: 2.945342513589202, error: 8.26%
    testDriveHandleForceCurve(rowingStatistics, [23.76302459645471, 39.53900054649638, 58.7356855183455, 80.70943536276047, 105.4426403348521, 133.67996792887357, 166.20609308232213, 202.03818221667373, 238.01816040407084, 273.35093037734885, 308.37442342637326, 341.70697016028487, 371.9703101264525, 398.0839178279604, 421.31560832009035, 441.74354572131284, 459.2499214400655, 473.0995801702386, 483.11254173330553, 489.6327696029521, 493.30718877834454, 493.9491727118588, 491.0979459720898, 485.9055014123301, 479.7066154669864, 473.09447343343203, 466.4560098963603, 460.40997994387527, 455.8501843604767, 453.8069414341389, 454.30922190354795, 457.02190206587267, 462.55114722180576, 471.05878508781456, 482.0607069854841, 494.7030756408423, 508.22093210710847, 522.4372551953991, 536.7418238262002, 550.0156481623503, 561.8061731057409, 572.0048297577654, 582.0202865774039, 591.704651638821, 600.4295439807494, 606.7819440877751, 611.5206670730114, 614.4320773119867, 616.9720778018811, 619.4861241937767, 620.5205762855245, 620.0024412391494, 617.7560528408179, 613.8156435189944, 609.0187448506147, 604.2305773927375, 597.780435018176, 590.2701184997654, 581.3108819342783, 570.8864879492463, 559.4587847894813, 547.1124095926435, 534.0217603108933, 519.8924695993019, 504.4687761008762, 487.6684143893406, 469.3130734820415, 449.9316253985996, 429.9575209086675, 409.45091343625626, 387.9382043640558, 365.2380796242391, 340.45304259956924, 314.4253033086754, 288.0148718874552, 261.3459879092969, 234.18751122426315, 206.66019404269662, 179.23277269485988, 152.41239457857134, 127.23598759387784, 104.01558384370827, 81.90091615144529, 63.11974855186541, 47.046674252051915, 33.71679124064497])
    testDrivePeakHandleForce(rowingStatistics, 620.5205762855245) // Theoretical value: 629.3128125136484, error: -1.40%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.5882352941176471) // Theoretical value: 0.569620253164557, error: 3.27%
    testDriveAverageHandleForce(rowingStatistics, 410.5052019469435) // Theoretical value: 442.5849936783782, error: -7.25%
    testDriveHandleVelocityCurve(rowingStatistics, [1.385845937129698, 1.383831548617687, 1.3819671068294122, 1.380358251242562, 1.3790234973058142, 1.378185641364211, 1.3781160773763192, 1.3790896063744773, 1.381192351799429, 1.3842328317246375, 1.388127814187309, 1.3929098650932117, 1.3985008814559639, 1.404849607431212, 1.4117857613282219, 1.4192713764661342, 1.427119545875594, 1.435264724190636, 1.443699072766465, 1.4523271233856276, 1.4610154570554275, 1.4697142927122047, 1.47833921795172, 1.4868476599151286, 1.4951540853996412, 1.5032016512233746, 1.5109598928408854, 1.518329751296994, 1.5252412482666264, 1.5317746798794547, 1.5380675116519849, 1.544257995339351, 1.5504676741955639, 1.5567363564213246, 1.5631855659421154, 1.5699934030893223, 1.5771277989787815, 1.5845669199530072, 1.5923066420210714, 1.600314776920255, 1.608583547942283, 1.6170894689853466, 1.6257779334223417, 1.6345201167344297, 1.6433571006702474, 1.6521872754909255, 1.6611371152022845, 1.6702189584359017, 1.679327442962372, 1.6882724816243213, 1.6970240502049172, 1.7057556506388447, 1.7145595522161643, 1.7234190485540213, 1.7322298463205728, 1.7406163800220127, 1.7486601991571262, 1.756571656813175, 1.7645430128002275, 1.7724527148560654, 1.7802221825168256, 1.7874738110585573, 1.7942088529557885, 1.8008015954678267, 1.807351032350555, 1.8138037090681651, 1.8200252583734018, 1.825629770470322, 1.8306162089486446, 1.835360810017772, 1.839979041290675, 1.8443883133670267, 1.8484757649115384, 1.8519264822825603, 1.8547450871204005, 1.8572119290639304, 1.8594154251268413, 1.8613341192873512, 1.8628065893810781, 1.8634672006224684, 1.8633725246925679, 1.8628636320609409, 1.8620209110571713, 1.8609777308103275, 1.8595022810483766, 1.8575722840316278, 1.8552150145842354])
    testDriveHandlePowerCurve(rowingStatistics, [18.49578291947516, 32.88402312715211, 54.64159819216815, 81.07628814763646, 111.30020781953151, 145.31953289702398, 184.22651302593138, 229.2130954859394, 279.0535920491291, 329.472552178016, 379.44602949077654, 429.53777653302654, 477.8774989688052, 522.562344157213, 562.0092070032684, 597.9611833471213, 630.4208483632748, 659.1452118302469, 683.0134252179773, 701.6374480070506, 715.3610446707719, 725.0206260452107, 730.2244336947484, 730.187831757728, 726.5035955548065, 721.0957764727505, 714.8267748825936, 708.2340374969289, 702.2362925240088, 698.2597702217596, 697.985713182004, 701.5706482809533, 708.5976855525063, 720.0701875845776, 736.3522935595008, 756.8321298557848, 780.2099728334753, 805.3100770446073, 831.8803114868914, 858.9558720601964, 884.7461227447678, 908.4908461402522, 929.9528300311782, 951.3238667583045, 972.3820407702717, 992.022052393813, 1007.9480081588005, 1021.3734116207129, 1031.832649266397, 1041.6169808834957, 1051.2828515250694, 1058.4564793367056, 1063.0311080239248, 1064.6525488254101, 1063.269777842071, 1060.0680030274266, 1056.5939618004097, 1050.0441691503781, 1041.5570132635232, 1030.3460508597852, 1016.3047895463728, 1000.0179261778434, 981.6339288530945, 961.6672379823941, 939.6281916415778, 915.007337200847, 887.5688318995069, 856.7919186197407, 823.6521263732861, 789.1271838481651, 753.381099160034, 715.5086904376537, 675.1337386082369, 630.494005563815, 583.1787865781075, 534.9046558172015, 485.95076121355964, 435.9012049527105, 384.9679712255075, 333.9943931934937, 284.0010684803123, 237.02329397799207, 193.67919219280526, 152.41578109080353, 117.37131641139369, 87.39259814647605, 62.551897353246794])
    testRecoveryDuration(rowingStatistics, 2.1263315303363495) // Theoretical value: 2.2028271432940296, error: -3.47%
    testDragFactor(rowingStatistics, 120.05442933712357) // Theoretical value: 120, error: 0.045%
  }, 60000)

  test('Biased_CurveFidelity_05: Test with the camel', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.systematicNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.871787002167009) // Theoretical value: 10.872345897019452, error: -0.0051%
    testTotalLinearDistance(rowingStatistics, 43.06256329405996) // Theoretical value: 43.13331321545164, error: -0.16%
    testTotalWork(rowingStatistics, 1598.3828664669861) // Theoretical value: 1572.324101045934, error: 1.66%
    testTotalCalories(rowingStatistics, 2.428251646815809) // Theoretical value: 2.4034803495572725, error: 1.03%
    testTotalCaloriesPerMinute(rowingStatistics, 14.414580914052394) // Theoretical value: 15.202759641572607, error: -5.18%
    testTotalCaloriesPerHour(rowingStatistics, 864.8748548431437) // Theoretical value: 912.1655784943564, error: -5.18%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 522.9684837575253) // Theoretical value: 524.108033681978, error: -0.22%
    testStrokeCalories(rowingStatistics, 0.7431097472556145) // Theoretical value: 0.7437659485042932, error: -0.088%
    testCycleDistance(rowingStatistics, 11.65518103158575) // Theoretical value: 11.637665430710006, error: 0.15%
    testCycleStrokeRate(rowingStatistics, 20.404455098769883) // Theoretical value: 20.440246924647763, error: -0.18%
    testCycleDuration(rowingStatistics, 2.940534295552798) // Theoretical value: 2.9353852828289133, error: 0.18%
    testCycleLinearVelocity(rowingStatistics, 3.9637533476504174) // Theoretical value: 3.96461258383583, error: -0.022%
    testCyclePace(rowingStatistics, 126.14306596458216) // Theoretical value: 126.11572743287857, error: 0.022%
    testCyclePower(rowingStatistics, 174.37248039241805) // Theoretical value: 174.4858834326187, error: -0.065%
    testDriveLastStartTime(rowingStatistics, 8.027376106256611) // Theoretical value: 8.073597708951855, error: -0.57%
    testDriveDuration(rowingStatistics, 0.8046989225438974) // Theoretical value: 0.7325581395348837, error: 9.85%
    testDriveLength(rowingStatistics, 1.3039703907500029) // Theoretical value: 1.1917475795802228, error: 9.42%
    testDriveDistance(rowingStatistics, 3.225433879189736) // Theoretical value: 2.947376231562741, error: 9.43%
    testDriveHandleForceCurve(rowingStatistics, [27.33002040384632, 46.61820721307817, 70.77311264288015, 98.29294446797694, 129.58051950834357, 164.7583893358894, 205.64996159388554, 250.90947429922656, 296.7626696060361, 342.361572021264, 387.06239519258315, 429.89023365464095, 468.43409581660865, 502.0245215403508, 532.0644443269153, 558.8744738340174, 581.7347504916968, 600.5248359817956, 614.0268483522008, 623.2515518096317, 629.0853348152251, 631.7824959741238, 631.3280874048428, 626.9381875586001, 618.5411308394052, 605.8808110289636, 589.7403688937112, 570.826880791947, 549.360549743913, 525.057340210408, 496.1354320748916, 462.00509605126484, 424.49892739688573, 384.62841626286274, 344.0288227134839, 304.8024780271793, 268.4969779090181, 236.32124158483037, 209.09125688008365, 189.7442634770308, 179.56619768156503, 178.21805842545805, 186.50901871498112, 204.03393321373068, 228.36072085814965, 258.93135056002205, 293.6239639958234, 330.4377537384767, 368.46300545083443, 406.36502233665516, 442.721481986261, 474.7309865179248, 502.06770831882466, 526.7493086750463, 550.3458685492421, 572.1500779998311, 591.8270497059281, 606.8217822255062, 617.8343083592121, 625.430311531679, 631.19500495354, 635.4809977024794, 636.6454552364453, 634.7811606585516, 630.0022493617338, 621.8040148454147, 610.3855768172062, 596.4455071775391, 579.6503284044187, 560.6182972953862, 539.245847029625, 515.8362340733499, 488.1040251169369, 456.63629345366223, 423.41780373524244, 388.68673154406304, 352.39165939261784, 314.78457687504505, 276.3192993694307, 237.73051426355033, 200.0306537308827, 164.78958163065224, 131.42112391139864, 101.31660071048205, 75.67210074481744, 54.59417110497327, 37.1710283354029])
    testDrivePeakHandleForce(rowingStatistics, 636.6454552364453) // Theoretical value: 659.2467843566434, error: -3.43%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.7209302325581395) // Theoretical value: 0.7215189873417721, error: -0.082%
    testDriveAverageHandleForce(rowingStatistics, 405.39728583967286) // Theoretical value: 442.2231646577722, error: -8.33%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3860293561022718, 1.3839310706445391, 1.3818821231861196, 1.3800846988865934, 1.3787423214135872, 1.3780680133870649, 1.378436914310877, 1.3799798433901767, 1.3828547214065752, 1.3869143986539934, 1.3921581583420848, 1.3986411722015395, 1.4061614093573633, 1.414526970785373, 1.4235078569989839, 1.4331316468238375, 1.443378585035788, 1.4540655095407802, 1.4651509728900642, 1.4763282263541535, 1.4874971253441451, 1.4986854604971218, 1.50979156465581, 1.5207662615262625, 1.5315909215395023, 1.5422739852129705, 1.5527494085053142, 1.562831484836923, 1.5724357642396127, 1.5814747881264557, 1.589958395762883, 1.597980118082305, 1.6054811772261517, 1.61222908398145, 1.6180564797802233, 1.6228553762685014, 1.6266315513381555, 1.6294462068029307, 1.6313227994519712, 1.6322273076238587, 1.6321064779041246, 1.6312598816200938, 1.630273201635226, 1.6296877104028076, 1.6298019573831606, 1.63069710257713, 1.632392106441367, 1.6350328788107305, 1.6386414458451892, 1.6431899528578686, 1.6486063346049318, 1.6547816911963853, 1.6614742376826745, 1.6686059160533802, 1.6762405494912842, 1.6842300041274743, 1.6925089032671892, 1.7010388153833704, 1.7098345012486906, 1.7188600244589267, 1.7280228260988122, 1.737062103501309, 1.7459709218104247, 1.7549098880447076, 1.7639095246620913, 1.7729024029201783, 1.781732193449397, 1.7900816725964799, 1.7980399395496127, 1.805664186822223, 1.8131818664496404, 1.820415358486787, 1.8272170089694098, 1.8333997885526738, 1.838933560927279, 1.8440012995757609, 1.8485679599162437, 1.8525759130120847, 1.8559510610079313, 1.8584007695518312, 1.85996982372352, 1.8608125627196972, 1.86101976093952, 1.8606833322480067, 1.8596527783071657, 1.8580588747756297, 1.8559752636042366, 1.8536151254080568])
    testDriveHandlePowerCurve(rowingStatistics, [20.659534435828093, 37.822864398232134, 64.42086716273894, 97.67288985101621, 135.52064243435532, 178.57076909252683, 227.10904580299348, 283.792801793526, 346.97135118032713, 411.5844194596093, 476.62145559222387, 541.36140212729, 604.4950568247762, 662.6126625680525, 714.635850818845, 762.5183933146423, 806.6674472551646, 845.8804363912877, 879.8595476833741, 906.5051679616354, 927.0848916831046, 942.8010446995418, 953.8598831189253, 960.1024552791882, 960.2128364311818, 953.9598948778269, 940.7810709499432, 921.6648163864334, 897.5886025465995, 868.7998590112879, 834.8193263244665, 792.8145563318507, 741.740485492866, 684.3895168681892, 622.3505012417301, 558.3090245319006, 495.8013276850647, 437.5013821918998, 385.5162293921311, 341.28445926506754, 309.68284156600896, 292.91913437300013, 290.5441246984853, 303.95145567909196, 332.5349037243233, 372.38716584580936, 422.6774927643824, 480.0848351399094, 541.4689985478541, 605.4547085566252, 669.9359499860843, 732.607402690195, 788.7533039292132, 837.7531483601537, 882.9585506176137, 926.9090244582285, 968.3691010197308, 1006.7207835436069, 1037.56481935839, 1061.9706943778795, 1080.7578544608323, 1096.4249230241153, 1109.5313433516062, 1117.255404573162, 1119.6965353616763, 1116.9325017385352, 1107.8882312661622, 1092.6400342777117, 1072.4328436701403, 1046.6538388795993, 1016.5029306558678, 981.6514219329459, 942.5447407415509, 894.8898164411012, 839.723805169377, 780.7829803513015, 718.5138383769213, 652.8323001371226, 584.2247694401725, 513.5119985901729, 442.17158270847744, 372.2195533914602, 306.67666781159994, 244.53309476723945, 188.41369799988567, 140.6032183618236, 101.32543110780755, 68.90078034947429])
    testRecoveryDuration(rowingStatistics, 2.1260212204343505) // Theoretical value: 2.2028271432940296, error: -3.49%
    testDragFactor(rowingStatistics, 120.05730522201253) // Theoretical value: 120, error: 0.048%
  }, 60000)

  test('Biased_CurveFidelity_06: Test with the alps', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.systematicNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.87180161253345) // Theoretical value: 10.872345897019454, error: -0.0050%
    testTotalLinearDistance(rowingStatistics, 43.18740911224946) // Theoretical value: 43.13331321545164, error: 0.13%
    testTotalWork(rowingStatistics, 1612.6719196854804) // Theoretical value: 1576.151429687442, error: 2.32%
    testTotalCalories(rowingStatistics, 2.4418614864591976) // Theoretical value: 2.4071254244539473, error: 1.44%
    testTotalCaloriesPerMinute(rowingStatistics, 14.497451655173524) // Theoretical value: 15.227595051888226, error: -4.79%
    testTotalCaloriesPerHour(rowingStatistics, 869.8470993104114) // Theoretical value: 913.6557031132935, error: -4.79%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 528.0744579232608) // Theoretical value: 525.383809895814, error: 0.51%
    testStrokeCalories(rowingStatistics, 0.7475319458604957) // Theoretical value: 0.7449809734698514, error: 0.34%
    testCycleDistance(rowingStatistics, 11.65786209433039) // Theoretical value: 11.637665430710003, error: 0.17%
    testCycleStrokeRate(rowingStatistics, 20.441212058334123) // Theoretical value: 20.440246924647763, error: 0.0047%
    testCycleDuration(rowingStatistics, 2.935246688345826) // Theoretical value: 2.9353852828289133, error: -0.0047%
    testCycleLinearVelocity(rowingStatistics, 3.9713120139180313) // Theoretical value: 3.964612583835829, error: 0.17%
    testCyclePace(rowingStatistics, 125.9029757036663) // Theoretical value: 126.11572743287861, error: -0.17%
    testCyclePower(rowingStatistics, 175.37192211835205) // Theoretical value: 174.48588343261864, error: 0.51%
    testDriveLastStartTime(rowingStatistics, 8.027397575875874) // Theoretical value: 8.073597708951855, error: -0.57%
    testDriveDuration(rowingStatistics, 0.8047030535457402) // Theoretical value: 0.7325581395348837, error: 9.85%
    testDriveLength(rowingStatistics, 1.3039703907500029) // Theoretical value: 1.1917475795802224, error: 9.42%
    testDriveDistance(rowingStatistics, 3.230855866280906) // Theoretical value: 2.9473762315627403, error: 9.62%
    testDriveHandleForceCurve(rowingStatistics, [18.972608695134543, 31.701543835732565, 47.26876443697188, 65.10627261375811, 85.21671420735765, 108.36304709245165, 135.33048218014048, 164.87154074441656, 194.84251184781678, 224.33416646506416, 253.45880673855294, 281.420278395612, 306.7777022368009, 328.73786649693267, 348.2815945059644, 365.5078027210669, 380.86677181360375, 394.10703336505503, 405.29425735090416, 415.9237323234645, 426.20856161204586, 436.5009732658754, 446.98876693284234, 458.47073760985364, 472.91754757026376, 490.4171534185721, 510.04879935804956, 530.6819518932425, 551.6569178079096, 573.1180068883191, 594.5690596290011, 615.0973880803563, 634.5245204862862, 652.3763943849187, 668.3490556182393, 682.1277026499167, 692.9860956105213, 701.3553756017294, 707.0856022522657, 710.7400145732386, 712.2693796800667, 711.5843190258905, 709.1995624789814, 705.0748797935395, 698.4304658172593, 688.8336186898104, 676.6424006242748, 662.0675108428152, 645.7801576906342, 628.0239788613192, 609.1813652338767, 588.8621145985146, 567.639292506947, 546.2763608565427, 526.791567124971, 509.8654645383636, 495.30531989443455, 482.01606606152524, 469.7652808093486, 458.5130930537807, 450.04464922210116, 444.22660800280937, 439.0849540046877, 434.17870145406397, 428.34414588421157, 420.9540380329192, 412.2897992070215, 402.24752348374074, 390.448773985633, 377.9199607119452, 363.69034485093664, 347.7771859412232, 328.04250704676093, 306.4003729241065, 283.9738534258605, 260.6228104428042, 236.50040259067558, 211.3810174980416, 184.9729668018275, 158.75305654660502, 133.9659980607495, 110.92546814523232, 88.85384710376394, 69.79440370420676, 54.45436348600517, 40.74409605032432, 30.230312342178127])
    testDrivePeakHandleForce(rowingStatistics, 712.2693796800667) // Theoretical value: 729.2436996138313, error: -2.33%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.46511627906976744) // Theoretical value: 0.45569620253164556, error: 2.07%
    testDriveAverageHandleForce(rowingStatistics, 409.3741204878571) // Theoretical value: 443.24871408343733, error: -7.64%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3861447104329971, 1.3841644066475083, 1.3823609587056302, 1.3807539512477214, 1.3793109033144404, 1.3782341770750812, 1.3777799823095846, 1.3782200595698553, 1.3796696456462685, 1.381873070922103, 1.3847521419609965, 1.388308835832493, 1.392573695429088, 1.397561441229292, 1.4031063303014628, 1.4091008834489698, 1.4153637727846575, 1.4218217512217828, 1.4284668527599926, 1.4352449900642428, 1.4420658934793869, 1.4488298364496703, 1.4555719955907904, 1.46232025561729, 1.4691787862903039, 1.4762139409192423, 1.4834745231967532, 1.4910067133353084, 1.4989318922137647, 1.5073615898912116, 1.5163654010432477, 1.5259571552301912, 1.5359950981437174, 1.5464393716535227, 1.557251939616482, 1.5683524472624162, 1.5796431337694459, 1.5909181965426065, 1.6021211944371403, 1.6133308230717343, 1.6245842300372497, 1.6358716301831553, 1.6470712765335564, 1.6581033483386312, 1.6689041656240118, 1.6794870627654361, 1.689923237012053, 1.7000925449906685, 1.7099125656261231, 1.7192310596312215, 1.7280297079195999, 1.7364410668580035, 1.7445278560434734, 1.7522449544661127, 1.759471389853398, 1.7659644471196732, 1.7717515451705923, 1.7771664827379556, 1.7825620896652248, 1.7879259336244082, 1.793205429793522, 1.7981213375776972, 1.802732941708182, 1.8074472875400167, 1.812391889014478, 1.8175328937879645, 1.8226567076296005, 1.8272820356579977, 1.8314574672682604, 1.8355185382019996, 1.8396792314953798, 1.8437965873017397, 1.8477255139547974, 1.8510827182765712, 1.853778979324871, 1.8562209037186692, 1.858487090627351, 1.8605213870349364, 1.8621510691322172, 1.8629569133363488, 1.86298413322863, 1.8626094965302151, 1.8619304269799541, 1.861061492065245, 1.8597130969461784, 1.8578295401933276, 1.8554855894023505, 1.8530116803863288])
    testDriveHandlePowerCurve(rowingStatistics, [14.873838343315704, 26.261209657056263, 43.82297652921183, 65.2665332669467, 89.80179169031891, 117.44858797861995, 149.30043710605074, 186.51518521193046, 227.46826019600354, 269.24762019331877, 310.64721752753235, 351.87910091469325, 391.8984770540601, 428.74068767507407, 461.25418149164346, 490.7639025073703, 517.3265026415196, 541.5246604822053, 562.9688336015575, 581.6965523646932, 599.7894286723181, 617.5036806138296, 635.3585927339326, 653.6407279192913, 673.5754818312652, 698.1274766285622, 727.5213528351253, 760.4861839714657, 795.456102315032, 831.5464487014161, 869.0563163603127, 907.2869108193604, 944.7865729724311, 981.2537007595653, 1015.9144055159215, 1048.2068770043904, 1077.5183418448673, 1102.4841894577928, 1123.656312083952, 1140.7629966638208, 1154.6570193321284, 1165.1812712667754, 1172.030092699235, 1175.9261691866914, 1176.7024039642874, 1173.0049315813242, 1164.0759386590105, 1150.354700925919, 1132.077556082939, 1110.245304795286, 1085.2440927582304, 1057.807539756728, 1027.2863622857728, 994.6430862520117, 961.1576278803176, 930.2951785851557, 903.3549246249676, 880.2400132381902, 859.2235659708435, 839.9055282753869, 822.208168095462, 809.2348866289301, 800.8219398299519, 793.6229091154058, 786.901956898184, 778.529575006065, 767.2547010244662, 753.3697435760333, 736.6992305744619, 716.675962868872, 695.2515028893155, 670.5710166707498, 642.5967796349998, 607.2338156543794, 567.9985705840099, 527.1182028386237, 484.3641287309708, 440.0140570623246, 393.62338772823404, 344.5966672837995, 295.7544254478726, 249.52634020010044, 206.5355042666037, 165.36247326666808, 129.79756666226217, 101.16692507672532, 75.60008307460201, 56.01712187178307])
    testRecoveryDuration(rowingStatistics, 2.1260311388561046) // Theoretical value: 2.2028271432940296, error: -3.49%
    testDragFactor(rowingStatistics, 120.66377621056547) // Theoretical value: 120, error: 0.55%
  }, 60000)

  test('Biased_CurveFidelity_07: Test with the artificialStroke', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.systematicNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.877959501265988) // Theoretical value: 10.878538750838393, error: -0.0053%
    testTotalLinearDistance(rowingStatistics, 43.33556715611815) // Theoretical value: 43.279900516098884, error: 0.13%
    testTotalWork(rowingStatistics, 1628.65083981616) // Theoretical value: 1594.8052726033193, error: 2.12%
    testTotalCalories(rowingStatistics, 2.4575926630256513) // Theoretical value: 2.4254070602873132, error: 1.33%
    testTotalCaloriesPerMinute(rowingStatistics, 14.576406232914612) // Theoretical value: 15.348639228172075, error: -5.03%
    testTotalCaloriesPerHour(rowingStatistics, 874.5843739748767) // Theoretical value: 920.9183536903246, error: -5.03%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 534.1587298725462) // Theoretical value: 531.6017575344398, error: 0.48%
    testStrokeCalories(rowingStatistics, 0.7527813411998016) // Theoretical value: 0.7509028283637807, error: 0.25%
    testCycleDistance(rowingStatistics, 11.67702007655928) // Theoretical value: 11.679372789786374, error: -0.020%
    testCycleStrokeRate(rowingStatistics, 20.486871205403386) // Theoretical value: 20.440246924647763, error: 0.23%
    testCycleDuration(rowingStatistics, 2.9287048958542328) // Theoretical value: 2.9353852828289133, error: -0.23%
    testCycleLinearVelocity(rowingStatistics, 3.986802028882443) // Theoretical value: 3.9788210624707614, error: 0.20%
    testCyclePace(rowingStatistics, 125.41380193391672) // Theoretical value: 125.66536472728706, error: -0.20%
    testCyclePower(rowingStatistics, 177.43209390472975) // Theoretical value: 176.36859538921746, error: 0.60%
    testDriveLastStartTime(rowingStatistics, 8.024478334860863) // Theoretical value: 8.073597708951855, error: -0.61%
    testDriveDuration(rowingStatistics, 0.7882962543938365) // Theoretical value: 0.7325581395348837, error: 7.61%
    testDriveLength(rowingStatistics, 1.2891525454005721) // Theoretical value: 1.2086116106115072, error: 6.66%
    testDriveDistance(rowingStatistics, 3.1944226133842077) // Theoretical value: 2.989083590639109, error: 6.87%
    testDriveHandleForceCurve(rowingStatistics, [18.399254059173852, 27.918943762345695, 39.58663511672874, 54.426489593179774, 74.13565252861596, 98.3008582197873, 125.05602486298449, 153.46576563769992, 183.23975910000732, 214.44893645745213, 247.07443477713213, 280.39706329456305, 313.3774017983098, 345.4148220421851, 376.6442449482843, 406.6082683198006, 434.9076579207719, 461.8858203594463, 487.78960793407947, 512.385649680572, 535.7827776256161, 557.7018703962149, 577.9425298749961, 597.0534661561765, 615.3011709910835, 632.4308760071415, 648.116900151337, 662.4853777797701, 675.3422306967125, 686.796948619462, 697.3552234304368, 706.862841745355, 715.2341058045051, 722.4060962140632, 728.7495457458605, 734.1647536421375, 737.6760400535651, 739.3342567723668, 738.8228065869496, 736.218765798294, 732.3991121174497, 727.0458517055348, 719.2893942598455, 709.0315074958928, 696.1660805661126, 681.5174415395205, 666.3145748432436, 650.8807134538506, 634.9309427387527, 617.9736352707698, 600.2861707683644, 581.8846216236495, 564.1942205237027, 547.7485964588686, 531.5370624333151, 514.7474847853365, 497.5709755502156, 479.4417818794895, 461.9553496524108, 445.16928364431436, 428.79764097570086, 412.30417716453184, 395.4984513932039, 377.84037673481816, 360.26427366893444, 343.11285232287145, 326.4196114773892, 309.98410264054155, 293.41000688306957, 276.014866457084, 258.3191415270845, 240.81694592115662, 223.80297162300974, 207.19279165948996, 190.55674152051907, 173.48974306787744, 155.34938157645044, 137.45287463805172, 120.52360671949236, 104.66783733137399, 88.88987669544782, 74.38256260970158, 59.53480855162907, 46.30278549508124, 35.43058280327083, 26.808324209974675])
    testDrivePeakHandleForce(rowingStatistics, 739.3342567723668) // Theoretical value: 759.5927221482012, error: -2.67%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.43529411764705883) // Theoretical value: 0.45, error: -3.27%
    testDriveAverageHandleForce(rowingStatistics, 418.9359768777157) // Theoretical value: 442.9016444865949, error: -5.41%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3867132367399604, 1.3848988050634532, 1.3829596146818992, 1.3810648443863043, 1.379441448533937, 1.3783149446338656, 1.3778083616122812, 1.377916087043665, 1.378601447501856, 1.3800238058659722, 1.3822779991025729, 1.3854078814256645, 1.389372222273503, 1.3940896873654707, 1.3994772137761384, 1.4055433545280325, 1.4122495963577586, 1.4194852693798052, 1.4271689836306247, 1.4353371416783898, 1.4439350102626063, 1.4529739760262188, 1.4624356897634325, 1.4722695090412345, 1.482332609849159, 1.4926360703097934, 1.5031870431109486, 1.5139764630172012, 1.525005426222736, 1.5362140919201004, 1.5475046554009184, 1.5589168941870974, 1.5704254698379492, 1.5820164215642691, 1.5936750171364427, 1.6053267029509162, 1.6168713025466346, 1.6284212443652422, 1.6400050751872886, 1.651613539754228, 1.6631318597372875, 1.67440591360566, 1.6854142768746414, 1.6961921298292422, 1.7067745448100256, 1.7171134095816205, 1.7270762776194866, 1.736444744147828, 1.745196061246158, 1.7536763774180495, 1.7619648772532575, 1.7700566190244, 1.7778427162583696, 1.7849852227780918, 1.7915640172010492, 1.797943202222795, 1.8042549970252804, 1.8104701449193132, 1.816438027227234, 1.8217267444031844, 1.8263858537166098, 1.8308805780481732, 1.8353787080542372, 1.8398160115623858, 1.8440635912775172, 1.8475994021943531, 1.8504972947647802, 1.8532402510568031, 1.856034178159747, 1.8587694341395196, 1.8613717788151403, 1.8632290393963866, 1.8644658315763472, 1.8655627165483202, 1.866688598411468, 1.867750510335434, 1.8686825530206062, 1.8689476434285635, 1.8685898886518284, 1.8680549264196626, 1.8674793445882445, 1.8668577163142455, 1.8660328248802578, 1.8645840667754674, 1.862533065793193, 1.8603762701841842, 1.858265955715904])
    testDriveHandlePowerCurve(rowingStatistics, [14.849250666526112, 25.48110496060876, 38.61077170789922, 54.671710067262396, 75.07815564303316, 102.18227781037481, 135.43974440888627, 172.31670844043887, 211.5681266501137, 252.87522973915597, 296.4280467960817, 342.2988692390301, 389.5758909485311, 436.8762041004092, 483.4001727485779, 529.3898155082894, 574.2323628103655, 617.345013959007, 659.1891167957882, 700.142541592524, 739.851578329929, 778.4784326930628, 815.6031195152449, 850.8871647131097, 885.0318227067715, 918.420721925145, 950.661898477242, 981.2337321127937, 1010.2937959073687, 1037.4702516650452, 1062.8214753037628, 1087.1188390553261, 1110.0754103589372, 1131.512100645563, 1151.2805477634176, 1169.8811055491801, 1187.0499215051918, 1201.2473350824505, 1212.5119333665036, 1220.249750838225, 1224.428885135607, 1226.3334044489925, 1225.3734584069916, 1220.0530096131927, 1210.1569284622688, 1195.3961122359508, 1177.032606066831, 1157.018441435645, 1135.9144574607492, 1113.463395572723, 1088.8478404156112, 1062.5405098773547, 1034.4993362563628, 1007.0783464116133, 981.326675888087, 955.6734481314522, 928.7357216301378, 900.8373962120429, 870.8762844474898, 841.556415181921, 813.0508821571327, 785.0772727752843, 756.7343080096038, 727.6443834213444, 696.7616820512588, 665.6240566627062, 634.9294050225011, 604.9339627242209, 575.3410891870242, 545.3815524649157, 513.7662829566458, 481.3077259252089, 448.99496733456544, 417.51847971260867, 386.76442186381263, 355.9124512228069, 324.1972559989702, 290.3398606053917, 256.8430517147908, 225.1447172822137, 195.46502425906326, 165.94475221111858, 138.80030342841405, 111.0076554438954, 86.24046902291825, 65.91421548600088, 49.81699620919039])
    testRecoveryDuration(rowingStatistics, 2.141350015624514) // Theoretical value: 2.2028271432940296, error: -2.79%
    testDragFactor(rowingStatistics, 120.69562675282054) // Theoretical value: 120, error: 0.58%
  }, 60000)

  test('Biased_CurveFidelity_08: Test with the cleanSimulatorDrive', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.871788079105048) // Theoretical value: 10.872345897019454, error: -0.0051%
    testTotalLinearDistance(rowingStatistics, 43.18830755485958) // Theoretical value: 43.13331321545164, error: 0.13%
    testTotalWork(rowingStatistics, 1612.3079821011281) // Theoretical value: 1576.501619987966, error: 2.27%
    testTotalCalories(rowingStatistics, 2.4415137514503047) // Theoretical value: 2.4074589390258745, error: 1.41%
    testTotalCaloriesPerMinute(rowingStatistics, 14.473405441316471) // Theoretical value: 15.229867425289282, error: -4.97%
    testTotalCaloriesPerHour(rowingStatistics, 868.4043264789883) // Theoretical value: 913.7920455173569, error: -4.97%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 528.3253693116283) // Theoretical value: 525.5005399959887, error: 0.54%
    testStrokeCalories(rowingStatistics, 0.7477757390698365) // Theoretical value: 0.7450921449938273, error: 0.36%
    testCycleDistance(rowingStatistics, 11.658447523695667) // Theoretical value: 11.637665430710003, error: 0.18%
    testCycleStrokeRate(rowingStatistics, 20.440808431298045) // Theoretical value: 20.440246924647763, error: 0.0027%
    testCycleDuration(rowingStatistics, 2.935304648133716) // Theoretical value: 2.9353852828289133, error: -0.0027%
    testCycleLinearVelocity(rowingStatistics, 3.9714908907085613) // Theoretical value: 3.964612583835829, error: 0.17%
    testCyclePace(rowingStatistics, 125.89730500698543) // Theoretical value: 126.11572743287861, error: -0.17%
    testCyclePower(rowingStatistics, 175.395620014278) // Theoretical value: 174.48588343261864, error: 0.52%
    testDriveLastStartTime(rowingStatistics, 8.038114568683998) // Theoretical value: 8.073597708951855, error: -0.44%
    testDriveDuration(rowingStatistics, 0.793966036810362) // Theoretical value: 0.7325581395348837, error: 8.38%
    testDriveLength(rowingStatistics, 1.2891525454005721) // Theoretical value: 1.1917475795802224, error: 8.17%
    testDriveDistance(rowingStatistics, 3.1943484366589) // Theoretical value: 2.9473762315627403, error: 8.38%
    testDriveHandleForceCurve(rowingStatistics, [26.25369469236746, 39.21662629180516, 53.95183375584861, 70.70393143795083, 90.47180044186733, 113.92775923629583, 140.38538661816966, 167.98978947061235, 196.04374221709674, 224.40384020666167, 253.08514594361085, 281.0995080969232, 308.66143593234534, 335.3690992877368, 360.928281962441, 385.7780537011, 409.4550508884337, 431.8224105951011, 453.0809226361669, 473.16291008005715, 491.95653053736515, 509.654349869665, 526.1932171562515, 541.4341601501663, 555.9151356462221, 569.606240011817, 582.2967924510367, 593.5158428994926, 603.5380278863084, 612.5839047467574, 620.6248551693407, 627.7132263042638, 633.9260382957418, 638.9847066324038, 643.1590288276981, 647.0453941852384, 650.2681343709041, 652.8507170116745, 654.2892671353488, 654.7240215864241, 654.112772788615, 653.5768184462218, 653.1358902465257, 651.7347226634571, 649.0997202160236, 644.8625074030293, 639.2873892931863, 633.4887821628033, 628.1732457818734, 621.7787355809473, 614.5712061334283, 606.0156367880065, 596.2617936027374, 586.1931520973156, 576.4487364127756, 565.8993682963229, 554.5555460386685, 542.1537451301168, 528.4991171582906, 514.6049595719116, 500.3998050671282, 485.7204968397917, 470.52663995892016, 454.40059816404624, 436.91333413994886, 418.9548833262149, 400.1745611552601, 381.31362163932533, 361.8757170590586, 341.70581171795, 320.53080283507586, 297.4913821900067, 273.7613788713022, 250.19485889303263, 226.48185878325646, 202.6367579793443, 178.55975628550638, 153.96504684298, 130.66221757580985, 109.07867538353533, 89.41726990566812, 70.54023643445173, 54.61321767337844, 40.854645106126384, 29.201711246272684, 20.331382921733578])
    testDrivePeakHandleForce(rowingStatistics, 654.7240215864241) // Theoretical value: 659.2587883639692, error: -0.69%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.4588235294117647) // Theoretical value: 0.45569620253164556, error: 0.69%
    testDriveAverageHandleForce(rowingStatistics, 414.4282712578383) // Theoretical value: 443.3153946513404, error: -6.52%
    testDriveHandleVelocityCurve(rowingStatistics, [1.384236183175987, 1.382496500929195, 1.3808855728493112, 1.3793550536211092, 1.3780920452819017, 1.3773077699927152, 1.3772917222724403, 1.37810936974838, 1.3795304242238056, 1.3815511802787905, 1.3842001254804386, 1.387575795102947, 1.3916107273029699, 1.3963038662632368, 1.401543873569025, 1.4072921461276386, 1.4135014416620513, 1.4201674963518038, 1.4273218256780607, 1.434867195767575, 1.442713695983765, 1.4508910668131103, 1.4593251641037333, 1.4680743984080271, 1.4771226561827653, 1.4863457953397248, 1.4957164150424143, 1.5052661587235507, 1.5149622236538407, 1.524803801073662, 1.5347959319004463, 1.5448525109942697, 1.5549549239774207, 1.565117888532027, 1.575292627477843, 1.5854740158999063, 1.5956206321930284, 1.6056449707051936, 1.615586788203986, 1.6255698126925324, 1.6355712536695652, 1.645537858520128, 1.6553150857982522, 1.6648940617628618, 1.6743739217921134, 1.6838394403095367, 1.6932759855782824, 1.7025911163192384, 1.7115584064427392, 1.7201515603817454, 1.7286031930915893, 1.7370732602499896, 1.745503424399195, 1.7537758706017668, 1.761563350573743, 1.7688479455089232, 1.7760356112249092, 1.7831954549748434, 1.790308552015034, 1.7972398022539613, 1.803574400656267, 1.8092992031624766, 1.8149079168993365, 1.8204821112376874, 1.82598628461553, 1.8312845706857737, 1.8358926167699923, 1.839876044856666, 1.8436866148129345, 1.8474215371760379, 1.8510387254101879, 1.8543883542347035, 1.8570657849808458, 1.8590578747004525, 1.8607872306565032, 1.8623431135304036, 1.863697907624925, 1.8647179033348864, 1.864930151518131, 1.8643919587518059, 1.8635642993108334, 1.8625182923093908, 1.8613994016042368, 1.859921906468179, 1.8579516583078106, 1.8555104324061296, 1.8530154459725505])
    testDriveHandlePowerCurve(rowingStatistics, [22.15974214701591, 36.295641048661395, 54.15367346217673, 74.41873454325572, 97.43652548479699, 124.60751371381423, 156.9117597331978, 193.46641667424845, 231.74702553366166, 270.84446344630095, 310.61982377235336, 351.17482261145125, 391.18109090726637, 430.9851563586962, 470.0345064910896, 507.9315365210851, 545.2978350680851, 581.4947544888273, 616.3495514593009, 650.1109529187424, 682.6386108040331, 713.7753354170343, 743.7514177597304, 772.4907907230483, 799.7646647890984, 826.282124433475, 851.9694032962639, 876.5116560098168, 899.1540811327988, 920.2770790135448, 940.1912849530137, 958.7738658938107, 976.065772087568, 992.1689825429042, 1006.587897429118, 1019.711928297734, 1032.4389809274373, 1044.0997595624913, 1054.7369930735606, 1063.5928814239435, 1070.8477887936872, 1076.3673313652405, 1081.8755673020562, 1087.402065195641, 1091.247623554108, 1092.979709593626, 1091.930197785347, 1088.4450297854976, 1084.2530504979193, 1080.5531889217552, 1074.8087077216765, 1067.5552086939626, 1057.8023692529243, 1045.7095461822116, 1032.6163730919309, 1019.650163094953, 1005.0574304639498, 988.8809292272462, 970.622486413427, 949.8396488129594, 928.1283315346532, 905.3729685706138, 881.5379751148172, 856.5853309059902, 829.7292599686411, 800.1126475373662, 769.1561770583314, 736.271588830592, 703.0228202622678, 668.536993475927, 632.5106901876477, 594.3885879508645, 552.4610671917217, 508.93824717954845, 465.55939860406073, 421.78693004456306, 377.6537018540023, 332.96357436069775, 287.13405813737484, 243.60558776101874, 203.27512526087185, 166.54130084767286, 131.30355388810983, 101.57631993343166, 75.9059556245046, 54.18407986157036, 37.67436659195484])
    testRecoveryDuration(rowingStatistics, 2.136762902802226) // Theoretical value: 2.2028271432940296, error: -3.00%
    testDragFactor(rowingStatistics, 120.68721903767491) // Theoretical value: 120, error: 0.57%
  }, 60000)
})

describe('Test of Curve fidelity with random and systematic noisy data', () => {
  test('RandomAndSystematic_CurveFidelity_01: Test with the Pyramid', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.systematicPlusRandomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.871909110635482) // Theoretical value: 10.872345897019454, error: -0.0040%
    testTotalLinearDistance(rowingStatistics, 43.0935854704291) // Theoretical value: 43.13331321545164, error: -0.092%
    testTotalWork(rowingStatistics, 1615.1190875492643) // Theoretical value: 1578.3440909192273, error: 2.33%
    testTotalCalories(rowingStatistics, 2.4442010806951133) // Theoretical value: 2.409213673246123, error: 1.45%
    testTotalCaloriesPerMinute(rowingStatistics, 14.512435888442713) // Theoretical value: 15.241823158872288, error: -4.79%
    testTotalCaloriesPerHour(rowingStatistics, 870.7461533065627) // Theoretical value: 914.5093895323373, error: -4.79%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 527.4412640536757) // Theoretical value: 526.1146969730758, error: 0.25%
    testStrokeCalories(rowingStatistics, 0.7463794001590388) // Theoretical value: 0.7456770564005768, error: 0.094%
    testCycleDistance(rowingStatistics, 11.619700602516163) // Theoretical value: 11.637665430710003, error: -0.15%
    testCycleStrokeRate(rowingStatistics, 20.487236742923677) // Theoretical value: 20.440246924647763, error: 0.23%
    testCycleDuration(rowingStatistics, 2.928652641295029) // Theoretical value: 2.9353852828289133, error: -0.23%
    testCycleLinearVelocity(rowingStatistics, 3.967588527588326) // Theoretical value: 3.964612583835829, error: 0.075%
    testCyclePace(rowingStatistics, 126.02113261576595) // Theoretical value: 126.11572743287861, error: -0.075%
    testCyclePower(rowingStatistics, 174.87914644794319) // Theoretical value: 174.48588343261864, error: 0.23%
    testDriveLastStartTime(rowingStatistics, 8.0168451779589) // Theoretical value: 8.073597708951855, error: -0.70%
    testDriveDuration(rowingStatistics, 0.8152671870991988) // Theoretical value: 0.7325581395348837, error: 11.29%
    testDriveLength(rowingStatistics, 1.3187882360994352) // Theoretical value: 1.191747579580222, error: 10.66%
    testDriveDistance(rowingStatistics, 3.262306691454448) // Theoretical value: 2.9473762315627394, error: 10.69%
    testDriveHandleForceCurve(rowingStatistics, [17.808732987333464, 20.814472802856912, 24.613761948831655, 29.96726169079316, 36.582574264386096, 45.533188310183284, 57.37077851886324, 73.94663813286573, 93.34376999404239, 115.49738012917807, 138.84345767475767, 163.706088983744, 188.85532940551238, 215.32484631986952, 242.76755129172406, 269.66644560263944, 296.25908134956785, 322.31172978517765, 348.4347996976134, 373.3455083640568, 398.37096378535597, 422.97548484475203, 446.47963507134153, 469.30693069159173, 492.33062475893365, 516.5462518179096, 542.2588501909872, 568.2972325275044, 593.9212397655633, 618.8917207727332, 642.216137601134, 664.8447834108124, 686.3956891739581, 707.23752531452, 728.6292467136296, 748.6670315040583, 766.7554071334129, 781.9359336767984, 793.4912360526113, 800.9914903655082, 805.0488598807631, 805.4578308275393, 802.8564331142206, 797.3833847692381, 789.4360271692793, 777.9158445652006, 762.2356256849249, 743.0665325741472, 722.7943370581437, 703.6338827690361, 685.6448450616118, 670.2264650443602, 654.3204658624898, 637.8538065846066, 620.5559281154596, 601.7247496497648, 583.092125711024, 562.8986332676727, 540.3355817335142, 517.9164548260748, 494.2352348025479, 469.8364079901584, 446.20012566853, 422.545734163346, 401.4211940700912, 382.16638326480984, 363.5388836434057, 346.86043720046973, 329.61136760224025, 311.81809211088324, 294.8175816545377, 276.40678779183344, 257.08446658519637, 236.91596258377788, 215.7968872303433, 194.81248855813664, 173.5875338469138, 151.9181808759155, 130.94938550291045, 110.04934360905133, 90.24138782520431, 73.14796397881662, 57.797142451051535, 43.88800549417921, 31.117740045625887, 19.897092867472434])
    testDrivePeakHandleForce(rowingStatistics, 805.4578308275393) // Theoretical value: 874.6564215333194, error: -7.91%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.4823529411764706) // Theoretical value: 0.44871794871794873, error: 7.50%
    testDriveAverageHandleForce(rowingStatistics, 413.681353931554) // Theoretical value: 449.27406682991557, error: -7.92%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3885412002417168, 1.3870140411972536, 1.3855788935870752, 1.3842997413875449, 1.3828424104871795, 1.3812037890293254, 1.379560041949304, 1.3781085394287425, 1.3771223645778259, 1.3768476460819068, 1.3771787221589045, 1.377897433616385, 1.3790624086728336, 1.3808161098892888, 1.3834609301854663, 1.3868444155796824, 1.3906672950913983, 1.394914626680462, 1.3996382346413634, 1.4047896055239246, 1.4104595575046934, 1.4167791231733367, 1.4235588371965613, 1.4308234494365486, 1.438430930673669, 1.4465143518283707, 1.455009749716955, 1.4637289404618572, 1.4728142281867507, 1.4823376794285716, 1.4924209114086209, 1.5030478170946195, 1.514243877645209, 1.5259736509379538, 1.5380025855596233, 1.5502244257776032, 1.562725214754036, 1.5754159902184093, 1.5882405580505916, 1.6010904797262087, 1.6141930643136033, 1.6275337075564205, 1.6410305378336234, 1.6544397033582199, 1.6675600515596032, 1.6802882116234017, 1.6924426653297773, 1.7039720366970406, 1.7150548520057092, 1.7254888126926458, 1.735194634549608, 1.7443039751780527, 1.7530900122233146, 1.7618159953143362, 1.7704463336522287, 1.7788116517543442, 1.7867841263768953, 1.7942488314261926, 1.8015141604473042, 1.8086228787038023, 1.8154610354436143, 1.8218337834990515, 1.8273193725191272, 1.832016385494912, 1.836187005825266, 1.8401585359970885, 1.8439065190878108, 1.8474019830502, 1.8505230518512097, 1.8531759935512155, 1.855842468246013, 1.858537406793299, 1.8611330285391545, 1.8634517500475734, 1.865116854282046, 1.8661549917533893, 1.8668729552112877, 1.8673452596103985, 1.8676384433974722, 1.8676173706315107, 1.8670577567560922, 1.866054648611206, 1.8649266097261705, 1.863592172435331, 1.8620989941919885, 1.8603299637451445, 1.8580453881832346, 1.8553734690821446, 1.8525528544628862])
    testDriveHandlePowerCurve(rowingStatistics, [20.19953628412542, 24.700962709364223, 28.840094196780747, 34.072824300342255, 41.440000392196524, 50.527990186416766, 62.815767175282005, 79.0631597905205, 101.8335691581129, 128.5201499927082, 159.0605343790027, 191.31204400447376, 225.76091338833123, 260.7744812815798, 297.89351218172925, 336.6808227928816, 375.01630648313426, 413.2561258614291, 451.1198204807302, 489.477584818018, 526.5887405235324, 564.4036647695337, 602.1304893682469, 638.8335315559483, 675.0656050863093, 712.1633145584258, 751.5798325748078, 793.7199722461186, 836.9962499056627, 880.3918323174255, 923.6469459788921, 965.2815637243224, 1006.7371428641776, 1047.4217357968578, 1087.7331425385212, 1129.5388555914042, 1169.960847586446, 1207.958728984405, 1241.902363662649, 1270.4512637900175, 1292.9549083222198, 1310.2441556858078, 1321.7808973252204, 1328.2775590407296, 1329.6846782185617, 1326.4800502833516, 1316.5779653781926, 1298.8281915413847, 1274.3998620543496, 1247.1735424714243, 1220.9417380681393, 1195.9730288013095, 1174.9673217970064, 1152.7922628180625, 1129.2859332738344, 1103.8521154970108, 1075.1522311223112, 1046.2123651708193, 1014.0698587281464, 977.2632953009621, 940.2571433518315, 900.4144477588678, 858.5411702352169, 817.4459414346359, 775.8729864376331, 738.6786367982221, 704.6790854781937, 671.6024545586836, 641.8732348146581, 610.8278736420566, 578.6852577068242, 547.9295036852961, 514.4298020717944, 479.064499168231, 441.87595486345873, 402.7104383097484, 363.6901662265937, 324.1478584564941, 283.7282348548705, 244.56334703875766, 205.4684806111958, 168.3953612483492, 136.41558447138652, 107.71030226090943, 81.72381088780358, 57.889264210910035, 36.96970164066069, 20.327339645330476, 9.957267282155478])
    testRecoveryDuration(rowingStatistics, 2.1234983934138354) // Theoretical value: 2.2028271432940296, error: -3.60%
    testDragFactor(rowingStatistics, 120.08161445950795) // Theoretical value: 120, error: 0.068%
  }, 60000)

  test('RandomAndSystematic_CurveFidelity_02: Test with the Parabola', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.systematicPlusRandomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.871870817879389) // Theoretical value: 10.872345897019454, error: -0.0044%
    testTotalLinearDistance(rowingStatistics, 43.097481411707975) // Theoretical value: 43.13331321545164, error: -0.083%
    testTotalWork(rowingStatistics, 1615.3258749110444) // Theoretical value: 1576.501619987966, error: 2.46%
    testTotalCalories(rowingStatistics, 2.444394829976658) // Theoretical value: 2.4074589390258745, error: 1.53%
    testTotalCaloriesPerMinute(rowingStatistics, 14.507569247428215) // Theoretical value: 15.229867425289282, error: -4.74%
    testTotalCaloriesPerHour(rowingStatistics, 870.4541548456929) // Theoretical value: 913.7920455173569, error: -4.74%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 525.4905845672977) // Theoretical value: 525.5005399959887, error: -0.0019%
    testStrokeCalories(rowingStatistics, 0.7445224602761975) // Theoretical value: 0.7450921449938273, error: -0.076%
    testCycleDistance(rowingStatistics, 11.620185242634056) // Theoretical value: 11.637665430710003, error: -0.15%
    testCycleStrokeRate(rowingStatistics, 20.48716538085858) // Theoretical value: 20.440246924647763, error: 0.23%
    testCycleDuration(rowingStatistics, 2.928662842545253) // Theoretical value: 2.9353852828289133, error: -0.23%
    testCycleLinearVelocity(rowingStatistics, 3.967720143389047) // Theoretical value: 3.964612583835829, error: 0.078%
    testCyclePace(rowingStatistics, 126.01695228759824) // Theoretical value: 126.11572743287861, error: -0.078%
    testCyclePower(rowingStatistics, 174.89655101414354) // Theoretical value: 174.48588343261864, error: 0.24%
    testDriveLastStartTime(rowingStatistics, 8.016800240702546) // Theoretical value: 8.073597708951855, error: -0.70%
    testDriveDuration(rowingStatistics, 0.8152755868075783) // Theoretical value: 0.7325581395348837, error: 11.29%
    testDriveLength(rowingStatistics, 1.3187882360994352) // Theoretical value: 1.1917475795802224, error: 10.66%
    testDriveDistance(rowingStatistics, 3.2624262622677076) // Theoretical value: 2.9473762315627403, error: 10.69%
    testDriveHandleForceCurve(rowingStatistics, [20.930571476439237, 25.947040077915315, 33.18656195313369, 42.46011324249803, 53.2956887932889, 66.98825592783578, 84.01387528747605, 106.02451137462015, 131.47759528441608, 159.6666205034795, 188.7041901363248, 218.72826193321515, 248.31368300127778, 277.9200248716594, 306.8444925261614, 334.7731015731136, 361.7024849657852, 387.26130466094014, 411.67367618512816, 433.7211198997609, 454.2238822729256, 473.03945614889955, 490.2719049598454, 505.91232827795324, 521.3689419527423, 536.6466747191458, 552.0606747718767, 566.544774060222, 580.0697572475057, 592.2377988109336, 601.737833327894, 610.0010903001155, 617.2110955096174, 623.3839869079657, 629.6856662260266, 635.007189670768, 639.089872673508, 642.7291731269153, 645.1266556274409, 646.7381488219943, 647.347289806492, 647.1698795290301, 647.2641155254753, 647.2278578873604, 647.0246400324353, 646.7210621569486, 643.4646011964936, 638.3655100996228, 632.8722203309189, 627.793390624668, 623.4066338276501, 620.9334454733939, 617.5359036959139, 612.9162455905097, 606.9162656348864, 598.818445698973, 589.638361940403, 577.6690726943581, 563.5710364944632, 548.628233010339, 531.7364446909799, 513.9447298819586, 495.9041285642283, 476.96479635302086, 459.7895416320181, 443.94666209261317, 428.0044864459947, 412.8594802842533, 396.41646768306373, 378.91692106981856, 361.4817732798763, 342.6047624212567, 321.8899744519401, 299.7053388392459, 276.2690705266483, 251.72253221768878, 226.57064427806293, 200.3326795849614, 174.4670416005691, 148.62247719060937, 123.8942299637602, 101.4945305377411, 80.96875458308321, 61.97544574387485, 45.061867935109454, 30.419867056863648, 18.70493455259468])
    testDrivePeakHandleForce(rowingStatistics, 647.347289806492) // Theoretical value: 659.2587883639692, error: -1.81%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.46511627906976744) // Theoretical value: 0.45569620253164556, error: 2.07%
    testDriveAverageHandleForce(rowingStatistics, 407.4330330321948) // Theoretical value: 443.3153946513404, error: -8.09%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3884315112391215, 1.386882048690523, 1.3854097830201784, 1.3839822864797164, 1.382508328846763, 1.3809770780222868, 1.379568636504445, 1.378528947537844, 1.3781538804737778, 1.3786055204797316, 1.3798196857145475, 1.3816182938572985, 1.384041751237265, 1.3871975510983423, 1.3912778412537723, 1.396090283886725, 1.401399725632052, 1.4071846635026533, 1.4134108733729325, 1.4200500974540382, 1.4271449329498709, 1.4347277917549706, 1.4426628735563851, 1.4509176639352137, 1.4593907286140053, 1.4680885053467698, 1.4770724084789824, 1.4861282159612628, 1.495337778252405, 1.5046974952284131, 1.5142869209521301, 1.5242226286605318, 1.5344592838880566, 1.5448677972469318, 1.5553148697735815, 1.5655896180499926, 1.5758312859456938, 1.585895058826588, 1.5958370773385324, 1.6055826365502963, 1.6153524962083299, 1.625200716203433, 1.635197489101867, 1.6453312397476898, 1.655370037239938, 1.6652470007077287, 1.6748266197446913, 1.684229414711214, 1.6935587991492396, 1.7025944903428232, 1.7112483429388785, 1.7196465540656258, 1.7278471828294506, 1.7361968434649562, 1.7446314758089871, 1.7530400353191131, 1.7612226001722169, 1.7690544713684757, 1.7767277202127054, 1.784442108022553, 1.791989994057494, 1.799119127583983, 1.8055236301387596, 1.8112991840364872, 1.816537425759258, 1.8216224103180767, 1.8265116366946668, 1.8311959538027016, 1.8355403933607926, 1.8395108480028164, 1.8434194642889983, 1.8473498104207637, 1.8511091376184876, 1.8545610710479743, 1.857347468727471, 1.859529544018685, 1.8613237499973465, 1.8627984899478105, 1.8639853998993932, 1.8647953514834361, 1.8650119175236417, 1.8647081733250708, 1.8640894927656149, 1.8631471211907313, 1.8618662763394396, 1.8602291564552247, 1.858023805635344, 1.8554180896660322, 1.852639252417653])
    testDriveHandlePowerCurve(rowingStatistics, [22.993415036880137, 29.02823384950747, 35.94728316436053, 45.929613892298725, 58.70146020153027, 73.60012458094124, 92.41489689217521, 115.81555907862003, 146.11809177626893, 181.2557386784959, 220.311146122215, 260.7171612198723, 302.72904669113024, 344.4601329635826, 386.66397224463697, 428.38261467992675, 469.15093269355253, 508.9821895946519, 547.3593388443608, 584.5972439859534, 618.9828985782872, 651.6876275758043, 682.4364611133211, 711.344167037406, 738.32376138037, 765.4157507256281, 792.6659963296457, 820.4329457011, 847.1758037237232, 872.8295107880755, 896.8179528328757, 917.1824220795355, 936.0218361928489, 953.5095455563084, 969.5583844166988, 985.82934167836, 1000.6641962836474, 1013.5294712190297, 1025.691045163068, 1035.8041566511815, 1044.7100830927627, 1052.0692790258622, 1058.250562028228, 1064.963869641722, 1071.4016032137251, 1077.4558411980106, 1083.1456504500186, 1083.742008660555, 1081.109526702609, 1077.5247554264517, 1074.310399414443, 1072.0390696433699, 1072.8781044857878, 1072.163886723125, 1069.3129740918746, 1063.9485117443253, 1054.6525799650308, 1043.1023806810535, 1026.3606545656344, 1005.659888382635, 983.1363040119709, 956.6572084770445, 927.939354387158, 898.2307434287119, 866.4244033449053, 837.5629330667605, 810.873744383913, 783.7600837893087, 757.8202528436907, 729.2123926299536, 698.5028276485616, 667.783285339141, 634.1988063095993, 596.9646157791951, 556.6569524571823, 513.7304987428843, 468.53712762625634, 422.05545402767814, 373.4171898690913, 325.3453281638085, 277.1826911723721, 231.02658324123954, 189.19488794858202, 150.85670200787033, 115.38999239162524, 83.8254005772254, 56.52083715591503, 34.705473934903374, 20.13340066882373])
    testRecoveryDuration(rowingStatistics, 2.1235032641809175) // Theoretical value: 2.2028271432940296, error: -3.60%
    testDragFactor(rowingStatistics, 120.09481872010481) // Theoretical value: 120, error: 0.079%
  }, 60000)

  test('RandomAndSystematic_CurveFidelity_03: Test with the dromedaryLeft', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.systematicPlusRandomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.870073430680474) // Theoretical value: 10.870586506158714, error: -0.0047%
    testTotalLinearDistance(rowingStatistics, 43.094757747937116) // Theoretical value: 43.13331321545164, error: -0.089%
    testTotalWork(rowingStatistics, 1616.8768960999869) // Theoretical value: 1575.72003995195, error: 2.61%
    testTotalCalories(rowingStatistics, 2.44572221074717) // Theoretical value: 2.4065679611817496, error: 1.63%
    testTotalCaloriesPerMinute(rowingStatistics, 14.53666896402017) // Theoretical value: 15.2247957780107, error: -4.52%
    testTotalCaloriesPerHour(rowingStatistics, 872.2001378412102) // Theoretical value: 913.487746680642, error: -4.52%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 525.4654768579503) // Theoretical value: 525.2400133173167, error: 0.043%
    testStrokeCalories(rowingStatistics, 0.744897062871775) // Theoretical value: 0.744844024347473, error: 0.0071%
    testCycleDistance(rowingStatistics, 11.638711622618613) // Theoretical value: 11.639699148683542, error: -0.0085%
    testCycleStrokeRate(rowingStatistics, 20.453766684757152) // Theoretical value: 20.440246924647763, error: 0.066%
    testCycleDuration(rowingStatistics, 2.9334450189418684) // Theoretical value: 2.9353852828289133, error: -0.066%
    testCycleLinearVelocity(rowingStatistics, 3.967581127591287) // Theoretical value: 3.9653054121283993, error: 0.057%
    testCyclePace(rowingStatistics, 126.0213676597331) // Theoretical value: 126.09369217076832, error: -0.057%
    testCyclePower(rowingStatistics, 174.87812533202796) // Theoretical value: 174.57737526017073, error: 0.17%
    testDriveLastStartTime(rowingStatistics, 8.015591623768053) // Theoretical value: 8.073597708951855, error: -0.72%
    testDriveDuration(rowingStatistics, 0.8151212664951117) // Theoretical value: 0.7325581395348837, error: 11.27%
    testDriveLength(rowingStatistics, 1.3187882360994352) // Theoretical value: 1.1925698968828315, error: 10.58%
    testDriveDistance(rowingStatistics, 3.262495950687553) // Theoretical value: 2.9494099495362787, error: 10.62%
    testDriveHandleForceCurve(rowingStatistics, [22.32933339681881, 28.53600627634203, 37.50513927350706, 49.06963782168127, 62.57541108600441, 79.44383217397005, 99.73410880562345, 125.28615076959694, 155.07919785667363, 187.71091699723118, 221.10935745776595, 255.20427655908614, 288.67794397891015, 321.2063175668978, 352.7898098957287, 382.6767669442121, 411.27009956099766, 437.987213484019, 463.26159241839224, 485.54661911676925, 505.27020215074594, 522.7964930347126, 538.3841056012673, 551.8238762542192, 564.4580583078599, 576.4131752599313, 587.5694501363021, 597.4013058370911, 605.8126978075508, 612.6327352350227, 616.288542249346, 617.9047976906191, 618.0723890201288, 617.0175886727591, 615.0529676373964, 611.7014435636814, 607.2212495004563, 602.0318515418272, 595.2502205428849, 586.4700906840949, 576.2030292149824, 564.5980582546974, 553.3885052828662, 542.4141919135291, 530.7339414232882, 518.7605984185084, 505.29628175616375, 490.7205260729712, 477.236781501583, 466.7499378591457, 460.0943554340395, 458.4397692642848, 459.4898357326934, 463.0395397291624, 469.32256980704574, 477.0255916164465, 485.99921960471465, 494.03495100443524, 501.1000077210855, 507.05399587891424, 510.70069714045684, 512.1652013811158, 511.85093106999767, 509.19967392652285, 505.9032597635764, 501.82185775724344, 495.14778707626476, 487.39846216157207, 478.31973239406796, 466.6532052394169, 453.5007789421146, 438.3941153445859, 419.62940547258916, 397.5632042800123, 372.77008434634985, 345.4240210133799, 316.54141417747616, 285.417655955089, 253.184102041666, 219.69151961759036, 186.21761000156678, 155.29284758235585, 126.01933870232388, 98.30004905830238, 73.71851367756474, 52.26875204980053, 34.57918564492883, 22.603458265884196])
    testDrivePeakHandleForce(rowingStatistics, 618.0723890201288) // Theoretical value: 625.8419774650974, error: -1.24%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.367816091954023) // Theoretical value: 0.34177215189873417, error: 7.62%
    testDriveAverageHandleForce(rowingStatistics, 402.8244491334374) // Theoretical value: 443.107349143589, error: -9.09%
    testDriveHandleVelocityCurve(rowingStatistics, [1.388589994838899, 1.3870184902711231, 1.3854766972224053, 1.3840197886934034, 1.3825008434703405, 1.3809792444063873, 1.3796718956813079, 1.3788564773180005, 1.3788283988614176, 1.379680347931969, 1.3814112511302874, 1.3838954752413748, 1.3870975527253855, 1.3911761902618593, 1.3962539376482885, 1.4021017887361982, 1.40847700920353, 1.41535482663695, 1.4226873563611973, 1.4304752581315008, 1.4387248783321034, 1.4473330861645428, 1.4562529797817179, 1.4654849523859603, 1.4748828433146752, 1.484437406888826, 1.4942546566809198, 1.504018484135059, 1.513815543651744, 1.5236178100653652, 1.5335038722885725, 1.543618732511857, 1.5539470998254026, 1.5642846589745256, 1.5745056653268665, 1.584499139905841, 1.5942964489405078, 1.6037210783061624, 1.6128463918897211, 1.6216270853093944, 1.6302910965480766, 1.6388140370797046, 1.6472517497784553, 1.655619011983712, 1.6637463438168736, 1.6714908863729465, 1.678750287747814, 1.6856568020709881, 1.6922955881812805, 1.6983767557623717, 1.7038952539049148, 1.7090016176122256, 1.7140151597376239, 1.719156694947442, 1.7245501263115792, 1.7300592972460411, 1.7356850721317039, 1.741504855302419, 1.7476833483884258, 1.7543876145791149, 1.7615149362140434, 1.7685953650422355, 1.775319738710312, 1.7816911628006566, 1.7878883244516517, 1.7940810018613857, 1.800204941908911, 1.8061819745710643, 1.811885859516822, 1.8173455457581695, 1.8229318876035863, 1.8285632381952823, 1.8341181110883829, 1.8393410852549605, 1.843952419351967, 1.8479298906397335, 1.85157802345089, 1.8547846286755736, 1.8575698221867647, 1.8598219911948082, 1.861393174653508, 1.8622023196466866, 1.8625620576976356, 1.8623882853653457, 1.8616856109004023, 1.860411059025759, 1.8584748490428065, 1.8560033494634098, 1.853242000228595])
    testDriveHandlePowerCurve(rowingStatistics, [24.13330696304866, 30.971198296816194, 39.53597172766418, 51.90785493223591, 67.83881567725847, 86.41534391996944, 109.60642253564893, 137.51902193617212, 172.7481026651535, 213.95972165590612, 259.30597269995866, 305.99223931933005, 353.9932274601608, 401.6018823172067, 448.48558570028763, 494.6472235027045, 538.9914281972601, 582.0931204651171, 623.1188708715863, 662.6842459971097, 698.568000513338, 731.2942810258215, 761.3239508012324, 788.9938053624309, 813.8755676187483, 837.9026563720214, 861.3080713043876, 883.7153137180711, 904.3553825740378, 923.0270159433313, 939.4746717736471, 951.3145384485157, 960.1913683395397, 966.8411562799225, 971.4976889715814, 974.5508982179895, 975.2334392853599, 973.813517019287, 970.9848995619243, 965.2738801687325, 956.116967234023, 944.2896124853602, 930.0351393815685, 916.200530359562, 902.4396286305181, 887.1169461778194, 870.8695038672992, 851.756114403456, 830.4441813032862, 810.5278566971343, 795.2930038786122, 786.3019976910277, 785.7727143456025, 789.9350273601602, 798.5348967271825, 811.9558753020835, 827.9661983934606, 846.3700006147973, 863.4166573923433, 879.1236472113711, 893.1831872077214, 903.2228858864504, 909.2569914924368, 911.960280558703, 910.3921518278183, 907.6314271215781, 903.3821882925002, 894.3270077659008, 883.1103815407972, 869.2722351145991, 850.6770082833539, 829.254852866476, 804.0665867480744, 771.841606066846, 733.0876323774489, 688.8529811999144, 639.5795260804126, 587.116149355611, 530.1832244214579, 470.8773607980007, 408.9322951454399, 346.7748653039797, 289.24256573871804, 234.6969401286957, 183.0037868826452, 137.14673810068314, 97.14016107540893, 64.17908437870497, 41.8896782087508])
    testRecoveryDuration(rowingStatistics, 2.123204124646273) // Theoretical value: 2.2028271432940296, error: -3.61%
    testDragFactor(rowingStatistics, 120.10251489122182) // Theoretical value: 120, error: 0.085%
  }, 60000)

  test('RandomAndSystematic_CurveFidelity_04: Test with the dromedaryRight', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.systematicPlusRandomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.873624124596578) // Theoretical value: 10.87410565563565, error: -0.0044%
    testTotalLinearDistance(rowingStatistics, 43.0834270767581) // Theoretical value: 43.13331321545164, error: -0.12%
    testTotalWork(rowingStatistics, 1608.966488759163) // Theoretical value: 1574.0746997527913, error: 2.22%
    testTotalCalories(rowingStatistics, 2.43848438062987) // Theoretical value: 2.4052942329722957, error: 1.38%
    testTotalCaloriesPerMinute(rowingStatistics, 14.498662089597863) // Theoretical value: 15.214119219297727, error: -4.70%
    testTotalCaloriesPerHour(rowingStatistics, 869.9197253758717) // Theoretical value: 912.8471531578637, error: -4.70%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 523.4999067673996) // Theoretical value: 524.6915665842638, error: -0.23%
    testStrokeCalories(rowingStatistics, 0.7426681844620387) // Theoretical value: 0.7443216941255179, error: -0.22%
    testCycleDistance(rowingStatistics, 11.618673214304463) // Theoretical value: 11.635631712736465, error: -0.15%
    testCycleStrokeRate(rowingStatistics, 20.483673217823828) // Theoretical value: 20.440246924647763, error: 0.21%
    testCycleDuration(rowingStatistics, 2.9291621362027547) // Theoretical value: 2.9353852828289133, error: -0.21%
    testCycleLinearVelocity(rowingStatistics, 3.9665892217552035) // Theoretical value: 3.963919755543259, error: 0.067%
    testCyclePace(rowingStatistics, 126.05288121535094) // Theoretical value: 126.13777039779518, error: -0.067%
    testCyclePower(rowingStatistics, 174.74703460341607) // Theoretical value: 174.39442357643793, error: 0.20%
    testDriveLastStartTime(rowingStatistics, 8.00733251203365) // Theoretical value: 8.073597708951855, error: -0.82%
    testDriveDuration(rowingStatistics, 0.82606610094955) // Theoretical value: 0.7325581395348837, error: 12.76%
    testDriveLength(rowingStatistics, 1.3336060814488675) // Theoretical value: 1.1909252622776132, error: 11.98%
    testDriveDistance(rowingStatistics, 3.2987049433584876) // Theoretical value: 2.945342513589202, error: 12.00%
    testDriveHandleForceCurve(rowingStatistics, [19.237305922690325, 25.554340938243666, 34.44219248917985, 47.0318164179339, 62.79061707759195, 80.9974989339511, 102.61476659564003, 128.1804573681026, 158.77079578004953, 193.2482038574693, 229.4930613367233, 266.15176849362695, 301.8824008034938, 335.2174771328649, 365.70479555404285, 392.8228554810623, 417.1466056343469, 438.4611847101351, 456.9817899614075, 472.00799002973827, 483.01943914806156, 490.22841197444075, 494.2952697966065, 494.07832832536326, 491.3258717337901, 487.4021413694329, 482.70266184370405, 477.90596306695704, 472.8078344939811, 468.18876891006045, 464.0061597295476, 460.9771921392447, 459.9025698520152, 460.9470159356832, 464.39128166474876, 472.3112727421867, 482.8886578758214, 494.7041128122138, 507.5024766185877, 520.9331643699463, 534.2924642403248, 547.2862399752457, 558.9305705087459, 569.7473027967633, 580.0177805071233, 590.2682010797855, 599.8700937215436, 605.9767635780272, 609.344073196556, 612.164046392652, 615.0101067145729, 617.6071782956936, 621.7145962811005, 624.444569996279, 625.8847985237849, 625.5875865204217, 622.630295423679, 617.6180098317769, 609.8433714675784, 599.6276619644851, 588.1158524963964, 574.2217833775355, 558.9575853398306, 543.4942865283089, 526.1119875143063, 509.95629851446625, 495.1446257451983, 479.8029862194999, 464.74322930344937, 448.44708932377864, 430.5318227618179, 412.1437967255118, 392.0157734062083, 369.8630100072604, 345.7722501913105, 319.5856081354972, 291.83440462157586, 263.33325295226416, 233.32597654569798, 203.659496259069, 173.78557896357194, 145.0201410963852, 118.12494776512192, 93.80713484266431, 71.43929257848967, 51.835312629368424, 35.06605878917479, 21.85444136575844])
    testDrivePeakHandleForce(rowingStatistics, 625.8847985237849) // Theoretical value: 629.3128125136484, error: -0.54%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.6206896551724138) // Theoretical value: 0.569620253164557, error: 8.97%
    testDriveAverageHandleForce(rowingStatistics, 401.2399574310948) // Theoretical value: 442.5849936783782, error: -9.34%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3895818312660921, 1.3881120712615314, 1.3865327795606825, 1.384910524173168, 1.383383205433752, 1.3819089722875755, 1.380571897866578, 1.3796272376789254, 1.379349690068771, 1.3800471788519013, 1.3818414145589248, 1.384640233444638, 1.388292850936166, 1.3928474295501452, 1.3983545889968867, 1.4047229059941697, 1.4117737373595471, 1.4192611388373615, 1.4271288608839314, 1.4352332012876396, 1.4435879168454273, 1.4521039017033017, 1.4607360067330026, 1.469369314743548, 1.478034546688755, 1.4865801415405115, 1.4949150043765052, 1.5029940361921492, 1.510685228954265, 1.5179119406479624, 1.5247617003071339, 1.531318822408744, 1.5377771235721807, 1.5441831295694424, 1.5506762226710162, 1.5572081740937807, 1.5638496617752125, 1.5706419469855744, 1.5776353553683784, 1.584851430943702, 1.592266035269089, 1.5999824675411352, 1.6080724564229316, 1.616626036264326, 1.625512106889765, 1.6345271426678842, 1.6435878076126105, 1.6525532727224395, 1.6615050388172523, 1.6704918838513172, 1.6793741646851417, 1.688069188547882, 1.6966519022682138, 1.705083541885104, 1.7137208656827996, 1.7226136606773492, 1.7315789503027132, 1.7403628793365595, 1.7488809822843145, 1.7572805158536569, 1.7657664665921908, 1.7741156684230566, 1.7820918825218113, 1.7894327100429612, 1.7961751555938577, 1.8023887114192654, 1.808430601166818, 1.8142634504745185, 1.8198975890763769, 1.8251874919091955, 1.83012628549022, 1.834941137463174, 1.8397612523510039, 1.8443812187667683, 1.8486580635779495, 1.8522884661447645, 1.8552673497947012, 1.8578562700455115, 1.860014330804734, 1.8617747112070167, 1.8630705090896074, 1.8637330971372792, 1.8637725919168138, 1.863422806379527, 1.8626645020186583, 1.8614637239671195, 1.8598148581304699, 1.857617658403856, 1.8550029011569498, 1.852214408161156])
    testDriveHandlePowerCurve(rowingStatistics, [20.408683892835548, 26.70353656983739, 35.431931370944326, 47.69935485386322, 65.06302495361318, 86.77091711499779, 111.82287082569101, 141.57012698341052, 176.80567414356562, 219.11118880032873, 267.0383713793768, 317.76532602320515, 369.4965974637198, 420.476125985573, 468.75289746070047, 513.7139031466788, 554.5769908027486, 592.0399665747428, 625.7406110771941, 655.8754373364667, 681.3850310614271, 701.3944121854407, 716.0942928946059, 726.3023018620169, 730.2648380351161, 730.3952839445329, 728.6247742984037, 725.4992220051629, 721.9654792344145, 717.6806576103194, 713.8763033480076, 710.5413661074545, 708.8801805602682, 710.1737896111138, 714.779577522622, 723.153899786234, 738.6238241304889, 758.4451817833311, 780.4626988186952, 804.3160262764414, 829.464184271515, 854.8585753238685, 880.0759282834636, 903.5817127485124, 926.1311385639276, 948.0548054688763, 970.1576185161642, 991.3172865878533, 1006.833446091063, 1017.9043287477499, 1028.0524840609362, 1038.1796117904153, 1047.8643939098924, 1060.0753258686464, 1070.123689064947, 1078.157703947362, 1083.2542963894396, 1083.6026537057267, 1080.1403917110815, 1071.6658744024796, 1058.8024179379656, 1043.3855487618403, 1023.315978924304, 1000.2169867337229, 976.2109346693578, 948.2583072381393, 922.2205754913216, 898.3227971883977, 873.1922978525141, 848.2435290741429, 820.7148058230279, 790.0005525726639, 758.246187612425, 723.0265299307398, 683.7502358691338, 640.4699509422862, 592.9167442380717, 542.1863784411936, 489.8036242686394, 434.40040260046203, 379.43200137631663, 323.8899353195731, 270.2845642513519, 220.1167216679185, 174.73122010750845, 132.98165160073196, 96.40408460393739, 65.13933001739882, 40.54005213664636, 24.169340556484375])
    testRecoveryDuration(rowingStatistics, 2.1131516051694685) // Theoretical value: 2.2028271432940296, error: -4.07%
    testDragFactor(rowingStatistics, 120.05356554580005) // Theoretical value: 120, error: 0.045%
  }, 60000)

  test('RandomAndSystematic_CurveFidelity_05: Test with the camel', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.systematicPlusRandomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.871853321701977) // Theoretical value: 10.872345897019452, error: -0.0045%
    testTotalLinearDistance(rowingStatistics, 43.083456995779855) // Theoretical value: 43.13331321545164, error: -0.12%
    testTotalWork(rowingStatistics, 1607.056007989019) // Theoretical value: 1572.324101045934, error: 2.21%
    testTotalCalories(rowingStatistics, 2.4365173082266116) // Theoretical value: 2.4034803495572725, error: 1.37%
    testTotalCaloriesPerMinute(rowingStatistics, 14.477446562415752) // Theoretical value: 15.202759641572607, error: -4.77%
    testTotalCaloriesPerHour(rowingStatistics, 868.6467937449451) // Theoretical value: 912.1655784943564, error: -4.77%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 521.8795316972601) // Theoretical value: 524.108033681978, error: -0.43%
    testStrokeCalories(rowingStatistics, 0.7410815506770602) // Theoretical value: 0.7437659485042932, error: -0.36%
    testCycleDistance(rowingStatistics, 11.618687993224176) // Theoretical value: 11.637665430710006, error: -0.16%
    testCycleStrokeRate(rowingStatistics, 20.48731745869033) // Theoretical value: 20.440246924647763, error: 0.23%
    testCycleDuration(rowingStatistics, 2.9286411030131783) // Theoretical value: 2.9353852828289133, error: -0.23%
    testCycleLinearVelocity(rowingStatistics, 3.9673010917570926) // Theoretical value: 3.96461258383583, error: 0.068%
    testCyclePace(rowingStatistics, 126.0302630014283) // Theoretical value: 126.11572743287857, error: -0.068%
    testCyclePower(rowingStatistics, 174.8411428870441) // Theoretical value: 174.4858834326187, error: 0.20%
    testDriveLastStartTime(rowingStatistics, 8.006142649365682) // Theoretical value: 8.073597708951855, error: -0.84%
    testDriveDuration(rowingStatistics, 0.8259115707597857) // Theoretical value: 0.7325581395348837, error: 12.74%
    testDriveLength(rowingStatistics, 1.3336060814488675) // Theoretical value: 1.1917475795802228, error: 11.90%
    testDriveDistance(rowingStatistics, 3.298709768877839) // Theoretical value: 2.947376231562741, error: 11.92%
    testDriveHandleForceCurve(rowingStatistics, [20.709502648120537, 27.923693765849148, 38.69404368981324, 55.14909672240728, 75.35326869222868, 99.06945917799868, 126.8742983709694, 159.55013429390732, 198.068143987586, 241.9105393908375, 287.9465900074363, 334.4608666076397, 379.99037281989985, 422.81110385663504, 461.77108250233897, 496.05442911349553, 527.4538451508095, 555.2247289491253, 579.3915952232236, 599.1671125114141, 613.8973460084004, 623.2565399387386, 628.5060371775171, 629.5050955369022, 626.8529280358291, 621.5930789859506, 613.8210803289386, 602.9437436133168, 589.1572304542381, 572.3621317129655, 552.0583641854188, 527.3933039412208, 497.25932375528333, 462.4432238918682, 425.0137169997983, 386.1302313763741, 346.72957564691353, 307.84808164059723, 270.73894169290116, 237.05086564140163, 208.2212517738669, 186.74653376263188, 175.12995803623286, 174.51427205586032, 184.48903091500392, 203.42607146304755, 229.10454475168976, 259.1637418272228, 292.0016746472577, 327.16299520242944, 363.93885698628617, 401.18032663837045, 438.4248494383507, 473.3358386881563, 504.16444071127484, 532.0546551922571, 557.3964364734721, 580.2460147380308, 598.6759949543509, 613.1046508990263, 623.7531504615346, 630.8109866648214, 634.5375370459373, 636.2494929432605, 634.5866216086148, 631.1726868045048, 626.1626029384682, 618.084160191496, 608.4195210256768, 595.8956069427253, 580.9716198941721, 563.784509267327, 544.1664045014355, 520.9529952726225, 494.334549487479, 463.07561622433275, 428.8908500727255, 391.539528770421, 352.3848843790416, 312.64669885352527, 271.03868616589887, 230.08527844007187, 190.88890683247348, 154.0560004558909, 119.62534655191564, 88.82669581324527, 62.5463597274891, 42.11489841241309, 27.027749456882308])
    testDrivePeakHandleForce(rowingStatistics, 636.2494929432605) // Theoretical value: 659.2467843566434, error: -3.49%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.7159090909090909) // Theoretical value: 0.7215189873417721, error: -0.78%
    testDriveAverageHandleForce(rowingStatistics, 395.54209924053407) // Theoretical value: 442.2231646577722, error: -10.56%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3897177712837674, 1.3882303903808992, 1.3866321741898229, 1.3849495329162707, 1.383241154821773, 1.3817028124741209, 1.3803800175370955, 1.3796113288719951, 1.379736923576525, 1.3810384633396418, 1.3835835750933145, 1.3874076476273745, 1.3924249799009751, 1.3986078195847194, 1.4060259267244972, 1.4144459076035298, 1.423532774939991, 1.4332382898581044, 1.4434392476494893, 1.4540738906340072, 1.4649804734675185, 1.4761148732285607, 1.487252007995046, 1.498460927103759, 1.5096815340776768, 1.5208144528987992, 1.5317846103961392, 1.542472853083579, 1.552745785106977, 1.5625039982753812, 1.5717795817934122, 1.580651547584981, 1.5892013664708784, 1.5974877982325735, 1.6053332784429626, 1.6123981178944307, 1.6185018553270352, 1.6235429052368657, 1.627388428049704, 1.630023701398338, 1.6315106124070808, 1.6319983813830266, 1.6317301038517682, 1.630961770033083, 1.6301378126139008, 1.6298180102211575, 1.6300638677708812, 1.630933520878264, 1.6326392479064264, 1.6353146690900044, 1.6389085888821104, 1.643313344650112, 1.648572834176881, 1.6545005291428598, 1.6611372199927197, 1.6683177126352506, 1.6759160697465678, 1.6839907106642464, 1.692426952174405, 1.701257413774397, 1.7105117946681148, 1.720074603028275, 1.7296080331949129, 1.7388989151448355, 1.7478914751469359, 1.7566247867647753, 1.7652014689223912, 1.7736569153326593, 1.7819257784924731, 1.7899003634073063, 1.7976737461989143, 1.8054001088993321, 1.8130357254957368, 1.8204482574708973, 1.8274190677284043, 1.833752872879288, 1.839455882212349, 1.8446381698897159, 1.84930034046139, 1.8532941887086405, 1.8565521480991325, 1.8590578535518385, 1.8607130886195666, 1.8616496434152292, 1.861855287864171, 1.8613277851561025, 1.8600842105828785, 1.8581146280052145, 1.8556758763682002, 1.8529063177293048])
    testDriveHandlePowerCurve(rowingStatistics, [21.572447506073594, 28.74956094579464, 38.71989219795021, 53.58929773484863, 76.2845002376803, 104.11582328117048, 136.75350179751638, 175.03721937527507, 220.1372114468971, 273.5397252091507, 334.703448943127, 399.4993010845413, 465.71166546380533, 531.4575067928247, 594.483374129433, 653.1502178950852, 706.1497379972074, 755.9670470030276, 801.4331650307171, 842.4781910668767, 877.7681201731374, 906.1830030785399, 926.9395405199335, 941.7917391593319, 950.352218339865, 953.3269927988197, 952.1467123194309, 946.8023530578225, 936.2183565521995, 920.5605281975973, 899.6271120181909, 872.6119077069151, 838.1341592909794, 794.3657022564461, 742.3754967040657, 685.291317369791, 624.9524958805189, 562.9303425773356, 500.9884056592085, 441.31089185093157, 386.7510029742318, 339.81674586449844, 304.719940930457, 285.63026634459385, 284.48231371904734, 300.6835452735213, 331.59748885449096, 373.6542818210852, 423.1208965414123, 477.5146219495074, 536.1902428016583, 598.0655803222727, 661.3749881022253, 725.3741453851299, 786.2757792013664, 841.1064665194644, 891.6789466201728, 938.6504211786809, 982.0239942344305, 1018.501974864853, 1048.7227367286614, 1072.90195266776, 1091.055749963084, 1103.3966347878563, 1112.0950647820855, 1114.730588867012, 1114.1469538910042, 1110.5976308245124, 1101.380098323098, 1089.010321787958, 1071.2258880762047, 1048.8862258243598, 1022.1614567827462, 990.6267828488417, 951.9994369514156, 906.4874002861532, 851.8071661729572, 791.148432760597, 724.0741838592318, 653.0728584084441, 580.4449003526149, 503.8765981330864, 428.1226890921191, 355.3682653365971, 286.82997907600566, 222.66198134600836, 165.2251343604658, 116.21830593812373, 78.15160101961239, 50.079887722662015])
    testRecoveryDuration(rowingStatistics, 2.1128568820641798) // Theoretical value: 2.2028271432940296, error: -4.08%
    testDragFactor(rowingStatistics, 120.05409240860938) // Theoretical value: 120, error: 0.045%
  }, 60000)

  test('RandomAndSystematic_CurveFidelity_06: Test with the alps', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.systematicPlusRandomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.871838048771451) // Theoretical value: 10.872345897019454, error: -0.0047%
    testTotalLinearDistance(rowingStatistics, 43.09525251417467) // Theoretical value: 43.13331321545164, error: -0.088%
    testTotalWork(rowingStatistics, 1615.7385346288356) // Theoretical value: 1576.151429687442, error: 2.51%
    testTotalCalories(rowingStatistics, 2.4447851084727024) // Theoretical value: 2.4071254244539473, error: 1.56%
    testTotalCaloriesPerMinute(rowingStatistics, 14.533626234948851) // Theoretical value: 15.227595051888226, error: -4.56%
    testTotalCaloriesPerHour(rowingStatistics, 872.0175740969311) // Theoretical value: 913.6557031132935, error: -4.56%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 526.1820509160409) // Theoretical value: 525.383809895814, error: 0.15%
    testStrokeCalories(rowingStatistics, 0.7451790212784197) // Theoretical value: 0.7449809734698514, error: 0.027%
    testCycleDistance(rowingStatistics, 11.620633608511703) // Theoretical value: 11.637665430710003, error: -0.15%
    testCycleStrokeRate(rowingStatistics, 20.487331456689564) // Theoretical value: 20.440246924647763, error: 0.23%
    testCycleDuration(rowingStatistics, 2.9286391020148543) // Theoretical value: 2.9353852828289133, error: -0.23%
    testCycleLinearVelocity(rowingStatistics, 3.967936502936719) // Theoretical value: 3.964612583835829, error: 0.084%
    testCyclePace(rowingStatistics, 126.01008096524322) // Theoretical value: 126.11572743287861, error: -0.084%
    testCyclePower(rowingStatistics, 174.92516540433056) // Theoretical value: 174.48588343261864, error: 0.25%
    testDriveLastStartTime(rowingStatistics, 8.006130670132485) // Theoretical value: 8.073597708951855, error: -0.84%
    testDriveDuration(rowingStatistics, 0.8259180011865883) // Theoretical value: 0.7325581395348837, error: 12.74%
    testDriveLength(rowingStatistics, 1.3336060814488675) // Theoretical value: 1.1917475795802224, error: 11.90%
    testDriveDistance(rowingStatistics, 3.2992358311913437) // Theoretical value: 2.9473762315627403, error: 11.94%
    testDriveHandleForceCurve(rowingStatistics, [18.10595721962591, 23.358206895224804, 30.1894739671439, 39.732662475188874, 51.930719257766725, 65.81283633868082, 82.99808666752276, 103.55657170675201, 129.00326416009693, 157.39725167634882, 187.3272314261847, 217.8551714308766, 247.75590514180746, 275.6378868828281, 301.6609051444918, 325.03375186863394, 345.4857675327489, 363.9010043726666, 379.56180679954434, 393.05151673886394, 403.70973270194435, 413.46983568385093, 422.7569846314534, 431.37300988749365, 440.22525884642505, 451.44209735108024, 466.05118513797385, 484.696256578834, 505.33421950661113, 526.9195358365387, 549.034218462543, 570.5534164059468, 591.8828488092913, 611.9156898294572, 630.6750870106283, 648.7187598035258, 665.1989457877078, 679.0212346723255, 689.59349802153, 697.229879395954, 702.4798770051684, 705.7959949602895, 706.8706363529241, 706.6244032185391, 704.783353366376, 701.4281152737287, 695.5562843947096, 685.516254645701, 672.3938408214968, 657.049584380439, 641.1645011035861, 624.7675446297297, 609.492108848223, 593.3636990281882, 576.4789139448876, 559.2315074090088, 542.5951104627694, 526.871537612999, 511.0831407895697, 495.70729702848394, 481.0343284048531, 468.01649645147523, 456.0339909877021, 445.96224129586153, 436.31171593212895, 428.7786913990543, 422.846195607833, 416.5623510932956, 409.67475483628914, 401.80202185231644, 391.9804793648202, 380.9955748376462, 368.06525382587563, 351.5512917570754, 332.32822836630686, 310.6782913333161, 287.08818902352954, 262.2253178965381, 235.39145758331264, 207.89664839972173, 179.33201184003667, 150.799549884947, 124.46591210824903, 99.99252016106504, 77.02781363148003, 56.752011154186185, 39.09061540543445, 24.789196641933213])
    testDrivePeakHandleForce(rowingStatistics, 706.8706363529241) // Theoretical value: 729.2436996138313, error: -3.07%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.4827586206896552) // Theoretical value: 0.45569620253164556, error: 5.94%
    testDriveAverageHandleForce(rowingStatistics, 403.24868782292305) // Theoretical value: 443.24871408343733, error: -9.02%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3898066621740555, 1.388360112299661, 1.3868049599675394, 1.385252408545118, 1.3838212308324527, 1.3823456778583234, 1.3809222268799215, 1.379723137261545, 1.3790295667626866, 1.379145936526008, 1.3802635043305822, 1.3822928168318276, 1.3849495523909077, 1.3882976664094697, 1.3924837551398868, 1.397457593167675, 1.4031225423565923, 1.4091399082874798, 1.4154332769610798, 1.4218927984510905, 1.4285020283625334, 1.4352385491139437, 1.442083119949504, 1.448940351180561, 1.455713775893904, 1.4625155424284635, 1.46939491463827, 1.4762964760695996, 1.483292857902599, 1.4905884132844438, 1.4983336260801938, 1.5067140659950393, 1.5158217925830062, 1.5256391722882487, 1.5360255321853884, 1.546795018780516, 1.5577156371823813, 1.5689039794713708, 1.5800836656099624, 1.591142180441485, 1.6020184020488935, 1.6130116709535227, 1.6241716586924475, 1.6355000313292587, 1.646883660542144, 1.6581202018105057, 1.6691514472225197, 1.6798616311792434, 1.6902193441087001, 1.7003191545199163, 1.7099602417318067, 1.718979668410128, 1.7274925860005694, 1.73559518606155, 1.7435258605118407, 1.7512834257219823, 1.758640757217361, 1.7653983430682552, 1.7716324261669738, 1.7776518280800282, 1.7836091829538476, 1.789466715338131, 1.7950344908565488, 1.8000547418836914, 1.804649777128255, 1.80905266702032, 1.8135450962649675, 1.8181115921117035, 1.8226695480912039, 1.8269404470369273, 1.831011347492533, 1.8352648347748666, 1.8395951245878193, 1.8439255618809165, 1.8479452646886796, 1.8513965170069189, 1.8542506547876847, 1.8568217625133878, 1.8590525502638258, 1.8609782742338992, 1.8624267857367955, 1.8632423674658343, 1.8634188365131164, 1.8632608998312457, 1.8626418638225242, 1.8616318010843063, 1.860134469537491, 1.858034142304658, 1.8554444063283007, 1.8526129239986584])
    testDriveHandlePowerCurve(rowingStatistics, [19.805498169076802, 25.137588798732683, 32.39327717824574, 41.820041525696226, 54.98290189066627, 71.78620531404783, 90.88240851409495, 114.51438052362012, 142.8075742161913, 177.9143275649889, 217.2496821707998, 258.9410863974085, 301.718422159237, 343.95894494753725, 383.8212797854238, 421.55832245600374, 456.0621842736194, 486.8377827757274, 515.0775911086317, 539.6961996553563, 561.4748889124375, 579.4197710263167, 596.2578706479766, 612.549653775933, 627.9556330420418, 643.8362832324901, 663.3467221013123, 688.0297222872513, 718.94649563551, 753.2453324326923, 789.5012587824535, 827.2375796701067, 864.8573024208207, 902.9996595490179, 939.9181231228811, 975.5250830570083, 1010.5193562795133, 1043.6332731864954, 1072.9103615080505, 1097.241302060248, 1116.9750972506488, 1133.1082402193317, 1146.3338518331398, 1156.0869479009402, 1163.7281838009555, 1168.6155161165402, 1170.7897537317087, 1168.4383144802705, 1158.6728343031095, 1143.2841269300068, 1123.5286661369587, 1102.1487415033876, 1079.281301321638, 1057.831570059478, 1034.5449539446106, 1009.5779672698906, 983.4873216495855, 957.89650896791, 933.4227004596412, 908.527879525461, 884.1480870372346, 860.7949196155163, 840.1057534202396, 820.8861479375578, 804.8056593621936, 789.3108733592301, 777.6094931696648, 768.781569914934, 759.2555122190265, 748.4513797403536, 735.7040614570341, 719.3879896964497, 700.8776019608677, 678.6849299697199, 649.6475448976759, 615.2713245004605, 576.0754251331205, 533.0715971394467, 487.49064597930163, 438.05838850279525, 387.1922866445464, 334.13900230324094, 281.0027217933096, 231.91246739313283, 186.25025412111754, 143.39742742435845, 105.5663721634779, 72.63169806699764, 45.994976246647276, 28.781423359354918])
    testRecoveryDuration(rowingStatistics, 2.1128511999290147) // Theoretical value: 2.2028271432940296, error: -4.08%
    testDragFactor(rowingStatistics, 120.11153851059723) // Theoretical value: 120, error: 0.093%
  }, 60000)

  test('RandomAndSystematic_CurveFidelity_07: Test with the artificialStroke', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.systematicPlusRandomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.877999793992457) // Theoretical value: 10.878538750838393, error: -0.0050%
    testTotalLinearDistance(rowingStatistics, 43.23986903534371) // Theoretical value: 43.279900516098884, error: -0.092%
    testTotalWork(rowingStatistics, 1633.6405908458971) // Theoretical value: 1594.8052726033193, error: 2.44%
    testTotalCalories(rowingStatistics, 2.462348164590702) // Theoretical value: 2.4254070602873132, error: 1.52%
    testTotalCaloriesPerMinute(rowingStatistics, 14.624340975942022) // Theoretical value: 15.348639228172075, error: -4.72%
    testTotalCaloriesPerHour(rowingStatistics, 877.4604585565214) // Theoretical value: 920.9183536903246, error: -4.72%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 531.7342706797072) // Theoretical value: 531.6017575344398, error: 0.025%
    testStrokeCalories(rowingStatistics, 0.7504754550684937) // Theoretical value: 0.7509028283637807, error: -0.057%
    testCycleDistance(rowingStatistics, 11.65674470598464) // Theoretical value: 11.679372789786374, error: -0.19%
    testCycleStrokeRate(rowingStatistics, 20.486609088290507) // Theoretical value: 20.440246924647763, error: 0.23%
    testCycleDuration(rowingStatistics, 2.928742367339556) // Theoretical value: 2.9353852828289133, error: -0.23%
    testCycleLinearVelocity(rowingStatistics, 3.980162655554227) // Theoretical value: 3.9788210624707614, error: 0.034%
    testCyclePace(rowingStatistics, 125.62300671362296) // Theoretical value: 125.66536472728706, error: -0.034%
    testCyclePower(rowingStatistics, 176.5471152820698) // Theoretical value: 176.36859538921746, error: 0.10%
    testDriveLastStartTime(rowingStatistics, 8.013874340693084) // Theoretical value: 8.073597708951855, error: -0.74%
    testDriveDuration(rowingStatistics, 0.7908751151618691) // Theoretical value: 0.7325581395348837, error: 7.96%
    testDriveLength(rowingStatistics, 1.2891525454005721) // Theoretical value: 1.2086116106115072, error: 6.66%
    testDriveDistance(rowingStatistics, 3.189143627471973) // Theoretical value: 2.989083590639109, error: 6.69%
    testDriveHandleForceCurve(rowingStatistics, [17.98508138990051, 21.992805099625283, 27.34046941290389, 35.675843141178404, 47.69149345373608, 65.29606522615138, 88.12513389358173, 115.25277067966755, 144.23586519200526, 175.48497887878358, 208.11461774014037, 242.42172647924053, 277.6350589619146, 312.1985708029168, 345.95810272011374, 378.18653489942767, 409.1964978893619, 437.8087162626741, 464.04275654164013, 488.46415257124863, 511.5008393943514, 532.7693166610551, 553.249397343807, 573.3239660494456, 593.1879370516002, 612.0805422692594, 630.1205994471775, 646.7484079050386, 660.5930375468791, 672.9684793022052, 683.9596709906361, 693.6497765575848, 703.5192584838028, 712.171360642958, 719.3650043185417, 725.5326262542268, 730.2128741985681, 733.0181108138205, 733.8236625512437, 732.54712531321, 730.3574418906661, 726.8397913596981, 721.870019849628, 714.7511712422549, 703.8526829928983, 690.1067391455542, 675.1472900612118, 660.5085510299693, 646.2980859065268, 633.953030605015, 621.1243510761559, 607.6315132201855, 592.9660269727132, 577.3099105159421, 561.7421536931689, 544.3520256113129, 524.7364627089885, 505.16339125925435, 484.02632524405806, 462.94629101876916, 442.4479474144203, 422.1601506277219, 403.6457316693006, 387.0642655828773, 371.25898959035754, 357.21351770299515, 342.3523910008564, 327.4245452952785, 313.15680632516006, 297.4005393012473, 281.0641877244813, 263.5046634171425, 245.35044428830088, 227.04285137527972, 208.82603990875458, 189.83693711156647, 171.25951095641474, 151.60841546589378, 132.67343225905805, 115.45516034901817, 99.06173207444691, 83.17612785463315, 67.2269805127643, 52.017297983403104, 38.820722091514185, 29.156622453464024])
    testDrivePeakHandleForce(rowingStatistics, 733.8236625512437) // Theoretical value: 759.5927221482012, error: -3.39%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.4470588235294118) // Theoretical value: 0.45, error: -0.65%
    testDriveAverageHandleForce(rowingStatistics, 417.015563954325) // Theoretical value: 442.9016444865949, error: -5.84%
    testDriveHandleVelocityCurve(rowingStatistics, [1.389696141730251, 1.3882548511307826, 1.386590169880676, 1.3846730402295002, 1.3826382570905478, 1.3807483972159424, 1.3793203656041342, 1.3784679613516557, 1.3782970740055647, 1.3787523067097174, 1.3798985913454165, 1.3819017783217695, 1.385045830025363, 1.3891183126182725, 1.3938715079898032, 1.399308582499436, 1.4053778876210472, 1.4120491087729334, 1.419333501415658, 1.4271246189514184, 1.435372142740057, 1.4441059804628344, 1.4532031325086687, 1.4625976261817748, 1.472349812376864, 1.4822069074319033, 1.4923148956208618, 1.5026564685964336, 1.5133308115344835, 1.5244203924987598, 1.5358560428516783, 1.547518604493341, 1.5592708570694513, 1.5708973948666285, 1.5825649631268797, 1.5941027669935022, 1.6055547498211382, 1.6168107051525566, 1.6281807434730868, 1.6396370282009909, 1.651256794836264, 1.6629525782153136, 1.674480674429295, 1.6857308940404483, 1.6966397679117449, 1.7071245934240415, 1.7173559596858994, 1.7270507688655077, 1.7360969604898753, 1.7446129235794772, 1.7528190594991073, 1.7609828788022623, 1.769122311344057, 1.7770789858146432, 1.7846209834841928, 1.7916891906493164, 1.7986261576437836, 1.8054837788212, 1.8121163424262066, 1.81831538121168, 1.8236643397993955, 1.8282882065902073, 1.8324466319028085, 1.8364586688976594, 1.8403082244207296, 1.8439921788873015, 1.84719553537245, 1.8500196094392332, 1.8528990910144711, 1.8558952434493035, 1.8588259408725238, 1.861517723022442, 1.8635392509897524, 1.8649953050274226, 1.866195258776848, 1.867253037018218, 1.8681821999996273, 1.8688703249730845, 1.8690029932572119, 1.8687863895272394, 1.8684708532640708, 1.8679787804437165, 1.8673250288652055, 1.8663253680000167, 1.8647009721151628, 1.8625655178625913, 1.860137788025281])
    testDriveHandlePowerCurve(rowingStatistics, [21.728716761404463, 24.967876487511344, 30.495007359242017, 37.857610903267286, 49.32678558095468, 65.84995314708071, 90.06419256024651, 121.47767366212732, 158.85255659882014, 198.8655318437491, 242.15147515711362, 287.59396034985525, 335.7652013676212, 385.66794462884934, 435.16469267732293, 484.10214232147666, 531.4949935436811, 577.805550157679, 621.3965782033956, 662.2468421066541, 701.1278373278993, 738.6614211811426, 774.2220398763482, 809.1812552415497, 844.1334338440608, 879.2272577031629, 913.4169105481103, 946.8547947551637, 978.7442929935671, 1007.0214975791615, 1033.5827055849966, 1058.440315581154, 1081.5878815989788, 1105.156570390708, 1127.0574430959427, 1146.74174386248, 1164.8823542326784, 1180.615992044462, 1193.4859726440836, 1203.2044492890882, 1209.6234182112103, 1214.5497910108243, 1217.0791840380355, 1216.8785939421095, 1212.6752612911073, 1201.5642252846724, 1185.15892129102, 1166.0136463976796, 1146.7068878207015, 1127.5399931572058, 1111.2049548716911, 1093.7893478522763, 1074.9744671135816, 1053.7474658352075, 1030.279380280132, 1006.4673447041177, 979.0857922308863, 947.4031715770941, 915.4148368963387, 880.1125121026379, 844.2586421733224, 808.9223642878288, 773.5859461413513, 741.2787030876256, 712.3175513315385, 684.5986731462215, 659.8432150756603, 633.358636689992, 606.684642353448, 581.1862273126393, 552.815837282637, 523.2059667560286, 491.0512830966887, 457.5774266840734, 423.70629277572357, 389.93105722810964, 354.64998681427716, 320.06181789584633, 283.35658230873844, 247.93830445759184, 215.72460197107011, 185.04521346906753, 155.3168653470489, 125.46741914501477, 96.99670611645587, 72.30613834618086, 54.235335196874814])
    testRecoveryDuration(rowingStatistics, 2.138802013080367) // Theoretical value: 2.2028271432940296, error: -2.91%
    testDragFactor(rowingStatistics, 120.09824352711199) // Theoretical value: 120, error: 0.082%
  }, 60000)

  test('RandomAndSystematic_CurveFidelity_08: Test with the cleanSimulatorDrive', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicPlusRandomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 10.871870817879389) // Theoretical value: 10.872345897019454, error: -0.0044%
    testTotalLinearDistance(rowingStatistics, 43.097481411707975) // Theoretical value: 43.13331321545164, error: -0.083%
    testTotalWork(rowingStatistics, 1615.3258749110444) // Theoretical value: 1576.501619987966, error: 2.46%
    testTotalCalories(rowingStatistics, 2.444394829976658) // Theoretical value: 2.4074589390258745, error: 1.53%
    testTotalCaloriesPerMinute(rowingStatistics, 14.507569247428215) // Theoretical value: 15.229867425289282, error: -4.74%
    testTotalCaloriesPerHour(rowingStatistics, 870.4541548456929) // Theoretical value: 913.7920455173569, error: -4.74%
    testTotalNumberOfStrokes(rowingStatistics, 3) // Theoretical value: 3, error: 0%
    testStrokeWork(rowingStatistics, 525.4905845672977) // Theoretical value: 525.5005399959887, error: -0.0019%
    testStrokeCalories(rowingStatistics, 0.7445224602761975) // Theoretical value: 0.7450921449938273, error: -0.076%
    testCycleDistance(rowingStatistics, 11.620185242634056) // Theoretical value: 11.637665430710003, error: -0.15%
    testCycleStrokeRate(rowingStatistics, 20.48716538085858) // Theoretical value: 20.440246924647763, error: 0.23%
    testCycleDuration(rowingStatistics, 2.928662842545253) // Theoretical value: 2.9353852828289133, error: -0.23%
    testCycleLinearVelocity(rowingStatistics, 3.967720143389047) // Theoretical value: 3.964612583835829, error: 0.078%
    testCyclePace(rowingStatistics, 126.01695228759824) // Theoretical value: 126.11572743287861, error: -0.078%
    testCyclePower(rowingStatistics, 174.89655101414354) // Theoretical value: 174.48588343261864, error: 0.24%
    testDriveLastStartTime(rowingStatistics, 8.016800240702546) // Theoretical value: 8.073597708951855, error: -0.70%
    testDriveDuration(rowingStatistics, 0.8152755868075783) // Theoretical value: 0.7325581395348837, error: 11.29%
    testDriveLength(rowingStatistics, 1.3187882360994352) // Theoretical value: 1.1917475795802224, error: 10.66%
    testDriveDistance(rowingStatistics, 3.2624262622677076) // Theoretical value: 2.9473762315627403, error: 10.69%
    testDriveHandleForceCurve(rowingStatistics, [20.930571476439237, 25.947040077915315, 33.18656195313369, 42.46011324249803, 53.2956887932889, 66.98825592783578, 84.01387528747605, 106.02451137462015, 131.47759528441608, 159.6666205034795, 188.7041901363248, 218.72826193321515, 248.31368300127778, 277.9200248716594, 306.8444925261614, 334.7731015731136, 361.7024849657852, 387.26130466094014, 411.67367618512816, 433.7211198997609, 454.2238822729256, 473.03945614889955, 490.2719049598454, 505.91232827795324, 521.3689419527423, 536.6466747191458, 552.0606747718767, 566.544774060222, 580.0697572475057, 592.2377988109336, 601.737833327894, 610.0010903001155, 617.2110955096174, 623.3839869079657, 629.6856662260266, 635.007189670768, 639.089872673508, 642.7291731269153, 645.1266556274409, 646.7381488219943, 647.347289806492, 647.1698795290301, 647.2641155254753, 647.2278578873604, 647.0246400324353, 646.7210621569486, 643.4646011964936, 638.3655100996228, 632.8722203309189, 627.793390624668, 623.4066338276501, 620.9334454733939, 617.5359036959139, 612.9162455905097, 606.9162656348864, 598.818445698973, 589.638361940403, 577.6690726943581, 563.5710364944632, 548.628233010339, 531.7364446909799, 513.9447298819586, 495.9041285642283, 476.96479635302086, 459.7895416320181, 443.94666209261317, 428.0044864459947, 412.8594802842533, 396.41646768306373, 378.91692106981856, 361.4817732798763, 342.6047624212567, 321.8899744519401, 299.7053388392459, 276.2690705266483, 251.72253221768878, 226.57064427806293, 200.3326795849614, 174.4670416005691, 148.62247719060937, 123.8942299637602, 101.4945305377411, 80.96875458308321, 61.97544574387485, 45.061867935109454, 30.419867056863648, 18.70493455259468])
    testDrivePeakHandleForce(rowingStatistics, 647.347289806492) // Theoretical value: 659.2587883639692, error: -1.81%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.46511627906976744) // Theoretical value: 0.45569620253164556, error: 2.07%
    testDriveAverageHandleForce(rowingStatistics, 407.4330330321948) // Theoretical value: 443.3153946513404, error: -8.09%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3884315112391215, 1.386882048690523, 1.3854097830201784, 1.3839822864797164, 1.382508328846763, 1.3809770780222868, 1.379568636504445, 1.378528947537844, 1.3781538804737778, 1.3786055204797316, 1.3798196857145475, 1.3816182938572985, 1.384041751237265, 1.3871975510983423, 1.3912778412537723, 1.396090283886725, 1.401399725632052, 1.4071846635026533, 1.4134108733729325, 1.4200500974540382, 1.4271449329498709, 1.4347277917549706, 1.4426628735563851, 1.4509176639352137, 1.4593907286140053, 1.4680885053467698, 1.4770724084789824, 1.4861282159612628, 1.495337778252405, 1.5046974952284131, 1.5142869209521301, 1.5242226286605318, 1.5344592838880566, 1.5448677972469318, 1.5553148697735815, 1.5655896180499926, 1.5758312859456938, 1.585895058826588, 1.5958370773385324, 1.6055826365502963, 1.6153524962083299, 1.625200716203433, 1.635197489101867, 1.6453312397476898, 1.655370037239938, 1.6652470007077287, 1.6748266197446913, 1.684229414711214, 1.6935587991492396, 1.7025944903428232, 1.7112483429388785, 1.7196465540656258, 1.7278471828294506, 1.7361968434649562, 1.7446314758089871, 1.7530400353191131, 1.7612226001722169, 1.7690544713684757, 1.7767277202127054, 1.784442108022553, 1.791989994057494, 1.799119127583983, 1.8055236301387596, 1.8112991840364872, 1.816537425759258, 1.8216224103180767, 1.8265116366946668, 1.8311959538027016, 1.8355403933607926, 1.8395108480028164, 1.8434194642889983, 1.8473498104207637, 1.8511091376184876, 1.8545610710479743, 1.857347468727471, 1.859529544018685, 1.8613237499973465, 1.8627984899478105, 1.8639853998993932, 1.8647953514834361, 1.8650119175236417, 1.8647081733250708, 1.8640894927656149, 1.8631471211907313, 1.8618662763394396, 1.8602291564552247, 1.858023805635344, 1.8554180896660322, 1.852639252417653])
    testDriveHandlePowerCurve(rowingStatistics, [22.993415036880137, 29.02823384950747, 35.94728316436053, 45.929613892298725, 58.70146020153027, 73.60012458094124, 92.41489689217521, 115.81555907862003, 146.11809177626893, 181.2557386784959, 220.311146122215, 260.7171612198723, 302.72904669113024, 344.4601329635826, 386.66397224463697, 428.38261467992675, 469.15093269355253, 508.9821895946519, 547.3593388443608, 584.5972439859534, 618.9828985782872, 651.6876275758043, 682.4364611133211, 711.344167037406, 738.32376138037, 765.4157507256281, 792.6659963296457, 820.4329457011, 847.1758037237232, 872.8295107880755, 896.8179528328757, 917.1824220795355, 936.0218361928489, 953.5095455563084, 969.5583844166988, 985.82934167836, 1000.6641962836474, 1013.5294712190297, 1025.691045163068, 1035.8041566511815, 1044.7100830927627, 1052.0692790258622, 1058.250562028228, 1064.963869641722, 1071.4016032137251, 1077.4558411980106, 1083.1456504500186, 1083.742008660555, 1081.109526702609, 1077.5247554264517, 1074.310399414443, 1072.0390696433699, 1072.8781044857878, 1072.163886723125, 1069.3129740918746, 1063.9485117443253, 1054.6525799650308, 1043.1023806810535, 1026.3606545656344, 1005.659888382635, 983.1363040119709, 956.6572084770445, 927.939354387158, 898.2307434287119, 866.4244033449053, 837.5629330667605, 810.873744383913, 783.7600837893087, 757.8202528436907, 729.2123926299536, 698.5028276485616, 667.783285339141, 634.1988063095993, 596.9646157791951, 556.6569524571823, 513.7304987428843, 468.53712762625634, 422.05545402767814, 373.4171898690913, 325.3453281638085, 277.1826911723721, 231.02658324123954, 189.19488794858202, 150.85670200787033, 115.38999239162524, 83.8254005772254, 56.52083715591503, 34.705473934903374, 20.13340066882373])
    testRecoveryDuration(rowingStatistics, 2.1235032641809175) // Theoretical value: 2.2028271432940296, error: -3.60%
    testDragFactor(rowingStatistics, 120.09481872010481) // Theoretical value: 120, error: 0.079%
  }, 60000)
})

/**
 * A session of 200 strokes of the cleanSimulatorDrive, the series of the Totals tests of Rower.test.ts. At the end of the stream the rower is in
 * the last recovery, so the drive values are those of the 200th drive, the recovery values those of the 199th recovery, and the cycle values those
 * of the 199th recovery and the 200th drive. The theoretical work is that of 200 drives of 525.5005399959887 J each
 */
describe('Test of RowingStatistics totals over a session of 200 strokes', () => {
  test('Totals_01: RowingStatistics totals over 200 strokes with clean data', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.noNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 589.144773045899) // Theoretical value: 589.144773045899, error: 0%
    testTotalLinearDistance(rowingStatistics, 2335.7220485134276) // Theoretical value: 2335.758695338353, error: -0.0016%
    testTotalWork(rowingStatistics, 105156.91400954996) // Theoretical value: 105100.10799919773, error: 0.054%
    testTotalCalories(rowingStatistics, 149.24483966768204) // Theoretical value: 149.19073870544182, error: 0.036%
    testTotalCaloriesPerMinute(rowingStatistics, 15.23552326028971) // Theoretical value: 15.229867425289282, error: 0.037%
    testTotalCaloriesPerHour(rowingStatistics, 914.1313956173823) // Theoretical value: 913.7920455173569, error: 0.037%
    testTotalNumberOfStrokes(rowingStatistics, 200) // Theoretical value: 200, error: 0%
    testStrokeWork(rowingStatistics, 525.701031178236) // Theoretical value: 525.5005399959887, error: 0.038%
    testStrokeCalories(rowingStatistics, 0.7452905660342675) // Theoretical value: 0.7450921449938273, error: 0.027%
    testCycleDistance(rowingStatistics, 11.635366988873475) // Theoretical value: 11.637665430710003, error: -0.020%
    testCycleStrokeRate(rowingStatistics, 20.439622155308303) // Theoretical value: 20.440246924647763, error: -0.0031%
    testCycleDuration(rowingStatistics, 2.935475007517084) // Theoretical value: 2.9353852828289133, error: 0.0031%
    testCycleLinearVelocity(rowingStatistics, 3.9637083398710016) // Theoretical value: 3.964612583835829, error: -0.023%
    testCyclePace(rowingStatistics, 126.14449831499773) // Theoretical value: 126.11572743287861, error: 0.023%
    testCyclePower(rowingStatistics, 174.36652115997634) // Theoretical value: 174.48588343261864, error: -0.068%
    testDriveLastStartTime(rowingStatistics, 586.3110832397597) // Theoretical value: 586.3444984262478, error: -0.0057%
    testDriveDuration(rowingStatistics, 0.7775977397034239) // Theoretical value: 0.7325581395348837, error: 6.15%
    testDriveLength(rowingStatistics, 1.259516854701643) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveDistance(rowingStatistics, 3.1149801387532396) // Theoretical value: 2.9473762315627403, error: 5.69%
    testDriveHandleForceCurve(rowingStatistics, [23.586478937941045, 36.04797507875589, 51.608763813202735, 70.24190094836852, 91.79493687003847, 116.00715598330082, 142.49607375027543, 170.68776378288976, 199.90674690063065, 229.37910115355078, 258.4905502829097, 286.6294866396874, 313.7178227884524, 339.72831893724333, 364.64789836136674, 388.4616512207632, 411.1726351596061, 432.78537444266254, 453.30633701063863, 472.74341539152385, 491.0827285027095, 508.3611460838748, 524.5997519219461, 539.7983558982525, 553.9829421772429, 567.1646361036987, 579.3580360370801, 590.5718158729695, 600.8252135045601, 610.1335741202444, 618.5040948237458, 625.9283323947741, 632.4531022987403, 638.0836171549915, 642.8435003507917, 646.7405857747835, 649.7822361569023, 651.9874398982469, 653.368487461986, 653.944408075557, 653.7209475517861, 652.7080877008468, 650.9577589304132, 648.4316588111014, 645.1989576140329, 641.213560271388, 636.4778395284189, 631.0286149170354, 624.7885304198998, 617.7361610885828, 610.13465983546, 601.8472686438707, 592.8816572640592, 583.1297972345888, 572.5329138841148, 561.255016621025, 549.3552250198129, 536.9238117761464, 523.862712831843, 510.1799972021723, 495.7928685672402, 480.660668778471, 464.99909748619604, 448.7279178229087, 431.84680074776804, 414.4501556802609, 396.52422052267957, 377.9439760376344, 358.1929297392288, 337.9990164329591, 317.1732999979522, 295.7125191101626, 273.30990898670683, 250.2891543184306, 226.27622359502294, 202.00763612036147, 177.3391502265802, 152.7929387752468, 128.9103952163062, 106.23569914083303, 85.63329933732511, 66.70093506111094, 50.07768210734304, 35.935176267932455])
    testDrivePeakHandleForce(rowingStatistics, 653.944408075557) // Theoretical value: 659.2754846744546, error: -0.81%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.46987951807228917) // Theoretical value: 0.46153846153846156, error: 1.81%
    testDriveAverageHandleForce(rowingStatistics, 422.0577528486923) // Theoretical value: 448.70821039227735, error: -5.94%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3844060011649728, 1.382441772098602, 1.3806111284036378, 1.3790396930766233, 1.3778578831429469, 1.3771951406629501, 1.3771702782845228, 1.377870462284414, 1.3793387795799297, 1.381571604071668, 1.384527048968746, 1.3881435983445418, 1.3923516288656188, 1.39712782537103, 1.402441861233646, 1.4082643449785581, 1.4145632166075544, 1.421307100273234, 1.4284624394232173, 1.435999079543183, 1.443887280245228, 1.4521021257506657, 1.460611685649461, 1.4693882383508394, 1.4784046022515545, 1.4876345700836593, 1.4970537523646028, 1.5066384475932855, 1.5163664240102561, 1.526215221564193, 1.5361633356477946, 1.5461934704375502, 1.5562843376056748, 1.5664195004437396, 1.576574689376326, 1.5867310512416533, 1.5968752948765648, 1.6069906431996355, 1.6170630082672288, 1.6270784788459887, 1.6370240071660396, 1.6468856383788721, 1.656651353948292, 1.6663057430599046, 1.6758461946161745, 1.6852509384246115, 1.6945114667067833, 1.7036159052061177, 1.7125584271716034, 1.7213378436229354, 1.7299446563214977, 1.7383454988766998, 1.7465465065171517, 1.7545394432685948, 1.7623280171776763, 1.7699003513508431, 1.7772452439525908, 1.7843337251949147, 1.7911594629207628, 1.7977280354869383, 1.8040327502208007, 1.8100903678761735, 1.8158958418857487, 1.8213708267996371, 1.8265558843382697, 1.8314441777769657, 1.8360382754942766, 1.8403343104366092, 1.8443122422141167, 1.847989528784507, 1.8512849303152035, 1.854237791644165, 1.8568409345884422, 1.8591373457721678, 1.8610837451208149, 1.8626185214027475, 1.8637330016054952, 1.8644445151363085, 1.8647211657011493, 1.8645392914759495, 1.863896047271998, 1.8628336735157618, 1.861329731063175, 1.8594844100737575, 1.8573695080367643])
    testDriveHandlePowerCurve(rowingStatistics, [19.591575176817468, 32.60693374053357, 49.76823555014739, 71.17053380902306, 96.78335694865561, 126.41954099487924, 159.7616072885184, 196.34113101200597, 235.43625178551846, 276.18548498025325, 317.58157001522915, 358.8220026077789, 399.08903260368487, 438.3038995325647, 476.44921592412527, 513.520633733678, 549.5035628795247, 584.402585790404, 618.2176517230562, 650.947482698369, 682.5882043035074, 713.1022739782214, 742.5182305002603, 770.8407053158758, 798.040373647799, 824.1241760195234, 849.0759466875467, 872.8830920156009, 895.5232725565381, 916.9885863502159, 937.2648264112654, 956.3269928553633, 974.1224601696256, 990.6868725568861, 1005.9864805122534, 1020.0197430954757, 1032.7640636177496, 1044.1939736214779, 1054.3047709143082, 1063.0818047055525, 1070.5226953716724, 1076.6036400304645, 1081.3097372226084, 1084.6946521951525, 1086.671727887238, 1087.32214878963, 1086.543730487748, 1084.3137707318415, 1080.6733722625936, 1075.472141673333, 1068.6493708917499, 1060.6248396336382, 1051.1542445068421, 1040.2342528602442, 1027.6659793176532, 1013.3262054434167, 997.487808934249, 980.2330551148934, 961.716166330331, 941.7626856040472, 920.3814234602752, 897.4298958552591, 872.8297097928487, 846.9357906495179, 819.6266187662934, 790.9033089211092, 760.9463491135206, 729.7371279470195, 697.046701877288, 661.9367834427395, 625.732485583698, 588.1147193566951, 549.0911103540169, 508.1206587667789, 465.8090766820664, 421.4662850211591, 376.4882980138319, 330.6390059588813, 284.91622690388255, 240.35849696049618, 198.0122997077759, 159.52059357982418, 124.15243351895992, 93.11866917123392, 66.74490066598412])
    testRecoveryDuration(rowingStatistics, 2.153290005528106) // Theoretical value: 2.2028271432940296, error: -2.25%
    testDragFactor(rowingStatistics, 119.99999999993732) // Theoretical value: 120, error: -5.2e-11%
  }, 300000) // Timeout in ms

  test('Totals_02: RowingStatistics totals over 200 strokes with random noisy data', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.randomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 589.143569669833) // Theoretical value: 589.144773045899, error: -0.00020%
    testTotalLinearDistance(rowingStatistics, 2335.781583287944) // Theoretical value: 2335.758695338353, error: 0.00098%
    testTotalWork(rowingStatistics, 104911.37052130325) // Theoretical value: 105100.10799919773, error: -0.18%
    testTotalCalories(rowingStatistics, 149.01088844515584) // Theoretical value: 149.19073870544182, error: -0.12%
    testTotalCaloriesPerMinute(rowingStatistics, 15.211460394527819) // Theoretical value: 15.229867425289282, error: -0.12%
    testTotalCaloriesPerHour(rowingStatistics, 912.6876236716689) // Theoretical value: 913.7920455173569, error: -0.12%
    testTotalNumberOfStrokes(rowingStatistics, 200) // Theoretical value: 200, error: 0%
    testStrokeWork(rowingStatistics, 524.5013306293695) // Theoretical value: 525.5005399959887, error: -0.19%
    testStrokeCalories(rowingStatistics, 0.7436991731685092) // Theoretical value: 0.7450921449938273, error: -0.19%
    testCycleDistance(rowingStatistics, 11.617004186778246) // Theoretical value: 11.637665430710003, error: -0.18%
    testCycleStrokeRate(rowingStatistics, 20.477192602145024) // Theoretical value: 20.440246924647763, error: 0.18%
    testCycleDuration(rowingStatistics, 2.930089156543602) // Theoretical value: 2.9353852828289133, error: -0.18%
    testCycleLinearVelocity(rowingStatistics, 3.9646376270508563) // Theoretical value: 3.964612583835829, error: 0.00063%
    testCyclePace(rowingStatistics, 126.11493080439007) // Theoretical value: 126.11572743287861, error: -0.00063%
    testCyclePower(rowingStatistics, 174.4892250119202) // Theoretical value: 174.48588343261864, error: 0.0019%
    testDriveLastStartTime(rowingStatistics, 586.2991005187946) // Theoretical value: 586.3444984262478, error: -0.0077%
    testDriveDuration(rowingStatistics, 0.7802820510895572) // Theoretical value: 0.7325581395348837, error: 6.51%
    testDriveLength(rowingStatistics, 1.259516854701849) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveDistance(rowingStatistics, 3.114898991033843) // Theoretical value: 2.9473762315627403, error: 5.68%
    testDriveHandleForceCurve(rowingStatistics, [19.23586498300023, 27.373977842644216, 38.4551218570184, 53.54537510702268, 71.93923580725118, 92.52987730948762, 115.44986393186996, 139.51195758931453, 164.682439988013, 191.50768816070837, 220.10079804455194, 249.8735966348935, 279.7596794294057, 309.0739164801792, 336.86497973144253, 362.03642168708325, 385.289744238562, 407.77326505952897, 429.40632531807404, 450.3775973562147, 470.2330343123992, 488.1724608029274, 503.9332753322405, 517.5943547017508, 530.4856269412896, 542.485263537527, 553.9722156175154, 565.445552932151, 577.431755734693, 589.9920270029423, 602.1876450804021, 614.1078268184207, 625.762141884771, 636.7972830250817, 646.6367486155731, 654.6955887754036, 660.2476398161704, 663.2401135163997, 663.5368025175866, 662.1322557388723, 658.6893886370777, 653.7680478863165, 649.4574088528107, 646.0763152777382, 643.2404641284064, 640.693902248107, 637.868079501952, 635.232440074544, 632.20310478873, 628.8802238502666, 624.8365880354789, 618.8026374718788, 611.7335852640658, 603.1401924917633, 592.9612082481198, 580.9304977112901, 567.5322063826378, 553.2691715120627, 538.6209892035682, 522.5757390141047, 505.80844485425206, 488.44249527882283, 470.54284957968724, 452.6436212828992, 433.9084066942625, 415.27403054963224, 396.19201338397795, 377.1237697836646, 359.47458371065204, 342.76862214790896, 326.80825281844244, 311.4635765400954, 296.47779262239965, 280.2789760976929, 262.3937975386606, 241.99557161558036, 219.72066782689123, 195.79575452336067, 170.99319492071086, 145.91601596776434, 119.87024327181658, 93.71483670395892, 68.09724771085754, 44.14596842961293])
    testDrivePeakHandleForce(rowingStatistics, 663.5368025175866) // Theoretical value: 659.2754846744546, error: 0.65%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.4578313253012048) // Theoretical value: 0.46153846153846156, error: -0.80%
    testDriveAverageHandleForce(rowingStatistics, 421.1219079011298) // Theoretical value: 448.70821039227735, error: -6.15%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3859483850394627, 1.3841751831078084, 1.382587812287065, 1.381199347630027, 1.3799367790958443, 1.378911361780888, 1.378281700193727, 1.3781755952064005, 1.3786406606368686, 1.3797946261988447, 1.3816719130894417, 1.3843049739012583, 1.387649295751732, 1.3918185420857931, 1.3967243117122747, 1.4021882451172278, 1.4080617757598004, 1.414395803921626, 1.4211900354622307, 1.4283695966576226, 1.4359837399248636, 1.4439492239827243, 1.4522131318557578, 1.4607522736390115, 1.4694936072501645, 1.478425146177114, 1.487554852416261, 1.4967589228014755, 1.506004803774535, 1.5152739176503334, 1.5245441607567218, 1.533941131044095, 1.543517351613772, 1.5533632713275676, 1.5635299273640544, 1.5740294328511053, 1.5848219949590863, 1.595757204601814, 1.6067254794738108, 1.6176117706668325, 1.6281395077219956, 1.638323574847819, 1.648120343880266, 1.6575500003442045, 1.666683811430463, 1.6756487657865073, 1.6845767483537195, 1.693615843942937, 1.7027204242913359, 1.7118922620970085, 1.7210282230916856, 1.7300496149667408, 1.7388590484858824, 1.747401669779292, 1.7557063457697453, 1.763636768198048, 1.7712924342053085, 1.778720748611188, 1.7859239493950387, 1.7929525547709664, 1.799726909314441, 1.8061845742268754, 1.81222928743678, 1.8178231196956531, 1.8229962926400218, 1.8277885955583384, 1.832205819698217, 1.8363055344491228, 1.8401400872636098, 1.84366028921329, 1.8469429216689977, 1.849968400155885, 1.8527754394297944, 1.855288002510021, 1.8575695127112393, 1.8596557421336215, 1.8615945037139814, 1.863383960027303, 1.8648370555135858, 1.8659000927077753, 1.8664858805496454, 1.866428251939298, 1.8657459221596584, 1.8644439608245884, 1.8625401255122385])
    testDriveHandlePowerCurve(rowingStatistics, [17.728302154014152, 26.62580693508142, 37.846928139056054, 53.114189221947, 73.88923246066368, 99.19782961245313, 127.53223661683755, 159.1101849408028, 192.33685737767536, 227.2279457247741, 264.60079387234214, 304.6866294927096, 346.73692039736227, 389.37470915782427, 431.6910532639954, 472.3481147710819, 509.76964681043836, 544.9521975450585, 579.5233010305016, 613.3509396968093, 646.7349066299515, 678.9926249864305, 708.9304581883514, 736.1216777039243, 760.601595382997, 784.283290555534, 806.9765861395623, 829.162856709619, 851.5637189887676, 874.9672786878184, 899.4688996603578, 923.7203973954121, 947.8860864560576, 972.0359277910734, 995.6516096738331, 1017.8252746840533, 1037.5759690939487, 1053.5949280579975, 1065.6447893959019, 1073.3449420230816, 1078.043684905542, 1079.1463539062215, 1077.488419900326, 1076.5081282675226, 1076.8049356220502, 1077.8450898207045, 1079.298050539172, 1080.3034857899588, 1081.6232498873483, 1082.263603161531, 1082.320614190526, 1080.9982985479123, 1076.0105653949056, 1068.9442883505017, 1058.9370633465744, 1045.7681889815237, 1028.9977953951325, 1009.4813109978847, 988.0966638653442, 965.7218786458027, 940.4936196585644, 913.5834106094353, 885.1697951729839, 855.3636707734295, 825.1676434858792, 793.0928372726625, 760.8674955425713, 727.5295868815397, 693.9605666388941, 662.7490149688078, 633.0740804463156, 604.5849406242739, 577.0720648904507, 550.0516916629921, 520.6376810529965, 487.9621322930171, 450.49762604268756, 409.4239681151162, 365.12717834740477, 319.0562182549531, 272.35018354988875, 223.729208609355, 174.84807442626965, 126.96350224328437, 82.22363757975059])
    testRecoveryDuration(rowingStatistics, 2.1505651961319927) // Theoretical value: 2.2028271432940296, error: -2.37%
    testDragFactor(rowingStatistics, 119.9906219567895) // Theoretical value: 120, error: -0.0078%
  }, 300000) // Timeout in ms

  test('Totals_03: RowingStatistics totals over 200 strokes with systematic noisy data', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.systematicNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 589.1442085345154) // Theoretical value: 589.144773045899, error: -0.000096%
    testTotalLinearDistance(rowingStatistics, 2335.823730127624) // Theoretical value: 2335.758695338353, error: 0.0028%
    testTotalWork(rowingStatistics, 105178.69307403962) // Theoretical value: 105100.10799919773, error: 0.075%
    testTotalCalories(rowingStatistics, 149.26553459124733) // Theoretical value: 149.19073870544182, error: 0.050%
    testTotalCaloriesPerMinute(rowingStatistics, 15.23413977089453) // Theoretical value: 15.229867425289282, error: 0.028%
    testTotalCaloriesPerHour(rowingStatistics, 914.0483862536718) // Theoretical value: 913.7920455173569, error: 0.028%
    testTotalNumberOfStrokes(rowingStatistics, 200) // Theoretical value: 200, error: 0%
    testStrokeWork(rowingStatistics, 525.5566711583961) // Theoretical value: 525.5005399959887, error: 0.011%
    testStrokeCalories(rowingStatistics, 0.7451530803010865) // Theoretical value: 0.7450921449938273, error: 0.0082%
    testCycleDistance(rowingStatistics, 11.635366988873002) // Theoretical value: 11.637665430710003, error: -0.020%
    testCycleStrokeRate(rowingStatistics, 20.439622155308303) // Theoretical value: 20.440246924647763, error: -0.0031%
    testCycleDuration(rowingStatistics, 2.935475007517084) // Theoretical value: 2.9353852828289133, error: 0.0031%
    testCycleLinearVelocity(rowingStatistics, 3.9637083398708324) // Theoretical value: 3.964612583835829, error: -0.023%
    testCyclePace(rowingStatistics, 126.14449831500312) // Theoretical value: 126.11572743287861, error: 0.023%
    testCyclePower(rowingStatistics, 174.36652115995403) // Theoretical value: 174.48588343261864, error: -0.068%
    testDriveLastStartTime(rowingStatistics, 586.3105187283761) // Theoretical value: 586.3444984262478, error: -0.0058%
    testDriveDuration(rowingStatistics, 0.7775977397034239) // Theoretical value: 0.7325581395348837, error: 6.15%
    testDriveLength(rowingStatistics, 1.259516854701643) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveDistance(rowingStatistics, 3.114980138753107) // Theoretical value: 2.9473762315627403, error: 5.69%
    testDriveHandleForceCurve(rowingStatistics, [22.59986065534836, 34.898563235687895, 50.31259717542144, 68.82707471538092, 90.30061300775904, 114.12175526193651, 140.56332768749212, 168.75813389682006, 198.03144726318348, 227.60394911311326, 256.8536586853702, 285.4684303934794, 313.1392878556584, 339.1858544478853, 364.15538755389235, 388.0282941425244, 410.8028055939108, 432.78342481011566, 453.3041998516527, 472.7412887459489, 491.10382070737614, 508.402498234643, 524.6482538456897, 539.8531580354999, 554.042489223677, 567.2271800794222, 579.4215181989782, 590.635530402622, 600.8862704188441, 610.1915362756899, 618.5554818464327, 625.973307780786, 632.469971119411, 638.0842904648999, 642.8438694666313, 646.7447254622946, 649.7898994450994, 651.995972762618, 653.3778092162579, 653.9534186326669, 653.7118359787305, 652.7219714337444, 650.9742629175446, 648.4933144597169, 645.2715230004197, 641.1759732221769, 636.4247733214188, 630.9559364833328, 624.779462329393, 617.9064295971752, 610.3423694217016, 602.0916495752864, 593.1749302867943, 583.5377613897133, 573.2235131870489, 562.2362498415065, 550.5793035880251, 538.0770056326364, 524.7269637025294, 510.9584342799874, 496.5451538835216, 481.49714270970566, 465.6551108164274, 448.9826035671523, 431.97645896769495, 414.3599509854994, 396.1357084854361, 377.3029571735378, 357.85757063558304, 337.62253898566615, 316.6361653759529, 295.06296454059094, 272.8649840074923, 250.0605110636464, 226.37504040125043, 202.38935376027626, 177.73734297750306, 153.23446092226752, 129.38032198978271, 106.71916898179086, 85.77171045636172, 67.22327975940838, 50.89867287797732, 36.61128577574089])
    testDrivePeakHandleForce(rowingStatistics, 653.9534186326669) // Theoretical value: 659.2754846744546, error: -0.81%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.46987951807228917) // Theoretical value: 0.46153846153846156, error: 1.81%
    testDriveAverageHandleForce(rowingStatistics, 421.93982236263446) // Theoretical value: 448.70821039227735, error: -5.97%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3844445448559841, 1.3825458031081355, 1.380707542013024, 1.3791205793548167, 1.3779144363537097, 1.3772228604818344, 1.3772044483539905, 1.3778737272075015, 1.3793081289344824, 1.3815085935590519, 1.38443484402873, 1.3880333370594655, 1.3922697930456949, 1.397097232164452, 1.4024008152778211, 1.4082157646964024, 1.4145088373875752, 1.4212483452425964, 1.4284463268499086, 1.4359815029460772, 1.4438698917213184, 1.4520819826186715, 1.4605925369925783, 1.4693709291776949, 1.4783897573801081, 1.4876212608718056, 1.4970426995384638, 1.5066297051880702, 1.5163622405727009, 1.526214929421917, 1.5361662215488852, 1.5461949571376052, 1.556286476115556, 1.5664203541736677, 1.5765747527927765, 1.5867315747893596, 1.596875295656962, 1.6069902340570534, 1.6170619514328068, 1.6270769399193312, 1.637021892970376, 1.646885706871921, 1.6566489060216578, 1.6663033995940932, 1.6758390293188161, 1.6852437186810485, 1.6945156371493837, 1.7036213952272907, 1.7125646972077881, 1.721335136415344, 1.72992502458319, 1.7383252801723819, 1.7465273177589626, 1.7545250688233693, 1.7623038655541745, 1.7698594975423414, 1.7771847125770994, 1.7842712899012176, 1.7911478270013614, 1.7977594146558151, 1.8040798050402131, 1.8101274691587736, 1.815895237655557, 1.821393357766946, 1.8266134078044372, 1.8315023276396991, 1.8360842620558657, 1.8403530779105508, 1.8443027238791365, 1.8479270637318794, 1.8512819372796052, 1.854295831386264, 1.8568943909888729, 1.8591317615251401, 1.8609990215327412, 1.8625421730964167, 1.8636987618574283, 1.864417675623802, 1.8646989952508195, 1.8645247860844507, 1.863889725520562, 1.8628035411421535, 1.8613445252299097, 1.859541118226191, 1.8574277996037825])
    testDriveHandlePowerCurve(rowingStatistics, [19.072766230299436, 31.245342499880554, 48.18470946493272, 69.38713816541272, 94.83781986231875, 124.36406854980905, 157.16898900070439, 193.67851622945417, 232.7694659076977, 273.5821461890242, 315.102837790736, 356.52144100098735, 397.449072505009, 437.48603234508795, 475.67451880841867, 512.8093575525193, 548.8694512210262, 583.8528076713617, 618.2078934915334, 650.9364461947451, 682.5769133938098, 713.1230096443715, 742.5688947099021, 770.9028922446963, 798.1133793289879, 824.2053863954801, 849.1633089176885, 872.9736711437507, 895.6174162431655, 917.0815967978951, 937.3556267017361, 956.4073667407757, 974.1937933085577, 990.713836165077, 1005.9875825006538, 1020.0206653424734, 1032.7706746871825, 1044.2060225971895, 1054.3178800418502, 1063.0959664307857, 1070.536063284497, 1076.5886790863728, 1081.3311399120125, 1084.7206273477636, 1086.7704066239137, 1087.439780980211, 1086.4827127894532, 1084.2268602830477, 1080.5528623150353, 1075.4548410182708, 1068.9317954110045, 1060.9735703260549, 1051.569513777794, 1040.740285385735, 1028.3708525939212, 1014.5250790286862, 999.1976680750041, 982.3828442059198, 963.7754593982961, 943.3328391199823, 921.8097924994922, 898.8100227222328, 874.3483683913126, 848.141125851272, 820.1176435467047, 791.1658900848882, 760.7997848307153, 729.029570381449, 695.8608716428089, 661.2946897388366, 625.0345080426431, 587.1371215227612, 547.9007638439721, 507.2919583763783, 465.3623664134231, 421.6330596837341, 377.1927880161519, 331.3766438656667, 285.7361453195532, 241.23281718153697, 198.91276258125265, 159.77584596793008, 125.12568374817339, 94.64817507974304, 68.00281997909966])
    testRecoveryDuration(rowingStatistics, 2.153290005528106) // Theoretical value: 2.2028271432940296, error: -2.25%
    testDragFactor(rowingStatistics, 119.99999999992198) // Theoretical value: 120, error: -6.5e-11%
  }, 300000) // Timeout in ms

  test('Totals_04: RowingStatistics totals over 200 strokes with random and systematic noisy data', async () => {
    const rowingStatistics = createRowingStatistics(theoreticalConfig)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.systematicPlusRandomNoise)

    feedImpulses(rowingStatistics, stream, 0, stream.currentDt.length)

    testIsMoving(rowingStatistics, true) // Theoretical value: true
    testIsDriveStart(rowingStatistics, false) // Theoretical value: false
    testIsRecoveryStart(rowingStatistics, false) // Theoretical value: false
    testStrokeState(rowingStatistics, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTime(rowingStatistics, 589.1430506570805) // Theoretical value: 589.144773045899, error: -0.00029%
    testTotalLinearDistance(rowingStatistics, 2335.7831436155584) // Theoretical value: 2335.758695338353, error: 0.0010%
    testTotalWork(rowingStatistics, 104953.21999637657) // Theoretical value: 105100.10799919773, error: -0.14%
    testTotalCalories(rowingStatistics, 149.0507018370201) // Theoretical value: 149.19073870544182, error: -0.094%
    testTotalCaloriesPerMinute(rowingStatistics, 15.21146239487274) // Theoretical value: 15.229867425289282, error: -0.12%
    testTotalCaloriesPerHour(rowingStatistics, 912.6877436923643) // Theoretical value: 913.7920455173569, error: -0.12%
    testTotalNumberOfStrokes(rowingStatistics, 200) // Theoretical value: 200, error: 0%
    testStrokeWork(rowingStatistics, 524.5257871179638) // Theoretical value: 525.5005399959887, error: -0.19%
    testStrokeCalories(rowingStatistics, 0.7437224466676319) // Theoretical value: 0.7450921449938273, error: -0.18%
    testCycleDistance(rowingStatistics, 11.617008463537992) // Theoretical value: 11.637665430710003, error: -0.18%
    testCycleStrokeRate(rowingStatistics, 20.47719414478783) // Theoretical value: 20.440246924647763, error: 0.18%
    testCycleDuration(rowingStatistics, 2.930088935806282) // Theoretical value: 2.9353852828289133, error: -0.18%
    testCycleLinearVelocity(rowingStatistics, 3.9646393346638416) // Theoretical value: 3.964612583835829, error: 0.00067%
    testCyclePace(rowingStatistics, 126.11487648532716) // Theoretical value: 126.11572743287861, error: -0.00067%
    testCyclePower(rowingStatistics, 174.4894504702687) // Theoretical value: 174.48588343261864, error: 0.0020%
    testDriveLastStartTime(rowingStatistics, 586.2985818257229) // Theoretical value: 586.3444984262478, error: -0.0078%
    testDriveDuration(rowingStatistics, 0.7802817682335217) // Theoretical value: 0.7325581395348837, error: 6.51%
    testDriveLength(rowingStatistics, 1.259516854701849) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveDistance(rowingStatistics, 3.114900098024967) // Theoretical value: 2.9473762315627403, error: 5.68%
    testDriveHandleForceCurve(rowingStatistics, [19.22782810111752, 27.366034355790756, 38.44769514892983, 53.53894986873658, 71.93411263589995, 92.52620246764556, 115.44765147457672, 139.51127171616525, 164.68249736006842, 191.5081376981259, 220.1139187071032, 249.88377571492214, 279.75606406872913, 309.0693356110525, 336.8592214864627, 362.0296024477869, 385.28180904003693, 407.7646193210423, 429.3972086976083, 450.36862470927286, 470.22502354714055, 488.16577348937204, 503.92807284188314, 517.5905465755386, 530.48349559367, 542.4849045528867, 553.9739429782254, 565.449014427515, 577.4370575229727, 589.9989314274458, 602.1959870888289, 614.1164762421057, 625.7711709131656, 636.8063846985202, 646.6460508857419, 654.7045989836923, 660.2564366124885, 663.2483369927911, 663.5444783554974, 662.1394798680221, 658.6961426503706, 653.7742617225218, 649.4631857229772, 646.0822904276022, 643.2466256052313, 640.7002475116665, 637.8750202231515, 635.2402229311369, 632.2110198463356, 628.8887108758782, 624.8451284480444, 618.8109588578753, 611.7420614604257, 603.1487145468358, 592.9697339363421, 580.9391032294662, 567.5417295363742, 553.2789590768293, 538.6307909885791, 522.5851407036615, 505.81830108171704, 488.4526913650878, 470.55337534245496, 452.65439022549805, 433.91941669021963, 415.2850498207951, 396.20298285032294, 377.13460419742415, 359.4585183540046, 342.74766224926657, 326.7826680720587, 311.433796733247, 296.44430913699097, 280.24267966157294, 262.3567394580956, 242.03460620432975, 219.78009140728213, 195.92361996842746, 171.14631025923532, 146.09028794885688, 120.08264545629537, 93.93240300396168, 68.31364634587783, 44.35491261201827])
    testDrivePeakHandleForce(rowingStatistics, 663.5444783554974) // Theoretical value: 659.2754846744546, error: 0.65%
    testDrivePeakHandleForcePosition(rowingStatistics, 0.4578313253012048) // Theoretical value: 0.46153846153846156, error: -0.80%
    testDriveAverageHandleForce(rowingStatistics, 421.13924382113015) // Theoretical value: 448.70821039227735, error: -6.14%
    testDriveHandleVelocityCurve(rowingStatistics, [1.3859500545214034, 1.3841751671811255, 1.3825875395044482, 1.3811988097802388, 1.379935996330878, 1.3789104014069706, 1.378280644810456, 1.3781745375096934, 1.3786396731252597, 1.3797938270721535, 1.3816703951791023, 1.384305160045622, 1.3876493447167517, 1.3918169038062866, 1.396722515841271, 1.402186337557202, 1.4080597231607066, 1.4143936485639126, 1.4211877780985482, 1.428367302806296, 1.4359812766797904, 1.4439466879300755, 1.452211270851378, 1.4607502741620724, 1.4694914538546666, 1.478422911164816, 1.4875526217820128, 1.4967567658866736, 1.5060027748820712, 1.515272069816343, 1.5245432356245512, 1.5339404959200504, 1.5435144031902903, 1.553360145649895, 1.5635266180274758, 1.5740260190242585, 1.5848169044275562, 1.5957518433197504, 1.606717331154445, 1.6176031196451217, 1.6281305597867741, 1.6383145394129603, 1.6481108468560026, 1.6575410013028382, 1.666677692780355, 1.6756430958189785, 1.6845717157924343, 1.693611541563863, 1.702718274781455, 1.7118907267403087, 1.7210294806720101, 1.7300510491420367, 1.7388606523104069, 1.7474033766927668, 1.7557081674109019, 1.7636386944509592, 1.7712944436894542, 1.7787245975545685, 1.785928222301139, 1.7929571977804237, 1.7997319239191223, 1.80618992260443, 1.8122348620731057, 1.8178288401305958, 1.8230021048048601, 1.8277943185944339, 1.8322114166177195, 1.8363109651437761, 1.8401453339814842, 1.8436663071791115, 1.8469490608037649, 1.849974460451907, 1.8527813708601502, 1.8552935567717719, 1.8575745543521858, 1.8596650536409278, 1.8615954805482766, 1.8633837321691678, 1.8648320608147326, 1.8658960919364103, 1.8664837527850695, 1.8664307315104671, 1.8657512350097765, 1.8644520650739589, 1.8625508744918393])
    testDriveHandlePowerCurve(rowingStatistics, [17.703325492179612, 26.614682176394286, 37.83593810596694, 53.10391077849535, 73.88032412962394, 99.19069612962305, 127.52707399896933, 159.10701367755505, 192.33577403606336, 227.2278932842486, 264.6011242933836, 304.7048334641055, 346.7510576261594, 389.3692189131717, 431.6841000040594, 472.3393980484734, 509.7593017986115, 544.9401436134424, 579.5100933200724, 613.3369328199549, 646.720912686543, 678.9798653327354, 708.9198383051469, 736.1130705617455, 760.5948847887198, 784.2789538804815, 806.9748420448117, 829.1642472775771, 851.5677847821697, 874.9742453414937, 899.4788799334258, 923.7328110761024, 947.8976263161579, 972.0479971931803, 995.663733005981, 1017.8377091934426, 1037.5869158758198, 1053.6054257881085, 1065.6525979056812, 1073.3516182111475, 1078.0495220144464, 1079.1514675593355, 1077.4924521401636, 1076.5118591725948, 1076.8109411561231, 1077.8517671042612, 1079.3055152593654, 1080.312496325212, 1081.6351364610923, 1082.2761822179752, 1082.3360114792026, 1081.0139700228299, 1076.0260275764335, 1068.9601438609418, 1058.9531242932662, 1045.7843674084231, 1029.0142056722877, 1009.5004344650109, 988.1165078207064, 965.7419536491359, 940.5131606901459, 913.6039180826907, 885.1909957652472, 855.3854965183118, 825.1899061302435, 793.1154445541943, 760.8900094323192, 727.5518818307196, 693.9824821968439, 662.7215591178025, 633.0374728839688, 604.5395900516414, 577.0187368436067, 549.9912166835186, 520.5716707828086, 487.8956599573983, 450.57052904626215, 409.5346469829822, 365.36464798800506, 319.34123146204354, 272.67514889623385, 224.12593980070545, 175.25449691207754, 127.36751900230402, 82.61328127352374])
    testRecoveryDuration(rowingStatistics, 2.1505652038082417) // Theoretical value: 2.2028271432940296, error: -2.37%
    testDragFactor(rowingStatistics, 119.99074988575379) // Theoretical value: 120, error: -0.0077%
  }, 300000) // Timeout in ms
})

describe('Test of RowingStatistics with recorded data', () => {
  /**
   * @description Test behaviour for the C2 Model C
   */
  test('C2_ModelC_01: A full session for a Concept2 Model C should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Concept2_Model_C)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      rowerSettings: rowerProfile
    }
    const rowingStatistics = createRowingStatistics(testConfig)

    testTotalMovingTime(rowingStatistics, 0)
    testTotalLinearDistance(rowingStatistics, 0)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testDragFactor(rowingStatistics, undefined)

    await replayRowingSession(rowingStatistics.handleRotationImpulse, { filename: 'recordings/Concept2_Model_C.csv', realtime: false, loop: false })

    testIsMoving(rowingStatistics, true) // As data has stopped abrubtly and the last drive is 4 sec ago, rowingStatistics's watchdog hasn't been triggered yet
    testIsDriveStart(rowingStatistics, false)
    testIsRecoveryStart(rowingStatistics, false)
    testTotalMovingTime(rowingStatistics, 181.45985005705145)
    testTotalLinearDistance(rowingStatistics, 552.6630398605455)
    testTotalWork(rowingStatistics, 19895.337975459785)
    testTotalCalories(rowingStatistics, 34.06959510043027)
    testTotalCaloriesPerMinute(rowingStatistics, 12.107743356249625)
    testTotalCaloriesPerHour (rowingStatistics, 726.4646013749774)
    testTotalNumberOfStrokes(rowingStatistics, 80)
    testStrokeState(rowingStatistics, 'Drive')
    testStrokeWork(rowingStatistics, 7.180056846143998)
    testStrokeCalories(rowingStatistics, 0.3082445976649235)
    testCycleDistance(rowingStatistics, 3.581957014829335)
    testCycleStrokeRate(rowingStatistics, 18.426802854424935)
    testCycleDuration(rowingStatistics, 3.256126441141788)
    testCycleLinearVelocity(rowingStatistics, 1.084382074781499)
    testCyclePace(rowingStatistics, 461.09209256409844)
    testCyclePower(rowingStatistics, 3.727719024237757)
    testDriveLastStartTime (rowingStatistics, 178.63812924714787)
    testDriveDuration(rowingStatistics, 1.016137500658317)
    testDriveLength(rowingStatistics, 0.46914450293606563)
    testDriveDistance(rowingStatistics, 1.1816765409746068)
    testDriveHandleForceCurve(rowingStatistics, [])
    testDrivePeakHandleForce(rowingStatistics, 563.7241837354503)
    testDrivePeakHandleForcePosition(rowingStatistics, 0.5)
    testDriveAverageHandleForce(rowingStatistics, 269.1653919252215)
    testDriveHandleVelocityCurve(rowingStatistics, [0.5312922239199319, 0.5995129578507866, 0.5890141955521007, 0.5884344700586175, 0.5875229974572136, 0.5848586215568955, 0.5850906362883588, 0.5134926447759062, 0.41976860447915665, 0.3554604279754976, 0.5248760814070419, 0.5330196172396426, 0.5839097337041402, 0.5282356808103031, 0.45792495682040313, 0.4395140633544542])
    testDriveHandlePowerCurve(rowingStatistics, [19.897589622416845, 60.43573013353122, 0, 0, 0, 0, 0, 0, 5.291980880915219, 46.728202331769715])
    testRecoveryDuration(rowingStatistics, 1.851492110833135)
    testDragFactor(rowingStatistics, 122.77730154762885)
  }, 15000)

  /**
   * @description Test behaviour for the C2 RowErg
   */
  test('C2_RowErg_01: A full session for a Concept2 RowErg should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Concept2_RowErg)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      rowerSettings: rowerProfile
    }
    const rowingStatistics = createRowingStatistics(testConfig)

    testTotalMovingTime(rowingStatistics, 0)
    testTotalLinearDistance(rowingStatistics, 0)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testDragFactor(rowingStatistics, undefined)

    await replayRowingSession(rowingStatistics.handleRotationImpulse, { filename: 'recordings/Concept2_RowErg_Session_2000meters.csv', realtime: false, loop: false })

    testIsMoving(rowingStatistics, true) // As data stops abrubtly, the flywheel will not have timed out
    testIsDriveStart(rowingStatistics, false)
    testIsRecoveryStart(rowingStatistics, false)
    testTotalMovingTime(rowingStatistics, 590.0291217750203)
    testTotalLinearDistance(rowingStatistics, 2028.6230386830207)
    testTotalWork(rowingStatistics, 67764.71213837298)
    testTotalCalories(rowingStatistics, 113.70691456541644)
    testTotalCaloriesPerMinute(rowingStatistics, 11.54301522098261)
    testTotalCaloriesPerHour (rowingStatistics, 692.5809132589559)
    testTotalNumberOfStrokes(rowingStatistics, 205)
    testStrokeState(rowingStatistics, 'Recovery')
    testStrokeWork(rowingStatistics, 330.97072182034026)
    testStrokeCalories(rowingStatistics, 0.5620130656234577)
    testCycleDistance(rowingStatistics, 10.263032519002039)
    testCycleStrokeRate(rowingStatistics, 20.25908498037613)
    testCycleDuration(rowingStatistics, 2.961634252391889)
    testCycleLinearVelocity(rowingStatistics, 3.4651443510772646)
    testCyclePace(rowingStatistics, 144.29413304082325)
    testCyclePower(rowingStatistics, 116.4990962509086)
    testDriveLastStartTime (rowingStatistics, 587.3644945034027) // Since the last drive is witin 6 seconds, the Flywheel.js has not been able to trigger a pause yet
    testDriveDuration(rowingStatistics, 0.7333322207695119)
    testDriveLength(rowingStatistics, 1.1728612573401769)
    testDriveDistance(rowingStatistics, 2.569654538707861)
    testDriveHandleForceCurve(rowingStatistics, [32.87491114268555, 50.27003600771199, 72.61365416162329, 98.50366061785041, 126.64737716370256, 156.32304423064647, 186.55820576097636, 217.06357026356991, 247.59957609675553, 277.1887945600778, 304.8668498344579, 329.7482711240056, 351.365482835875, 368.3705376534384, 381.64259864649864, 392.7547713166362, 402.51501434688026, 411.24570863018414, 418.79009789025986, 425.57762131453995, 431.3866748795392, 435.9224339143476, 439.25714337335893, 441.1149311314359, 441.82477324084766, 441.42943769487664, 440.6333665793507, 440.56499168958703, 440.71590196156353, 441.4413828694869, 442.8535315449875, 444.12720248453974, 444.42800986157073, 443.2269514444175, 440.63205745705403, 437.0292185865273, 431.469678136246, 424.88191078508163, 417.11894519866115, 407.54965089280597, 397.8460789941719, 387.86670511870557, 377.4659846355844, 367.5434228775493, 358.94618011792073, 352.0365897726439, 345.65708455104476, 339.51081318091224, 334.44535262163885, 329.19584499774925, 323.7956562960184, 318.5797050177973, 312.82796789252143, 306.93168399980743, 301.05675287482484, 295.12236909514945, 288.5855817047793, 280.9702219030493, 273.3413053278407, 264.81523464006426, 254.64760038015206, 242.64434006701532, 229.10090615706488, 213.89250683092973, 196.86746791458523, 177.28179609101767, 156.54339402344834, 134.93056179961275, 113.06771477212645, 92.18200781093009, 71.99008452099574, 53.489905399951496, 37.45393465825695, 24.860211215214157])
    testDrivePeakHandleForce(rowingStatistics, 444.42800986157073)
    testDrivePeakHandleForcePosition(rowingStatistics, 0.4383561643835616)
    testDriveAverageHandleForce(rowingStatistics, 304.5354181700774)
    testDriveHandleVelocityCurve(rowingStatistics, [1.427177564149, 1.4260393784397636, 1.4250406657198316, 1.4242908936644625, 1.4240272419280908, 1.4243678885796542, 1.4254430915194678, 1.4272953074764627, 1.4300551533894756, 1.4337465084855574, 1.438338879068724, 1.4437274864928475, 1.4496389666019238, 1.4559075402813468, 1.4622204296678463, 1.4685746760226537, 1.4749917769392704, 1.4814943475351754, 1.488054824993691, 1.4947352898554598, 1.5015173040907102, 1.5084232461641875, 1.5154578789205113, 1.5225903944663004, 1.5297425510373868, 1.5368600650610387, 1.5438934795476742, 1.5508013889762513, 1.5574543392157718, 1.5639314872434187, 1.570271038872066, 1.576565470641988, 1.582945971251247, 1.5895113256310576, 1.5963080927748086, 1.60324170690593, 1.6101413685129444, 1.6169674406471384, 1.6235478744199934, 1.629782384185433, 1.6355431803306564, 1.640876901987387, 1.6458635988767418, 1.650659097839496, 1.655328257869616, 1.6599619940047632, 1.6646072962880496, 1.6692268814538838, 1.6737102019303856, 1.6780610395415276, 1.6822387799996503, 1.6862611674437502, 1.6901357242008306, 1.6938682929992281, 1.6975252692900102, 1.7012188166433186, 1.704885489686836, 1.7085024620907605, 1.7120443040083118, 1.7153905496812474, 1.7185169435486203, 1.7214299323941158, 1.7242308562292163, 1.7268593332560012, 1.7292666175319316, 1.7314912913377045, 1.7335536570579642, 1.735319071994201, 1.7366388226973375, 1.7374673223633192, 1.7377311013099386, 1.737366492784067, 1.7364754235645077, 1.735176320220722, 1.7335955609932296, 1.731858717176572, 1.7300836802468982, 1.7284195852449173, 1.7269372841363255, 1.725568340259746])
    testDriveHandlePowerCurve(rowingStatistics, [30.435383691394193, 46.88091785217776, 71.63684557818979, 103.42296637810064, 140.2718961494582, 180.39245720481412, 222.82960344386723, 266.27365165386993, 310.4128772685367, 354.9950277312273, 398.69142005795305, 440.1446508264943, 478.0159429909745, 511.5556558553465, 538.6389258445863, 560.4706556637254, 579.310058045702, 596.3237185529432, 611.956160985095, 625.9803383585939, 639.0121626375452, 650.7136884737696, 660.622087073704, 668.8087072009829, 674.7922800496839, 679.0228497485077, 681.5200305375163, 683.3348369205388, 686.1598580135078, 689.2494760065728, 693.1826188795906, 698.1875863856898, 703.0293658959889, 706.4233551026381, 707.5267695266308, 706.4396919149192, 703.6788240950538, 697.6724211728102, 689.8161231346246, 679.8131089947871, 666.5650521638686, 652.816441567786, 638.3756911711367, 623.0676616636708, 608.4050138833293, 595.8370168889365, 586.002675895906, 576.9800972975819, 568.242711686574, 561.2197160901001, 553.7860166699677, 546.0040413989393, 538.4429404559418, 529.8893759765226, 521.0242895354094, 512.1634128681895, 503.14984475232296, 493.04917686650975, 481.03346800506694, 468.8870919969143, 455.08946763875394, 438.35800150672895, 418.374858232923, 395.6250380547347, 369.87717180294743, 340.8743062418093, 307.32750594338796, 271.6527372435929, 234.32565198956985, 196.45145963086605, 160.1875419542489, 125.07316065947091, 92.88390613580621, 64.98918051810166, 43.09755180804936, 26.523963244948266, 14.609851902085936, 7.640381103270933, 5.777425598601712, 6.350870103713623])
    testRecoveryDuration(rowingStatistics, 2.258854318368435)
    testDragFactor(rowingStatistics, 80.80280554265215)
  }, 120000)

  /**
   * @description Test behaviour for the DKN R-320
   */
  test('DKN_R320_01: sample data for DKN R-320 should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.DKN_R320)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      rowerSettings: rowerProfile
    }
    const rowingStatistics = createRowingStatistics(testConfig)

    testTotalMovingTime(rowingStatistics, 0)
    testTotalLinearDistance(rowingStatistics, 0)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testDragFactor(rowingStatistics, undefined)

    await replayRowingSession(rowingStatistics.handleRotationImpulse, { filename: 'recordings/DKNR320.csv', realtime: false, loop: false })

    testIsMoving(rowingStatistics, true) // The recording stops abrubtly, and rowingStatistics's watchdog hasn't kicked in yet
    testIsDriveStart(rowingStatistics, false)
    testIsRecoveryStart(rowingStatistics, false)
    testTotalMovingTime(rowingStatistics, 21.701535821)
    testTotalLinearDistance(rowingStatistics, 69.20242183779045)
    testTotalWork(rowingStatistics, 5171.509140332509)
    testTotalCalories(rowingStatistics, 6.733708118733341)
    testTotalCaloriesPerMinute(rowingStatistics, 19.726851654534485)
    testTotalCaloriesPerHour (rowingStatistics, 1183.611099272069)
    testTotalNumberOfStrokes(rowingStatistics, 9)
    testStrokeState(rowingStatistics, 'Recovery')
    testStrokeWork(rowingStatistics, 646.2206494139764)
    testStrokeCalories(rowingStatistics, 0.803890365578787)
    testCycleDistance(rowingStatistics, 7.284465456609526)
    testCycleStrokeRate(rowingStatistics, 26.533345021949888)
    testCycleDuration(rowingStatistics, 2.2613055365)
    testCycleLinearVelocity(rowingStatistics, 3.2218652746225382)
    testCyclePace(rowingStatistics, 155.189605207368)
    testCyclePower(rowingStatistics, 93.68863152770354)
    testDriveLastStartTime (rowingStatistics, 19.511980053000002)
    testDriveDuration(rowingStatistics, 1.2778628719999965)
    testDriveLength(rowingStatistics, 1.7592918860102824)
    testDriveDistance(rowingStatistics, 3.642232728304757)
    testDriveHandleForceCurve(rowingStatistics, [142.01246373152915, 519.8788047713444, 604.6392224521107])
    testDrivePeakHandleForce(rowingStatistics, 604.6392224521107)
    testDrivePeakHandleForcePosition(rowingStatistics, 1)
    testDriveAverageHandleForce(rowingStatistics, 422.1768303183281)
    testDriveHandleVelocityCurve(rowingStatistics, [1.1048319986144108, 0.7104878927302131, 1.5041622784769983, 2.5378609176767783])
    testDriveHandlePowerCurve(rowingStatistics, [100.89813609803996, 781.9820875167641, 1534.4902519556874])
    testRecoveryDuration(rowingStatistics, 1.011930944000003)
    testDragFactor(rowingStatistics, rowerProfiles.DKN_R320.dragFactor) // This is a fixed-drag machine
  }, 20000)

  /**
   * @description Test behaviour for the NordicTrack RX800
   */
  test('NordicT_RX800_01: sample data for NordicTrack RX800 should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.NordicTrack_RX800)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      rowerSettings: rowerProfile
    }
    const rowingStatistics = createRowingStatistics(testConfig)

    testTotalMovingTime(rowingStatistics, 0)
    testTotalLinearDistance(rowingStatistics, 0)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testDragFactor(rowingStatistics, undefined)

    await replayRowingSession(rowingStatistics.handleRotationImpulse, { filename: 'recordings/RX800.csv', realtime: false, loop: false })

    testIsMoving(rowingStatistics, true) // The recording stops abrubtly, and rowingStatistics's watchdog hasn't kicked in yet
    testIsDriveStart(rowingStatistics, false)
    testIsRecoveryStart(rowingStatistics, false)
    testTotalMovingTime(rowingStatistics, 22.368358745999995)
    testTotalLinearDistance(rowingStatistics, 80.8951112109101)
    testTotalWork(rowingStatistics, 3134.975721539266)
    testTotalCalories(rowingStatistics, 4.849721058870729)
    testTotalCaloriesPerMinute(rowingStatistics, 12.921205274284567)
    testTotalCaloriesPerHour (rowingStatistics, 775.2723164570741)
    testTotalNumberOfStrokes(rowingStatistics, 9)
    testStrokeState(rowingStatistics, 'Recovery')
    testStrokeWork(rowingStatistics, 298.6148298176545)
    testStrokeCalories(rowingStatistics, 0.4715955231834801)
    testCycleDistance(rowingStatistics, 8.15069733654915)
    testCycleStrokeRate(rowingStatistics, 26.709337908517135)
    testCycleDuration(rowingStatistics, 2.246405365999996)
    testCycleLinearVelocity(rowingStatistics, 3.629807237917114)
    testCyclePace(rowingStatistics, 137.7483616146278)
    testCyclePower(rowingStatistics, 133.9095289083616)
    testDriveLastStartTime (rowingStatistics, 20.24632183399998)
    testDriveDuration(rowingStatistics, 0.6251555590000031)
    testDriveLength(rowingStatistics, 1.2252211349000253)
    testDriveDistance(rowingStatistics, 2.29195350544066)
    testDriveHandleForceCurve(rowingStatistics, [52.028355592830344, 96.50752419710216, 153.2713901940417, 215.46710793873268, 275.55357213666775, 326.7594064913643, 364.7498743601221, 385.63492243941454, 389.7848119323022, 384.02961462219, 373.53059023482297, 359.13963396733436, 343.41023150029787, 327.12379594534684, 311.11402094857385, 293.84144018540763, 275.45651478300755, 256.6039517412229, 239.66939059315848, 217.1004531476181, 189.5418563161183, 160.3099359737345, 129.64618866115663, 101.71877184464978, 74.37422403488556])
    testDrivePeakHandleForce(rowingStatistics, 389.7848119323022)
    testDrivePeakHandleForcePosition(rowingStatistics, 0.3333333333333333)
    testDriveAverageHandleForce(rowingStatistics, 251.8547031912841)
    testDriveHandleVelocityCurve(rowingStatistics, [1.6675717979799187, 1.6594264355831077, 1.6552006582451881, 1.659661834017876, 1.6772927705851304, 1.7082527593133545, 1.7494581258719448, 1.796595815444158, 1.8441655920663993, 1.8889494363964898, 1.9302863122204144, 1.9685658374172386, 2.0040998396683074, 2.0366207047607974, 2.065984931781312, 2.092905562856456, 2.1180391343579354, 2.1407875305209063, 2.1611909172082844, 2.178786051242348, 2.1948484153435857, 2.2088217145668936, 2.219339606911393, 2.2264210122165284, 2.227981502125633, 2.2259841359570456])
    testDriveHandlePowerCurve(rowingStatistics, [37.922271733470474, 86.3372286706609, 159.73931757665693, 254.3786765519127, 361.4014224445223, 470.71514994111413, 571.6518988914112, 655.3080979591778, 711.1746550619629, 736.283800815434, 741.2871085924941, 735.3195591665697, 719.7516828524693, 699.3963877002052, 675.8328332501912, 651.1322651259102, 622.3676696087899, 589.6938720482102, 554.5701298228838, 522.1883251341277, 476.5025855614239, 418.6641680503602, 355.7821902879385, 288.64699858898734, 226.62754208881734, 165.55584282577047])
    testRecoveryDuration(rowingStatistics, 1.612378919999994)
    testDragFactor(rowingStatistics, 494.87528651957496)
  }, 15000)

  /**
   * @description Test against the Merarch R50
   * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/discussions/140|this discussion}
   */
  test('Merarch_R50_01: Data with Merarch R50 should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Merach_R50)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      rowerSettings: rowerProfile
    }
    const rowingStatistics = createRowingStatistics(testConfig)

    testTotalMovingTime(rowingStatistics, 0)
    testTotalLinearDistance(rowingStatistics, 0)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testDragFactor(rowingStatistics, undefined)

    await replayRowingSession(rowingStatistics.handleRotationImpulse, { filename: 'recordings/Merach_R50_510m.csv', realtime: false, loop: false })

    testIsMoving(rowingStatistics, false)
    testIsDriveStart(rowingStatistics, false)
    testIsRecoveryStart(rowingStatistics, false)
    testTotalMovingTime(rowingStatistics, 129.219922)
    testTotalLinearDistance(rowingStatistics, 511.4384635745719)
    testTotalWork(rowingStatistics, 22858.271611266235)
    testTotalCalories(rowingStatistics, 32.538109320253554)
    testTotalCaloriesPerMinute(rowingStatistics, 15.536674292360367)
    testTotalCaloriesPerHour (rowingStatistics, 932.2004575416219)
    testTotalNumberOfStrokes(rowingStatistics, 49)
    testStrokeState(rowingStatistics, 'WaitingForDrive')
    testStrokeWork(rowingStatistics, undefined)
    testStrokeCalories(rowingStatistics, undefined)
    testCycleDistance(rowingStatistics, undefined)
    testCycleStrokeRate(rowingStatistics, undefined)
    testCycleDuration(rowingStatistics, undefined)
    testCycleLinearVelocity(rowingStatistics, undefined)
    testCyclePace(rowingStatistics, Infinity)
    testCyclePower(rowingStatistics, undefined)
    testDriveLastStartTime (rowingStatistics, 123.22668199999998)
    testDriveDuration(rowingStatistics, undefined)
    testDriveLength(rowingStatistics, undefined)
    testDriveDistance(rowingStatistics, undefined)
    testDriveAverageHandleForce(rowingStatistics, undefined)
    testDrivePeakHandleForce(rowingStatistics, undefined)
    testDrivePeakHandleForcePosition(rowingStatistics, undefined)
    testDriveHandleForceCurve(rowingStatistics, [])
    testDriveHandleVelocityCurve(rowingStatistics, [])
    testDriveHandlePowerCurve(rowingStatistics, [])
    testRecoveryDuration(rowingStatistics, undefined)
    testDragFactor(rowingStatistics, 123.72036867724047)
  }, 15000)

  /**
   * @description Test against the Oartec Slider
   * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/discussions/218|this discussion}
   */
  test('Oartec_Slider_01: Test for the Oartec Slider on a 190 meters run', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Oartec_Slider)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      rowerSettings: rowerProfile
    }
    const rowingStatistics = createRowingStatistics(testConfig)

    testTotalMovingTime(rowingStatistics, 0)
    testTotalLinearDistance(rowingStatistics, 0)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testDragFactor(rowingStatistics, undefined)

    await replayRowingSession(rowingStatistics.handleRotationImpulse, { filename: 'recordings/Oartec_Slider.csv', realtime: false, loop: false })

    testIsMoving(rowingStatistics, false)
    testIsDriveStart(rowingStatistics, false)
    testIsRecoveryStart(rowingStatistics, false)
    testTotalMovingTime(rowingStatistics, 58.262585637746284)
    testTotalLinearDistance(rowingStatistics, 195.1978899588587)
    testTotalWork(rowingStatistics, 7153.571419575379)
    testTotalCalories(rowingStatistics, 11.668140631312552)
    testTotalCaloriesPerMinute(rowingStatistics, 13.95182404835462)
    testTotalCaloriesPerHour (rowingStatistics, 837.1094429012772)
    testTotalNumberOfStrokes(rowingStatistics, 13)
    testStrokeState(rowingStatistics, 'WaitingForDrive')
    testStrokeWork(rowingStatistics, undefined)
    testStrokeCalories(rowingStatistics, undefined)
    testCycleDistance(rowingStatistics, undefined)
    testCycleStrokeRate(rowingStatistics, undefined)
    testCycleDuration(rowingStatistics, undefined)
    testCycleLinearVelocity(rowingStatistics, undefined)
    testCyclePace(rowingStatistics, Infinity)
    testCyclePower(rowingStatistics, undefined)
    testDriveLastStartTime (rowingStatistics, 44.95099715770728)
    testDriveDuration(rowingStatistics, undefined)
    testDriveLength(rowingStatistics, undefined)
    testDriveDistance(rowingStatistics, undefined)
    testDriveAverageHandleForce(rowingStatistics, undefined)
    testDrivePeakHandleForce(rowingStatistics, undefined)
    testDrivePeakHandleForcePosition(rowingStatistics, undefined)
    testDriveHandleForceCurve(rowingStatistics, [])
    testDriveHandleVelocityCurve(rowingStatistics, [])
    testDriveHandlePowerCurve(rowingStatistics, [])
    testRecoveryDuration(rowingStatistics, undefined)
    testDragFactor(rowingStatistics, 171.94929026380075)
  }, 15000)

  /**
   * @description Test against the Schwinn Windrigger
   * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/discussions/159|this discussion}
   */
  test('Schwinn_Wndrggr_01: Test of the Schwinn Windrigger', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Schwinn_Windrigger)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      rowerSettings: rowerProfile
    }
    const rowingStatistics = createRowingStatistics(testConfig)

    testTotalMovingTime(rowingStatistics, 0)
    testTotalLinearDistance(rowingStatistics, 0)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testDragFactor(rowingStatistics, undefined)

    await replayRowingSession(rowingStatistics.handleRotationImpulse, { filename: 'recordings/Schwinn_Windrigger.csv', realtime: false, loop: false })

    testIsMoving(rowingStatistics, false)
    testIsDriveStart(rowingStatistics, false)
    testIsRecoveryStart(rowingStatistics, false)
    testTotalMovingTime(rowingStatistics, 120.29544599999997)
    testTotalLinearDistance(rowingStatistics, 432.74391978174623)
    testTotalWork(rowingStatistics, 18505.714584455673)
    testTotalCalories(rowingStatistics, 27.649110580433973)
    testTotalCaloriesPerMinute(rowingStatistics, 14.984433186874739)
    testTotalCaloriesPerHour (rowingStatistics, 899.0659912124843)
    testTotalNumberOfStrokes(rowingStatistics, 46)
    testStrokeState(rowingStatistics, 'WaitingForDrive')
    testStrokeWork(rowingStatistics, undefined)
    testStrokeCalories(rowingStatistics, undefined)
    testCycleDistance(rowingStatistics, undefined)
    testCycleStrokeRate(rowingStatistics, undefined)
    testCycleDuration(rowingStatistics, undefined)
    testCycleLinearVelocity(rowingStatistics, undefined)
    testCyclePace(rowingStatistics, Infinity)
    testCyclePower(rowingStatistics, undefined)
    testDriveLastStartTime (rowingStatistics, 111.44649600000002)
    testDriveDuration(rowingStatistics, undefined)
    testDriveLength(rowingStatistics, undefined)
    testDriveDistance(rowingStatistics, undefined)
    testDriveAverageHandleForce(rowingStatistics, undefined)
    testDrivePeakHandleForce(rowingStatistics, undefined)
    testDrivePeakHandleForcePosition(rowingStatistics, undefined)
    testDriveHandleForceCurve(rowingStatistics, [])
    testDriveHandleVelocityCurve(rowingStatistics, [])
    testDriveHandlePowerCurve(rowingStatistics, [])
    testRecoveryDuration(rowingStatistics, undefined)
    testDragFactor(rowingStatistics, 231.77198760013684)
  }, 15000)

  /**
   * @description Test behaviour for the Sportstech WRX700
   */
  test('Sportstech_WRX700_01: sample data for Sportstech WRX700 should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Sportstech_WRX700)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      rowerSettings: rowerProfile
    }
    const rowingStatistics = createRowingStatistics(testConfig)

    testTotalMovingTime(rowingStatistics, 0)
    testTotalLinearDistance(rowingStatistics, 0)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testDragFactor(rowingStatistics, undefined)

    await replayRowingSession(rowingStatistics.handleRotationImpulse, { filename: 'recordings/WRX700_2magnets.csv', realtime: false, loop: false })

    testIsMoving(rowingStatistics, true) // The recording stops abrubtly, and rowingStatistics's watchdog hasn't kicked in yet
    testIsDriveStart(rowingStatistics, false)
    testIsRecoveryStart(rowingStatistics, false)
    testTotalMovingTime(rowingStatistics, 46.302522627)
    testTotalLinearDistance(rowingStatistics, 165.58832475070278)
    testTotalWork(rowingStatistics, 9746.777196770621)
    testTotalCalories(rowingStatistics, 13.141188501555353)
    testTotalCaloriesPerMinute(rowingStatistics, 16.06317491734452)
    testTotalCaloriesPerHour (rowingStatistics, 963.7904950406711)
    testTotalNumberOfStrokes(rowingStatistics, 15)
    testStrokeState(rowingStatistics, 'Recovery')
    testStrokeWork(rowingStatistics, 763.087631138962)
    testStrokeCalories(rowingStatistics, 0.9544143736859164)
    testCycleDistance(rowingStatistics, 10.968457408700388)
    testCycleStrokeRate(rowingStatistics, 21.96216589358063)
    testCycleDuration(rowingStatistics, 2.731970985500002)
    testCycleLinearVelocity(rowingStatistics, 4.015620240977591)
    testCyclePace(rowingStatistics, 124.51376624156981)
    testCyclePower(rowingStatistics, 181.32184485208828)
    testDriveLastStartTime (rowingStatistics, 42.953401899000006)
    testDriveDuration(rowingStatistics, 1.297822779999997)
    testDriveLength(rowingStatistics, 1.7592918860102864)
    testDriveDistance(rowingStatistics, 5.661139307716341)
    testDriveHandleForceCurve(rowingStatistics, [151.7892581072506, 432.7694936039692, 634.0186435722229, 628.555731718176, 603.5135514908408, 546.7321858115961, 360.51103671375336])
    testDrivePeakHandleForce(rowingStatistics, 634.0186435722229)
    testDrivePeakHandleForcePosition(rowingStatistics, 0.3333333333333333)
    testDriveAverageHandleForce(rowingStatistics, 479.6985572882585)
    testDriveHandleVelocityCurve(rowingStatistics, [0.7292359631806299, 0.5734175339510126, 1.0880162236479578, 1.684324682069787, 1.9274225658685376, 2.108316763790339, 2.2206385162946702, 2.2474105077938162])
    testDriveHandlePowerCurve(rowingStatistics, [11.32779606799953, 87.03862206411337, 470.8602301410296, 1067.893250261102, 1211.492501219623, 1272.3977377827835, 1214.094549911205, 810.2162920861316])
    testRecoveryDuration(rowingStatistics, 1.332040928000005)
    testDragFactor(rowingStatistics, rowerProfiles.Sportstech_WRX700.dragFactor)
  }, 15000)

  /**
   * @description Test behaviour for the SportsTech WRX700 in a full session
   */
  test('Sportstech_WRX700_02: A full session for SportsTech WRX700 should produce plausible results', async () => {
    const rowerProfile = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Sportstech_WRX700)
    const testConfig = {
      loglevel: {
        default: 'silent',
        RowingEngine: 'silent'
      },
      numOfPhasesForAveragingScreenData: 2,
      rowerSettings: rowerProfile
    }
    const rowingStatistics = createRowingStatistics(testConfig)

    testTotalMovingTime(rowingStatistics, 0)
    testTotalLinearDistance(rowingStatistics, 0)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testDragFactor(rowingStatistics, undefined)

    await replayRowingSession(rowingStatistics.handleRotationImpulse, { filename: 'recordings/WRX700_2magnets_session.csv', realtime: false, loop: false })

    testIsMoving(rowingStatistics, true) // There were no timeouts yet
    testIsDriveStart(rowingStatistics, false)
    testIsRecoveryStart(rowingStatistics, false)
    testTotalMovingTime(rowingStatistics, 2340.0100514160117)
    testTotalLinearDistance(rowingStatistics, 8406.084229545408)
    testTotalWork(rowingStatistics, 487699.7572971972)
    testTotalCalories(rowingStatistics, 659.476796948665)
    testTotalCaloriesPerMinute(rowingStatistics, 17.19931718051498)
    testTotalCaloriesPerHour (rowingStatistics, 1031.9590308308975)
    testTotalNumberOfStrokes(rowingStatistics, 845)
    testStrokeState(rowingStatistics, 'Recovery')
    testStrokeWork(rowingStatistics, 395.8094999365276)
    testStrokeCalories(rowingStatistics, 0.596606665052659)
    testCycleDistance(rowingStatistics, 9.553172581771296)
    testCycleStrokeRate(rowingStatistics, 22.763981039266426)
    testCycleDuration(rowingStatistics, 2.635742838500164)
    testCycleLinearVelocity(rowingStatistics, 3.624974543637083)
    testCyclePace(rowingStatistics, 137.93200310265624)
    testCyclePower(rowingStatistics, 134.02976389064236)
    testDriveLastStartTime (rowingStatistics, 2336.8188294280117)
    testDriveDuration(rowingStatistics, 1.3936550620001071)
    testDriveLength(rowingStatistics, 1.5393804002590334)
    testDriveDistance(rowingStatistics, 4.953496894251904)
    testDriveHandleForceCurve(rowingStatistics, [106.3604816491101, 261.93500077885767, 352.6832706636685, 347.2971475367831, 338.6453211071219, 274.21447963216013])
    testDriveAverageHandleForce(rowingStatistics, 280.18928356128356)
    testDrivePeakHandleForce(rowingStatistics, 352.6832706636685)
    testDrivePeakHandleForcePosition(rowingStatistics, 0.4)
    testDriveHandleVelocityCurve(rowingStatistics, [0.6914263815000141, 0.6015761528840449, 0.9445045288111579, 1.3141183899953468, 1.4627467323026213, 1.6076993171285359, 1.6824013789698031])
    testDriveHandlePowerCurve(rowingStatistics, [10.40681411815922, 63.98392936936571, 247.39879448978522, 463.4675718228332, 508.00776769745084, 544.4398514926937, 461.33881866663324])
    testRecoveryDuration(rowingStatistics, 1.251141552000263)
    testDragFactor(rowingStatistics, rowerProfiles.Sportstech_WRX700.dragFactor)
  }, 10000)

  /**
   * @description Test against the Topiom V2
   * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/discussions/144|this discussion}
   */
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
    const rowingStatistics = createRowingStatistics(testConfig)

    testTotalMovingTime(rowingStatistics, 0)
    testTotalLinearDistance(rowingStatistics, 0)
    testTotalNumberOfStrokes(rowingStatistics, 0)
    testDragFactor(rowingStatistics, undefined)

    await replayRowingSession(rowingStatistics.handleRotationImpulse, { filename: 'recordings/Topiom_V2_1magnet.csv', realtime: false, loop: false })

    testIsMoving(rowingStatistics, false)
    testIsDriveStart(rowingStatistics, false)
    testIsRecoveryStart(rowingStatistics, false)
    testTotalMovingTime(rowingStatistics, 2443.450582999993)
    testTotalLinearDistance(rowingStatistics, 9785.826483676932)
    testTotalWork(rowingStatistics, 390420.6310753366)
    testTotalCalories(rowingStatistics, 575.4500543693676)
    testTotalCaloriesPerMinute(rowingStatistics, 14.085069675955083)
    testTotalCaloriesPerHour (rowingStatistics, 845.1041805573054)
    testTotalNumberOfStrokes(rowingStatistics, 1200)
    testStrokeState(rowingStatistics, 'WaitingForDrive')
    testStrokeWork(rowingStatistics, undefined)
    testStrokeCalories(rowingStatistics, undefined)
    testCycleDistance(rowingStatistics, undefined)
    testCycleStrokeRate(rowingStatistics, undefined)
    testCycleDuration(rowingStatistics, undefined)
    testCycleLinearVelocity(rowingStatistics, undefined)
    testCyclePace(rowingStatistics, Infinity)
    testCyclePower(rowingStatistics, undefined)
    testDriveLastStartTime (rowingStatistics, 2438.1566389999934)
    testDriveDuration(rowingStatistics, undefined)
    testDriveLength(rowingStatistics, undefined)
    testDriveDistance(rowingStatistics, undefined)
    testDriveAverageHandleForce(rowingStatistics, undefined)
    testDrivePeakHandleForce(rowingStatistics, undefined)
    testDrivePeakHandleForcePosition(rowingStatistics, undefined)
    testDriveHandleForceCurve(rowingStatistics, [])
    testDriveHandleVelocityCurve(rowingStatistics, [])
    testDriveHandlePowerCurve(rowingStatistics, [])
    testRecoveryDuration(rowingStatistics, undefined)
    testDragFactor(rowingStatistics, rowerProfiles.Topiom_V2.dragFactor)
  }, 10000)
})

/**
 * @description Feeds the impulses from firstImpulse up to lastImpulse of the stream to the rowing statistics
 */
function feedImpulses (rowingStatistics, stream, firstImpulse: Readonly<number>, lastImpulse: Readonly<number>) {
  let impulse = firstImpulse
  while (impulse < lastImpulse) {
    rowingStatistics.handleRotationImpulse(stream.currentDt[impulse])
    impulse++
  }
}

/**
 * @description The first impulse at or after the given moment
 */
function findImpulse (stream, moment: Readonly<number>): number {
  let impulse = 0
  while (impulse < stream.time.length && stream.time[impulse] < moment) {
    impulse++
  }
  return impulse
}

function testIsMoving (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().metricsContext.isMoving, expectedValue, `isMoving should be ${expectedValue} at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().metricsContext.isMoving}`)
}

function testIsDriveStart (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().metricsContext.isDriveStart, expectedValue, `isDriveStart should be ${expectedValue} at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().metricsContext.isDriveStart}`)
}

function testIsRecoveryStart (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().metricsContext.isRecoveryStart, expectedValue, `isRecoveryStart should be ${expectedValue} at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().metricsContext.isRecoveryStart}`)
}

function testStrokeState (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().strokeState, expectedValue, `strokeState should be ${expectedValue} at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().strokeState}`)
}

function testTotalMovingTime (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().totalMovingTime, expectedValue, `totalMovingTime should be ${expectedValue} sec at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().totalMovingTime}`)
}

function testTotalWork (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().totalWork, expectedValue, `totalWork should be ${expectedValue} Joules at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().totalWork}`)
}

function testTotalCalories (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().totalCalories, expectedValue, `totalCalories should be ${expectedValue} kCal at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().totalCalories}`)
}

function testTotalCaloriesPerMinute (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().totalCaloriesPerMinute, expectedValue, `totalCaloriesPerMinute should be ${expectedValue} kCal at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().totalCaloriesPerMinute}`)
}

function testTotalCaloriesPerHour (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().totalCaloriesPerHour, expectedValue, `totalCaloriesPerHour should be ${expectedValue} kCal at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().totalCaloriesPerHour}`)
}

function testTotalNumberOfStrokes (rowingStatistics, expectedValue) {
  // Please note there is a stroke 0
  assert.strictEqual(rowingStatistics.getMetrics().totalNumberOfStrokes, expectedValue, `totalNumberOfStrokes should be ${expectedValue} at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().totalNumberOfStrokes}`)
}

function testTotalLinearDistance (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().totalLinearDistance, expectedValue, `totalLinearDistance should be ${expectedValue} meters at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().totalLinearDistance}`)
}

function testStrokeWork (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().strokeWork, expectedValue, ` should be ${expectedValue} Joules at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().strokeWork}`)
}

function testStrokeCalories (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().strokeCalories, expectedValue, `strokeCalories should be ${expectedValue} kCal at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().strokeCalories}`)
}

function testCycleDuration (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().cycleDuration, expectedValue, `cycleDuration should be ${expectedValue} sec at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().cycleDuration}`)
}

function testCycleDistance (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().cycleDistance, expectedValue, `cycleDistance should be ${expectedValue} meters at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().cycleDistance}`)
}

function testCycleLinearVelocity (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().cycleLinearVelocity, expectedValue, `cycleLinearVelocity should be ${expectedValue} m/s at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().cycleLinearVelocity}`)
}

function testCycleStrokeRate (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().cycleStrokeRate, expectedValue, ` should be ${expectedValue} SPM at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().cycleStrokeRate}`)
}

function testCyclePace (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().cyclePace, expectedValue, `cyclePace should be ${expectedValue} sec/500m at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().cyclePace}`)
}

function testCyclePower (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().cyclePower, expectedValue, `cyclePower should be ${expectedValue} Watt at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().cyclePower}`)
}

function testDriveLastStartTime (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().driveLastStartTime, expectedValue, `driveLastStartTime should be ${expectedValue} sec at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().driveLastStartTime}`)
}

function testDriveDuration (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().driveDuration, expectedValue, `driveDuration should be ${expectedValue} sec at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().driveDuration}`)
}

function testDriveDistance (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().driveDistance, expectedValue, `DriveDistance should be ${expectedValue} meters at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().driveDistance}`)
}

function testDriveLength (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().driveLength, expectedValue, `driveLength should be ${expectedValue} meters at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().driveLength}`)
}

function testDriveAverageHandleForce (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().driveAverageHandleForce, expectedValue, `driveAverageHandleForce should be ${expectedValue} N at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().driveAverageHandleForce}`)
}

function testDrivePeakHandleForce (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().drivePeakHandleForce, expectedValue, `drivePeakHandleForce should be ${expectedValue} N at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().drivePeakHandleForce}`)
}

function testDrivePeakHandleForcePosition (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().drivePeakHandleForceNormalizedPosition, expectedValue, `DrivePeakHandleForcePosition should be ${expectedValue} at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().drivePeakHandleForceNormalizedPosition}`)
}

function testDriveHandleForceCurve (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().driveHandleForceCurve.toString(), expectedValue.toString(), `driveHandleForceCurve should be ${expectedValue} at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().driveHandleForceCurve.toString()}`)
}

function testDriveHandleVelocityCurve (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().driveHandleVelocityCurve.toString(), expectedValue.toString(), `driveHandleVelocityCurve should be ${expectedValue} at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().driveHandleVelocityCurve}`)
}

function testDriveHandlePowerCurve (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().driveHandlePowerCurve.toString(), expectedValue.toString(), `driveHandlePowerCurve should be ${expectedValue} at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().driveHandlePowerCurve}`)
}

function testRecoveryDuration (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().recoveryDuration, expectedValue, `recoveryDuration should be ${expectedValue} sec at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().recoveryDuration}`)
}

function testDragFactor (rowingStatistics, expectedValue) {
  assert.strictEqual(rowingStatistics.getMetrics().dragFactor, expectedValue, `dragFactor should be ${expectedValue} N*m*s^2 at ${rowingStatistics.getMetrics().totalMovingTime} sec, is ${rowingStatistics.getMetrics().dragFactor}`)
}
