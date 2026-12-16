'use strict'
/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file This test is a test of the Rower object, that tests wether this object fills all fields correctly, given one validated rower, (the
 * Concept2 RowErg) using a validated cycle of strokes. This thoroughly tests the raw physics of the translation of Angular physics
 * to Linear physics. The combination with all possible known rowers is tested when testing the above function RowingStatistics, as
 * these statistics are dependent on these settings as well.
 *
 * The tests, in order of appearance:
 * - Init_01: Behaviour at initialisation
 * - Data_Behaviour_01: Three perfect identical strokes, including the settling behaviour of the metrics
 * - Theoretical_01 to _04: Six strokes of the cleanSimulatorDrive and a dwell, with clean data, random, systematic, and random and systematic noise,
 *   checked halfway the fourth drive and after the dwell
 * - CurveFidelity_01 to _08: Per-stroke values, totals and the handle force, velocity and power curves after three strokes of the pyramid, parabola,
 *   dromedaryLeft, dromedaryRight, camel, alps, artificialStroke and cleanSimulatorDrive, with clean data
 * - Noisy_CurveFidelity_01 to _08, Biased_CurveFidelity_01 to _08 and RandomAndSystematic_CurveFidelity_01 to _08: The same with random, systematic,
 *   and random and systematic noise
 * - Totals_01 to _04: Totals, per-stroke values and the handle curves of the last drive after 200 strokes, with the same four noise variants, and
 *   the stability of the per-stroke values over those 200 strokes
 * - C2_ModelC_01, C2_RowErg_01, DKN_R320_01, NordicT_RX800_01, Merarch_R50_01, Oartec_Slider_01, Schwinn_Wndrggr_01, Sportstech_WRX700_01 and _02,
 *   TopiomV2_01: Recorded sessions with the supported machine profiles
 * - Input_01: Datapoints the flywheel skips leave the rower unchanged
 * - Pause_01 to _03: pauseMoving() during the drive, during the recovery, and after the rower paused itself in a dwell
 * - Stop_01 and _02: stopMoving() followed by pauseMoving() or allowMovement(), and allowMovement() outside a stop
 * - Reset_01: Behaviour after reset(), compared with a new rower
 * - STRESS_01 and _02: Interval sessions of 200 strokes with four rest intervals, with clean data and with random and systematic noise
 *
 * Test coverage:
 *  - Statement coverage: 96.11%
 *  - Branch coverage: 91.34%
 *  - Function coverage: 100%
 *  - Line coverage: 96.11%
 */
// @vitest-environment node
import { test, assert, describe } from 'vitest'
import rowerProfiles from '../../config/rowerProfiles.js'
import { replayRowingSession } from '../recorders/RowingReplayer.js'
import { deepMerge } from '../tools/Helper.js'
import { alps, artificialStroke, camel, cleanSimulatorDrive, cleanSimulatorDwell, cleanSimulatorRecovery, createImpulseStream, createStrokeChain, dromedaryLeft, dromedaryRight, parabola, pyramid, fuzzing } from './utils/BasicCurves.ts'
import { createCurveMetrics, type CurveMetrics } from './utils/CurveMetrics.ts'
import { createRower, type Rower, type StrokeState } from './Rower.ts'

const baseConfig = { // Based on Concept 2 settings, as this is the validation system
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

describe('Initialisation of the Rower object', () => {
  /**
   * @description Test behaviour for no datapoints
   */
  test('Init_01: Correct rower behaviour at initialisation', () => {
    const rower = createRower(baseConfig)
    testStrokeState(rower, 'WaitingForDrive')
    testTotalMovingTimeSinceStart(rower, 0)
    testTotalNumberOfStrokes(rower, 0)
    testTotalLinearDistanceSinceStart(rower, 0)
    testCycleDuration(rower, undefined) // Default value
    testCycleLinearDistance(rower, undefined)
    testCycleLinearVelocity(rower, undefined)
    testCyclePower(rower, undefined)
    testDriveDuration(rower, undefined)
    testDriveLinearDistance(rower, undefined)
    testDriveLength(rower, undefined)
    testRecoveryDuration(rower, undefined)
    testRecoveryDragFactor(rower, undefined)
    testInstantForceOnHandle(rower, 0)
    testInstantVelocityOfHandle(rower, 0)
    testInstantHandlePower(rower, 0)
  })
})

/**
 * @todo Test behaviour for one datapoint
 */

describe('Data behaviour of the Rower object', () => {
  /**
   * @description Test behaviour for three perfect identical strokes, including settingling behaviour of metrics
   */
  test('Data_Behaviour_01: Test behaviour for three perfect identical strokes, including settingling behaviour of metrics', () => {
    const rower = createRower(baseConfig)
    testStrokeState(rower, 'WaitingForDrive')
    testTotalMovingTimeSinceStart(rower, 0)
    testTotalLinearDistanceSinceStart(rower, 0)
    testTotalNumberOfStrokes(rower, 0)
    testCycleDuration(rower, undefined) // Default value
    testCycleLinearDistance(rower, undefined)
    testCycleLinearVelocity(rower, undefined)
    testCyclePower(rower, undefined)
    testDriveDuration(rower, undefined)
    testDriveLinearDistance(rower, undefined)
    testDriveLength(rower, undefined)
    testRecoveryDuration(rower, undefined)
    testRecoveryDragFactor(rower, undefined)
    testInstantForceOnHandle(rower, 0)
    testInstantVelocityOfHandle(rower, 0)
    testInstantHandlePower(rower, 0)
    // Drive initial stroke starts here
    rower.handleRotationImpulse(0.011221636)
    rower.handleRotationImpulse(0.011175504)
    rower.handleRotationImpulse(0.01116456)
    rower.handleRotationImpulse(0.011130263)
    rower.handleRotationImpulse(0.011082613)
    rower.handleRotationImpulse(0.011081761)
    rower.handleRotationImpulse(0.011062297)
    rower.handleRotationImpulse(0.011051853)
    rower.handleRotationImpulse(0.010973313)
    rower.handleRotationImpulse(0.010919756)
    rower.handleRotationImpulse(0.01086431)
    rower.handleRotationImpulse(0.010800864)
    rower.handleRotationImpulse(0.010956987)
    rower.handleRotationImpulse(0.010653396)
    rower.handleRotationImpulse(0.010648619)
    rower.handleRotationImpulse(0.010536818)
    rower.handleRotationImpulse(0.010526151)
    rower.handleRotationImpulse(0.010511225)
    rower.handleRotationImpulse(0.010386684)
    testStrokeState(rower, 'Drive')
    testTotalMovingTimeSinceStart(rower, 0.077918634)
    testTotalLinearDistanceSinceStart(rower, 0.2491943602992768)
    testTotalNumberOfStrokes(rower, 1)
    testCycleDuration(rower, undefined) // still default value
    testCycleLinearDistance(rower, undefined)
    testCycleLinearVelocity(rower, undefined) // This isn't filled after the first drive, as we haven't survived a complete cycle yet
    testCyclePower(rower, undefined) // This isn't filled after the first drive, as we haven't survived a complete cycle yet
    testDriveDuration(rower, undefined) // This isn't filled after the first drive as it is too short
    testDriveLinearDistance(rower, undefined)
    testDriveLength(rower, undefined)
    testRecoveryDuration(rower, undefined)
    testRecoveryDragFactor(rower, undefined)
    testInstantForceOnHandle(rower, 274.34639342684244)
    testInstantVelocityOfHandle(rower, 1.3282892618705004)
    testInstantHandlePower(rower, 364.4113684217744)
    // Recovery initial stroke starts here
    rower.handleRotationImpulse(0.010769)
    rower.handleRotationImpulse(0.010707554)
    rower.handleRotationImpulse(0.010722165)
    rower.handleRotationImpulse(0.01089567)
    rower.handleRotationImpulse(0.010917504)
    rower.handleRotationImpulse(0.010997969)
    rower.handleRotationImpulse(0.011004655)
    rower.handleRotationImpulse(0.011013618)
    rower.handleRotationImpulse(0.011058193)
    rower.handleRotationImpulse(0.010807149)
    rower.handleRotationImpulse(0.0110626)
    rower.handleRotationImpulse(0.011090787)
    rower.handleRotationImpulse(0.011099509)
    rower.handleRotationImpulse(0.011131862)
    rower.handleRotationImpulse(0.011209919)
    testStrokeState(rower, 'Recovery')
    testTotalMovingTimeSinceStart(rower, 0.23894732900000007)
    testTotalLinearDistanceSinceStart(rower, 0.7831822752262985)
    testTotalNumberOfStrokes(rower, 1)
    testCycleDuration(rower, undefined)
    testCycleLinearDistance(rower, undefined)
    testCycleLinearVelocity(rower, undefined)
    testCyclePower(rower, undefined)
    testDriveDuration(rower, 0.143485717)
    testDriveLinearDistance(rower, 0.46278952627008546)
    testDriveLength(rower, 0.19058995431778075)
    testRecoveryDuration(rower, undefined)
    testRecoveryDragFactor(rower, undefined)
    testInstantForceOnHandle(rower, 0)
    testInstantVelocityOfHandle(rower, 0)
    testInstantHandlePower(rower, 0)
    // Drive second stroke starts here
    rower.handleRotationImpulse(0.011221636)
    rower.handleRotationImpulse(0.011175504)
    rower.handleRotationImpulse(0.01116456)
    rower.handleRotationImpulse(0.011130263)
    rower.handleRotationImpulse(0.011082613)
    rower.handleRotationImpulse(0.011081761)
    rower.handleRotationImpulse(0.011062297)
    rower.handleRotationImpulse(0.011051853)
    rower.handleRotationImpulse(0.010973313)
    rower.handleRotationImpulse(0.010919756)
    rower.handleRotationImpulse(0.01086431)
    rower.handleRotationImpulse(0.010800864)
    rower.handleRotationImpulse(0.010956987)
    rower.handleRotationImpulse(0.010653396)
    rower.handleRotationImpulse(0.010648619)
    rower.handleRotationImpulse(0.010536818)
    rower.handleRotationImpulse(0.010526151)
    rower.handleRotationImpulse(0.010511225)
    rower.handleRotationImpulse(0.010386684)
    testStrokeState(rower, 'Drive')
    testTotalMovingTimeSinceStart(rower, 0.44915539800000004)
    testTotalLinearDistanceSinceStart(rower, 1.8270176540140357)
    testTotalNumberOfStrokes(rower, 2)
    testCycleDuration(rower, 0.36002684500000004)
    testCycleLinearDistance(rower, 1.3642281277439503)
    testCycleLinearVelocity(rower, 4.465890018319364)
    testCyclePower(rower, 249.39176094763877)
    testDriveDuration(rower, 0.143485717)
    testDriveLinearDistance(rower, 0.3897794650697)
    testDriveLength(rower, 0.19058995431778075)
    testRecoveryDuration(rower, 0.21654112800000003)
    testRecoveryDragFactor(rower, 282.0064763976415)
    testInstantForceOnHandle(rower, 378.8659171738342)
    testInstantVelocityOfHandle(rower, 1.3278785268590165)
    testInstantHandlePower(rower, 503.08791597388114)
    // Recovery second stroke starts here
    rower.handleRotationImpulse(0.010769)
    rower.handleRotationImpulse(0.010707554)
    rower.handleRotationImpulse(0.010722165)
    rower.handleRotationImpulse(0.01089567)
    rower.handleRotationImpulse(0.010917504)
    rower.handleRotationImpulse(0.010997969)
    rower.handleRotationImpulse(0.011004655)
    rower.handleRotationImpulse(0.011013618)
    rower.handleRotationImpulse(0.011058193)
    rower.handleRotationImpulse(0.010807149)
    rower.handleRotationImpulse(0.0110626)
    rower.handleRotationImpulse(0.011090787)
    rower.handleRotationImpulse(0.011099509)
    rower.handleRotationImpulse(0.011131862)
    rower.handleRotationImpulse(0.011209919)
    testStrokeState(rower, 'Recovery')
    testTotalMovingTimeSinceStart(rower, 0.6101840930000001)
    testTotalLinearDistanceSinceStart(rower, 2.5578541510197237)
    testTotalNumberOfStrokes(rower, 2)
    testCycleDuration(rower, 0.44526865700000007)
    testCycleLinearDistance(rower, 1.120615962075388)
    testCycleLinearVelocity(rower, 4.486324665071165)
    testCyclePower(rower, 252.8308875265223)
    testDriveDuration(rower, 0.22872752900000004)
    testDriveLinearDistance(rower, 1.0231710958079627)
    testDriveLength(rower, 0.3078760800517996)
    testRecoveryDuration(rower, 0.21654112800000003)
    testRecoveryDragFactor(rower, 282.0064763976415)
    testInstantForceOnHandle(rower, 0)
    testInstantVelocityOfHandle(rower, 0)
    testInstantHandlePower(rower, 0)
    // Drive third stroke starts here
    rower.handleRotationImpulse(0.011221636)
    rower.handleRotationImpulse(0.011175504)
    rower.handleRotationImpulse(0.01116456)
    rower.handleRotationImpulse(0.011130263)
    rower.handleRotationImpulse(0.011082613)
    rower.handleRotationImpulse(0.011081761)
    rower.handleRotationImpulse(0.011062297)
    rower.handleRotationImpulse(0.011051853)
    rower.handleRotationImpulse(0.010973313)
    rower.handleRotationImpulse(0.010919756)
    rower.handleRotationImpulse(0.01086431)
    rower.handleRotationImpulse(0.010800864)
    rower.handleRotationImpulse(0.010956987)
    rower.handleRotationImpulse(0.010653396)
    rower.handleRotationImpulse(0.010648619)
    rower.handleRotationImpulse(0.010536818)
    rower.handleRotationImpulse(0.010526151)
    rower.handleRotationImpulse(0.010511225)
    rower.handleRotationImpulse(0.010386684)
    testStrokeState(rower, 'Drive')
    testTotalMovingTimeSinceStart(rower, 0.8203921620000004)
    testTotalLinearDistanceSinceStart(rower, 3.4835803805602614)
    testTotalNumberOfStrokes(rower, 3)
    testCycleDuration(rower, 0.3268520060000002)
    testCycleLinearDistance(rower, 1.0231710958079627)
    testCycleLinearVelocity(rower, 4.471971923621526)
    testCyclePower(rower, 250.41205721921114)
    testDriveDuration(rower, 0.22872752900000004)
    testDriveLinearDistance(rower, 0.5846691976045502)
    testDriveLength(rower, 0.3078760800517996)
    testRecoveryDuration(rower, 0.09812447700000015)
    testRecoveryDragFactor(rower, 282.0064763976415)
    testInstantForceOnHandle(rower, 378.8659171739206)
    testInstantVelocityOfHandle(rower, 1.3278785268590152)
    testInstantHandlePower(rower, 503.08791597399534)
    // Recovery third stroke starts here
    rower.handleRotationImpulse(0.010769)
    rower.handleRotationImpulse(0.010707554)
    rower.handleRotationImpulse(0.010722165)
    rower.handleRotationImpulse(0.01089567)
    rower.handleRotationImpulse(0.010917504)
    rower.handleRotationImpulse(0.010997969)
    rower.handleRotationImpulse(0.011004655)
    rower.handleRotationImpulse(0.011013618)
    rower.handleRotationImpulse(0.011058193)
    rower.handleRotationImpulse(0.010807149)
    rower.handleRotationImpulse(0.0110626)
    rower.handleRotationImpulse(0.011090787)
    rower.handleRotationImpulse(0.011099509)
    rower.handleRotationImpulse(0.011131862)
    rower.handleRotationImpulse(0.011209919)
    testStrokeState(rower, 'Recovery')
    testTotalMovingTimeSinceStart(rower, 0.9814208570000005)
    testTotalLinearDistanceSinceStart(rower, 4.21441687756595)
    testTotalNumberOfStrokes(rower, 3)
    testCycleDuration(rower, 0.3712367640000004)
    testCycleLinearDistance(rower, 1.3155056946102381)
    testCycleLinearVelocity(rower, 4.462280913929699)
    testCyclePower(rower, 248.78761237344887)
    testDriveDuration(rower, 0.27311228700000023)
    testDriveLinearDistance(rower, 1.2180608283428132)
    testDriveLength(rower, 0.3665191429188092)
    testRecoveryDuration(rower, 0.09812447700000015)
    testRecoveryDragFactor(rower, 282.0064763976415)
    testInstantForceOnHandle(rower, 0)
    testInstantVelocityOfHandle(rower, 0)
    testInstantHandlePower(rower, 0)
    // Dwelling state starts here
    rower.handleRotationImpulse(0.020769)
    rower.handleRotationImpulse(0.020707554)
    rower.handleRotationImpulse(0.020722165)
    rower.handleRotationImpulse(0.02089567)
    rower.handleRotationImpulse(0.020917504)
    rower.handleRotationImpulse(0.020997969)
    rower.handleRotationImpulse(0.021004655)
    rower.handleRotationImpulse(0.021013618)
    rower.handleRotationImpulse(0.021058193)
    rower.handleRotationImpulse(0.020807149)
    rower.handleRotationImpulse(0.0210626)
    rower.handleRotationImpulse(0.021090787)
    rower.handleRotationImpulse(0.021099509)
    rower.handleRotationImpulse(0.021131862)
    rower.handleRotationImpulse(0.021209919)
    testStrokeState(rower, 'WaitingForDrive')
    testTotalMovingTimeSinceStart(rower, 1.1551868460000003)
    testTotalNumberOfStrokes(rower, 3)
    testTotalLinearDistanceSinceStart(rower, 4.896530941437924)
    testCycleDuration(rower, 0.4683079950000001)
    testCycleLinearDistance(rower, 1.9976197584822133)
    testCycleLinearVelocity(rower, 4.265611050441735)
    testCyclePower(rower, 217.32104754562596)
    testDriveDuration(rower, 0.27311228700000023)
    testDriveLinearDistance(rower, 1.2180608283428132)
    testDriveLength(rower, 0.3665191429188092)
    testRecoveryDuration(rower, 0.19519570799999986)
    testRecoveryDragFactor(rower, 282.0064763976415)
    testInstantForceOnHandle(rower, 0)
    testInstantVelocityOfHandle(rower, 0)
    testInstantHandlePower(rower, 0)
  })
})
/**
 * @todo Test behaviour for noisy stroke
 */

/**
 * @todo Test behaviour after reset
 */

/**
 * @todo Test drag factor calculation
 */

/**
 * Six strokes of the cleanSimulatorDrive followed by the 30 s spin-down of the dwell, with the Theoretical_Model profile. Halfway the fourth drive the
 * per-stroke values are those of the third stroke, and the totals and handle values those of the datapoint the rower reports. The rower pauses
 * maximumStrokeTimeBeforePause after the catch of the sixth drive, as the flywheel is dwelling by then, so the sixth recovery, the cycle and the
 * totals end there. The tester counts stroke 0, the recovery the chain starts with, so the number of strokes is the number of drives plus one. The
 * power is the drag factor times the cubed average angular velocity of the cycle, as the rower defines it
 */
describe('Test of Rower with six strokes and a dwell', () => {
  test('Theoretical_01: Correct Rower behaviour with six strokes and a dwell with clean data', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.noNoise)
    // The rower reports the datapoint 12 impulses behind the last one pushed, so it reports the first datapoint halfway the fourth drive
    const checkpoint = findImpulse(stream, 4 * cleanSimulatorRecovery.duration + 3.5 * 63 / 86) + 13
    testTotalMovingTimeSinceStart(rower, 0)
    testTotalLinearDistanceSinceStart(rower, 0)
    testTotalNumberOfStrokes(rower, 0)
    // As dragFactor isn't static, it isn't available yet
    testRecoveryDragFactor(rower, undefined)

    feedImpulses(rower, stream, 0, checkpoint)

    // Halfway the fourth drive
    testStrokeState(rower, 'Drive') // Theoretical value: 'Drive'
    testTotalMovingTimeSinceStart(rower, 11.383548311528473) // Theoretical value: 11.383548311528473, error: 0%
    testTotalLinearDistanceSinceStart(rower, 44.96565447354236) // Theoretical value: 44.965654473542195, error: 3.6e-13%
    testTotalFlywheelWorkSinceStart(rower, 1823.7683302196472) // Theoretical value: 1823.8835708986117, error: -0.0063%
    testTotalNumberOfStrokes(rower, 5) // Theoretical value: 5, error: 0%
    testDriveLastStartTime(rower, 10.978701645513953) // Theoretical value: 11.008982991780769, error: -0.28%
    testCycleDuration(rower, 2.940063989667827) // Theoretical value: 2.9353852828289133, error: 0.16%
    testCycleLinearDistance(rower, 10.004583269174425) // Theoretical value: 11.637665430710003, error: -14.03%
    testCycleLinearVelocity(rower, 3.9637540007326755) // Theoretical value: 3.964612583835829, error: -0.022%
    testCyclePower(rower, 174.37254712003642) // Theoretical value: 174.48588343261864, error: -0.065%
    testDriveDuration(rower, 0.7779888965960531) // Theoretical value: 0.7325581395348837, error: 6.20%
    testDriveLinearDistance(rower, 1.4658730064724437) // Theoretical value: 2.9473762315627403, error: -50.27%
    testDriveLength(rower, 1.2595168547017075) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveFlywheelWork(rower, 524.6132475873749) // Theoretical value: 525.5005399959887, error: -0.17%
    testRecoveryDuration(rower, 2.162075093071774) // Theoretical value: 2.2028271432940296, error: -1.85%
    testRecoveryDragFactor(rower, 119.99999999999999) // Theoretical value: 120, error: -1.2e-14%
    testInstantForceOnHandle(rower, 653.9652819550505) // Theoretical value: 659.2580703521398, error: -0.80%
    testInstantVelocityOfHandle(rower, 1.6399210756397495) // Theoretical value: 1.6398840741049197, error: 0.0023%
    testInstantHandlePower(rower, 1072.4514486147784) // Theoretical value: 1081.1068102956149, error: -0.80%

    feedImpulses(rower, stream, checkpoint, stream.currentDt.length)

    // After the dwell
    testStrokeState(rower, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testTotalMovingTimeSinceStart(rower, 22.859468264900542) // Theoretical value: 22.879753557438594, error: -0.089%
    testTotalLinearDistanceSinceStart(rower, 87.40267801091956) // Theoretical value: 87.45368253530188, error: -0.058%
    testTotalFlywheelWorkSinceStart(rower, 3146.4511769804963) // Theoretical value: 3153.003239975932, error: -0.21%
    testTotalNumberOfStrokes(rower, 7) // Theoretical value: 7, error: 0%
    testDriveLastStartTime(rower, 16.848129826123166) // Theoretical value: 16.879753557438594, error: -0.19%
    testCycleDuration(rower, 6.011338438777376) // Theoretical value: 6, error: 0.19%
    testCycleLinearDistance(rower, 20.632162566099613) // Theoretical value: 20.575066182604605, error: 0.28%
    testCycleLinearVelocity(rower, 3.4322077813831946) // Theoretical value: 3.4291776971007675, error: 0.088%
    testCyclePower(rower, 113.20842441686335) // Theoretical value: 112.90885486501543, error: 0.27%
    testDriveDuration(rower, 0.7771441471214828) // Theoretical value: 0.7325581395348837, error: 6.09%
    testDriveLinearDistance(rower, 3.1149801387539364) // Theoretical value: 2.9473762315627403, error: 5.69%
    testDriveLength(rower, 1.2595168547017075) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveFlywheelWork(rower, 524.6507150808288) // Theoretical value: 525.5005399959887, error: -0.16%
    testRecoveryDuration(rower, 5.234194291655893) // Theoretical value: 5.267441860465116, error: -0.63%
    testRecoveryDragFactor(rower, 119.99999999999952) // Theoretical value: 120, error: -4.0e-13%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0
  }, 60000)

  test('Theoretical_02: Correct Rower behaviour with six strokes and a dwell with random noisy data', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.randomNoise)
    // The rower reports the datapoint 12 impulses behind the last one pushed, so it reports the first datapoint halfway the fourth drive
    const checkpoint = findImpulse(stream, 4 * cleanSimulatorRecovery.duration + 3.5 * 63 / 86) + 13
    testTotalMovingTimeSinceStart(rower, 0)
    testTotalLinearDistanceSinceStart(rower, 0)
    testTotalNumberOfStrokes(rower, 0)
    // As dragFactor isn't static, it isn't available yet
    testRecoveryDragFactor(rower, undefined)

    feedImpulses(rower, stream, 0, checkpoint)

    // Halfway the fourth drive
    testStrokeState(rower, 'Drive') // Theoretical value: 'Drive'
    testTotalMovingTimeSinceStart(rower, 11.383532054251562) // Theoretical value: 11.383548311528473, error: -0.00014%
    testTotalLinearDistanceSinceStart(rower, 44.96592830899894) // Theoretical value: 44.965654473542195, error: 0.00061%
    testTotalFlywheelWorkSinceStart(rower, 1824.7088781782415) // Theoretical value: 1823.8835708986117, error: 0.045%
    testTotalNumberOfStrokes(rower, 5) // Theoretical value: 5, error: 0%
    testDriveLastStartTime(rower, 10.978742945202411) // Theoretical value: 11.008982991780769, error: -0.27%
    testCycleDuration(rower, 2.9507246691675544) // Theoretical value: 2.9353852828289133, error: 0.52%
    testCycleLinearDistance(rower, 9.857923977299361) // Theoretical value: 11.637665430710003, error: -15.29%
    testCycleLinearVelocity(rower, 3.9618240143763757) // Theoretical value: 3.964612583835829, error: -0.070%
    testCyclePower(rower, 174.1179605835604) // Theoretical value: 174.48588343261864, error: -0.21%
    testDriveDuration(rower, 0.820608140370565) // Theoretical value: 0.7325581395348837, error: 12.02%
    testDriveLinearDistance(rower, 1.4658623014571548) // Theoretical value: 2.9473762315627403, error: -50.27%
    testDriveLength(rower, 1.3336060814488675) // Theoretical value: 1.1917475795802224, error: 11.90%
    testDriveFlywheelWork(rower, 523.7397532661985) // Theoretical value: 525.5005399959887, error: -0.34%
    testRecoveryDuration(rower, 2.1301165287969894) // Theoretical value: 2.2028271432940296, error: -3.30%
    testRecoveryDragFactor(rower, 119.99737100189208) // Theoretical value: 120, error: -0.0022%
    testInstantForceOnHandle(rower, 646.5287278587537) // Theoretical value: 659.2580703521398, error: -1.93%
    testInstantVelocityOfHandle(rower, 1.6397615052000212) // Theoretical value: 1.6398840741049197, error: -0.0075%
    testInstantHandlePower(rower, 1060.1529199487247) // Theoretical value: 1081.1068102956149, error: -1.94%

    feedImpulses(rower, stream, checkpoint, stream.currentDt.length)

    // After the dwell
    testStrokeState(rower, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testTotalMovingTimeSinceStart(rower, 22.85945263302889) // Theoretical value: 22.879753557438594, error: -0.089%
    testTotalLinearDistanceSinceStart(rower, 87.40655522680257) // Theoretical value: 87.45368253530188, error: -0.054%
    testTotalFlywheelWorkSinceStart(rower, 3146.7700563613503) // Theoretical value: 3153.003239975932, error: -0.20%
    testTotalNumberOfStrokes(rower, 7) // Theoretical value: 7, error: 0%
    testDriveLastStartTime(rower, 16.84807334013113) // Theoretical value: 16.879753557438594, error: -0.19%
    testCycleDuration(rower, 6.011379292897761) // Theoretical value: 6, error: 0.19%
    testCycleLinearDistance(rower, 20.634046493934875) // Theoretical value: 20.575066182604605, error: 0.29%
    testCycleLinearVelocity(rower, 3.4324978492562086) // Theoretical value: 3.4291776971007675, error: 0.097%
    testCyclePower(rower, 113.23712976133497) // Theoretical value: 112.90885486501543, error: 0.29%
    testDriveDuration(rower, 0.7772155950461652) // Theoretical value: 0.7325581395348837, error: 6.10%
    testDriveLinearDistance(rower, 3.115264568356063) // Theoretical value: 2.9473762315627403, error: 5.70%
    testDriveLength(rower, 1.2595168547017075) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveFlywheelWork(rower, 523.3342570279187) // Theoretical value: 525.5005399959887, error: -0.41%
    testRecoveryDuration(rower, 5.234163697851596) // Theoretical value: 5.267441860465116, error: -0.63%
    testRecoveryDragFactor(rower, 120.03287469010021) // Theoretical value: 120, error: 0.027%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0
  }, 60000)

  test('Theoretical_03: Correct Rower behaviour with six strokes and a dwell with systematic noisy data', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.systematicNoise)
    // The rower reports the datapoint 12 impulses behind the last one pushed, so it reports the first datapoint halfway the fourth drive
    const checkpoint = findImpulse(stream, 4 * cleanSimulatorRecovery.duration + 3.5 * 63 / 86) + 13
    testTotalMovingTimeSinceStart(rower, 0)
    testTotalLinearDistanceSinceStart(rower, 0)
    testTotalNumberOfStrokes(rower, 0)
    // As dragFactor isn't static, it isn't available yet
    testRecoveryDragFactor(rower, undefined)

    feedImpulses(rower, stream, 0, checkpoint)

    // Halfway the fourth drive
    testStrokeState(rower, 'Drive') // Theoretical value: 'Drive'
    testTotalMovingTimeSinceStart(rower, 11.38298343101479) // Theoretical value: 11.383548311528473, error: -0.0050%
    testTotalLinearDistanceSinceStart(rower, 45.04551716152508) // Theoretical value: 44.965654473542195, error: 0.18%
    testTotalFlywheelWorkSinceStart(rower, 1864.587485702612) // Theoretical value: 1823.8835708986117, error: 2.23%
    testTotalNumberOfStrokes(rower, 5) // Theoretical value: 5, error: 0%
    testDriveLastStartTime(rower, 10.967447666952804) // Theoretical value: 11.008982991780769, error: -0.38%
    testCycleDuration(rower, 2.929324543353774) // Theoretical value: 2.9353852828289133, error: -0.21%
    testCycleLinearDistance(rower, 9.942852292695912) // Theoretical value: 11.637665430710003, error: -14.56%
    testCycleLinearVelocity(rower, 3.9703927461409143) // Theoretical value: 3.964612583835829, error: 0.15%
    testCyclePower(rower, 175.25016581836258) // Theoretical value: 174.48588343261864, error: 0.44%
    testDriveDuration(rower, 0.7939658510026906) // Theoretical value: 0.7325581395348837, error: 8.38%
    testDriveLinearDistance(rower, 1.5042691660536274) // Theoretical value: 2.9473762315627403, error: -48.96%
    testDriveLength(rower, 1.2891525454005721) // Theoretical value: 1.1917475795802224, error: 8.17%
    testDriveFlywheelWork(rower, 528.288359276002) // Theoretical value: 525.5005399959887, error: 0.53%
    testRecoveryDuration(rower, 2.135358692351083) // Theoretical value: 2.2028271432940296, error: -3.06%
    testRecoveryDragFactor(rower, 120.41962433477347) // Theoretical value: 120, error: 0.35%
    testInstantForceOnHandle(rower, 653.884923058) // Theoretical value: 659.2580703521398, error: -0.82%
    testInstantVelocityOfHandle(rower, 1.6399495542101927) // Theoretical value: 1.6398840741049197, error: 0.0040%
    testInstantHandlePower(rower, 1072.338288073733) // Theoretical value: 1081.1068102956149, error: -0.81%

    feedImpulses(rower, stream, checkpoint, stream.currentDt.length)

    // After the dwell
    testStrokeState(rower, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testTotalMovingTimeSinceStart(rower, 22.858912266042292) // Theoretical value: 22.879753557438594, error: -0.091%
    testTotalLinearDistanceSinceStart(rower, 87.50241369015167) // Theoretical value: 87.45368253530188, error: 0.056%
    testTotalFlywheelWorkSinceStart(rower, 3189.7158733283372) // Theoretical value: 3153.003239975932, error: 1.16%
    testTotalNumberOfStrokes(rower, 7) // Theoretical value: 7, error: 0%
    testDriveLastStartTime(rower, 16.84757314643983) // Theoretical value: 16.879753557438594, error: -0.19%
    testCycleDuration(rower, 6.011339119602461) // Theoretical value: 6, error: 0.19%
    testCycleLinearDistance(rower, 20.639606646453903) // Theoretical value: 20.575066182604605, error: 0.31%
    testCycleLinearVelocity(rower, 3.4334457324408665) // Theoretical value: 3.4291776971007675, error: 0.12%
    testCyclePower(rower, 113.33096686128977) // Theoretical value: 112.90885486501543, error: 0.37%
    testDriveDuration(rower, 0.7771445889630009) // Theoretical value: 0.7325581395348837, error: 6.09%
    testDriveLinearDistance(rower, 3.116104022999256) // Theoretical value: 2.9473762315627403, error: 5.72%
    testDriveLength(rower, 1.2595168547017075) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveFlywheelWork(rower, 526.0534896910754) // Theoretical value: 525.5005399959887, error: 0.11%
    testRecoveryDuration(rower, 5.23419453063946) // Theoretical value: 5.267441860465116, error: -0.63%
    testRecoveryDragFactor(rower, 120.12993480113553) // Theoretical value: 120, error: 0.11%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0
  }, 60000)

  test('Theoretical_04: Correct Rower behaviour with six strokes and a dwell with random and systematic noisy data', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.systematicPlusRandomNoise)
    // The rower reports the datapoint 12 impulses behind the last one pushed, so it reports the first datapoint halfway the fourth drive
    const checkpoint = findImpulse(stream, 4 * cleanSimulatorRecovery.duration + 3.5 * 63 / 86) + 13
    testTotalMovingTimeSinceStart(rower, 0)
    testTotalLinearDistanceSinceStart(rower, 0)
    testTotalNumberOfStrokes(rower, 0)
    // As dragFactor isn't static, it isn't available yet
    testRecoveryDragFactor(rower, undefined)

    feedImpulses(rower, stream, 0, checkpoint)

    // Halfway the fourth drive
    testStrokeState(rower, 'Drive') // Theoretical value: 'Drive'
    testTotalMovingTimeSinceStart(rower, 11.383023775159836) // Theoretical value: 11.383548311528473, error: -0.0046%
    testTotalLinearDistanceSinceStart(rower, 44.95975181055049) // Theoretical value: 44.965654473542195, error: -0.013%
    testTotalFlywheelWorkSinceStart(rower, 1866.6676208794806) // Theoretical value: 1823.8835708986117, error: 2.35%
    testTotalNumberOfStrokes(rower, 5) // Theoretical value: 5, error: 0%
    testDriveLastStartTime(rower, 10.978235674707891) // Theoretical value: 11.008982991780769, error: -0.28%
    testCycleDuration(rower, 2.9614283934164423) // Theoretical value: 2.9353852828289133, error: 0.89%
    testCycleLinearDistance(rower, 9.932939391055386) // Theoretical value: 11.637665430710003, error: -14.65%
    testCycleLinearVelocity(rower, 3.960565836524711) // Theoretical value: 3.964612583835829, error: -0.10%
    testCyclePower(rower, 173.95212651586004) // Theoretical value: 174.48588343261864, error: -0.31%
    testDriveDuration(rower, 0.8152752944262058) // Theoretical value: 0.7325581395348837, error: 11.29%
    testDriveLinearDistance(rower, 1.4661165152849287) // Theoretical value: 2.9473762315627403, error: -50.26%
    testDriveLength(rower, 1.3187882360994352) // Theoretical value: 1.1917475795802224, error: 10.66%
    testDriveFlywheelWork(rower, 525.5062588111109) // Theoretical value: 525.5005399959887, error: 0.0011%
    testRecoveryDuration(rower, 2.1461530989902364) // Theoretical value: 2.2028271432940296, error: -2.57%
    testRecoveryDragFactor(rower, 120.05981264093124) // Theoretical value: 120, error: 0.050%
    testInstantForceOnHandle(rower, 646.5607203800405) // Theoretical value: 659.2580703521398, error: -1.93%
    testInstantVelocityOfHandle(rower, 1.6397542682992594) // Theoretical value: 1.6398840741049197, error: -0.0079%
    testInstantHandlePower(rower, 1060.2007009578153) // Theoretical value: 1081.1068102956149, error: -1.93%

    feedImpulses(rower, stream, checkpoint, stream.currentDt.length)

    // After the dwell
    testStrokeState(rower, 'WaitingForDrive') // Theoretical value: 'WaitingForDrive'
    testTotalMovingTimeSinceStart(rower, 22.858935209800926) // Theoretical value: 22.879753557438594, error: -0.091%
    testTotalLinearDistanceSinceStart(rower, 87.4019002454092) // Theoretical value: 87.45368253530188, error: -0.059%
    testTotalFlywheelWorkSinceStart(rower, 3188.960402167061) // Theoretical value: 3153.003239975932, error: 1.14%
    testTotalNumberOfStrokes(rower, 7) // Theoretical value: 7, error: 0%
    testDriveLastStartTime(rower, 16.847561553796755) // Theoretical value: 16.879753557438594, error: -0.19%
    testCycleDuration(rower, 6.011373656004171) // Theoretical value: 6, error: 0.19%
    testCycleLinearDistance(rower, 20.634190706093012) // Theoretical value: 20.575066182604605, error: 0.29%
    testCycleLinearVelocity(rower, 3.4325250578099644) // Theoretical value: 3.4291776971007675, error: 0.098%
    testCyclePower(rower, 113.23982259007666) // Theoretical value: 112.90885486501543, error: 0.29%
    testDriveDuration(rower, 0.777215125594708) // Theoretical value: 0.7325581395348837, error: 6.10%
    testDriveLinearDistance(rower, 3.1152863410619984) // Theoretical value: 2.9473762315627403, error: 5.70%
    testDriveLength(rower, 1.2595168547017075) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveFlywheelWork(rower, 523.3987243654956) // Theoretical value: 525.5005399959887, error: -0.40%
    testRecoveryDuration(rower, 5.234158530409463) // Theoretical value: 5.267441860465116, error: -0.63%
    testRecoveryDragFactor(rower, 120.03539145106032) // Theoretical value: 120, error: 0.029%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0
  }, 60000)
})

/**
 * Three strokes of each drive, with the Theoretical_Model profile, the same streams as the curve fidelity tests of Flywheel.test.ts. At the end of
 * the stream the rower is in the last recovery, so the drive values are those of the third drive, the recovery values those of the second
 * recovery, and the cycle values those of the second recovery and the third drive. The totals are those of the datapoint the rower reports.
 * The handle curves hold the rower's instantaneous handle force, velocity and power while it is in its third drive. Their perfect values are
 * those at the impulses of the third drive: force = torque / sprocket radius and power = torque * velocity, with torque = inertia * acceleration
 * + drag factor * velocity^2, with the chain's 0.1001 and 120 * 10^-6
 */
describe('Test of Curve fidelity with clean data', () => {
  test('CurveFidelity_01: Test with the Pyramid', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.noNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.872345897019454) // Theoretical value: 10.872345897019454, error: 0%
    testTotalLinearDistanceSinceStart(rower, 43.13331321545172) // Theoretical value: 43.13331321545164, error: 1.8e-13%
    testTotalFlywheelWorkSinceStart(rower, 1573.0745753700098) // Theoretical value: 1578.3440909192273, error: -0.33%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.049340972308526) // Theoretical value: 8.073597708951855, error: -0.30%
    testCycleDuration(rower, 2.9388774336373853) // Theoretical value: 2.9353852828289133, error: 0.12%
    testCycleLinearDistance(rower, 11.250575324676008) // Theoretical value: 11.637665430710003, error: -3.33%
    testCycleLinearVelocity(rower, 3.965354345190371) // Theoretical value: 3.964612583835829, error: 0.019%
    testCyclePower(rower, 174.58383835195312) // Theoretical value: 174.48588343261864, error: 0.056%
    testDriveDuration(rower, 0.7672855801336524) // Theoretical value: 0.7325581395348837, error: 4.74%
    testDriveLinearDistance(rower, 3.0783333135921302) // Theoretical value: 2.9473762315627394, error: 4.44%
    testDriveLength(rower, 1.2446990093522752) // Theoretical value: 1.191747579580222, error: 4.44%
    testDriveFlywheelWork(rower, 524.868574502816) // Theoretical value: 526.1146969730758, error: -0.24%
    testRecoveryDuration(rower, 2.171591853503733) // Theoretical value: 2.2028271432940296, error: -1.42%
    testRecoveryDragFactor(rower, 120.00000000000023) // Theoretical value: 120, error: 1.9e-13%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 84) // Theoretical value: 80, error: 5.00%
    testCurveAverage(curveMetrics, 421.63642205216684) // Theoretical value: 443.83200446254267, error: -5.00%
    testCurvePeak(curveMetrics, 811.0273206714073) // Theoretical value: 874.6564215333194, error: -7.27%
    testCurvePeakPosition(curveMetrics, 0.46987951807228917) // Theoretical value: 0.4430379746835443, error: 6.06%
    testCurve(curveMetrics, [14.85520783423761, 23.10807022613093, 33.66951492712126, 46.608544420116765, 61.91509509796103, 79.50787684085502, 99.2337583946071, 120.79935345934688, 143.80765441084873, 167.82089387073435, 192.43392222371932, 217.26605904699986, 242.22497746485374, 267.231885367768, 292.2399018267598, 317.2329937862688, 342.20328752028865, 367.14277193458196, 392.04371704273024, 416.8986919442742, 441.70058026826075, 466.4425930622187, 491.1182791363178, 515.7215329139608, 540.2465998601082, 564.6880795903617, 589.0409267833925, 613.3004500344852, 637.4583814569206, 661.4736733741007, 685.2526783327229, 708.5722191954513, 730.6869051440615, 751.1963996005821, 769.7321067712885, 785.4470960746897, 797.7294584726462, 806.2023773175996, 810.6587049683063, 811.0273206714073, 807.3639208018069, 799.8610434840691, 788.8404658768795, 774.7845832981143, 758.6128543974694, 740.7636165208804, 721.6151690544522, 701.9379642461208, 682.1294409767473, 662.3325302425177, 642.5839402345092, 622.886935629298, 603.236072691498, 583.6260803848495, 564.0518918897264, 544.5086274122136, 524.9915784115711, 505.4961930970308, 486.0180630381608, 466.55291077159075, 447.0965782938686, 427.64501634478785, 408.19427438911265, 388.7404912197252, 369.2798861193155, 349.8087505112939, 330.32344003988254, 310.820405553662, 291.296276820014, 271.7475861514674, 252.17018227391122, 232.5608029120522, 212.9165290666319, 193.24028089990202, 173.5608470732313, 153.93430805842775, 134.43439119436417, 115.36474418438377, 97.06621727476858, 79.87587898416703, 64.1351761740946, 50.051342694873526, 37.746531572151675, 27.31509144730499])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 84) // Theoretical value: 80, error: 5.00%
    testCurveAverage(curveMetrics, 1.6417845762871526) // Theoretical value: 1.6488961406132698, error: -0.43%
    testCurvePeak(curveMetrics, 1.8671369872908732) // Theoretical value: 1.8665813944474998, error: 0.030%
    testCurvePeakPosition(curveMetrics, 0.9036144578313253) // Theoretical value: 0.9113924050632911, error: -0.85%
    testCurve(curveMetrics, [1.3829960047024012, 1.3811767962007706, 1.3795106206472703, 1.3780892278061698, 1.377006803162026, 1.3763531846196324, 1.3762071372512839, 1.3766175469365043, 1.3776035195294671, 1.3791667287377807, 1.381287503071064, 1.3839390660247515, 1.3871210121223518, 1.390826569207572, 1.3950465815850555, 1.399773937366423, 1.4050018080580238, 1.4107227119985386, 1.4169286046898426, 1.4236109247308573, 1.4307606410852207, 1.4383683011476351, 1.4464240790964982, 1.4549178240517335, 1.463839107594405, 1.4731772702467072, 1.4829214665577048, 1.4930607084877896, 1.5035843273098703, 1.5144843558688985, 1.5257512362408239, 1.5373847583889697, 1.5494287652970198, 1.5618603484734739, 1.574636301893389, 1.587741578048135, 1.601112014694614, 1.6146479823728153, 1.628221747061858, 1.6416980003958055, 1.6549474822447636, 1.6678555201179417, 1.6803312672927992, 1.6923126684850949, 1.7038057090032024, 1.7147920956239386, 1.725263647799154, 1.7352763842526273, 1.7448632793886063, 1.7540363456297416, 1.7628070462177248, 1.7711839382367214, 1.7791742331677312, 1.7867846650856203, 1.794021523725607, 1.8008906801954807, 1.807397610302333, 1.8135474157268696, 1.8193448432483463, 1.8247943021988204, 1.829899880305533, 1.8346653580589032, 1.8390942217294441, 1.8431896751421193, 1.846954650302466, 1.8503918169599063, 1.8535035911811948, 1.8562921395803025, 1.8587593787906305, 1.8609070079139762, 1.8627365625808872, 1.8642492653019582, 1.8654460919850333, 1.8663272945211438, 1.866891200706207, 1.8671369872908732, 1.867066802743763, 1.8666659171596136, 1.8659224835811037, 1.8648400479895588, 1.8634278995670845, 1.8617201583387533, 1.8597649700978283, 1.8576132455881949])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 84) // Theoretical value: 80, error: 5.00%
    testCurveAverage(curveMetrics, 694.0261340225686) // Theoretical value: 730.6449642924404, error: -5.01%
    testCurvePeak(curveMetrics, 1336.1448879862112) // Theoretical value: 1424.0999332700853, error: -6.18%
    testCurvePeakPosition(curveMetrics, 0.4819277108433735) // Theoretical value: 0.4430379746835443, error: 8.78%
    testCurve(curveMetrics, [20.544693083774426, 31.916330401309935, 46.44745343400559, 64.23073298908827, 85.25750716831615, 109.43091949225632, 136.56620655892777, 166.2945096307218, 198.1099308516625, 231.452993213551, 265.8065719345726, 300.68298683638346, 335.9953559023618, 371.6732063089239, 407.68827604617354, 444.0544767747435, 480.7962376894053, 517.9366469142144, 555.4979569667753, 593.5015323578731, 631.9678053923308, 670.9162401658011, 710.3653046272054, 750.3324504838045, 790.8341006201324, 831.8856436317842, 873.501435008138, 915.6948044443685, 958.4724316709428, 1001.7915301442091, 1045.5251211034877, 1089.348130008935, 1132.1473092560639, 1173.2638704521842, 1212.0481180549489, 1247.087011794953, 1277.254220436382, 1301.7330419200293, 1319.9321328743993, 1331.4619306126172, 1336.1448879862112, 1334.0526567022016, 1325.513299718739, 1311.177765662344, 1292.5289122456234, 1270.2555943358084, 1244.9764188700872, 1218.0563725666584, 1190.222613350204, 1161.755330938286, 1132.7514976317423, 1103.2473357241033, 1073.2620770500096, 1042.8141305756765, 1011.9212345483182, 980.600512392689, 948.8685242499237, 916.7413146508909, 884.2344567140275, 851.3630932502734, 818.1419751049636, 784.5854970343157, 750.7077313720604, 716.5224597258731, 682.0432029312349, 647.2832494470678, 612.2556823652484, 576.9734756504246, 541.4496865459927, 505.6969874529727, 469.72661851430115, 433.5513059668269, 397.1843070663663, 360.64961064441997, 324.0192181881311, 287.416440188918, 250.9979889460658, 215.34743601082693, 181.1180372091592, 148.95573799804225, 119.51127662645803, 93.18159364696714, 70.19967716057938, 50.74087567696657])
  }, 60000)

  test('CurveFidelity_02: Test with the Parabola', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.noNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.872345897019454) // Theoretical value: 10.872345897019454, error: 0%
    testTotalLinearDistanceSinceStart(rower, 43.13331321545183) // Theoretical value: 43.13331321545164, error: 4.3e-13%
    testTotalFlywheelWorkSinceStart(rower, 1572.2810831862855) // Theoretical value: 1576.501619987966, error: -0.27%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.038637655846125) // Theoretical value: 8.073597708951855, error: -0.43%
    testCycleDuration(rower, 2.930888560531118) // Theoretical value: 2.9353852828289133, error: -0.15%
    testCycleLinearDistance(rower, 11.287222149837845) // Theoretical value: 11.637665430710003, error: -3.01%
    testCycleLinearVelocity(rower, 3.9636592577197733) // Theoretical value: 3.964612583835829, error: -0.024%
    testCyclePower(rower, 174.3600436809221) // Theoretical value: 174.48588343261864, error: -0.072%
    testDriveDuration(rower, 0.7779888965960531) // Theoretical value: 0.7325581395348837, error: 6.20%
    testDriveLinearDistance(rower, 3.1149801387539497) // Theoretical value: 2.9473762315627403, error: 5.69%
    testDriveLength(rower, 1.2595168547017075) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveFlywheelWork(rower, 524.6132475873749) // Theoretical value: 525.5005399959887, error: -0.17%
    testRecoveryDuration(rower, 2.152899663935065) // Theoretical value: 2.2028271432940296, error: -2.27%
    testRecoveryDragFactor(rower, 120.00000000000101) // Theoretical value: 120, error: 8.4e-13%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 416.35754785359757) // Theoretical value: 443.3153946513404, error: -6.08%
    testCurvePeak(curveMetrics, 653.9208349268705) // Theoretical value: 659.2587883639692, error: -0.81%
    testCurvePeakPosition(curveMetrics, 0.47619047619047616) // Theoretical value: 0.45569620253164556, error: 4.50%
    testCurve(curveMetrics, [12.772265540780976, 21.47846231413541, 33.167936183899535, 47.93853630423571, 65.78707596252424, 86.58910807448987, 110.1143003186708, 136.02192333731375, 163.77568378459347, 192.70267649388228, 222.07787063866562, 251.23573465589573, 279.64518373211274, 307.12436732567994, 333.51401237696535, 358.8000196042357, 382.97194033508913, 406.0327424365521, 427.9873128372624, 448.8421899383632, 468.60539985742514, 487.2862944031014, 504.8953926197759, 521.4442274554472, 536.9451988200735, 551.4114340094505, 564.8612553209674, 577.3044998178281, 588.7533626291657, 599.2201450389668, 608.7278381636969, 617.2852163359063, 624.8804634903607, 631.5390015553651, 637.2997717714481, 642.1947378197071, 646.2212914293451, 649.3943406791444, 651.725702424702, 653.2286222285766, 653.9208349268705, 653.8153297469358, 652.9146900822554, 651.236075167997, 648.8113267356177, 645.6316346946692, 641.6824088299359, 636.9640820502293, 631.5108543910563, 625.3332300565023, 618.4395143382692, 610.8434588697392, 602.5484710814989, 593.5614494804388, 583.8888020809728, 573.5364473260718, 562.5098150838338, 550.8138475856099, 538.4530001890979, 525.4312418587647, 511.7520552561332, 497.41843634469274, 482.43289341918245, 466.79744546284866, 450.5136197433654, 433.5824485721073, 416.0044651237632, 397.77969822667313, 378.90766603636325, 359.38736848897224, 339.21727842395796, 318.3953312712571, 296.9189131687938, 274.78498522562734, 251.99868535809225, 228.5790036482163, 204.63927416036236, 180.29604989810545, 156.00201585337047, 132.27643368765513, 109.63461283028182, 88.62154489950612, 69.59407056456412, 52.79553773978419, 38.41168150995149])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 1.6364092292291597) // Theoretical value: 1.6463912676373447, error: -0.61%
    testCurvePeak(curveMetrics, 1.864662954463445) // Theoretical value: 1.8639904637936553, error: 0.036%
    testCurvePeakPosition(curveMetrics, 0.9285714285714286) // Theoretical value: 0.9367088607594937, error: -0.87%
    testCurve(curveMetrics, [1.384712635825541, 1.382768683320925, 1.3809323159429105, 1.3793282029511256, 1.378087081229816, 1.3773388214023352, 1.3772023373094564, 1.3777745595121944, 1.3791042757451952, 1.3811940998742893, 1.3840175694928107, 1.3875153183685132, 1.391627674231963, 1.3963248305371625, 1.4015666629576338, 1.4073206124532793, 1.4135540134459146, 1.4202357072678722, 1.4273348662814864, 1.4348211030301175, 1.4426645756803391, 1.4508360780529588, 1.4593071148559484, 1.4680499629244859, 1.4770377194152184, 1.4862443379963235, 1.4956441570818204, 1.5052133007131814, 1.5149286782031925, 1.524768062695909, 1.5347089562346639, 1.5447314412858453, 1.5548188532596632, 1.564950168900238, 1.5751044444962785, 1.5852627721915857, 1.595410291442562, 1.605531546017612, 1.6156108235369635, 1.6256354856870512, 1.6355917323796838, 1.6454666479723639, 1.6552466972373077, 1.6649204656528054, 1.6744785100304997, 1.6839080628666594, 1.6931953423720878, 1.7023285018037584, 1.7113004948903483, 1.7201015795249481, 1.7287225883850315, 1.7371548976991822, 1.7453894003009964, 1.7534176160217756, 1.7612312883871446, 1.7688223611558442, 1.7761829555326227, 1.7833053480047103, 1.7901819487457518, 1.7968052805293167, 1.8031679580887152, 1.8092626678597208, 1.815082148037373, 1.8206191688768882, 1.825866513166092, 1.8308169567922528, 1.8354632493245564, 1.8397980945299568, 1.843814130733933, 1.8475039109364901, 1.850859882585775, 1.853874366906807, 1.856539537675768, 1.858847387086751, 1.8607889410114862, 1.8623540221817798, 1.863529691079855, 1.8643095700710226, 1.864662954463445, 1.8645624838228574, 1.864004723427171, 1.8629931186304336, 1.8615682024185969, 1.8597912164720751, 1.857731726953495])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 684.4930356446343) // Theoretical value: 728.9541214572461, error: -6.10%
    testCurvePeak(curveMetrics, 1087.184315304135) // Theoretical value: 1095.0064670887089, error: -0.71%
    testCurvePeakPosition(curveMetrics, 0.5357142857142857) // Theoretical value: 0.5189873417721519, error: 3.22%
    testCurve(curveMetrics, [17.685917482438555, 29.699745053875127, 45.80267492947904, 66.12297513262874, 90.66031949583923, 119.2625400615973, 151.64967177006886, 187.40754551006893, 225.8637457704259, 266.1597998033341, 307.35967475946484, 348.5934303566225, 389.16197664729, 428.8453801598633, 467.44212137679426, 504.94666333768157, 541.3515232978345, 576.6621991282904, 610.8812139387466, 644.0082460538158, 676.0404103468279, 706.9725362607551, 736.7974387080266, 765.5061787831563, 793.0883119161524, 819.5321217029793, 844.8314360827073, 868.9664116873652, 891.919353435487, 913.6717396794271, 934.2200651391906, 953.5398819150092, 971.5759256684494, 988.3270671511563, 1003.813702993672, 1018.0474103629175, 1030.9880988956804, 1042.6230997656744, 1052.9350988145789, 1061.9116285612354, 1069.5475112372094, 1075.8313190316362, 1080.7348843363739, 1084.2562695186068, 1086.420623683169, 1087.184315304135, 1086.4936659129494, 1084.322111499373, 1080.7048376480416, 1075.6366767496272, 1069.1103579864346, 1061.1297063030763, 1051.6817145932196, 1040.7611017104207, 1028.3632271638983, 1014.4840929682367, 999.1203458717131, 982.2692801544696, 963.928841186516, 944.0976299269049, 922.7749085239051, 899.9606071836095, 875.6553324711748, 849.8603771924261, 822.5777320146533, 793.8100990133189, 763.5609072895867, 731.8343308401344, 698.6353088812606, 663.9695688245497, 627.8436521148329, 590.2649431865848, 551.2417017815839, 510.7833517973288, 468.9163668637712, 425.6950268305593, 381.35136335886585, 336.12765127104063, 290.89117978339897, 246.63767574788372, 204.35943616675445, 165.1013283101779, 129.5541088398686, 98.18867735737058, 71.35859942666981])
  }, 60000)

  test('CurveFidelity_03: Test with the dromedaryLeft', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.noNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.870586506158714) // Theoretical value: 10.870586506158714, error: 0%
    testTotalLinearDistanceSinceStart(rower, 43.13331321545182) // Theoretical value: 43.13331321545164, error: 4.1e-13%
    testTotalFlywheelWorkSinceStart(rower, 1573.2440275190265) // Theoretical value: 1575.72003995195, error: -0.16%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.03745052156726) // Theoretical value: 8.073597708951855, error: -0.45%
    testCycleDuration(rower, 2.930439751503851) // Theoretical value: 2.9353852828289133, error: -0.17%
    testCycleLinearDistance(rower, 11.287222149837842) // Theoretical value: 11.639699148683542, error: -3.03%
    testCycleLinearVelocity(rower, 3.9642663086086225) // Theoretical value: 3.9653054121283993, error: -0.026%
    testCyclePower(rower, 174.44016784708268) // Theoretical value: 174.57737526017073, error: -0.079%
    testDriveDuration(rower, 0.7858378349371655) // Theoretical value: 0.7325581395348837, error: 7.27%
    testDriveLinearDistance(rower, 3.151626963915761) // Theoretical value: 2.9494099495362787, error: 6.86%
    testDriveLength(rower, 1.2743347000511398) // Theoretical value: 1.1925698968828315, error: 6.86%
    testDriveFlywheelWork(rower, 524.6533355399963) // Theoretical value: 525.2400133173167, error: -0.11%
    testRecoveryDuration(rower, 2.1446019165666854) // Theoretical value: 2.2028271432940296, error: -2.64%
    testRecoveryDragFactor(rower, 120.00000000000087) // Theoretical value: 120, error: 7.2e-13%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 86) // Theoretical value: 80, error: 7.50%
    testCurveAverage(curveMetrics, 411.5529737751399) // Theoretical value: 443.107349143589, error: -7.12%
    testCurvePeak(curveMetrics, 616.5305650931576) // Theoretical value: 625.8419774650974, error: -1.49%
    testCurvePeakPosition(curveMetrics, 0.3764705882352941) // Theoretical value: 0.34177215189873417, error: 10.15%
    testCurve(curveMetrics, [14.603759018787152, 24.77365206026086, 38.49923977720372, 55.872663825657355, 76.87018417272026, 101.31567632800324, 128.89991493552387, 159.18643311431248, 191.50089107619817, 224.98808121533068, 258.78115244650047, 292.0174155779324, 323.9727351662812, 354.4128839242196, 383.1228444180066, 410.09795881737637, 435.328899290769, 458.8274324713086, 480.61526129534235, 500.7004787984627, 519.0989297873671, 535.8292608288651, 550.923189737067, 564.3922003265238, 576.2163808574767, 586.4414723947465, 595.1303286337111, 602.34005323116, 608.0574680168414, 612.3127971116487, 615.1265256482365, 616.522740684047, 616.5305650931576, 615.1703656114886, 612.4508917942935, 608.4016325877232, 603.0744352172875, 596.4512991548548, 588.5108761155401, 579.2510344778075, 568.7394775726625, 556.9978505104746, 544.1303742847268, 530.2905955180685, 516.2759300551488, 502.6251589895176, 489.76207843945275, 478.40830037247053, 469.2638284631472, 462.75124413997867, 459.0255494930747, 458.1036254378926, 459.8878730156102, 464.125481072948, 470.34619317517325, 478.0240494858724, 486.1248679267438, 494.0520923240905, 501.3087226263528, 507.1843879856406, 511.14998535910985, 512.9876011591847, 512.6848049051048, 510.2589598735656, 505.7065572399287, 499.0475671056663, 490.33508509953543, 479.57450765977006, 466.70699842313286, 451.69921250556104, 434.6082499331671, 415.4711498411698, 394.2835499483897, 371.0576827701282, 345.81314620874355, 318.5659942358024, 289.46383580146187, 258.7585003136323, 227.02006903762717, 195.035192957645, 163.753577404441, 134.03554208708363, 106.61295031135371, 81.96664235719447, 60.48467428567408, 42.42602190885234])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 86) // Theoretical value: 80, error: 7.50%
    testCurveAverage(curveMetrics, 1.6372386495920472) // Theoretical value: 1.6445290145035982, error: -0.44%
    testCurvePeak(curveMetrics, 1.8625301514846673) // Theoretical value: 1.8618260995937865, error: 0.038%
    testCurvePeakPosition(curveMetrics, 0.9411764705882353) // Theoretical value: 0.9620253164556962, error: -2.17%
    testCurve(curveMetrics, [1.384816760266745, 1.3828263243356098, 1.38095339678362, 1.3793497244077964, 1.3781730196181237, 1.3775799723060942, 1.3777131368216031, 1.3786887124367178, 1.3805636866800497, 1.3833348226923274, 1.3869697779912293, 1.3913853224227826, 1.3964913580800522, 1.4022428388063188, 1.40858028004616, 1.4154562884323951, 1.4228225571677828, 1.4306335750043335, 1.4388440580643653, 1.4474115204843272, 1.4562942745597312, 1.465451751235802, 1.4748433291930694, 1.484432708389486, 1.4941887069574866, 1.5040726422760644, 1.5140461079595962, 1.5240743284263456, 1.5341309290539158, 1.5441867356813324, 1.5542131152963605, 1.564186771816828, 1.5740821600972605, 1.583875287147458, 1.5935419577145065, 1.6030610820981364, 1.6124150463740137, 1.6215799780169067, 1.630531616663492, 1.639247801681249, 1.6477161188174272, 1.655916952053597, 1.6638282546569072, 1.6714373234510613, 1.6786646734928425, 1.6854909402936789, 1.6919268445038236, 1.6979738558128268, 1.7036622379324227, 1.7090583259589347, 1.7142686520846446, 1.7194085356052824, 1.724588748257051, 1.7299103924638812, 1.7354544825335745, 1.7412657335600057, 1.7473090018292754, 1.7535577203421298, 1.7599943127465376, 1.766554732885655, 1.773163917109458, 1.7797786584149156, 1.7863642206057335, 1.792885143915893, 1.7993054861961328, 1.8055933658801273, 1.8117195194842877, 1.8176529932040908, 1.823354487878906, 1.8287888071055518, 1.833929699246727, 1.8387507859905166, 1.843221847427549, 1.847314355205901, 1.850998936300129, 1.854244435705182, 1.8570159628053697, 1.8592803736908246, 1.860989310690027, 1.8620848375626071, 1.8625301514846673, 1.86231833338495, 1.861481850721116, 1.8601002770808113, 1.858270852598672, 1.8561039524569078])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 86) // Theoretical value: 80, error: 7.50%
    testCurveAverage(curveMetrics, 676.0408242883818) // Theoretical value: 727.9750563299232, error: -7.13%
    testCurvePeak(curveMetrics, 975.9661931138739) // Theoretical value: 989.7552243092523, error: -1.39%
    testCurvePeakPosition(curveMetrics, 0.4) // Theoretical value: 0.379746835443038, error: 5.33%
    testCurve(curveMetrics, [20.223530252113083, 34.25765821885983, 53.165655943916526, 77.06794344984993, 105.94041383991917, 139.5704465901039, 177.58710614185838, 219.46853850776515, 264.3791761866708, 311.23384743589645, 358.92163755703723, 406.3087459269692, 452.4251249132692, 496.972928463432, 539.6592834823971, 580.4757346813448, 619.3957776979281, 656.4139300264877, 691.5304129298557, 724.7196413249136, 755.9607993794266, 785.2319286450457, 812.5253912814809, 837.8022425246031, 860.9760090411556, 882.050574925032, 901.0547577965857, 918.0110121125695, 932.8397683268487, 945.5252993877426, 956.0377137291722, 964.3567155022429, 970.4697636678222, 974.3531394775032, 975.9661931138739, 975.3049794863483, 972.4062934278647, 967.1934845716848, 959.5855902567198, 949.5359848893353, 937.1212046042787, 922.34218291771, 905.3394909519667, 886.3474936239896, 866.65416555824, 847.170151840502, 828.6416079316974, 812.3247864363047, 799.4670641802619, 790.8688666452862, 786.8931100019065, 787.6672837696377, 793.1174512625888, 802.8954931153911, 816.2644092884569, 832.3668971873421, 849.4103577414669, 866.3488607460915, 882.3005007526125, 895.9689810417477, 906.3527102698013, 913.0043845745795, 915.84179193071, 914.8357087072916, 909.9205828471624, 901.0769764246087, 888.3496447628177, 871.7000393121593, 850.9723000993129, 826.0624640085621, 797.0409770900794, 763.9479033268346, 726.7520533461632, 685.4601839906952, 640.0997657909852, 590.6992222166258, 537.5389637381871, 481.1046011588076, 422.4819217911362, 363.17207559752813, 304.99597532924963, 249.6168473539659, 198.45807205641708, 152.4661741600012, 112.39690725399254, 78.7471069520442])
  }, 60000)

  test('CurveFidelity_04: Test with the dromedaryRight', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.noNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.87410565563565) // Theoretical value: 10.87410565563565, error: 0%
    testTotalLinearDistanceSinceStart(rower, 43.13331321545182) // Theoretical value: 43.13331321545164, error: 4.1e-13%
    testTotalFlywheelWorkSinceStart(rower, 1572.2732459868566) // Theoretical value: 1574.0746997527913, error: -0.11%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.029133577821147) // Theoretical value: 8.073597708951855, error: -0.55%
    testCycleDuration(rower, 2.9393262498848545) // Theoretical value: 2.9353852828289133, error: 0.13%
    testCycleLinearDistance(rower, 11.323868974999677) // Theoretical value: 11.635631712736465, error: -2.68%
    testCycleLinearVelocity(rower, 3.9647488610400092) // Theoretical value: 3.963919755543259, error: 0.021%
    testCyclePower(rower, 174.5038770689821) // Theoretical value: 174.39442357643793, error: 0.063%
    testDriveDuration(rower, 0.7968179685481154) // Theoretical value: 0.7325581395348837, error: 8.77%
    testDriveLinearDistance(rower, 3.18827378907758) // Theoretical value: 2.945342513589202, error: 8.25%
    testDriveLength(rower, 1.2891525454005721) // Theoretical value: 1.1909252622776132, error: 8.25%
    testDriveFlywheelWork(rower, 524.4668536528666) // Theoretical value: 524.6915665842638, error: -0.043%
    testRecoveryDuration(rower, 2.142508281336739) // Theoretical value: 2.2028271432940296, error: -2.74%
    testRecoveryDragFactor(rower, 120.00000000000163) // Theoretical value: 120, error: 1.4e-12%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 80, error: 8.75%
    testCurveAverage(curveMetrics, 406.74167391819907) // Theoretical value: 442.5849936783782, error: -8.10%
    testCurvePeak(curveMetrics, 621.3914904376841) // Theoretical value: 629.3128125136484, error: -1.26%
    testCurvePeakPosition(curveMetrics, 0.5813953488372093) // Theoretical value: 0.569620253164557, error: 2.07%
    testCurve(curveMetrics, [11.360219557927339, 20.921507254758748, 34.518400777973035, 52.36760405069883, 74.46283297174944, 100.60708576656877, 130.41120031614173, 163.3226274010766, 198.60618345944528, 235.25944807236988, 272.0759625408231, 307.7583910445407, 341.2951246643002, 371.9543673271206, 399.3089140086165, 423.16534347952035, 443.55766080618565, 460.60514049901235, 474.3855004159802, 484.86781020573153, 492.1105780279553, 496.14866927836954, 497.06732608989444, 495.0435315326115, 490.61227892702317, 484.53707394891694, 477.5322282627101, 470.40842650583886, 464.0789739717405, 459.32460940419304, 456.71434654619793, 456.7185087944543, 459.55477093857036, 465.29952357579117, 473.8734347953176, 484.9814933281177, 497.95094295159265, 511.98501532362855, 526.4973427991346, 540.9261537652088, 554.6022157018313, 567.0897730906249, 578.2591379831573, 588.0733905396212, 596.5651030287556, 603.7904970511336, 609.7709762249026, 614.5033506243892, 618.0088196073555, 620.2993320116767, 621.3914904376841, 621.3061560115458, 620.0545351868059, 617.6470425292351, 614.1037339183099, 609.4597613128418, 603.6934171451908, 596.7801790187661, 588.7393300853083, 579.6097043845103, 569.3991415733885, 558.1180538038896, 545.7830173544677, 532.3958144327007, 517.9632092059253, 502.49113859397664, 485.9846954851591, 468.4481117318632, 449.88474054232955, 430.29703793443866, 409.68654288371164, 388.0538558148443, 365.39861506574147, 341.71947094995693, 317.01466478499503, 291.29432023630847, 264.589070094315, 237.05631215864696, 208.8803955839722, 180.64621829478298, 152.99858746505373, 126.60178399357598, 102.09683681732332, 79.91382262706524, 60.35205023448064, 43.64078737255773, 29.892836566395786])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 80, error: 8.75%
    testCurveAverage(curveMetrics, 1.6337395149297038) // Theoretical value: 1.6438895059067662, error: -0.62%
    testCurvePeak(curveMetrics, 1.863627550865863) // Theoretical value: 1.862932559267558, error: 0.037%
    testCurvePeakPosition(curveMetrics, 0.9302325581395349) // Theoretical value: 0.9493670886075949, error: -2.02%
    testCurve(curveMetrics, [1.3862540589996954, 1.3841841324296913, 1.382159559744396, 1.380338235093489, 1.37891062779659, 1.3780718347336076, 1.3780061993299018, 1.3788712930750897, 1.380778072422598, 1.3837520177223372, 1.387750175963186, 1.3926732183840536, 1.3983900553540172, 1.404779481169805, 1.4117445939636877, 1.4192067033900033, 1.427072986114633, 1.4352491835392636, 1.4436567885656975, 1.452230732103946, 1.4609005062683658, 1.4695966828242901, 1.4782583494690653, 1.486821532143154, 1.4951927379238652, 1.5032728028418083, 1.511010791812829, 1.5183862832913486, 1.5253684745786609, 1.531971366231908, 1.5382735243803296, 1.544408511106804, 1.5505077273985923, 1.5567056537524002, 1.563126328746509, 1.569861496500436, 1.5769443779866645, 1.5843698543676314, 1.5921322313002146, 1.6002001369064602, 1.608508788236927, 1.616999467357602, 1.6256411293018063, 1.6344080886412375, 1.6432704970514667, 1.6521987177875572, 1.6611686473818004, 1.6701589849660712, 1.679147376001311, 1.6881117937526566, 1.6970341018339883, 1.7058942200193172, 1.7146727555645767, 1.7233512665098631, 1.7319124073425585, 1.74034134628702, 1.7486179373598203, 1.7567220083878607, 1.7646380206741699, 1.772353908092185, 1.7798543115408083, 1.7871249204519635, 1.794152176594468, 1.8009217128561652, 1.8074199558532436, 1.813633556085115, 1.8195493495993982, 1.8251543197459326, 1.830435558924695, 1.8353802302132984, 1.8399755287434518, 1.8442086426744722, 1.8480667135971336, 1.8515367961773648, 1.8546057628128556, 1.8572591782660206, 1.8594814434878302, 1.8612528523404182, 1.8625608792964818, 1.8633631271406215, 1.863627550865863, 1.8633458605705957, 1.862526569413489, 1.8612206935275333, 1.8595030394195777, 1.8574579632389263, 1.855178323169733])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 80, error: 8.75%
    testCurveAverage(curveMetrics, 667.9420034268596) // Theoretical value: 726.9307477712708, error: -8.11%
    testCurvePeak(curveMetrics, 1064.4228129988285) // Theoretical value: 1077.2191405614296, error: -1.19%
    testCurvePeakPosition(curveMetrics, 0.6162790697674418) // Theoretical value: 0.6075949367088608, error: 1.43%
    testCurve(curveMetrics, [15.748150473304499, 28.95921836854973, 47.70993762236383, 72.28500615141627, 102.67759176058763, 138.64379126953685, 179.70744249769697, 225.20088243294356, 274.2310631683417, 325.54073595838526, 377.5734648913805, 428.6068689406985, 477.26370827136697, 522.5138631526356, 563.7222006731754, 600.5590921084686, 632.9891555207048, 661.0831518351953, 684.8498480726653, 704.1399349887066, 718.9245925810579, 729.1384385591778, 734.793925040649, 736.0413820308752, 733.5599165879629, 728.3914052359569, 721.5563503433822, 714.2617023511322, 707.8914366113039, 703.6721494128792, 702.5515874966791, 705.3599521621629, 712.5432235031433, 724.3343990387323, 740.724042422103, 761.3537728910951, 785.2409400006724, 811.173624166707, 838.2533891644202, 865.5901053113722, 892.0825379320672, 916.983861031484, 940.0418381000287, 961.1519062126342, 980.3178333776227, 997.5818850401947, 1012.9324277882014, 1026.3182923370796, 1037.7278877893584, 1047.1346180258063, 1054.5225498621985, 1059.8825804025162, 1063.190618449073, 1064.4228129988285, 1063.573876168514, 1060.668021510957, 1055.6291378861251, 1048.376874651914, 1038.9118061347754, 1027.2735247340431, 1013.4475171170308, 997.4266825070808, 979.2177885348144, 958.8031820455924, 936.1770407165777, 911.3347905894522, 884.2731365852827, 854.9900947042353, 823.4850265062904, 789.7586765442104, 753.8132133615342, 715.6522747168893, 675.2810176974889, 632.7061744341073, 587.9372242064373, 541.0090498356453, 491.9984659900795, 441.22173717058223, 389.05245326668023, 336.60950222789415, 285.13238284343464, 235.90291014528248, 190.158071225338, 148.73726037238265, 112.2248208462198, 81.06092802717414, 55.45654241603301])
  }, 60000)

  test('CurveFidelity_05: Test with the camel', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.noNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.872345897019452) // Theoretical value: 10.872345897019452, error: 0%
    testTotalLinearDistanceSinceStart(rower, 43.13331321545171) // Theoretical value: 43.13331321545164, error: 1.5e-13%
    testTotalFlywheelWorkSinceStart(rower, 1572.3586150202118) // Theoretical value: 1572.324101045934, error: 0.0022%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.027947767700528) // Theoretical value: 8.073597708951855, error: -0.57%
    testCycleDuration(rower, 2.9388862126180397) // Theoretical value: 2.9353852828289133, error: 0.12%
    testCycleLinearDistance(rower, 11.323868974999662) // Theoretical value: 11.637665430710006, error: -2.70%
    testCycleLinearVelocity(rower, 3.9653424999651614) // Theoretical value: 3.96461258383583, error: 0.018%
    testCyclePower(rower, 174.5822738168378) // Theoretical value: 174.4858834326187, error: 0.055%
    testDriveDuration(rower, 0.8046753453175786) // Theoretical value: 0.7325581395348837, error: 9.84%
    testDriveLinearDistance(rower, 3.224920614239388) // Theoretical value: 2.947376231562741, error: 9.42%
    testDriveLength(rower, 1.3039703907500044) // Theoretical value: 1.1917475795802228, error: 9.42%
    testDriveFlywheelWork(rower, 524.4473357460058) // Theoretical value: 524.108033681978, error: 0.065%
    testRecoveryDuration(rower, 2.134210867300461) // Theoretical value: 2.2028271432940296, error: -3.11%
    testRecoveryDragFactor(rower, 120.00000000000112) // Theoretical value: 120, error: 9.4e-13%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 88) // Theoretical value: 80, error: 10.00%
    testCurveAverage(curveMetrics, 402.1238239029051) // Theoretical value: 442.2231646577722, error: -9.07%
    testCurvePeak(curveMetrics, 640.304304678717) // Theoretical value: 659.2467843566434, error: -2.87%
    testCurvePeakPosition(curveMetrics, 0.7126436781609196) // Theoretical value: 0.7215189873417721, error: -1.23%
    testCurve(curveMetrics, [13.240303466765246, 24.812308363315918, 41.422097953582735, 63.41324935872236, 90.79618137281221, 123.35223926222857, 160.61392396704542, 201.90214285507807, 246.32075988823328, 292.6287758751184, 339.3268798181715, 384.8355375931071, 427.7057095821514, 467.0371497112251, 502.3049593071743, 533.2220682543183, 559.7942065038853, 582.1625863650804, 600.4932907094211, 614.7686364837596, 625.0563687298564, 631.4201397297105, 633.9275974104929, 632.6698177288878, 627.7160807668304, 619.0820906497493, 606.8560404417872, 591.1592647414385, 571.9995800749798, 549.3019424006708, 523.0345065486215, 493.3545146754816, 460.34094778862794, 424.16496882351674, 385.2881757408678, 345.6512841774203, 306.9165213679955, 270.2454385073419, 237.47558854345937, 211.11858898340208, 192.47008537760993, 182.35255809792923, 181.19424081259731, 189.04973425849414, 205.58442283779883, 230.0490131446894, 261.2453471900149, 296.60111843637367, 334.2586621469575, 373.0677685839444, 411.37887589067526, 447.2231821565229, 480.1039243518413, 509.89837247193367, 536.5721851908316, 560.0910228477599, 580.4433674632502, 597.7388243646591, 612.0901474497159, 623.5024578886445, 631.9813426071104, 637.5767071274477, 640.304304678717, 640.2148448757808, 637.3530988316795, 631.7205351195132, 623.3580669363956, 612.3349887180559, 598.68729365131, 582.3415618086024, 563.2567139129033, 541.5098015259325, 517.1592616091756, 490.20695313378604, 460.6789159681596, 428.6033083195823, 393.9960488526065, 357.10707609887345, 318.24181615134415, 278.2514905957429, 238.19377035084923, 199.16716104050624, 162.2762301626425, 128.38728574101341, 98.07624633310047, 71.80644559163876, 49.87245200571834, 32.38500622290256])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 88) // Theoretical value: 80, error: 10.00%
    testCurveAverage(curveMetrics, 1.633352231641542) // Theoretical value: 1.6407103653124122, error: -0.45%
    testCurvePeak(curveMetrics, 1.861694337577402) // Theoretical value: 1.861060033457537, error: 0.034%
    testCurvePeakPosition(curveMetrics, 0.9425287356321839) // Theoretical value: 0.9746835443037974, error: -3.30%
    testCurve(curveMetrics, [1.3863461655970615, 1.3841885781036358, 1.3820727220366973, 1.3801866558540539, 1.3787713808140851, 1.3780742341553753, 1.3783311958597146, 1.3797454489982515, 1.3824648796574177, 1.3865293946585227, 1.3918905205572774, 1.398434947975763, 1.4059799220472853, 1.4143681418126328, 1.4234762320807013, 1.433200344308291, 1.4434280307143068, 1.454044413060177, 1.4649422620346653, 1.4760410495795109, 1.487256941055622, 1.498504634717123, 1.5097161132620833, 1.5208182669680308, 1.531743112922071, 1.5424196282618046, 1.5527894287358806, 1.5627993698155427, 1.572389460989325, 1.5814882147672562, 1.590032928119171, 1.5979856945444826, 1.6052914845853785, 1.6118916510090546, 1.6177415149478223, 1.622628899886608, 1.62646752914903, 1.6292735754685874, 1.6310567011806982, 1.6318399110791042, 1.6318081961408721, 1.6312481674584431, 1.630494447396557, 1.629896309188948, 1.6297887790514132, 1.6304593611383211, 1.6320979060379128, 1.6347184598440507, 1.638308907481498, 1.6428825350955, 1.6483276289874687, 1.6544285486207797, 1.6611173988936783, 1.66831869822266, 1.6759651688014565, 1.6840009317833942, 1.692366473291191, 1.7009938062102283, 1.7098166526280651, 1.7187841012309315, 1.7278452865262515, 1.736947098080753, 1.7460412833583245, 1.7550835008254881, 1.7640284984260823, 1.7728288493794406, 1.7814438851085828, 1.7898352249936933, 1.7979654052997156, 1.8057844163794634, 1.8132473120059893, 1.8203210177931324, 1.8269739947753256, 1.83316921398087, 1.8388722692717006, 1.8440461805950763, 1.8486544670550875, 1.8526513528942723, 1.8560016667058896, 1.858633233031575, 1.860474394034204, 1.8614967168016483, 1.861694337577402, 1.8611194303354985, 1.8598781327095562, 1.8580959193760922, 1.8559136080217982, 1.853475630239288])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 88) // Theoretical value: 80, error: 10.00%
    testCurveAverage(curveMetrics, 659.407704883277) // Theoretical value: 725.2532741058164, error: -9.08%
    testCurvePeak(curveMetrics, 1124.3090298992581) // Theoretical value: 1156.4669374353973, error: -2.78%
    testCurvePeakPosition(curveMetrics, 0.735632183908046) // Theoretical value: 0.7468354430379747, error: -1.50%
    testCurve(curveMetrics, [18.35564394249148, 34.34491383288721, 57.248351671178796, 87.52212056925424, 125.1871763640384, 169.98854265264626, 221.37918189321897, 278.5735627472888, 340.52979967601004, 405.7383994737924, 472.30586738919146, 538.1674649932415, 601.3456402174921, 660.5624655945338, 715.0191708300264, 764.214051814868, 808.0226490991812, 846.4902561968081, 879.6879996284991, 907.4237434440532, 929.6194229445013, 946.1860058387045, 957.0507084521402, 962.1758157614271, 961.499783585027, 954.884368123527, 942.3196443625211, 923.8633263985396, 899.4061114002177, 868.7145482554231, 831.6420879548702, 788.3734567903556, 738.9814034910468, 683.7079718971426, 623.2966771145143, 560.8637629892008, 499.18975616441907, 440.30375185093317, 387.3361500606397, 344.5117394738208, 314.0742628311173, 297.46227622860636, 295.4362035451746, 308.131464121071, 335.0591854888056, 375.08556700239154, 426.3779841109709, 484.8593235183316, 547.6189435982091, 612.906521413612, 678.0871671124069, 739.8988001647828, 797.5089820179779, 850.6729889882295, 899.2762929275185, 943.1938043591418, 982.3228947390435, 1016.7500379756685, 1046.561927019092, 1071.6661116974105, 1091.9659839962278, 1107.4370112489025, 1117.9977498810867, 1123.6305112250323, 1124.3090298992581, 1119.932389405291, 1110.4774165769486, 1095.9787323036921, 1076.4190425775673, 1051.5833173240521, 1021.3237224718982, 985.7216730586425, 944.8365221171733, 898.6322949642198, 847.1296836119967, 790.3642936971397, 728.3625557134255, 661.5949076626957, 590.657341192404, 517.1674675618204, 443.1534105562186, 370.7490163716076, 302.10873881719874, 238.94407210063574, 182.40986589316935, 133.4232635387254, 92.55896234282669, 60.0248198192976])
  }, 60000)

  test('CurveFidelity_06: Test with the alps', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.noNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.872345897019454) // Theoretical value: 10.872345897019454, error: 0%
    testTotalLinearDistanceSinceStart(rower, 43.133313215451736) // Theoretical value: 43.13331321545164, error: 2.1e-13%
    testTotalFlywheelWorkSinceStart(rower, 1572.674256857964) // Theoretical value: 1576.151429687442, error: -0.22%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.038637655846125) // Theoretical value: 8.073597708951855, error: -0.43%
    testCycleDuration(rower, 2.9388818203724707) // Theoretical value: 2.9353852828289133, error: 0.12%
    testCycleLinearDistance(rower, 11.287222149837826) // Theoretical value: 11.637665430710003, error: -3.01%
    testCycleLinearVelocity(rower, 3.965348426286485) // Theoretical value: 3.964612583835829, error: 0.019%
    testCyclePower(rower, 174.58305657308017) // Theoretical value: 174.48588343261864, error: 0.056%
    testDriveDuration(rower, 0.7859821564374059) // Theoretical value: 0.7325581395348837, error: 7.29%
    testDriveLinearDistance(rower, 3.1516269639157564) // Theoretical value: 2.9473762315627403, error: 6.93%
    testDriveLength(rower, 1.2743347000511398) // Theoretical value: 1.1917475795802224, error: 6.93%
    testDriveFlywheelWork(rower, 524.577584878059) // Theoretical value: 525.383809895814, error: -0.15%
    testRecoveryDuration(rower, 2.152899663935065) // Theoretical value: 2.2028271432940296, error: -2.27%
    testRecoveryDragFactor(rower, 120.00000000000036) // Theoretical value: 120, error: 3.0e-13%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 86) // Theoretical value: 80, error: 7.50%
    testCurveAverage(curveMetrics, 411.58552487579794) // Theoretical value: 443.24871408343733, error: -7.14%
    testCurvePeak(curveMetrics, 713.4678843361792) // Theoretical value: 729.2436996138313, error: -2.16%
    testCurvePeakPosition(curveMetrics, 0.47058823529411764) // Theoretical value: 0.45569620253164556, error: 3.27%
    testCurve(curveMetrics, [16.36312815889747, 27.3109551019857, 41.80425837035625, 59.84830901446868, 81.29744085860361, 105.84277888451987, 133.0371316514738, 162.2913756017342, 192.7879632727819, 223.5315894950601, 253.47241900759957, 281.6527221998905, 307.4506842462288, 330.50801851365844, 350.615865542298, 367.8603529573374, 382.42629236233796, 394.53028443972886, 404.59919301778564, 413.41645607371476, 421.9120042440563, 431.065688058555, 441.53722471637275, 453.7749671850378, 468.0379826914116, 484.4738126563525, 503.0927550076565, 523.6022093653575, 545.5478776787692, 568.4263616403143, 591.5637371447422, 614.0312455858999, 634.9426714487413, 653.5434073690136, 669.6177165689278, 683.1660138316922, 694.1904380814962, 702.6888259107337, 708.7049560650293, 712.2830110726844, 713.4678843361792, 712.3119563045041, 708.8363269565347, 703.0832273126059, 695.0952418056889, 684.9492525157095, 672.609040184439, 658.0489581096599, 641.3466923472101, 622.7762916008398, 602.6265231336407, 581.6030552965416, 560.4299678945094, 539.9206032804913, 520.6451139346169, 503.0438226860422, 487.4504697771838, 474.0883075761319, 462.9408030816773, 453.9008120032423, 446.76377799901167, 441.0655218521849, 436.3029758562881, 431.64475338707354, 426.41167441007826, 419.97417808550176, 412.05538045032836, 402.508057847832, 391.24142375148057, 378.196280345041, 363.4390021831951, 346.97560366052096, 328.80065939560023, 308.930664410568, 287.3719953725491, 264.13303119459914, 239.37614741563317, 213.30521257111556, 186.48897420924504, 159.63633858801478, 133.47803130405646, 108.77283624927826, 86.06889244030175, 65.76067643937681, 48.16104199227026, 33.467532676706874])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 86) // Theoretical value: 80, error: 7.50%
    testCurveAverage(curveMetrics, 1.638510960043205) // Theoretical value: 1.6459140073984475, error: -0.45%
    testCurvePeak(curveMetrics, 1.8632797463321695) // Theoretical value: 1.862621150460448, error: 0.035%
    testCurvePeakPosition(curveMetrics, 0.9294117647058824) // Theoretical value: 0.9620253164556962, error: -3.39%
    testCurve(curveMetrics, [1.3845595276557652, 1.3825723944174462, 1.380737263432745, 1.3792128613953463, 1.3781620109091395, 1.377740486249121, 1.3780833697399046, 1.3792905614306243, 1.3813922150791629, 1.3843589018216576, 1.3881201707284183, 1.3925587581794228, 1.3975739026944625, 1.4030890143252834, 1.4090355729618844, 1.4153308134809073, 1.4218909449120452, 1.428644478835748, 1.4355147308666092, 1.4424113072971467, 1.4492565616588429, 1.4560172028367915, 1.4627173453654332, 1.4694310097058265, 1.4762657681621998, 1.4833463144588388, 1.490797594137361, 1.498713025339265, 1.5071609765128502, 1.5161857051090992, 1.525776866284163, 1.535863253238534, 1.5463516379341722, 1.5571421377232142, 1.5681664369813866, 1.5793566916317892, 1.5906576391183678, 1.6020205143181472, 1.613397260363329, 1.6247436385817773, 1.636020002973089, 1.6471858342023236, 1.658200395570355, 1.66902821259156, 1.6796338434028066, 1.6899884564230467, 1.7000521499710595, 1.7097830480212313, 1.7191513825008946, 1.7281251801446955, 1.7366738309667265, 1.744732939976827, 1.7522658642901205, 1.7592456647747272, 1.765697508419011, 1.7716777830092554, 1.7772618565891285, 1.7825385222676964, 1.7876094628537822, 1.7925660293914523, 1.7974864428039907, 1.802414829589636, 1.807369857355774, 1.81232585091893, 1.817242783328086, 1.8220684690635542, 1.826767195702821, 1.831305671835874, 1.8356519490476055, 1.8397733808920764, 1.8436511232662085, 1.8472599984697764, 1.8505748284721155, 1.8535719743475885, 1.8562249926321193, 1.8585084278981967, 1.8603904744633346, 1.8618461625050575, 1.8628257116828912, 1.8632797463321695, 1.8631885222673457, 1.862544679651463, 1.8613870244822963, 1.859784884376555, 1.8578215292225746, 1.8555912188935828])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 86) // Theoretical value: 80, error: 7.50%
    testCurveAverage(curveMetrics, 676.5499920775426) // Theoretical value: 728.6866568779437, error: -7.15%
    testCurvePeak(curveMetrics, 1175.3926777539634) // Theoretical value: 1200.1994966375446, error: -2.07%
    testCurvePeakPosition(curveMetrics, 0.49411764705882355) // Theoretical value: 0.4810126582278481, error: 2.72%
    testCurve(curveMetrics, [22.655724994653834, 37.75937258917974, 57.72069730212111, 82.54355752551825, 112.04104457545999, 145.8238816463166, 183.33625868679437, 223.8469625690643, 266.3157916259885, 309.447945755831, 351.85017754777425, 392.2179650645334, 429.68505266808484, 463.73216992293163, 494.030226993919, 520.644092598482, 543.7684822062947, 563.6435125983159, 580.8081016737738, 596.3165708634403, 611.4587405933321, 627.6390573659341, 645.8441572171535, 666.7910082099384, 690.9484520470231, 718.6424444556225, 750.009468793351, 784.7294512722782, 822.2284720568466, 861.8399239262199, 902.5942650680531, 943.0680264356694, 981.8446399890602, 1017.6599784454994, 1050.0720287315075, 1078.9628154404986, 1104.2193233372582, 1125.7219142911288, 1143.4226345212317, 1157.2772911102177, 1167.2477302528794, 1173.3101639577237, 1175.3926777539634, 1173.4657421846641, 1167.5054925250924, 1157.5563299871435, 1143.4704448555262, 1125.1209533439298, 1102.5720528110824, 1076.235391112547, 1046.5657125726584, 1014.74200856704, 982.0223020667571, 949.8529806437597, 919.3017804448851, 891.2315645329081, 866.3271269114405, 845.0806712111513, 827.5573603299357, 813.6471763102081, 803.0518340891152, 794.9830374070698, 788.5608472372792, 782.2809449769197, 774.8935380485602, 765.2217077104748, 752.7292518195053, 737.1152892963768, 718.1830820575655, 695.7954493312035, 670.0547246137976, 640.9541530869838, 608.4702238625313, 572.6252215680088, 533.4270799930874, 490.8934645614598, 445.3331044657749, 397.141491467857, 347.39645610234925, 297.4471564696725, 248.69473590055944, 202.594267446693, 160.20751959994007, 122.30071202833045, 89.47462068303217, 62.102059752931325])
  }, 60000)

  test('CurveFidelity_07: Test with the artificialStroke', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.noNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.878538750838393) // Theoretical value: 10.878538750838393, error: 0%
    testTotalLinearDistanceSinceStart(rower, 43.27990051609889) // Theoretical value: 43.279900516098884, error: 1.6e-14%
    testTotalFlywheelWorkSinceStart(rower, 1591.1517130529253) // Theoretical value: 1594.8052726033193, error: -0.23%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.035683996336651) // Theoretical value: 8.073597708951855, error: -0.47%
    testCycleDuration(rower, 2.9377736101923944) // Theoretical value: 2.9353852828289133, error: 0.081%
    testCycleLinearDistance(rower, 11.360515800161409) // Theoretical value: 11.679372789786374, error: -2.73%
    testCycleLinearVelocity(rower, 3.9793186193990318) // Theoretical value: 3.9788210624707614, error: 0.013%
    testCyclePower(rower, 176.4347690542259) // Theoretical value: 176.36859538921746, error: 0.038%
    testDriveDuration(rower, 0.7776341439143106) // Theoretical value: 0.7325581395348837, error: 6.15%
    testDriveLinearDistance(rower, 3.151626963915746) // Theoretical value: 2.989083590639109, error: 5.44%
    testDriveLength(rower, 1.2743347000511398) // Theoretical value: 1.2086116106115072, error: 5.44%
    testDriveFlywheelWork(rower, 530.7956240148867) // Theoretical value: 531.6017575344398, error: -0.15%
    testRecoveryDuration(rower, 2.1601394662780837) // Theoretical value: 2.2028271432940296, error: -1.94%
    testRecoveryDragFactor(rower, 119.99999999999923) // Theoretical value: 120, error: -6.4e-13%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 86) // Theoretical value: 82, error: 4.88%
    testCurveAverage(curveMetrics, 416.4498261881937) // Theoretical value: 437.52226077669104, error: -4.82%
    testCurvePeak(curveMetrics, 739.8519940530588) // Theoretical value: 759.5927221482012, error: -2.60%
    testCurvePeakPosition(curveMetrics, 0.43529411764705883) // Theoretical value: 0.4444444444444444, error: -2.06%
    testCurve(curveMetrics, [12.464980745069225, 21.563636280497217, 34.01073810838196, 49.971436523693974, 69.47760267921245, 92.42351781674378, 118.5757633136106, 147.58559420696756, 178.89170650449472, 211.75758580883385, 245.37483710215523, 278.9568977987989, 311.77508451094275, 343.57960241812714, 374.16476412038736, 403.48481664539685, 431.525790357113, 458.29106356364997, 483.78742308710173, 508.02379792490257, 531.0110334797046, 552.7616689008106, 573.2897202878835, 592.6104720277752, 610.7402780744208, 627.6963745382993, 643.4996524552006, 658.1682341258298, 671.717773777875, 684.164099600938, 695.5289512389785, 705.7984376479571, 714.9095385690146, 722.8725945738263, 729.6182827059746, 734.8837134584926, 738.382917439734, 739.8519940530588, 739.1777259497121, 736.2718448248294, 731.1390641745699, 723.8350070457769, 714.4626313632873, 703.2012148262753, 690.2979851938123, 675.9399310357616, 660.4034570224607, 644.1131046469723, 627.4284351644053, 610.6122804176892, 593.7431374722407, 576.8914950151058, 560.0650937568447, 543.2656401042331, 526.4895125046879, 509.73317656176, 492.9932098310858, 476.26629296467706, 459.5492014843543, 442.8387981100824, 426.1320255925791, 409.42589999974064, 392.7175044014806, 376.0039829209995, 359.2825351140336, 342.5504106381391, 325.8049041761378, 309.04335059939547, 292.2631203324375, 275.461757049318, 258.63672091520067, 241.78506507584655, 224.90416212471257, 207.99189678763923, 191.0457893462986, 174.0640329666977, 157.06256721066376, 140.080019711582, 123.16686757401922, 106.52934723534928, 90.4051504425119, 75.11750577733997, 60.974875473217686, 48.19796659155896, 36.91059364475622, 27.216384540508766])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 86) // Theoretical value: 82, error: 4.88%
    testCurveAverage(curveMetrics, 1.6574274674111378) // Theoretical value: 1.6708618001094913, error: -0.80%
    testCurvePeak(curveMetrics, 1.868419356886459) // Theoretical value: 1.8679380400615606, error: 0.026%
    testCurvePeakPosition(curveMetrics, 0.9058823529411765) // Theoretical value: 0.9012345679012346, error: 0.52%
    testCurve(curveMetrics, [1.3851842431948256, 1.3831956280973396, 1.3812975459910444, 1.3796250205337284, 1.3783266770886629, 1.3775531855736445, 1.3774451840166713, 1.3781228836890762, 1.3796568606079493, 1.382063154382805, 1.38532126093127, 1.3893713257391467, 1.3941323214022645, 1.3995691060425608, 1.4056347185427163, 1.412288805223826, 1.4194925134334193, 1.4272089424839953, 1.4354017592926283, 1.4440352366272298, 1.4530743891284508, 1.462485087507974, 1.47223415198694, 1.482289426315296, 1.4926198339021461, 1.503195417702925, 1.513987051736525, 1.5249671163726746, 1.5361093787302313, 1.547388884818474, 1.5587811268890337, 1.570265924607159, 1.5818275025886592, 1.5934402192730317, 1.6050833432786722, 1.6167523481759425, 1.628432762728375, 1.6401020138333906, 1.6517154512684367, 1.6632231035675105, 1.674564623576856, 1.6856795504623592, 1.696510987148429, 1.7070126669166958, 1.7171510074165028, 1.7268938124849043, 1.7362293765949641, 1.7451725708631296, 1.753746344121627, 1.7619694467551223, 1.7698470824157102, 1.7773884536864553, 1.7846000422778583, 1.791487525883779, 1.7980557596298636, 1.8043092936337617, 1.810252391536603, 1.8158890445568947, 1.8212229843415175, 1.826257694712934, 1.8309964224061983, 1.8354421868747095, 1.839597789237188, 1.8434658204295389, 1.8470486686190808, 1.8503485259312762, 1.8533673945341518, 1.8561070921203293, 1.8585692568221654, 1.8607553389912415, 1.862666630206169, 1.8643042930474163, 1.865669290883004, 1.8667623777465332, 1.8675841873090393, 1.8681351363953624, 1.8684139262525081, 1.868419356886459, 1.8681521780327828, 1.8676035449615631, 1.8667657441062198, 1.8656334311189762, 1.8642104373367723, 1.8625188844124827, 1.8605967538285337, 1.8584859625455115])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 86) // Theoretical value: 82, error: 4.88%
    testCurveAverage(curveMetrics, 687.6567539216943) // Theoretical value: 722.5511096004805, error: -4.83%
    testCurvePeak(curveMetrics, 1224.5843428189291) // Theoretical value: 1271.7998815344654, error: -3.71%
    testCurvePeakPosition(curveMetrics, 0.4588235294117647) // Theoretical value: 0.4444444444444444, error: 3.24%
    testCurve(curveMetrics, [17.266294919796785, 29.826727429064928, 46.9789490864521, 68.94184414010121, 95.76283323292526, 127.3183113903779, 163.3316141174336, 203.39108467947193, 246.80917018478985, 292.6623570074444, 339.92297873516264, 387.5747149187968, 434.65572232462785, 480.8633970107967, 525.9389829029625, 569.837089626082, 612.5476287653611, 654.0771041785423, 694.4293182228729, 733.6042652487506, 771.598533093989, 808.4056977134558, 844.0167051908621, 878.4202366104877, 911.6030524167926, 943.5503139147105, 974.2501416141278, 1003.6849140829621, 1031.8319721599855, 1058.667923114331, 1084.1774023962428, 1108.2912362795578, 1130.863569971435, 1151.8542656041832, 1171.0981525229492, 1188.1249693702744, 1202.4069341978236, 1213.4327453850715, 1220.9112711846055, 1224.5843428189291, 1224.3396117818234, 1220.153869285844, 1212.0937040147946, 1200.3733810996605, 1185.345880693137, 1167.2764845171296, 1146.611882487266, 1124.0885227633887, 1100.350324367529, 1075.8801819094394, 1050.8345595595954, 1025.3602822697662, 999.4921899968177, 973.2536174879998, 946.6575003437731, 919.7163077438427, 892.4421371080294, 864.8467436862815, 836.941568179097, 808.7377625659656, 780.2462143327189, 751.4775692586701, 722.4422528917094, 693.1504908602345, 663.6123281404639, 633.8376473814341, 603.8361863793775, 573.6175548201674, 543.1912503527855, 512.5669351174267, 481.75398939469017, 450.76093481564965, 419.5967886678486, 388.27144779930495, 356.79409523512095, 325.1751359677687, 293.45788786937476, 261.72822034215653, 230.09445191987933, 198.9545865391796, 168.76523793685047, 140.14173004047828, 113.66999927248237, 89.7696229670605, 68.67573071731752, 50.58126861977621])
  }, 60000)

  test('CurveFidelity_08: Test with the cleanSimulatorDrive', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.noNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.872345897019454) // Theoretical value: 10.872345897019454, error: 0%
    testTotalLinearDistanceSinceStart(rower, 43.13331321545183) // Theoretical value: 43.13331321545164, error: 4.3e-13%
    testTotalFlywheelWorkSinceStart(rower, 1572.2810831862855) // Theoretical value: 1576.501619987966, error: -0.27%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.038637655846125) // Theoretical value: 8.073597708951855, error: -0.43%
    testCycleDuration(rower, 2.930888560531118) // Theoretical value: 2.9353852828289133, error: -0.15%
    testCycleLinearDistance(rower, 11.287222149837845) // Theoretical value: 11.637665430710003, error: -3.01%
    testCycleLinearVelocity(rower, 3.9636592577197733) // Theoretical value: 3.964612583835829, error: -0.024%
    testCyclePower(rower, 174.3600436809221) // Theoretical value: 174.48588343261864, error: -0.072%
    testDriveDuration(rower, 0.7779888965960531) // Theoretical value: 0.7325581395348837, error: 6.20%
    testDriveLinearDistance(rower, 3.1149801387539497) // Theoretical value: 2.9473762315627403, error: 5.69%
    testDriveLength(rower, 1.2595168547017075) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveFlywheelWork(rower, 524.6132475873749) // Theoretical value: 525.5005399959887, error: -0.17%
    testRecoveryDuration(rower, 2.152899663935065) // Theoretical value: 2.2028271432940296, error: -2.27%
    testRecoveryDragFactor(rower, 120.00000000000101) // Theoretical value: 120, error: 8.4e-13%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 416.35754785359757) // Theoretical value: 443.3153946513404, error: -6.08%
    testCurvePeak(curveMetrics, 653.9208349268705) // Theoretical value: 659.2587883639692, error: -0.81%
    testCurvePeakPosition(curveMetrics, 0.47619047619047616) // Theoretical value: 0.45569620253164556, error: 4.50%
    testCurve(curveMetrics, [12.772265540780976, 21.47846231413541, 33.167936183899535, 47.93853630423571, 65.78707596252424, 86.58910807448987, 110.1143003186708, 136.02192333731375, 163.77568378459347, 192.70267649388228, 222.07787063866562, 251.23573465589573, 279.64518373211274, 307.12436732567994, 333.51401237696535, 358.8000196042357, 382.97194033508913, 406.0327424365521, 427.9873128372624, 448.8421899383632, 468.60539985742514, 487.2862944031014, 504.8953926197759, 521.4442274554472, 536.9451988200735, 551.4114340094505, 564.8612553209674, 577.3044998178281, 588.7533626291657, 599.2201450389668, 608.7278381636969, 617.2852163359063, 624.8804634903607, 631.5390015553651, 637.2997717714481, 642.1947378197071, 646.2212914293451, 649.3943406791444, 651.725702424702, 653.2286222285766, 653.9208349268705, 653.8153297469358, 652.9146900822554, 651.236075167997, 648.8113267356177, 645.6316346946692, 641.6824088299359, 636.9640820502293, 631.5108543910563, 625.3332300565023, 618.4395143382692, 610.8434588697392, 602.5484710814989, 593.5614494804388, 583.8888020809728, 573.5364473260718, 562.5098150838338, 550.8138475856099, 538.4530001890979, 525.4312418587647, 511.7520552561332, 497.41843634469274, 482.43289341918245, 466.79744546284866, 450.5136197433654, 433.5824485721073, 416.0044651237632, 397.77969822667313, 378.90766603636325, 359.38736848897224, 339.21727842395796, 318.3953312712571, 296.9189131687938, 274.78498522562734, 251.99868535809225, 228.5790036482163, 204.63927416036236, 180.29604989810545, 156.00201585337047, 132.27643368765513, 109.63461283028182, 88.62154489950612, 69.59407056456412, 52.79553773978419, 38.41168150995149])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 1.6364092292291597) // Theoretical value: 1.6463912676373447, error: -0.61%
    testCurvePeak(curveMetrics, 1.864662954463445) // Theoretical value: 1.8639904637936553, error: 0.036%
    testCurvePeakPosition(curveMetrics, 0.9285714285714286) // Theoretical value: 0.9367088607594937, error: -0.87%
    testCurve(curveMetrics, [1.384712635825541, 1.382768683320925, 1.3809323159429105, 1.3793282029511256, 1.378087081229816, 1.3773388214023352, 1.3772023373094564, 1.3777745595121944, 1.3791042757451952, 1.3811940998742893, 1.3840175694928107, 1.3875153183685132, 1.391627674231963, 1.3963248305371625, 1.4015666629576338, 1.4073206124532793, 1.4135540134459146, 1.4202357072678722, 1.4273348662814864, 1.4348211030301175, 1.4426645756803391, 1.4508360780529588, 1.4593071148559484, 1.4680499629244859, 1.4770377194152184, 1.4862443379963235, 1.4956441570818204, 1.5052133007131814, 1.5149286782031925, 1.524768062695909, 1.5347089562346639, 1.5447314412858453, 1.5548188532596632, 1.564950168900238, 1.5751044444962785, 1.5852627721915857, 1.595410291442562, 1.605531546017612, 1.6156108235369635, 1.6256354856870512, 1.6355917323796838, 1.6454666479723639, 1.6552466972373077, 1.6649204656528054, 1.6744785100304997, 1.6839080628666594, 1.6931953423720878, 1.7023285018037584, 1.7113004948903483, 1.7201015795249481, 1.7287225883850315, 1.7371548976991822, 1.7453894003009964, 1.7534176160217756, 1.7612312883871446, 1.7688223611558442, 1.7761829555326227, 1.7833053480047103, 1.7901819487457518, 1.7968052805293167, 1.8031679580887152, 1.8092626678597208, 1.815082148037373, 1.8206191688768882, 1.825866513166092, 1.8308169567922528, 1.8354632493245564, 1.8397980945299568, 1.843814130733933, 1.8475039109364901, 1.850859882585775, 1.853874366906807, 1.856539537675768, 1.858847387086751, 1.8607889410114862, 1.8623540221817798, 1.863529691079855, 1.8643095700710226, 1.864662954463445, 1.8645624838228574, 1.864004723427171, 1.8629931186304336, 1.8615682024185969, 1.8597912164720751, 1.857731726953495])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 684.4930356446343) // Theoretical value: 728.9541214572461, error: -6.10%
    testCurvePeak(curveMetrics, 1087.184315304135) // Theoretical value: 1095.0064670887089, error: -0.71%
    testCurvePeakPosition(curveMetrics, 0.5357142857142857) // Theoretical value: 0.5189873417721519, error: 3.22%
    testCurve(curveMetrics, [17.685917482438555, 29.699745053875127, 45.80267492947904, 66.12297513262874, 90.66031949583923, 119.2625400615973, 151.64967177006886, 187.40754551006893, 225.8637457704259, 266.1597998033341, 307.35967475946484, 348.5934303566225, 389.16197664729, 428.8453801598633, 467.44212137679426, 504.94666333768157, 541.3515232978345, 576.6621991282904, 610.8812139387466, 644.0082460538158, 676.0404103468279, 706.9725362607551, 736.7974387080266, 765.5061787831563, 793.0883119161524, 819.5321217029793, 844.8314360827073, 868.9664116873652, 891.919353435487, 913.6717396794271, 934.2200651391906, 953.5398819150092, 971.5759256684494, 988.3270671511563, 1003.813702993672, 1018.0474103629175, 1030.9880988956804, 1042.6230997656744, 1052.9350988145789, 1061.9116285612354, 1069.5475112372094, 1075.8313190316362, 1080.7348843363739, 1084.2562695186068, 1086.420623683169, 1087.184315304135, 1086.4936659129494, 1084.322111499373, 1080.7048376480416, 1075.6366767496272, 1069.1103579864346, 1061.1297063030763, 1051.6817145932196, 1040.7611017104207, 1028.3632271638983, 1014.4840929682367, 999.1203458717131, 982.2692801544696, 963.928841186516, 944.0976299269049, 922.7749085239051, 899.9606071836095, 875.6553324711748, 849.8603771924261, 822.5777320146533, 793.8100990133189, 763.5609072895867, 731.8343308401344, 698.6353088812606, 663.9695688245497, 627.8436521148329, 590.2649431865848, 551.2417017815839, 510.7833517973288, 468.9163668637712, 425.6950268305593, 381.35136335886585, 336.12765127104063, 290.89117978339897, 246.63767574788372, 204.35943616675445, 165.1013283101779, 129.5541088398686, 98.18867735737058, 71.35859942666981])
  }, 60000)
})

describe('Test of Curve fidelity with random noisy data', () => {
  test('Noisy_CurveFidelity_01: Test with the Pyramid', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.randomNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.872389746206043) // Theoretical value: 10.872345897019454, error: 0.00040%
    testTotalLinearDistanceSinceStart(rower, 43.13397096355018) // Theoretical value: 43.13331321545164, error: 0.0015%
    testTotalFlywheelWorkSinceStart(rower, 1576.97553723164) // Theoretical value: 1578.3440909192273, error: -0.087%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.028020616230497) // Theoretical value: 8.073597708951855, error: -0.56%
    testCycleDuration(rower, 2.9708908041268183) // Theoretical value: 2.9353852828289133, error: 1.21%
    testCycleLinearDistance(rower, 11.323825792146906) // Theoretical value: 11.637665430710003, error: -2.70%
    testCycleLinearVelocity(rower, 3.97195100072497) // Theoretical value: 3.964612583835829, error: 0.19%
    testCyclePower(rower, 175.45658738628833) // Theoretical value: 174.48588343261864, error: 0.56%
    testDriveDuration(rower, 0.8206092416743456) // Theoretical value: 0.7325581395348837, error: 12.02%
    testDriveLinearDistance(rower, 3.2982016870330795) // Theoretical value: 2.9473762315627394, error: 11.90%
    testDriveLength(rower, 1.3336060814488675) // Theoretical value: 1.191747579580222, error: 11.90%
    testDriveFlywheelWork(rower, 525.7928548555578) // Theoretical value: 526.1146969730758, error: -0.061%
    testRecoveryDuration(rower, 2.1502815624524727) // Theoretical value: 2.2028271432940296, error: -2.39%
    testRecoveryDragFactor(rower, 119.99862716817626) // Theoretical value: 120, error: -0.0011%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 394.3820427400834) // Theoretical value: 443.83200446254267, error: -11.14%
    testCurvePeak(curveMetrics, 810.5882786163446) // Theoretical value: 874.6564215333194, error: -7.32%
    testCurvePeakPosition(curveMetrics, 0.4606741573033708) // Theoretical value: 0.4430379746835443, error: 3.98%
    testCurve(curveMetrics, [14.844744325438453, 19.079195368161034, 24.412549828065046, 30.87345450849334, 38.558252413719934, 48.151255877244886, 60.20549286313633, 75.6974333781556, 95.01642050878485, 117.14239372395426, 140.77274658874865, 165.4919217198291, 189.90372118063297, 214.06249957785195, 237.84851879705576, 262.5208670149056, 288.624406949419, 315.46258573611584, 342.2561667400907, 368.04163557363177, 392.36583090401473, 416.23243563778084, 439.723889891851, 463.32702307014546, 487.7123660934518, 513.3546269178058, 540.1851944656287, 566.2909539896634, 591.3583397603472, 615.836840023183, 639.4771047170154, 662.6740364574367, 685.2083995162951, 707.4987208877045, 730.059569969339, 751.602204746847, 770.8969620415857, 786.9169528188565, 798.7473541791134, 806.5448526417936, 810.5518375160066, 810.5882786163446, 807.2695503700268, 800.3498971810569, 790.5706043381356, 777.6389973184398, 761.2522292971599, 742.1728086703317, 722.026966585707, 701.3386387004842, 681.8318433315436, 664.2658996197086, 647.0656702484463, 630.2392604349609, 613.1459928018868, 596.1304467358982, 577.5314151963008, 557.1359017855402, 535.6257399307897, 514.1425117843892, 492.0788178456635, 469.687463144981, 446.4247757821995, 422.95330858467196, 401.02570763832125, 380.3074380779921, 359.9346711406234, 339.68912160039395, 320.13510175757705, 301.8286494037401, 284.36577288286225, 266.7781769640908, 249.19531163159445, 231.802087568715, 214.388995759842, 196.77223755070852, 177.90716874000245, 157.6870010143714, 137.80462335102817, 118.04815769099922, 99.2405632034794, 80.71802710479136, 63.286583842340136, 47.614311286262975, 33.34582698208958, 21.001840927833026, 11.882084739688533, 6.098042893118663, 3.2412957241258455, 3.2862699069568357])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 1.645652915167457) // Theoretical value: 1.6488961406132698, error: -0.20%
    testCurvePeak(curveMetrics, 1.8672000331122132) // Theoretical value: 1.8665813944474998, error: 0.033%
    testCurvePeakPosition(curveMetrics, 0.8764044943820225) // Theoretical value: 0.9113924050632911, error: -3.84%
    testCurve(curveMetrics, [1.3870978898775974, 1.3856263790559649, 1.3840073977432064, 1.3823541441903835, 1.380787807995753, 1.3794493159962509, 1.3783590387831872, 1.3776023501443546, 1.3771571175353512, 1.3772571813229393, 1.3779121375110832, 1.3792599273295871, 1.3812777461025043, 1.3839085458288363, 1.3871509178681267, 1.3909033543771354, 1.3951388691239677, 1.3998934542227832, 1.4050878651885568, 1.410711794621419, 1.4167390527585113, 1.4232614008381577, 1.4304376705715356, 1.4381428381035015, 1.4463551054044395, 1.4549433477364975, 1.4638429522670942, 1.4730585230684252, 1.4826042900726515, 1.4925894355251665, 1.5030909864411832, 1.5141012335374362, 1.5256657447935054, 1.5375964513899647, 1.5498140309656805, 1.5623617643224295, 1.575104571759053, 1.5879810871563902, 1.6010050025983216, 1.6142891187626351, 1.6277279289937436, 1.6412379327758901, 1.6546277567626453, 1.6677551661994368, 1.6804844278364903, 1.6925933930857278, 1.704091407091519, 1.7150397085912017, 1.7253942705321226, 1.7352028012968874, 1.744570619069044, 1.7535376355842882, 1.7622297373382583, 1.7706517805190765, 1.778780697090712, 1.786567391263638, 1.7941098922236078, 1.8014061722267778, 1.8083645425040222, 1.814954645729796, 1.821090003596636, 1.8267370687671771, 1.831852558077236, 1.8364222882766275, 1.8405060188330846, 1.8441735156575167, 1.8475711834292323, 1.850631224260188, 1.8535223816470294, 1.8561811313035563, 1.858615233292514, 1.8607667348289771, 1.862615063263369, 1.8641118366062743, 1.8653085598787198, 1.8661858998883991, 1.8667588857961077, 1.8671014499928418, 1.8672000331122132, 1.8670202806459486, 1.8665070563979833, 1.8655970746153585, 1.8642393578925727, 1.8624618066795495, 1.8603428983159622, 1.8578997119263052, 1.8552012597479868, 1.852343486694369, 1.8495668710764162, 1.8469757409645504])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 649.2248818747922) // Theoretical value: 730.6449642924404, error: -11.14%
    testCurvePeak(curveMetrics, 1335.7306052315469) // Theoretical value: 1424.0999332700853, error: -6.21%
    testCurvePeakPosition(curveMetrics, 0.47191011235955055) // Theoretical value: 0.4430379746835443, error: 6.52%
    testCurve(curveMetrics, [20.591113529588117, 26.436636393286314, 33.78714955981667, 42.678047785289046, 53.2407648304873, 66.42221698422591, 82.98478527230063, 104.28096212164287, 130.85253978640498, 161.3352029936752, 193.9724761554087, 228.2563759249252, 262.30978396886314, 296.2429225072709, 329.93179116291026, 365.141154525026, 402.6711287129882, 441.6140088241821, 480.89998667245277, 519.2006762154804, 555.8799956097602, 592.4075594201063, 628.9976167515538, 666.3304399281456, 705.405270668143, 746.9018994638132, 790.7462898375403, 834.1797163110231, 876.7504114989314, 919.191561425805, 961.1922721356505, 1003.3555760334369, 1045.398983186794, 1087.8475225998736, 1131.4565649792523, 1174.2745466769115, 1214.2433292668668, 1249.6092382390816, 1278.7985098529339, 1301.9965794136604, 1319.3578638220026, 1330.3682307286567, 1335.7306052315469, 1334.7876757908955, 1328.54158969552, 1316.226629067001, 1297.243382574553, 1272.8558375062794, 1245.7811913166672, 1216.964770530826, 1189.5038010218984, 1164.8152550184138, 1140.2783661225235, 1115.9342686421894, 1090.652256494517, 1065.0272170777807, 1036.154825073583, 1003.6280522456041, 968.6065961433209, 933.1453403302635, 896.1198161603877, 857.9954996621542, 817.7843675056786, 776.7208827852337, 738.0902286151272, 701.352905110994, 665.0049263164931, 628.6392949752048, 593.3775762585183, 560.2486439100587, 528.526557307087, 496.41195727309827, 464.1549411396172, 432.1050151868858, 399.9016289346359, 367.2135752066228, 332.10978809222706, 294.41762823895556, 257.3087972840559, 220.39830450198656, 185.23321150020433, 150.58731523542198, 117.98134042545864, 88.67983622201581, 62.034672414603136, 39.019314209743065, 22.043658577502494, 11.295670034651243, 5.9949931907048075, 6.069660796411107])
  }, 60000)

  test('Noisy_CurveFidelity_02: Test with the Parabola', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.randomNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.872385777416529) // Theoretical value: 10.872345897019454, error: 0.00037%
    testTotalLinearDistanceSinceStart(rower, 43.13350949403061) // Theoretical value: 43.13331321545164, error: 0.00046%
    testTotalFlywheelWorkSinceStart(rower, 1573.8413249130238) // Theoretical value: 1576.501619987966, error: -0.17%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.028018276034857) // Theoretical value: 8.073597708951855, error: -0.56%
    testCycleDuration(rower, 2.962920230075351) // Theoretical value: 2.9353852828289133, error: 0.94%
    testCycleLinearDistance(rower, 11.32365796876845) // Theoretical value: 11.637665430710003, error: -2.70%
    testCycleLinearVelocity(rower, 3.9702087004867748) // Theoretical value: 3.964612583835829, error: 0.14%
    testCyclePower(rower, 175.22579603554416) // Theoretical value: 174.48588343261864, error: 0.42%
    testDriveDuration(rower, 0.820608140370565) // Theoretical value: 0.7325581395348837, error: 12.02%
    testDriveLinearDistance(rower, 3.2981528064374124) // Theoretical value: 2.9473762315627403, error: 11.90%
    testDriveLength(rower, 1.3336060814488675) // Theoretical value: 1.1917475795802224, error: 11.90%
    testDriveFlywheelWork(rower, 523.7397532661985) // Theoretical value: 525.5005399959887, error: -0.34%
    testRecoveryDuration(rower, 2.1423120897047863) // Theoretical value: 2.2028271432940296, error: -2.75%
    testRecoveryDragFactor(rower, 119.99329197221034) // Theoretical value: 120, error: -0.0056%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 392.8575558104469) // Theoretical value: 443.3153946513404, error: -11.38%
    testCurvePeak(curveMetrics, 652.0401207322536) // Theoretical value: 659.2587883639692, error: -1.09%
    testCurvePeakPosition(curveMetrics, 0.47191011235955055) // Theoretical value: 0.45569620253164556, error: 3.56%
    testCurve(curveMetrics, [17.29490291400242, 23.14176942659936, 31.32505971228809, 41.21904386330869, 53.25091981930267, 67.58076501966158, 84.89704348836472, 106.10750167853823, 131.5261843556047, 159.51319850382652, 188.9543347170664, 218.94384261673, 247.9081630772818, 275.74062883107905, 301.64471152211996, 327.6185558868591, 353.86023417594106, 380.12690372502215, 404.9168824587027, 427.42731938450726, 447.43370850123546, 465.9600297651347, 483.1082729129504, 499.6749030482275, 516.1009878774593, 532.6888926709424, 549.2816661701511, 564.1526292672448, 577.1028953587082, 588.6300569830571, 598.3788020677783, 607.0497836387285, 614.5136138517204, 621.3231626061536, 628.3578620024015, 634.8700102697524, 640.2894479862044, 644.3361100049116, 647.1629234350479, 649.2567353335553, 650.7299638380873, 651.4438067783474, 652.0401207322536, 651.9209818478137, 651.315920762679, 649.9748538265837, 646.6096819638323, 641.3950961884141, 635.4258243261388, 629.2650936832135, 622.9703189780975, 617.6942148230028, 612.2141205762748, 606.4924302255536, 600.3087985782911, 593.5418494989418, 584.3605451328817, 572.7790547231782, 559.5722748788542, 545.5325371297035, 530.3750122445019, 513.9691797309299, 496.3525340795659, 477.52250477739796, 459.422302719303, 441.83839159218286, 423.8557287322201, 405.30003687259625, 386.99277341037265, 369.25007477184505, 351.6500656317839, 333.4216204546505, 314.52719351106987, 295.209540772184, 275.1634433842918, 254.4314798585119, 231.6546795237205, 207.04406485193815, 182.23273957950258, 157.56512503275394, 133.48030467632938, 109.69586066635965, 87.27481350086278, 66.94290640717063, 48.348736489929365, 32.17899487991838, 19.86638547076966, 11.393664824374339, 6.673609705430674, 5.2883073674248315])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 1.64342518362895) // Theoretical value: 1.6463912676373447, error: -0.18%
    testCurvePeak(curveMetrics, 1.8650670398306917) // Theoretical value: 1.8639904637936553, error: 0.058%
    testCurvePeakPosition(curveMetrics, 0.898876404494382) // Theoretical value: 0.9367088607594937, error: -4.04%
    testCurve(curveMetrics, [1.3869639272458991, 1.385465754328615, 1.3837667713643547, 1.3821010388993342, 1.380573122271013, 1.3794410761915283, 1.3787134743589728, 1.3784874461898358, 1.3787504824193089, 1.3797520585308933, 1.3815151538005388, 1.3841292008288537, 1.3875184551752673, 1.3916333549969702, 1.3963624051511438, 1.4016370248711014, 1.4073883193184065, 1.4136403920680298, 1.4203209082482093, 1.4273697893886825, 1.4346853578271086, 1.4423828559119523, 1.4505682770091861, 1.4591131744134382, 1.4679531656023057, 1.4770240691433756, 1.486235705315157, 1.4955345063113428, 1.5049043678500234, 1.5144561404817853, 1.5243151448910495, 1.5344025237909755, 1.5446632768919537, 1.5550167156247445, 1.565310075961551, 1.5755431724811544, 1.5856287347971305, 1.595581759938166, 1.605395940180011, 1.6152276817834499, 1.6251080707940395, 1.635076827209287, 1.6451433536825282, 1.655163659490348, 1.66506583963876, 1.6747327418680895, 1.6841819064649437, 1.6934445555645987, 1.7024795581668668, 1.7112764767251656, 1.7199089759749975, 1.7282992068168468, 1.7366073140310274, 1.744844288600482, 1.7529885284161413, 1.7609346523297784, 1.7688104394417645, 1.7765696774260822, 1.784166579026897, 1.79151602256133, 1.798514730172014, 1.805074818254796, 1.811224470879405, 1.8168688727509885, 1.8220669951046673, 1.8268762443430544, 1.8314442023199815, 1.835702407822191, 1.8398232405449426, 1.8437065380183875, 1.8473646608415308, 1.850749317685331, 1.8537787277361986, 1.8564137677659396, 1.8587309059336836, 1.8606564763047384, 1.8622359881266974, 1.8635039071743882, 1.8644349807897596, 1.8649600742305312, 1.8650670398306917, 1.8646658362742565, 1.863713010025459, 1.862223622054734, 1.8602882405977224, 1.857937904009115, 1.855297995642774, 1.8524487200889383, 1.8496593470100775, 1.8470420081896635])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 645.983938560381) // Theoretical value: 728.9541214572461, error: -11.38%
    testCurvePeak(curveMetrics, 1089.008326908538) // Theoretical value: 1095.0064670887089, error: -0.55%
    testCurvePeakPosition(curveMetrics, 0.5168539325842697) // Theoretical value: 0.5189873417721519, error: -0.41%
    testCurve(curveMetrics, [23.987406466941344, 32.06212903512236, 43.34657674086851, 56.96888334591617, 73.51678863873805, 93.22368322856876, 117.04869779064815, 146.26785901043186, 181.34179013106092, 220.08866399850166, 261.04327678792646, 303.0465659074928, 343.9771514583283, 383.72985640916886, 421.2053348821504, 459.2022979658239, 498.01876025049546, 537.3627452174466, 575.111914258778, 610.0968428488333, 641.9265901850052, 672.0927584734533, 700.7815350482222, 729.0822339614264, 757.6120789251935, 786.7943158403143, 816.362024537079, 843.7097238954351, 868.484667924215, 891.454404270134, 912.1178703736782, 931.4587200820307, 949.2166124669151, 966.1679036574001, 983.5748927020169, 1000.2651100935487, 1015.2613473143184, 1028.0909443933485, 1038.9527299176532, 1048.6974514951094, 1057.5065161407892, 1065.16067269228, 1072.6994709570204, 1079.035918013768, 1084.4838904748024, 1088.5341690943053, 1089.008326908538, 1086.167033606102, 1081.799476646582, 1076.846552444341, 1071.452243376437, 1067.5604215339506, 1063.175519545832, 1058.2348529584833, 1052.3344374150204, 1045.1884103905927, 1033.6230326289215, 1017.581900485973, 998.3701513889037, 977.3302810963976, 953.8872720368988, 927.7528236913748, 899.0058559079135, 867.5957749681396, 837.0982145998272, 807.1840614385028, 776.2681170067353, 744.0102535774477, 711.9982984433465, 680.788777020629, 649.6259042307624, 617.0798365579818, 583.0638206253883, 548.0310558653429, 511.45479640151643, 473.40958077453877, 431.39568102702907, 385.8274238088542, 339.76109431717515, 293.8526672772277, 248.94971671838047, 204.54612376526185, 162.65520536910356, 124.66266164043235, 89.9425859399736, 59.7865743003156, 36.85806514458568, 21.106179821034605, 12.343904569947016, 9.767725859852554])
  }, 60000)

  test('Noisy_CurveFidelity_03: Test with the dromedaryLeft', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.randomNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.87062167898283) // Theoretical value: 10.870586506158714, error: 0.00032%
    testTotalLinearDistanceSinceStart(rower, 43.134181479531044) // Theoretical value: 43.13331321545164, error: 0.0020%
    testTotalFlywheelWorkSinceStart(rower, 1573.1500517099448) // Theoretical value: 1575.72003995195, error: -0.16%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.016172900424925) // Theoretical value: 8.073597708951855, error: -0.71%
    testCycleDuration(rower, 2.962470280357252) // Theoretical value: 2.9353852828289133, error: 0.92%
    testCycleLinearDistance(rower, 11.36062420163637) // Theoretical value: 11.639699148683542, error: -2.40%
    testCycleLinearVelocity(rower, 3.9709235913420278) // Theoretical value: 3.9653054121283993, error: 0.14%
    testCyclePower(rower, 175.3204685473226) // Theoretical value: 174.57737526017073, error: 0.43%
    testDriveDuration(rower, 0.831112755963014) // Theoretical value: 0.7325581395348837, error: 13.45%
    testDriveLinearDistance(rower, 3.3348929108029326) // Theoretical value: 2.9494099495362787, error: 13.07%
    testDriveLength(rower, 1.3484239267982983) // Theoretical value: 1.1925698968828315, error: 13.07%
    testDriveFlywheelWork(rower, 523.0992868456929) // Theoretical value: 525.2400133173167, error: -0.41%
    testRecoveryDuration(rower, 2.1313575243942378) // Theoretical value: 2.2028271432940296, error: -3.24%
    testRecoveryDragFactor(rower, 120.00343513481556) // Theoretical value: 120, error: 0.0029%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 91) // Theoretical value: 80, error: 13.75%
    testCurveAverage(curveMetrics, 387.9863214860963) // Theoretical value: 443.107349143589, error: -12.44%
    testCurvePeak(curveMetrics, 613.5006458792657) // Theoretical value: 625.8419774650974, error: -1.97%
    testCurvePeakPosition(curveMetrics, 0.36666666666666664) // Theoretical value: 0.34177215189873417, error: 7.28%
    testCurve(curveMetrics, [12.897698668465537, 18.343516077865345, 25.165387362898226, 34.82252698591619, 46.77157338330781, 61.39554781738312, 78.87855430972385, 99.64344364404224, 124.81265857624703, 154.54167162762027, 187.09037660567668, 221.0299092094511, 255.40841513530899, 288.45260855919145, 319.7962281215533, 348.67640769919416, 377.00710292234936, 404.94073701250045, 432.2000672781406, 457.4602455834303, 479.72247396284484, 498.77553010636603, 515.7512252310082, 530.9806440693266, 545.0979837880635, 558.6538554653425, 571.8073834093732, 583.9722160616849, 594.0757165365034, 602.0860274514569, 608.0183477547188, 611.5723662359595, 613.344183023243, 613.5006458792657, 612.4643073637253, 610.969305733142, 608.6741433773839, 605.2149803744721, 600.2705524412197, 593.8615181924787, 585.7360449535373, 576.316100028819, 565.8296122064517, 555.2864675823296, 543.7097706532854, 531.4992371524677, 518.9969154177302, 505.4738120311136, 491.2755987318795, 477.9968221098454, 466.9532120832727, 459.0643131872183, 455.8478528951224, 456.1110247978318, 459.95869851501845, 466.8534808525953, 475.55651391402506, 484.36778828362867, 491.7554919594343, 498.0819052634472, 503.92515477805824, 508.17060509207863, 510.266627094627, 509.91150144060975, 506.41048171117467, 501.75862981019213, 495.7918340492205, 487.5190451851226, 477.9156806478689, 466.91901294214364, 455.493620630748, 442.6777858839306, 427.71713268429494, 410.47532526729134, 391.46876920392634, 370.8396913070739, 348.09882503470817, 321.66811406414365, 291.84375545313577, 260.40624982127065, 228.0880816709047, 196.06847254275715, 163.97358188378666, 133.32336288478672, 104.73688210943652, 78.42240749484367, 55.1993959908952, 36.299322128603016, 22.677333114515108, 14.014475523115122, 9.855352132612778])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 91) // Theoretical value: 80, error: 13.75%
    testCurveAverage(curveMetrics, 1.639029870124676) // Theoretical value: 1.6445290145035982, error: -0.33%
    testCurvePeak(curveMetrics, 1.863190235143691) // Theoretical value: 1.8618260995937865, error: 0.073%
    testCurvePeakPosition(curveMetrics, 0.9111111111111111) // Theoretical value: 0.9620253164556962, error: -5.29%
    testCurve(curveMetrics, [1.3885125735939572, 1.3871083652523173, 1.3855706975571822, 1.383825600637079, 1.3821230310879715, 1.3806051648997348, 1.3795332831750864, 1.3789819228979985, 1.3790350266035845, 1.3796962709322518, 1.3812141822755752, 1.383629023835522, 1.387046980853817, 1.391347346848443, 1.3964563625745983, 1.402239937952429, 1.4086028161102282, 1.4154789531316732, 1.4228787903189002, 1.4307329839086635, 1.438901175720704, 1.4473083445480734, 1.4560340389690565, 1.4651870279353891, 1.4746434833452886, 1.4842939336750718, 1.4941184463523782, 1.5040311821810952, 1.5139057908886586, 1.5237170054062539, 1.5336277566533303, 1.543739407296687, 1.5539639771673943, 1.5642140709358274, 1.5743871347509306, 1.5843466630913534, 1.5940786901130481, 1.6034523437340982, 1.6125256741493643, 1.6213761769733557, 1.630074048248709, 1.6386327225982666, 1.6471234448537406, 1.655512177463225, 1.663678070234518, 1.6715015443357422, 1.678854775863521, 1.6857420992775758, 1.6922055398675717, 1.6981720260786641, 1.7037350828203999, 1.7090467836058532, 1.7141490090802125, 1.7192178643850986, 1.7243978011491907, 1.7297109716998298, 1.735315610653707, 1.7412644366821655, 1.7476242146609233, 1.7543198092453005, 1.761220840599235, 1.7681570237141349, 1.775010708315822, 1.7817463576084518, 1.7882319091740855, 1.7944397163780803, 1.8003946884754476, 1.8062056275377023, 1.8119106468088875, 1.8175946811210228, 1.823185920124253, 1.8286475937209146, 1.8338351381407687, 1.838680781294326, 1.843118634660024, 1.8471600194587483, 1.8508301996010614, 1.8540953538101588, 1.856979829945395, 1.8594242365129947, 1.8613381478147608, 1.862609125723975, 1.863190235143691, 1.8630358891878438, 1.8621307996805285, 1.8605991575735532, 1.8584800579731526, 1.8558844999018629, 1.8530308009454968, 1.8502247267518837, 1.8475751625085992])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 91) // Theoretical value: 80, error: 13.75%
    testCurveAverage(curveMetrics, 637.3446488455601) // Theoretical value: 727.9750563299232, error: -12.45%
    testCurvePeak(curveMetrics, 970.4333787444336) // Theoretical value: 989.7552243092523, error: -1.95%
    testCurvePeakPosition(curveMetrics, 0.4111111111111111) // Theoretical value: 0.379746835443038, error: 8.26%
    testCurve(curveMetrics, [17.908616771590438, 25.4444445997474, 34.8684233227076, 48.18830432198636, 64.64406877329088, 84.76301041852777, 108.81559099899772, 137.4065075204397, 172.1210279401589, 213.22056804826428, 258.41188153503913, 305.8233975179268, 354.2634710980887, 401.3377716103435, 446.5814774877008, 488.92798429759387, 531.0532668699799, 573.1850905068223, 614.9683089044679, 654.5034621831712, 690.2732318047822, 721.8819867793325, 750.9513395763445, 777.9859517751552, 803.8251895777237, 829.2065286913983, 854.3479593124314, 878.3124224841698, 899.3746674909419, 917.4087187452814, 932.4738146711337, 944.1083621721325, 953.1147660232849, 959.6463428125655, 964.2559260075889, 967.9871807895445, 970.2744811807019, 970.4333787444336, 967.9516772472892, 962.872918018514, 954.7931260026004, 944.3704200674388, 931.9912200577468, 919.2835090630849, 904.5580220081104, 888.4017957136186, 871.3204501074922, 852.0984850231682, 831.3392897758446, 811.7208318614389, 795.5645694619463, 784.5623879208455, 781.3911453315166, 784.1542219754272, 793.1517683387414, 807.5215880069904, 825.2406423430646, 843.4124040126791, 859.4038054408024, 873.7949530303066, 887.5234846973112, 898.5254246386207, 905.7287271891591, 908.5329603944632, 905.5793825361421, 900.3756133668553, 892.6209846117172, 880.5596429451757, 865.9405100427898, 848.6695144379183, 830.4495558403978, 809.5016679503518, 784.3627071012776, 754.7330917645058, 721.5233834071807, 685.0002514108509, 644.2718178198838, 596.4033557552049, 541.9479673719895, 484.20569225712836, 424.54904747594367, 365.19892622490005, 305.5139765874057, 248.3862099215722, 195.03377403849026, 145.91266531979605, 102.58697666124192, 67.36734929541903, 42.02179674449777, 25.92992914532664, 18.20850381799152])
  }, 60000)

  test('Noisy_CurveFidelity_04: Test with the dromedaryRight', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.randomNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.874142899731888) // Theoretical value: 10.87410565563565, error: 0.00034%
    testTotalLinearDistanceSinceStart(rower, 43.13212463981466) // Theoretical value: 43.13331321545164, error: -0.0028%
    testTotalFlywheelWorkSinceStart(rower, 1572.970158728619) // Theoretical value: 1574.0746997527913, error: -0.070%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.018543718626232) // Theoretical value: 8.073597708951855, error: -0.68%
    testCycleDuration(rower, 2.9633688435187455) // Theoretical value: 2.9353852828289133, error: 0.95%
    testCycleLinearDistance(rower, 11.360231307652764) // Theoretical value: 11.635631712736465, error: -2.37%
    testCycleLinearVelocity(rower, 3.9695822257378093) // Theoretical value: 3.963919755543259, error: 0.14%
    testCyclePower(rower, 175.14286043390072) // Theoretical value: 174.39442357643793, error: 0.43%
    testDriveDuration(rower, 0.8314174112349058) // Theoretical value: 0.7325581395348837, error: 13.50%
    testDriveLinearDistance(rower, 3.3347775774077455) // Theoretical value: 2.945342513589202, error: 13.22%
    testDriveLength(rower, 1.3484239267982983) // Theoretical value: 1.1909252622776132, error: 13.22%
    testDriveFlywheelWork(rower, 523.2952603917133) // Theoretical value: 524.6915665842638, error: -0.27%
    testRecoveryDuration(rower, 2.1319514322838398) // Theoretical value: 2.2028271432940296, error: -3.22%
    testRecoveryDragFactor(rower, 119.99098502742409) // Theoretical value: 120, error: -0.0075%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 91) // Theoretical value: 80, error: 13.75%
    testCurveAverage(curveMetrics, 388.1907443840621) // Theoretical value: 442.5849936783782, error: -12.29%
    testCurvePeak(curveMetrics, 620.0906645718497) // Theoretical value: 629.3128125136484, error: -1.47%
    testCurvePeakPosition(curveMetrics, 0.5888888888888889) // Theoretical value: 0.569620253164557, error: 3.38%
    testCurve(curveMetrics, [15.738429461379459, 22.806834007264456, 32.35214701526359, 45.43701450572416, 61.484726565329346, 80.75262891185287, 103.19211195782941, 129.03346162180074, 159.21641212519964, 193.51966609640027, 229.7126600263678, 266.4701169491719, 302.3998064669551, 335.8633331293842, 365.88267893413706, 391.8564678883518, 415.5199688804599, 436.69626366979975, 455.64088445561083, 471.4384402135209, 482.52985627562396, 488.55739755173096, 491.11721889107895, 490.5157382429024, 487.9387725872338, 484.15011926430464, 479.5405044479619, 474.76439852686394, 469.48363034771285, 464.7193520176844, 460.8576795109819, 458.19922950663056, 457.83095217268794, 460.1229125902498, 465.3128247272225, 473.8679873286072, 484.94905214000386, 497.52799314486936, 511.12944061426043, 525.0855060072619, 538.8777183062285, 552.1355142177104, 564.6388019870482, 576.5169249226966, 587.3132544402051, 596.9513698569536, 605.5186612269792, 611.3624211147282, 614.5748109858486, 616.6325919211334, 617.8791506539872, 618.557491901351, 619.5855993254089, 620.0906645718497, 619.8695571639596, 618.7829079282423, 616.7551359176416, 612.2856518028709, 604.9458313447393, 595.7958720655154, 585.3483093077755, 573.3334408849089, 559.5541403152423, 544.2925692470103, 527.4714444901326, 510.6629887039613, 494.026726601944, 476.46652795503735, 458.0890152387056, 439.54044561863134, 420.98713740202237, 402.05229932217577, 382.36702079529255, 361.63603289502066, 340.1189831280355, 317.6053791860376, 293.9863353767901, 267.8746364126464, 239.64366426981312, 210.91464298618968, 182.33126974500163, 154.40321243966386, 127.00689976274907, 101.27143693091237, 77.70442965296093, 56.28812509157903, 37.715727867137986, 23.35572309975319, 13.429147631828249, 7.807373970793496, 5.7881021871434095])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 91) // Theoretical value: 80, error: 13.75%
    testCurveAverage(curveMetrics, 1.638409524346441) // Theoretical value: 1.6438895059067662, error: -0.33%
    testCurvePeak(curveMetrics, 1.8641181086306298) // Theoretical value: 1.862932559267558, error: 0.064%
    testCurvePeakPosition(curveMetrics, 0.9) // Theoretical value: 0.9493670886075949, error: -5.20%
    testCurve(curveMetrics, [1.3879537832311, 1.3865408772950825, 1.3849470458820843, 1.3831871869798793, 1.3815535914218227, 1.3802313105895014, 1.3795232197177367, 1.3795274962527644, 1.380310113952979, 1.381884759900549, 1.3845152961896432, 1.3881696902785305, 1.3928422412884638, 1.398490769414334, 1.4048196608414893, 1.4117674982222284, 1.4192112698324633, 1.427090379491193, 1.4353304163837928, 1.443769571376254, 1.452293961203332, 1.4608423629371858, 1.4694749669678733, 1.4781468900011483, 1.4866994578970187, 1.4950626094222743, 1.5031155293843572, 1.5108009694581923, 1.5180333265508548, 1.5248399444860046, 1.5313417302752916, 1.5376935798507152, 1.5440230443335632, 1.5504718446818813, 1.5570260201962594, 1.5636877328809806, 1.5704636805563412, 1.5774600671673233, 1.5846668537835753, 1.5921460323028647, 1.599958138552141, 1.6080903050686652, 1.6165576179459544, 1.6253222225329567, 1.6342980668902196, 1.6434055962707055, 1.6524733048270468, 1.6615076341135404, 1.670503764978813, 1.6794306900610052, 1.6882240625942084, 1.6969872727385507, 1.7056370592780297, 1.7142579500860138, 1.7228871667951937, 1.7314880275754645, 1.7399919712370684, 1.7485347909200428, 1.757010656696719, 1.7654042341574214, 1.7736044386372278, 1.7814900473456146, 1.7889622174607582, 1.7960495865388184, 1.8026680267110848, 1.8088407773811552, 1.8146180242663181, 1.820144331426948, 1.825363137700172, 1.830443198054171, 1.835264068083002, 1.83984454661187, 1.8441031576563935, 1.847976347194716, 1.851414231116539, 1.8544739005857183, 1.857107240947352, 1.859354413471307, 1.8612077524576012, 1.8626815863659973, 1.8636520015897262, 1.8641181086306298, 1.8640007933388072, 1.8632596235293128, 1.8618887712594518, 1.860010916101948, 1.857674775982375, 1.8549994314765206, 1.8521212874536286, 1.8493192737588178, 1.846683386193436])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 91) // Theoretical value: 80, error: 13.75%
    testCurveAverage(curveMetrics, 637.551971793502) // Theoretical value: 726.9307477712708, error: -12.30%
    testCurvePeak(curveMetrics, 1073.1489847159232) // Theoretical value: 1077.2191405614296, error: -0.38%
    testCurvePeakPosition(curveMetrics, 0.6222222222222222) // Theoretical value: 0.6075949367088608, error: 2.41%
    testCurve(curveMetrics, [21.84421271303742, 31.622607632755777, 44.806010436732194, 62.84789627893656, 84.94444480391951, 111.45730683655435, 142.35591453753798, 178.0052082439499, 219.76802396371878, 267.4218773196585, 318.0406915349174, 369.9057397138158, 421.1952242046315, 469.7017711661754, 513.99918092803, 553.2102253329373, 589.7106226755832, 623.2050366429206, 653.9952204071516, 680.6484747573649, 700.7751963694004, 713.7053430699128, 721.6844590073221, 725.0543129803635, 725.4183086923772, 723.8347406593966, 720.8047792045398, 717.2745135586217, 712.6917971379104, 708.6226309322179, 705.7305963530029, 704.5700135048902, 706.9015405638075, 713.4076210642047, 724.5041756313068, 740.9815587907431, 761.5948733060994, 784.8305414839292, 809.9698825343588, 836.0128050092039, 862.1817910884585, 887.8837674976022, 912.7711567400399, 937.0257697432229, 959.8449163906309, 981.0332219243815, 1000.6034232521953, 1015.7833298922582, 1026.6495356130024, 1035.5916993642154, 1043.118449909333, 1049.6841912136717, 1056.788159604406, 1062.995351516413, 1067.9653051248056, 1071.4151967460823, 1073.1489847159232, 1070.602764158475, 1062.896272396963, 1051.820555237974, 1038.1763595370676, 1021.3878187468804, 1001.0212156477043, 977.5764439522441, 950.855907985473, 923.7080374670574, 896.469802561176, 867.2378499720407, 836.1788022021055, 804.553818952323, 772.6225663990533, 739.7137303606683, 705.1242304322669, 668.2948350833285, 629.7011256361309, 588.9908863861373, 545.9641521678135, 498.07388747087566, 446.0266457663228, 392.86682178533374, 339.8020358126686, 287.8258243395195, 236.74096191726665, 188.6949794501643, 144.67700504796795, 104.69652711724896, 70.06355631659778, 43.324853071765205, 24.872410201266586, 14.438327161631326, 10.688792146587625])
  }, 60000)

  test('Noisy_CurveFidelity_05: Test with the camel', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.randomNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.872371089801645) // Theoretical value: 10.872345897019452, error: 0.00023%
    testTotalLinearDistanceSinceStart(rower, 43.1316463032305) // Theoretical value: 43.13331321545164, error: -0.0039%
    testTotalFlywheelWorkSinceStart(rower, 1569.6854184252647) // Theoretical value: 1572.324101045934, error: -0.17%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.017348674849474) // Theoretical value: 8.073597708951855, error: -0.70%
    testCycleDuration(rower, 2.9549271794657663) // Theoretical value: 2.9353852828289133, error: 0.67%
    testCycleLinearDistance(rower, 11.360027054648839) // Theoretical value: 11.637665430710006, error: -2.39%
    testCycleLinearVelocity(rower, 3.9684495854150805) // Theoretical value: 3.96461258383583, error: 0.097%
    testCyclePower(rower, 174.99298274545546) // Theoretical value: 174.4858834326187, error: 0.29%
    testDriveDuration(rower, 0.8312632754633924) // Theoretical value: 0.7325581395348837, error: 13.47%
    testDriveLinearDistance(rower, 3.3347176192678836) // Theoretical value: 2.947376231562741, error: 13.14%
    testDriveLength(rower, 1.3484239267982983) // Theoretical value: 1.1917475795802228, error: 13.15%
    testDriveFlywheelWork(rower, 521.4956090737767) // Theoretical value: 524.108033681978, error: -0.50%
    testRecoveryDuration(rower, 2.123663904002374) // Theoretical value: 2.2028271432940296, error: -3.59%
    testRecoveryDragFactor(rower, 119.98451295538088) // Theoretical value: 120, error: -0.013%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 91) // Theoretical value: 80, error: 13.75%
    testCurveAverage(curveMetrics, 386.83012575840814) // Theoretical value: 442.2231646577722, error: -12.53%
    testCurvePeak(curveMetrics, 637.2237015408384) // Theoretical value: 659.2467843566434, error: -3.34%
    testCurvePeakPosition(curveMetrics, 0.7) // Theoretical value: 0.7215189873417721, error: -2.98%
    testCurve(curveMetrics, [16.60293464352723, 24.598734526060156, 36.12735197449227, 52.26657277139541, 72.79066142463476, 97.44498448935327, 126.43769398571467, 159.56313258739374, 197.99261269474246, 241.49324553902403, 287.53348964309527, 334.20016269473916, 380.0367062367785, 423.00987143272886, 461.47015445238725, 494.9990179568476, 525.2065055172787, 552.3945951166435, 576.5246526515723, 597.0765869383341, 612.0139938315497, 620.9093325291884, 625.5256648335197, 626.3415287569392, 624.0847002139051, 619.2208808669773, 611.822483704045, 602.0893525159219, 588.8787709570466, 572.4749734967234, 551.2131372347366, 524.3107818598725, 493.20235655917486, 458.6794332024407, 421.37523935218854, 382.93426446889754, 343.86276341549996, 305.29522585395404, 268.35596012843934, 234.84150376826895, 206.78528620713016, 186.02214510050618, 175.2930298612921, 175.80280548161974, 186.5204394928248, 205.59610930571432, 231.29059359891264, 261.50891317790416, 294.8797771030418, 330.4592468511559, 367.4040152902385, 404.2904076036513, 440.69667387760336, 475.3640476557451, 507.40284104637703, 536.5519111778024, 561.7568118602488, 583.2763147414068, 600.731415505499, 614.2686931236759, 624.7286673496234, 632.2381237995943, 636.4484655698561, 637.2237015408384, 634.442938943726, 629.4577650785466, 622.2869295985341, 612.3176761829882, 600.3784074126428, 586.571334969218, 571.226953398684, 554.00313640905, 534.0242445420698, 511.54459575115646, 486.67884399760766, 459.84365352255014, 430.3369760902173, 396.6870019242577, 359.1162295755556, 319.7727065468927, 279.3287291188812, 239.26719508947096, 199.94458591480884, 162.31501783638038, 127.50734027456062, 95.36253305531174, 67.31428808552323, 44.366107377785184, 27.581082991473323, 16.72503996768795, 11.397679211270361])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 91) // Theoretical value: 80, error: 13.75%
    testCurveAverage(curveMetrics, 1.6356417337513738) // Theoretical value: 1.6407103653124122, error: -0.31%
    testCurvePeak(curveMetrics, 1.8624122402423562) // Theoretical value: 1.861060033457537, error: 0.073%
    testCurvePeakPosition(curveMetrics, 0.9222222222222223) // Theoretical value: 0.9746835443037974, error: -5.38%
    testCurve(curveMetrics, [1.3881140427175658, 1.3866517747097047, 1.3849715060898902, 1.3831092624889703, 1.3813562653552174, 1.3800253363253443, 1.3794420520325676, 1.379799604440351, 1.3811582015584367, 1.3835354002372453, 1.3872377893961947, 1.3922511985144514, 1.3985801106299787, 1.4060908829145122, 1.4144448692673273, 1.4235587968167724, 1.4332463671812121, 1.4434857839284385, 1.4541422155093064, 1.4650809359265793, 1.4761320676070098, 1.4872038965539676, 1.4983555553123225, 1.5095819194176767, 1.5207168338169001, 1.5316587223744782, 1.5423404572178747, 1.5526359407619144, 1.5624264841718662, 1.5717138665604102, 1.5806608016292332, 1.5893388634656629, 1.597634068991698, 1.6053963001827714, 1.6124067875836465, 1.6184430198063293, 1.6233672167163355, 1.6271033170491063, 1.6296608856226273, 1.631055173071509, 1.6315124445427518, 1.6312280637292669, 1.6306391924602317, 1.6300943277458364, 1.6297299037771127, 1.6298370279152328, 1.630695680932881, 1.6323385965887343, 1.6349200548805558, 1.6384529413061333, 1.6429397062944537, 1.64829870344474, 1.6543498995007482, 1.6610221522860926, 1.668219751412375, 1.6758002462773987, 1.6837665205519037, 1.6922222687262523, 1.7011831096568537, 1.710457834405172, 1.719890230374042, 1.72936324794111, 1.738735212634387, 1.7479719741170707, 1.756935835006423, 1.76555534410277, 1.7738920714173414, 1.782033591108392, 1.7900115214840333, 1.797892570783705, 1.8056288061379404, 1.8131111013911472, 1.8202537376407835, 1.826907326480261, 1.833055850160536, 1.8386995452405608, 1.8438205652479522, 1.848423702421078, 1.8525621547073727, 1.8560967249497184, 1.858948171933064, 1.8609526048552831, 1.8621400967032082, 1.8624122402423562, 1.8617962376893213, 1.8603962166410806, 1.8583333157181918, 1.8557269330969532, 1.852819663455378, 1.8499460342764702, 1.847262143029017])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 91) // Theoretical value: 80, error: 13.75%
    testCurveAverage(curveMetrics, 634.3410530881947) // Theoretical value: 725.2532741058164, error: -12.54%
    testCurvePeak(curveMetrics, 1114.675534697024) // Theoretical value: 1156.4669374353973, error: -3.61%
    testCurvePeakPosition(curveMetrics, 0.7111111111111111) // Theoretical value: 0.7468354430379747, error: -4.78%
    testCurve(curveMetrics, [23.04676672900211, 34.1098788861742, 50.03535307515213, 72.2903809186708, 100.54983621826956, 134.4765474931377, 174.4134720459201, 220.1651472273492, 273.45912087132666, 334.11445412142496, 398.87732254986105, 465.29057705547524, 531.5117786520864, 594.7903236044, 652.7240922851802, 704.6602064281338, 752.750316052579, 797.3737451697804, 838.3488357024906, 874.7655248114621, 903.4134821189891, 923.4187787441322, 937.2598548937381, 945.5138471919022, 949.0561093428591, 948.4350632563135, 943.6385692522725, 934.8255682662901, 920.0797877098681, 899.7668541036035, 871.2809993700232, 833.3075021439629, 787.9568877459287, 736.3622650331289, 679.4282960511525, 619.757287374358, 558.2155371782079, 496.7468746662247, 437.3292116450229, 383.03944957312734, 337.3727677952675, 303.4445435630634, 285.83968465692465, 286.57515601739294, 303.97793790710614, 335.0881517417607, 377.1645720221491, 426.8710923322652, 482.10486136447116, 541.441924985086, 603.6226449723474, 666.3913546682439, 729.0664981397272, 789.5902135565743, 846.45944135632, 899.15382489237, 945.8673125022616, 987.033168625991, 1021.9541374982083, 1050.680698583218, 1074.464731609212, 1093.36937524626, 1106.615358113433, 1113.8491715365265, 1114.675534697024, 1111.3425210214139, 1103.8698505614811, 1091.170667387516, 1074.6842665188656, 1054.5922453758371, 1031.4238418990788, 1004.4692368287625, 972.0596271184984, 934.5445697991712, 892.1095021391817, 845.5143166136709, 793.464166501759, 733.2456567991536, 665.2851360528789, 593.529073349995, 519.2576303639303, 445.2649099581682, 372.3248305506851, 302.29747599363117, 237.39268640094903, 177.41209570541196, 125.09238417317995, 82.33138037762741, 51.10277290599645, 30.940421361339787, 21.054501325368562])
  }, 60000)

  test('Noisy_CurveFidelity_06: Test with the alps', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.randomNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.872385967284416) // Theoretical value: 10.872345897019454, error: 0.00037%
    testTotalLinearDistanceSinceStart(rower, 43.134181005422974) // Theoretical value: 43.13331321545164, error: 0.0020%
    testTotalFlywheelWorkSinceStart(rower, 1575.4199060101223) // Theoretical value: 1576.151429687442, error: -0.046%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.017361195269341) // Theoretical value: 8.073597708951855, error: -0.70%
    testCycleDuration(rower, 2.9629203398520456) // Theoretical value: 2.9353852828289133, error: 0.94%
    testCycleLinearDistance(rower, 11.360623602021661) // Theoretical value: 11.637665430710003, error: -2.38%
    testCycleLinearVelocity(rower, 3.970320209356796) // Theoretical value: 3.964612583835829, error: 0.14%
    testCyclePower(rower, 175.24056083566958) // Theoretical value: 174.48588343261864, error: 0.43%
    testDriveDuration(rower, 0.8312658222967908) // Theoretical value: 0.7325581395348837, error: 13.47%
    testDriveLinearDistance(rower, 3.3348927347870023) // Theoretical value: 2.9473762315627403, error: 13.15%
    testDriveLength(rower, 1.3484239267982983) // Theoretical value: 1.1917475795802224, error: 13.15%
    testDriveFlywheelWork(rower, 524.4774227634086) // Theoretical value: 525.383809895814, error: -0.17%
    testRecoveryDuration(rower, 2.131654517555255) // Theoretical value: 2.2028271432940296, error: -3.23%
    testRecoveryDragFactor(rower, 120.00341613344214) // Theoretical value: 120, error: 0.0028%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 91) // Theoretical value: 80, error: 13.75%
    testCurveAverage(curveMetrics, 389.0352571042804) // Theoretical value: 443.24871408343733, error: -12.23%
    testCurvePeak(curveMetrics, 709.9512879745852) // Theoretical value: 729.2436996138313, error: -2.65%
    testCurvePeakPosition(curveMetrics, 0.4666666666666667) // Theoretical value: 0.45569620253164556, error: 2.41%
    testCurve(curveMetrics, [13.79658796330201, 19.706800912945255, 27.202834476699085, 37.60725141676062, 50.26690122977561, 65.51157144738738, 83.24695609104563, 104.13554654952038, 128.86430566694244, 157.31317441965868, 187.54493402195845, 218.23322716797063, 248.5733106376817, 276.5283655016222, 301.8784893451663, 323.68285015022036, 343.6795912693806, 361.76874260750236, 378.458040913715, 392.6660337615442, 403.97321135466524, 412.71217818942506, 421.0710990662407, 429.5554547820165, 439.0216372826914, 450.94759060942476, 466.2570411038477, 484.7535837866624, 504.7564950655879, 525.851867629527, 547.6755836897306, 569.3782474919528, 590.9796277843442, 611.647647245741, 631.037678165712, 649.6730036971669, 666.7208284750881, 681.0223192941238, 691.81559472321, 699.7078752724739, 705.2407820144871, 708.7772739708165, 709.9512879745852, 709.5061674342633, 706.8299481569069, 702.2857890142958, 695.3623860074114, 685.2953437347505, 672.2208694269518, 656.7162362179658, 639.564353268243, 621.8371808088674, 604.4103533204143, 586.3736932312578, 568.718953489236, 551.8309571276118, 535.5756674674622, 519.6160767015053, 503.33596352317164, 487.6040653937714, 473.7523784789583, 461.9217183387217, 451.418112053108, 441.36022467056654, 431.44845713990026, 423.5230993186742, 416.3425316231362, 408.39701497129613, 399.6878062801758, 390.02923985214846, 380.2616712837177, 369.6772771777583, 357.16825311542635, 342.66150161043606, 326.6568393259939, 308.8103571146553, 289.6413899118508, 267.02389258114323, 241.4568125312311, 214.58175922694693, 187.4167006344592, 160.2785540528231, 133.2471226926716, 107.32315919371587, 83.42952711822956, 61.49035575315591, 42.208387113479944, 27.13606655237448, 16.34322158872713, 9.926801141112326, 7.310735498520849])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 91) // Theoretical value: 80, error: 13.75%
    testCurveAverage(curveMetrics, 1.640215209912608) // Theoretical value: 1.6459140073984475, error: -0.35%
    testCurvePeak(curveMetrics, 1.8638162392892814) // Theoretical value: 1.862621150460448, error: 0.064%
    testCurvePeakPosition(curveMetrics, 0.9111111111111111) // Theoretical value: 0.9620253164556962, error: -5.29%
    testCurve(curveMetrics, [1.3882663505640673, 1.386861211045994, 1.3853205066779992, 1.3835903264787854, 1.3819379177503597, 1.380504655959743, 1.3795854087060953, 1.3791979910753973, 1.3794501881295547, 1.380351259152378, 1.38212488551643, 1.3847749606710198, 1.3883073245269852, 1.3926256467640439, 1.3975918998819208, 1.4030935912023725, 1.4090298934565622, 1.4153491524574726, 1.4219745830901047, 1.428714986401269, 1.4354840532665705, 1.4421835842192534, 1.4488688350703165, 1.4556556724798277, 1.4624879796778592, 1.4693821732407257, 1.4762910368358155, 1.4833480815441769, 1.4907051760018366, 1.4985074306924477, 1.5068694372178286, 1.5159125403019387, 1.5255925843159817, 1.5358897346099725, 1.546588163413539, 1.5575125557167313, 1.5686529917621914, 1.5798030828786154, 1.5908694998944637, 1.6018973119287943, 1.6130152119848988, 1.624237458716825, 1.6355439626648496, 1.646865519498483, 1.658090328097166, 1.6691453650911132, 1.679863993002885, 1.6902225463353242, 1.7002326012873112, 1.7098680400127557, 1.7190841847648157, 1.7278326027178514, 1.7361183642948352, 1.7440600809993931, 1.7516067206776642, 1.7586886010701206, 1.7653416063241598, 1.7716383795965978, 1.7777155985097584, 1.7835340497825565, 1.7891197954994031, 1.7945096447441247, 1.7996596978612927, 1.8045806988497708, 1.8093215058726457, 1.8139033377910996, 1.818323365239082, 1.8226537823573223, 1.8269431870657624, 1.8312180925898502, 1.8354684885209918, 1.8396044303668286, 1.843528349513983, 1.847163669894858, 1.8504531006184397, 1.8534402547573579, 1.8560991970947047, 1.8584125510493776, 1.8603898037047433, 1.8619895503341284, 1.8631329343479475, 1.8637656459092604, 1.8638162392892814, 1.8632227769413907, 1.8619997782036801, 1.860248362007683, 1.8579962810441197, 1.8553827791741178, 1.8525256830841552, 1.8497387605926183, 1.847112477720416])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 91) // Theoretical value: 80, error: 13.75%
    testCurveAverage(curveMetrics, 639.5574242845667) // Theoretical value: 728.6866568779437, error: -12.23%
    testCurvePeak(curveMetrics, 1172.2170697025674) // Theoretical value: 1200.1994966375446, error: -2.33%
    testCurvePeakPosition(curveMetrics, 0.5) // Theoretical value: 0.4810126582278481, error: 3.95%
    testCurve(curveMetrics, [19.153338822049417, 27.330597779969555, 37.68464444033852, 52.03302926568559, 69.4657368172391, 90.43902940235763, 114.84628594240357, 143.62353660063704, 177.7618906954482, 217.1474383914335, 259.21052046428576, 302.2039085686363, 345.0961478402151, 385.10049385530056, 421.9029314573952, 454.15733262789206, 484.2548178694901, 512.029083235134, 538.1577149453777, 561.0078470858649, 579.8971028465078, 595.2067283921602, 610.076792785882, 625.2848343980945, 642.0638673444292, 662.6143507073456, 688.3310906431989, 719.0582985316099, 752.4431198148174, 787.9929310863474, 825.2755985724901, 863.1276255481921, 901.5941376296146, 939.4233426030753, 975.9554037190525, 1011.87386036854, 1045.8536222576138, 1075.8811595300015, 1100.588329196504, 1120.860164534384, 1137.5641095014935, 1151.2225982705977, 1161.1565428329668, 1168.4612430190057, 1171.9879006483886, 1172.2170697025674, 1168.1142343424235, 1158.3016408790913, 1142.9318374654042, 1122.8981036665673, 1099.4649648427742, 1074.4305545837165, 1049.3279139695012, 1022.6709509128208, 996.1719411085138, 970.4988140179453, 945.4740091151436, 920.5717841397964, 894.788193646081, 869.6584534421916, 847.5997585016297, 828.922978675615, 812.3989831466115, 796.4701426805028, 780.6289721787939, 768.2299634857745, 757.0453531931399, 744.3663640408729, 730.2069146368274, 714.2286006563205, 697.9583150335916, 680.0599569021502, 658.4498001646745, 632.9518768464159, 604.4631611690048, 572.3615469622973, 537.6031512607806, 496.2405534028573, 449.20379206815, 399.54899337288913, 349.1822273988908, 298.72166281966213, 248.3481511131727, 199.96695470303823, 155.34576098978133, 114.38733356907801, 78.42302628571629, 50.347790575798385, 30.276237737452437, 18.3619888394105, 13.503750760631446])
  }, 60000)

  test('Noisy_CurveFidelity_07: Test with the artificialStroke', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.randomNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.87856904067281) // Theoretical value: 10.878538750838393, error: 0.00028%
    testTotalLinearDistanceSinceStart(rower, 43.279447188396524) // Theoretical value: 43.279900516098884, error: -0.0010%
    testTotalFlywheelWorkSinceStart(rower, 1592.56650292026) // Theoretical value: 1594.8052726033193, error: -0.14%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.025064199556722) // Theoretical value: 8.073597708951855, error: -0.60%
    testCycleDuration(rower, 2.9537374428291585) // Theoretical value: 2.9353852828289133, error: 0.63%
    testCycleLinearDistance(rower, 11.396705631915214) // Theoretical value: 11.679372789786374, error: -2.42%
    testCycleLinearVelocity(rower, 3.982466084712154) // Theoretical value: 3.9788210624707614, error: 0.092%
    testCyclePower(rower, 176.85375661467396) // Theoretical value: 176.36859538921746, error: 0.28%
    testDriveDuration(rower, 0.7962098637476327) // Theoretical value: 0.7325581395348837, error: 8.69%
    testDriveLinearDistance(rower, 3.2247913042075202) // Theoretical value: 2.989083590639109, error: 7.89%
    testDriveLength(rower, 1.3039703907500029) // Theoretical value: 1.2086116106115072, error: 7.89%
    testDriveFlywheelWork(rower, 529.8796503886406) // Theoretical value: 531.6017575344398, error: -0.32%
    testRecoveryDuration(rower, 2.157527579081526) // Theoretical value: 2.2028271432940296, error: -2.06%
    testRecoveryDragFactor(rower, 119.98556561525855) // Theoretical value: 120, error: -0.012%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 88) // Theoretical value: 82, error: 7.32%
    testCurveAverage(curveMetrics, 406.36838088950515) // Theoretical value: 437.52226077669104, error: -7.12%
    testCurvePeak(curveMetrics, 736.4382970659087) // Theoretical value: 759.5927221482012, error: -3.05%
    testCurvePeakPosition(curveMetrics, 0.4367816091954023) // Theoretical value: 0.4444444444444444, error: -1.72%
    testCurve(curveMetrics, [16.353008692864478, 20.90669890267727, 27.39929541513436, 36.53602579213357, 48.94498220908896, 66.16354287384257, 88.93649439718621, 115.9479384857929, 145.69155055259725, 177.31115981373347, 209.62398727532877, 241.96597423141847, 273.93214163489876, 306.261874620085, 338.9684463598299, 371.50377461593786, 402.84001173632316, 431.5619694531593, 457.33511629300915, 481.3638578831392, 503.9844983399067, 525.8626018149398, 547.5878542280991, 569.3327051588678, 590.800284884114, 610.3367228415327, 627.8124130872782, 643.5231349213936, 657.2906189695393, 669.8152625925021, 681.0806422567946, 691.4709906804771, 702.0293029129372, 711.9817759024487, 720.5644932658402, 727.2503153573704, 731.9215821906638, 735.061355876578, 736.4382970659087, 735.6915180090066, 733.6061082063412, 729.3968107787713, 723.3080538679437, 715.2333666399395, 704.059807002895, 690.1859960249914, 674.9778443132749, 659.0506458023683, 643.367448893652, 628.9670227742183, 614.5741275337044, 600.6303696757356, 586.3431502333134, 572.1927093350076, 556.3866191687491, 538.7594456604326, 520.1307186938889, 501.4320883136578, 482.2725101889216, 462.5783483204059, 442.20418269739787, 421.2828041087326, 402.05423135283553, 384.01995604914845, 366.5391530005305, 349.0692147934531, 332.4518108451665, 316.93708430491654, 302.3289913158232, 287.6400479940084, 272.8095167841495, 258.21682071621996, 243.49458397287455, 228.66064583949037, 212.4565635654486, 194.79583034931935, 176.87206447453616, 158.98021849983115, 141.23610976550245, 123.08044819745955, 104.68161285231523, 87.01697560727591, 69.79166384874178, 53.900940219764784, 40.72359161230411, 30.583367994346666, 23.119881151950356, 18.631793340320034])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 88) // Theoretical value: 82, error: 7.32%
    testCurveAverage(curveMetrics, 1.6568264182655463) // Theoretical value: 1.6708618001094913, error: -0.84%
    testCurvePeak(curveMetrics, 1.869035181067968) // Theoretical value: 1.8679380400615606, error: 0.059%
    testCurvePeakPosition(curveMetrics, 0.896551724137931) // Theoretical value: 0.9012345679012346, error: -0.52%
    testCurve(curveMetrics, [1.388088137940745, 1.3862643154688912, 1.3843629576543108, 1.3825749487879173, 1.380971376900408, 1.3796339451096555, 1.3786014775498876, 1.3782039965690907, 1.3785308609948677, 1.379809333283711, 1.3820983589761513, 1.3853042525479915, 1.3893530246790313, 1.3941655663882828, 1.3996283338160451, 1.4057407913591664, 1.4124178166997154, 1.419570728879946, 1.4270934755251494, 1.4350923394353872, 1.443721498540314, 1.4528431336526242, 1.4623848788596492, 1.4722273526356218, 1.4822757326030096, 1.4925221347371278, 1.5029185422414317, 1.5135574901620223, 1.5245405060201773, 1.5358140378838447, 1.5473394169782404, 1.5589866891054929, 1.5706191300962578, 1.5822711920325174, 1.593809571242359, 1.6052421113745856, 1.61660407606236, 1.6280534296739715, 1.6395823461415162, 1.651232004619004, 1.6628906395710155, 1.6744424921487555, 1.6857703967141486, 1.6966980588624176, 1.707213521436458, 1.7173255328193655, 1.7269620131995296, 1.7361485582399359, 1.7449230015181654, 1.7532788330535154, 1.7614002084482134, 1.7693194180641008, 1.7769879522908352, 1.784360145906852, 1.7915585236824774, 1.7985533787375947, 1.8052637045290358, 1.8116688380684884, 1.8176533633845902, 1.8231836101358707, 1.828231187365053, 1.8327728551302895, 1.836874509777759, 1.8405916038137498, 1.8440715314204046, 1.8472699211957593, 1.8503450552564522, 1.8532420537702263, 1.8559489784146923, 1.8584255486721313, 1.86062560936823, 1.86253095330658, 1.8641812869241294, 1.8655660063934758, 1.8666778518111866, 1.8675996523017215, 1.8683205280479176, 1.8688123950849767, 1.869035181067968, 1.8689170887418214, 1.8683933917315334, 1.8674551157808126, 1.8661329322827103, 1.8643980914670155, 1.8622948596571671, 1.8598973604576412, 1.8574385286573794, 1.8550212254294558])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 88) // Theoretical value: 82, error: 7.32%
    testCurveAverage(curveMetrics, 671.1201711803473) // Theoretical value: 722.5511096004805, error: -7.12%
    testCurvePeak(curveMetrics, 1221.33301360576) // Theoretical value: 1271.7998815344654, error: -3.97%
    testCurvePeakPosition(curveMetrics, 0.47126436781609193) // Theoretical value: 0.4444444444444444, error: 6.03%
    testCurve(curveMetrics, [22.69941738620707, 28.982210643034122, 37.9305696385396, 50.5137939884731, 67.59161947365156, 91.28146967747125, 122.60798258406821, 159.79991221506683, 200.84029862294918, 244.65559320634907, 289.7209688152695, 335.1964930747017, 380.58844953725145, 426.97975989284805, 474.4298417948222, 522.2380101215258, 568.9784098559053, 612.6327395334863, 652.6599605902888, 690.8015849291575, 727.6132551843784, 763.9958702915393, 800.784197870374, 838.1871812849168, 875.728925098667, 910.9410684839071, 943.5509166782075, 974.0092609528211, 1002.066172846137, 1028.7116830784184, 1053.8629239047941, 1077.9940703734521, 1102.6206530431996, 1126.548253262596, 1148.4425860644963, 1167.4128317220984, 1183.2274131274387, 1196.7191614556625, 1207.4512308917856, 1214.79738006321, 1219.9067304684465, 1221.33301360576, 1219.3313049155024, 1213.535064811617, 1201.9804224152854, 1185.2740333680829, 1165.6610968803318, 1144.2098285168804, 1122.626660002596, 1102.7545677187252, 1082.510996344746, 1062.7069761462983, 1041.9247138728529, 1020.9978663158513, 996.7991900346491, 968.9876213193646, 938.9731080686797, 908.42888880546, 876.6042502128224, 843.3652630614858, 808.4514779906566, 772.1156877036564, 738.5231691203135, 706.8239068009877, 675.9244171992264, 644.8250609033678, 615.1505643084072, 587.361133033191, 561.1071825777465, 534.5576140133433, 507.5963734079605, 480.93682124837534, 453.9180469096088, 426.581527878131, 396.5879616795384, 363.80062503021395, 330.4537088959907, 297.10420290580237, 263.9752579889013, 230.02715292623466, 195.58643368906453, 162.50029625758157, 130.24052230694173, 100.49281007400717, 75.83933532637167, 56.88192540659007, 42.94375802961214, 34.56237211410884])
  }, 60000)

  test('Noisy_CurveFidelity_08: Test with the cleanSimulatorDrive', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.randomNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.872385777416529) // Theoretical value: 10.872345897019454, error: 0.00037%
    testTotalLinearDistanceSinceStart(rower, 43.13350949403061) // Theoretical value: 43.13331321545164, error: 0.00046%
    testTotalFlywheelWorkSinceStart(rower, 1573.8413249130238) // Theoretical value: 1576.501619987966, error: -0.17%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.028018276034857) // Theoretical value: 8.073597708951855, error: -0.56%
    testCycleDuration(rower, 2.962920230075351) // Theoretical value: 2.9353852828289133, error: 0.94%
    testCycleLinearDistance(rower, 11.32365796876845) // Theoretical value: 11.637665430710003, error: -2.70%
    testCycleLinearVelocity(rower, 3.9702087004867748) // Theoretical value: 3.964612583835829, error: 0.14%
    testCyclePower(rower, 175.22579603554416) // Theoretical value: 174.48588343261864, error: 0.42%
    testDriveDuration(rower, 0.820608140370565) // Theoretical value: 0.7325581395348837, error: 12.02%
    testDriveLinearDistance(rower, 3.2981528064374124) // Theoretical value: 2.9473762315627403, error: 11.90%
    testDriveLength(rower, 1.3336060814488675) // Theoretical value: 1.1917475795802224, error: 11.90%
    testDriveFlywheelWork(rower, 523.7397532661985) // Theoretical value: 525.5005399959887, error: -0.34%
    testRecoveryDuration(rower, 2.1423120897047863) // Theoretical value: 2.2028271432940296, error: -2.75%
    testRecoveryDragFactor(rower, 119.99329197221034) // Theoretical value: 120, error: -0.0056%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 392.8575558104469) // Theoretical value: 443.3153946513404, error: -11.38%
    testCurvePeak(curveMetrics, 652.0401207322536) // Theoretical value: 659.2587883639692, error: -1.09%
    testCurvePeakPosition(curveMetrics, 0.47191011235955055) // Theoretical value: 0.45569620253164556, error: 3.56%
    testCurve(curveMetrics, [17.29490291400242, 23.14176942659936, 31.32505971228809, 41.21904386330869, 53.25091981930267, 67.58076501966158, 84.89704348836472, 106.10750167853823, 131.5261843556047, 159.51319850382652, 188.9543347170664, 218.94384261673, 247.9081630772818, 275.74062883107905, 301.64471152211996, 327.6185558868591, 353.86023417594106, 380.12690372502215, 404.9168824587027, 427.42731938450726, 447.43370850123546, 465.9600297651347, 483.1082729129504, 499.6749030482275, 516.1009878774593, 532.6888926709424, 549.2816661701511, 564.1526292672448, 577.1028953587082, 588.6300569830571, 598.3788020677783, 607.0497836387285, 614.5136138517204, 621.3231626061536, 628.3578620024015, 634.8700102697524, 640.2894479862044, 644.3361100049116, 647.1629234350479, 649.2567353335553, 650.7299638380873, 651.4438067783474, 652.0401207322536, 651.9209818478137, 651.315920762679, 649.9748538265837, 646.6096819638323, 641.3950961884141, 635.4258243261388, 629.2650936832135, 622.9703189780975, 617.6942148230028, 612.2141205762748, 606.4924302255536, 600.3087985782911, 593.5418494989418, 584.3605451328817, 572.7790547231782, 559.5722748788542, 545.5325371297035, 530.3750122445019, 513.9691797309299, 496.3525340795659, 477.52250477739796, 459.422302719303, 441.83839159218286, 423.8557287322201, 405.30003687259625, 386.99277341037265, 369.25007477184505, 351.6500656317839, 333.4216204546505, 314.52719351106987, 295.209540772184, 275.1634433842918, 254.4314798585119, 231.6546795237205, 207.04406485193815, 182.23273957950258, 157.56512503275394, 133.48030467632938, 109.69586066635965, 87.27481350086278, 66.94290640717063, 48.348736489929365, 32.17899487991838, 19.86638547076966, 11.393664824374339, 6.673609705430674, 5.2883073674248315])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 1.64342518362895) // Theoretical value: 1.6463912676373447, error: -0.18%
    testCurvePeak(curveMetrics, 1.8650670398306917) // Theoretical value: 1.8639904637936553, error: 0.058%
    testCurvePeakPosition(curveMetrics, 0.898876404494382) // Theoretical value: 0.9367088607594937, error: -4.04%
    testCurve(curveMetrics, [1.3869639272458991, 1.385465754328615, 1.3837667713643547, 1.3821010388993342, 1.380573122271013, 1.3794410761915283, 1.3787134743589728, 1.3784874461898358, 1.3787504824193089, 1.3797520585308933, 1.3815151538005388, 1.3841292008288537, 1.3875184551752673, 1.3916333549969702, 1.3963624051511438, 1.4016370248711014, 1.4073883193184065, 1.4136403920680298, 1.4203209082482093, 1.4273697893886825, 1.4346853578271086, 1.4423828559119523, 1.4505682770091861, 1.4591131744134382, 1.4679531656023057, 1.4770240691433756, 1.486235705315157, 1.4955345063113428, 1.5049043678500234, 1.5144561404817853, 1.5243151448910495, 1.5344025237909755, 1.5446632768919537, 1.5550167156247445, 1.565310075961551, 1.5755431724811544, 1.5856287347971305, 1.595581759938166, 1.605395940180011, 1.6152276817834499, 1.6251080707940395, 1.635076827209287, 1.6451433536825282, 1.655163659490348, 1.66506583963876, 1.6747327418680895, 1.6841819064649437, 1.6934445555645987, 1.7024795581668668, 1.7112764767251656, 1.7199089759749975, 1.7282992068168468, 1.7366073140310274, 1.744844288600482, 1.7529885284161413, 1.7609346523297784, 1.7688104394417645, 1.7765696774260822, 1.784166579026897, 1.79151602256133, 1.798514730172014, 1.805074818254796, 1.811224470879405, 1.8168688727509885, 1.8220669951046673, 1.8268762443430544, 1.8314442023199815, 1.835702407822191, 1.8398232405449426, 1.8437065380183875, 1.8473646608415308, 1.850749317685331, 1.8537787277361986, 1.8564137677659396, 1.8587309059336836, 1.8606564763047384, 1.8622359881266974, 1.8635039071743882, 1.8644349807897596, 1.8649600742305312, 1.8650670398306917, 1.8646658362742565, 1.863713010025459, 1.862223622054734, 1.8602882405977224, 1.857937904009115, 1.855297995642774, 1.8524487200889383, 1.8496593470100775, 1.8470420081896635])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 645.983938560381) // Theoretical value: 728.9541214572461, error: -11.38%
    testCurvePeak(curveMetrics, 1089.008326908538) // Theoretical value: 1095.0064670887089, error: -0.55%
    testCurvePeakPosition(curveMetrics, 0.5168539325842697) // Theoretical value: 0.5189873417721519, error: -0.41%
    testCurve(curveMetrics, [23.987406466941344, 32.06212903512236, 43.34657674086851, 56.96888334591617, 73.51678863873805, 93.22368322856876, 117.04869779064815, 146.26785901043186, 181.34179013106092, 220.08866399850166, 261.04327678792646, 303.0465659074928, 343.9771514583283, 383.72985640916886, 421.2053348821504, 459.2022979658239, 498.01876025049546, 537.3627452174466, 575.111914258778, 610.0968428488333, 641.9265901850052, 672.0927584734533, 700.7815350482222, 729.0822339614264, 757.6120789251935, 786.7943158403143, 816.362024537079, 843.7097238954351, 868.484667924215, 891.454404270134, 912.1178703736782, 931.4587200820307, 949.2166124669151, 966.1679036574001, 983.5748927020169, 1000.2651100935487, 1015.2613473143184, 1028.0909443933485, 1038.9527299176532, 1048.6974514951094, 1057.5065161407892, 1065.16067269228, 1072.6994709570204, 1079.035918013768, 1084.4838904748024, 1088.5341690943053, 1089.008326908538, 1086.167033606102, 1081.799476646582, 1076.846552444341, 1071.452243376437, 1067.5604215339506, 1063.175519545832, 1058.2348529584833, 1052.3344374150204, 1045.1884103905927, 1033.6230326289215, 1017.581900485973, 998.3701513889037, 977.3302810963976, 953.8872720368988, 927.7528236913748, 899.0058559079135, 867.5957749681396, 837.0982145998272, 807.1840614385028, 776.2681170067353, 744.0102535774477, 711.9982984433465, 680.788777020629, 649.6259042307624, 617.0798365579818, 583.0638206253883, 548.0310558653429, 511.45479640151643, 473.40958077453877, 431.39568102702907, 385.8274238088542, 339.76109431717515, 293.8526672772277, 248.94971671838047, 204.54612376526185, 162.65520536910356, 124.66266164043235, 89.9425859399736, 59.7865743003156, 36.85806514458568, 21.106179821034605, 12.343904569947016, 9.767725859852554])
  }, 60000)
})

describe('Test of Curve fidelity with systematic noisy data', () => {
  test('Biased_CurveFidelity_01: Test with the Pyramid', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.systematicNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.871864893812395) // Theoretical value: 10.872345897019454, error: -0.0044%
    testTotalLinearDistanceSinceStart(rower, 43.21093564779427) // Theoretical value: 43.13331321545164, error: 0.18%
    testTotalFlywheelWorkSinceStart(rower, 1611.0698023164655) // Theoretical value: 1578.3440909192273, error: 2.07%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.038191850080443) // Theoretical value: 8.073597708951855, error: -0.44%
    testCycleDuration(rower, 2.9307144059696038) // Theoretical value: 2.9353852828289133, error: -0.16%
    testCycleLinearDistance(rower, 11.30647184972544) // Theoretical value: 11.637665430710003, error: -2.85%
    testCycleLinearVelocity(rower, 3.9706549855929274) // Theoretical value: 3.964612583835829, error: 0.15%
    testCyclePower(rower, 175.28489327170814) // Theoretical value: 174.48588343261864, error: 0.46%
    testDriveDuration(rower, 0.7939612914769008) // Theoretical value: 0.7325581395348837, error: 8.38%
    testDriveLinearDistance(rower, 3.193711204305564) // Theoretical value: 2.9473762315627394, error: 8.36%
    testDriveLength(rower, 1.2891525454005721) // Theoretical value: 1.191747579580222, error: 8.17%
    testDriveFlywheelWork(rower, 528.1472773870844) // Theoretical value: 526.1146969730758, error: 0.39%
    testRecoveryDuration(rower, 2.136753114492703) // Theoretical value: 2.2028271432940296, error: -3.00%
    testRecoveryDragFactor(rower, 120.61500669633882) // Theoretical value: 120, error: 0.51%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 80, error: 8.75%
    testCurveAverage(curveMetrics, 409.71785294065444) // Theoretical value: 443.83200446254267, error: -7.69%
    testCurvePeak(curveMetrics, 810.0630085337531) // Theoretical value: 874.6564215333194, error: -7.39%
    testCurvePeakPosition(curveMetrics, 0.46511627906976744) // Theoretical value: 0.4430379746835443, error: 4.98%
    testCurve(curveMetrics, [10.764708443954042, 17.95500963982332, 27.04223524216727, 37.51498216256755, 49.66429241786445, 64.27921956940784, 82.13044176542303, 102.97253896500233, 124.86469257855316, 147.4724427518469, 170.81101000514826, 194.84811256290754, 219.743636943303, 245.34554854296113, 270.96606924816126, 296.2458698485118, 321.2714574604262, 346.15989776341394, 371.2244567735451, 396.69661064296577, 422.1792745395699, 447.48350831794596, 472.16893823021326, 496.47594112788687, 520.5851227999445, 545.2568258088245, 570.3482767858683, 595.0789650761582, 619.4668288839439, 643.3849950327849, 666.3815316731419, 688.3460540455114, 710.0070981753051, 730.845822555951, 750.4460594654895, 768.4756726690741, 783.8924020908619, 796.0208667374613, 804.2163702510662, 809.0807945065543, 810.0630085337531, 807.4107417839978, 801.7610250792792, 793.4187610326189, 781.4450640220314, 766.3553534709522, 748.6304702138141, 728.712120136601, 708.9494605994039, 689.5448437576921, 670.0051725141259, 649.8887849653923, 629.0397905874237, 607.4877852097692, 586.8532755956562, 567.2976967100301, 548.1149770780057, 528.5432765832156, 508.4011270151191, 487.62252396632334, 467.3755312967517, 447.9157786728483, 428.88268769853335, 409.5078798106402, 389.8701435965514, 369.22266818976556, 349.067861779563, 329.187534212726, 309.60528831393293, 290.31646994375546, 270.90881062537017, 250.85428437307783, 229.80830537414752, 209.18612699443875, 189.3583821839334, 170.0064626039474, 150.83633940632998, 131.8735332263813, 112.28133259526608, 94.18923871011975, 77.80350197434765, 63.15091259116134, 49.6244293546812, 38.34320102927602, 27.82785159825635, 18.772405341822452, 12.01640338259547])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 80, error: 8.75%
    testCurveAverage(curveMetrics, 1.6437887777472013) // Theoretical value: 1.6488961406132698, error: -0.31%
    testCurvePeak(curveMetrics, 1.8675380231960654) // Theoretical value: 1.8665813944474998, error: 0.051%
    testCurvePeakPosition(curveMetrics, 0.8953488372093024) // Theoretical value: 0.9113924050632911, error: -1.76%
    testCurve(curveMetrics, [1.384404016145688, 1.38272976867822, 1.3811394872100764, 1.379532027424066, 1.3780069727391087, 1.3768273883419206, 1.376231443120608, 1.3762977768013762, 1.3768183564466134, 1.3778020765495036, 1.3792140026694446, 1.3812180748838196, 1.3838298127568147, 1.3870807965071377, 1.3908464435120698, 1.3950788709861524, 1.3998020982418165, 1.4050453824588678, 1.4107931809765482, 1.4169940151939027, 1.4236351380615462, 1.4307489915843037, 1.4383311299838715, 1.446451195246847, 1.4550200311998236, 1.4639264706056867, 1.4731912148753925, 1.4828984691488523, 1.493045014700638, 1.5036405150487586, 1.514637492513444, 1.525967130958716, 1.537652687198586, 1.5497246906643543, 1.5621839519344818, 1.5749673764845151, 1.5880125342572877, 1.6011837981769779, 1.6145044584380595, 1.6279478349859426, 1.6413687053277946, 1.6545929463936886, 1.6675002457644579, 1.679969227140282, 1.6919985371352801, 1.7036289325047693, 1.714817171425563, 1.7255121896863526, 1.7355511234317953, 1.7449662596671807, 1.7540673908522277, 1.7628952174584878, 1.7714570225748, 1.7796498842888784, 1.787211475379425, 1.7941681551243949, 1.8008413983640006, 1.8073962451512973, 1.8137731254868457, 1.8198871970372417, 1.8252934036024229, 1.8300561058357379, 1.8345919295481574, 1.8390515763997413, 1.8434058681860424, 1.8475575014062169, 1.8509575628529522, 1.8537129026865613, 1.856244931440052, 1.8587303132190407, 1.8611299701445245, 1.8633459578840028, 1.8648579251036155, 1.8656924363745657, 1.866288186880909, 1.8668333158352055, 1.8672748803454913, 1.8675380231960654, 1.867050133387773, 1.8658792584107666, 1.8645131432678081, 1.8630802013005971, 1.8616251124535463, 1.8600038269377586, 1.8579617578027094, 1.8554449663622974, 1.85288790523541])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 80, error: 8.75%
    testCurveAverage(curveMetrics, 674.1911784448987) // Theoretical value: 730.6449642924404, error: -7.73%
    testCurvePeak(curveMetrics, 1336.9367063640616) // Theoretical value: 1424.0999332700853, error: -6.12%
    testCurvePeakPosition(curveMetrics, 0.4883720930232558) // Theoretical value: 0.4430379746835443, error: 10.23%
    testCurve(curveMetrics, [14.902705602447377, 24.826926325888113, 37.34909891538116, 51.75311940150449, 68.43774124797126, 88.50139000440467, 113.03049639496119, 141.72087644912577, 171.9160008142152, 203.18783785732242, 235.58493680921106, 269.12773492888493, 304.08779596575243, 340.3140988924511, 376.8721937262504, 413.2863536425725, 449.71646025831103, 486.37036594491843, 523.7209322278409, 562.1167231287883, 601.0292497958641, 640.2365782765075, 679.1352824679474, 718.1282184557352, 757.4617816185394, 798.2159005799721, 840.2320707802598, 882.4416863341181, 924.8918606375856, 967.4197453057396, 1009.3264521906758, 1050.3934531985822, 1091.7443224393282, 1132.6098162838568, 1172.3347908894573, 1210.3241140757846, 1244.8309600293424, 1274.5757148308182, 1298.4109153192196, 1317.1413277456513, 1329.6120715509844, 1335.9361181982986, 1336.9367063640616, 1332.9191027705688, 1322.2039051768625, 1305.5851527530333, 1283.7643853750417, 1257.4016460678909, 1230.4180327996608, 1203.2324868846506, 1175.2342248093496, 1145.6858308953977, 1114.3169545150733, 1081.1155666554728, 1048.8309085085612, 1017.8274619125532, 987.068141785408, 955.2871334964676, 922.1243011472474, 887.4179883532973, 853.0974742811387, 819.711005660415, 786.824717574652, 753.1061119138736, 718.6889105364178, 682.1601103032199, 646.1097987097911, 610.2191795737041, 574.7032471797739, 539.6200231112028, 504.1965066310839, 467.42831680445875, 428.55983953161075, 390.2769749280137, 353.3973117567553, 317.37372829634097, 281.6529076167067, 246.27883755347685, 209.63487699894844, 175.74574687471292, 145.06565202343407, 117.65521494265728, 92.38208387785146, 71.31850065149719, 51.703084071369304, 34.83116499799717, 22.265048492041014])
  }, 60000)

  test('Biased_CurveFidelity_02: Test with the Parabola', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.systematicNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.871796399760637) // Theoretical value: 10.872345897019454, error: -0.0051%
    testTotalLinearDistanceSinceStart(rower, 43.21662581605396) // Theoretical value: 43.13331321545164, error: 0.19%
    testTotalFlywheelWorkSinceStart(rower, 1612.333205624704) // Theoretical value: 1576.501619987966, error: 2.27%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.03812312359903) // Theoretical value: 8.073597708951855, error: -0.44%
    testCycleDuration(rower, 2.9307268176671633) // Theoretical value: 2.9353852828289133, error: -0.16%
    testCycleLinearDistance(rower, 11.30814466853048) // Theoretical value: 11.637665430710003, error: -2.83%
    testCycleLinearVelocity(rower, 3.9712256349264448) // Theoretical value: 3.964612583835829, error: 0.17%
    testCyclePower(rower, 175.3604782197886) // Theoretical value: 174.48588343261864, error: 0.50%
    testDriveDuration(rower, 0.7939658510026906) // Theoretical value: 0.7325581395348837, error: 8.38%
    testDriveLinearDistance(rower, 3.1941837213056883) // Theoretical value: 2.9473762315627403, error: 8.37%
    testDriveLength(rower, 1.2891525454005721) // Theoretical value: 1.1917475795802224, error: 8.17%
    testDriveFlywheelWork(rower, 528.288359276002) // Theoretical value: 525.5005399959887, error: 0.53%
    testRecoveryDuration(rower, 2.1367609666644727) // Theoretical value: 2.2028271432940296, error: -3.00%
    testRecoveryDragFactor(rower, 120.66855042972361) // Theoretical value: 120, error: 0.56%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 80, error: 8.75%
    testCurveAverage(curveMetrics, 409.81967102433237) // Theoretical value: 443.3153946513404, error: -7.56%
    testCurvePeak(curveMetrics, 654.7349495905909) // Theoretical value: 659.2587883639692, error: -0.69%
    testCurvePeakPosition(curveMetrics, 0.46511627906976744) // Theoretical value: 0.45569620253164556, error: 2.07%
    testCurve(curveMetrics, [15.947482321622353, 26.190135557855445, 39.14620704220799, 53.88008797311086, 70.6335080600154, 90.40030814963515, 113.85818234285097, 140.31840362246652, 167.9261008920945, 195.98667899127355, 224.37001433144016, 253.06011061592943, 281.0761121191349, 308.6414632865079, 335.3564920651903, 360.91931223309655, 385.7695350045091, 409.44510631864136, 431.8100589051876, 453.0679856008317, 473.15156976995144, 491.9340548019999, 509.6245277885793, 526.1623467525772, 541.3965671093966, 555.8622926318467, 569.534456270682, 582.2168519294149, 593.4331698052291, 603.4585016322198, 612.5063599297905, 620.5548856097528, 627.6462285270824, 633.8767068853074, 638.940062880721, 643.119344103939, 647.0188821650859, 650.2598554790864, 652.8573266767335, 654.2990256208217, 654.7349495905909, 654.1139515517895, 653.5747689261921, 653.1309439521068, 651.7261261341166, 649.0849990770238, 644.8409477279042, 639.26818859993, 633.4663914287165, 628.1524246128067, 621.7603776680651, 614.5547322794469, 606.0027156775407, 596.2477730859573, 586.1778489690403, 576.4315312204366, 565.8829269706815, 554.5387980072209, 542.1351244703537, 528.477690575326, 514.5818710170782, 500.3762980104072, 485.6965301723192, 470.5059910956347, 454.38145362963917, 436.90023880752943, 418.94324746918426, 400.1619769343591, 381.3008428462011, 361.86392199662976, 341.69950261992767, 320.51809620318613, 297.475529075596, 273.74003364918866, 250.17081683413534, 226.45973504700845, 202.61222588587958, 178.53683379811528, 153.9365625106132, 130.63399832766692, 109.05109914634181, 89.39333870473322, 70.51538743508058, 54.59178790086835, 40.828419202449226, 29.174606225588125, 20.301522242475734])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 80, error: 8.75%
    testCurveAverage(curveMetrics, 1.6414873140729156) // Theoretical value: 1.6463912676373447, error: -0.30%
    testCurvePeak(curveMetrics, 1.8649312372903566) // Theoretical value: 1.8639904637936553, error: 0.050%
    testCurvePeakPosition(curveMetrics, 0.9069767441860465) // Theoretical value: 0.9367088607594937, error: -3.17%
    testCurve(curveMetrics, [1.384240127368214, 1.3824995273522478, 1.3808870830694011, 1.3793555263648503, 1.3780917067802148, 1.3773069945410907, 1.3772899871027806, 1.3781078793501018, 1.3795279460170116, 1.3815484438007037, 1.384197379537871, 1.3875747966032672, 1.391609854224797, 1.3963029395849176, 1.4015421523552483, 1.4072905585442979, 1.4135005276619268, 1.4201679377291767, 1.4273225534902447, 1.4348687777179276, 1.4427152288924752, 1.4508932555888894, 1.4593266301088914, 1.4680761491157555, 1.4771246538590417, 1.4863487861060618, 1.4957193232357517, 1.5052685314217946, 1.5149644215399936, 1.52480587834315, 1.534797600477646, 1.544853039173696, 1.5549537371514324, 1.565117145301792, 1.575291444256988, 1.5854734270017161, 1.595620415591707, 1.6056454829151812, 1.6155877790414628, 1.6255717789724282, 1.63557377417366, 1.6455421034795594, 1.65531855457348, 1.6648966314471423, 1.6743760223403252, 1.68384100204527, 1.6932783276286967, 1.7025937131258326, 1.7115602497304039, 1.7201522569925713, 1.728602672462297, 1.7370728854953532, 1.7455030015487902, 1.7537770362987004, 1.7615641440161227, 1.7688480838437795, 1.7760356207826569, 1.7831959862059386, 1.7903106785054264, 1.7972418716742808, 1.8035759369289386, 1.8092994253973431, 1.8149071178695924, 1.8204815510604038, 1.82598566127015, 1.831285431005599, 1.8358929605182164, 1.8398759752650504, 1.8436863588260426, 1.8474218503861504, 1.8510396308817985, 1.8543898334659372, 1.8570670979040547, 1.8590585245296554, 1.8607874824135742, 1.8623433101443694, 1.8636984644682337, 1.8647191386573756, 1.8649312372903566, 1.8643926348707784, 1.8635646788599867, 1.8625184186873596, 1.8613996613340222, 1.8599225651393425, 1.857952384086935, 1.8555109371307696, 1.8530160322892792])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 80, error: 8.75%
    testCurveAverage(curveMetrics, 673.7082937039552) // Theoretical value: 728.9541214572461, error: -7.58%
    testCurvePeak(curveMetrics, 1092.955935258409) // Theoretical value: 1095.0064670887089, error: -0.19%
    testCurvePeakPosition(curveMetrics, 0.5232558139534884) // Theoretical value: 0.5189873417721519, error: 0.82%
    testCurve(curveMetrics, [22.075144960084867, 36.20785003002645, 54.05649165574544, 74.31979710673477, 97.33945167830069, 124.50897672316246, 156.81573449053127, 193.373897649949, 231.65874904631656, 270.76509136606205, 310.57238588445404, 351.13983151629856, 391.148287412182, 430.95698246474143, 470.0162596953526, 507.91834050193825, 545.2854412847698, 581.4808122538484, 616.3322358993254, 650.0931067221891, 682.6229752814895, 713.7438023067168, 743.7086447585426, 772.4463918302322, 799.710216791941, 826.2052438954778, 851.8636914926263, 876.3927056728108, 899.0301388166235, 920.1570706249582, 940.0732914975398, 958.6661010083119, 975.9608486571886, 992.0913019536331, 1006.5168144490218, 1019.6486304675681, 1032.396537655936, 1044.0867996710735, 1054.7483184366106, 1063.6100310583654, 1070.8673125852838, 1076.3720477518584, 1081.8744418046006, 1087.3955084797549, 1091.2345987317112, 1092.955935258409, 1091.8952015552095, 1088.41399891158, 1084.2158951095519, 1080.5178109330755, 1074.7766504681842, 1067.526362095483, 1057.7795591618653, 1045.6856523823901, 1032.5898807603594, 1019.619809466405, 1005.0282354926813, 988.851358801942, 970.5903025321428, 949.8022337477003, 928.0874801462732, 905.3305484726794, 881.4940897343055, 856.5474764529937, 829.6940190748086, 800.0890421310957, 769.1349588853165, 736.2484075760946, 702.9991625644136, 668.5153163630033, 632.4993212020851, 594.3654990410455, 552.4320174778903, 508.8987430605589, 465.5147244301381, 421.7457725818626, 377.6080942660047, 332.92105093863654, 287.08110398714217, 243.5530643458238, 203.22377655998105, 166.49673984552328, 131.25731829049639, 101.53649818812599, 75.85725879569134, 54.133800938062215, 37.619046195184936])
  }, 60000)

  test('Biased_CurveFidelity_03: Test with the dromedaryLeft', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.systematicNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.870053864817589) // Theoretical value: 10.870586506158714, error: -0.0049%
    testTotalLinearDistanceSinceStart(rower, 43.2156083011587) // Theoretical value: 43.13331321545164, error: 0.19%
    testTotalFlywheelWorkSinceStart(rower, 1612.3732961714293) // Theoretical value: 1575.72003995195, error: 2.33%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.02622094403736) // Theoretical value: 8.073597708951855, error: -0.59%
    testCycleDuration(rower, 2.938302767017377) // Theoretical value: 2.9353852828289133, error: 0.099%
    testCycleLinearDistance(rower, 11.344068253432079) // Theoretical value: 11.639699148683542, error: -2.54%
    testCycleLinearVelocity(rower, 3.9732045789947565) // Theoretical value: 3.9653054121283993, error: 0.20%
    testCyclePower(rower, 175.62276616590503) // Theoretical value: 174.57737526017073, error: 0.60%
    testDriveDuration(rower, 0.8125698677799402) // Theoretical value: 0.7325581395348837, error: 10.92%
    testDriveLinearDistance(rower, 3.2673853545483973) // Theoretical value: 2.9494099495362787, error: 10.78%
    testDriveLength(rower, 1.3187882360994352) // Theoretical value: 1.1925698968828315, error: 10.58%
    testDriveFlywheelWork(rower, 528.7385526529004) // Theoretical value: 525.2400133173167, error: 0.67%
    testRecoveryDuration(rower, 2.1257328992374367) // Theoretical value: 2.2028271432940296, error: -3.50%
    testRecoveryDragFactor(rower, 120.64330655371081) // Theoretical value: 120, error: 0.54%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 89) // Theoretical value: 80, error: 11.25%
    testCurveAverage(curveMetrics, 400.83164593654124) // Theoretical value: 443.107349143589, error: -9.54%
    testCurvePeak(curveMetrics, 619.1825101422114) // Theoretical value: 625.8419774650974, error: -1.06%
    testCurvePeakPosition(curveMetrics, 0.375) // Theoretical value: 0.34177215189873417, error: 9.72%
    testCurve(curveMetrics, [9.931038010937467, 17.637276305109705, 29.737575039229554, 44.72551599022698, 62.098414929070536, 81.91634669713649, 105.00694696921447, 132.3088984348298, 163.44098406821252, 195.50720386015863, 227.931939256323, 260.61133531937287, 293.23252531747266, 324.9990036689734, 355.1864803134163, 384.0884109724824, 411.3375596530961, 437.2098273072951, 461.5016665471268, 483.72042984540724, 503.79156853745593, 522.4594517128587, 539.387529027442, 554.385847467367, 567.4926193344588, 578.9035646312246, 588.7221768421429, 597.2698948005936, 604.4088495482822, 610.1036255967166, 614.2592753149465, 617.1914093227199, 618.8684043533005, 619.1825101422114, 618.0449885390351, 615.6024505965853, 611.9727664136345, 607.1306040015049, 601.0407401157912, 593.3901209860434, 583.9895411133461, 573.0530704922888, 561.1318288659056, 548.6549048415554, 536.0472948350726, 523.213969813318, 509.9203594812552, 496.51519456766516, 484.6257540121894, 474.9665542906304, 468.22165289700547, 464.61268026407294, 463.1140066458015, 463.06364550552524, 465.24313738474615, 469.9981701292467, 476.7941320573257, 485.2782579632408, 493.40930299205417, 500.5104066591276, 505.09609404996087, 508.89393759069844, 511.8459592117497, 512.1762893089884, 510.662110104042, 506.923066020812, 500.0487066962374, 490.97491803596324, 480.1675696604822, 466.78471301391085, 452.32338831050845, 435.75681675396027, 417.3448430509377, 395.2644770591875, 369.89108789719415, 343.5045291431264, 315.92180777906515, 287.3054926537776, 257.2068694395656, 225.93247149954715, 194.63644705401848, 164.77166698933718, 136.63244657292552, 109.75670274679301, 85.95877888846212, 66.36227853208581, 50.03112866982077, 37.0041885366828, 26.7360624815511])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 89) // Theoretical value: 80, error: 11.25%
    testCurveAverage(curveMetrics, 1.6393185272827708) // Theoretical value: 1.6445290145035982, error: -0.32%
    testCurvePeak(curveMetrics, 1.8619726253148292) // Theoretical value: 1.8618260995937865, error: 0.0079%
    testCurvePeakPosition(curveMetrics, 0.9204545454545454) // Theoretical value: 0.9620253164556962, error: -4.32%
    testCurve(curveMetrics, [1.3863438058805446, 1.3843708315725032, 1.3825579720758063, 1.3809102345578892, 1.379380865857788, 1.3781846906546926, 1.3775858194579438, 1.3778616290690615, 1.3790498558712592, 1.3810110659652897, 1.383711261118081, 1.387194323357147, 1.3914800056839498, 1.3965609137350816, 1.4022694294809106, 1.4086038619403207, 1.4154640223123602, 1.4228096044378402, 1.4306218925093992, 1.4388817962375127, 1.4474629735131619, 1.4563513378699144, 1.4655026566718383, 1.4748912164632557, 1.4845252363152177, 1.4943320466129548, 1.5042498993304196, 1.5142128587662107, 1.524211064755565, 1.5342028993135426, 1.5441889763847731, 1.554178998079851, 1.5641176431749622, 1.5739744355017968, 1.5837667522464303, 1.5934787640961114, 1.6030435239642689, 1.6124242432940397, 1.6215948749458116, 1.6305278677172583, 1.6392772455898077, 1.6477727696568745, 1.6559830169158813, 1.6638481797076552, 1.6713143401011554, 1.6784427817274177, 1.6853324994320495, 1.69195527626125, 1.698155364767543, 1.7039239335957328, 1.709292666628165, 1.7144424781686498, 1.719703729225991, 1.7251209665991942, 1.7306079849366862, 1.7360897888052251, 1.7415937041944207, 1.7473032024792035, 1.7535330363551995, 1.7601887651651251, 1.7669426122869412, 1.7735084597881825, 1.7798448961943074, 1.7862208350195525, 1.7927789352773993, 1.7994736669168059, 1.8060103531745269, 1.8121044509280102, 1.8177656718150337, 1.823206179031658, 1.8286874515230476, 1.8340643077892425, 1.8391418591451554, 1.8436154209976865, 1.8474859307983809, 1.8510057371335857, 1.85424961765266, 1.8571474715447205, 1.8595412415603971, 1.8610956088636064, 1.8618045800836172, 1.8619726253148292, 1.8617036533854794, 1.8611401134705579, 1.859973493262635, 1.8581838249301383, 1.855979143807796, 1.8535567055883322, 1.8511701997763021])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 89) // Theoretical value: 80, error: 11.25%
    testCurveAverage(curveMetrics, 658.4285907667947) // Theoretical value: 727.9750563299232, error: -9.55%
    testCurvePeak(curveMetrics, 981.0189800418752) // Theoretical value: 989.7552243092523, error: -0.88%
    testCurvePeakPosition(curveMetrics, 0.4090909090909091) // Theoretical value: 0.379746835443038, error: 7.73%
    testCurve(curveMetrics, [13.767833032427403, 24.416530865178725, 41.11392144068933, 61.76192277678697, 85.65736535325749, 112.8958549323556, 144.65608108936215, 182.3033543377476, 225.39326552272524, 269.99761200681087, 315.39199111745654, 361.51856495756005, 408.02719599547584, 453.8809055269326, 498.06714310842705, 541.0284190223598, 582.2335167147219, 622.066341447429, 660.2343875918922, 696.0165209727412, 729.2196418260859, 760.8845214848038, 790.4738567653746, 817.6588169611578, 842.4571148246293, 865.074148526913, 885.5852752483788, 904.3937548610008, 921.2466561176733, 936.0227512721867, 948.5324015834398, 959.225926164676, 967.9829900525339, 974.5774418736728, 978.8391042406498, 980.9494321511842, 981.0189800418752, 978.9521047377799, 974.6445838054044, 967.5391286958594, 957.3207664095418, 944.2612451254549, 929.2247788528883, 912.8784647082988, 895.9035308302888, 878.1847109321106, 859.385353955833, 840.0815031926422, 822.969824080315, 809.3068795133022, 800.3278376533696, 796.5517149405157, 796.4188842855752, 798.8408037314383, 805.1534884950373, 815.9590239185262, 830.3816585878817, 847.9282542326996, 865.2095132415594, 880.9927946496244, 892.4758118765684, 902.527703452023, 911.0064181407123, 914.8599591667173, 915.5042740388345, 912.1947084571807, 903.0931413849371, 889.697834266984, 872.8321248476783, 851.0447730444814, 827.1581042338136, 799.2060244842959, 767.5563705533447, 728.7156852789044, 683.3685808177735, 635.8288541752979, 585.7978912824686, 533.5686692428733, 478.2867813355128, 420.4819306075091, 362.37502857637406, 306.80033336163694, 254.36912495581177, 204.2726022043206, 159.88105024576333, 123.31331255383041, 92.85673135235163, 68.58936179702329, 49.49300212520465])
  }, 60000)

  test('Biased_CurveFidelity_04: Test with the dromedaryRight', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.systematicNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.873597748610582) // Theoretical value: 10.87410565563565, error: -0.0047%
    testTotalLinearDistanceSinceStart(rower, 43.090435743375565) // Theoretical value: 43.13331321545164, error: -0.099%
    testTotalFlywheelWorkSinceStart(rower, 1600.6421171720647) // Theoretical value: 1574.0746997527913, error: 1.69%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.028616511563586) // Theoretical value: 8.073597708951855, error: -0.56%
    testCycleDuration(rower, 2.923144220752742) // Theoretical value: 2.9353852828289133, error: -0.42%
    testCycleLinearDistance(rower, 11.32490300795496) // Theoretical value: 11.635631712736465, error: -2.67%
    testCycleLinearVelocity(rower, 3.9619852235002155) // Theoretical value: 3.963919755543259, error: -0.049%
    testCyclePower(rower, 174.1392163581324) // Theoretical value: 174.39442357643793, error: -0.15%
    testDriveDuration(rower, 0.7968142467162576) // Theoretical value: 0.7325581395348837, error: 8.77%
    testDriveLinearDistance(rower, 3.1885649245698438) // Theoretical value: 2.945342513589202, error: 8.26%
    testDriveLength(rower, 1.2891525454005721) // Theoretical value: 1.1909252622776132, error: 8.25%
    testDriveFlywheelWork(rower, 523.4322197080226) // Theoretical value: 524.6915665842638, error: -0.24%
    testRecoveryDuration(rower, 2.1263299740364845) // Theoretical value: 2.2028271432940296, error: -3.47%
    testRecoveryDragFactor(rower, 120.03287620668819) // Theoretical value: 120, error: 0.027%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 80, error: 8.75%
    testCurveAverage(curveMetrics, 405.914284613708) // Theoretical value: 442.5849936783782, error: -8.29%
    testCurvePeak(curveMetrics, 620.51396046455) // Theoretical value: 629.3128125136484, error: -1.40%
    testCurvePeakPosition(curveMetrics, 0.5930232558139535) // Theoretical value: 0.569620253164557, error: 4.11%
    testCurve(curveMetrics, [13.329539289516505, 23.763458128793413, 39.533818055252155, 58.733358880439006, 80.70861648846623, 105.44464018568617, 133.6843964784606, 166.20878218521193, 202.0384386362119, 238.01658133643264, 273.34730268134155, 308.36512822988976, 341.6921005543258, 371.94688698944066, 398.0618763990733, 421.2906005176558, 441.72016397668506, 459.223092451636, 473.0717167102176, 483.09070624116134, 489.6161823194709, 493.29265378793843, 493.93733407876243, 491.07365636312636, 485.878110714053, 479.66472220928483, 473.03934358238917, 466.39074629122274, 460.3440945254246, 455.784465151933, 453.7471406143064, 454.2393631233589, 456.955960145955, 462.4909419232792, 471.00243508950336, 482.0164528284845, 494.6650637989697, 508.190921908583, 522.4206262135932, 536.7327306336522, 550.0048637587835, 561.7951748563785, 571.9854713960218, 582.0093329296355, 591.6905685311772, 600.4206884717509, 606.7760375523231, 611.5204923854548, 614.4268551184651, 616.9703011810824, 619.4820631926015, 620.51396046455, 619.9931039856789, 617.7463132510959, 613.8010427820778, 609.0017494872783, 604.2118529881254, 597.761450046923, 590.2491420163399, 581.2909587942745, 570.8681399183175, 559.4400878634933, 547.0950227639531, 534.0070572412526, 519.8788682546507, 504.45947340737786, 487.65845908677795, 469.29335963877173, 449.90738434743577, 429.92373988993813, 409.4157830501786, 387.89788324258495, 365.1886001529528, 340.4017789725484, 314.37142653729825, 287.9603651272211, 261.29632761553313, 234.13635913220588, 206.61542125265098, 179.19036565305032, 152.3664227324631, 127.18760530455032, 103.96588880341966, 81.85603102853179, 63.07819467958641, 47.005238009000465, 33.67190477765709])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 80, error: 8.75%
    testCurveAverage(curveMetrics, 1.6337977859447506) // Theoretical value: 1.6438895059067662, error: -0.61%
    testCurvePeak(curveMetrics, 1.8634687491402984) // Theoretical value: 1.862932559267558, error: 0.029%
    testCurvePeakPosition(curveMetrics, 0.9186046511627907) // Theoretical value: 0.9493670886075949, error: -3.24%
    testCurve(curveMetrics, [1.3858461527080275, 1.3838300911152448, 1.3819654888149877, 1.3803563924362152, 1.3790218578048161, 1.378184306349157, 1.3781149728753943, 1.379088993673655, 1.3811920760978367, 1.384233360887388, 1.3881290319284738, 1.3929118667824094, 1.3985030813306216, 1.404850665344424, 1.4117872432430247, 1.419271956736758, 1.4271198505041673, 1.435265224930945, 1.4436990086372414, 1.4523268079289706, 1.4610147950064096, 1.4697135892739752, 1.478338584901889, 1.4868491463582165, 1.4951561367024293, 1.503204835689722, 1.5109642147302125, 1.5183341662433363, 1.525244074257919, 1.5317767363450279, 1.5380675336741518, 1.5442570748131104, 1.5504649719894819, 1.5567330982002037, 1.5631821854715833, 1.56999229802908, 1.577126326203893, 1.5845659452066014, 1.5923060328282357, 1.6003139392903738, 1.6085818554000049, 1.6170883164269279, 1.6257765917775358, 1.6345198928184383, 1.6433564282607345, 1.6521862753348986, 1.6611366634522227, 1.6702201216171582, 1.679328541353952, 1.6882734567572764, 1.6970243026557652, 1.7057554023044392, 1.714559299235009, 1.723419661795787, 1.7322317478297544, 1.740618528388044, 1.7486621290968627, 1.7565725626848996, 1.7645439892961097, 1.772453769100143, 1.780222973879751, 1.7874738816341398, 1.7942082677591877, 1.8008007882583275, 1.8073509763084932, 1.8138041540751588, 1.820027364522871, 1.8256324892438234, 1.8306186657001, 1.835362578226479, 1.8399808133139381, 1.8443900667354545, 1.8484777281726836, 1.8519276447918889, 1.8547455874124752, 1.8572118229875825, 1.8594147298522559, 1.8613334849870937, 1.8628067144754217, 1.8634687491402984, 1.863373995950972, 1.8628652041781941, 1.8620223473091015, 1.8609790053616553, 1.8595040168786092, 1.8575733117218691, 1.8552163633838583])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 80, error: 8.75%
    testCurveAverage(curveMetrics, 666.6148409574913) // Theoretical value: 726.9307477712708, error: -8.30%
    testCurvePeak(curveMetrics, 1064.636142258798) // Theoretical value: 1077.2191405614296, error: -1.17%
    testCurvePeakPosition(curveMetrics, 0.6162790697674418) // Theoretical value: 0.6075949367088608, error: 1.43%
    testCurve(curveMetrics, [18.472690741746945, 32.8845884275815, 54.63437219344933, 81.07296737986434, 111.29894625078111, 145.32214829254633, 184.2324684267772, 229.21670216352763, 279.0538905115149, 329.4704923302565, 379.44132665131013, 429.5254464132928, 477.85745549155723, 522.5298316599029, 561.9786791215932, 597.9259349514971, 630.3876143790831, 659.1069350810815, 682.973168428859, 701.6055833353779, 715.3364862433027, 724.9989167611553, 730.2066194922093, 730.1524467625226, 726.4636389234987, 721.0343299347642, 714.7455203124598, 708.137004913691, 702.1371022945312, 698.1600405071921, 697.8937454763449, 701.4623501618485, 708.4942099481249, 719.974956909757, 736.2626158456474, 756.7621184640179, 780.1492947706835, 805.262028519488, 831.853514793809, 858.940870506419, 884.727844224131, 908.4724134852727, 929.9205902324915, 951.3058324794787, 972.3584993369586, 992.0068209201575, 1007.9379224824266, 1021.3738311634186, 1031.824554374788, 1041.6145830915639, 1051.2761162971792, 1058.4450402677294, 1063.0149419002234, 1064.636142258798, 1063.2456531581245, 1060.0397289782904, 1056.5623852717758, 1050.0113621831651, 1041.5205757321182, 1030.3113508587476, 1016.2725777385891, 999.9845453951025, 981.6024130929858, 961.6403296155574, 939.6035801021973, 914.990688428869, 887.5517400789929, 856.7572043429277, 823.6088556227248, 789.0659436851671, 753.3171854802306, 715.4350027603327, 675.0429939652928, 630.3994648156007, 583.079016178619, 534.8033946660962, 485.8582404246231, 435.8058453057385, 384.884594023606, 333.9156465414823, 283.91562997574476, 236.93336432459668, 193.58680830982053, 152.33235520632988, 117.29415638414184, 87.31567563665367, 62.46866872981255])
  }, 60000)

  test('Biased_CurveFidelity_05: Test with the camel', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.systematicNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.871837797005176) // Theoretical value: 10.872345897019452, error: -0.0047%
    testTotalLinearDistanceSinceStart(rower, 43.090445738072354) // Theoretical value: 43.13331321545164, error: -0.099%
    testTotalFlywheelWorkSinceStart(rower, 1598.1369790630283) // Theoretical value: 1572.324101045934, error: 1.64%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.027432583784742) // Theoretical value: 8.073597708951855, error: -0.57%
    testCycleDuration(rower, 2.9307283178587156) // Theoretical value: 2.9353852828289133, error: -0.16%
    testCycleLinearDistance(rower, 11.324908667030675) // Theoretical value: 11.637665430710006, error: -2.69%
    testCycleLinearVelocity(rower, 3.964239917812226) // Theoretical value: 3.96461258383583, error: -0.0094%
    testCyclePower(rower, 174.43668403650005) // Theoretical value: 174.4858834326187, error: -0.028%
    testDriveDuration(rower, 0.8046949202380791) // Theoretical value: 0.7325581395348837, error: 9.85%
    testDriveLinearDistance(rower, 3.225216707762783) // Theoretical value: 2.947376231562741, error: 9.43%
    testDriveLength(rower, 1.3039703907500044) // Theoretical value: 1.1917475795802228, error: 9.42%
    testDriveFlywheelWork(rower, 523.2709351105079) // Theoretical value: 524.108033681978, error: -0.16%
    testRecoveryDuration(rower, 2.1260333976206365) // Theoretical value: 2.2028271432940296, error: -3.49%
    testRecoveryDragFactor(rower, 120.03305614875221) // Theoretical value: 120, error: 0.028%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 88) // Theoretical value: 80, error: 10.00%
    testCurveAverage(curveMetrics, 401.17257182433553) // Theoretical value: 442.2231646577722, error: -9.28%
    testCurvePeak(curveMetrics, 637.7098801611282) // Theoretical value: 659.2467843566434, error: -3.27%
    testCurvePeakPosition(curveMetrics, 0.7241379310344828) // Theoretical value: 0.7215189873417721, error: 0.36%
    testCurve(curveMetrics, [15.103057293573936, 27.53577472412284, 46.88994733259351, 70.92931095657482, 98.41373782410797, 129.60775681498174, 164.6544771429852, 205.3742324766433, 250.52957405067866, 296.38708490490404, 341.74615029071873, 386.45571599922613, 429.3086174900022, 468.03132817748536, 501.70586133304045, 531.8569450614509, 558.6440535959083, 581.4668468042885, 600.2476295941337, 613.8135644905776, 622.9890392184609, 628.6691865438902, 631.3104517353207, 630.5893624723523, 625.9451394568463, 617.4195847315689, 604.7997368520859, 588.7169221108717, 569.8007196109912, 548.6675824283609, 524.517469545508, 495.72593353109454, 461.8655068479009, 424.33463771232084, 384.5602533761495, 344.0771046075404, 304.9033775340999, 268.55624618248225, 236.27969317048488, 209.02815879381632, 189.68704398909767, 179.16505681099133, 177.81098783580774, 186.20448444572494, 203.63320127766812, 228.17595140417814, 258.8937956786397, 293.7066657579243, 330.65337377470365, 368.82914475151614, 406.8080350863507, 443.22388978406343, 475.25225023472484, 502.6911854088332, 527.6066148163952, 551.2275374625076, 573.1061054074087, 592.7877343316736, 607.8004011681578, 618.7821697703121, 626.3340463812873, 632.1256731862507, 636.4590038206683, 637.7098801611282, 635.8400074731467, 630.9620085393021, 622.5086511340864, 611.20592227459, 597.4028631209628, 580.5962974439409, 561.6266311013673, 540.2952218049732, 516.8341800231336, 488.91578424580797, 457.5022790925239, 424.1763827363309, 389.5350821075841, 353.35810177667514, 315.75179631867667, 276.963140957771, 238.36978875649015, 200.83095566652057, 165.52233995750214, 131.81120929048896, 101.76179628591261, 76.49051002827669, 55.78016466761235, 39.01320017169409])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 88) // Theoretical value: 80, error: 10.00%
    testCurveAverage(curveMetrics, 1.63342496139484) // Theoretical value: 1.6407103653124122, error: -0.44%
    testCurvePeak(curveMetrics, 1.8610254326654425) // Theoretical value: 1.861060033457537, error: -0.0019%
    testCurvePeakPosition(curveMetrics, 0.9425287356321839) // Theoretical value: 0.9746835443037974, error: -3.30%
    testCurve(curveMetrics, [1.3859874921206758, 1.3838965328895805, 1.3818693883105608, 1.3801103816204918, 1.378770741663453, 1.378079321976923, 1.3784364490475516, 1.3800000094855176, 1.382897196110424, 1.3869503226552016, 1.3921918052647542, 1.39866266437315, 1.4061555765205374, 1.414510578453551, 1.4234981757823382, 1.4331551851556454, 1.4433922291658035, 1.454072758195935, 1.4651587941725968, 1.4763561556040208, 1.4875470443329932, 1.4987215075000206, 1.5098442175147524, 1.5208161689915543, 1.531628743886391, 1.5422861189529493, 1.5527495565509355, 1.5628356411362603, 1.5724365060783698, 1.5814545018274444, 1.589935300131076, 1.5979622594212723, 1.6054664916271841, 1.6122439287141728, 1.618102943781625, 1.6229289028311156, 1.6267188823235608, 1.62953300122318, 1.6314039061616374, 1.6323057215426107, 1.6321742518640125, 1.6312821521449032, 1.6302808467928631, 1.6296936599709981, 1.6298009253898162, 1.6306825827469658, 1.632372108593257, 1.6350025308759195, 1.638597104248434, 1.6431375667176353, 1.648566354292109, 1.6547572564880768, 1.6614533239429097, 1.6686002255601926, 1.6762207056484046, 1.6842160318871495, 1.692515330414697, 1.7010466975095524, 1.7098401977058229, 1.7188631135483485, 1.7280330275789624, 1.7370601430071868, 1.7459813274831557, 1.7549314220636953, 1.7639392953633286, 1.7729421632670992, 1.78175526855079, 1.790084732599673, 1.7980424290656083, 1.8056682536062434, 1.813179542445001, 1.820417936432382, 1.827225031172142, 1.8334176235065653, 1.8389537927246564, 1.8440284606903639, 1.8485901231504795, 1.8526069430426346, 1.8559837378364812, 1.8584478138905924, 1.8599908557175917, 1.860819691071287, 1.8610254326654425, 1.8607288752234064, 1.8597112515438443, 1.8581066478471926, 1.8559748949502797, 1.853573816809944])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 88) // Theoretical value: 80, error: 10.00%
    testCurveAverage(curveMetrics, 657.7246126296787) // Theoretical value: 725.2532741058164, error: -9.31%
    testCurvePeak(curveMetrics, 1121.5831747459958) // Theoretical value: 1156.4669374353973, error: -3.02%
    testCurvePeakPosition(curveMetrics, 0.735632183908046) // Theoretical value: 0.7468354430379747, error: -1.50%
    testCurve(curveMetrics, [20.932648501675423, 38.106663171142145, 64.7957828384054, 97.89027841235702, 135.68998228961797, 178.60976963453993, 226.9657327927578, 283.41644276584867, 346.45664549742236, 411.07416303969137, 475.7761899155157, 540.5211814017109, 603.6747065318889, 662.0352647547186, 714.1773783868897, 762.2335385758596, 806.3424858300186, 845.4951017322048, 879.4580931811004, 906.2074343289099, 926.7255039412727, 942.2000309758707, 953.1804350092003, 959.0104984420294, 958.7155676880813, 952.237655101193, 939.1025231991988, 920.0677884149101, 895.9754527060479, 867.6928182381118, 833.9488403658299, 792.1513327990673, 741.5095948827106, 684.1309433948173, 622.258078049355, 558.4126778700224, 495.9920815189497, 437.62126583897145, 385.4676143850022, 341.1978595626638, 309.6023091112015, 292.2687594637978, 289.8818478180361, 303.45626775936626, 331.8815798824342, 372.0825497565113, 422.61101115365295, 480.211141849334, 541.8076607772045, 606.0370234415527, 670.6500392990415, 733.4279478690505, 789.609430863831, 838.7906253602997, 884.385132192304, 928.3862558120295, 969.9908693563004, 1008.3596178090634, 1039.2415580990414, 1063.6018469396013, 1082.325918444038, 1098.0403122634227, 1111.2455363794172, 1119.1371068552373, 1121.5831747459958, 1118.6591483590241, 1109.1580688766041, 1094.1103899382458, 1074.155695136765, 1048.3643024558519, 1018.3299180053045, 983.5631127424853, 944.3723507035988, 896.3868152467978, 841.325551317371, 782.1933221184829, 720.0907054046911, 654.6336727318343, 586.0301991601208, 514.7215438412414, 443.36562736640565, 373.71019688092616, 308.0412843352069, 245.26492320492855, 189.24755753022427, 142.12752518076326, 103.52658525928113, 72.31384634821738])
  }, 60000)

  test('Biased_CurveFidelity_06: Test with the alps', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.systematicNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.871810233198572) // Theoretical value: 10.872345897019454, error: -0.0049%
    testTotalLinearDistanceSinceStart(rower, 43.21560879100498) // Theoretical value: 43.13331321545164, error: 0.19%
    testTotalFlywheelWorkSinceStart(rower, 1612.5857911522935) // Theoretical value: 1576.151429687442, error: 2.31%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.027406416606306) // Theoretical value: 8.073597708951855, error: -0.57%
    testCycleDuration(rower, 2.930732281231686) // Theoretical value: 2.9353852828289133, error: -0.16%
    testCycleLinearDistance(rower, 11.344068762279672) // Theoretical value: 11.637665430710003, error: -2.52%
    testCycleLinearVelocity(rower, 3.970941463995535) // Theoretical value: 3.964612583835829, error: 0.16%
    testCyclePower(rower, 175.3228358475375) // Theoretical value: 174.48588343261864, error: 0.48%
    testDriveDuration(rower, 0.8047028431595216) // Theoretical value: 0.7325581395348837, error: 9.85%
    testDriveLinearDistance(rower, 3.230673304467999) // Theoretical value: 2.9473762315627403, error: 9.61%
    testDriveLength(rower, 1.3039703907500044) // Theoretical value: 1.1917475795802224, error: 9.42%
    testDriveFlywheelWork(rower, 528.0467490548174) // Theoretical value: 525.383809895814, error: 0.51%
    testRecoveryDuration(rower, 2.1260294380721643) // Theoretical value: 2.2028271432940296, error: -3.49%
    testRecoveryDragFactor(rower, 120.64332278837841) // Theoretical value: 120, error: 0.54%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 88) // Theoretical value: 80, error: 10.00%
    testCurveAverage(curveMetrics, 404.8228815064538) // Theoretical value: 443.24871408343733, error: -8.67%
    testCurvePeak(curveMetrics, 712.2315324098922) // Theoretical value: 729.2436996138313, error: -2.33%
    testCurvePeakPosition(curveMetrics, 0.47126436781609193) // Theoretical value: 0.45569620253164556, error: 3.42%
    testCurve(curveMetrics, [10.71382942111877, 18.9603825243068, 31.684449972699024, 47.25145350941501, 65.08703910990035, 85.19834797515679, 108.33728436927676, 135.3012094606961, 164.84563305302805, 194.81726290931528, 224.30637993193358, 253.42930067823923, 281.38868284650727, 306.7488718883102, 328.71106902997076, 348.2512579820335, 365.480804714503, 380.8405515439928, 394.08654376610593, 405.27478143175944, 415.89332203555205, 426.1798851341415, 436.48642048410346, 446.9834216088839, 458.4731441013147, 472.92246504795645, 490.4213361420963, 510.0554978332151, 530.6719542982638, 551.6397378461304, 573.0918916655908, 594.5370486393036, 615.05886758744, 634.4759719379626, 652.3141570108481, 668.2806691564581, 682.0511616556764, 692.9124857329803, 701.2900466732053, 707.0257828959666, 710.7027777017584, 712.2315324098922, 711.5528288273626, 709.1618753439537, 705.0458942291639, 698.4047088391153, 688.807653294501, 676.6244738279108, 662.0611789248196, 645.7795866710211, 628.035244999199, 609.200670136318, 588.875729370223, 567.6607319735227, 546.2914794210899, 526.8096827511553, 509.877737127502, 495.31626031027105, 482.0226142298204, 469.761048469311, 458.4977752523022, 450.02251715897825, 444.197410337633, 439.0551774564774, 434.1570982663161, 428.3213464665784, 420.93162355154266, 412.26658718039096, 402.22072208844963, 390.4186143388289, 377.88882821215856, 363.65823771244527, 347.7516266565829, 328.0089596796601, 306.36624055023697, 283.9388499091792, 260.58880473861876, 236.4805618466833, 211.36779767963154, 184.9552493627887, 158.73638508877104, 133.94840410121466, 110.91209624648782, 88.8403242361312, 69.78122163263899, 54.45229683777168, 40.73118661011072, 30.21351690606936])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 88) // Theoretical value: 80, error: 10.00%
    testCurveAverage(curveMetrics, 1.638122747301506) // Theoretical value: 1.6459140073984475, error: -0.47%
    testCurvePeak(curveMetrics, 1.8629838599795494) // Theoretical value: 1.862621150460448, error: 0.019%
    testCurvePeakPosition(curveMetrics, 0.9195402298850575) // Theoretical value: 0.9620253164556962, error: -4.42%
    testCurve(curveMetrics, [1.3861455755971142, 1.3841658357381397, 1.3823623487324426, 1.3807546871537317, 1.379311691064264, 1.3782348742634665, 1.377781241770618, 1.3782213267684902, 1.3796698079695167, 1.381873022114156, 1.3847521725413166, 1.3883087670943037, 1.3925739953669531, 1.3975614707588502, 1.4031061861515124, 1.4091004166465508, 1.4153631865198468, 1.4218211731709112, 1.4284671536344176, 1.4352455107980489, 1.4420654545101315, 1.4488292237966602, 1.4555703830555555, 1.4623181626329809, 1.4691767962409246, 1.476211872911827, 1.4834727928530123, 1.4910053033757884, 1.498932933739149, 1.5073637543102627, 1.5163685764357606, 1.525960548374753, 1.5359986362126608, 1.5464424771883893, 1.5572534702468788, 1.5683523960103825, 1.5796420775639346, 1.5909157807103935, 1.6021180179059544, 1.6133270117196237, 1.6245811568651163, 1.6358694490708128, 1.6470697277099748, 1.6581023102692563, 1.6689033339880792, 1.6794861366505056, 1.6899221154378878, 1.7000914501701931, 1.7099120954598743, 1.7192297382901438, 1.7280270381066132, 1.736438328365951, 1.7445266744472123, 1.7522457724603058, 1.759473490414594, 1.7659681143714916, 1.771754807229778, 1.7771694799627291, 1.7825652812773682, 1.7879276193468943, 1.7932071346957814, 1.7981225140675772, 1.8027328429358611, 1.807446769809685, 1.8123920189788125, 1.8175338580579752, 1.8226587489155148, 1.827283928583452, 1.8314586244868516, 1.8355191089330367, 1.8396798436645199, 1.843797226485468, 1.8477262908263314, 1.8510839745894287, 1.8537795133815325, 1.8562211236142416, 1.8584873284779413, 1.8605206057000208, 1.862150511617898, 1.8629569711445209, 1.8629838599795494, 1.8626094369113122, 1.8619305928479652, 1.861062158894592, 1.8597138193325797, 1.8578308007206359, 1.8554876165296994, 1.8530143048053263])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 88) // Theoretical value: 80, error: 10.00%
    testCurveAverage(curveMetrics, 665.4715251069974) // Theoretical value: 728.6866568779437, error: -8.68%
    testCurvePeak(curveMetrics, 1176.6534434936584) // Theoretical value: 1200.1994966375446, error: -1.96%
    testCurvePeakPosition(curveMetrics, 0.5057471264367817) // Theoretical value: 0.4810126582278481, error: 5.14%
    testCurve(curveMetrics, [14.850927249785974, 26.24431372267194, 43.799390682555796, 65.24266590795142, 89.77531398104253, 117.42333440899527, 149.26507818835867, 186.475012416302, 227.4325428988846, 269.21271985650355, 310.608746925623, 351.8381199701779, 391.8545623226051, 428.7004045498449, 461.2165344124288, 490.72099272016885, 517.2880763725568, 541.4871597873367, 562.9396834591947, 581.6688106895931, 599.7453924689269, 617.4618721766482, 635.3367062625948, 653.6319758145061, 673.5781050132733, 698.1337578705219, 727.5267092014216, 760.4954522853017, 795.4416693093841, 831.5217462664722, 869.018535931829, 907.2400807707388, 944.7295818048113, 981.1805937602539, 1015.8184846963105, 1048.0995886789526, 1077.3967140026677, 1102.3654082038638, 1123.5494195532501, 1140.6637935282772, 1154.5943407859743, 1165.117804534231, 1171.9771240279467, 1175.8629438626879, 1176.6534434936584, 1172.961026266727, 1164.0312865852504, 1150.3234829307369, 1132.0664177779731, 1110.2434697855367, 1085.2618842425268, 1057.839393290925, 1027.3094178209117, 994.681117792328, 961.1853760807775, 930.3291020807014, 903.3783318550927, 880.2609407526882, 859.2367769166322, 839.8987530516363, 822.181481824571, 809.1956199409213, 800.7692603627085, 793.5688622619282, 786.8628598808713, 778.488549331987, 767.2147063614312, 753.328109046677, 736.6506104162202, 716.6208271020781, 695.1944604079124, 670.5120500827996, 642.549823250991, 607.1721287847689, 567.9354603237477, 527.0532910161522, 484.3009915499355, 439.97695816327246, 393.59865258867427, 344.56367115018037, 295.7233234118789, 249.49356153813233, 206.51062511823363, 165.33736561978986, 129.77310220012828, 101.16315423519511, 75.57621236162075, 55.98607902542408])
  }, 60000)

  test('Biased_CurveFidelity_07: Test with the artificialStroke', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.systematicNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.877967529022575) // Theoretical value: 10.878538750838393, error: -0.0053%
    testTotalLinearDistanceSinceStart(rower, 43.36385169879843) // Theoretical value: 43.279900516098884, error: 0.19%
    testTotalFlywheelWorkSinceStart(rower, 1628.5275836549501) // Theoretical value: 1594.8052726033193, error: 2.11%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.024486412221671) // Theoretical value: 8.073597708951855, error: -0.61%
    testCycleDuration(rower, 2.9296441586485535) // Theoretical value: 2.9353852828289133, error: -0.20%
    testCycleLinearDistance(rower, 11.418525419771) // Theoretical value: 11.679372789786374, error: -2.23%
    testCycleLinearVelocity(rower, 3.985307907118429) // Theoretical value: 3.9788210624707614, error: 0.16%
    testCyclePower(rower, 177.2326266519301) // Theoretical value: 176.36859538921746, error: 0.49%
    testDriveDuration(rower, 0.7882962114781389) // Theoretical value: 0.7325581395348837, error: 7.61%
    testDriveLinearDistance(rower, 3.1942498762703426) // Theoretical value: 2.989083590639109, error: 6.86%
    testDriveLength(rower, 1.2891525454005706) // Theoretical value: 1.2086116106115072, error: 6.66%
    testDriveFlywheelWork(rower, 534.0067410765737) // Theoretical value: 531.6017575344398, error: 0.45%
    testRecoveryDuration(rower, 2.1413479471704147) // Theoretical value: 2.2028271432940296, error: -2.79%
    testRecoveryDragFactor(rower, 120.67604810961889) // Theoretical value: 120, error: 0.56%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 82, error: 6.10%
    testCurveAverage(curveMetrics, 414.126074483622) // Theoretical value: 437.52226077669104, error: -5.35%
    testCurvePeak(curveMetrics, 739.3140593687579) // Theoretical value: 759.5927221482012, error: -2.67%
    testCurvePeakPosition(curveMetrics, 0.4418604651162791) // Theoretical value: 0.4444444444444444, error: -0.58%
    testCurve(curveMetrics, [10.707350554392674, 18.40647469458672, 27.937441759024843, 39.60692098937901, 54.44741335021645, 74.12767520006425, 98.28770976484346, 125.04111899923316, 153.44510596134543, 183.20424765118824, 214.4106384056964, 247.0109787893581, 280.30041961786907, 313.27287256870005, 345.30304042228573, 376.53523237542373, 406.5040816928355, 434.8308731478978, 461.8225053314724, 487.7414497384272, 512.3420965468472, 535.7590601588469, 557.6809240359729, 577.9351343156645, 597.0306331414865, 615.2663063176163, 632.3876621855441, 648.058587333565, 662.4193428093869, 675.2734400973932, 686.7054610290113, 697.2598466876648, 706.7764282584367, 715.1470643506989, 722.3340064817488, 728.6820524698566, 734.118755306247, 737.6540749975653, 739.3140593687579, 738.8113784072566, 736.1984184888686, 732.3805112943106, 727.0399571527195, 719.2803109321968, 709.0269628740364, 696.1571934079585, 681.5085878006705, 666.2981785614774, 650.8618699859544, 634.9077991978713, 617.9532459588966, 600.2623715369584, 581.8581526105697, 564.1610663390566, 547.7099032830488, 531.499584349704, 514.7093396121128, 497.5353681660579, 479.3965211491721, 461.9167576639599, 445.12744941728363, 428.7494473439376, 412.26570192444814, 395.4642718918362, 377.81313676745924, 360.2300635000902, 343.07653653577347, 326.38127899385967, 309.95397093586814, 293.3843293851494, 275.9956191846815, 257.8716395093914, 240.28822702898535, 223.19916071293855, 206.52113164063624, 189.84381500517898, 172.7546306339604, 154.61528160133636, 136.7365366609385, 119.84915646876523, 104.04802069766197, 88.3442376305046, 73.91565299612007, 59.51099721097504, 46.277521165227455, 35.4047978533259, 26.78390169938635])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 82, error: 6.10%
    testCurveAverage(curveMetrics, 1.6543994179339552) // Theoretical value: 1.6708618001094913, error: -0.99%
    testCurvePeak(curveMetrics, 1.8689427245119203) // Theoretical value: 1.8679380400615606, error: 0.054%
    testCurvePeakPosition(curveMetrics, 0.8953488372093024) // Theoretical value: 0.9012345679012346, error: -0.65%
    testCurve(curveMetrics, [1.3867131339127856, 1.3848978932642384, 1.3829579606340177, 1.381063561381781, 1.379441408468035, 1.378320668095076, 1.3778139929280553, 1.377921643932168, 1.3786078793951635, 1.3800314252136823, 1.382286328570779, 1.3854175184493922, 1.3893776738616654, 1.3940932874278222, 1.399478171760942, 1.4055425711998206, 1.4122482727448273, 1.419484836319183, 1.427165407936477, 1.4353299595192277, 1.4439286465680257, 1.4529681028612398, 1.4624313502930892, 1.4722685286731605, 1.4823336652824988, 1.4926382810224479, 1.5031896910047418, 1.5139793967337136, 1.5250080589404993, 1.5362157112453516, 1.5475040815167989, 1.5589135019087517, 1.5704223371396264, 1.582012503378147, 1.5936711659169227, 1.6053237318128597, 1.6168691565122906, 1.6284186817532678, 1.6400029140921695, 1.651613238586918, 1.6631333393097318, 1.674406522492359, 1.6854143857259414, 1.6961912503859313, 1.706774356690244, 1.7171145427047338, 1.727077131802044, 1.7364473866315973, 1.745197622661081, 1.7536759869994933, 1.7619653850139156, 1.770057803794406, 1.777846543453119, 1.7849880875752386, 1.7915653117349313, 1.7979437131308216, 1.804255435252564, 1.8104718601171677, 1.8164401515375914, 1.8217304649338562, 1.8263881999003682, 1.8308808797062122, 1.835378499885639, 1.8398164782514976, 1.8440655640231651, 1.8476011817559617, 1.8504980456521183, 1.8532401565767056, 1.8560339045676624, 1.8587696009891739, 1.8613725021210452, 1.8632679982575908, 1.8645027041444222, 1.8655949968729737, 1.8667134729481536, 1.8677665546529343, 1.8686887138228574, 1.8689427245119203, 1.8685738094381446, 1.8680293867919129, 1.8674465071344433, 1.8668209693058586, 1.865994716854248, 1.86458404998394, 1.8625326854450024, 1.8603758023126737, 1.8582656321430993])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 82, error: 6.10%
    testCurveAverage(curveMetrics, 683.5851183722187) // Theoretical value: 722.5511096004805, error: -5.39%
    testCurvePeak(curveMetrics, 1226.3027050574824) // Theoretical value: 1271.7998815344654, error: -3.58%
    testCurvePeakPosition(curveMetrics, 0.47674418604651164) // Theoretical value: 0.4444444444444444, error: 7.27%
    testCurve(curveMetrics, [14.848023643184668, 25.491088026954667, 38.63630748039264, 54.699675356958586, 75.10701655926388, 102.17170680608734, 135.42218184685277, 172.2968642505412, 211.5406321329366, 252.82761899126967, 296.37689416832694, 342.21333726410796, 389.44314499112363, 436.7316087812563, 483.24406771367507, 529.236298660275, 574.084687234429, 617.2358307968711, 659.0971042156367, 700.0699153089062, 739.7854300467138, 778.4408252297205, 815.5700667706257, 850.8757098674488, 884.9986067105506, 918.3700418329576, 950.5986145158989, 981.1473490993734, 1010.1948361823844, 1037.365668064312, 1062.67950374227, 1086.9677893402268, 1109.9374903008115, 1131.371597556982, 1151.1628782912105, 1169.7705917759642, 1186.9739726718642, 1201.2096763974614, 1212.4772117940743, 1220.2306533960739, 1224.3961341359354, 1226.3027050574824, 1225.3636027827654, 1220.0369699780645, 1210.149038435371, 1195.3816408093176, 1177.0178971172434, 1156.9917308804709, 1135.8825881802331, 1113.422561412003, 1088.812228936566, 1062.4990950631304, 1034.4545053987188, 1007.02078288896, 981.2580636156043, 955.6063362131952, 928.6671235704122, 900.7737834776826, 870.7950895227964, 841.4878296999051, 812.9755210674748, 784.9891653266208, 756.6636055523936, 727.5816839863307, 696.712195148446, 665.5614910267917, 634.8624603685463, 604.862892586286, 575.2850789123511, 545.3338728677105, 513.7306562562378, 480.4839735560668, 448.01804906961206, 416.39923753230494, 385.5157788820749, 354.5839282743921, 322.82462852631824, 288.9671056471794, 255.5023111979083, 223.88174626587553, 194.3041128261011, 164.92287532596572, 137.92621798359193, 110.9632561982228, 86.19339577160902, 65.86622921209921, 49.77160402266881])
  }, 60000)

  test('Biased_CurveFidelity_08: Test with the cleanSimulatorDrive', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.871796399760637) // Theoretical value: 10.872345897019454, error: -0.0051%
    testTotalLinearDistanceSinceStart(rower, 43.21662581605396) // Theoretical value: 43.13331321545164, error: 0.19%
    testTotalFlywheelWorkSinceStart(rower, 1612.333205624704) // Theoretical value: 1576.501619987966, error: 2.27%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.03812312359903) // Theoretical value: 8.073597708951855, error: -0.44%
    testCycleDuration(rower, 2.9307268176671633) // Theoretical value: 2.9353852828289133, error: -0.16%
    testCycleLinearDistance(rower, 11.30814466853048) // Theoretical value: 11.637665430710003, error: -2.83%
    testCycleLinearVelocity(rower, 3.9712256349264448) // Theoretical value: 3.964612583835829, error: 0.17%
    testCyclePower(rower, 175.3604782197886) // Theoretical value: 174.48588343261864, error: 0.50%
    testDriveDuration(rower, 0.7939658510026906) // Theoretical value: 0.7325581395348837, error: 8.38%
    testDriveLinearDistance(rower, 3.1941837213056883) // Theoretical value: 2.9473762315627403, error: 8.37%
    testDriveLength(rower, 1.2891525454005721) // Theoretical value: 1.1917475795802224, error: 8.17%
    testDriveFlywheelWork(rower, 528.288359276002) // Theoretical value: 525.5005399959887, error: 0.53%
    testRecoveryDuration(rower, 2.1367609666644727) // Theoretical value: 2.2028271432940296, error: -3.00%
    testRecoveryDragFactor(rower, 120.66855042972361) // Theoretical value: 120, error: 0.56%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 80, error: 8.75%
    testCurveAverage(curveMetrics, 409.81967102433237) // Theoretical value: 443.3153946513404, error: -7.56%
    testCurvePeak(curveMetrics, 654.7349495905909) // Theoretical value: 659.2587883639692, error: -0.69%
    testCurvePeakPosition(curveMetrics, 0.46511627906976744) // Theoretical value: 0.45569620253164556, error: 2.07%
    testCurve(curveMetrics, [15.947482321622353, 26.190135557855445, 39.14620704220799, 53.88008797311086, 70.6335080600154, 90.40030814963515, 113.85818234285097, 140.31840362246652, 167.9261008920945, 195.98667899127355, 224.37001433144016, 253.06011061592943, 281.0761121191349, 308.6414632865079, 335.3564920651903, 360.91931223309655, 385.7695350045091, 409.44510631864136, 431.8100589051876, 453.0679856008317, 473.15156976995144, 491.9340548019999, 509.6245277885793, 526.1623467525772, 541.3965671093966, 555.8622926318467, 569.534456270682, 582.2168519294149, 593.4331698052291, 603.4585016322198, 612.5063599297905, 620.5548856097528, 627.6462285270824, 633.8767068853074, 638.940062880721, 643.119344103939, 647.0188821650859, 650.2598554790864, 652.8573266767335, 654.2990256208217, 654.7349495905909, 654.1139515517895, 653.5747689261921, 653.1309439521068, 651.7261261341166, 649.0849990770238, 644.8409477279042, 639.26818859993, 633.4663914287165, 628.1524246128067, 621.7603776680651, 614.5547322794469, 606.0027156775407, 596.2477730859573, 586.1778489690403, 576.4315312204366, 565.8829269706815, 554.5387980072209, 542.1351244703537, 528.477690575326, 514.5818710170782, 500.3762980104072, 485.6965301723192, 470.5059910956347, 454.38145362963917, 436.90023880752943, 418.94324746918426, 400.1619769343591, 381.3008428462011, 361.86392199662976, 341.69950261992767, 320.51809620318613, 297.475529075596, 273.74003364918866, 250.17081683413534, 226.45973504700845, 202.61222588587958, 178.53683379811528, 153.9365625106132, 130.63399832766692, 109.05109914634181, 89.39333870473322, 70.51538743508058, 54.59178790086835, 40.828419202449226, 29.174606225588125, 20.301522242475734])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 80, error: 8.75%
    testCurveAverage(curveMetrics, 1.6414873140729156) // Theoretical value: 1.6463912676373447, error: -0.30%
    testCurvePeak(curveMetrics, 1.8649312372903566) // Theoretical value: 1.8639904637936553, error: 0.050%
    testCurvePeakPosition(curveMetrics, 0.9069767441860465) // Theoretical value: 0.9367088607594937, error: -3.17%
    testCurve(curveMetrics, [1.384240127368214, 1.3824995273522478, 1.3808870830694011, 1.3793555263648503, 1.3780917067802148, 1.3773069945410907, 1.3772899871027806, 1.3781078793501018, 1.3795279460170116, 1.3815484438007037, 1.384197379537871, 1.3875747966032672, 1.391609854224797, 1.3963029395849176, 1.4015421523552483, 1.4072905585442979, 1.4135005276619268, 1.4201679377291767, 1.4273225534902447, 1.4348687777179276, 1.4427152288924752, 1.4508932555888894, 1.4593266301088914, 1.4680761491157555, 1.4771246538590417, 1.4863487861060618, 1.4957193232357517, 1.5052685314217946, 1.5149644215399936, 1.52480587834315, 1.534797600477646, 1.544853039173696, 1.5549537371514324, 1.565117145301792, 1.575291444256988, 1.5854734270017161, 1.595620415591707, 1.6056454829151812, 1.6155877790414628, 1.6255717789724282, 1.63557377417366, 1.6455421034795594, 1.65531855457348, 1.6648966314471423, 1.6743760223403252, 1.68384100204527, 1.6932783276286967, 1.7025937131258326, 1.7115602497304039, 1.7201522569925713, 1.728602672462297, 1.7370728854953532, 1.7455030015487902, 1.7537770362987004, 1.7615641440161227, 1.7688480838437795, 1.7760356207826569, 1.7831959862059386, 1.7903106785054264, 1.7972418716742808, 1.8035759369289386, 1.8092994253973431, 1.8149071178695924, 1.8204815510604038, 1.82598566127015, 1.831285431005599, 1.8358929605182164, 1.8398759752650504, 1.8436863588260426, 1.8474218503861504, 1.8510396308817985, 1.8543898334659372, 1.8570670979040547, 1.8590585245296554, 1.8607874824135742, 1.8623433101443694, 1.8636984644682337, 1.8647191386573756, 1.8649312372903566, 1.8643926348707784, 1.8635646788599867, 1.8625184186873596, 1.8613996613340222, 1.8599225651393425, 1.857952384086935, 1.8555109371307696, 1.8530160322892792])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 80, error: 8.75%
    testCurveAverage(curveMetrics, 673.7082937039552) // Theoretical value: 728.9541214572461, error: -7.58%
    testCurvePeak(curveMetrics, 1092.955935258409) // Theoretical value: 1095.0064670887089, error: -0.19%
    testCurvePeakPosition(curveMetrics, 0.5232558139534884) // Theoretical value: 0.5189873417721519, error: 0.82%
    testCurve(curveMetrics, [22.075144960084867, 36.20785003002645, 54.05649165574544, 74.31979710673477, 97.33945167830069, 124.50897672316246, 156.81573449053127, 193.373897649949, 231.65874904631656, 270.76509136606205, 310.57238588445404, 351.13983151629856, 391.148287412182, 430.95698246474143, 470.0162596953526, 507.91834050193825, 545.2854412847698, 581.4808122538484, 616.3322358993254, 650.0931067221891, 682.6229752814895, 713.7438023067168, 743.7086447585426, 772.4463918302322, 799.710216791941, 826.2052438954778, 851.8636914926263, 876.3927056728108, 899.0301388166235, 920.1570706249582, 940.0732914975398, 958.6661010083119, 975.9608486571886, 992.0913019536331, 1006.5168144490218, 1019.6486304675681, 1032.396537655936, 1044.0867996710735, 1054.7483184366106, 1063.6100310583654, 1070.8673125852838, 1076.3720477518584, 1081.8744418046006, 1087.3955084797549, 1091.2345987317112, 1092.955935258409, 1091.8952015552095, 1088.41399891158, 1084.2158951095519, 1080.5178109330755, 1074.7766504681842, 1067.526362095483, 1057.7795591618653, 1045.6856523823901, 1032.5898807603594, 1019.619809466405, 1005.0282354926813, 988.851358801942, 970.5903025321428, 949.8022337477003, 928.0874801462732, 905.3305484726794, 881.4940897343055, 856.5474764529937, 829.6940190748086, 800.0890421310957, 769.1349588853165, 736.2484075760946, 702.9991625644136, 668.5153163630033, 632.4993212020851, 594.3654990410455, 552.4320174778903, 508.8987430605589, 465.5147244301381, 421.7457725818626, 377.6080942660047, 332.92105093863654, 287.08110398714217, 243.5530643458238, 203.22377655998105, 166.49673984552328, 131.25731829049639, 101.53649818812599, 75.85725879569134, 54.133800938062215, 37.619046195184936])
  }, 60000)
})

describe('Test of Curve fidelity with random and systematic noisy data', () => {
  test('RandomAndSystematic_CurveFidelity_01: Test with the Pyramid', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.systematicPlusRandomNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.871917131816728) // Theoretical value: 10.872345897019454, error: -0.0039%
    testTotalLinearDistanceSinceStart(rower, 43.12370871085615) // Theoretical value: 43.13331321545164, error: -0.022%
    testTotalFlywheelWorkSinceStart(rower, 1615.2477780217823) // Theoretical value: 1578.3440909192273, error: 2.34%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.016853552775496) // Theoretical value: 8.073597708951855, error: -0.70%
    testCycleDuration(rower, 2.938763639145135) // Theoretical value: 2.9353852828289133, error: 0.12%
    testCycleLinearDistance(rower, 11.363047406707906) // Theoretical value: 11.637665430710003, error: -2.36%
    testCycleLinearVelocity(rower, 3.9663915751914534) // Theoretical value: 3.964612583835829, error: 0.045%
    testCyclePower(rower, 174.72087349418825) // Theoretical value: 174.48588343261864, error: 0.13%
    testDriveDuration(rower, 0.8152668898281412) // Theoretical value: 0.7325581395348837, error: 11.29%
    testDriveLinearDistance(rower, 3.262294255474205) // Theoretical value: 2.9473762315627394, error: 10.68%
    testDriveLength(rower, 1.3187882360994352) // Theoretical value: 1.191747579580222, error: 10.66%
    testDriveFlywheelWork(rower, 527.443311968271) // Theoretical value: 526.1146969730758, error: 0.25%
    testRecoveryDuration(rower, 2.1234967493169936) // Theoretical value: 2.2028271432940296, error: -3.60%
    testRecoveryDragFactor(rower, 120.08024120398636) // Theoretical value: 120, error: 0.067%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 89) // Theoretical value: 80, error: 11.25%
    testCurveAverage(curveMetrics, 400.0852844142142) // Theoretical value: 443.83200446254267, error: -9.86%
    testCurvePeak(curveMetrics, 805.4379840295543) // Theoretical value: 874.6564215333194, error: -7.91%
    testCurvePeakPosition(curveMetrics, 0.4772727272727273) // Theoretical value: 0.4430379746835443, error: 7.73%
    testCurve(curveMetrics, [14.529193022444153, 17.799487759760755, 20.804659907324424, 24.606198842526616, 29.970389106514986, 36.59676635578124, 45.553531196469415, 57.39425499683629, 73.9696089974023, 93.37021410032129, 115.5258087796749, 138.87534813048393, 163.73688118052485, 188.8742818017366, 215.33698287694412, 242.77154008999835, 269.6611351377606, 296.24846190121747, 322.3013675272506, 348.42517586357667, 373.3450482284634, 398.36706286145096, 422.96807879687674, 446.47357292074287, 469.3084951851898, 492.33820573778456, 516.5543928737195, 542.2631680489036, 568.3125072931182, 593.9372196676554, 618.9051878001035, 642.2153018118561, 664.8404977518461, 686.4023831934828, 707.2432829044265, 728.6341155223257, 748.6646810292438, 766.7459673153745, 781.9217550032494, 793.4743445576083, 800.9582751427681, 805.022779677, 805.4379840295543, 802.8399385597893, 797.3674698398793, 789.4133142678343, 777.8957824012604, 762.2118358308222, 743.054068679645, 722.7881709975057, 703.6359826294663, 685.6566868144563, 670.2444193726283, 654.3326981344785, 637.860877330734, 620.5659546669805, 601.7251595894087, 583.0965031448533, 562.9003692008887, 540.3396242012672, 517.9010245181714, 494.2123202040977, 469.81165712408705, 446.17704998317, 422.52446172062054, 401.4044776826998, 382.15922721714895, 363.53988130241294, 346.86527135850787, 329.6264091992893, 311.84380794309044, 294.8586406823444, 276.4591172437564, 257.13744752383235, 236.95664554282016, 215.82750495713984, 194.83564334803157, 173.60315910382863, 151.927162749424, 130.95278791121126, 110.04989577383981, 90.22458763183083, 73.13086297479386, 57.773454252875375, 43.8673193562961, 31.10239617418963, 19.886374185264554, 10.947063906794607, 5.370210704309534])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 89) // Theoretical value: 80, error: 11.25%
    testCurveAverage(curveMetrics, 1.638234348704871) // Theoretical value: 1.6488961406132698, error: -0.65%
    testCurvePeak(curveMetrics, 1.8676430404565594) // Theoretical value: 1.8665813944474998, error: 0.057%
    testCurvePeakPosition(curveMetrics, 0.8863636363636364) // Theoretical value: 0.9113924050632911, error: -2.75%
    testCurve(curveMetrics, [1.3885418714786615, 1.3870149491875277, 1.3855788898645829, 1.3842988901365638, 1.3828406829985922, 1.381201048935385, 1.3795579174022627, 1.3781067131072706, 1.3771224359885952, 1.3768480713774474, 1.3771789499661757, 1.3778983473785102, 1.3790646355846692, 1.38081877831451, 1.383463592234819, 1.3868467788900403, 1.3906677456196674, 1.3949145136402465, 1.3996379784806008, 1.4047891741523313, 1.410459514620165, 1.4167790001723224, 1.4235583186376755, 1.430822876269256, 1.4384301937035293, 1.446514507809784, 1.4550102882706861, 1.463729955740704, 1.4728135485170177, 1.482337365886755, 1.4924213336303265, 1.5030491283624539, 1.5142445858055624, 1.5259730443642647, 1.5380023280354531, 1.5502243226053063, 1.5627252156908393, 1.575416778821751, 1.5882419170558757, 1.6010925052172729, 1.6141934919041028, 1.6275328482472078, 1.6410300829555158, 1.6544420437172622, 1.667561469098399, 1.6802875709506453, 1.692441817201398, 1.7039715950278762, 1.7150540542633979, 1.7254888906870554, 1.7351942499674664, 1.744303662256681, 1.7530894638387537, 1.7618148661483348, 1.7704459203048095, 1.7788130807751226, 1.7867853699729273, 1.7942490162373559, 1.8015147332310066, 1.8086248690730806, 1.81546395752677, 1.821837488189742, 1.8273220686107452, 1.8320178108132077, 1.8361874076274198, 1.8401588359835082, 1.843907420849524, 1.8474034568456763, 1.85052490760289, 1.8531752933110177, 1.8558420121019161, 1.8585363443232361, 1.8611333845517275, 1.8634537499704273, 1.8651196959207146, 1.8661578225319368, 1.8668760165768445, 1.8673492529741864, 1.8676430404565594, 1.8676220697730708, 1.8670624900231294, 1.8660572881933852, 1.8649284775566135, 1.8635928923022027, 1.8620999822037736, 1.8603314376385112, 1.8580467775098743, 1.8553744007962516, 1.8525534621547746])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 89) // Theoretical value: 80, error: 11.25%
    testCurveAverage(curveMetrics, 658.5150941427029) // Theoretical value: 730.6449642924404, error: -9.87%
    testCurvePeak(curveMetrics, 1329.6592694174626) // Theoretical value: 1424.0999332700853, error: -6.63%
    testCurvePeakPosition(curveMetrics, 0.5) // Theoretical value: 0.4430379746835443, error: 12.86%
    testCurve(curveMetrics, [20.17439287045931, 24.68815561066858, 28.826497578400772, 34.0623337481892, 41.44427334178675, 50.547492078248254, 62.84373462772035, 79.0954081049306, 101.86520813162657, 128.55659920812673, 159.09971202918587, 191.35611268060907, 225.80374237699078, 260.80115505250444, 297.9108758719448, 336.6869283799885, 375.00904288327, 413.24127914960786, 451.1052345073742, 489.46391505527464, 526.5880755101606, 564.3980890224311, 602.1197270894896, 638.8246017846687, 675.0675096359444, 712.1743573487437, 751.5919560826799, 793.7268429680355, 837.018360532981, 880.4153337042552, 923.667305767358, 965.2811496093406, 1006.7311241450082, 1047.4315343406456, 1087.7418155944445, 1129.5463281627137, 1169.9571751415383, 1207.944462002555, 1241.8809071540556, 1270.4258261533746, 1292.9016350221918, 1310.2010175115925, 1321.7479617475428, 1328.252148728699, 1329.6592694174626, 1326.4413803071975, 1316.5433515604923, 1298.787317649772, 1274.3778930259384, 1247.1629593762118, 1220.945111128858, 1195.9934698612383, 1174.9984297988776, 1152.813074980275, 1129.2981879922445, 1103.8708376453267, 1075.1537118989804, 1046.2203271390954, 1014.0733084565741, 977.2716820760144, 940.2306435789282, 900.3745320730577, 858.4972091534289, 817.4043023452623, 775.8340960259571, 738.647996411165, 704.6662350118204, 671.6048334193446, 641.8828242313541, 610.8555175509504, 578.7328399946284, 548.005500145883, 514.5272925660552, 479.16374084610936, 441.9525066812173, 402.76818669331686, 363.73398974075997, 324.17772946649325, 283.7457081652728, 244.57031680129035, 205.4700324302912, 168.3642493246207, 136.38382894998364, 107.66619870940502, 81.68533459268622, 57.86076538873272, 36.949813471286355, 20.310902136547316, 9.948602432769258])
  }, 60000)

  test('RandomAndSystematic_CurveFidelity_02: Test with the Parabola', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.systematicPlusRandomNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.87187751362411) // Theoretical value: 10.872345897019454, error: -0.0043%
    testTotalLinearDistanceSinceStart(rower, 43.127922325802395) // Theoretical value: 43.13331321545164, error: -0.012%
    testTotalFlywheelWorkSinceStart(rower, 1615.587230822352) // Theoretical value: 1576.501619987966, error: 2.48%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.016807281291449) // Theoretical value: 8.073597708951855, error: -0.70%
    testCycleDuration(rower, 2.938776829464179) // Theoretical value: 2.9353852828289133, error: 0.12%
    testCycleLinearDistance(rower, 11.363547832376733) // Theoretical value: 11.637665430710003, error: -2.36%
    testCycleLinearVelocity(rower, 3.966548450631836) // Theoretical value: 3.964612583835829, error: 0.049%
    testCyclePower(rower, 174.74160556076006) // Theoretical value: 174.48588343261864, error: 0.15%
    testDriveDuration(rower, 0.8152752944262058) // Theoretical value: 0.7325581395348837, error: 11.29%
    testDriveLinearDistance(rower, 3.2624379260694494) // Theoretical value: 2.9473762315627403, error: 10.69%
    testDriveLength(rower, 1.3187882360994352) // Theoretical value: 1.1917475795802224, error: 10.66%
    testDriveFlywheelWork(rower, 525.5062588111109) // Theoretical value: 525.5005399959887, error: 0.0011%
    testRecoveryDuration(rower, 2.123501535037973) // Theoretical value: 2.2028271432940296, error: -3.60%
    testRecoveryDragFactor(rower, 120.09610681097756) // Theoretical value: 120, error: 0.080%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 89) // Theoretical value: 80, error: 11.25%
    testCurveAverage(curveMetrics, 398.59695037850287) // Theoretical value: 443.3153946513404, error: -10.09%
    testCurvePeak(curveMetrics, 647.3355389490132) // Theoretical value: 659.2587883639692, error: -1.81%
    testCurvePeakPosition(curveMetrics, 0.4659090909090909) // Theoretical value: 0.45569620253164556, error: 2.24%
    testCurve(curveMetrics, [16.552657338645197, 20.91882267338132, 25.916193964326006, 33.15368896942326, 42.41987098370479, 53.25210377825116, 66.95005475894142, 83.9715072036384, 105.98353180160771, 131.44337558271067, 159.6380923249317, 188.68361652508915, 218.71817740465798, 248.31248971250585, 277.9367661188018, 306.85128852277717, 334.7711065076128, 361.7082060869289, 387.26398456874426, 411.6770958934503, 433.7178886124899, 454.2172862414878, 473.0340294291931, 490.27241000296937, 505.9204924978072, 521.3747517064968, 536.6576072792848, 552.0743851712584, 566.5579124578688, 580.0834778384788, 592.2647146042606, 601.7697426508171, 610.0368620448776, 617.2391122052076, 623.4083419191683, 629.7090482509741, 635.0241384300049, 639.1024787609989, 642.7279729269354, 645.1212404159289, 646.7281838851296, 647.3355389490132, 647.1443772498196, 647.2474867733446, 647.2162042738781, 647.0233057757804, 646.727466651236, 643.4732886445596, 638.3736922366545, 632.88890574675, 627.815477501644, 623.4313383202932, 620.9617531115529, 617.5558518003165, 612.9312526516514, 606.9198106460605, 598.8319738044706, 589.6741475963886, 577.7013530251613, 563.6059670818837, 548.670669752314, 531.7728037849685, 513.9827718974908, 495.9388958490837, 476.9971448866812, 459.81938912030216, 443.9747406158765, 428.02926301619544, 412.8757717269582, 396.4350463601443, 378.9387991313759, 361.5175584217633, 342.6536223680164, 321.9413688538219, 299.75606107225605, 276.3171750031115, 251.77297660326974, 226.62187121200785, 200.38467978626633, 174.51667429784084, 148.66116172342507, 123.91138258402782, 101.51325432773427, 80.97435275128215, 61.97224175815623, 45.087007936357544, 30.441918443818167, 18.732433217200462, 10.893647292778835])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 89) // Theoretical value: 80, error: 11.25%
    testCurveAverage(curveMetrics, 1.6360047698393645) // Theoretical value: 1.6463912676373447, error: -0.63%
    testCurvePeak(curveMetrics, 1.8650135819743052) // Theoretical value: 1.8639904637936553, error: 0.055%
    testCurvePeakPosition(curveMetrics, 0.9090909090909091) // Theoretical value: 0.9367088607594937, error: -2.95%
    testCurve(curveMetrics, [1.3884314536168458, 1.3868834456296821, 1.3854140364738647, 1.3839856302012614, 1.3825100472494378, 1.3809787500571333, 1.3795694616283272, 1.3785293411175492, 1.3781526087119107, 1.3786032069266634, 1.3798158728986458, 1.3816131182919154, 1.3840386445862831, 1.3871964982006766, 1.3912793133437318, 1.3960916134761685, 1.4014022389824223, 1.4071874599380727, 1.4134130521446568, 1.4200531745602467, 1.4271480864938808, 1.4347301316347705, 1.4426642130012521, 1.4509178546539394, 1.4593913946438228, 1.4680906507648859, 1.477074091092207, 1.4861300546141718, 1.4953411661252274, 1.504698669955492, 1.514285922998102, 1.5242222281904156, 1.5344594843176023, 1.5448690252675858, 1.555316028955377, 1.5655897816269955, 1.5758325538517588, 1.5858979745421034, 1.5958400775989114, 1.605585490777238, 1.6153552579085795, 1.625201104229141, 1.6351964336861187, 1.6453293953843864, 1.655368196678482, 1.665245921963914, 1.6748251719357075, 1.6842279042651007, 1.6935602152977538, 1.7025974947033529, 1.7112521317941105, 1.7196501834841411, 1.7278509763256862, 1.7361990904701274, 1.7446340361511594, 1.7530423551240428, 1.7612238892111904, 1.7690540531683534, 1.776727606582641, 1.7844421780641297, 1.7919917372233383, 1.7991220267246941, 1.8055263449216004, 1.8113013737847403, 1.8165399742500796, 1.821624686428666, 1.8265149105066847, 1.8312000115224558, 1.8355425303754302, 1.839508128762903, 1.8434167745507986, 1.8473461642049704, 1.851106025209797, 1.8545594811003598, 1.8573453794514991, 1.8595279233603779, 1.8613226015406914, 1.8627974386051969, 1.863985987843925, 1.864797312304082, 1.8650135819743052, 1.8647082338023366, 1.8640901474294058, 1.8631468280465135, 1.8618663852039214, 1.8602280004913354, 1.8580224490174073, 1.8554167268434796, 1.8526379046531067])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 89) // Theoretical value: 80, error: 11.25%
    testCurveAverage(curveMetrics, 655.1630598948308) // Theoretical value: 728.9541214572461, error: -10.12%
    testCurvePeak(curveMetrics, 1083.7556683843989) // Theoretical value: 1095.0064670887089, error: -1.03%
    testCurvePeakPosition(curveMetrics, 0.5340909090909091) // Theoretical value: 0.5189873417721519, error: 2.91%
    testCurve(curveMetrics, [22.982230089916705, 29.011968867775405, 35.904658890156504, 45.88422912184386, 58.64589783799676, 73.54002371360203, 92.36225099977983, 115.75718649807918, 146.0614808328874, 181.2082591075908, 220.27117370920027, 260.6877597978244, 302.714409801525, 344.4582161886796, 386.687673118744, 428.3925104910053, 469.14897820639146, 508.9912517622224, 547.3639704150102, 584.6033669172373, 618.979654811481, 651.679226880038, 682.4292657892779, 711.344993317525, 738.3360131252646, 765.4253985251717, 792.6830474997681, 820.4543361856477, 847.1973694922241, 872.8508375667152, 896.8581200137203, 917.2308180008015, 936.0768487481112, 953.553585629489, 969.5969867713766, 985.8660513397857, 1000.6917098196675, 1013.5513265919058, 1025.6910581907116, 1035.7973034040297, 1044.6957722765108, 1052.0504327067024, 1058.2081777589292, 1064.9353160768505, 1071.3811209299417, 1077.4529213587289, 1083.1554405297009, 1083.7556683843989, 1081.1242876647307, 1077.555065349963, 1074.3505742480256, 1072.0838153322559, 1072.9293713747063, 1072.1999082102143, 1069.3407251968367, 1063.9561342264078, 1054.6771778879233, 1043.165440853985, 1026.4179422799482, 1005.7222594695367, 983.2133066529418, 956.7241645026854, 928.0094354967492, 898.2948033647325, 866.4843812898133, 837.6183505200911, 810.9264836232362, 783.8071913672054, 757.8510387664093, 729.2454903059838, 698.5421388469139, 667.8480748431907, 634.2881849253976, 597.0594179662836, 556.7505349951361, 513.819502622342, 468.63073180884163, 422.150641225645, 373.5142353001923, 325.43822518286044, 277.2550857262665, 231.05857536626812, 189.22985722582496, 150.8671084816708, 115.38403374524185, 83.87211462158737, 56.561767859771216, 34.75646992567216, 20.18198389452377])
  }, 60000)

  test('RandomAndSystematic_CurveFidelity_03: Test with the dromedaryLeft', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.systematicPlusRandomNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.870082187245744) // Theoretical value: 10.870586506158714, error: -0.0046%
    testTotalLinearDistanceSinceStart(rower, 43.12484538374282) // Theoretical value: 43.13331321545164, error: -0.020%
    testTotalFlywheelWorkSinceStart(rower, 1616.9202022099503) // Theoretical value: 1575.72003995195, error: 2.61%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.015600579968565) // Theoretical value: 8.073597708951855, error: -0.72%
    testCycleDuration(rower, 2.938323599081885) // Theoretical value: 2.9353852828289133, error: 0.10%
    testCycleLinearDistance(rower, 11.363670375710642) // Theoretical value: 11.639699148683542, error: -2.37%
    testCycleLinearVelocity(rower, 3.967203064035817) // Theoretical value: 3.9653054121283993, error: 0.048%
    testCyclePower(rower, 174.82813449964559) // Theoretical value: 174.57737526017073, error: 0.14%
    testDriveDuration(rower, 0.8151210975673209) // Theoretical value: 0.7325581395348837, error: 11.27%
    testDriveLinearDistance(rower, 3.2624731078653135) // Theoretical value: 2.9494099495362787, error: 10.61%
    testDriveLength(rower, 1.3187882360994352) // Theoretical value: 1.1925698968828315, error: 10.58%
    testDriveFlywheelWork(rower, 525.4507351239645) // Theoretical value: 525.2400133173167, error: 0.040%
    testRecoveryDuration(rower, 2.123202501514564) // Theoretical value: 2.2028271432940296, error: -3.61%
    testRecoveryDragFactor(rower, 120.09999216515796) // Theoretical value: 120, error: 0.083%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 89) // Theoretical value: 80, error: 11.25%
    testCurveAverage(curveMetrics, 398.48235896440696) // Theoretical value: 443.107349143589, error: -10.07%
    testCurvePeak(curveMetrics, 618.0305211167374) // Theoretical value: 625.8419774650974, error: -1.25%
    testCurvePeakPosition(curveMetrics, 0.375) // Theoretical value: 0.34177215189873417, error: 9.72%
    testCurve(curveMetrics, [17.42268615719748, 22.368025607518575, 28.56344926240156, 37.533738193378014, 49.100370808854386, 62.58978040439972, 79.45421932965492, 99.74311312802642, 125.30670957133005, 155.09432089677, 187.72926571651598, 221.13187808748773, 255.2338255341344, 288.7137010556094, 321.23899050749384, 352.81580766243013, 382.6883696556745, 411.2758167473433, 437.97878797135786, 463.24286349043143, 485.5112059891406, 505.2339588655956, 522.756600885077, 538.3478806963692, 551.7896266175502, 564.427853687441, 576.3810738436549, 587.5218934866048, 597.3597723349226, 605.768738623426, 612.5853588746269, 616.2431738312666, 617.8643262631301, 618.0305211167374, 616.9789590630941, 615.024683725365, 611.6778713486791, 607.1977515233405, 602.0192615864577, 595.2522452239106, 586.4646591088051, 576.1937004072064, 564.5655026650402, 553.3303589813712, 542.3063786559231, 530.6118222859578, 518.633751513181, 505.15899495067066, 490.5908176695184, 477.1293246337931, 466.65325516016253, 460.02360543477346, 458.3862785647137, 459.44882975243047, 463.0268652820069, 469.3211701995615, 477.0596826270402, 486.0518966244961, 494.0869950114347, 501.14880877890164, 507.0926326057667, 510.73156965405343, 512.1932971093412, 511.8755542607844, 509.23251020718124, 505.9434424065746, 501.8570553324299, 495.17872369200734, 487.4154802299995, 478.3140117397896, 466.64138409271254, 453.49199631608013, 438.38144757346964, 419.61056253792196, 397.54096963245877, 372.7407076458544, 345.3886655363705, 316.4956430340309, 285.3763681507035, 253.16498844492398, 219.68029335203656, 186.20795085038634, 155.30223486481287, 126.02893288017235, 98.32767752002454, 73.75109747501384, 52.30677967913222, 34.61925477553562, 22.647540551277963])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 89) // Theoretical value: 80, error: 11.25%
    testCurveAverage(curveMetrics, 1.6343838266409423) // Theoretical value: 1.6445290145035982, error: -0.62%
    testCurvePeak(curveMetrics, 1.8625626439300107) // Theoretical value: 1.8618260995937865, error: 0.040%
    testCurvePeakPosition(curveMetrics, 0.9318181818181818) // Theoretical value: 0.9620253164556962, error: -3.14%
    testCurve(curveMetrics, [1.3885895736993281, 1.3870207973384994, 1.3854789029117152, 1.3840224671645527, 1.3825039679547066, 1.3809820085625184, 1.3796743604148933, 1.3788583409372055, 1.3788288337991899, 1.3796789049586626, 1.381409155625701, 1.3838940092280607, 1.387096554700035, 1.3911763973683555, 1.3962547623720558, 1.4021030163273303, 1.4084792571896954, 1.4153585200092087, 1.422691712534779, 1.4304790118422526, 1.4387266363645308, 1.447333282865668, 1.4562520897133107, 1.4654832645764941, 1.4748799620944206, 1.4844343398525548, 1.4942520915373974, 1.5040177989723102, 1.5138168184641136, 1.5236199120361364, 1.5335074979860617, 1.543620764952519, 1.5539473280404759, 1.564283119733943, 1.574503842522747, 1.584495943778988, 1.594292860938455, 1.603718310978507, 1.6128447032823618, 1.6216282043796488, 1.6302927744577662, 1.6388163250269894, 1.6472561784489315, 1.6556234371326337, 1.6637521049439248, 1.6714949314850698, 1.6787521940703725, 1.685655947412543, 1.6922917512420257, 1.698370843922932, 1.7038876098366214, 1.7089928754843504, 1.7140068901231653, 1.7191495029299242, 1.7245466310077031, 1.7300576402254284, 1.7356871385748422, 1.7415062363079141, 1.7476845011129145, 1.754389266816511, 1.761516965029855, 1.7685968267963987, 1.7753217472461884, 1.7816924925072575, 1.7878900510935691, 1.794083480067146, 1.800208686562171, 1.8061864238659826, 1.8118902808400092, 1.8173466219010204, 1.82293297017888, 1.8285644489347925, 1.8341197184971827, 1.8393424336482376, 1.8439539165728023, 1.847930563134216, 1.8515780845110872, 1.854784313326897, 1.8575700825094013, 1.8598222867252656, 1.8613940476909425, 1.862203006498564, 1.8625626439300107, 1.8623888925821446, 1.861686513115865, 1.860412462982532, 1.8584767682989876, 1.8560056341781288, 1.853244099246345])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 89) // Theoretical value: 80, error: 11.25%
    testCurveAverage(curveMetrics, 654.3391378816474) // Theoretical value: 727.9750563299232, error: -10.12%
    testCurvePeak(curveMetrics, 975.1936634852298) // Theoretical value: 989.7552243092523, error: -1.47%
    testCurvePeakPosition(curveMetrics, 0.4090909090909091) // Theoretical value: 0.379746835443038, error: 7.73%
    testCurve(curveMetrics, [24.19296034372003, 31.02491671302839, 39.57405634744655, 51.947536936307436, 67.88145747128864, 86.43536065835488, 109.6209492359063, 137.53162348762254, 172.7765042254508, 213.98036282016304, 259.33092643968524, 306.0230813346242, 354.03396004130764, 401.6516865054271, 448.5314703556799, 494.6841081314565, 539.0086306277599, 582.1027313070983, 623.1087919128781, 662.6591936087679, 698.517904310043, 731.2419243001603, 761.2653924503205, 788.9398096807522, 813.8234635897869, 837.8560883829109, 861.2586251134525, 883.6433850897675, 904.2932700344998, 922.9613122556656, 939.4042409907227, 951.2457593861881, 960.1286188881198, 966.7747116632845, 971.4357418005262, 974.5041166867958, 975.1936634852298, 973.7741525029586, 970.963577323677, 965.2778295754044, 956.109096219922, 944.27564260504, 929.9840124041141, 916.1067108065719, 902.2633790133092, 886.9149715370351, 870.657548271701, 851.5242642275408, 830.2227939772066, 810.3425337386736, 795.1246995573283, 786.1770642426518, 785.6772397978358, 789.8612272906263, 798.5114205881426, 811.95267622329, 828.0263554683498, 846.4624091408496, 863.5081833829383, 879.2100911995851, 893.2522751767094, 903.2782334349029, 909.3078991519416, 912.0048321244309, 910.4517386928238, 907.7047718699389, 903.4474304219523, 894.3850881197883, 883.1433713597017, 869.2623534432316, 850.6559643125121, 829.2393423400521, 804.0440572178396, 771.8075132830073, 733.0472279519219, 688.7989457830499, 639.5140837456735, 587.0311539358297, 530.1066037319356, 470.841887728414, 408.911590440481, 346.75700590752626, 289.26014117804533, 234.71488474001362, 183.0553111050357, 137.2074609011553, 97.21093485820082, 64.2535319144422, 41.971420889098205])
  }, 60000)

  test('RandomAndSystematic_CurveFidelity_04: Test with the dromedaryRight', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.systematicPlusRandomNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.87363203984171) // Theoretical value: 10.87410565563565, error: -0.0044%
    testTotalLinearDistanceSinceStart(rower, 43.11330671289413) // Theoretical value: 43.13331321545164, error: -0.046%
    testTotalFlywheelWorkSinceStart(rower, 1609.079878520349) // Theoretical value: 1574.0746997527913, error: 2.22%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.007340622821683) // Theoretical value: 8.073597708951855, error: -0.82%
    testCycleDuration(rower, 2.93921603188696) // Theoretical value: 2.9353852828289133, error: 0.13%
    testCycleLinearDistance(rower, 11.398710017153505) // Theoretical value: 11.635631712736465, error: -2.04%
    testCycleLinearVelocity(rower, 3.965435849422265) // Theoretical value: 3.963919755543259, error: 0.038%
    testCyclePower(rower, 174.59460380659843) // Theoretical value: 174.39442357643793, error: 0.11%
    testDriveDuration(rower, 0.8260659185464245) // Theoretical value: 0.7325581395348837, error: 12.76%
    testDriveLinearDistance(rower, 3.298662062841851) // Theoretical value: 2.945342513589202, error: 12.00%
    testDriveLength(rower, 1.3336060814488675) // Theoretical value: 1.1909252622776132, error: 11.98%
    testDriveFlywheelWork(rower, 523.502509736431) // Theoretical value: 524.6915665842638, error: -0.23%
    testRecoveryDuration(rower, 2.1131501133405353) // Theoretical value: 2.2028271432940296, error: -4.07%
    testRecoveryDragFactor(rower, 120.04888380667761) // Theoretical value: 120, error: 0.041%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 392.63399111869285) // Theoretical value: 442.5849936783782, error: -11.29%
    testCurvePeak(curveMetrics, 625.897571634916) // Theoretical value: 629.3128125136484, error: -0.54%
    testCurvePeakPosition(curveMetrics, 0.6179775280898876) // Theoretical value: 0.569620253164557, error: 8.49%
    testCurve(curveMetrics, [14.702801713445341, 19.256158195649093, 25.569974799677766, 34.44987519321443, 47.04713323593151, 62.794625729108475, 81.00058020754513, 102.6180028761729, 128.1809680548693, 158.76579771555654, 193.2353191826903, 229.4829404281469, 266.14719701432927, 301.880200178328, 335.2209932999842, 365.7093265970256, 392.8262341507688, 417.16039471784023, 438.47544243777276, 456.99274038648326, 472.02108017848315, 483.0403490827991, 490.2511221085247, 494.31043240694237, 494.1024582421152, 491.34700704582275, 487.4168582876192, 482.7091484625023, 477.8994464192711, 472.78929496241625, 468.16469262557774, 463.9787106346196, 460.94206588652554, 459.86127262206907, 460.9039696535254, 464.34047169073256, 472.24491571562214, 482.8373508278416, 494.6727072844429, 507.4870085467202, 520.927612754947, 534.3027662168249, 547.3010482219406, 558.9478917385045, 569.7658386209454, 580.0349965128013, 590.2872252799899, 599.9042358339314, 606.0170974228688, 609.371469346933, 612.1801698242141, 615.020611065602, 617.6217767084004, 621.7291845766356, 624.4614207075816, 625.897571634916, 625.5979419455181, 622.6405975267043, 617.6247243479828, 609.8507753103996, 599.6366112597681, 588.1258540926929, 574.2368352307296, 558.9771015997314, 543.5161963012288, 526.1360951495894, 509.98467413110296, 495.1792737516951, 479.84169027121766, 464.7816856925492, 448.48372937339497, 430.55932273514463, 412.1642095180369, 392.0298049751545, 369.86526191983603, 345.76572013973214, 319.5755687592032, 291.81379149819605, 263.3144009034804, 233.30504743421344, 203.63635928449537, 173.75959254030056, 144.991953068236, 118.10255243062927, 93.78781728684031, 71.42290930132901, 51.821588373920406, 35.049436778283514, 21.83546706523826, 13.036625420038565])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 1.6310261500902195) // Theoretical value: 1.6438895059067662, error: -0.78%
    testCurvePeak(curveMetrics, 1.863772224779248) // Theoretical value: 1.862932559267558, error: 0.045%
    testCurvePeakPosition(curveMetrics, 0.9213483146067416) // Theoretical value: 0.9493670886075949, error: -2.95%
    testCurve(curveMetrics, [1.389580205120358, 1.3881114797142344, 1.3865334587849856, 1.384911097536171, 1.3833830796227726, 1.3819093781860965, 1.3805729311168984, 1.3796282780097382, 1.3793509042192287, 1.3800485960286542, 1.3818412178312638, 1.3846385934919274, 1.3882914035682796, 1.392845539648512, 1.3983534883492321, 1.404721653952123, 1.411771222834447, 1.419259887666563, 1.4271283957447378, 1.4352328074200174, 1.4435885060726459, 1.4521048448648535, 1.460736432866201, 1.4693701605094565, 1.478035252225356, 1.4865814101757058, 1.494917754754017, 1.5029978644266615, 1.5106891553728257, 1.517916731952286, 1.5247668963038818, 1.5313234694026223, 1.537780942029518, 1.54418537930449, 1.5506765745581528, 1.5572086354395387, 1.5638485777389717, 1.5706391830915878, 1.5776315981842302, 1.5848475530749444, 1.5922630220715797, 1.5999801288441757, 1.60807102721469, 1.6166249556393189, 1.6255122736747696, 1.6345276989952793, 1.64358849815285, 1.6525557194091247, 1.6615085314013955, 1.670494819210944, 1.679376006507733, 1.6880706980942861, 1.6966530928431405, 1.7050842416643617, 1.7137221619124494, 1.7226157948426117, 1.731582044115461, 1.7403659098247228, 1.7488829978354274, 1.7572822348320623, 1.7657679294676347, 1.7741172831897354, 1.7820933208146363, 1.7894334840790982, 1.7961755196842428, 1.8023887634396556, 1.8084309172824864, 1.8142647099041864, 1.8198998021781354, 1.8251896839683224, 1.8301284401743334, 1.8349431870195572, 1.8397637607714397, 1.8443844194879646, 1.848661282825156, 1.8522916054816225, 1.8552692904284924, 1.857858434943275, 1.8600153929673184, 1.8617751255563937, 1.8630707517898668, 1.8637328925899634, 1.863772224779248, 1.8634224399477926, 1.8626644089134574, 1.8614639532715975, 1.8598155823041926, 1.8576187647468034, 1.8550032610855736, 1.852214476747052])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 644.72183651115) // Theoretical value: 726.9307477712708, error: -11.31%
    testCurvePeak(curveMetrics, 1083.6224700083717) // Theoretical value: 1077.2191405614296, error: 0.59%
    testCurvePeakPosition(curveMetrics, 0.6404494382022472) // Theoretical value: 0.6075949367088608, error: 5.41%
    testCurve(curveMetrics, [20.43072222081333, 26.729694246573843, 35.45362560004213, 47.710014463818716, 65.08420806334583, 86.77648219474095, 111.8272084393, 141.57469860085277, 176.80653419018006, 219.1045162347231, 267.0205287874217, 317.7509358648211, 369.4898656987867, 420.472490326584, 468.7574453489275, 513.7198101230908, 554.5807729484817, 592.059014946181, 625.7607547396827, 655.8909737554595, 681.404205969653, 701.4252311683425, 716.1276753174587, 726.3249994072877, 730.3008514930532, 730.4273266197916, 728.6481154205845, 725.5108192783532, 721.9575110642696, 717.6547815113762, 713.842025333763, 710.501488897961, 708.8279243000135, 710.1110536913552, 714.7129888625835, 723.0749923008774, 738.5195397863362, 758.3632622703475, 780.4112937712755, 804.2895437125928, 829.4537749657254, 854.8738087333951, 880.0989588099328, 903.6091106864505, 926.1613637989448, 948.0832681868039, 970.1892940767517, 991.3751760251236, 1006.9025775432071, 1017.9518825190121, 1028.0806888626144, 1038.1982722638852, 1047.8898976595829, 1060.1006352044546, 1070.1533759259164, 1078.1810428519414, 1083.2741631084457, 1083.6224700083717, 1080.1533794549798, 1071.6799333515248, 1058.8190974971499, 1043.404242436571, 1023.3436286304182, 1000.2523424360435, 976.2504863481624, 948.3017859376374, 922.2720520389205, 898.3862814436849, 873.2637972014111, 848.3147380234481, 820.7828280816992, 790.0518958606084, 758.2847761582912, 723.0536642710803, 683.7555895731864, 640.4589408781338, 592.8987386901688, 542.1487139677017, 489.76883887044113, 434.3615339797731, 379.3889449839162, 323.84146802038777, 270.2319749450745, 220.0749464143453, 174.69522924987575, 132.95117110221068, 96.37859755757096, 65.1084914531462, 40.50486261334361, 24.146626330924047])
  }, 60000)

  test('RandomAndSystematic_CurveFidelity_05: Test with the camel', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.systematicPlusRandomNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.871861315653826) // Theoretical value: 10.872345897019452, error: -0.0045%
    testTotalLinearDistanceSinceStart(rower, 43.113344159504145) // Theoretical value: 43.13331321545164, error: -0.046%
    testTotalFlywheelWorkSinceStart(rower, 1607.3134449811866) // Theoretical value: 1572.324101045934, error: 2.23%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.00615085044106) // Theoretical value: 8.073597708951855, error: -0.84%
    testCycleDuration(rower, 2.9387667642081174) // Theoretical value: 2.9353852828289133, error: 0.12%
    testCycleLinearDistance(rower, 11.39873189467886) // Theoretical value: 11.637665430710006, error: -2.05%
    testCycleLinearVelocity(rower, 3.966049682451541) // Theoretical value: 3.96461258383583, error: 0.036%
    testCyclePower(rower, 174.67569592049003) // Theoretical value: 174.4858834326187, error: 0.11%
    testDriveDuration(rower, 0.8259113751545648) // Theoretical value: 0.7325581395348837, error: 12.74%
    testDriveLinearDistance(rower, 3.298668393958514) // Theoretical value: 2.947376231562741, error: 11.92%
    testDriveLength(rower, 1.3336060814488675) // Theoretical value: 1.1917475795802228, error: 11.90%
    testDriveFlywheelWork(rower, 521.8826419222428) // Theoretical value: 524.108033681978, error: -0.42%
    testRecoveryDuration(rower, 2.1128553890535526) // Theoretical value: 2.2028271432940296, error: -4.08%
    testRecoveryDragFactor(rower, 120.04957503687906) // Theoretical value: 120, error: 0.041%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 391.32217991460453) // Theoretical value: 442.2231646577722, error: -11.51%
    testCurvePeak(curveMetrics, 636.242526907713) // Theoretical value: 659.2467843566434, error: -3.49%
    testCurvePeakPosition(curveMetrics, 0.7191011235955056) // Theoretical value: 0.7215189873417721, error: -0.34%
    testCurve(curveMetrics, [15.53480349796331, 20.727889972947718, 27.943844858735137, 38.704038075495454, 55.16678784273778, 75.3681572917753, 99.09020486594441, 126.89474342713562, 159.56968813304715, 198.08590803902763, 241.9341685522296, 287.97029645681266, 334.4856863560128, 380.0130951972534, 422.8398545529683, 461.8008611875788, 496.0698610798436, 527.4724346801692, 555.240257429, 579.4146023121928, 599.187942603544, 613.9199876183727, 623.2652888439816, 628.5090410700269, 629.5084252598093, 626.8570927719956, 621.5710082435569, 613.8017053636896, 602.9223876912761, 589.1287241201293, 572.3258651190318, 552.0216206361952, 527.3693988509068, 497.2366719458444, 462.4307583639083, 425.00920722634993, 386.12834971862605, 346.7232686557573, 307.8574309317004, 270.74676852984976, 237.0682778772158, 208.23893272058564, 186.76407258195007, 175.11697073246748, 174.492357571549, 184.47320892849362, 203.39896269023438, 229.08588238996134, 259.14290507466654, 292.0103817862923, 327.17840515416367, 363.9547202536663, 401.1926820914414, 438.43894757375534, 473.35518339300864, 504.2030632304262, 532.0861616052537, 557.4189529902039, 580.2718901121946, 598.6922307082614, 613.1148775975444, 623.736685331293, 630.7975892870496, 634.5254599079029, 636.242526907713, 634.5843821638906, 631.1695916264592, 626.1640196376742, 618.0837176614275, 608.4164217548542, 595.8930018657152, 580.963705409884, 563.7767362251578, 544.1577765029971, 520.9360471236844, 494.3209792147278, 463.0565109328653, 428.8708391002624, 391.5290248958553, 352.37353508391345, 312.64112454404017, 271.03582876975383, 230.0838393313372, 190.89055699314466, 154.0570989990781, 119.62920452256412, 88.83237702458122, 62.54005831814556, 42.1136134902905, 27.02674525138273])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 1.6282806914230066) // Theoretical value: 1.6407103653124122, error: -0.76%
    testCurvePeak(curveMetrics, 1.8618559052762562) // Theoretical value: 1.861060033457537, error: 0.043%
    testCurvePeakPosition(curveMetrics, 0.9438202247191011) // Theoretical value: 0.9746835443037974, error: -3.17%
    testCurve(curveMetrics, [1.389716031393639, 1.3882290147013403, 1.3866316737458122, 1.3849495425652394, 1.3832402911630393, 1.3817020722236926, 1.380379269324603, 1.3796105739075686, 1.379736716482508, 1.3810384674729845, 1.3835813201721243, 1.3874054351162426, 1.392422998330827, 1.398605703286999, 1.4060241797747286, 1.4144452688631948, 1.4235326329574471, 1.4332381197583912, 1.4434389611106087, 1.4540728695263334, 1.4649802535988807, 1.4761147939700472, 1.4872508719707034, 1.4984612502589119, 1.5096818888945884, 1.5208149110083395, 1.531786625902831, 1.5424744918946822, 1.552748731008272, 1.562506070606661, 1.5717814219126702, 1.5806513957053807, 1.5892000395581187, 1.5974859391621687, 1.6053312254866117, 1.6123973860409442, 1.6185008556350087, 1.6235428714023075, 1.6273916632729537, 1.6300264758544813, 1.6315126031597829, 1.6319999124674849, 1.6317318340141473, 1.6309642783028984, 1.6301391134780328, 1.6298183159497366, 1.630064237859948, 1.6309338938067701, 1.6326398769584483, 1.635313217588601, 1.6389075576627663, 1.6433114499085144, 1.6485712223289197, 1.6544993058731057, 1.6611371915735689, 1.6683206068649357, 1.675919733059112, 1.6839941053117593, 1.6924308978374583, 1.7012602285686198, 1.7105148262739553, 1.7200756786451796, 1.7296090093118754, 1.7388991923311197, 1.7478915260692278, 1.7566246700543982, 1.7652017279862857, 1.773657182424169, 1.7819266976286117, 1.7899014115401752, 1.7976745851769595, 1.805401128720345, 1.8130368020926342, 1.820449502539079, 1.8274201402603825, 1.833752679511593, 1.839455853185489, 1.8446376997525669, 1.8492994416786104, 1.8532929301525922, 1.8565517395658913, 1.8590575281460626, 1.8607125415944405, 1.8616499480606696, 1.8618559052762562, 1.861328268039418, 1.8600853217788305, 1.8581155011550943, 1.8556764110924509, 1.8529064904298036])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 641.4689456726363) // Theoretical value: 725.2532741058164, error: -11.55%
    testCurvePeak(curveMetrics, 1114.7265809403184) // Theoretical value: 1156.4669374353973, error: -3.61%
    testCurvePeakPosition(curveMetrics, 0.7303370786516854) // Theoretical value: 0.7468354430379747, error: -2.21%
    testCurve(curveMetrics, [21.58896546566959, 28.775058273983003, 38.74782036736121, 53.60313982808504, 76.30892367811822, 104.13633910972715, 136.7820645900776, 175.06532980536423, 220.16415755482834, 273.56425886621327, 334.7355963202391, 399.5315544562175, 465.7455622945839, 531.4884822666238, 594.5230596739027, 653.1920432637197, 706.1716354738247, 755.9936005053866, 801.4554203501027, 842.5110534295494, 877.7985041087314, 906.2163760373883, 926.9518443022838, 941.7964434808223, 950.3574685212867, 953.3336137589889, 952.1141574764188, 946.7734736049465, 936.1869723841062, 920.5172078064586, 899.571162074191, 872.5537451181482, 838.0954695156024, 794.3285918692785, 742.3545360270361, 685.2837347751006, 624.9490644045301, 562.9200911753619, 501.00461657487836, 441.3244009557, 386.7798831660631, 339.84591997231826, 304.74888268209673, 285.60952378926856, 284.4468170803768, 300.6578147136814, 331.5533750991609, 373.62393018241943, 423.08704065575847, 477.52843700821757, 536.2151609112094, 598.0909590411002, 661.3947103049052, 725.3969344285131, 786.3078999582541, 841.1723604317442, 891.7336979219243, 938.690231024556, 982.0700759724203, 1018.5312812569937, 1048.742088339741, 1072.8743023171185, 1091.033193483093, 1103.3758097473847, 1112.0829213068644, 1114.7265809403184, 1114.141653791424, 1110.600310805949, 1101.3798778704427, 1089.0054121032363, 1071.2217049388028, 1048.8725294925587, 1022.1479709398827, 990.6117535376524, 951.9690243014527, 906.4624201738015, 851.7720093911095, 791.1113181288613, 724.0544071408759, 653.0513813438932, 580.4344236320743, 503.87119787171804, 428.11988546201934, 355.3713955115601, 286.8321195211624, 222.6692200609176, 165.23580060214655, 116.20665180408986, 78.14923913979689, 50.078031691479936])
  }, 60000)

  test('RandomAndSystematic_CurveFidelity_06: Test with the alps', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.systematicPlusRandomNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.871846572756438) // Theoretical value: 10.872345897019454, error: -0.0046%
    testTotalLinearDistanceSinceStart(rower, 43.12533510356094) // Theoretical value: 43.13331321545164, error: -0.018%
    testTotalFlywheelWorkSinceStart(rower, 1616.0008538505208) // Theoretical value: 1576.151429687442, error: 2.53%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.006139599556366) // Theoretical value: 8.073597708951855, error: -0.84%
    testCycleDuration(rower, 2.9387672394209456) // Theoretical value: 2.9353852828289133, error: 0.12%
    testCycleLinearDistance(rower, 11.400608355655624) // Theoretical value: 11.637665430710003, error: -2.04%
    testCycleLinearVelocity(rower, 3.966701932718059) // Theoretical value: 3.964612583835829, error: 0.053%
    testCyclePower(rower, 174.76189076157132) // Theoretical value: 174.48588343261864, error: 0.16%
    testDriveDuration(rower, 0.8259176501998162) // Theoretical value: 0.7325581395348837, error: 12.74%
    testDriveLinearDistance(rower, 3.2992114212508246) // Theoretical value: 2.9473762315627403, error: 11.94%
    testDriveLength(rower, 1.3336060814488675) // Theoretical value: 1.1917475795802224, error: 11.90%
    testDriveFlywheelWork(rower, 526.1975071352338) // Theoretical value: 525.383809895814, error: 0.15%
    testRecoveryDuration(rower, 2.1128495892211294) // Theoretical value: 2.2028271432940296, error: -4.08%
    testRecoveryDragFactor(rower, 120.1088725352304) // Theoretical value: 120, error: 0.091%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 394.6311815358456) // Theoretical value: 443.24871408343733, error: -10.97%
    testCurvePeak(curveMetrics, 706.9277993929408) // Theoretical value: 729.2436996138313, error: -3.06%
    testCurvePeakPosition(curveMetrics, 0.48314606741573035) // Theoretical value: 0.45569620253164556, error: 6.02%
    testCurve(curveMetrics, [14.30600099278399, 18.15805373952031, 23.41301081579777, 30.23524442264372, 39.78376500050323, 51.98975785239392, 65.86578003673752, 83.0498159107371, 103.60357817959955, 129.04521368806945, 157.4293665652546, 187.35762721577126, 217.8786936598968, 247.7811944487478, 275.6597425597037, 301.6772488470199, 325.0487587172007, 345.4971497478115, 363.90632125565435, 379.5688863329449, 393.06157078548864, 403.7293949088797, 413.4893127930729, 422.7694107330892, 431.37687487500494, 440.22479194152095, 451.44638030311404, 466.0483204099409, 484.6714737708483, 505.30931235921355, 526.8983761792186, 549.0085330685046, 570.5198805222606, 591.8497282651955, 611.8919933257637, 630.6590729362828, 648.717317853827, 665.196250755943, 679.0142728882113, 689.5904352042603, 697.2541012223584, 702.5210993425591, 705.8449675902639, 706.9277993929408, 706.6913533256725, 704.8312089274984, 701.4734220292382, 695.6026975886462, 685.5613456123455, 672.432545981417, 657.0830553375868, 641.1991821772566, 624.7858675594176, 609.493555992126, 593.3661540186722, 576.4794242862139, 559.2299149097323, 542.6081738398839, 526.8810552982567, 511.0923556457304, 495.7225855542566, 481.05571297959716, 468.03516367955353, 456.05440147905693, 445.9833742783698, 436.33384242475864, 428.7985341678313, 422.871343337495, 416.59188448947, 409.7047725903973, 401.82853418608164, 392.0034378148099, 381.0044223436468, 368.07261839683844, 351.5536625899335, 332.33160556637057, 310.6706467727761, 287.07948411724226, 262.21674119878963, 235.37893363436888, 207.88287195059058, 179.31058954881604, 150.77198219700045, 124.43522464417173, 99.96482049750043, 77.0045200270871, 56.732442250688436, 39.058118916906, 24.766644453399, 15.500228192052484])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 1.632844594588654) // Theoretical value: 1.6459140073984475, error: -0.79%
    testCurvePeak(curveMetrics, 1.8634210122622015) // Theoretical value: 1.862621150460448, error: 0.043%
    testCurvePeakPosition(curveMetrics, 0.9213483146067416) // Theoretical value: 0.9620253164556962, error: -4.23%
    testCurve(curveMetrics, [1.3898042751734687, 1.3883584513302345, 1.3868048223527925, 1.385252327956657, 1.3838216159543404, 1.3823463412082857, 1.3809217955720492, 1.3797233096572374, 1.3790304558348727, 1.3791482034944804, 1.380264963096044, 1.382294153136795, 1.3849509718253898, 1.3882997174575815, 1.3924865830531383, 1.3974605834033929, 1.4031240886986345, 1.4091402025380713, 1.4154336876440468, 1.4218930171184172, 1.4285028012595744, 1.4352394113075413, 1.4420834754341927, 1.4489410829474478, 1.4557155071983354, 1.4625173623949668, 1.469396236719424, 1.476298161000969, 1.4832945943844527, 1.4905889346222245, 1.4983336816275499, 1.5067137918366107, 1.5158221952931268, 1.5256377094143385, 1.5360230289498364, 1.546793640926309, 1.5577154284381938, 1.5689046886585312, 1.5800843693464623, 1.5911440883932377, 1.6020197697066965, 1.6130092831090173, 1.6241686335918133, 1.6354979955330382, 1.6468827626213518, 1.658121243587436, 1.6691511685925384, 1.6798624842141783, 1.690220630363468, 1.700322488027874, 1.7099642763635545, 1.7189839139942868, 1.727495141928546, 1.7355958828995843, 1.7435257209236426, 1.7512834461515792, 1.7586417029913868, 1.7654005103851862, 1.77163370930335, 1.7776531862366516, 1.7836095929403035, 1.789468251453984, 1.7950363946332544, 1.8000558444344188, 1.8046503020795275, 1.8090527829852934, 1.813545326417201, 1.8181131316602672, 1.8226718408316436, 1.8269426738550254, 1.8310131962733132, 1.8352670818290613, 1.839596793752085, 1.8439277729869186, 1.8479482057280652, 1.8513982515267806, 1.8542535086396228, 1.8568239895869003, 1.8590551456542272, 1.8609809400177482, 1.8624291835659124, 1.8632447012685172, 1.8634210122622015, 1.8632632361938566, 1.8626437488738057, 1.8616329533773404, 1.860135393367824, 1.8580333427501519, 1.8554431057939784, 1.8526121010551986])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 90) // Theoretical value: 80, error: 12.50%
    testCurveAverage(curveMetrics, 648.7741630948233) // Theoretical value: 728.6866568779437, error: -10.97%
    testCurvePeak(curveMetrics, 1170.86518211671) // Theoretical value: 1200.1994966375446, error: -2.44%
    testCurvePeakPosition(curveMetrics, 0.5168539325842697) // Theoretical value: 0.4810126582278481, error: 7.45%
    testCurve(curveMetrics, [19.882541340407077, 25.209887368971586, 32.46927630514644, 41.883442722805746, 55.053633971744105, 71.86785154756149, 90.9554912350852, 114.58576687478649, 142.87248964313704, 177.97247462746233, 217.29423883242475, 258.98335264594385, 301.7513085243205, 343.99456224449864, 383.8524930022696, 421.5820641732869, 456.0837433576946, 486.8539235719574, 515.0852662518699, 539.7063489922285, 561.489554934559, 579.4483390765704, 596.2861052475305, 612.5679678246568, 627.9620062023007, 643.8364015711862, 663.3536122980016, 688.0262783587862, 718.9105770966453, 753.208469564209, 789.4695838241865, 827.1987286103019, 864.8066977516254, 902.9482637480115, 939.8801929783926, 975.4994436103234, 1010.51697471595, 1043.6295166890748, 1072.899839153816, 1097.2377443877788, 1117.0148546672922, 1133.1730548194998, 1146.4112565387366, 1156.1789988937364, 1163.8378082856054, 1168.6956006660996, 1170.86518211671, 1168.5168755973468, 1158.749929733726, 1143.3521796140406, 1123.58855123109, 1102.2110798289964, 1079.3145509545059, 1057.8345064337611, 1034.5491514570945, 1009.578872799439, 983.48504992058, 957.9207470361048, 933.4402383597139, 908.5449544748286, 884.1755590317424, 860.8339255575493, 840.1401527729308, 820.9233907624172, 804.844031113907, 789.3509519491762, 777.6455776146169, 768.8279423247171, 759.3102969779457, 748.5071327274655, 735.7533487338776, 719.431005385346, 700.8945137487378, 678.6993235379463, 649.6529600001971, 615.2781534726662, 576.062136809761, 533.056073027127, 487.47538200229263, 438.035709175263, 387.16712748427557, 334.09950585816546, 280.95167968631324, 231.85557936700894, 186.19884800696124, 143.3541520414307, 105.53002378270169, 72.5712872527118, 45.95309970470984, 28.715910317713377])
  }, 60000)

  test('RandomAndSystematic_CurveFidelity_07: Test with the artificialStroke', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.systematicPlusRandomNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.878008468109957) // Theoretical value: 10.878538750838393, error: -0.0049%
    testTotalLinearDistanceSinceStart(rower, 43.27020016099601) // Theoretical value: 43.279900516098884, error: -0.022%
    testTotalFlywheelWorkSinceStart(rower, 1633.549424179826) // Theoretical value: 1594.8052726033193, error: 2.43%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.013883035041726) // Theoretical value: 8.073597708951855, error: -0.74%
    testCycleDuration(rower, 2.9296753337381833) // Theoretical value: 2.9353852828289133, error: -0.19%
    testCycleLinearDistance(rower, 11.436948186880828) // Theoretical value: 11.679372789786374, error: -2.08%
    testCycleLinearVelocity(rower, 3.9789014720935434) // Theoretical value: 3.9788210624707614, error: 0.0020%
    testCyclePower(rower, 176.3792885206322) // Theoretical value: 176.36859538921746, error: 0.0061%
    testDriveDuration(rower, 0.7908750865406251) // Theoretical value: 0.7325581395348837, error: 7.96%
    testDriveLinearDistance(rower, 3.189149013649464) // Theoretical value: 2.989083590639109, error: 6.69%
    testDriveLength(rower, 1.2891525454005721) // Theoretical value: 1.2086116106115072, error: 6.66%
    testDriveFlywheelWork(rower, 531.7249713077751) // Theoretical value: 531.6017575344398, error: 0.023%
    testRecoveryDuration(rower, 2.1388002471975582) // Theoretical value: 2.2028271432940296, error: -2.91%
    testRecoveryDragFactor(rower, 120.09885203361785) // Theoretical value: 120, error: 0.082%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 82, error: 6.10%
    testCurveAverage(curveMetrics, 412.3948217277128) // Theoretical value: 437.52226077669104, error: -5.74%
    testCurvePeak(curveMetrics, 733.8721416372246) // Theoretical value: 759.5927221482012, error: -3.39%
    testCurvePeakPosition(curveMetrics, 0.45348837209302323) // Theoretical value: 0.4444444444444444, error: 2.03%
    testCurve(curveMetrics, [15.607293536636876, 17.951458358426095, 21.959618864432837, 27.308804233720426, 35.63737055092484, 47.65301578829755, 65.25750652113861, 88.08427542095289, 115.22336135746863, 144.20383500806304, 175.46224308928373, 208.09167320151914, 242.39526039439554, 277.6121360936971, 312.1736987654006, 345.9303395065067, 378.1713366141556, 409.19078399358017, 437.80695752330496, 464.0444700746007, 488.46572889640635, 511.50496116126925, 532.7764601866512, 553.2505675909873, 573.3276351834398, 593.1905019830994, 612.0815075280958, 630.1291853018702, 646.7655560675543, 660.616660379942, 673.0242855519946, 684.0140023167709, 693.7086819181683, 703.5835844658034, 712.2368182431345, 719.4370568484586, 725.5969882188942, 730.274544187635, 733.0830404065895, 733.8721416372246, 732.5639813079624, 730.3552398578985, 726.8060508254569, 721.8528357450318, 714.7326182469353, 703.830174280005, 690.0855138496354, 675.1276415290254, 660.4852293376005, 646.2778730716624, 633.9257031631803, 621.1127246220034, 607.6283345202372, 592.9577383382966, 577.2920367490533, 561.7130362676442, 544.322322635056, 524.7069944044388, 505.13056035584094, 483.9870857942371, 462.91828697469333, 442.4200309715571, 422.1387663370027, 403.62695926785995, 387.0531036510293, 371.2492068605614, 357.2137183680378, 342.3503483143521, 327.42613205629937, 313.15659183662285, 297.39766846711234, 281.0641463466285, 263.50055651426646, 245.34579134479398, 227.03640276942096, 208.81641181722043, 189.83287806939123, 171.26203199495714, 151.59379736539282, 132.65467024134549, 115.42964475310583, 99.03334390045242, 83.14398624355684, 67.19628396602307, 51.98308962578219, 38.784134659608156, 29.12246572222782])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 82, error: 6.10%
    testCurveAverage(curveMetrics, 1.649234224199937) // Theoretical value: 1.6708618001094913, error: -1.29%
    testCurvePeak(curveMetrics, 1.8690058004328232) // Theoretical value: 1.8679380400615606, error: 0.057%
    testCurvePeakPosition(curveMetrics, 0.9069767441860465) // Theoretical value: 0.9012345679012346, error: 0.64%
    testCurve(curveMetrics, [1.3896973351308561, 1.3882553877115635, 1.386588696866058, 1.3846713203193861, 1.3826375288641661, 1.380748075879229, 1.379320459396708, 1.37846812426413, 1.378298260191661, 1.378752992741478, 1.3798992045477678, 1.3819019322687032, 1.3850452475154647, 1.3891173218706718, 1.3938690076625133, 1.3993066756856014, 1.4053767889887399, 1.4120474535643501, 1.419332280171349, 1.427123486076077, 1.435370501172926, 1.4441052545959265, 1.4532022134801286, 1.4625974643741975, 1.472349876918337, 1.48220707610019, 1.492315065361454, 1.5026575248222993, 1.5133300538392778, 1.5244181907048184, 1.5358488647530568, 1.547511437574953, 1.5592636436918008, 1.5708904896467613, 1.582559085256502, 1.5940992467363957, 1.6055527128901388, 1.6168096457714527, 1.6281795361273517, 1.6396374846759822, 1.6512579833963403, 1.6629531473751769, 1.674480388510487, 1.6857308795353412, 1.6966392808070698, 1.707123879515041, 1.7173546769140313, 1.727049109038713, 1.7360959923202655, 1.7446111016855956, 1.7528163919613717, 1.7609810855646921, 1.7691227970417438, 1.777080183586306, 1.7846227089962978, 1.7916897401589642, 1.7986265033199595, 1.8054845973904292, 1.8121167806170824, 1.818315898265862, 1.8236648199633452, 1.8282872797357184, 1.832445116153466, 1.8364565101128534, 1.840306888372991, 1.8439919563929095, 1.8471960823718276, 1.8500203136667526, 1.8528992547946304, 1.8558958763501865, 1.8588269093196765, 1.8615192673313292, 1.8635401726652039, 1.8649955169496837, 1.8661951437138895, 1.86725288133837, 1.868182219858763, 1.8688712992670895, 1.8690058004328232, 1.8687895865289248, 1.8684733776244793, 1.8679820838753884, 1.8673285562724962, 1.8663281411356571, 1.8647028371198349, 1.8625660410121903, 1.8601374988228447])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 87) // Theoretical value: 82, error: 6.10%
    testCurveAverage(curveMetrics, 680.859838724758) // Theoretical value: 722.5511096004805, error: -5.77%
    testCurvePeak(curveMetrics, 1217.0224783579836) // Theoretical value: 1271.7998815344654, error: -4.31%
    testCurvePeakPosition(curveMetrics, 0.4883720930232558) // Theoretical value: 0.4444444444444444, error: 9.88%
    testCurve(curveMetrics, [21.689414236469304, 24.921208783364804, 30.44895930490923, 37.813718014649304, 49.27356595374734, 65.79680985953436, 90.01101387382059, 121.42136591668593, 158.8121584924341, 198.8214690821652, 242.12020966706967, 287.5622852862068, 335.72840342953106, 385.63582700927293, 435.1292437164654, 484.06263339364136, 531.4732187383819, 577.7968045601349, 621.3935472964334, 662.24876182719, 701.1292980918334, 738.6670021648742, 774.231931233349, 809.1828773221637, 844.1388730962188, 879.2311595147735, 913.4184549133277, 946.8683619040003, 978.7697537851024, 1007.0560541658507, 1033.663584916268, 1058.5194920466233, 1081.6747270283595, 1105.252761508909, 1127.1568475648564, 1146.8540703963772, 1164.9842128997598, 1180.7149271039193, 1193.5908046720297, 1203.284272387835, 1209.6521224833803, 1214.5465448236444, 1217.0224783579836, 1216.8496156955528, 1212.6434353918344, 1201.5252976366296, 1185.1215846802938, 1165.9785917901108, 1146.6657596397397, 1127.5035521345765, 1111.155363790061, 1093.767760062899, 1074.9691387282585, 1053.7334465051408, 1030.2484785050858, 1006.4154839942782, 979.0325558400896, 947.3503965402404, 915.3555648233294, 880.041412655025, 844.2077944734443, 808.8709149255803, 773.5461207132898, 741.2433570045168, 712.2964928151345, 684.5805512681226, 659.8437811389128, 633.3550987724398, 606.6876360874053, 581.1860274414669, 552.8107889156004, 523.2063237802813, 491.0438725839735, 457.5688009605133, 423.6942322945641, 389.9130466364445, 354.6424075538532, 320.0666962495374, 283.3296865855572, 247.90366635145492, 215.6772182098294, 184.9925121123151, 155.25713979492127, 125.41031574553162, 96.9330147074507, 72.23801214703003, 54.17179054809888])
  }, 60000)

  test('RandomAndSystematic_CurveFidelity_08: Test with the cleanSimulatorDrive', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicPlusRandomNoise)

    const results = simulateStrokeChain(rower, stream, 3)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 10.87187751362411) // Theoretical value: 10.872345897019454, error: -0.0043%
    testTotalLinearDistanceSinceStart(rower, 43.127922325802395) // Theoretical value: 43.13331321545164, error: -0.012%
    testTotalFlywheelWorkSinceStart(rower, 1615.587230822352) // Theoretical value: 1576.501619987966, error: 2.48%
    testTotalNumberOfStrokes(rower, 4) // Theoretical value: 4, error: 0%
    testDriveLastStartTime(rower, 8.016807281291449) // Theoretical value: 8.073597708951855, error: -0.70%
    testCycleDuration(rower, 2.938776829464179) // Theoretical value: 2.9353852828289133, error: 0.12%
    testCycleLinearDistance(rower, 11.363547832376733) // Theoretical value: 11.637665430710003, error: -2.36%
    testCycleLinearVelocity(rower, 3.966548450631836) // Theoretical value: 3.964612583835829, error: 0.049%
    testCyclePower(rower, 174.74160556076006) // Theoretical value: 174.48588343261864, error: 0.15%
    testDriveDuration(rower, 0.8152752944262058) // Theoretical value: 0.7325581395348837, error: 11.29%
    testDriveLinearDistance(rower, 3.2624379260694494) // Theoretical value: 2.9473762315627403, error: 10.69%
    testDriveLength(rower, 1.3187882360994352) // Theoretical value: 1.1917475795802224, error: 10.66%
    testDriveFlywheelWork(rower, 525.5062588111109) // Theoretical value: 525.5005399959887, error: 0.0011%
    testRecoveryDuration(rower, 2.123501535037973) // Theoretical value: 2.2028271432940296, error: -3.60%
    testRecoveryDragFactor(rower, 120.09610681097756) // Theoretical value: 120, error: 0.080%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 89) // Theoretical value: 80, error: 11.25%
    testCurveAverage(curveMetrics, 398.59695037850287) // Theoretical value: 443.3153946513404, error: -10.09%
    testCurvePeak(curveMetrics, 647.3355389490132) // Theoretical value: 659.2587883639692, error: -1.81%
    testCurvePeakPosition(curveMetrics, 0.4659090909090909) // Theoretical value: 0.45569620253164556, error: 2.24%
    testCurve(curveMetrics, [16.552657338645197, 20.91882267338132, 25.916193964326006, 33.15368896942326, 42.41987098370479, 53.25210377825116, 66.95005475894142, 83.9715072036384, 105.98353180160771, 131.44337558271067, 159.6380923249317, 188.68361652508915, 218.71817740465798, 248.31248971250585, 277.9367661188018, 306.85128852277717, 334.7711065076128, 361.7082060869289, 387.26398456874426, 411.6770958934503, 433.7178886124899, 454.2172862414878, 473.0340294291931, 490.27241000296937, 505.9204924978072, 521.3747517064968, 536.6576072792848, 552.0743851712584, 566.5579124578688, 580.0834778384788, 592.2647146042606, 601.7697426508171, 610.0368620448776, 617.2391122052076, 623.4083419191683, 629.7090482509741, 635.0241384300049, 639.1024787609989, 642.7279729269354, 645.1212404159289, 646.7281838851296, 647.3355389490132, 647.1443772498196, 647.2474867733446, 647.2162042738781, 647.0233057757804, 646.727466651236, 643.4732886445596, 638.3736922366545, 632.88890574675, 627.815477501644, 623.4313383202932, 620.9617531115529, 617.5558518003165, 612.9312526516514, 606.9198106460605, 598.8319738044706, 589.6741475963886, 577.7013530251613, 563.6059670818837, 548.670669752314, 531.7728037849685, 513.9827718974908, 495.9388958490837, 476.9971448866812, 459.81938912030216, 443.9747406158765, 428.02926301619544, 412.8757717269582, 396.4350463601443, 378.9387991313759, 361.5175584217633, 342.6536223680164, 321.9413688538219, 299.75606107225605, 276.3171750031115, 251.77297660326974, 226.62187121200785, 200.38467978626633, 174.51667429784084, 148.66116172342507, 123.91138258402782, 101.51325432773427, 80.97435275128215, 61.97224175815623, 45.087007936357544, 30.441918443818167, 18.732433217200462, 10.893647292778835])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 89) // Theoretical value: 80, error: 11.25%
    testCurveAverage(curveMetrics, 1.6360047698393645) // Theoretical value: 1.6463912676373447, error: -0.63%
    testCurvePeak(curveMetrics, 1.8650135819743052) // Theoretical value: 1.8639904637936553, error: 0.055%
    testCurvePeakPosition(curveMetrics, 0.9090909090909091) // Theoretical value: 0.9367088607594937, error: -2.95%
    testCurve(curveMetrics, [1.3884314536168458, 1.3868834456296821, 1.3854140364738647, 1.3839856302012614, 1.3825100472494378, 1.3809787500571333, 1.3795694616283272, 1.3785293411175492, 1.3781526087119107, 1.3786032069266634, 1.3798158728986458, 1.3816131182919154, 1.3840386445862831, 1.3871964982006766, 1.3912793133437318, 1.3960916134761685, 1.4014022389824223, 1.4071874599380727, 1.4134130521446568, 1.4200531745602467, 1.4271480864938808, 1.4347301316347705, 1.4426642130012521, 1.4509178546539394, 1.4593913946438228, 1.4680906507648859, 1.477074091092207, 1.4861300546141718, 1.4953411661252274, 1.504698669955492, 1.514285922998102, 1.5242222281904156, 1.5344594843176023, 1.5448690252675858, 1.555316028955377, 1.5655897816269955, 1.5758325538517588, 1.5858979745421034, 1.5958400775989114, 1.605585490777238, 1.6153552579085795, 1.625201104229141, 1.6351964336861187, 1.6453293953843864, 1.655368196678482, 1.665245921963914, 1.6748251719357075, 1.6842279042651007, 1.6935602152977538, 1.7025974947033529, 1.7112521317941105, 1.7196501834841411, 1.7278509763256862, 1.7361990904701274, 1.7446340361511594, 1.7530423551240428, 1.7612238892111904, 1.7690540531683534, 1.776727606582641, 1.7844421780641297, 1.7919917372233383, 1.7991220267246941, 1.8055263449216004, 1.8113013737847403, 1.8165399742500796, 1.821624686428666, 1.8265149105066847, 1.8312000115224558, 1.8355425303754302, 1.839508128762903, 1.8434167745507986, 1.8473461642049704, 1.851106025209797, 1.8545594811003598, 1.8573453794514991, 1.8595279233603779, 1.8613226015406914, 1.8627974386051969, 1.863985987843925, 1.864797312304082, 1.8650135819743052, 1.8647082338023366, 1.8640901474294058, 1.8631468280465135, 1.8618663852039214, 1.8602280004913354, 1.8580224490174073, 1.8554167268434796, 1.8526379046531067])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 89) // Theoretical value: 80, error: 11.25%
    testCurveAverage(curveMetrics, 655.1630598948308) // Theoretical value: 728.9541214572461, error: -10.12%
    testCurvePeak(curveMetrics, 1083.7556683843989) // Theoretical value: 1095.0064670887089, error: -1.03%
    testCurvePeakPosition(curveMetrics, 0.5340909090909091) // Theoretical value: 0.5189873417721519, error: 2.91%
    testCurve(curveMetrics, [22.982230089916705, 29.011968867775405, 35.904658890156504, 45.88422912184386, 58.64589783799676, 73.54002371360203, 92.36225099977983, 115.75718649807918, 146.0614808328874, 181.2082591075908, 220.27117370920027, 260.6877597978244, 302.714409801525, 344.4582161886796, 386.687673118744, 428.3925104910053, 469.14897820639146, 508.9912517622224, 547.3639704150102, 584.6033669172373, 618.979654811481, 651.679226880038, 682.4292657892779, 711.344993317525, 738.3360131252646, 765.4253985251717, 792.6830474997681, 820.4543361856477, 847.1973694922241, 872.8508375667152, 896.8581200137203, 917.2308180008015, 936.0768487481112, 953.553585629489, 969.5969867713766, 985.8660513397857, 1000.6917098196675, 1013.5513265919058, 1025.6910581907116, 1035.7973034040297, 1044.6957722765108, 1052.0504327067024, 1058.2081777589292, 1064.9353160768505, 1071.3811209299417, 1077.4529213587289, 1083.1554405297009, 1083.7556683843989, 1081.1242876647307, 1077.555065349963, 1074.3505742480256, 1072.0838153322559, 1072.9293713747063, 1072.1999082102143, 1069.3407251968367, 1063.9561342264078, 1054.6771778879233, 1043.165440853985, 1026.4179422799482, 1005.7222594695367, 983.2133066529418, 956.7241645026854, 928.0094354967492, 898.2948033647325, 866.4843812898133, 837.6183505200911, 810.9264836232362, 783.8071913672054, 757.8510387664093, 729.2454903059838, 698.5421388469139, 667.8480748431907, 634.2881849253976, 597.0594179662836, 556.7505349951361, 513.819502622342, 468.63073180884163, 422.150641225645, 373.5142353001923, 325.43822518286044, 277.2550857262665, 231.05857536626812, 189.22985722582496, 150.8671084816708, 115.38403374524185, 83.87211462158737, 56.561767859771216, 34.75646992567216, 20.18198389452377])
  }, 60000)
})

/**
 * A session of 200 strokes of the cleanSimulatorDrive, the series the testers downstream use. At the end of the stream the rower is in the last
 * recovery, so the drive values are those of the 200th drive, the recovery values those of the 199th recovery, and the cycle values those of the
 * 199th recovery and the 200th drive. The theoretical work is that of 200 drives of 525.5005399959887 J each. The curves of the last drive show
 * the rower with a cyclic error filter that has long settled; their perfect values are those of the 200th drive's impulses.
 * As these are the longest sessions in this tester, they also check every stroke the rower completes against the truth: from the 20th on, the
 * cycle, the drive and recovery durations, the cycle velocity and power, the work and the drag factor have to stay within bounds, and the cycle
 * velocity and the work may not drift. The distance may never decrease
 */
describe('Test of Rower totals over a session of 200 strokes', () => {
  test('Totals_01: Rower totals over 200 strokes with clean data', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.noNoise)

    const results = simulateStrokeChain(rower, stream, 200)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 589.144773045899) // Theoretical value: 589.144773045899, error: 0%
    testTotalLinearDistanceSinceStart(rower, 2335.7586953385826) // Theoretical value: 2335.758695338353, error: 9.8e-12%
    testTotalFlywheelWorkSinceStart(rower, 104943.91509240125) // Theoretical value: 105100.10799919773, error: -0.15%
    testTotalNumberOfStrokes(rower, 201) // Theoretical value: 201, error: 0%
    testDriveLastStartTime(rower, 586.3110832397597) // Theoretical value: 586.3444984262478, error: -0.0057%
    testCycleDuration(rower, 2.93088774523153) // Theoretical value: 2.9353852828289133, error: -0.15%
    testCycleLinearDistance(rower, 11.287222149835946) // Theoretical value: 11.637665430710003, error: -3.01%
    testCycleLinearVelocity(rower, 3.96366036030986) // Theoretical value: 3.964612583835829, error: -0.024%
    testCyclePower(rower, 174.36018918866893) // Theoretical value: 174.48588343261864, error: -0.072%
    testDriveDuration(rower, 0.7775977397034239) // Theoretical value: 0.7325581395348837, error: 6.15%
    testDriveLinearDistance(rower, 3.1149801387537526) // Theoretical value: 2.9473762315627403, error: 5.69%
    testDriveLength(rower, 1.259516854701849) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveFlywheelWork(rower, 524.6279668140342) // Theoretical value: 525.5005399959887, error: -0.17%
    testRecoveryDuration(rower, 2.153290005528106) // Theoretical value: 2.2028271432940296, error: -2.25%
    testRecoveryDragFactor(rower, 119.99999999993776) // Theoretical value: 120, error: -5.2e-11%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 416.4003606151089) // Theoretical value: 443.30065156953697, error: -6.07%
    testCurvePeak(curveMetrics, 653.9519494094657) // Theoretical value: 659.2754846744546, error: -0.81%
    testCurvePeakPosition(curveMetrics, 0.47619047619047616) // Theoretical value: 0.45569620253164556, error: 4.50%
    testCurve(curveMetrics, [13.911412936698133, 23.037604671109477, 35.171799684055344, 50.39285637189199, 68.67893787373167, 89.88951507112925, 113.78013953201675, 139.9833375104193, 167.94545228321192, 196.97839103281592, 226.32991517178098, 255.3852215253763, 283.6699503752476, 311.00225185718426, 337.23445529445536, 362.3595378746345, 386.37076443612375, 409.27146982745415, 431.0667895824343, 451.7634870575336, 471.369789752361, 489.8952277223208, 507.35047576355106, 523.7472009340037, 539.0979166710229, 553.4165381773054, 566.7201787571612, 579.0183963861473, 590.3240137060134, 600.6514618853491, 610.0202519159957, 618.4359522367632, 625.8932908910307, 632.4191530615597, 638.0523127867459, 642.8235705519872, 646.7257572225725, 649.7764575764807, 651.9883197453341, 653.3745814178632, 653.9519494094657, 653.7313990479759, 652.7190132351136, 650.9339312679734, 648.4008012508851, 645.1105540691609, 641.050047790799, 636.2216226699358, 630.663578292974, 624.382172817081, 617.3860024693661, 609.6885672280883, 601.2932262097715, 592.2068071234442, 582.4356471102524, 571.985594062548, 560.8620073281817, 549.0697588414711, 536.6132336924311, 523.4963305502991, 509.7224618982266, 495.29455335191363, 480.2150426029184, 464.4858778095433, 448.1085150420534, 431.0839147395254, 413.41253765879566, 395.09433919541897, 376.1287632473772, 356.51473417808376, 336.25064792048613, 315.3343613553023, 293.76318016743227, 271.5342772171798, 248.6527093056786, 225.14959506841944, 201.14558410826817, 176.78307330260324, 152.53618110470669, 128.926249136875, 106.48883707942083, 85.74304347240088, 67.02681608180357, 50.5674915330212, 36.541484108724944])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 1.6372093127351603) // Theoretical value: 1.647256313739076, error: -0.61%
    testCurvePeak(curveMetrics, 1.8646757538027916) // Theoretical value: 1.8640110599824027, error: 0.036%
    testCurvePeakPosition(curveMetrics, 0.9285714285714286) // Theoretical value: 0.9367088607594937, error: -0.87%
    testCurve(curveMetrics, [1.384424985607984, 1.3824911903779185, 1.3806816988907809, 1.3791231335497034, 1.377946743734827, 1.3772812530346936, 1.3772430767370232, 1.3779232767899778, 1.3793643845569674, 1.381563058063004, 1.3844844726652041, 1.3880710077077212, 1.3922699637477394, 1.3970488339508593, 1.4023667827977788, 1.408191913208124, 1.414491971609457, 1.4212358481672918, 1.4283927716114282, 1.4359324274157614, 1.443825060132108, 1.4520415619024065, 1.4605535456221024, 1.469333403770324, 1.4783543553386882, 1.4875904045493071, 1.4970161524091026, 1.506607880773199, 1.516342572654429, 1.5261979223949607, 1.5361518653562076, 1.5461849355441182, 1.556279772419442, 1.5664155962339135, 1.5765713288963326, 1.5867285715528452, 1.5968730980860304, 1.606989072136358, 1.6170611626110416, 1.6270767901346137, 1.637022130262041, 1.646884106214286, 1.656649741870499, 1.6663078956213657, 1.6758483935325197, 1.6852582288844293, 1.6945241393347963, 1.7036343253031505, 1.7125822847821406, 1.7213579566806996, 1.7299522119242103, 1.738356488398197, 1.7465617189022302, 1.7545594569294707, 1.762341476280497, 1.7698997478173466, 1.7772264164336595, 1.7843137793911357, 1.7911542644893075, 1.7977404088064548, 1.8040648388025082, 1.8101202495860127, 1.8158993851303313, 1.8213950188303758, 1.826599933584866, 1.8315069027337358, 1.8361086704249598, 1.8403979320825878, 1.8443673150565947, 1.8480093583250852, 1.851316492415379, 1.8542810186107965, 1.8568950875233194, 1.859150639022218, 1.8610386746376026, 1.8625483918733752, 1.8636668097454614, 1.8643866260305049, 1.8646757538027916, 1.8645103535037513, 1.8638860922044154, 1.8628116632661118, 1.8613313779671021, 1.8595090094407876, 1.8574149692877007])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 684.5772435092609) // Theoretical value: 728.9367835278296, error: -6.09%
    testCurvePeak(curveMetrics, 1087.1778697852471) // Theoretical value: 1094.9696433373078, error: -0.71%
    testCurvePeakPosition(curveMetrics, 0.5357142857142857) // Theoretical value: 0.5189873417721519, error: 3.22%
    testCurve(curveMetrics, [19.259307654675034, 31.849285505218035, 48.56106014082776, 69.49795398812383, 94.63591880627503, 123.80314395184587, 156.70290944064254, 192.88629911835434, 231.65797542777415, 272.13806828762733, 313.35025325496355, 354.4928217963887, 394.945151525269, 434.4853333131708, 472.9263981198468, 510.2717709088932, 546.5183443595057, 581.671284550896, 615.7326863212937, 648.7018405883331, 680.5755150336618, 711.3482316304538, 741.012536249515, 769.5592574635396, 796.9777530646198, 823.2571319114547, 848.3892614956444, 872.3536791080294, 895.1334336426647, 916.7130132129157, 937.0837478858203, 956.216352947365, 974.0650683067488, 990.6312247126695, 1005.9349826755785, 1019.9865258624543, 1032.7389635480433, 1044.1836666568784, 1054.3049903362094, 1063.0906166889235, 1070.533813311298, 1076.6198508253403, 1081.3267847899176, 1084.6563491996794, 1086.6214411414944, 1087.1778697852471, 1086.2747805032336, 1083.8889948805715, 1080.0632718418617, 1074.785221188266, 1068.0482805829256, 1059.8560767431477, 1050.1957307332061, 1039.0620538964458, 1026.450498166669, 1012.3571586864588, 996.7787753976532, 979.7127365478046, 961.1570819095953, 941.1105072921737, 919.5723710584418, 896.5427005319585, 872.0222005929754, 846.0122641593567, 818.5149838146277, 789.5331655029221, 759.0703448577, 727.1308048327855, 693.7195971861227, 658.8425651418789, 622.506370080553, 584.7185207768949, 545.4874061481328, 504.823125004756, 462.7523085712892, 419.35201622562624, 374.86834902944355, 329.5919975739439, 284.4305184836181, 240.3843263541075, 198.48306240735434, 159.72314142432162, 124.75911593829096, 94.03070609047366, 67.87269958353436])

    assert.strictEqual(results.distanceDecreases, 0, 'The distance should never decrease')
    assert.strictEqual(results.nonFiniteValues, 0, 'Every reported value should be finite')
    testStrokeStability(results.strokes, 20, cleanStrokeBounds)
  }, 300000) // Timeout in ms

  test('Totals_02: Rower totals over 200 strokes with random noisy data', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.randomNoise)

    const results = simulateStrokeChain(rower, stream, 200)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 589.1435696656044) // Theoretical value: 589.144773045899, error: -0.00020%
    testTotalLinearDistanceSinceStart(rower, 2335.818230362392) // Theoretical value: 2335.758695338353, error: 0.0025%
    testTotalFlywheelWorkSinceStart(rower, 104911.36335005648) // Theoretical value: 105100.10799919773, error: -0.18%
    testTotalNumberOfStrokes(rower, 201) // Theoretical value: 201, error: 0%
    testDriveLastStartTime(rower, 586.299100514566) // Theoretical value: 586.3444984262478, error: -0.0077%
    testCycleDuration(rower, 2.93084724722155) // Theoretical value: 2.9353852828289133, error: -0.15%
    testCycleLinearDistance(rower, 11.323573979168756) // Theoretical value: 11.637665430710003, error: -2.70%
    testCycleLinearVelocity(rower, 3.963611871633239) // Theoretical value: 3.964612583835829, error: -0.025%
    testCyclePower(rower, 174.353790261439) // Theoretical value: 174.48588343261864, error: -0.076%
    testDriveDuration(rower, 0.7802820510895572) // Theoretical value: 0.7325581395348837, error: 6.51%
    testDriveLinearDistance(rower, 3.114898991033356) // Theoretical value: 2.9473762315627403, error: 5.68%
    testDriveLength(rower, 1.259516854701643) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveFlywheelWork(rower, 524.5013306508772) // Theoretical value: 525.5005399959887, error: -0.19%
    testRecoveryDuration(rower, 2.1505651961319927) // Theoretical value: 2.2028271432940296, error: -2.37%
    testRecoveryDragFactor(rower, 119.990621956792) // Theoretical value: 120, error: -0.0078%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 416.3180202858817) // Theoretical value: 443.30065156953697, error: -6.09%
    testCurvePeak(curveMetrics, 663.5368025462363) // Theoretical value: 659.2754846744546, error: 0.65%
    testCurvePeakPosition(curveMetrics, 0.4642857142857143) // Theoretical value: 0.45569620253164556, error: 1.88%
    testCurve(curveMetrics, [12.791459155139695, 19.23586498627096, 27.373977846013172, 38.4551218599262, 53.54537510886253, 71.93923580940175, 92.52987731196868, 115.44986393434553, 139.51195759298153, 164.68243998898666, 191.50768816056996, 220.10079804593275, 249.8735966363205, 279.75967943034334, 309.0739164812469, 336.8649797340244, 362.03642169003336, 385.28974424153625, 407.7732650620129, 429.40632531310445, 450.37759734979375, 470.23303431075465, 488.172460807546, 503.93327533510296, 517.5943547058042, 530.4856269443727, 542.4852635417438, 553.9722156217947, 565.4455529322034, 577.4317557306036, 589.9920269967388, 602.1876450761152, 614.1078268064336, 625.7621418653498, 636.7972830023684, 646.636748627631, 654.6955887870788, 660.2476398371608, 663.2401135436432, 663.5368025462363, 662.1322557735085, 658.6893886731117, 653.768047943681, 649.4574089152483, 646.0763153384592, 643.2404641747117, 640.6939022870686, 637.8680795092879, 635.2324400930044, 632.2031048072578, 628.8802238747877, 624.8365880585254, 618.802637498491, 611.7335852962635, 603.1401925040537, 592.9612082658299, 580.9304977652836, 567.5322064569685, 553.2691715881351, 538.6209892816479, 522.5757390903397, 505.8084449287798, 488.4424953461567, 470.5428496498233, 452.64362134614714, 433.9084067466295, 415.27403059654785, 396.1920134286253, 377.1237697957438, 359.47458372176544, 342.76862215854794, 326.8082528243554, 311.46357654706947, 296.4777926304668, 280.2789761037959, 262.3937975434797, 241.9955716184068, 219.72066783006605, 195.79575452418354, 170.9931949159224, 145.91601596682008, 119.87024326931702, 93.71483670565193, 68.09724771516245, 44.145968433332094])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 1.6318087084662756) // Theoretical value: 1.647256313739076, error: -0.94%
    testCurvePeak(curveMetrics, 1.8664858805437803) // Theoretical value: 1.8640110599824027, error: 0.13%
    testCurvePeakPosition(curveMetrics, 0.9523809523809523) // Theoretical value: 0.9367088607594937, error: 1.67%
    testCurve(curveMetrics, [1.385948385066205, 1.3841751831357092, 1.3825878123157767, 1.3811993476548519, 1.3799367791113712, 1.3789113617991542, 1.378281700215016, 1.3781755952276606, 1.3786406606683084, 1.3797946262072485, 1.3816719130881805, 1.3843049739126605, 1.3876492957637003, 1.3918185420936435, 1.3967243117211805, 1.4021882451384367, 1.408061775784252, 1.4143958039464897, 1.4211900354829246, 1.4283695966165437, 1.4359837398719961, 1.4439492239691343, 1.4522131318933365, 1.4607522736620735, 1.4694936072826983, 1.4784251462018232, 1.4875548524497213, 1.4967589228352445, 1.5060048037750497, 1.5152739176185201, 1.5245441607088477, 1.5339411310111495, 1.5435173515220393, 1.5533632711799303, 1.5635299271925318, 1.5740294329416027, 1.584821995046083, 1.59575720475707, 1.606725479673955, 1.6176117708759337, 1.628139507973205, 1.6383235751074712, 1.6481203442912615, 1.6575500007889694, 1.666683811860608, 1.6756487661127712, 1.6845767486267558, 1.6936158439940026, 1.7027204244193088, 1.7118922622247754, 1.721028223259914, 1.7300496151239528, 1.738859048666465, 1.7474016699967325, 1.7557063458522122, 1.763636768316446, 1.7712924345649297, 1.7787207491046504, 1.785923949897973, 1.7929525552852255, 1.7997269098148014, 1.806184574714212, 1.8122292878753674, 1.8178231201510737, 1.8229962930496275, 1.8277885958966993, 1.8322058200008011, 1.8363055347366757, 1.8401400873411349, 1.8436602892844318, 1.8469429217369735, 1.8499684001936179, 1.8527754394741165, 1.8552880025611638, 1.857569512750053, 1.8596557421644566, 1.8615945037320885, 1.8633839600476751, 1.8648370555191325, 1.8659000926777962, 1.8664858805437803, 1.8664282519234816, 1.8657459221705974, 1.8644439608520258, 1.8625401255359437])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 684.5518722813858) // Theoretical value: 728.9367835278296, error: -6.09%
    testCurvePeak(curveMetrics, 1082.3206143385228) // Theoretical value: 1094.9696433373078, error: -1.16%
    testCurvePeakPosition(curveMetrics, 0.5952380952380952) // Theoretical value: 0.5189873417721519, error: 14.69%
    testCurve(curveMetrics, [17.728302158706185, 26.625806940145385, 37.846928144499884, 53.11418922691791, 73.88923246403395, 99.19782961673265, 127.53223662222703, 159.11018494666908, 192.33685738711708, 227.2279457275015, 264.6007938719094, 304.6866294971307, 346.7369204023331, 389.37470916132554, 431.69105326823916, 472.34811478184673, 509.76964682344465, 544.952197558845, 579.5233010424702, 613.3509396720714, 646.734906596921, 678.9926249776654, 708.9304582134034, 736.1216777197274, 760.6015954057926, 784.2832905731999, 806.9765861639869, 829.1628567347312, 851.5637189891376, 874.9672786632522, 899.4688996226549, 923.7203973689969, 947.8860863812217, 972.0359276685194, 995.651609529095, 1017.8252747615518, 1037.5759691694082, 1053.5949281940004, 1065.6447895724184, 1073.3449422081721, 1078.0436851282686, 1079.1463541362868, 1077.4884202635656, 1076.5081286598718, 1076.8049360011594, 1077.845090108162, 1079.2980507797383, 1080.303485834956, 1081.6232500000735, 1082.2636032740234, 1082.3206143385228, 1080.998298686016, 1076.0105655529255, 1068.9442885397793, 1058.937063417892, 1045.7681890829633, 1028.9977956996856, 1009.4813114101541, 988.0966642794616, 965.7218790627867, 940.4936200572429, 913.5834109905451, 885.169795509233, 855.3636711152194, 825.1676437865855, 793.0928375151959, 760.8674957541858, 727.5295870774519, 693.960566690358, 662.7490150148708, 633.0740804892653, 604.5849406475442, 577.0720649171768, 550.0516916931217, 520.637681075212, 487.9621323100699, 450.4976260523311, 409.42396812550834, 365.1271783500253, 319.05621824089206, 272.3501835472705, 223.72920860279385, 174.84807443045352, 126.96350225317903, 82.22363758772417])

    assert.strictEqual(results.distanceDecreases, 0, 'The distance should never decrease')
    assert.strictEqual(results.nonFiniteValues, 0, 'Every reported value should be finite')
    testStrokeStability(results.strokes, 20, noisyStrokeBounds)
  }, 300000) // Timeout in ms

  test('Totals_03: Rower totals over 200 strokes with systematic noisy data', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.systematicNoise)

    const results = simulateStrokeChain(rower, stream, 200)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 589.1442169704457) // Theoretical value: 589.144773045899, error: -0.000094%
    testTotalLinearDistanceSinceStart(rower, 2335.8519071443948) // Theoretical value: 2335.758695338353, error: 0.0040%
    testTotalFlywheelWorkSinceStart(rower, 104988.4154326093) // Theoretical value: 105100.10799919773, error: -0.11%
    testTotalNumberOfStrokes(rower, 201) // Theoretical value: 201, error: 0%
    testDriveLastStartTime(rower, 586.3105271643063) // Theoretical value: 586.3444984262478, error: -0.0058%
    testCycleDuration(rower, 2.93088774523153) // Theoretical value: 2.9353852828289133, error: -0.15%
    testCycleLinearDistance(rower, 11.287222149835827) // Theoretical value: 11.637665430710003, error: -3.01%
    testCycleLinearVelocity(rower, 3.963660360309819) // Theoretical value: 3.964612583835829, error: -0.024%
    testCyclePower(rower, 174.36018918866344) // Theoretical value: 174.48588343261864, error: -0.072%
    testDriveDuration(rower, 0.7775977397034239) // Theoretical value: 0.7325581395348837, error: 6.15%
    testDriveLinearDistance(rower, 3.1149801387537197) // Theoretical value: 2.9473762315627403, error: 5.69%
    testDriveLength(rower, 1.259516854701849) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveFlywheelWork(rower, 524.6279668155476) // Theoretical value: 525.5005399959887, error: -0.17%
    testRecoveryDuration(rower, 2.153290005528106) // Theoretical value: 2.2028271432940296, error: -2.25%
    testRecoveryDragFactor(rower, 119.99999999993398) // Theoretical value: 120, error: -5.5e-11%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 416.4003606165873) // Theoretical value: 443.30065156953697, error: -6.07%
    testCurvePeak(curveMetrics, 653.9519493974245) // Theoretical value: 659.2754846744546, error: -0.81%
    testCurvePeakPosition(curveMetrics, 0.47619047619047616) // Theoretical value: 0.45569620253164556, error: 4.50%
    testCurve(curveMetrics, [13.911412941254849, 23.037604675333622, 35.171799685612136, 50.392856371169785, 68.67893787346931, 89.88951507103839, 113.78013953003793, 139.9833375124514, 167.945452284257, 196.97839103241836, 226.32991517224258, 255.38522152300303, 283.66995037461845, 311.0022518527319, 337.23445528828114, 362.35953787656075, 386.3707644365515, 409.27146983072356, 431.0667895924286, 451.76348706306175, 471.3697897611356, 489.89522773674304, 507.3504757732491, 523.747200952688, 539.0979166887648, 553.4165381878628, 566.7201787699732, 579.018396374613, 590.3240136899909, 600.6514618659609, 610.020251890265, 618.4359522089063, 625.8932908569248, 632.4191530258847, 638.0523127559549, 642.8235705139426, 646.7257571906925, 649.7764575718965, 651.9883197438355, 653.3745814171934, 653.9519493974245, 653.7313990333636, 652.7190132312699, 650.9339312645295, 648.4008012429832, 645.1105540502458, 641.050047782239, 636.221622676798, 630.6635782934447, 624.3821728094342, 617.3860024718778, 609.6885672590438, 601.2932262527418, 592.2068071664236, 582.4356471562431, 571.9855941153775, 560.862007394097, 549.0697589114437, 536.6132337481433, 523.4963305945419, 509.72246194265085, 495.2945533876338, 480.2150426314999, 464.4858778251593, 448.10851505378145, 431.083914740717, 413.4125376465686, 395.0943391816305, 376.1287632272482, 356.51473415763, 336.25064790067455, 315.33436133509343, 293.76318015166225, 271.5342772068383, 248.65270929540603, 225.14959506143848, 201.14558410283436, 176.7830732993867, 152.5361810981458, 128.9262491296875, 106.48883707086648, 85.74304346399747, 67.02681606977468, 50.56749151966999, 36.54148409452263])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 1.6372093127440952) // Theoretical value: 1.647256313739076, error: -0.61%
    testCurvePeak(curveMetrics, 1.8646757537609155) // Theoretical value: 1.8640110599824027, error: 0.036%
    testCurvePeakPosition(curveMetrics, 0.9285714285714286) // Theoretical value: 0.9367088607594937, error: -0.87%
    testCurve(curveMetrics, [1.3844249856469009, 1.3824911904139525, 1.3806816989041135, 1.379123133543404, 1.3779467437324235, 1.3772812530337977, 1.3772430767199906, 1.3779232768075187, 1.3793643845662462, 1.3815630580597094, 1.3844844726690648, 1.3880710076876193, 1.3922699637421285, 1.3970488339133837, 1.4023667827460442, 1.4081919132244938, 1.4144919716132665, 1.4212358481945748, 1.428392771694204, 1.4359324274614733, 1.4438250602039706, 1.452041562019672, 1.460553545700554, 1.4693334039205352, 1.478354355480457, 1.4875904046332151, 1.4970161525102041, 1.5066078806828047, 1.516342572529648, 1.5261979222450586, 1.5361518651585344, 1.5461849353314134, 1.5562797721607164, 1.5664155959650985, 1.5765713286658167, 1.5867285712698225, 1.596873097850367, 1.6069890721026918, 1.6170611626001283, 1.6270767901297747, 1.6370221301752501, 1.6468841061095811, 1.656649741843113, 1.6663078955969655, 1.6758483934768211, 1.6852582287519267, 1.6945241392751855, 1.7036343253507156, 1.712582284785435, 1.7213579566282957, 1.7299522119413007, 1.7383564886084308, 1.7465617191926657, 1.7545594572186707, 1.7623414765885377, 1.7698997481697607, 1.7772264168715262, 1.7843137798542263, 1.7911542648565473, 1.7977404090968903, 1.8040648390931497, 1.8101202498191022, 1.8158993853162677, 1.8213950189316317, 1.8265999336607952, 1.8315069027415605, 1.8361086703464569, 1.8403979319940467, 1.8443673149275923, 1.848009358194281, 1.8513164922888992, 1.8542810184820002, 1.856895087422887, 1.8591506389563013, 1.8610386745720462, 1.8625483918287957, 1.8636668097108944, 1.8643866260100042, 1.8646757537609155, 1.8645103534578944, 1.8638860921499136, 1.8628116632124854, 1.8613313778904652, 1.8595090093557598, 1.8574149691972806])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 684.5772435189925) // Theoretical value: 728.9367835278296, error: -6.09%
    testCurvePeak(curveMetrics, 1087.1778696678912) // Theoretical value: 1094.9696433373078, error: -0.71%
    testCurvePeakPosition(curveMetrics, 0.5357142857142857) // Theoretical value: 0.5189873417721519, error: 3.22%
    testCurve(curveMetrics, [19.259307661524854, 31.84928551188802, 48.56106014344613, 69.49795398681036, 94.63591880574846, 123.8031439516402, 156.70290943597925, 192.88629912360992, 231.657975430774, 272.1380682864292, 313.35025325647644, 354.4928217879607, 394.9451515228014, 434.4853332952956, 472.92639809374145, 510.2717709175375, 546.5183443615826, 581.6712845667087, 615.7326863712514, 648.7018406169221, 680.5755150802046, 711.3482317088433, 741.012536303482, 769.5592575696655, 796.977753167276, 823.257131973596, 848.3892615721204, 872.3536790383118, 895.1334335447078, 916.7130130932865, 937.0837477257095, 956.2163527727489, 974.065068091736, 990.631224486784, 1005.9349824799531, 1019.9865256201542, 1032.7389633447253, 1044.183666627636, 1054.304990326671, 1063.0906166846723, 1070.5338132348293, 1076.6198507328268, 1081.3267847656746, 1084.656349178058, 1086.621441092137, 1087.1778696678912, 1086.274780450515, 1083.8889949225243, 1080.0632718447457, 1074.785221142383, 1068.0482805978224, 1059.8560769251364, 1050.1957309828933, 1039.0620541431222, 1026.450498427134, 1012.3571589815375, 996.7787757603824, 979.712736926927, 961.1570822064501, 941.1105075237525, 919.5723712867325, 896.5427007120645, 872.022200734166, 846.0122642348316, 818.5149838700746, 789.5331655084774, 759.0703448027956, 727.1308047724273, 693.7195971004759, 658.8425650574466, 622.5063700013465, 584.7185206988081, 545.4874060893462, 504.82312496763086, 462.7523085358708, 419.35201620258687, 374.8683490123637, 329.5919975643228, 284.4305184649965, 240.3843263347942, 198.4830623856062, 159.72314140406954, 124.75911591076449, 94.03070606134733, 67.87269955385067])

    assert.strictEqual(results.distanceDecreases, 0, 'The distance should never decrease')
    assert.strictEqual(results.nonFiniteValues, 0, 'Every reported value should be finite')
    testStrokeStability(results.strokes, 20, cleanStrokeBounds)
  }, 300000) // Timeout in ms

  test('Totals_04: Rower totals over 200 strokes with random and systematic noisy data', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.systematicPlusRandomNoise)

    const results = simulateStrokeChain(rower, stream, 200)

    testStrokeState(rower, 'Recovery') // Theoretical value: 'Recovery'
    testTotalMovingTimeSinceStart(rower, 589.1430570495041) // Theoretical value: 589.144773045899, error: -0.00029%
    testTotalLinearDistanceSinceStart(rower, 2335.813618034101) // Theoretical value: 2335.758695338353, error: 0.0024%
    testTotalFlywheelWorkSinceStart(rower, 104953.45374752134) // Theoretical value: 105100.10799919773, error: -0.14%
    testTotalNumberOfStrokes(rower, 201) // Theoretical value: 201, error: 0%
    testDriveLastStartTime(rower, 586.2985882181466) // Theoretical value: 586.3444984262478, error: -0.0078%
    testCycleDuration(rower, 2.9308469720417634) // Theoretical value: 2.9353852828289133, error: -0.15%
    testCycleLinearDistance(rower, 11.323578003407134) // Theoretical value: 11.637665430710003, error: -2.70%
    testCycleLinearVelocity(rower, 3.963613652392077) // Theoretical value: 3.964612583835829, error: -0.025%
    testCyclePower(rower, 174.35402526088083) // Theoretical value: 174.48588343261864, error: -0.076%
    testDriveDuration(rower, 0.7802817682335217) // Theoretical value: 0.7325581395348837, error: 6.51%
    testDriveLinearDistance(rower, 3.1149000980244956) // Theoretical value: 2.9473762315627403, error: 5.68%
    testDriveLength(rower, 1.259516854701643) // Theoretical value: 1.1917475795802224, error: 5.69%
    testDriveFlywheelWork(rower, 524.5257871259382) // Theoretical value: 525.5005399959887, error: -0.19%
    testRecoveryDuration(rower, 2.1505652038082417) // Theoretical value: 2.2028271432940296, error: -2.37%
    testRecoveryDragFactor(rower, 119.99074988575818) // Theoretical value: 120, error: -0.0077%
    testInstantForceOnHandle(rower, 0) // Theoretical value: 0
    testInstantVelocityOfHandle(rower, 0) // Theoretical value: 0
    testInstantHandlePower(rower, 0) // Theoretical value: 0

    let curveMetrics = results.handleForceCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 416.33494004630234) // Theoretical value: 443.30065156953697, error: -6.08%
    testCurvePeak(curveMetrics, 663.5444783670082) // Theoretical value: 659.2754846744546, error: 0.65%
    testCurvePeakPosition(curveMetrics, 0.4642857142857143) // Theoretical value: 0.45569620253164556, error: 1.88%
    testCurve(curveMetrics, [12.773422415868959, 19.22782810167974, 27.366034355716845, 38.44769514953452, 53.53894986960807, 71.93411263958619, 92.52620247101913, 115.44765147884151, 139.511271722739, 164.68249736848585, 191.5081377069846, 220.11391871778042, 249.88377572634454, 279.75606407866815, 309.06933562105814, 336.8592214984863, 362.02960245848044, 385.28180904471856, 407.76461932282297, 429.3972087130653, 450.3686247268187, 470.22502356312907, 488.165773504125, 503.9280728538868, 517.5905465893965, 530.4834956112024, 542.4849045671602, 553.9739429923989, 565.4490144433428, 577.4370575429305, 589.9989314524911, 602.1959870982794, 614.116476250069, 625.7711709271911, 636.8063847104536, 646.6460509073996, 654.7045990044679, 660.2564366278854, 663.2483370102459, 663.5444783670082, 662.1394798805206, 658.6961426659308, 653.7742617452568, 649.4631857502399, 646.082290459029, 643.2466256322687, 640.7002475456072, 637.8750202465337, 635.2402229493771, 632.2110198626093, 628.8887108845138, 624.8451284682052, 618.8109588704373, 611.7420614659176, 603.1487145446799, 592.969733927936, 580.9391032088901, 567.5417295267307, 553.2789590652346, 538.6307909787052, 522.5851406946164, 505.818301076096, 488.452691361793, 470.55337532578795, 452.65439021517324, 433.91941668230703, 415.28504981429313, 396.20298285504595, 377.1346042088909, 359.4585183560745, 342.74766225084403, 326.782668071448, 311.43379673456883, 296.4443091361273, 280.2426796603011, 262.3567394555383, 242.03460619991873, 219.78009140309845, 195.92361996397221, 171.14631025054553, 146.0902879417689, 120.08264544778079, 93.93240299636327, 68.31364633808907, 44.354912605274954])
    curveMetrics = results.handleVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 1.631808587546466) // Theoretical value: 1.647256313739076, error: -0.94%
    testCurvePeak(curveMetrics, 1.8664837527401978) // Theoretical value: 1.8640110599824027, error: 0.13%
    testCurvePeakPosition(curveMetrics, 0.9523809523809523) // Theoretical value: 0.9367088607594937, error: 1.67%
    testCurve(curveMetrics, [1.3859500545307466, 1.384175167185887, 1.3825875395037919, 1.3811988097853543, 1.3799359963383357, 1.378910401438206, 1.3782806448394556, 1.3781745375464096, 1.378639673181576, 1.3797938271441574, 1.3816703952546712, 1.3843051601365568, 1.3876493448139668, 1.3918169038906065, 1.3967225159259513, 1.4021863376583035, 1.4080597232501744, 1.4143936486028295, 1.4211877781135283, 1.4283673029339599, 1.4359812768241844, 1.4439466880607765, 1.4522112709714232, 1.460750274259056, 1.4694914539659607, 1.4784229113048344, 1.487552621895263, 1.4967567659983794, 1.5060027750060287, 1.5152720699719078, 1.524543235818518, 1.5339404959927365, 1.5435144032511368, 1.5533601457564532, 1.5635266181175613, 1.5740260191867212, 1.5848169045822973, 1.5957518434336184, 1.6067173312827265, 1.6176031197291327, 1.6281305598773743, 1.6383145395250782, 1.6481108470188772, 1.657541001497011, 1.6666776930029432, 1.6756430960094448, 1.6845717160302598, 1.6936115417268405, 1.7027182749078835, 1.7118907268525296, 1.7210294807312092, 1.7300510492795844, 1.7388606523956534, 1.7474033767298305, 1.7557081673963852, 1.763638694394643, 1.7712944435523184, 1.7787245974905306, 1.7859282222244377, 1.7929571977153564, 1.7997319238597174, 1.8061899225676237, 1.8122348620516913, 1.8178288400223903, 1.8230021047380425, 1.8277943185433168, 1.8322114165756624, 1.836310965173942, 1.8401453340553027, 1.8436663071923411, 1.8469490608138286, 1.8499744604479689, 1.852781370868541, 1.8552935567662638, 1.8575745543441038, 1.859665053624635, 1.8615954805202344, 1.8633837321426439, 1.864832060786465, 1.8658960918814034, 1.8664837527401978, 1.8664307314565702, 1.865751234961658, 1.8644520650246177, 1.8625508744490615])
    curveMetrics = results.handlePowerCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 85) // Theoretical value: 80, error: 6.25%
    testCurveAverage(curveMetrics, 684.5830297300124) // Theoretical value: 728.9367835278296, error: -6.08%
    testCurvePeak(curveMetrics, 1082.3360115312942) // Theoretical value: 1094.9696433373078, error: -1.15%
    testCurvePeakPosition(curveMetrics, 0.5952380952380952) // Theoretical value: 0.5189873417721519, error: 14.69%
    testCurve(curveMetrics, [17.703325493817843, 26.614682177264054, 37.83593810584679, 53.10391077952721, 73.88032413122582, 99.19069613695294, 127.52707400630227, 159.10701368767147, 192.3357740529829, 227.2278933077207, 264.6011243200954, 304.7048334989021, 346.75105766630224, 389.3692189505941, 431.68410004420656, 472.33939809938977, 509.7593018460586, 544.940143635058, 579.5100933287114, 613.3369328968517, 646.7209127767692, 678.9798654172808, 708.9198383851733, 736.1130706281526, 760.5948848666886, 784.2789539806793, 806.9748421274808, 829.1642473606735, 851.5677848760984, 874.9742454615638, 899.4788800860488, 923.7328111343702, 947.897626365816, 972.047997281648, 995.6637330820062, 1017.8377093325881, 1037.5869160100551, 1053.6054258878603, 1065.652598018809, 1073.3516182855124, 1078.0495220947855, 1079.1514676586796, 1077.4924522841163, 1076.511859343892, 1076.8109413523118, 1077.851767272083, 1079.3055154689157, 1080.3124964687718, 1081.6351365724627, 1082.2761823167814, 1082.3360115312942, 1081.013970143655, 1076.0260276510285, 1068.9601438932118, 1058.9531242807254, 1045.784367360204, 1029.014205556174, 1009.5004344115138, 988.116507757562, 965.7419535963853, 940.513160642823, 913.6039180539209, 885.1909957488161, 855.3854964370976, 825.189906081176, 793.1154445175509, 760.8900094029406, 727.5518818513442, 693.9824822457839, 662.7215591263742, 633.0374728903317, 604.5395900492247, 577.0187368486689, 549.9912166802835, 520.5716707781812, 487.89565994836806, 450.5705290312634, 409.53464696935697, 365.3646479741585, 319.3412314364151, 272.67514887644893, 224.1259397783415, 175.2544968933809, 127.36751898441159, 82.61328125906657])

    assert.strictEqual(results.distanceDecreases, 0, 'The distance should never decrease')
    assert.strictEqual(results.nonFiniteValues, 0, 'Every reported value should be finite')
    testStrokeStability(results.strokes, 20, noisyStrokeBounds)
  }, 300000) // Timeout in ms
})

describe('Test of Rower with recorded data', () => {
  /**
   * @description Test behaviour for the C2 Model C
   */
  test('C2_ModelC_01: A full session for a Concept2 Model C should produce plausible results', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Concept2_Model_C))
    testTotalMovingTimeSinceStart(rower, 0)
    testTotalLinearDistanceSinceStart(rower, 0)
    testTotalNumberOfStrokes(rower, 0)
    // As dragFactor isn't static, it isn't available yet
    testRecoveryDragFactor(rower, undefined)

    await replayRowingSession(rower.handleRotationImpulse, { filename: 'recordings/Concept2_Model_C.csv', realtime: false, loop: false })

    testTotalMovingTimeSinceStart(rower, 181.46191538994057)
    testTotalLinearDistanceSinceStart(rower, 552.7197443571433)
    testTotalNumberOfStrokes(rower, 81)
    testCycleDuration(rower, 2.8675600632646763)
    testCycleLinearDistance(rower, 1.8461130925931621)
    testCycleLinearVelocity(rower, 0.9528126061036011)
    testCyclePower(rower, 2.4220355569806187)
    testDriveDuration(rower, 1.0161657347318283)
    testDriveLinearDistance(rower, 0.2953780948149085)
    testDriveLength(rower, 0.46914450293606563)
    testRecoveryDuration(rower, 1.851394328532848)
    testInstantForceOnHandle(rower, 143.38426382669252)
    testInstantVelocityOfHandle(rower, 0.23574796034426068)
    testInstantHandlePower(rower, 33.80254774260612)
    testRecoveryDragFactor(rower, 122.72613898718096)
  }, 120000)

  /**
   * @description Test behaviour for the C2 RowErg
   */
  test('C2_RowErg_01: A full session for a Concept2 RowErg should produce plausible results', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Concept2_RowErg))
    testTotalMovingTimeSinceStart(rower, 0)
    testTotalLinearDistanceSinceStart(rower, 0)
    testTotalNumberOfStrokes(rower, 0)
    testRecoveryDragFactor(rower, undefined)

    await replayRowingSession(rower.handleRotationImpulse, { filename: 'recordings/Concept2_RowErg_Session_2000meters.csv', realtime: false, loop: false })

    testTotalMovingTimeSinceStart(rower, 590.0291196210222)
    testTotalLinearDistanceSinceStart(rower, 2028.6532671117925)
    testTotalNumberOfStrokes(rower, 206)
    testCycleDuration(rower, 2.992186539137947)
    testCycleLinearDistance(rower, 9.250756339348131)
    testCycleLinearVelocity(rower, 3.467357420511101)
    testCyclePower(rower, 116.72230799832101)
    testDriveDuration(rower, 0.7333322207695119)
    testDriveLinearDistance(rower, 2.5696545387078884)
    testDriveLength(rower, 1.1728612573401769)
    testRecoveryDuration(rower, 2.258854318368435)
    testInstantForceOnHandle(rower, 0)
    testInstantVelocityOfHandle(rower, 0)
    testInstantHandlePower(rower, 0)
    testRecoveryDragFactor(rower, 80.80280554265475)
  }, 300000)

  /**
   * @description Test behaviour for the DKN R-320
   */
  test('DKN_R320_01: sample data for DKN R-320 should produce plausible results', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.DKN_R320))
    testTotalMovingTimeSinceStart(rower, 0)
    testTotalLinearDistanceSinceStart(rower, 0)
    testTotalNumberOfStrokes(rower, 0)
    testRecoveryDragFactor(rower, rowerProfiles.DKN_R320.dragFactor) // As dragFactor is static, it should be known at initialisation

    await replayRowingSession(rower.handleRotationImpulse, { filename: 'recordings/DKNR320.csv', realtime: false, loop: false })

    testTotalMovingTimeSinceStart(rower, 21.701535821)
    testTotalLinearDistanceSinceStart(rower, 70.11298001986664)
    testTotalNumberOfStrokes(rower, 10)
    testCycleDuration(rower, 2.2897938159999995)
    testCycleLinearDistance(rower, 7.284465456609522)
    testCycleLinearVelocity(rower, 3.181275713869568)
    testCyclePower(rower, 90.14921752119831)
    testDriveDuration(rower, 1.2778628719999965)
    testDriveLinearDistance(rower, 3.642232728304757)
    testDriveLength(rower, 1.7592918860102824)
    testRecoveryDuration(rower, 1.011930944000003)
    testInstantForceOnHandle(rower, 0)
    testInstantVelocityOfHandle(rower, 0)
    testInstantHandlePower(rower, 0)
    testRecoveryDragFactor(rower, rowerProfiles.DKN_R320.dragFactor) // As dragFactor is static, it should remain in place
  }, 120000)

  /**
   * @description Test behaviour for the NordicTrack RX800
   */
  test('NordicT_RX800_01: sample data for NordicTrack RX800 should produce plausible results', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.NordicTrack_RX800))
    testTotalMovingTimeSinceStart(rower, 0)
    testTotalLinearDistanceSinceStart(rower, 0)
    testTotalNumberOfStrokes(rower, 0)
    testRecoveryDragFactor(rower, undefined)

    await replayRowingSession(rower.handleRotationImpulse, { filename: 'recordings/RX800.csv', realtime: false, loop: false })

    testTotalMovingTimeSinceStart(rower, 22.368358745999995)
    testTotalLinearDistanceSinceStart(rower, 80.96289534293506)
    testTotalNumberOfStrokes(rower, 10)
    testCycleDuration(rower, 2.237534478999997)
    testCycleLinearDistance(rower, 7.757381095337578)
    testCycleLinearVelocity(rower, 3.6245203830639348)
    testCyclePower(rower, 133.32441003725367)
    testDriveDuration(rower, 0.6251555590000031)
    testDriveLinearDistance(rower, 2.291953505440647)
    testDriveLength(rower, 1.2252211349000186)
    testRecoveryDuration(rower, 1.612378919999994)
    testInstantForceOnHandle(rower, 0)
    testInstantVelocityOfHandle(rower, 0)
    testInstantHandlePower(rower, 0)
    testRecoveryDragFactor(rower, 494.87528651957496)
  }, 120000)

  /**
   * @description Test behaviour for the Merarch R50
   */
  test('Merarch_R50_01: sample data for Merarch R50 should produce plausible results', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Merach_R50))
    testTotalMovingTimeSinceStart(rower, 0)
    testTotalLinearDistanceSinceStart(rower, 0)
    testTotalNumberOfStrokes(rower, 0)
    testRecoveryDragFactor(rower, undefined)

    await replayRowingSession(rower.handleRotationImpulse, { filename: 'recordings/Merach_R50_510m.csv', realtime: false, loop: false })

    testTotalMovingTimeSinceStart(rower, 129.30676700000004)
    testTotalLinearDistanceSinceStart(rower, 511.8722292339438)
    testTotalNumberOfStrokes(rower, 50)
    testCycleDuration(rower, 6.080085000000054)
    testCycleLinearDistance(rower, 21.102368292687498)
    testCycleLinearVelocity(rower, 3.4707357368667235)
    testCyclePower(rower, 117.06381522510577)
    testDriveDuration(rower, 0.8127870000000712)
    testDriveLinearDistance(rower, 3.3319528883190483)
    testDriveLength(rower, 1.347743248390007)
    testRecoveryDuration(rower, 5.2672979999999825)
    testInstantForceOnHandle(rower, 0)
    testInstantVelocityOfHandle(rower, 0)
    testInstantHandlePower(rower, 0)
    testRecoveryDragFactor(rower, 123.72036867724047)
  }, 120000)

  /**
   * @description Test behaviour for the Oartec Slider
   */
  test('Oartec_Slider_01: sample data for Oartec Slider should produce plausible results', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Oartec_Slider))
    testTotalMovingTimeSinceStart(rower, 0)
    testTotalLinearDistanceSinceStart(rower, 0)
    testTotalNumberOfStrokes(rower, 0)
    testRecoveryDragFactor(rower, undefined)

    await replayRowingSession(rower.handleRotationImpulse, { filename: 'recordings/Oartec_Slider.csv', realtime: false, loop: false })

    testTotalMovingTimeSinceStart(rower, 58.322370402253426)
    testTotalLinearDistanceSinceStart(rower, 195.36034997848597)
    testTotalNumberOfStrokes(rower, 14)
    testCycleDuration(rower, 13.371368938175998)
    testCycleLinearDistance(rower, 33.38276902712644)
    testCycleLinearVelocity(rower, 2.4965857408822814)
    testCyclePower(rower, 43.570996085349904)
    testDriveDuration(rower, 1.1030742698019438)
    testDriveLinearDistance(rower, 4.296792052996473)
    testDriveLength(rower, 1.5408380992502635)
    testRecoveryDuration(rower, 12.268294668374054)
    testInstantForceOnHandle(rower, 0)
    testInstantVelocityOfHandle(rower, 0)
    testInstantHandlePower(rower, 0)
    testRecoveryDragFactor(rower, 171.95118294632948)
  }, 120000)

  /**
   * @description Test behaviour for the Schwinn Windrigger
   */
  test('Schwinn_Wndrggr_01: sample data for Schwinn Windrigger should produce plausible results', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Schwinn_Windrigger))
    testTotalMovingTimeSinceStart(rower, 0)
    testTotalLinearDistanceSinceStart(rower, 0)
    testTotalNumberOfStrokes(rower, 0)
    testRecoveryDragFactor(rower, undefined)

    await replayRowingSession(rower.handleRotationImpulse, { filename: 'recordings/Schwinn_Windrigger.csv', realtime: false, loop: false })

    testTotalMovingTimeSinceStart(rower, 120.58333099999997)
    testTotalLinearDistanceSinceStart(rower, 433.224665560901)
    testTotalNumberOfStrokes(rower, 47)
    testCycleDuration(rower, 9.136834999999948)
    testCycleLinearDistance(rower, 17.798942344725013)
    testCycleLinearVelocity(rower, 1.9480424397206597)
    testCyclePower(rower, 20.699186314965523)
    testDriveDuration(rower, 0.727934999999988)
    testDriveLinearDistance(rower, 2.1906390578123056)
    testDriveLength(rower, 0.7891680745817534)
    testRecoveryDuration(rower, 8.40889999999996)
    testInstantForceOnHandle(rower, 0)
    testInstantVelocityOfHandle(rower, 0)
    testInstantHandlePower(rower, 0)
    testRecoveryDragFactor(rower, 231.77198760013684)
  }, 120000)

  /**
   * @description Test behaviour for the Sportstech WRX700
   */
  test('Sportstech_WRX700_01: sample data for Sportstech WRX700 should produce plausible results', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Sportstech_WRX700))
    testTotalMovingTimeSinceStart(rower, 0)
    testTotalLinearDistanceSinceStart(rower, 0)
    testTotalNumberOfStrokes(rower, 0)
    testRecoveryDragFactor(rower, rowerProfiles.Sportstech_WRX700.dragFactor) // As dragFactor is static, it should be known at initialisation

    await replayRowingSession(rower.handleRotationImpulse, { filename: 'recordings/WRX700_2magnets.csv', realtime: false, loop: false })

    testTotalMovingTimeSinceStart(rower, 46.302522627)
    testTotalLinearDistanceSinceStart(rower, 166.29596716416734)
    testTotalNumberOfStrokes(rower, 16)
    testCycleDuration(rower, 2.629863708000002)
    testCycleLinearDistance(rower, 12.02992102889722)
    testCycleLinearVelocity(rower, 4.03619251053907)
    testCyclePower(rower, 184.10841872694715)
    testDriveDuration(rower, 1.297822779999997)
    testDriveLinearDistance(rower, 5.661139307716341)
    testDriveLength(rower, 1.7592918860102864)
    testRecoveryDuration(rower, 1.332040928000005)
    testInstantForceOnHandle(rower, 0)
    testInstantVelocityOfHandle(rower, 0)
    testInstantHandlePower(rower, 0)
    testRecoveryDragFactor(rower, rowerProfiles.Sportstech_WRX700.dragFactor) // As dragFactor is static, it should remain in place
  }, 120000)

  /**
   * @description Test behaviour for the SportsTech WRX700 in a full session
   */
  test('Sportstech_WRX700_02: A full session for SportsTech WRX700 should produce plausible results', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Sportstech_WRX700))
    testTotalMovingTimeSinceStart(rower, 0)
    testTotalLinearDistanceSinceStart(rower, 0)
    testTotalNumberOfStrokes(rower, 0)
    testRecoveryDragFactor(rower, rowerProfiles.Sportstech_WRX700.dragFactor) // As dragFactor is static, it should be known at initialisation

    await replayRowingSession(rower.handleRotationImpulse, { filename: 'recordings/WRX700_2magnets_session.csv', realtime: false, loop: false })

    testTotalMovingTimeSinceStart(rower, 2340.0100514160117)
    testTotalLinearDistanceSinceStart(rower, 8406.791871958872)
    testTotalNumberOfStrokes(rower, 846)
    testCycleDuration(rower, 2.64479661400037)
    testCycleLinearDistance(rower, 9.906993788503808)
    testCycleLinearVelocity(rower, 3.4782831036394897)
    testCyclePower(rower, 117.82916841981532)
    testDriveDuration(rower, 1.3936550620001071)
    testDriveLinearDistance(rower, 4.953496894251904)
    testDriveLength(rower, 1.5393804002590334)
    testRecoveryDuration(rower, 1.251141552000263)
    testInstantForceOnHandle(rower, 0)
    testInstantVelocityOfHandle(rower, 0)
    testInstantHandlePower(rower, 0)
    testRecoveryDragFactor(rower, rowerProfiles.Sportstech_WRX700.dragFactor) // As dragFactor is static, it should remain in place
  }, 120000)

  /**
   * @description Test behaviour for the Topiom V2
   */
  test('TopiomV2_01: sample data for Topiom V2 should produce plausible results', async () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Topiom_V2))
    testTotalMovingTimeSinceStart(rower, 0)
    testTotalLinearDistanceSinceStart(rower, 0)
    testTotalNumberOfStrokes(rower, 0)
    testRecoveryDragFactor(rower, rowerProfiles.Topiom_V2.dragFactor)

    await replayRowingSession(rower.handleRotationImpulse, { filename: 'recordings/Topiom_V2_1magnet.csv', realtime: false, loop: false })

    testTotalMovingTimeSinceStart(rower, 2444.221639999993)
    testTotalLinearDistanceSinceStart(rower, 9788.362000319938)
    testTotalNumberOfStrokes(rower, 1201)
    testCycleDuration(rower, 6.065000999999484)
    testCycleLinearDistance(rower, 16.480858179530163)
    testCycleLinearVelocity(rower, 2.717371057239985)
    testCyclePower(rower, 56.182992510450624)
    testDriveDuration(rower, 1.0403479999999945)
    testDriveLinearDistance(rower, 3.8032749645067345)
    testDriveLength(rower, 1.3194689145075973)
    testRecoveryDuration(rower, 5.024652999999489)
    testInstantForceOnHandle(rower, 0)
    testInstantVelocityOfHandle(rower, 0)
    testInstantHandlePower(rower, 0)
    testRecoveryDragFactor(rower, rowerProfiles.Topiom_V2.dragFactor)
  }, 120000)
})

/**
 * Datapoints the flywheel skips. Each rower is compared with a reference rower that only gets the valid datapoints, so a skipped datapoint may leave
 * no trace in any of the reported values
 */
describe('Test of Rower input handling', () => {
  test('Input_01: Datapoints that aren\'t a positive number or exceed maximumStrokeTimeBeforePause leave the rower unchanged', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const rower = createRower(settings)
    const reference = createRower(settings)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicNoise)
    const invalidDatapoints = [NaN, 0, -0.01, undefined as unknown as number, Infinity, -Infinity, settings.maximumStrokeTimeBeforePause + 0.001]

    let impulse = 0
    while (impulse < stream.currentDt.length) {
      if (impulse % 50 === 3) { rower.handleRotationImpulse(invalidDatapoints[Math.floor(impulse / 50) % invalidDatapoints.length]) }
      rower.handleRotationImpulse(stream.currentDt[impulse])
      reference.handleRotationImpulse(stream.currentDt[impulse])
      testIdenticalState(rower, reference, `impulse ${impulse}`)
      impulse++
    }
    testTotalNumberOfStrokes(reference, 4)
  }, 120000)
})

/**
 * SessionManager.js pauses the rower with pauseMoving(): after the rower paused itself, on a pause command or at the end of an interval. The open
 * phase is booked, no per-stroke value is reported until a new cycle is complete, and the flywheel starts anew, keeping its drag factor. In these
 * tests the flywheel keeps spinning, so the rower starts again as soon as its flank is complete. Starting again opens a new stroke, whether it
 * starts with a drive or with a recovery
 */
describe('Test of Rower pauses and stops', () => {
  test('Pause_01: A pause during the drive books the drive, and the rower restarts in the drive', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const rower = createRower(settings)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6), 6, fuzzing.noNoise)
    const pause = findImpulse(stream, 4 * cleanSimulatorRecovery.duration + 3.5 * 63 / 86) + 13

    feedImpulses(rower, stream, 0, pause)
    testStrokeState(rower, 'Drive')
    const totals = [rower.totalMovingTimeSinceStart(), rower.totalLinearDistanceSinceStart(), rower.totalFlywheelWorkSinceStart(), rower.totalNumberOfStrokes()]
    const dragFactor = rower.recoveryDragFactor()
    rower.pauseMoving()
    testStrokeState(rower, 'WaitingForDrive')
    assert.deepStrictEqual([rower.totalMovingTimeSinceStart(), rower.totalLinearDistanceSinceStart(), rower.totalFlywheelWorkSinceStart(), rower.totalNumberOfStrokes()], totals, 'The pause should keep the totals, with the drive booked')
    testNoStrokeValues(rower)
    testRecoveryDragFactor(rower, dragFactor)

    let impulse = pause
    while (rower.strokeState() === 'WaitingForDrive') {
      rower.handleRotationImpulse(stream.currentDt[impulse])
      impulse++
    }
    assert.isAtMost(impulse - pause, settings.flankLength + 1, 'The rower should restart once its flank is complete again')
    testStrokeState(rower, 'Drive')
    testTotalNumberOfStrokes(rower, 6)

    feedImpulsesCheckingDistance(rower, stream, impulse, stream.currentDt.length)
    testTotalNumberOfStrokes(rower, 8)
  }, 120000)

  test('Pause_02: A pause during the recovery books the recovery, and the rower restarts in the recovery', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const rower = createRower(settings)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6), 6, fuzzing.noNoise)
    const pause = findImpulse(stream, 4.5 * cleanSimulatorRecovery.duration + 4 * 63 / 86) + 13

    feedImpulses(rower, stream, 0, pause)
    testStrokeState(rower, 'Recovery')
    const totals = [rower.totalMovingTimeSinceStart(), rower.totalLinearDistanceSinceStart(), rower.totalFlywheelWorkSinceStart(), rower.totalNumberOfStrokes()]
    const dragFactor = rower.recoveryDragFactor()
    rower.pauseMoving()
    testStrokeState(rower, 'WaitingForDrive')
    assert.deepStrictEqual([rower.totalMovingTimeSinceStart(), rower.totalLinearDistanceSinceStart(), rower.totalFlywheelWorkSinceStart(), rower.totalNumberOfStrokes()], totals, 'The pause should keep the totals, with the recovery booked')
    testNoStrokeValues(rower)
    testRecoveryDragFactor(rower, dragFactor)

    let impulse = pause
    while (rower.strokeState() === 'WaitingForDrive') {
      rower.handleRotationImpulse(stream.currentDt[impulse])
      impulse++
    }
    assert.isAtMost(impulse - pause, settings.flankLength + 1, 'The rower should restart once its flank is complete again')
    testStrokeState(rower, 'Recovery')
    testTotalNumberOfStrokes(rower, 6)

    feedImpulsesCheckingDistance(rower, stream, impulse, stream.currentDt.length)
    testTotalNumberOfStrokes(rower, 8)
  }, 120000)

  test('Pause_03: A pause after the rower paused itself in a dwell changes no total', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const rower = createRower(settings)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.noNoise)

    let impulse = 0
    while (rower.strokeState() !== 'WaitingForDrive' || rower.totalNumberOfStrokes() < 1) {
      rower.handleRotationImpulse(stream.currentDt[impulse])
      impulse++
    }
    const totals = [rower.totalMovingTimeSinceStart(), rower.totalLinearDistanceSinceStart(), rower.totalFlywheelWorkSinceStart(), rower.totalNumberOfStrokes()]
    const dragFactor = rower.recoveryDragFactor()
    rower.pauseMoving()
    testStrokeState(rower, 'WaitingForDrive')
    testNoStrokeValues(rower)
    testRecoveryDragFactor(rower, dragFactor)
    while (impulse < stream.currentDt.length) {
      rower.handleRotationImpulse(stream.currentDt[impulse])
      testStrokeState(rower, 'WaitingForDrive')
      assert.deepStrictEqual([rower.totalMovingTimeSinceStart(), rower.totalLinearDistanceSinceStart(), rower.totalFlywheelWorkSinceStart(), rower.totalNumberOfStrokes()], totals, `The totals should stay frozen in the dwell, impulse ${impulse}`)
      impulse++
    }
  }, 120000)

  test('Stop_01: After a stop, the rower ignores the flywheel until pauseMoving() or allowMovement() lets it restart', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const rower = createRower(settings)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6), 6, fuzzing.noNoise)
    const stop = findImpulse(stream, 3 * cleanSimulatorRecovery.duration + 2.5 * 63 / 86) + 13
    const restart = findImpulse(stream, 4.5 * cleanSimulatorRecovery.duration + 4 * 63 / 86) + 13

    feedImpulses(rower, stream, 0, stop)
    testStrokeState(rower, 'Drive')
    const totals = [rower.totalMovingTimeSinceStart(), rower.totalLinearDistanceSinceStart(), rower.totalFlywheelWorkSinceStart(), rower.totalNumberOfStrokes()]
    const dragFactor = rower.recoveryDragFactor()
    rower.stopMoving()
    testStrokeState(rower, 'Stopped')
    testNoStrokeValues(rower)
    testRecoveryDragFactor(rower, dragFactor)
    let impulse = stop
    while (impulse < restart) {
      rower.handleRotationImpulse(stream.currentDt[impulse])
      testStrokeState(rower, 'Stopped')
      assert.deepStrictEqual([rower.totalMovingTimeSinceStart(), rower.totalLinearDistanceSinceStart(), rower.totalFlywheelWorkSinceStart(), rower.totalNumberOfStrokes()], totals, `The totals should stay frozen while stopped, impulse ${impulse}`)
      testNoStrokeValues(rower)
      impulse++
    }

    // As SessionManager.js ends a rest interval
    rower.pauseMoving()
    testStrokeState(rower, 'WaitingForDrive')
    while (rower.strokeState() === 'WaitingForDrive') {
      rower.handleRotationImpulse(stream.currentDt[impulse])
      impulse++
    }
    assert.isAtMost(impulse - restart, settings.flankLength + 1, 'The rower should restart once its flank is complete again')
    testStrokeState(rower, 'Recovery')
    testTotalNumberOfStrokes(rower, 5)

    feedImpulsesCheckingDistance(rower, stream, impulse, stream.currentDt.length)
    testTotalNumberOfStrokes(rower, 7)
  }, 120000)

  test('Stop_02: allowMovement() only lets a stopped rower restart', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const rower = createRower(settings)
    const reference = createRower(settings)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.noNoise)
    const checkpoint = findImpulse(stream, 2 * cleanSimulatorRecovery.duration + 1.5 * 63 / 86) + 13

    feedImpulses(rower, stream, 0, checkpoint)
    feedImpulses(reference, stream, 0, checkpoint)
    testStrokeState(rower, 'Drive')
    rower.allowMovement()
    testIdenticalState(rower, reference, 'allowMovement() in the drive')
    let impulse = checkpoint
    while (impulse < checkpoint + 100) {
      rower.handleRotationImpulse(stream.currentDt[impulse])
      reference.handleRotationImpulse(stream.currentDt[impulse])
      testIdenticalState(rower, reference, `impulse ${impulse}`)
      impulse++
    }

    rower.stopMoving()
    testStrokeState(rower, 'Stopped')
    rower.allowMovement()
    testStrokeState(rower, 'WaitingForDrive')
    while (rower.strokeState() === 'WaitingForDrive' && impulse < stream.currentDt.length) {
      rower.handleRotationImpulse(stream.currentDt[impulse])
      impulse++
    }
    assert.notStrictEqual(rower.strokeState(), 'WaitingForDrive', 'The rower should restart after allowMovement()')
  }, 120000)

  test('Reset_01: After a reset(), the rower behaves exactly like a new one', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const rower = createRower(settings)
    const reference = createRower(settings)
    // Random noise, as with systematic noise the rower starts with a short drive, which would hide what the reset left behind of the last drive
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.randomNoise)

    simulateStrokeChain(rower, stream, 3)
    rower.reset()
    testIdenticalState(rower, reference, 'after the reset')

    const results = simulateStrokeChain(rower, stream, 3)
    const referenceResults = simulateStrokeChain(reference, stream, 3)
    assert.deepStrictEqual(results.strokes, referenceResults.strokes)
    assert.deepStrictEqual(results.handleForceCurve.completeCurveAndMetrics(), referenceResults.handleForceCurve.completeCurveAndMetrics())
    testIdenticalState(rower, reference, 'at the end of the session after the reset')
  }, 120000)
})

/**
 * Interval sessions of 200 strokes of the theoretical model with four rest intervals, run as SessionManager.js runs them: stopMoving() halfway the
 * recovery after strokes 40, 80, 120 and 160, and pauseMoving() a quarter second into the drive three strokes later, after which the rower restarts
 * by itself in that drive. The flywheel keeps spinning during the rests, so the rower has to ignore its impulses. A restart starts the flywheel
 * anew, so from the 20th stroke after a restart the bounds of Totals_01 to _04 apply
 */
describe('Stress test of the Rower in interval sessions', () => {
  test('STRESS_01: Interval session of 200 strokes with four rests, with clean data', () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.noNoise)
    const results = simulateIntervalSession(rower, stream, [40, 80, 120, 160], 3)

    testIntervalSession(rower, results)
    testStrokeStability(results.strokes, 20, cleanStrokeBounds)
  }, 600000)

  test('STRESS_02: Interval session of 200 strokes with four rests, with random and systematic noisy data', () => {
    const rower = createRower(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.systematicPlusRandomNoise)
    const results = simulateIntervalSession(rower, stream, [40, 80, 120, 160], 3)

    testIntervalSession(rower, results)
    testStrokeStability(results.strokes, 20, noisyStrokeBounds)
  }, 600000)
})

interface datapointStream {
  currentDt: number[]
  time: number[]
}

interface strokeRecord {
  totalNumberOfStrokes: number
  strokesSinceRestart: number
  cycleDuration: number | undefined
  driveDuration: number | undefined
  recoveryDuration: number | undefined
  cycleLinearVelocity: number | undefined
  cyclePower: number | undefined
  driveFlywheelWork: number | undefined
  recoveryDragFactor: number | undefined
}

interface strokeChainResults {
  strokes: strokeRecord[]
  distanceDecreases: number
  nonFiniteValues: number
  handleForceCurve: CurveMetrics
  handleVelocityCurve: CurveMetrics
  handlePowerCurve: CurveMetrics
}

interface intervalSessionResults {
  strokes: strokeRecord[]
  restartStates: StrokeState[]
  changesDuringRests: number
  distanceDecreases: number
  nonFiniteValues: number
}

interface stabilityBounds {
  cycleDuration: number
  driveDuration: number
  recoveryDuration: number
  cycleLinearVelocity: number
  cyclePower: number
  driveFlywheelWork: number
  recoveryDragFactor: number
}

// The truth of every stroke of a chain of the cleanSimulatorDrive on the theoretical model
const theoreticalDriveDuration = 63 / 86
const theoreticalCycleLinearVelocity = 3.964612583835829
const theoreticalCyclePower = 174.48588343261864
const theoreticalDriveFlywheelWork = 525.5005399959887
const theoreticalDragFactor = 120

// The bounds of every stroke from the 20th after the start or a restart: with clean data, which the systematic noise matches once the cyclic error
// filter has settled, and with random noise
const cleanStrokeBounds: stabilityBounds = { cycleDuration: 0.005, driveDuration: 0.1, recoveryDuration: 0.05, cycleLinearVelocity: 0.001, cyclePower: 0.002, driveFlywheelWork: 0.005, recoveryDragFactor: 1e-9 }
const noisyStrokeBounds: stabilityBounds = { cycleDuration: 0.01, driveDuration: 0.25, recoveryDuration: 0.1, cycleLinearVelocity: 0.0015, cyclePower: 0.005, driveFlywheelWork: 0.01, recoveryDragFactor: 0.0015 }

/**
 * @description Feeds the impulses from firstImpulse up to lastImpulse of the stream to the rower
 */
function feedImpulses (rower: Rower, stream: Readonly<datapointStream>, firstImpulse: Readonly<number>, lastImpulse: Readonly<number>): void {
  let impulse = firstImpulse
  while (impulse < lastImpulse) {
    rower.handleRotationImpulse(stream.currentDt[impulse])
    impulse++
  }
}

/**
 * @description Feeds the impulses like feedImpulses, and checks that the distance never decreases
 */
function feedImpulsesCheckingDistance (rower: Rower, stream: Readonly<datapointStream>, firstImpulse: Readonly<number>, lastImpulse: Readonly<number>): void {
  let previousDistance = rower.totalLinearDistanceSinceStart()
  let impulse = firstImpulse
  while (impulse < lastImpulse) {
    rower.handleRotationImpulse(stream.currentDt[impulse])
    assert.isAtLeast(rower.totalLinearDistanceSinceStart(), previousDistance, `The distance decreased at impulse ${impulse}`)
    previousDistance = rower.totalLinearDistanceSinceStart()
    impulse++
  }
}

/**
 * @description Feeds all impulses of the stream to the rower. The rower keeps no curves itself, so they are built here from its instantaneous handle
 * force, velocity and power while it is in the drive of the given stroke. The rower counts the drive after the first catch as stroke 1, also when
 * noise makes it start with a drive. At every catch the rower detects, the values of the cycle it just completed are recorded
 */
function simulateStrokeChain (rower: Rower, stream: Readonly<datapointStream>, recordedStroke: Readonly<number>): strokeChainResults {
  const results: strokeChainResults = {
    strokes: [],
    distanceDecreases: 0,
    nonFiniteValues: 0,
    handleForceCurve: createCurveMetrics(0.000000001),
    handleVelocityCurve: createCurveMetrics(0.000000001),
    handlePowerCurve: createCurveMetrics(0.000000001)
  }
  let previousState = rower.strokeState()
  let previousDistance = rower.totalLinearDistanceSinceStart()
  let impulse = 0
  while (impulse < stream.currentDt.length) {
    rower.handleRotationImpulse(stream.currentDt[impulse])
    if (rower.strokeState() === 'Drive' && rower.totalNumberOfStrokes() === recordedStroke) {
      results.handleForceCurve.push(rower.instantForceOnHandle())
      results.handleVelocityCurve.push(rower.instantVelocityOfHandle())
      results.handlePowerCurve.push(rower.instantHandlePower())
    }
    if (rower.strokeState() === 'Drive' && previousState === 'Recovery') { results.strokes.push(recordStroke(rower, rower.totalNumberOfStrokes())) }
    if (rower.totalLinearDistanceSinceStart() < previousDistance) { results.distanceDecreases++ }
    if (!isFiniteState(rower)) { results.nonFiniteValues++ }
    previousState = rower.strokeState()
    previousDistance = rower.totalLinearDistanceSinceStart()
    impulse++
  }
  return results
}

function recordStroke (rower: Readonly<Rower>, strokesSinceRestart: Readonly<number>): strokeRecord {
  return {
    totalNumberOfStrokes: rower.totalNumberOfStrokes(),
    strokesSinceRestart,
    cycleDuration: rower.cycleDuration(),
    driveDuration: rower.driveDuration(),
    recoveryDuration: rower.recoveryDuration(),
    cycleLinearVelocity: rower.cycleLinearVelocity(),
    cyclePower: rower.cyclePower(),
    driveFlywheelWork: rower.driveFlywheelWork(),
    recoveryDragFactor: rower.recoveryDragFactor()
  }
}

/**
 * @description An undefined, NaN or infinite value makes the sum NaN or infinite
 */
function isFiniteState (rower: Readonly<Rower>): boolean {
  return Number.isFinite(rower.totalMovingTimeSinceStart() + rower.totalLinearDistanceSinceStart() + rower.totalFlywheelWorkSinceStart() + rower.instantForceOnHandle() + rower.instantVelocityOfHandle() + rower.instantHandlePower())
}

/**
 * @description Feeds a stroke chain to the rower as an interval session with rest intervals, as SessionManager.js runs one: halfway the recovery after
 * each of the restStrokes, stopMoving() starts the rest, and pauseMoving() ends it a quarter second into the drive restLength strokes later, after
 * which the rower restarts by itself. The impulses continue during the rests, as the flywheel keeps spinning
 */
function simulateIntervalSession (rower: Rower, stream: Readonly<datapointStream>, restStrokes: Readonly<number[]>, restLength: Readonly<number>): intervalSessionResults {
  const cycleDuration = cleanSimulatorRecovery.duration + theoreticalDriveDuration
  const results: intervalSessionResults = {
    strokes: [],
    restartStates: [],
    changesDuringRests: 0,
    distanceDecreases: 0,
    nonFiniteValues: 0
  }
  let rest = 0
  let isResting = false
  let isRestarting = false
  let strokesSinceRestart = 0
  let restTotals = ''
  let previousState = rower.strokeState()
  let previousDistance = rower.totalLinearDistanceSinceStart()
  let impulse = 0
  while (impulse < stream.currentDt.length) {
    // The rower handles the datapoint 12 impulses behind the one pushed
    const moment = (impulse >= 12 ? stream.time[impulse - 12] : 0)
    if (!isResting && rest < restStrokes.length && moment > restStrokes[rest] * cycleDuration + cleanSimulatorRecovery.duration / 2) {
      rower.stopMoving()
      isResting = true
      restTotals = `${rower.totalMovingTimeSinceStart()} ${rower.totalLinearDistanceSinceStart()} ${rower.totalFlywheelWorkSinceStart()} ${rower.totalNumberOfStrokes()}`
    }
    if (isResting && moment > (restStrokes[rest] + restLength + 1) * cycleDuration - theoreticalDriveDuration + 0.25) {
      rower.pauseMoving()
      isResting = false
      isRestarting = true
      rest++
    }
    rower.handleRotationImpulse(stream.currentDt[impulse])
    if (isResting && `${rower.totalMovingTimeSinceStart()} ${rower.totalLinearDistanceSinceStart()} ${rower.totalFlywheelWorkSinceStart()} ${rower.totalNumberOfStrokes()}` !== restTotals) { results.changesDuringRests++ }
    if (isRestarting && rower.strokeState() !== 'WaitingForDrive') {
      results.restartStates.push(rower.strokeState())
      isRestarting = false
      strokesSinceRestart = 0
    }
    if (rower.strokeState() === 'Drive' && previousState === 'Recovery') {
      strokesSinceRestart++
      results.strokes.push(recordStroke(rower, strokesSinceRestart))
    }
    if (rower.totalLinearDistanceSinceStart() < previousDistance) { results.distanceDecreases++ }
    if (!isFiniteState(rower)) { results.nonFiniteValues++ }
    previousState = rower.strokeState()
    previousDistance = rower.totalLinearDistanceSinceStart()
    impulse++
  }
  return results
}

/**
 * @description Checks every stroke the rower completed against the truth of the chain. From the given number of strokes after the start or a restart
 * on, the drag factor and the cyclic error filter have settled, so the bounds hold for the rest of the session, and the cycle velocity and the work
 * may not drift. The bounds of the drive and recovery durations include the offset of the stroke detection, as the rower detects the catch early
 */
function testStrokeStability (strokes: Readonly<strokeRecord[]>, settledStroke: Readonly<number>, bounds: Readonly<stabilityBounds>): void {
  const theoreticalCycleDuration = cleanSimulatorRecovery.duration + theoreticalDriveDuration
  const settledVelocities: number[] = []
  const settledWork: number[] = []
  let stroke = 0
  while (stroke < strokes.length) {
    const record = strokes[stroke]
    if (record.strokesSinceRestart > settledStroke) {
      testStrokeValue(record, 'cycleDuration', record.cycleDuration, theoreticalCycleDuration, bounds.cycleDuration)
      testStrokeValue(record, 'driveDuration', record.driveDuration, theoreticalDriveDuration, bounds.driveDuration)
      testStrokeValue(record, 'recoveryDuration', record.recoveryDuration, cleanSimulatorRecovery.duration, bounds.recoveryDuration)
      testStrokeValue(record, 'cycleLinearVelocity', record.cycleLinearVelocity, theoreticalCycleLinearVelocity, bounds.cycleLinearVelocity)
      testStrokeValue(record, 'cyclePower', record.cyclePower, theoreticalCyclePower, bounds.cyclePower)
      testStrokeValue(record, 'driveFlywheelWork', record.driveFlywheelWork, theoreticalDriveFlywheelWork, bounds.driveFlywheelWork)
      testStrokeValue(record, 'recoveryDragFactor', record.recoveryDragFactor, theoreticalDragFactor, bounds.recoveryDragFactor)
      settledVelocities.push(record.cycleLinearVelocity as number)
      settledWork.push(record.driveFlywheelWork as number)
    }
    stroke++
  }
  assert.isAtLeast(settledVelocities.length, 40, 'There should be at least 40 settled strokes to compare')
  let firstVelocity = 0
  let firstWork = 0
  let lastVelocity = 0
  let lastWork = 0
  let index = 0
  while (index < 20) {
    firstVelocity += settledVelocities[index] / 20
    firstWork += settledWork[index] / 20
    lastVelocity += settledVelocities[settledVelocities.length - 20 + index] / 20
    lastWork += settledWork[settledWork.length - 20 + index] / 20
    index++
  }
  assert.isAtMost(Math.abs(lastVelocity / firstVelocity - 1), 0.0001, `The mean cycleLinearVelocity of the last 20 settled strokes, ${lastVelocity} m/s, should match that of the first 20, ${firstVelocity} m/s`)
  assert.isAtMost(Math.abs(lastWork / firstWork - 1), 0.001, `The mean driveFlywheelWork of the last 20 settled strokes, ${lastWork} J, should match that of the first 20, ${firstWork} J`)
}

function testStrokeValue (record: Readonly<strokeRecord>, name: Readonly<string>, value: Readonly<number | undefined>, truth: Readonly<number>, bound: Readonly<number>): void {
  assert.isDefined(value, `${name} at stroke ${record.totalNumberOfStrokes} should be defined`)
  assert.isAtMost(Math.abs((value as number) / truth - 1), bound, `${name} at stroke ${record.totalNumberOfStrokes} is ${value}, the truth ${truth}`)
}

/**
 * @description Compares every reported value of the rower with that of the reference rower
 */
function testIdenticalState (rower: Readonly<Rower>, reference: Readonly<Rower>, moment: Readonly<string>): void {
  assert.strictEqual(rower.strokeState(), reference.strokeState(), `strokeState at ${moment}`)
  assert.strictEqual(rower.totalNumberOfStrokes(), reference.totalNumberOfStrokes(), `totalNumberOfStrokes at ${moment}`)
  assert.strictEqual(rower.driveLastStartTime(), reference.driveLastStartTime(), `driveLastStartTime at ${moment}`)
  assert.strictEqual(rower.totalMovingTimeSinceStart(), reference.totalMovingTimeSinceStart(), `totalMovingTimeSinceStart at ${moment}`)
  assert.strictEqual(rower.totalLinearDistanceSinceStart(), reference.totalLinearDistanceSinceStart(), `totalLinearDistanceSinceStart at ${moment}`)
  assert.strictEqual(rower.totalFlywheelWorkSinceStart(), reference.totalFlywheelWorkSinceStart(), `totalFlywheelWorkSinceStart at ${moment}`)
  assert.strictEqual(rower.cycleDuration(), reference.cycleDuration(), `cycleDuration at ${moment}`)
  assert.strictEqual(rower.cycleLinearDistance(), reference.cycleLinearDistance(), `cycleLinearDistance at ${moment}`)
  assert.strictEqual(rower.cycleLinearVelocity(), reference.cycleLinearVelocity(), `cycleLinearVelocity at ${moment}`)
  assert.strictEqual(rower.cyclePower(), reference.cyclePower(), `cyclePower at ${moment}`)
  assert.strictEqual(rower.driveDuration(), reference.driveDuration(), `driveDuration at ${moment}`)
  assert.strictEqual(rower.driveLinearDistance(), reference.driveLinearDistance(), `driveLinearDistance at ${moment}`)
  assert.strictEqual(rower.driveLength(), reference.driveLength(), `driveLength at ${moment}`)
  assert.strictEqual(rower.driveFlywheelWork(), reference.driveFlywheelWork(), `driveFlywheelWork at ${moment}`)
  assert.strictEqual(rower.recoveryDuration(), reference.recoveryDuration(), `recoveryDuration at ${moment}`)
  assert.strictEqual(rower.recoveryDragFactor(), reference.recoveryDragFactor(), `recoveryDragFactor at ${moment}`)
  assert.strictEqual(rower.instantForceOnHandle(), reference.instantForceOnHandle(), `instantForceOnHandle at ${moment}`)
  assert.strictEqual(rower.instantVelocityOfHandle(), reference.instantVelocityOfHandle(), `instantVelocityOfHandle at ${moment}`)
  assert.strictEqual(rower.instantHandlePower(), reference.instantHandlePower(), `instantHandlePower at ${moment}`)
}

/**
 * @description After a pause or stop, the open phase is booked and no per-stroke value is reported until a new cycle is complete
 */
function testNoStrokeValues (rower: Readonly<Rower>): void {
  testCycleDuration(rower, undefined)
  testCycleLinearDistance(rower, undefined)
  testCycleLinearVelocity(rower, undefined)
  testCyclePower(rower, undefined)
  testDriveDuration(rower, undefined)
  testDriveLinearDistance(rower, undefined)
  testDriveLength(rower, undefined)
  testDriveFlywheelWork(rower, undefined)
  testRecoveryDuration(rower, undefined)
  testInstantForceOnHandle(rower, 0)
  testInstantVelocityOfHandle(rower, 0)
  testInstantHandlePower(rower, 0)
}

/**
 * @description Checks the course of an interval session: each rest freezes the totals, the rower restarts in the drive after each rest, the distance
 * never decreases and every reported value is finite. The rower counts 200 drives minus the 12 in the rests, plus stroke 0
 */
function testIntervalSession (rower: Readonly<Rower>, results: Readonly<intervalSessionResults>): void {
  assert.deepStrictEqual(results.restartStates, ['Drive', 'Drive', 'Drive', 'Drive'], 'The rower should restart in the drive after each rest')
  assert.strictEqual(results.changesDuringRests, 0, `The totals changed ${results.changesDuringRests} times during a rest`)
  assert.strictEqual(results.distanceDecreases, 0, `The distance decreased ${results.distanceDecreases} times`)
  assert.strictEqual(results.nonFiniteValues, 0, `The rower reported ${results.nonFiniteValues} times a value that isn't finite`)
  testTotalNumberOfStrokes(rower, 189)
}

/**
 * @description The first impulse at or after the given moment
 */
function findImpulse (stream: Readonly<datapointStream>, moment: Readonly<number>): number {
  let impulse = 0
  while (impulse < stream.time.length && stream.time[impulse] < moment) {
    impulse++
  }
  return impulse
}

function testStrokeState (rower: Readonly<Rower>, expectedValue: Readonly<StrokeState>) {
  assert.strictEqual(rower.strokeState(), expectedValue, `strokeState should be ${expectedValue} at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.strokeState()}`)
}

function testTotalMovingTimeSinceStart (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(rower.totalMovingTimeSinceStart(), expectedValue, `totalMovingTimeSinceStart should be ${expectedValue} sec at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.totalMovingTimeSinceStart()}`)
}

function testTotalNumberOfStrokes (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  // Please note there is a stroke 0
  assert.strictEqual(rower.totalNumberOfStrokes() + 1, expectedValue, `totalNumberOfStrokes should be ${expectedValue} at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.totalNumberOfStrokes() + 1}`)
}

function testTotalLinearDistanceSinceStart (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(rower.totalLinearDistanceSinceStart(), expectedValue, `totalLinearDistanceSinceStart should be ${expectedValue} meters at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.totalLinearDistanceSinceStart()}`)
}

function testTotalFlywheelWorkSinceStart (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(rower.totalFlywheelWorkSinceStart(), expectedValue, `totalFlywheelWorkSinceStart should be ${expectedValue} Joules at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.totalFlywheelWorkSinceStart()}`)
}

function testDriveLastStartTime (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(rower.driveLastStartTime(), expectedValue, `driveLastStartTime should be ${expectedValue} sec at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.driveLastStartTime()}`)
}

function testCycleDuration (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(rower.cycleDuration(), expectedValue, `cycleDuration should be ${expectedValue} sec at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.cycleDuration()}`)
}

function testCycleLinearDistance (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(rower.cycleLinearDistance(), expectedValue, `cycleLinearDistance should be ${expectedValue} meters at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.cycleLinearDistance()}`)
}

function testCycleLinearVelocity (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(rower.cycleLinearVelocity(), expectedValue, `cycleLinearVelocity should be ${expectedValue} m/s at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.cycleLinearVelocity()}`)
}

function testCyclePower (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(rower.cyclePower(), expectedValue, `cyclePower should be ${expectedValue} Watt at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.cyclePower()}`)
}

function testDriveDuration (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(rower.driveDuration(), expectedValue, `driveDuration should be ${expectedValue} sec at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.driveDuration()}`)
}

function testDriveLinearDistance (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(rower.driveLinearDistance(), expectedValue, `driveLinearDistance should be ${expectedValue} meters at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.driveLinearDistance()}`)
}

function testDriveLength (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(rower.driveLength(), expectedValue, `driveLength should be ${expectedValue} meters at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.driveLength()}`)
}

function testDriveFlywheelWork (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(rower.driveFlywheelWork(), expectedValue, `driveFlywheelWork should be ${expectedValue} Joules at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.driveFlywheelWork()}`)
}

function testRecoveryDuration (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(rower.recoveryDuration(), expectedValue, `recoveryDuration should be ${expectedValue} sec at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.recoveryDuration()}`)
}

function testRecoveryDragFactor (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(rower.recoveryDragFactor(), expectedValue, `recoveryDragFactor should be ${expectedValue} N*m*s^2 at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.recoveryDragFactor()}`)
}

function testInstantForceOnHandle (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(rower.instantForceOnHandle(), expectedValue, `instantForceOnHandle should be ${expectedValue} Newton at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.instantForceOnHandle()}`)
}

function testInstantVelocityOfHandle (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(rower.instantVelocityOfHandle(), expectedValue, `instantVelocityOfHandle should be ${expectedValue} m/s at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.instantVelocityOfHandle()}`)
}

function testInstantHandlePower (rower: Readonly<Rower>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(rower.instantHandlePower(), expectedValue, `instantHandlePower should be ${expectedValue} Watt at ${rower.totalMovingTimeSinceStart()} sec, is ${rower.instantHandlePower()}`)
}

function testCurve (curveMetrics: Readonly<CurveAndMetrics>, expectedValue: Readonly<number[]>) {
  assert.strictEqual(curveMetrics.curve.toString(), expectedValue.toString(), `Expected curve should be ${expectedValue}, encountered ${curveMetrics.curve}`)
}

function testCurveLength (curveMetrics: Readonly<CurveAndMetrics>, expectedValue: Readonly<number>) {
  assert.strictEqual(curveMetrics.length, expectedValue, `Expected length should be ${expectedValue}, encountered ${curveMetrics.length}`)
}

function testCurveAverage (curveMetrics: Readonly<CurveAndMetrics>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(curveMetrics.average, expectedValue, `Expected average should be ${expectedValue}, encountered ${curveMetrics.average}`)
}

function testCurvePeak (curveMetrics: Readonly<CurveAndMetrics>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(curveMetrics.peak, expectedValue, `Expected peak should be ${expectedValue}, encountered ${curveMetrics.peak}`)
}

function testCurvePeakPosition (curveMetrics: Readonly<CurveAndMetrics>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(curveMetrics.peakNormalizedPosition, expectedValue, `Expected peakNormalizedPosition should be ${expectedValue}, encountered ${curveMetrics.peakNormalizedPosition}`)
}
