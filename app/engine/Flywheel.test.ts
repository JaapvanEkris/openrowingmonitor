/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file This test is a test of the Flywheel object, that tests whether it translates the impulses of the magnets correctly into the angular position,
 * velocity, acceleration, torque and drag factor of the flywheel, and whether it reports the flywheel's state correctly to the stroke detection.
 *
 * The tests, in order of appearance:
 * - Init_01 to _04: Behaviour at initialisation, and with datapoints pushed before and after triggering maintainStateAndMetrics()
 * - StrokeDetection_01 to _04: The state inspection functions used by the stroke detection, with constant datapoints (with a recovery slope above and
 *   at 0), slightly decaying and slightly accelerating datapoints
 * - Behaviour_01: Behaviour when switching maintainStateOnly on
 * - Data_Behaviour_01: Response to a noise-free stroke
 * - Alg_Integration_01 to _03: Integration with the underlying MovingRegressor, for a quadratic and a cubic function, the latter also with +/- 0.0001 error
 * - Drag_01 and _02: Drag factor after one and after seven recoveries of the stroke chain with clean data, Drag_02 being the baseline for the CECFilter
 *   and Edge tests
 * - Drag_03 and _04: Rejection of a recovery with a slope of 0, and acceptance of a recovery with a marginal slope
 * - CECFilter_01 to _03: The seven recoveries of Drag_02 with systematic, random, and random and systematic noise, testing the cyclic error filter
 * - CurveFidelity_01 to _09: Velocity, acceleration and torque curves of the third drive of a three-stroke chain with clean data, for the pyramid,
 *   parabola, dromedaryLeft, dromedaryRight, camel, alps, artificialStroke and cleanSimulatorDrive; _09 takes the recovery before that drive
 * - Noisy_CurveFidelity_01 to _09, Biased_CurveFidelity_01 to _09 and RandomAndSystematic_CurveFidelity_01 to _09: The same with random, systematic,
 *   and random and systematic noise
 * - Totals_01 to _04: Totals, state and the curves of the last drive after 200 strokes, with clean data, random, systematic, and random and
 *   systematic noise
 * - Dwell_01 to _04: State after six strokes and a dwell, with the same four noise variants
 * - Theoretical_01 to _03: Recorded simulations of the theoretical model: clean, with random noise and with magnet positioning errors
 * - C2_ModelC_01, C2_RowErg_01, DKN_R320_01, NordicT_RX800_01, Merarch_R50_01, Oartec_Slider_01, Schwinn_Wndrggr_01, Sportstech_WRX700_01 and _02,
 *   TopiomV2_01: Recorded sessions with the supported machine profiles. As the Flywheel doesn't detect strokes, none of the recorded data triggers
 *   the drag calculation
 * - Edge_01 to _06: The seven recoveries of CECFilter_01 with a missed impulse, a stray datapoint or a debounce failure halfway the third drive or the
 *   third recovery, causing a magnet misalignment
 * - Edge_07 and _08: Datapoints that flatline in the second recovery, and in the drive directly after the first recovery
 */
// @vitest-environment node
import { test, assert, describe } from 'vitest'
import { deepMerge } from '../tools/Helper.js'
import { alps, artificialStroke, camel, cleanSimulatorDrive, cleanSimulatorDwell, cleanSimulatorRecovery, createImpulseStream, createStrokeChain, dromedaryLeft, dromedaryRight, parabola, pyramid, fuzzing } from './utils/BasicCurves.ts'
import { createCurveMetrics } from './utils/CurveMetrics.ts'
import { replayRowingSession } from '../recorders/RowingReplayer.js'
import rowerProfiles from '../../config/rowerProfiles.js'

import { createFlywheel } from './Flywheel.ts'

const baseConfig = { // Based on Concept 2 settings, as this is the validation system
  numOfImpulsesPerRevolution: 6,
  sprocketRadius: 1.4,
  maximumStrokeTimeBeforePause: 6.0,
  dragFactor: 110,
  autoAdjustDragFactor: true,
  minimumDragQuality: 0.95,
  dragFactorSmoothing: 3,
  minimumTimeBetweenImpulses: 0.005,
  maximumTimeBetweenImpulses: 0.020,
  flankLength: 12,
  systematicErrorAgressiveness: 0,
  systematicErrorNumberOfDatapoints: 1,
  minimumStrokeQuality: 0.36,
  minimumForceBeforeStroke: 10,
  minimumRecoverySlope: 0.00070,
  autoAdjustRecoverySlope: true,
  autoAdjustRecoverySlopeMargin: 0.15,
  minimumDriveTime: 0.40,
  minimumRecoveryTime: 0.90,
  flywheelInertia: 0.1031,
  magicConstant: 2.8
}

describe('Initialisation of the Flywheel object', () => {
  /**
   * @description Test behaviour for no datapoints
   */
  test('Init_01: Correct Flywheel behaviour at initialisation', () => {
    const flywheel = createFlywheel(baseConfig)
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    testTorque(flywheel, 0)
    testDragFactor(flywheel, 110)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, false)
    testIsPowered(flywheel, false)
    testIsAboveMinimumSpeed(flywheel, false)
  })

  /**
   * A drive without any acceleration
   */
  test('Init_02: Correct Flywheel behaviour without triggering maintainStateAndMetrics(), datapoints above maximumTimeBetweenImpulses', async () => {
    const flywheel = createFlywheel(baseConfig)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testIsDragFactorReliable(flywheel, false)
    testDragFactor(flywheel, baseConfig.dragFactor)

    for (let i = 0; i < 240; i++) {
      flywheel.pushValue(0.028)
    }

    // Check the Flywheel state
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    testTorque(flywheel, 0)
    testDragFactor(flywheel, baseConfig.dragFactor)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, false)
    testIsPowered(flywheel, true)
    testIsAboveMinimumSpeed(flywheel, false)
  })

  /**
   * A drive without any acceleration
   */
  test('Init_03: Correct Flywheel behaviour without triggering maintainStateAndMetrics(), datapoints faster then maximumTimeBetweenImpulses', async () => {
    const flywheel = createFlywheel(baseConfig)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testIsDragFactorReliable(flywheel, false)
    testDragFactor(flywheel, baseConfig.dragFactor)

    for (let i = 0; i < 240; i++) {
      flywheel.pushValue(0.008)
    }

    // Check the Flywheel state
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    testTorque(flywheel, 0)
    testDragFactor(flywheel, baseConfig.dragFactor)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, false)
    testIsPowered(flywheel, true)
    testIsAboveMinimumSpeed(flywheel, true)
  })

  test('Init_04: Correct Flywheel behaviour when triggering maintainStateAndMetrics()', async () => {
    const flywheel = createFlywheel(baseConfig)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testIsDragFactorReliable(flywheel, false)
    testDragFactor(flywheel, baseConfig.dragFactor)

    for (let i = 0; i < 240; i++) {
      flywheel.pushValue(0.008)
    }

    // Check the Flywheel state
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    testTorque(flywheel, 0)
    testDragFactor(flywheel, baseConfig.dragFactor)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, false)
    testIsPowered(flywheel, true)
    testIsAboveMinimumSpeed(flywheel, true)

    flywheel.maintainStateAndMetrics()

    for (let i = 0; i < 240; i++) {
      flywheel.pushValue(0.008)
    }

    // Check the Flywheel state
    testDeltaTime(flywheel, 0.008)
    testSpinningTime(flywheel, 1.9200000000000015)
    testAngularPosition(flywheel, 250.28021473598685)
    testAngularVelocity(flywheel, 130.89969389957477)
    testAngularAcceleration(flywheel, 7.641968291334616e-13)
    testTorque(flywheel, 1.88482028493034)
    testDragFactor(flywheel, baseConfig.dragFactor)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, false)
    testIsPowered(flywheel, true)
    testIsAboveMinimumSpeed(flywheel, true)
  })
})

describe('Initial smoke test of flywheel state inspection functions (used by stroke detection)', () => {
  /**
   * A drive without any acceleration
   */
  test('StrokeDetection_01: Correct Flywheel behaviour with identical datapoints faster then maximumTimeBetweenImpulses, recoveryslope > 0', async () => {
    const flywheel = createFlywheel(baseConfig)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testIsDragFactorReliable(flywheel, false)
    testDragFactor(flywheel, baseConfig.dragFactor)

    flywheel.maintainStateAndMetrics()

    for (let i = 0; i < 240; i++) {
      flywheel.pushValue(0.008)
    }

    // Check the Flywheel state
    testDeltaTime(flywheel, 0.008)
    testSpinningTime(flywheel, 1.8240000000000014)
    testAngularPosition(flywheel, 238.76104167282426)
    testAngularVelocity(flywheel, 130.8996938995745)
    testAngularAcceleration(flywheel, 9.655025220322944e-13) // Algorithmic Noise
    testTorque(flywheel, 1.8848202849303526)
    testDragFactor(flywheel, baseConfig.dragFactor)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, false)
    testIsPowered(flywheel, true) // As there is a dragslope > 0, this is correct
    testIsAboveMinimumSpeed(flywheel, true)
  })

  /**
   * A drive without any acceleration
   */
  test('StrokeDetection_02: Correct Flywheel behaviour with datapoints faster then maximumTimeBetweenImpulses, recoveryslope = 0', async () => {
    const config = { ...baseConfig }
    config.minimumRecoverySlope = 0
    const flywheel = createFlywheel(config)
    config.minimumRecoverySlope = 0
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testIsDragFactorReliable(flywheel, false)
    testDragFactor(flywheel, baseConfig.dragFactor)

    flywheel.maintainStateAndMetrics()

    for (let i = 0; i < 240; i++) {
      flywheel.pushValue(0.008)
    }

    // Check the Flywheel state
    testDeltaTime(flywheel, 0.008)
    testSpinningTime(flywheel, 1.8240000000000014)
    testAngularPosition(flywheel, 238.76104167282426)
    testAngularVelocity(flywheel, 130.8996938995745)
    testAngularAcceleration(flywheel, 9.655025220322944e-13) // Algorithmic Noise
    testTorque(flywheel, 1.8848202849303526)
    testDragFactor(flywheel, baseConfig.dragFactor)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false) // As there is a dragslope = 0, this is correct
    testIsAboveMinimumSpeed(flywheel, true)
  })

  /**
   * A slowly decaying flywheel
   */
  test('StrokeDetection_03: Correct Flywheel behaviour with data below maximumTimeBetweenImpulses, slightly decaying', async () => {
    const config = { ...baseConfig }
    config.minimumRecoverySlope = 0
    const flywheel = createFlywheel(config)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testIsDragFactorReliable(flywheel, false)
    testDragFactor(flywheel, baseConfig.dragFactor)

    // Activate the flywheel
    flywheel.maintainStateAndMetrics()

    for (let i = 0; i < 240; i++) {
      flywheel.pushValue(0.008 + (i * 0.0000000000000000001))
    }

    // Check the Flywheel state
    testDeltaTime(flywheel, 0.008000000000000023)
    testSpinningTime(flywheel, 1.8240000000000016)
    testAngularPosition(flywheel, 238.76104167282426)
    testAngularVelocity(flywheel, 130.8996938995745)
    testAngularAcceleration(flywheel, 9.655025220322944e-13)
    testTorque(flywheel, 1.8848202849303526)
    testDragFactor(flywheel, baseConfig.dragFactor)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    testIsAboveMinimumSpeed(flywheel, true)
  })

  /**
   * A slowly accelerating flywheel
   */
  test('StrokeDetection_04: Correct Flywheel behaviour with data below maximumTimeBetweenImpulses, slightly accelerating', async () => {
    const config = { ...baseConfig }
    config.minimumRecoverySlope = 0
    const flywheel = createFlywheel(config)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testIsDragFactorReliable(flywheel, false)
    testDragFactor(flywheel, baseConfig.dragFactor)

    // Activate the flywheel
    flywheel.maintainStateAndMetrics()

    for (let i = 0; i < 240; i++) {
      flywheel.pushValue(0.008 - (i * 0.0000000000000000001))
    }

    // Check the Flywheel state
    testDeltaTime(flywheel, 0.007999999999999978)
    testSpinningTime(flywheel, 1.8240000000000014)
    testAngularPosition(flywheel, 238.76104167282426)
    testAngularVelocity(flywheel, 130.8996938995745)
    testAngularAcceleration(flywheel, 9.655025220322944e-13)
    testTorque(flywheel, 1.8848202849303526)
    testDragFactor(flywheel, baseConfig.dragFactor)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, false)
    testIsPowered(flywheel, true)
    testIsAboveMinimumSpeed(flywheel, true)
  })
})

describe('State dependent behaviour of the Flywheel object', () => {
  /**
   * @description Test behaviour for not maintaining metrics
   */
  test('Behaviour_01: Correct Flywheel behaviour when switching maintainStateOnly on', () => {
    const flywheel = createFlywheel(baseConfig)

    flywheel.maintainStateAndMetrics()
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    testTorque(flywheel, 0)
    testDragFactor(flywheel, 110)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, false)
    testIsPowered(flywheel, false)
    flywheel.maintainStateOnly()
    flywheel.pushValue(0.011221636)
    flywheel.pushValue(0.011175504)
    flywheel.pushValue(0.01116456)
    flywheel.pushValue(0.011130263)
    flywheel.pushValue(0.011082613)
    flywheel.pushValue(0.011081761)
    flywheel.pushValue(0.011062297)
    flywheel.pushValue(0.011051853)
    flywheel.pushValue(0.010973313)
    flywheel.pushValue(0.010919756)
    flywheel.pushValue(0.01086431)
    flywheel.pushValue(0.010800864)
    flywheel.pushValue(0.010956987)
    flywheel.pushValue(0.010653396)
    flywheel.pushValue(0.010648619)
    flywheel.pushValue(0.010536818)
    flywheel.pushValue(0.010526151)
    flywheel.pushValue(0.010511225)
    flywheel.pushValue(0.010386684)
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    testTorque(flywheel, 0)
    testDragFactor(flywheel, 110)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, false)
    testIsPowered(flywheel, true)
    flywheel.pushValue(0.010769)
    flywheel.pushValue(0.010707554)
    flywheel.pushValue(0.010722165)
    flywheel.pushValue(0.01089567)
    flywheel.pushValue(0.010917504)
    flywheel.pushValue(0.010997969)
    flywheel.pushValue(0.011004655)
    flywheel.pushValue(0.011013618)
    flywheel.pushValue(0.011058193)
    flywheel.pushValue(0.010807149)
    flywheel.pushValue(0.0110626)
    flywheel.pushValue(0.011090787)
    flywheel.pushValue(0.011099509)
    flywheel.pushValue(0.011131862)
    flywheel.pushValue(0.011209919)
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    testTorque(flywheel, 0)
    testDragFactor(flywheel, 110)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
  })
})

describe('Basic reponse of Flywheel on data pushes', () => {
  /**
   * @description Test behaviour for perfect stroke
   */
  test('Data_Behaviour_01: Correct Flywheel behaviour for a noisefree stroke', () => {
    const flywheel = createFlywheel(baseConfig)

    flywheel.maintainStateAndMetrics()
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    testTorque(flywheel, 0)
    testDragFactor(flywheel, 110)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, false)
    testIsPowered(flywheel, false)
    flywheel.pushValue(0.011221636)
    flywheel.pushValue(0.011175504)
    flywheel.pushValue(0.01116456)
    flywheel.pushValue(0.011130263)
    flywheel.pushValue(0.011082613)
    flywheel.pushValue(0.011081761)
    flywheel.pushValue(0.011062297)
    flywheel.pushValue(0.011051853)
    flywheel.pushValue(0.010973313)
    flywheel.pushValue(0.010919756)
    flywheel.pushValue(0.01086431)
    flywheel.pushValue(0.010800864)
    flywheel.pushValue(0.010956987)
    flywheel.pushValue(0.010653396)
    flywheel.pushValue(0.010648619)
    flywheel.pushValue(0.010536818)
    flywheel.pushValue(0.010526151)
    flywheel.pushValue(0.010511225)
    flywheel.pushValue(0.010386684)
    testDeltaTime(flywheel, 0.011062297)
    testSpinningTime(flywheel, 0.077918634)
    testAngularPosition(flywheel, 7.330382858376184)
    testAngularVelocity(flywheel, 94.87780441932146)
    testAngularAcceleration(flywheel, 28.118482473055646)
    testTorque(flywheel, 3.889213297829449)
    testDragFactor(flywheel, 110)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, false)
    testIsPowered(flywheel, true)
    flywheel.pushValue(0.010769)
    flywheel.pushValue(0.010707554)
    flywheel.pushValue(0.010722165)
    flywheel.pushValue(0.01089567)
    flywheel.pushValue(0.010917504)
    flywheel.pushValue(0.010997969)
    flywheel.pushValue(0.011004655)
    flywheel.pushValue(0.011013618)
    flywheel.pushValue(0.011058193)
    flywheel.pushValue(0.010807149)
    flywheel.pushValue(0.0110626)
    flywheel.pushValue(0.011090787)
    flywheel.pushValue(0.011099509)
    flywheel.pushValue(0.011131862)
    flywheel.pushValue(0.011209919)
    testDeltaTime(flywheel, 0.010722165)
    testSpinningTime(flywheel, 0.23894732900000007)
    testAngularPosition(flywheel, 23.03834612632515)
    testAngularVelocity(flywheel, 97.06865123853966)
    testAngularAcceleration(flywheel, -32.758737522119524)
    testTorque(flywheel, -2.3409703026709057)
    testDragFactor(flywheel, 110)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    flywheel.pushValue(0.020769)
    flywheel.pushValue(0.020707554)
    flywheel.pushValue(0.020722165)
    flywheel.pushValue(0.02089567)
    flywheel.pushValue(0.020917504)
    flywheel.pushValue(0.020997969)
    flywheel.pushValue(0.021004655)
    flywheel.pushValue(0.021013618)
    flywheel.pushValue(0.021058193)
    flywheel.pushValue(0.020807149)
    flywheel.pushValue(0.0210626)
    flywheel.pushValue(0.021090787)
    flywheel.pushValue(0.021099509)
    flywheel.pushValue(0.021131862)
    flywheel.pushValue(0.021209919)
    testDeltaTime(flywheel, 0.020722165)
    testSpinningTime(flywheel, 0.43343548300000007)
    testAngularPosition(flywheel, 38.746309394274114)
    testAngularVelocity(flywheel, 52.04451002931249)
    testAngularAcceleration(flywheel, -172.21459767391786)
    testTorque(flywheel, -17.457375607519896)
    testDragFactor(flywheel, 110)
    testIsDwelling(flywheel, true)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
  })
})

describe('Tntegration test with the underlying MovingRegressor object (tests repeated from MovingRegressor.ts)', () => {
  /**
   * @description Test of the integration of the underlying MovingRegressor object
   * This uses the same data as the function y = 2 x^2 + 4 * x
   */
  test('Alg_Integration_01: Test of correct algorithmic chain integration of MovingRegressor and Flywheel object for quadratic function f(x) = 2 * x^2 + 4 * x', () => {
    const testConfig = {
      numOfImpulsesPerRevolution: 6,
      sprocketRadius: 1,
      maximumStrokeTimeBeforePause: 6.0,
      dragFactor: 10,
      autoAdjustDragFactor: false,
      minimumDragQuality: 0.95,
      dragFactorSmoothing: 3,
      minimumTimeBetweenImpulses: 0,
      maximumTimeBetweenImpulses: 1,
      flankLength: 12,
      systematicErrorAgressiveness: 0,
      systematicErrorNumberOfDatapoints: 1,
      minimumStrokeQuality: 0.36,
      minimumForceBeforeStroke: 0,
      minimumRecoverySlope: 0.00070,
      autoAdjustRecoverySlope: false,
      autoAdjustRecoverySlopeMargin: 0.15,
      minimumDriveTime: 0.40,
      minimumRecoveryTime: 0.90,
      flywheelInertia: 0.1031,
      magicConstant: 2.8
    }
    const flywheel = createFlywheel(testConfig) // Please note, Datapoint 0 is automatically added by this initialisation

    flywheel.maintainStateAndMetrics()
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.234341433963188) // Datapoint 1
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.196461680094298) // Datapoint 2
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.172567188397595) // Datapoint 3
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.155718979643243) // Datapoint 4
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.143013206725950) // Datapoint 5
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.132987841748253) // Datapoint 6
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.124815090780014) // Datapoint 7
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.117986192571703) // Datapoint 8
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.112168841458569) // Datapoint 9
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.107135523306685) // Datapoint 10
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.102724506937187) // Datapoint 11
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.098817239158663) // Datapoint 12
    testDeltaTime(flywheel, 0) // Values from Datapoint 0 are now passsing through
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 4.000000000000005)
    testAngularAcceleration(flywheel, 3.999999999999987)
    flywheel.pushValue(0.095324565640171) // Datapoint 13
    testDeltaTime(flywheel, 0.234341433963188) // Values from Datapoint 1 are now passsing through
    testSpinningTime(flywheel, 0.234341433963188)
    testAngularPosition(flywheel, 1.0471975511965976)
    testAngularVelocity(flywheel, 4.937365735852753)
    testAngularAcceleration(flywheel, 3.999999999999988)
    flywheel.pushValue(0.092177973027300) // Datapoint 14
    testDeltaTime(flywheel, 0.196461680094298) // Values from Datapoint 2 are now passsing through
    testSpinningTime(flywheel, 0.430803114057486)
    testAngularPosition(flywheel, 2.0943951023931953)
    testAngularVelocity(flywheel, 5.723212456229943)
    testAngularAcceleration(flywheel, 3.999999999999985)
    flywheel.pushValue(0.089323823233014) // Datapoint 15
    testDeltaTime(flywheel, 0.172567188397595) // Values from Datapoint 3 are now passsing through
    testSpinningTime(flywheel, 0.6033703024550809)
    testAngularPosition(flywheel, 3.141592653589793)
    testAngularVelocity(flywheel, 6.413481209820317)
    testAngularAcceleration(flywheel, 3.9999999999999805)
    flywheel.pushValue(0.086719441920360) // Datapoint 16
    testDeltaTime(flywheel, 0.155718979643243) // Values from Datapoint 4 are now passsing through
    testSpinningTime(flywheel, 0.7590892820983239)
    testAngularPosition(flywheel, 4.1887902047863905)
    testAngularVelocity(flywheel, 7.036357128393282)
    testAngularAcceleration(flywheel, 3.9999999999999734)
    flywheel.pushValue(0.084330395149166) // Datapoint 17
    testDeltaTime(flywheel, 0.143013206725950) // Values from Datapoint 5 are now passsing through
    testSpinningTime(flywheel, 0.9021024888242739)
    testAngularPosition(flywheel, 5.235987755982988)
    testAngularVelocity(flywheel, 7.608409955297075)
    testAngularAcceleration(flywheel, 3.999999999999972)
    flywheel.pushValue(0.082128549835466) // Datapoint 18
    testDeltaTime(flywheel, 0.132987841748253) // Values from Datapoint 6 are now passsing through
    testSpinningTime(flywheel, 1.035090330572527)
    testAngularPosition(flywheel, 6.283185307179586)
    testAngularVelocity(flywheel, 8.140361322290087)
    testAngularAcceleration(flywheel, 3.9999999999999782)
    flywheel.pushValue(0.080090664596669) // Datapoint 19
    testDeltaTime(flywheel, 0.124815090780014) // Values from Datapoint 7 are now passsing through
    testSpinningTime(flywheel, 1.159905421352541)
    testAngularPosition(flywheel, 7.330382858376184)
    testAngularVelocity(flywheel, 8.63962168541014)
    testAngularAcceleration(flywheel, 3.9999999999999813)
    flywheel.pushValue(0.078197347646078) // Datapoint 20
    testDeltaTime(flywheel, 0.117986192571703) // Values from Datapoint 8 are now passsing through
    testSpinningTime(flywheel, 1.277891613924244)
    testAngularPosition(flywheel, 8.377580409572781)
    testAngularVelocity(flywheel, 9.111566455696954)
    testAngularAcceleration(flywheel, 3.9999999999999845)
    flywheel.pushValue(0.076432273828253) // Datapoint 21
    testDeltaTime(flywheel, 0.112168841458569) // Values from Datapoint 9 are now passsing through
    testSpinningTime(flywheel, 1.390060455382813)
    testAngularPosition(flywheel, 9.42477796076938)
    testAngularVelocity(flywheel, 9.560241821531228)
    testAngularAcceleration(flywheel, 3.9999999999999805)
    flywheel.pushValue(0.074781587915460) // Datapoint 22
    testDeltaTime(flywheel, 0.107135523306685) // Values from Datapoint 10 are now passsing through
    testSpinningTime(flywheel, 1.4971959786894982)
    testAngularPosition(flywheel, 10.471975511965976)
    testAngularVelocity(flywheel, 9.988783914757974)
    testAngularAcceleration(flywheel, 3.9999999999999765)
    flywheel.pushValue(0.073233443959153) // Datapoint 23
    testDeltaTime(flywheel, 0.102724506937187) // Values from Datapoint 11 are now passsing through
    testSpinningTime(flywheel, 1.599920485626685)
    testAngularPosition(flywheel, 11.519173063162574)
    testAngularVelocity(flywheel, 10.399681942506726)
    testAngularAcceleration(flywheel, 3.99999999999997)
    flywheel.pushValue(0.071777645486524) // Datapoint 24
    testDeltaTime(flywheel, 0.098817239158663) // Values from Datapoint 12 are now passsing through
    testSpinningTime(flywheel, 1.6987377247853481)
    testAngularPosition(flywheel, 12.566370614359172)
    testAngularVelocity(flywheel, 10.794950899141375)
    testAngularAcceleration(flywheel, 3.999999999999958)
    flywheel.pushValue(0.070405361445316) // Datapoint 25
    testDeltaTime(flywheel, 0.095324565640171) // Values from Datapoint 13 are now passsing through
    testSpinningTime(flywheel, 1.794062290425519)
    testAngularPosition(flywheel, 13.613568165555769)
    testAngularVelocity(flywheel, 11.17624916170206)
    testAngularAcceleration(flywheel, 3.999999999999946)
    flywheel.pushValue(0.069108899742145) // Datapoint 26
    testDeltaTime(flywheel, 0.092177973027300) // Values from Datapoint 14 are now passsing through
    testSpinningTime(flywheel, 1.886240263452819)
    testAngularPosition(flywheel, 14.660765716752367)
    testAngularVelocity(flywheel, 11.544961053811264)
    testAngularAcceleration(flywheel, 3.999999999999934)
    flywheel.pushValue(0.067881525062373) // Datapoint 27
    testDeltaTime(flywheel, 0.089323823233014) // Values from Datapoint 15 are now passsing through
    testSpinningTime(flywheel, 1.975564086685833)
    testAngularPosition(flywheel, 15.707963267948964)
    testAngularVelocity(flywheel, 11.902256346743307)
    testAngularAcceleration(flywheel, 3.999999999999923)
    flywheel.pushValue(0.066717311088441) // Datapoint 28
    testDeltaTime(flywheel, 0.086719441920360) // Values from Datapoint 16 are now passsing through
    testSpinningTime(flywheel, 2.062283528606193)
    testAngularPosition(flywheel, 16.755160819145562)
    testAngularVelocity(flywheel, 12.249134114424738)
    testAngularAcceleration(flywheel, 3.9999999999999196)
    flywheel.pushValue(0.065611019694526) // Datapoint 29
    testDeltaTime(flywheel, 0.084330395149166) // Values from Datapoint 17 are now passsing through
    testSpinningTime(flywheel, 2.1466139237553588)
    testAngularPosition(flywheel, 17.80235837034216)
    testAngularVelocity(flywheel, 12.586455695021385)
    testAngularAcceleration(flywheel, 3.9999999999999254)
    flywheel.pushValue(0.064558001484125) // Datapoint 30
    testDeltaTime(flywheel, 0.082128549835466) // Values from Datapoint 18 are now passsing through
    testSpinningTime(flywheel, 2.228742473590825)
    testAngularPosition(flywheel, 18.84955592153876)
    testAngularVelocity(flywheel, 12.914969894363233)
    testAngularAcceleration(flywheel, 3.999999999999936)
    flywheel.pushValue(0.063554113352442) // Datapoint 31
    testDeltaTime(flywheel, 0.080090664596669) // Values from Datapoint 19 are now passsing through
    testSpinningTime(flywheel, 2.308833138187494)
    testAngularPosition(flywheel, 19.896753472735355)
    testAngularVelocity(flywheel, 13.235332552749895)
    testAngularAcceleration(flywheel, 3.9999999999999543)
  })

  /**
   * @description Test of the integration of the underlying MovingRegressor object
   * The data follows the function y = X^3 + 2 * x^2 + 4 * x
   * To test if multiple quadratic regressions can decently approximate a cubic function
   */
  test('Alg_Integration_02: Test of correct algorithmic integration of MovingRegressor and Flywheel object for cubic function f(x) = X^3 + 2 * x^2 + 4 * x', () => {
    const testConfig = {
      numOfImpulsesPerRevolution: 6,
      sprocketRadius: 1,
      maximumStrokeTimeBeforePause: 6.0,
      dragFactor: 10,
      autoAdjustDragFactor: false,
      minimumDragQuality: 0.95,
      dragFactorSmoothing: 3,
      minimumTimeBetweenImpulses: 0,
      maximumTimeBetweenImpulses: 1,
      flankLength: 12,
      systematicErrorAgressiveness: 0,
      systematicErrorNumberOfDatapoints: 1,
      minimumStrokeQuality: 0.36,
      minimumForceBeforeStroke: 0,
      minimumRecoverySlope: 0.00070,
      autoAdjustRecoverySlope: false,
      autoAdjustRecoverySlopeMargin: 0.15,
      minimumDriveTime: 0.40,
      minimumRecoveryTime: 0.90,
      flywheelInertia: 0.1031,
      magicConstant: 2.8
    }
    const flywheel = createFlywheel(testConfig) // Please note, Datapoint 0 is automatically added by this initialisation

    flywheel.maintainStateAndMetrics()
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.231815755285445) // Datapoint 1
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.186170118209325) // Datapoint 2
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.155673811324399) // Datapoint 3
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.134264409859047) // Datapoint 4
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.118490308292909) // Datapoint 5
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.106396192260267) // Datapoint 6
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.096822693623239) // Datapoint 7
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.08904704613513) // Datapoint 8
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.08259777558252) // Datapoint 9
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.077155055952201) // Datapoint 10
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.072494552013330) // Datapoint 11
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.068454336759262) // Datapoint 12
    testDeltaTime(flywheel, 0) // Values from Datapoint 0 are now passsing through
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 2.71869217996213) // Theoretical value: 4
    testAngularAcceleration(flywheel, 7.973029696879673) // Theoretical value: 4
    flywheel.pushValue(0.064914611722656) // Datapoint 13
    testDeltaTime(flywheel, 0.231815755285445) // Values from Datapoint 1 are now passsing through
    testSpinningTime(flywheel, 0.231815755285445)
    testAngularPosition(flywheel, 1.0471975511965976)
    testAngularVelocity(flywheel, 4.531669184748362) // Theoretical value: 5.088478654, error: -6,64%
    testAngularAcceleration(flywheel, 8.038768248410332) // Theoretical value: 5.390894532, error: 38,46%
    flywheel.pushValue(0.061784830519864) // Datapoint 14
    testDeltaTime(flywheel, 0.186170118209325) // Values from Datapoint 2 are now passsing through
    testSpinningTime(flywheel, 0.41798587349477)
    testAngularPosition(flywheel, 2.0943951023931953)
    testAngularVelocity(flywheel, 5.967667299405794) // Theoretical value: 6.196080065, error: -2,14%
    testAngularAcceleration(flywheel, 8.236804545714307) // Theoretical value: 6.507915241, error: 18,21%
    flywheel.pushValue(0.058995265576639) // Datapoint 15
    testDeltaTime(flywheel, 0.155673811324399) // Values from Datapoint 3 are now passsing through
    testSpinningTime(flywheel, 0.5736596848191691)
    testAngularPosition(flywheel, 3.141592653589793)
    testAngularVelocity(flywheel, 7.197092851905161) // Theoretical value: 7.281895041, error: -0,79%
    testAngularAcceleration(flywheel, 8.518204418002698) // Theoretical value: 7.441958109, error: 9,49%
    flywheel.pushValue(0.056491331538715) // Datapoint 16
    testDeltaTime(flywheel, 0.134264409859047) // Values from Datapoint 4 are now passsing through
    testSpinningTime(flywheel, 0.707924094678216)
    testAngularPosition(flywheel, 4.1887902047863905)
    testAngularVelocity(flywheel, 8.310523677702802) // Theoretical value: 8.33516595, error: -0,42%
    testAngularAcceleration(flywheel, 8.925144443071286) // Theoretical value: 8.247544568, error: 4,32%
    flywheel.pushValue(0.054229670373632) // Datapoint 17
    testDeltaTime(flywheel, 0.118490308292909) // Values from Datapoint 5 are now passsing through
    testSpinningTime(flywheel, 0.826414402971125)
    testAngularPosition(flywheel, 5.235987755982988)
    testAngularVelocity(flywheel, 9.349189093916099) // Theoretical value: 9.354539908, error: -0,44%
    testAngularAcceleration(flywheel, 9.338479000418914) // Theoretical value: 8.958486418, error: 1,06%
    flywheel.pushValue(0.052175392433679) // Datapoint 18
    testDeltaTime(flywheel, 0.106396192260267) // Values from Datapoint 6 are now passsing through
    testSpinningTime(flywheel, 0.932810595231392)
    testAngularPosition(flywheel, 6.283185307179586)
    testAngularVelocity(flywheel, 10.332596543469986) // Theoretical value: 10.3416492, error: -0,56%
    testAngularAcceleration(flywheel, 9.756662338364878) // Theoretical value: 9.596863571, error: -0,95%
    flywheel.pushValue(0.05030009417797) // Datapoint 19
    testDeltaTime(flywheel, 0.096822693623239) // Values from Datapoint 7 are now passsing through
    testSpinningTime(flywheel, 1.029633288854631)
    testAngularPosition(flywheel, 7.330382858376184)
    testAngularVelocity(flywheel, 11.277245880348168) // Theoretical value: 11.29896728, error: -0,68%
    testAngularAcceleration(flywheel, 10.181661539451) // Theoretical value: 10.17779973, error: -2,15%
    flywheel.pushValue(0.04858040892819) // Datapoint 20
    testDeltaTime(flywheel, 0.08904704613513) // Values from Datapoint 8 are now passsing through
    testSpinningTime(flywheel, 1.118680334989761)
    testAngularPosition(flywheel, 8.377580409572781)
    testAngularVelocity(flywheel, 12.19262753302213) // Theoretical value: 12.22905842, error: -0,76%
    testAngularAcceleration(flywheel, 10.609215548517843) // Theoretical value: 10.71208201, error: -2,78%
    flywheel.pushValue(0.046996930546829) // Datapoint 21
    testDeltaTime(flywheel, 0.08259777558252) // Values from Datapoint 9 are now passsing through
    testSpinningTime(flywheel, 1.201278110572281)
    testAngularPosition(flywheel, 9.42477796076938)
    testAngularVelocity(flywheel, 13.084525503650076) // Theoretical value: 13.13431974, error: -0,79%
    testAngularAcceleration(flywheel, 11.036808699308278) // Theoretical value: 11.20766866, error: -3,03%
    flywheel.pushValue(0.045533402601137) // Datapoint 22
    testDeltaTime(flywheel, 0.077155055952201) // Values from Datapoint 10 are now passsing through
    testSpinningTime(flywheel, 1.278433166524482)
    testAngularPosition(flywheel, 10.471975511965976)
    testAngularVelocity(flywheel, 13.957374775251674) // Theoretical value: 14.01690675, error: -0,78%
    testAngularAcceleration(flywheel, 11.460464596168194) // Theoretical value: 11.670599, error: -2,98%
    flywheel.pushValue(0.044176099545603) // Datapoint 23
    testDeltaTime(flywheel, 0.072494552013330) // Values from Datapoint 11 are now passsing through
    testSpinningTime(flywheel, 1.350927718537812)
    testAngularPosition(flywheel, 11.519173063162574)
    testAngularVelocity(flywheel, 14.814402790900056) // Theoretical value: 14.87872798, error: -0,69%
    testAngularAcceleration(flywheel, 11.881662819375757) // Theoretical value: 12.10556631, error: -2,69%
    flywheel.pushValue(0.042913348809906) // Datapoint 24
    testDeltaTime(flywheel, 0.068454336759262) // Values from Datapoint 12 are now passsing through
    testSpinningTime(flywheel, 1.419382055297074)
    testAngularPosition(flywheel, 12.566370614359172)
    testAngularVelocity(flywheel, 15.659331443869458) // Theoretical value: 15.72146448, error: -0,57%
    testAngularAcceleration(flywheel, 12.303309061358519) // Theoretical value: 12.51629233, error: -2,22%
    flywheel.pushValue(0.041735157665124) // Datapoint 25
    testDeltaTime(flywheel, 0.064914611722656) // Values from Datapoint 13 are now passsing through, so we cleared all startup noise
    testSpinningTime(flywheel, 1.484296667019730)
    testAngularPosition(flywheel, 13.613568165555769)
    testAngularVelocity(flywheel, 16.49273676901283) // Theoretical value: 16.54659646, error: -0,47%
    testAngularAcceleration(flywheel, 12.721354618927764) // Theoretical value: 12.90578, error: -1,86%
    flywheel.pushValue(0.040632918960300) // Datapoint 26
    testDeltaTime(flywheel, 0.061784830519864) // Values from Datapoint 14 are now passsing through
    testSpinningTime(flywheel, 1.546081497539594)
    testAngularPosition(flywheel, 14.660765716752367)
    testAngularVelocity(flywheel, 17.307691210729182) // Theoretical value: 17.35542998, error: -0,40%
    testAngularAcceleration(flywheel, 13.113972551052319) // Theoretical value: 13.27648899, error: -1,59%
    flywheel.pushValue(0.039599176898486) // Datapoint 27
    testDeltaTime(flywheel, 0.058995265576639) // Values from Datapoint 15 are now passsing through
    testSpinningTime(flywheel, 1.605076763116233)
    testAngularPosition(flywheel, 15.707963267948964)
    testAngularVelocity(flywheel, 18.106493986726203) // Theoretical value: 18.1491213, error: -0,34%
    testAngularAcceleration(flywheel, 13.486098587089872) // Theoretical value: 13.63046058, error: -1,38%
    flywheel.pushValue(0.038627438996519) // Datapoint 28
    testDeltaTime(flywheel, 0.056491331538715) // Values from Datapoint 16 are now passsing through
    testSpinningTime(flywheel, 1.661568094654948)
    testAngularPosition(flywheel, 16.755160819145562)
    testAngularVelocity(flywheel, 18.890426542395844) // Theoretical value: 18.92869798, error: -0,29%
    testAngularAcceleration(flywheel, 13.840428977176341) // Theoretical value: 13.96940857, error: -1,20%
    flywheel.pushValue(0.037712023914259) // Datapoint 29
    testDeltaTime(flywheel, 0.054229670373632) // Values from Datapoint 17 are now passsing through
    testSpinningTime(flywheel, 1.715797765028580)
    testAngularPosition(flywheel, 17.80235837034216)
    testAngularVelocity(flywheel, 19.660398675998387) // Theoretical value: 19.69507697, error: -0,26%
    testAngularAcceleration(flywheel, 14.178743620221201) // Theoretical value: 14.29478659, error: -1,06%
    flywheel.pushValue(0.036847937394809) // Datapoint 30
    testDeltaTime(flywheel, 0.052175392433679) // Values from Datapoint 18 are now passsing through
    testSpinningTime(flywheel, 1.767973157462259)
    testAngularPosition(flywheel, 18.84955592153876)
    testAngularVelocity(flywheel, 20.417447370193308) // Theoretical value: 20.44907989, error: -0,23%
    testAngularAcceleration(flywheel, 14.502790132816946) // Theoretical value: 14.60783894, error: -0,94%
    flywheel.pushValue(0.036030770419579) // Datapoint 31
    testDeltaTime(flywheel, 0.05030009417797) // Values from Datapoint 19 are now passsing through
    testSpinningTime(flywheel, 1.8182732516402291)
    testAngularPosition(flywheel, 19.896753472735355)
    testAngularVelocity(flywheel, 21.162376267362557) // Theoretical value: 21.19144586, error: -0,20%
    testAngularAcceleration(flywheel, 14.813903373334297) // Theoretical value: 14.90963951, error: -0,83%
  })

  /**
   * @description Test of the integration of the underlying MovingRegressor object
   * The data follows the function y = X^3 + 2 * x^2 + 4 * x with a +/-0.0001 sec injected noise in currentDt
   * To test if multiple quadratic regressions can decently approximate a cubic function with noise
   * Please note:  theoretical values are based on the perfect function (i.e. without noise)
   */
  test('Alg_Integration_03: Test of correct algorithmic integration of MovingRegressor and Flywheel object for cubic function f(x) = X^3 + 2 * x^2 + 4 * x with +/- 0.0001 error', () => {
    const testConfig = {
      numOfImpulsesPerRevolution: 6,
      sprocketRadius: 1,
      maximumStrokeTimeBeforePause: 6.0,
      dragFactor: 10,
      autoAdjustDragFactor: false,
      minimumDragQuality: 0.95,
      dragFactorSmoothing: 3,
      minimumTimeBetweenImpulses: 0,
      maximumTimeBetweenImpulses: 1,
      flankLength: 12,
      systematicErrorAgressiveness: 0,
      systematicErrorNumberOfDatapoints: 1,
      minimumStrokeQuality: 0.36,
      minimumForceBeforeStroke: 0,
      minimumRecoverySlope: 0.00070,
      autoAdjustRecoverySlope: false,
      autoAdjustRecoverySlopeMargin: 0.15,
      minimumDriveTime: 0.40,
      minimumRecoveryTime: 0.90,
      flywheelInertia: 0.1031,
      magicConstant: 2.8
    }
    const flywheel = createFlywheel(testConfig) // Please note, Datapoint 0 is automatically added by this initialisation

    flywheel.maintainStateAndMetrics()
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.231915755285445) // Datapoint 1
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.186070118209325) // Datapoint 2
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.155773811324398) // Datapoint 3
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.134164409859047) // Datapoint 4
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.118590308292909) // Datapoint 5
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.106296192260267) // Datapoint 6
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.096922693623239) // Datapoint 7
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.08894704613513) // Datapoint 8
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.08269777558252) // Datapoint 9
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.077055055952201) // Datapoint 10
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.07259455201333) // Datapoint 11
    testDeltaTime(flywheel, 0)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    flywheel.pushValue(0.068354336759262) // Datapoint 12
    testDeltaTime(flywheel, 0) // Values from Datapoint 0 are now passsing through
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testAngularVelocity(flywheel, 2.717359681173564) // Theoretical value: 4
    testAngularAcceleration(flywheel, 7.973783670152997) // Theoretical value: 4
    flywheel.pushValue(0.065014611722656) // Datapoint 13
    testDeltaTime(flywheel, 0.231915755285445) // Values from Datapoint 1 are now passsing through
    testSpinningTime(flywheel, 0.231915755285445)
    testAngularPosition(flywheel, 1.0471975511965976)
    testAngularVelocity(flywheel, 4.531860464970178) // Theoretical value: 5.088478654, error: -6.58%
    testAngularAcceleration(flywheel, 8.038610122248684) // Theoretical value: 5.390894532, error: 38.38%
    flywheel.pushValue(0.061684830519864) // Datapoint 14
    testDeltaTime(flywheel, 0.186070118209325) // Values from Datapoint 2 are now passsing through
    testSpinningTime(flywheel, 0.41798587349477)
    testAngularPosition(flywheel, 2.0943951023931953)
    testAngularVelocity(flywheel, 5.9673738959636955) // Theoretical value: 6.196080065, error: -2.11%
    testAngularAcceleration(flywheel, 8.236715950502207) // Theoretical value: 6.507915241, error: 18.14%
    flywheel.pushValue(0.059095265576639) // Datapoint 15
    testDeltaTime(flywheel, 0.155773811324398) // Values from Datapoint 3 are now passsing through
    testSpinningTime(flywheel, 0.573759684819168)
    testAngularPosition(flywheel, 3.141592653589793)
    testAngularVelocity(flywheel, 7.198173366823273) // Theoretical value: 7.281895041, error: -0.77%
    testAngularAcceleration(flywheel, 8.518358243977826) // Theoretical value: 7.441958109, error: 9.40%
    flywheel.pushValue(0.056391331538715) // Datapoint 16
    testDeltaTime(flywheel, 0.134164409859047) // Values from Datapoint 4 are now passsing through
    testSpinningTime(flywheel, 0.7079240946782149)
    testAngularPosition(flywheel, 4.1887902047863905)
    testAngularVelocity(flywheel, 8.311508791861897) // Theoretical value: 8.33516595, error: -0.42%
    testAngularAcceleration(flywheel, 8.926483737064176) // Theoretical value: 8.247544568, error: 4.24%
    flywheel.pushValue(0.054329670373632) // Datapoint 17
    testDeltaTime(flywheel, 0.118590308292909) // Values from Datapoint 5 are now passsing through
    testSpinningTime(flywheel, 0.8265144029711239)
    testAngularPosition(flywheel, 5.235987755982988)
    testAngularVelocity(flywheel, 9.350932841462956) // Theoretical value: 9.354539908, error: -0.44%
    testAngularAcceleration(flywheel, 9.338349982724099) // Theoretical value: 8.958486418, error: 1.00%
    flywheel.pushValue(0.052075392433679) // Datapoint 18
    testDeltaTime(flywheel, 0.106296192260267) // Values from Datapoint 6 are now passsing through
    testSpinningTime(flywheel, 0.9328105952313909)
    testAngularPosition(flywheel, 6.283185307179586)
    testAngularVelocity(flywheel, 10.332670206052176) // Theoretical value: 10.3416492, error: -0.56%
    testAngularAcceleration(flywheel, 9.753944576632763) // Theoretical value: 9.596863571, error: -1.00%
    flywheel.pushValue(0.05040009417797) // Datapoint 19
    testDeltaTime(flywheel, 0.096922693623239) // Values from Datapoint 7 are now passsing through
    testSpinningTime(flywheel, 1.0297332888546298)
    testAngularPosition(flywheel, 7.330382858376184)
    testAngularVelocity(flywheel, 11.27799812599342) // Theoretical value: 11.29896728, error: -0.67%
    testAngularAcceleration(flywheel, 10.177552055158195) // Theoretical value: 10.17779973, error: -2.21%
    flywheel.pushValue(0.04848040892819) // Datapoint 20
    testDeltaTime(flywheel, 0.08894704613513) // Values from Datapoint 8 are now passsing through
    testSpinningTime(flywheel, 1.1186803349897598)
    testAngularPosition(flywheel, 8.377580409572781)
    testAngularVelocity(flywheel, 12.192162498493722) // Theoretical value: 12.22905842, error: -0.76%
    testAngularAcceleration(flywheel, 10.60330061724486) // Theoretical value: 10.71208201, error: -2.84%
    flywheel.pushValue(0.047096930546829) // Datapoint 21
    testDeltaTime(flywheel, 0.08269777558252) // Values from Datapoint 9 are now passsing through
    testSpinningTime(flywheel, 1.2013781105722798)
    testAngularPosition(flywheel, 9.42477796076938)
    testAngularVelocity(flywheel, 13.08474771904191) // Theoretical value: 13.13431974, error: -0.79%
    testAngularAcceleration(flywheel, 11.029841647393415) // Theoretical value: 11.20766866, error: -3.08%
    flywheel.pushValue(0.045433402601137) // Datapoint 22
    testDeltaTime(flywheel, 0.077055055952201) // Values from Datapoint 10 are now passsing through
    testSpinningTime(flywheel, 1.2784331665244808)
    testAngularPosition(flywheel, 10.471975511965976)
    testAngularVelocity(flywheel, 13.956573215497166) // Theoretical value: 14.01690675, error: -0.78%
    testAngularAcceleration(flywheel, 11.453000271830371) // Theoretical value: 11.670599, error: -3.04%
    flywheel.pushValue(0.044276099545603) // Datapoint 23
    testDeltaTime(flywheel, 0.07259455201333) // Values from Datapoint 11 are now passsing through
    testSpinningTime(flywheel, 1.3510277185378108)
    testAngularPosition(flywheel, 11.519173063162574)
    testAngularVelocity(flywheel, 14.814676311531885) // Theoretical value: 14.87872798, error: -0.68%
    testAngularAcceleration(flywheel, 11.871882195773114) // Theoretical value: 12.10556631, error: -2.76%
    flywheel.pushValue(0.042813348809906) // Datapoint 24
    testDeltaTime(flywheel, 0.068354336759262) // Values from Datapoint 12 are now passsing through
    testSpinningTime(flywheel, 1.4193820552970728)
    testAngularPosition(flywheel, 12.566370614359172)
    testAngularVelocity(flywheel, 15.659177267442146) // Theoretical value: 15.72146448, error: -0.57%
    testAngularAcceleration(flywheel, 12.293943917142025) // Theoretical value: 12.51629233, error: -2.30%
    flywheel.pushValue(0.041835157665124) // Datapoint 25
    testDeltaTime(flywheel, 0.065014611722656) // Values from Datapoint 13 are now passsing through, so we cleared all startup noise
    testSpinningTime(flywheel, 1.4843966670197288)
    testAngularPosition(flywheel, 13.613568165555769)
    testAngularVelocity(flywheel, 16.49447250542034) // Theoretical value: 16.54659646, error: -0.46%
    testAngularAcceleration(flywheel, 12.710407075808067) // Theoretical value: 12.90578, error: -1.95%
    flywheel.pushValue(0.040532918960300) // Datapoint 26
    testDeltaTime(flywheel, 0.061684830519864) // Values from Datapoint 14 are now passsing through
    testSpinningTime(flywheel, 1.546081497539593)
    testAngularPosition(flywheel, 14.660765716752367)
    testAngularVelocity(flywheel, 17.308891329052614) // Theoretical value: 17.35542998, error: -0.39%
    testAngularAcceleration(flywheel, 13.100466914935893) // Theoretical value: 13.27648899, error: -1.70%
    flywheel.pushValue(0.039699176898486) // Datapoint 27
    testDeltaTime(flywheel, 0.059095265576639) // Values from Datapoint 15 are now passsing through
    testSpinningTime(flywheel, 1.605176763116232)
    testAngularPosition(flywheel, 15.707963267948964)
    testAngularVelocity(flywheel, 18.10970282977726) // Theoretical value: 18.1491213, error: -0.32%
    testAngularAcceleration(flywheel, 13.469377816893516) // Theoretical value: 13.63046058, error: -1.51%
    flywheel.pushValue(0.038527438996519) // Datapoint 28
    testDeltaTime(flywheel, 0.056391331538715) // Values from Datapoint 16 are now passsing through
    testSpinningTime(flywheel, 1.661568094654947)
    testAngularPosition(flywheel, 16.755160819145562)
    testAngularVelocity(flywheel, 18.892749084778934) // Theoretical value: 18.92869798, error: -0.28%
    testAngularAcceleration(flywheel, 13.819955339918987) // Theoretical value: 13.96940857, error: -1.35%
    flywheel.pushValue(0.037812023914259) // Datapoint 29
    testDeltaTime(flywheel, 0.054329670373632) // Values from Datapoint 17 are now passsing through
    testSpinningTime(flywheel, 1.715897765028579)
    testAngularPosition(flywheel, 17.80235837034216)
    testAngularVelocity(flywheel, 19.66443017419965) // Theoretical value: 19.69507697, error: -0.24%
    testAngularAcceleration(flywheel, 14.154531841305218) // Theoretical value: 14.29478659, error: -1.23%
    flywheel.pushValue(0.036747937394809) // Datapoint 30
    testDeltaTime(flywheel, 0.052075392433679) // Values from Datapoint 18 are now passsing through
    testSpinningTime(flywheel, 1.767973157462258)
    testAngularPosition(flywheel, 18.84955592153876)
    testAngularVelocity(flywheel, 20.419916102228733) // Theoretical value: 20.44907989, error: -0.21%
    testAngularAcceleration(flywheel, 14.474639639374054) // Theoretical value: 14.60783894, error: -1.13%
    flywheel.pushValue(0.036130770419579) // Datapoint 31
    testDeltaTime(flywheel, 0.05040009417797) // Values from Datapoint 19 are now passsing through
    testSpinningTime(flywheel, 1.818373251640228)
    testAngularPosition(flywheel, 19.896753472735355)
    testAngularVelocity(flywheel, 21.166541683421826) // Theoretical value: 21.19144586, error: -0.18%
    testAngularAcceleration(flywheel, 14.782028789604063) // Theoretical value: 14.90963951, error: -1.05%
  })
})

/**
 * The flywheel gets the impulses of a stroke chain, with its phases marked at the true phase boundaries (see simulateStrokeChain). The theoretical
 * drag factor is the chain's 120. With perfect data the flywheel matches it up to rounding, as slopeToDrag converts the recovery slope
 * 1 - e^(-2 * pi / 5005) with the exact logarithm
 */
describe('Test of Flywheel drag calculation', () => {
  /**
   * A single recovery with the settings of the Theoretical_Model
   */
  test('Drag_01: Correct Flywheel drag calculation with perfect clean data, single run', async () => {
    const config = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const flywheel = createFlywheel(config)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 1), 6, fuzzing.noNoise)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)
    testIsDragFactorReliable(flywheel, false)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 1, 0, 0)

    // The first recovery
    testRecoverySpinningTime(results, 0, 2.20136431481688) // Theoretical value: 2.20136431481688, error: 0%
    testRecoveryAngularPosition(results, 0, 248.18581963359364) // Theoretical value: 248.18581963359367, error: -1.1e-14%
    testRecoveryDragFactor(results, 0, 120.00000000000247) // Theoretical value: 120, error: 2.1e-12%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9999995782336762) // Theoretical value: 1, error: -0.000042%
    testIsDragFactorReliable(flywheel, true)
  }, 60000)

  /**
   * Seven recoveries with the settings of the cyclic error filter tests, the baseline for the CECFilter tests
   */
  test('Drag_02: Correct Flywheel drag calculation with perfect clean data, multiple runs', async () => {
    const config = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    config.dragFactorSmoothing = 1 // We need to set this to see the dragfactor and GoF react to updates, we set this identical to the CEC-test
    config.flankLength = 12
    config.systematicErrorAgressiveness = 1
    config.systematicErrorNumberOfDatapoints = 440
    config.minimumTimeBetweenImpulses = 0.002
    config.maximumTimeBetweenImpulses = 0.02
    const flywheel = createFlywheel(config)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 7), 6, fuzzing.noNoise)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)
    testIsDragFactorReliable(flywheel, false)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 7, 0, 0)

    // The first recovery
    testRecoverySpinningTime(results, 0, 2.20136431481688) // Theoretical value: 2.20136431481688, error: 0%
    testRecoveryAngularPosition(results, 0, 248.18581963359364) // Theoretical value: 248.18581963359367, error: -1.1e-14%
    testRecoveryDragFactor(results, 0, 120.00000000000247) // Theoretical value: 120, error: 2.1e-12%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9999995782336762) // Theoretical value: 1, error: -0.000042%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.130708891481624) // Theoretical value: 5.130708891481624, error: 0%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 119.99999999999667) // Theoretical value: 120, error: -2.8e-12%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 1) // Theoretical value: 1, error: 0%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.070787957677926) // Theoretical value: 8.070787957677926, error: 0%
    testRecoveryAngularPosition(results, 2, 913.1562646434331) // Theoretical value: 913.1562646434331, error: 0%
    testRecoveryDragFactor(results, 2, 119.99999999999963) // Theoretical value: 120, error: -3.1e-13%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 1) // Theoretical value: 1, error: 0%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.000133485508984) // Theoretical value: 11.000133485508984, error: 0%
    testRecoveryAngularPosition(results, 3, 1245.1178883727546) // Theoretical value: 1245.1178883727546, error: 0%
    testRecoveryDragFactor(results, 3, 119.99999999999804) // Theoretical value: 120, error: -1.6e-12%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 1) // Theoretical value: 1, error: 0%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.940211812624707) // Theoretical value: 13.940211812624707, error: 0%
    testRecoveryAngularPosition(results, 4, 1578.1267096532727) // Theoretical value: 1578.1267096532727, error: 0%
    testRecoveryDragFactor(results, 4, 120.00000000000328) // Theoretical value: 120, error: 2.7e-12%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 1) // Theoretical value: 1, error: 0%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.86955829147231) // Theoretical value: 16.86955829147231, error: 0%
    testRecoveryAngularPosition(results, 5, 1910.088333382594) // Theoretical value: 1910.088333382594, error: 0%
    testRecoveryDragFactor(results, 5, 119.99999999999831) // Theoretical value: 120, error: -1.4e-12%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 1) // Theoretical value: 1, error: 0%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.809635879623823) // Theoretical value: 19.809635879623823, error: 0%
    testRecoveryAngularPosition(results, 6, 2243.097154663112) // Theoretical value: 2243.097154663112, error: 0%
    testRecoveryDragFactor(results, 6, 119.99999999999231) // Theoretical value: 120, error: -6.4e-12%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 1) // Theoretical value: 1, error: 0%
  }, 60000)

  /**
   * A recovery with slope 0
   */
  test('Drag_03: Correct Flywheel drag calculation with a clean flat line (slope = 0)', async () => {
    const config = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const flywheel = createFlywheel(config)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testIsDragFactorReliable(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)

    // Initialize the Flywheel object to trigger the drag calculation
    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()

    for (let i = 0; i < 240; i++) {
      flywheel.pushValue(0.008)
    }

    // Trigger the drag calculation
    flywheel.markRecoveryPhaseCompleted()

    // Check the drag calculation
    testSpinningTime(flywheel, 1.8240000000000014)
    testAngularPosition(flywheel, 238.76104167282426)
    testIsDragFactorReliable(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor) // As the slope was a perfect 0, it is rejected
    testDragFactorGoodnessOfFit(flywheel, undefined)
  })

  /**
   * A recovery with  marginal slope
   */
  test('Drag_04: Correct Flywheel drag calculation with a clean marginal slope', async () => {
    const config = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const flywheel = createFlywheel(config)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testIsDragFactorReliable(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)

    // Initialize the Flywheel object to trigger the drag calculation
    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()

    for (let i = 0; i < 240; i++) {
      flywheel.pushValue(0.008 + (i * 0.0000000000000000001))
    }

    // Trigger the drag calculation
    flywheel.markRecoveryPhaseCompleted()

    // Check the drag calculation
    testSpinningTime(flywheel, 1.8240000000000016)
    testAngularPosition(flywheel, 238.76104167282426)
    testIsDragFactorReliable(flywheel, true)
    testDragFactor(flywheel, 1.1958140159799345e-12) // As there was a marginal slope, it is accepted
    testDragFactorGoodnessOfFit(flywheel, 0.01)
  })
})

/**
 * The seven recoveries of Drag_02 with the three noise variants
 */
describe('Test of Flywheel Cyclic Error Correction filter', () => {
  test('CECFilter_01: Flywheel drag calculation with systematic noisy data', async () => {
    const config = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    config.dragFactorSmoothing = 1 // We need to set this to see the dragfactor and GoF react to updates, we set this identical to the CEC-test
    config.flankLength = 12
    config.systematicErrorAgressiveness = 1
    config.systematicErrorNumberOfDatapoints = 440
    config.minimumTimeBetweenImpulses = 0.002
    config.maximumTimeBetweenImpulses = 0.02
    const flywheel = createFlywheel(config)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 7), 6, fuzzing.systematicNoise)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)
    testIsDragFactorReliable(flywheel, false)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 7, 0, 0)

    // The first recovery
    testRecoverySpinningTime(results, 0, 2.201832157956495) // Theoretical value: 2.20136431481688, error: 0.021%
    testRecoveryAngularPosition(results, 0, 248.18581963359364) // Theoretical value: 248.18581963359367, error: -1.1e-14%
    testRecoveryDragFactor(results, 0, 121.17541312681432) // Theoretical value: 120, error: 0.98%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9406481913304257) // Theoretical value: 1, error: -5.94%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.130779075084891) // Theoretical value: 5.130708891481624, error: 0.0014%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 120.11673634206875) // Theoretical value: 120, error: 0.097%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.9876146045553824) // Theoretical value: 1, error: -1.24%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.070677734850186) // Theoretical value: 8.070787957677926, error: -0.0014%
    testRecoveryAngularPosition(results, 2, 913.1562646434331) // Theoretical value: 913.1562646434331, error: 0%
    testRecoveryDragFactor(results, 2, 119.91262043476118) // Theoretical value: 120, error: -0.073%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.9998453052086534) // Theoretical value: 1, error: -0.015%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.000070852246138) // Theoretical value: 11.000133485508984, error: -0.00057%
    testRecoveryAngularPosition(results, 3, 1245.1178883727546) // Theoretical value: 1245.1178883727546, error: 0%
    testRecoveryDragFactor(results, 3, 119.98544006011953) // Theoretical value: 120, error: -0.012%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.9999969871471384) // Theoretical value: 1, error: -0.00030%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.940174943005234) // Theoretical value: 13.940211812624707, error: -0.00026%
    testRecoveryAngularPosition(results, 4, 1578.1267096532727) // Theoretical value: 1578.1267096532727, error: 0%
    testRecoveryDragFactor(results, 4, 120.01476892456526) // Theoretical value: 120, error: 0.012%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.9999986277755747) // Theoretical value: 1, error: -0.00014%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.869526763079243) // Theoretical value: 16.86955829147231, error: -0.00019%
    testRecoveryAngularPosition(results, 5, 1910.088333382594) // Theoretical value: 1910.088333382594, error: 0%
    testRecoveryDragFactor(results, 5, 119.999908046692) // Theoretical value: 120, error: -0.000077%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9999999985430437) // Theoretical value: 1, error: -1.5e-7%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.809604449217098) // Theoretical value: 19.809635879623823, error: -0.00016%
    testRecoveryAngularPosition(results, 6, 2243.097154663112) // Theoretical value: 2243.097154663112, error: 0%
    testRecoveryDragFactor(results, 6, 120.00013822123272) // Theoretical value: 120, error: 0.00012%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.99999999993035) // Theoretical value: 1, error: -7.0e-9%
  }, 60000)

  test('CECFilter_02: Flywheel drag calculation with random noisy data', async () => {
    const config = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    config.dragFactorSmoothing = 1 // We need to set this to see the dragfactor and GoF react to updates, we set this identical to the CEC-test
    config.flankLength = 12
    config.systematicErrorAgressiveness = 1
    config.systematicErrorNumberOfDatapoints = 440
    config.minimumTimeBetweenImpulses = 0.002
    config.maximumTimeBetweenImpulses = 0.02
    const flywheel = createFlywheel(config)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 7), 6, fuzzing.randomNoise)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)
    testIsDragFactorReliable(flywheel, false)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 7, 0, 0)

    // The first recovery
    testRecoverySpinningTime(results, 0, 2.2013737507512503) // Theoretical value: 2.20136431481688, error: 0.00043%
    testRecoveryAngularPosition(results, 0, 248.18581963359364) // Theoretical value: 248.18581963359367, error: -1.1e-14%
    testRecoveryDragFactor(results, 0, 120.01495858132455) // Theoretical value: 120, error: 0.012%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9997337826877398) // Theoretical value: 1, error: -0.027%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.1306774011822) // Theoretical value: 5.130708891481624, error: -0.00061%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 119.96306939097705) // Theoretical value: 120, error: -0.031%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.9997198712781398) // Theoretical value: 1, error: -0.028%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.070843204721431) // Theoretical value: 8.070787957677926, error: 0.00068%
    testRecoveryAngularPosition(results, 2, 913.1562646434331) // Theoretical value: 913.1562646434331, error: 0%
    testRecoveryDragFactor(results, 2, 119.98309739219506) // Theoretical value: 120, error: -0.014%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.9997171352206039) // Theoretical value: 1, error: -0.028%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.00017604969429) // Theoretical value: 11.000133485508984, error: 0.00039%
    testRecoveryAngularPosition(results, 3, 1245.1178883727546) // Theoretical value: 1245.1178883727546, error: 0%
    testRecoveryDragFactor(results, 3, 120.00117054183391) // Theoretical value: 120, error: 0.00098%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.9997159424241276) // Theoretical value: 1, error: -0.028%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.940215283512261) // Theoretical value: 13.940211812624707, error: 0.000025%
    testRecoveryAngularPosition(results, 4, 1578.1267096532727) // Theoretical value: 1578.1267096532727, error: 0%
    testRecoveryDragFactor(results, 4, 120.10237021662924) // Theoretical value: 120, error: 0.085%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.9997042775251984) // Theoretical value: 1, error: -0.030%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.869544212253516) // Theoretical value: 16.86955829147231, error: -0.000083%
    testRecoveryAngularPosition(results, 5, 1910.088333382594) // Theoretical value: 1910.088333382594, error: 0%
    testRecoveryDragFactor(results, 5, 120.0501167396344) // Theoretical value: 120, error: 0.042%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9997186108845926) // Theoretical value: 1, error: -0.028%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.80950853637667) // Theoretical value: 19.809635879623823, error: -0.00064%
    testRecoveryAngularPosition(results, 6, 2243.097154663112) // Theoretical value: 2243.097154663112, error: 0%
    testRecoveryDragFactor(results, 6, 119.9044317080877) // Theoretical value: 120, error: -0.080%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.9997069199394952) // Theoretical value: 1, error: -0.029%
  }, 60000)

  test('CECFilter_03: Flywheel drag calculation with random and systematic noisy data', async () => {
    const config = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    config.dragFactorSmoothing = 1 // We need to set this to see the dragfactor and GoF react to updates, we set this identical to the CEC-test
    config.flankLength = 12
    config.systematicErrorAgressiveness = 1
    config.systematicErrorNumberOfDatapoints = 440
    config.minimumTimeBetweenImpulses = 0.002
    config.maximumTimeBetweenImpulses = 0.02
    const flywheel = createFlywheel(config)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 7), 6, fuzzing.systematicPlusRandomNoise)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)
    testIsDragFactorReliable(flywheel, false)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 7, 0, 0)

    // The first recovery
    testRecoverySpinningTime(results, 0, 2.20184442607488) // Theoretical value: 2.20136431481688, error: 0.022%
    testRecoveryAngularPosition(results, 0, 248.18581963359364) // Theoretical value: 248.18581963359367, error: -1.1e-14%
    testRecoveryDragFactor(results, 0, 119.98808100102478) // Theoretical value: 120, error: -0.0099%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9476577312284409) // Theoretical value: 1, error: -5.23%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.1307439839575215) // Theoretical value: 5.130708891481624, error: 0.00068%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 120.07177710662106) // Theoretical value: 120, error: 0.060%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.9903017851031908) // Theoretical value: 1, error: -0.97%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.070740142068063) // Theoretical value: 8.070787957677926, error: -0.00059%
    testRecoveryAngularPosition(results, 2, 913.1562646434331) // Theoretical value: 913.1562646434331, error: 0%
    testRecoveryDragFactor(results, 2, 119.91314306315607) // Theoretical value: 120, error: -0.072%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.9995857890908996) // Theoretical value: 1, error: -0.041%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.000116168022616) // Theoretical value: 11.000133485508984, error: -0.00016%
    testRecoveryAngularPosition(results, 3, 1245.1178883727546) // Theoretical value: 1245.1178883727546, error: 0%
    testRecoveryDragFactor(results, 3, 119.99481070258784) // Theoretical value: 120, error: -0.0043%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.9997112272017583) // Theoretical value: 1, error: -0.029%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.940173170749533) // Theoretical value: 13.940211812624707, error: -0.00028%
    testRecoveryAngularPosition(results, 4, 1578.1267096532727) // Theoretical value: 1578.1267096532727, error: 0%
    testRecoveryDragFactor(results, 4, 120.10018558009855) // Theoretical value: 120, error: 0.083%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.9997053619078976) // Theoretical value: 1, error: -0.029%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.86950504044453) // Theoretical value: 16.86955829147231, error: -0.00032%
    testRecoveryAngularPosition(results, 5, 1910.088333382594) // Theoretical value: 1910.088333382594, error: 0%
    testRecoveryDragFactor(results, 5, 120.04991741060452) // Theoretical value: 120, error: 0.042%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9997185906712865) // Theoretical value: 1, error: -0.028%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.809469074262157) // Theoretical value: 19.809635879623823, error: -0.00084%
    testRecoveryAngularPosition(results, 6, 2243.097154663112) // Theoretical value: 2243.097154663112, error: 0%
    testRecoveryDragFactor(results, 6, 119.90372351673506) // Theoretical value: 120, error: -0.080%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.9997068984146047) // Theoretical value: 1, error: -0.029%
  }, 60000)
})

/**
 * The third drive of a three-stroke chain at the impulses, as in MovingWindowRegressor.test.ts, now through the whole flywheel with the settings of the
 * Theoretical_Model, so the cyclic error filter has learned from the first two recoveries. 09 takes the recovery before the third drive. The perfect
 * values of the velocity and acceleration are those of CurveMetrics.test.ts (Impulse_Theoretical_01 to 08 for the acceleration, 09 to 16 for the
 * velocity); those of the torque are inertia * acceleration + drag factor * velocity^2 at the same impulses, with the chain's 0.1001 and 120 * 10^-6
 */
describe('Test of Curve fidelity with clean data', () => {
  /**
   * Perfect values from Impulse_Theoretical_09 (velocity) and Impulse_Theoretical_01 (acceleration) of CurveMetrics.test.ts
   */
  test('CurveFidelity_01: Test with the Pyramid', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.noNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.52725324356807) // Theoretical value: 116.5297625875102, error: -0.0022%
    testCurvePeak(curveMetrics, 131.9499458095207) // Theoretical value: 131.9138794662544, error: 0.027%
    testCurvePeakPosition(curveMetrics, 0.9113924050632911) // Theoretical value: 0.9113924050632911, error: 0%
    testCurve(curveMetrics, [97.3900653597138, 97.31652236636334, 97.27336803767207, 97.26204062034549, 97.28980519139546, 97.35801077063894, 97.46725310031165, 97.61949908604423, 97.80640847221463, 98.02857327261552, 98.28774301729332, 98.58376961042049, 98.92025805016203, 99.29246790862317, 99.69966217329323, 100.13736028334995, 100.60895842456813, 101.11380401193372, 101.65125497289193, 102.22405275713339, 102.82422052984612, 103.45460293024439, 104.11443015680015, 104.80297181672194, 105.51946676257501, 106.26313943549985, 107.03374312156359, 107.83105639591679, 108.65397864953889, 109.5058934868822, 110.38502402349775, 111.28822553165037, 112.21414494907447, 113.15741990650167, 114.11183401578558, 115.0702025477757, 116.02042185415974, 116.95467619062242, 117.86528513564463, 118.74903370370248, 119.59557588742814, 120.40917150095606, 121.18567922688192, 121.9256510168276, 122.6333028532581, 123.30983305633492, 123.95704257775276, 124.57835401255295, 125.16952022339046, 125.73350125257178, 126.27082740863483, 126.78551347676012, 127.27045927175817, 127.73327109858923, 128.16720463321963, 128.57603811364532, 128.96015404994995, 129.3198749655908, 129.65551242175255, 129.9685560371949, 130.25705032882354, 130.52241029402245, 130.7648288452516, 130.98555624340213, 131.18495650168356, 131.36402824059587, 131.51541182939707, 131.64399574293333, 131.74986298112992, 131.833161873273, 131.89404365861537, 131.9327910801631, 131.9499458095207, 131.94524137478393, 131.91744105472753, 131.86558806509035, 131.7922006913251, 131.69527123960634, 131.5746345964365, 131.43614731862536])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 70) // Theoretical value: 70, error: 0%
    testCurveAverage(curveMetrics, 53.78156808099754) // Theoretical value: 54.120747544999226, error: -0.63%
    testCurvePeak(curveMetrics, 98.86492072392576) // Theoretical value: 107.7679295288802, error: -8.26%
    testCurvePeakPosition(curveMetrics, 0.463768115942029) // Theoretical value: 0.463768115942029, error: 0%
    testCurve(curveMetrics, [2.7179766277692217, 5.786012096973557, 9.052263917102206, 12.459004380234013, 15.881218419720943, 19.390602824030015, 22.87639667167859, 26.362802977758637, 29.84694759946418, 33.382243717880385, 36.896891563937324, 40.38911534383014, 43.803269056946, 47.20471445279557, 50.59171926355157, 53.962559161977055, 57.36721778800237, 60.69077743471614, 63.995048539258114, 67.27932740902013, 70.54296103936669, 73.78534639957337, 77.00480490342889, 80.1902416000692, 83.31594912792279, 86.36811257477764, 89.23511131430824, 91.86331753522003, 94.20300998356734, 96.13521377378288, 97.59667172705686, 98.52557596959707, 98.86492072392576, 98.65409773465157, 97.88333842935992, 96.58574422502463, 94.76497097990512, 92.562237396763, 90.04570589547076, 87.3219332140864, 84.42319795819704, 81.45823847833141, 78.46545807440275, 75.48107793466696, 72.51055598954032, 69.5541850272895, 66.61452767807198, 63.69026020849483, 60.79571848078172, 57.88495198622601, 54.95465024790862, 52.05481544293698, 49.16770966280311, 46.293422587794744, 43.43180232397143, 40.58238773247025, 37.76602429786577, 34.93394350355938, 32.11125638521479, 29.296560076868687, 26.51023533573022, 23.646748732661724, 20.82114373213116, 17.992217522247827, 15.168418101871378, 12.350655930534458, 9.539645294092285, 6.735941665908001, 3.9393275110680563, 1.14931397168119])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.273672546882713) // Theoretical value: 6.280222863144983, error: -0.10%
    testCurvePeak(curveMetrics, 11.490563777704677) // Theoretical value: 12.37638836469647, error: -7.16%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.4430379746835443, error: 2.86%
    testCurve(curveMetrics, [0.6665218746403672, 0.8804368546683368, 1.1258962639327406, 1.4072580059157431, 1.7150165542086102, 2.0435614894478284, 2.3871301896918458, 2.733257956031285, 3.0889305672734437, 3.4430794481787688, 3.798174229365654, 4.153930610378415, 4.5157886904851, 4.876458147556317, 5.235753162413648, 5.588006143542382, 5.939851418558009, 6.291111261693156, 6.641609488621565, 6.996429336030215, 7.343885260523532, 7.690246942874277, 8.035438421667935, 8.379389948234593, 8.72203611850027, 9.063203547155844, 9.401789844160465, 9.735230914520193, 10.06213051790017, 10.371419527565497, 10.6577005087157, 10.915929596393102, 11.134176617953887, 11.305979041465946, 11.424991434050204, 11.485316746191296, 11.490563777704677, 11.439529730721324, 11.335300049737777, 11.178133555756062, 10.981852176037439, 10.753379389922214, 10.503241776691727, 10.234665840720785, 9.958640907924838, 9.679030144653451, 9.399497709814893, 9.120678609170215, 8.842462976386123, 8.565183821042654, 8.288713669405674, 8.014599391234128, 7.738016070210526, 7.4588551152811275, 7.181906907057216, 6.905503446486773, 6.629658160948665, 6.354359019963457, 6.0795632401819315, 5.8073980992235725, 5.532915643950166, 5.258668714835329, 4.984518519245901, 4.712540470433803, 4.432178685621263, 4.15497743745785, 3.876577399815709, 3.597975645817171, 3.3192638261120724, 3.0405164022791826, 2.7617924110718715, 2.4830780473221403, 2.204340912461533, 1.9266808265201072, 1.6549333563293074, 1.3939158954331208, 1.153019305423532, 0.9314469892598554, 0.7275966098563125, 0.5490663845872303])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_10 (velocity) and Impulse_Theoretical_02 (acceleration) of CurveMetrics.test.ts
   */
  test('CurveFidelity_02: Test with the Parabola', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.noNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.35108617280653) // Theoretical value: 116.35273976235646, error: -0.0014%
    testCurvePeak(curveMetrics, 131.7779217145655) // Theoretical value: 131.73077482640673, error: 0.036%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.38930160571155, 97.3390047170913, 97.33197387418413, 97.37204863056562, 97.46558321224785, 97.61246075076329, 97.81150053874035, 98.0600656038561, 98.35227873456688, 98.68154868329395, 99.0495531691626, 99.45431904165298, 99.89794120540805, 100.37209446425163, 100.87558204716822, 101.40344008211105, 101.95659674635652, 102.53326704230642, 103.13122917775007, 103.75042456773616, 104.38607224743856, 105.03624383714975, 105.70013690904625, 106.37621149318983, 107.06384662117836, 107.75883730861358, 108.46102195613116, 109.16902324764021, 109.8817247607156, 110.59758875599857, 111.31508390005877, 112.03288940780487, 112.74997051767434, 113.465189712648, 114.1774590725413, 114.88589285194848, 115.58944958689972, 116.28716667044785, 116.97812957563849, 117.6617954676226, 118.3376884340986, 119.00418071964219, 119.66021486349626, 120.30526995978335, 120.93887331020227, 121.56040048544293, 122.16927927730853, 122.76554801042266, 123.34721287234106, 123.91428557682138, 124.46621142013589, 125.00263090325888, 125.52477133201057, 126.02993688023082, 126.5154798103527, 126.98288238458156, 127.43169270368696, 127.86142347567352, 128.271649073187, 128.6636737503581, 129.03358460891633, 129.38260240882235, 129.71025363886972, 130.0160526880573, 130.30353151280002, 130.56807087543353, 130.8045843965622, 131.01663089020752, 131.20370709144782, 131.3668671980606, 131.50244832433154, 131.61539884187383, 131.69796072958445, 131.7530474392454, 131.7779217145655, 131.77075504533485, 131.73352438140114, 131.66403499075915, 131.56258714082622, 131.43607686907635])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.22797146879009) // Theoretical value: 51.50207425225561, error: -2.47%
    testCurvePeak(curveMetrics, 76.51809385424626) // Theoretical value: 77.28766178403413, error: -1.00%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [0.9394520970785409, 4.241216583264589, 7.910581392619853, 11.828593463981457, 15.899099592846227, 20.024433252203764, 24.07377047852867, 28.03725620516054, 31.818877143714655, 35.4452643935936, 38.91531103122238, 42.25495696211311, 45.435306879863234, 48.44237468185031, 51.23884018665238, 53.87784959096407, 56.360673191332914, 58.688592345046516, 60.89092683526251, 62.92030416771959, 64.78608440112423, 66.50579854575669, 68.08134694301576, 69.53008381723464, 70.81923106873562, 71.97169743228353, 72.98907540206689, 73.86973252526641, 74.6174971797953, 75.23816518030813, 75.73653620697613, 76.11210900691668, 76.36580948407162, 76.50066185189418, 76.51809385424626, 76.4226922561709, 76.21654457600057, 75.90033813304684, 75.47190918264869, 74.93298381521674, 74.29353080313743, 73.55511689302709, 72.71236117301625, 71.77065883392254, 70.73177020328279, 69.59668063161661, 68.35417783894182, 67.0279016071465, 65.60801093527402, 64.09555934883427, 62.49554477265555, 60.77360849733383, 58.94726920390012, 57.05638912005024, 55.07882599661692, 53.01613609512059, 50.86959933035237, 48.64012701947666, 46.315387846806814, 43.9145061746344, 41.43151585905657, 38.866221193047124, 36.21819717679989, 33.46143719086815, 30.604698504411655, 27.673554339239214, 24.660888089588045, 21.56775888097933, 18.363795886127388, 15.108302915863877, 11.732995005787119, 8.309736273397489, 4.826355221589117, 1.3611984907706765])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.242060267004126) // Theoretical value: 6.272912834316466, error: -0.49%
    testCurvePeak(curveMetrics, 9.253221997538992) // Theoretical value: 9.328511855350165, error: -0.81%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [0.9386596469763111, 1.2310249756352283, 1.5613673565741646, 1.9296070999428312, 2.323986995052973, 2.7348829685022196, 3.152496525062393, 3.5636776008486226, 3.967309834010398, 4.35363536814983, 4.725368643760007, 5.082362023350024, 5.427273030757018, 5.757021100331183, 6.070187672055807, 6.362926821942253, 6.640590458467398, 6.90327188849669, 7.1510541455447845, 7.386879847968034, 7.605896696698422, 7.809000550882591, 7.997932707541174, 8.172850633593136, 8.335481460503967, 8.48244107215294, 8.61602210702378, 8.736351524168146, 8.843239438145922, 8.93703066433442, 9.018266082990092, 9.087391471405677, 9.144328813800726, 9.189139442538828, 9.222095310606022, 9.24331339997677, 9.253221997538992, 9.252000727926513, 9.239689782999767, 9.216053882702886, 9.181248700374285, 9.136221836844442, 9.081095243533376, 9.015310311030483, 8.939388278580578, 8.853481913290354, 8.757667667121256, 8.650818775073997, 8.535237141680312, 8.409931915022607, 8.27498602505214, 8.130882959671178, 7.974214396737534, 7.80664704611459, 7.632084546714273, 7.448348772504923, 7.255575579760793, 7.053872126555327, 6.843310629364186, 6.622691236617985, 6.393801982924059, 6.156077674221083, 5.9094787293112, 5.653942412187704, 5.386971101770767, 5.1092928561474675, 4.823303505256721, 4.528397806146261, 4.2246621945306355, 3.9090864238932905, 3.587488391713185, 3.2531863855559453, 2.913126944206821, 2.5661820188244286, 2.220106447095356, 1.8819850653549453, 1.5638180367604946, 1.2678967296850163, 0.9945528351108777, 0.753116947030239])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_11 (velocity) and Impulse_Theoretical_03 (acceleration) of CurveMetrics.test.ts
   */
  test('CurveFidelity_03: Test with the dromedaryLeft', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.noNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.21940315833338) // Theoretical value: 116.2211317670387, error: -0.0015%
    testCurvePeak(curveMetrics, 131.6302761717298) // Theoretical value: 131.57781622570928, error: 0.040%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.39137932227258, 97.35212396374833, 97.36174462398532, 97.43139495149474, 97.56498415661261, 97.76189079657291, 98.02035510253943, 98.33533146327926, 98.69897544691361, 99.10403938306342, 99.55047320892132, 100.03550510183231, 100.55530100968946, 101.10935042417952, 101.68859476623595, 102.29306983029983, 102.91992709756994, 103.56656063526867, 104.22982689195953, 104.90808785231326, 105.59709849977298, 106.29528975726089, 106.99995044662023, 107.70864431125528, 108.4194121428605, 109.12996053521329, 109.83850735720301, 110.54331285897837, 111.24284603993982, 111.93530574364564, 112.61896761046222, 113.2913058594421, 113.95186159979102, 114.59889476183116, 115.2323318209165, 115.84926180108977, 116.44691519796294, 117.02542269679765, 117.58394606309923, 118.12161521706656, 118.63269720174128, 119.11558059892673, 119.57104069066486, 119.99836005908043, 120.40005712054301, 120.781301969092, 121.15059407250902, 121.51489145210206, 121.88039212696941, 122.25575858208953, 122.64727055870958, 123.05793317626376, 123.4851412788409, 123.92682403516238, 124.38172366253121, 124.84527465543982, 125.31204799107218, 125.7794531465637, 126.24474837958968, 126.70541699881454, 127.15890236818416, 127.60300795240431, 128.03535590057203, 128.45402363826463, 128.8564713412585, 129.24008549414307, 129.60299569324414, 129.94323793360002, 130.25883080027708, 130.5478962800352, 130.80811373994618, 131.03712722686367, 131.23348355961244, 131.3951308579798, 131.51795492029103, 131.59726859020665, 131.6302761717298, 131.61654594516258, 131.55822491657193, 131.461045229656])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.50355680712658) // Theoretical value: 49.84393337387397, error: -2.69%
    testCurvePeak(curveMetrics, 72.5048263361517) // Theoretical value: 73.8347843312229, error: -1.80%
    testCurvePeakPosition(curveMetrics, 0.3466666666666667) // Theoretical value: 0.32432432432432434, error: 6.89%
    testCurve(curveMetrics, [3.093801345638942, 7.025146034178695, 11.321414520363142, 15.884469212875674, 20.593021888801143, 25.327995902573665, 29.940678023047443, 34.390121057291445, 38.548843159898034, 42.45889670657702, 46.12079945255454, 49.53080295597205, 52.7365016132359, 55.6446070286549, 58.31016212251784, 60.73503240665073, 62.922890467849264, 64.87816674622445, 66.62020121433612, 68.10733603963978, 69.36792916094566, 70.4110971956244, 71.24495326070416, 71.868542734085, 72.28351070747607, 72.4944366761746, 72.5048263361517, 72.31727548961206, 71.93438486285541, 71.3579112399207, 70.60912575324818, 69.686098646603, 68.58656421709229, 67.27989097482195, 65.7859678869149, 64.1492094293603, 62.349684178655345, 60.390224166140854, 58.292391944303894, 56.17449852401509, 54.115753453051205, 52.174579597902984, 50.439941375236515, 49.027045207360224, 47.98659298935602, 47.365047963096345, 47.1382742425322, 47.261171548141725, 47.725794327084344, 48.47790013218796, 49.4375323553502, 50.455255209184, 51.44268224827435, 52.331763221221884, 53.02121504396923, 53.43590896304984, 53.55211201248466, 53.368759301887806, 52.8896327793336, 52.11538623960856, 51.05126022571302, 49.703443189850745, 48.07477377117811, 46.15769335444141, 43.9482468419132, 41.45390647751026, 38.68121636107811, 35.62933042130166, 32.301705611072414, 28.698912984809006, 24.826314851969563, 20.688422656744823, 16.300455125966614, 11.766923560008346, 7.203210507579347, 2.7427419065831846])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.229404753833483) // Theoretical value: 6.269968990381786, error: -0.65%
    testCurvePeak(curveMetrics, 8.72411199838934) // Theoretical value: 8.85566398113113, error: -1.49%
    testCurvePeakPosition(curveMetrics, 0.34177215189873417) // Theoretical value: 0.34177215189873417, error: 0%
    testCurve(curveMetrics, [1.1017156898609632, 1.4469818395288194, 1.840734235968422, 2.2724188001516477, 2.732306504226462, 3.208247966123518, 3.6882911915789736, 4.157442359786208, 4.611429648347327, 5.037332474950566, 5.439371166262778, 5.817544298918154, 6.1713976032307105, 6.505695900668856, 6.8108936002321645, 7.092511884700825, 7.35067811115803, 7.585705233649963, 7.797967308968408, 7.989366969174485, 8.15563400295643, 8.299572343960264, 8.422029556751502, 8.523758068520706, 8.60461339921032, 8.664701216188417, 8.704432835100077, 8.72411199838934, 8.723955771918055, 8.704173445402635, 8.66489073899362, 8.608163885900659, 8.53378168597191, 8.441463879806927, 8.328135922205972, 8.195701560663071, 8.048521950973551, 7.884597333167097, 7.704179563643077, 7.509394351403465, 7.311913323697112, 7.119609505620753, 6.9383434703719225, 6.7769909016854175, 6.647148075812358, 6.554032706876413, 6.502537274400565, 6.490445513031409, 6.513422870171843, 6.570928472918999, 6.65772016029217, 6.765887578884207, 6.880400660437952, 6.992355418905312, 7.094907080195782, 7.177784738356381, 7.2333076118073, 7.259022912511546, 7.254741185330076, 7.220763764832509, 7.157076536762581, 7.064134465214034, 6.942480946574395, 6.7923371971581075, 6.612863929562051, 6.403579472699517, 6.165168417518341, 5.898219167904099, 5.602579535346919, 5.2785311184454855, 4.926052704203702, 4.545601562106461, 4.137578372803082, 3.7034372076915316, 3.2535057443267172, 2.799182303857049, 2.3537320174544774, 1.9295184955922804, 1.5371208607682412, 1.183570725935255])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_12 (velocity) and Impulse_Theoretical_04 (acceleration) of CurveMetrics.test.ts
   */
  test('CurveFidelity_04: Test with the dromedaryRight', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.noNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.17532282957032) // Theoretical value: 116.175936813199, error: -0.00053%
    testCurvePeak(curveMetrics, 131.7065993982538) // Theoretical value: 131.6560112556578, error: 0.038%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9493670886075949, error: 0%
    testCurve(curveMetrics, [97.39190933802301, 97.38640775923218, 97.44679052996725, 97.58086873370974, 97.79049974865642, 98.07240490011861, 98.41976426566455, 98.82322190318149, 99.27324137675944, 99.76859706319465, 100.29738326600324, 100.85431549455757, 101.43138743088298, 102.0253652932351, 102.63142587061571, 103.24454229414835, 103.85915246771128, 104.47092801127047, 105.07611562155813, 105.6678096385188, 106.23881591167748, 106.78563349271383, 107.30701964363931, 107.80037629744936, 108.26635831263508, 108.71148883623687, 109.14493540137374, 109.57603675944614, 110.01433954868702, 110.46802768999987, 110.94451049516914, 111.44561248023427, 111.97083827264902, 112.51997599273221, 113.09044972613992, 113.67779130852205, 114.27715693835421, 114.88736444441957, 115.50664438161306, 116.13272442607843, 116.76349654518589, 117.3972893345229, 118.03255916790545, 118.66771583934252, 119.30119331075662, 119.9317257897639, 120.55781634233574, 121.17801050089378, 121.79105189598249, 122.39579415811181, 122.99157009871755, 123.57618154354913, 124.1484950633216, 124.70761794353211, 125.25252795714971, 125.78385913213845, 126.29827825344483, 126.79460976499627, 127.27252644357486, 127.73119571944022, 128.16962149832278, 128.58690712075196, 128.985061876938, 129.3575634993427, 129.70632923865855, 130.03030520814718, 130.32870175019613, 130.60201910148706, 130.85030893041233, 131.06802360355317, 131.25450787615478, 131.41050184573047, 131.53553590593347, 131.62830918197312, 131.687727842211, 131.7065993982538, 131.6867268552528, 131.62869758561504, 131.53620420356498, 131.4144276716819])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.594340127565104) // Theoretical value: 49.9324676067311, error: -2.68%
    testCurvePeak(curveMetrics, 70.62532640874801) // Theoretical value: 71.76142805053536, error: -1.58%
    testCurvePeakPosition(curveMetrics, 0.5866666666666667) // Theoretical value: 0.581081081081081, error: 0.96%
    testCurve(curveMetrics, [2.8004505333637204, 7.016235525041316, 11.653986568557633, 16.607566688201846, 21.744269192737246, 26.887027395222365, 31.853760893622095, 36.50576234785246, 40.710837516048336, 44.506445828379015, 47.779133942156456, 50.54253806697647, 52.79703163875277, 54.59056939884853, 55.91881066002721, 56.79090494116075, 57.20389031653852, 57.18512649133184, 56.747318989938414, 55.9711673521505, 54.96970673942687, 53.84103139166955, 52.7017272797351, 51.683974895094, 50.90798808464374, 50.43736789149992, 50.3374951311492, 50.63620520458487, 51.342471860973916, 52.43358896035773, 53.87972657157698, 55.58075012086141, 57.421043502693266, 59.32169545464339, 61.20161657396681, 62.96657608378982, 64.54825100554449, 65.94653756184009, 67.15359190883493, 68.17345277243781, 69.01426255614489, 69.67929842211235, 70.16834087019998, 70.48233098033693, 70.62532640874801, 70.59853430853943, 70.40812527572963, 70.05535486489708, 69.54305161572242, 68.87432014407291, 68.04557308869038, 67.07047724963253, 65.93886008923556, 64.65370884713398, 63.22061388450277, 61.6078235497078, 59.85848608706453, 57.982269792725134, 55.963324022518236, 53.803546379405596, 51.50455740929562, 49.06763715450325, 46.44839937407513, 43.726903168650594, 40.87001101321571, 37.878419300713574, 34.75254739675707, 31.520161673967092, 28.068327084052903, 24.484661786840576, 20.79995909146189, 16.986026442621892, 13.047802301800512, 9.017923244950916, 5.027312287729755, 1.0779392449598284])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.219339532926326) // Theoretical value: 6.262577660549046, error: -0.69%
    testCurvePeak(curveMetrics, 8.792947546394151) // Theoretical value: 8.904776297068125, error: -1.26%
    testCurvePeakPosition(curveMetrics, 0.569620253164557) // Theoretical value: 0.569620253164557, error: 0%
    testCurve(curveMetrics, [1.4185471789304052, 1.8404186660063417, 2.3060692936635903, 2.8050605386280774, 3.3241591671240482, 3.8455750346089097, 4.350935465224663, 4.826150313499099, 5.257776009770254, 5.649547982615724, 5.989839118410781, 6.27989921496945, 6.519582029777633, 6.71361701641092, 6.861458096217022, 6.963901846233588, 7.020516246842877, 7.0339321377266595, 7.005325439786656, 6.94259617120655, 6.856869965374481, 6.7578678247589625, 6.657218476477547, 6.568076422583529, 6.502482128346442, 6.46696306253811, 6.4682972934804575, 6.509513080807862, 6.5917600220435615, 6.712984471938055, 6.870402758896397, 7.05404803202959, 7.25234268943718, 7.457391114698425, 7.661015797365366, 7.853671094401446, 8.02839215740461, 8.185141191018397, 8.323088737630446, 8.44257978443586, 8.544373376925039, 8.628752597224707, 8.695653123954049, 8.74512454503498, 8.777528140560158, 8.792947546394151, 8.791955789848439, 8.774634249450784, 8.741226705365422, 8.692007097733105, 8.626593024019657, 8.546283490074345, 8.450021754111011, 8.33807505237613, 8.210966940997537, 8.06553264350661, 7.905985068089331, 7.733249974106731, 7.545724253133754, 7.343565995768676, 7.126900421673314, 6.895821601111506, 6.645942319832647, 6.3850685153203255, 6.109935923770991, 5.820575404704321, 5.516998454402396, 5.201994670770353, 4.864255942775841, 4.512373862223755, 4.1494054055927485, 3.772547646348084, 3.3822766751375895, 2.9818155301922245, 2.584232879711081, 2.189497117426756, 1.8123189043694548, 1.4618485341405434, 1.1442553071962316, 0.8638830754114026])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_13 (velocity) and Impulse_Theoretical_05 (acceleration) of CurveMetrics.test.ts
   */
  test('CurveFidelity_05: Test with the camel', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.noNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 115.95049590906976) // Theoretical value: 115.95126256624819, error: -0.00066%
    testCurvePeak(curveMetrics, 131.5682466469636) // Theoretical value: 131.523677276151, error: 0.034%
    testCurvePeakPosition(curveMetrics, 0.9746835443037974) // Theoretical value: 0.9746835443037974, error: 0%
    testCurve(curveMetrics, [97.39418048400537, 97.41046469825689, 97.50890493108977, 97.70014323966063, 97.98612810122324, 98.36374731638554, 98.82557814030207, 99.35893338671315, 99.9543008707135, 100.60116252272434, 101.29010280181808, 102.01131436723881, 102.76054221738701, 103.53024057925899, 104.31429493153121, 105.10698213136413, 105.90164784127137, 106.69396909211844, 107.47886798683487, 108.25183842163375, 109.00570889109002, 109.73752604869696, 110.44348580273294, 111.12324977852012, 111.76833165794062, 112.37478497752647, 112.93485016984596, 113.44825288133404, 113.91235976214602, 114.32571064477548, 114.67141104262947, 114.94325238612481, 115.14082681240939, 115.26619782956078, 115.32006046970616, 115.3184185413584, 115.28049611508504, 115.228885705213, 115.1847585660803, 115.17662070806858, 115.22393964801346, 115.34174895081523, 115.52906603232927, 115.78482983540786, 116.1098723083231, 116.49565366877832, 116.92629612634454, 117.39729429602482, 117.9050262132044, 118.44451814897525, 119.01168161720415, 119.60302972290776, 120.21199128594873, 120.83514883406502, 121.4686885193654, 122.10921054846989, 122.75241106143022, 123.39517355482639, 124.03412884598566, 124.66593736812149, 125.28741350220338, 125.89724331433894, 126.48972816180407, 127.06338721654976, 127.61494779606619, 128.14378893569483, 128.64527409295636, 129.11763535618712, 129.5540195062286, 129.95494698506076, 130.31809678168932, 130.64342058317493, 130.92698965485263, 131.16462814107643, 131.35003490957055, 131.48001943443862, 131.5520465602395, 131.5682466469636, 131.5298327886703, 131.44379291889817])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 78) // Theoretical value: 77, error: 1.30%
    testCurveAverage(curveMetrics, 46.9504475183834) // Theoretical value: 48.77198966975029, error: -3.73%
    testCurvePeak(curveMetrics, 75.96503000678062) // Theoretical value: 79.53987275969335, error: -4.49%
    testCurvePeakPosition(curveMetrics, 0.22077922077922077) // Theoretical value: 0.21052631578947367, error: 4.87%
    testCurve(curveMetrics, [5.935394517324988, 11.201757801995463, 17.018712810616673, 23.256679499193623, 29.74803845775969, 36.272619318080984, 42.61135538810223, 48.562138253217505, 54.032145936916024, 58.91213349360992, 63.1431970356122, 66.69603693601053, 69.65616344318742, 72.04660543827002, 73.86552536885974, 75.12036890925705, 75.8156476172982, 75.96503000678062, 75.57923149365949, 74.66644934959464, 73.26214194362588, 71.36419430998116, 68.98770082642386, 66.0782668113243, 62.666143829457916, 58.74794471918969, 54.43124816269638, 49.67433850282541, 44.47669335524139, 38.87923208837733, 33.19903327324453, 27.669576122325456, 22.427648972766683, 17.759861772120537, 14.036305479861523, 11.483946942627522, 10.137323673919074, 10.053063916592093, 11.160722354477144, 13.460478146340451, 16.894082816295334, 21.289958774039352, 26.240070033465027, 31.4842077239722, 36.86424200539623, 42.14247141602035, 47.038344553093296, 51.49453345388949, 55.51913651386133, 59.10245056679509, 62.239000656954026, 64.9426144882478, 67.19601610077272, 69.03413471593802, 70.4588525762482, 71.46855638191904, 72.06879803465682, 72.26676410827899, 72.06686101519503, 71.47940074113703, 70.50726216244824, 69.129846816171, 67.40953543658054, 65.32985797576924, 62.88164110553079, 60.002927417064406, 56.744316495844615, 53.11659451221213, 49.194631775769324, 44.927467601882135, 40.324916370998935, 35.335114661150975, 30.000234961355208, 24.446694975112198, 18.724544222278535, 13.004531087024532, 7.447690163716877, 2.2555057380560957])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.197075306344581) // Theoretical value: 6.257457779907478, error: -0.96%
    testCurvePeak(curveMetrics, 9.061067350033836) // Theoretical value: 9.328341998646504, error: -2.87%
    testCurvePeakPosition(curveMetrics, 0.7215189873417721) // Theoretical value: 0.7215189873417721, error: 0%
    testCurve(curveMetrics, [1.7324081582423667, 2.259951791907402, 2.844531537245979, 3.47343177655532, 4.129932405654079, 4.791940408074529, 5.437376061720842, 6.0457337563965226, 6.607521279791682, 7.111575830821199, 7.55179621433714, 7.9250302883664645, 8.239749445080442, 8.498086490098753, 8.699715744670373, 8.845246250948195, 8.934965408351164, 8.970131868554347, 8.95168592016311, 8.88032684249406, 8.759409757058854, 8.588634805223744, 8.369400479476063, 8.096239704774305, 7.771940192720685, 7.396040342240343, 6.9790815870321925, 6.516862013952096, 6.009240089649351, 5.460255305778541, 4.901167131912719, 4.355158722136844, 3.8358968620593945, 3.3721177268392983, 3.00088014014256, 2.7453436075426234, 2.6094972339041353, 2.5996352301546928, 2.7092917403943266, 2.9392723373763334, 3.284284442072268, 3.727571159405305, 4.228266822146145, 4.76030441157136, 5.3078909184347935, 5.84700986758957, 6.349149336863732, 6.808457763697653, 7.22565698979791, 7.59964776728136, 7.929777609123691, 8.217341876541477, 8.460431953559333, 8.662452868315494, 8.82348821775622, 8.943281609922584, 9.02226521383649, 9.061067350033836, 9.060028601850954, 9.020079526972527, 8.941409260309744, 8.821911571196722, 8.667652656855386, 8.476931307887668, 8.24872126278278, 7.97679271158368, 7.666058866808294, 7.317534761869255, 6.938491917180965, 6.523834096455221, 6.074460890593228, 5.585169378581917, 5.060048714041509, 4.51161332805518, 3.944666677139555, 3.3761930230688235, 2.822226699890575, 2.30300054747019, 1.825747196592647, 1.3986028425873118])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_14 (velocity) and Impulse_Theoretical_06 (acceleration) of CurveMetrics.test.ts
   */
  test('CurveFidelity_06: Test with the alps', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.noNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.31742527536642) // Theoretical value: 116.31901112356518, error: -0.0014%
    testCurvePeak(curveMetrics, 131.680717021289) // Theoretical value: 131.63400356610939, error: 0.035%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9620253164556962, error: -1.32%
    testCurve(curveMetrics, [97.39488309664893, 97.36605154378071, 97.39114005208457, 97.47708949568693, 97.62602881236539, 97.8359531469051, 98.10229125905612, 98.41613965478496, 98.77226559646638, 99.15978008323646, 99.57830359622582, 100.02240502438755, 100.48709785179037, 100.96459255758589, 101.45015345331387, 101.93747387522097, 102.42103394798312, 102.89746151038912, 103.36989448965664, 103.84415274733101, 104.327405622085, 104.82840491872389, 105.35556544552122, 105.91569503336086, 106.51353646334309, 107.15211093526898, 107.83056175103627, 108.54381660738034, 109.28529746548463, 110.0475165065834, 110.82550961691788, 111.61579348308055, 112.41423643424002, 113.21715929880872, 114.02106272877313, 114.82305299519624, 115.61988693730632, 116.40868590618959, 117.18651429650151, 117.95170137548223, 118.70063988324557, 119.43175909855108, 120.14227392570649, 120.82900118867917, 121.49038252820696, 122.12505198469472, 122.73046553213607, 123.30146754941325, 123.83523507709651, 124.32980989430672, 124.78678475559849, 125.21053503102053, 125.60517530572304, 125.97774785511723, 126.33538957692099, 126.68461168831965, 127.03112915429546, 127.37924761772712, 127.72935887291095, 128.0794114512046, 128.42675471738588, 128.76746235203478, 129.09902608145654, 129.41920446647688, 129.7259376676867, 130.0185813644513, 130.2922943435247, 130.54678171235432, 130.78045179306628, 130.991708111893, 131.17858015779012, 131.33924329430957, 131.4725279682671, 131.57665250177016, 131.64719558549567, 131.680717021289, 131.67551539155426, 131.6324970252517, 131.55129832646023, 131.43840855973826])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.58963516596796) // Theoretical value: 49.924977130234495, error: -2.67%
    testCurvePeak(curveMetrics, 84.88374063620739) // Theoretical value: 87.16166291612296, error: -2.61%
    testCurvePeakPosition(curveMetrics, 0.4666666666666667) // Theoretical value: 0.4594594594594595, error: 1.57%
    testCurve(curveMetrics, [0.16738952218102138, 3.6421421599845076, 7.480141527611942, 11.596670186181772, 15.873932938568304, 20.167555915495964, 24.33664594302969, 28.24159107455709, 31.82163060324581, 34.94972933095727, 37.66888988342196, 39.987111076647565, 41.948251414262835, 43.55168992709533, 44.86008593866824, 45.98663371311773, 47.06799449240287, 48.259533447450835, 49.64535350577875, 51.27374284220095, 53.18030744808326, 55.38447972604833, 57.89044666527507, 60.65069258686458, 63.601739327956565, 66.67011910549616, 69.76217714152148, 72.74691309239518, 75.50053800813113, 77.90788786427366, 79.95168598606047, 81.64674216584187, 82.98717315700904, 83.9705953066959, 84.59964780459956, 84.88374063620739, 84.83138019961866, 84.4533318906809, 83.75260564713327, 82.72591234338154, 81.40132773610348, 79.78098357691572, 77.86079977375799, 75.64069218230755, 73.12818271039971, 70.34028393107579, 67.32601008925614, 64.1948744799127, 61.04356386301269, 57.98833797609382, 55.11083710482653, 52.48324722783563, 50.13175326745059, 48.0987708290322, 46.382582726782125, 44.96525787795991, 43.821212128628254, 42.900365121423086, 42.12098205211795, 41.35764817306401, 40.517996700969555, 39.51342781552387, 38.30556701219599, 36.87476295472996, 35.20856670109775, 33.26374974432967, 31.11487772797169, 28.73381258802701, 26.121157753612813, 23.28075678280379, 20.212317772189728, 16.91930219522173, 13.406627138885632, 9.692938790023785, 5.8800509709370585, 2.063815590953384])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.229290860283834) // Theoretical value: 6.271969304280637, error: -0.68%
    testCurvePeak(curveMetrics, 10.09577614862928) // Theoretical value: 10.318798349535713, error: -2.16%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [1.1550472815795052, 1.5021961894015845, 1.8869662661913211, 2.30104064282281, 2.7326816673514185, 3.167397194520751, 3.590985404930469, 3.989271651909177, 4.356060477511969, 4.678387344367517, 4.960556502982788, 5.203247599595931, 5.410738786728739, 5.582786035740557, 5.7255506387447985, 5.8502118642904435, 5.970314432086392, 6.101325808323665, 6.251740096344777, 6.426534625681633, 6.6294536832133355, 6.862665757913906, 7.12680913163549, 7.417310462473127, 7.727950120719797, 8.051467907806263, 8.37848553757158, 8.695777215392345, 8.990797003668256, 9.251834281925797, 9.477038997026593, 9.667809133383688, 9.823451299387784, 9.943631609363273, 10.028521074736268, 10.07898245758087, 10.09577614862928, 10.079896380785861, 10.031557321233732, 9.950376288456999, 9.839053935426985, 9.697749865814178, 9.525965975437908, 9.323590990839438, 9.09132065493301, 8.830805820172406, 8.546865670302713, 8.250297163419935, 7.9506805962795335, 7.659580826809518, 7.385203792149937, 7.13489441743687, 6.911387709701566, 6.719134114543815, 6.558172210097171, 6.426901214218219, 6.322932266981516, 6.241383275493432, 6.174084997587185, 6.108420858646134, 6.035063229035797, 5.945021247603854, 5.834374282142483, 5.701083429936752, 5.543835795231142, 5.358281129410326, 5.15172909640592, 4.921350105915867, 4.667151079680459, 4.389463065247217, 4.088191396061836, 3.763621769236308, 3.416206449846457, 3.0477530309099627, 2.6683111948538816, 2.2873652888833216, 1.915431849400761, 1.5664040567236661, 1.241484907936886, 0.9500877379417598])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_15 (velocity) and Impulse_Theoretical_07 (acceleration) of CurveMetrics.test.ts
   */
  test('CurveFidelity_07: Test with the artificialStroke', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.noNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 118.08077935737398) // Theoretical value: 118.08210601480499, error: -0.0011%
    testCurvePeak(curveMetrics, 132.0459275287478) // Theoretical value: 132.00975548138237, error: 0.027%
    testCurvePeakPosition(curveMetrics, 0.9012345679012346) // Theoretical value: 0.9012345679012346, error: 0%
    testCurve(curveMetrics, [97.40924639724055, 97.35195356878735, 97.34517613714443, 97.39119880144366, 97.49813222620756, 97.66727666933605, 97.89716480886462, 98.18324920610425, 98.52166358319445, 98.90942460150077, 99.34181934399138, 99.81120477923304, 100.31948418017714, 100.8644347315967, 101.44696737316963, 102.0565340648754, 102.69493274133953, 103.35960098046229, 104.04819578493385, 104.75868025173145, 105.48841983182501, 106.23552045702843, 106.99782447105054, 107.77348694828288, 108.56076526098173, 109.35771670231202, 110.16241909020414, 110.97389907916966, 111.79067766674007, 112.61114043306645, 113.4338418771772, 114.25835450524414, 115.08382542143488, 115.90782708782206, 116.72741728048914, 117.53959991880322, 118.34024232600405, 119.12514830477744, 119.89029665699775, 120.63241369949833, 121.34912458888789, 122.03816666911155, 122.69867953241771, 123.33145672106866, 123.93825694242025, 124.51980985222451, 125.07649165229287, 125.6094028422799, 126.11904587517893, 126.60575184227321, 127.06986888411427, 127.51178158623622, 127.93178061895321, 128.3300842119853, 128.7070202738131, 129.06278650240034, 129.39764373886334, 129.71183766245267, 130.00552015749562, 130.27882818298409, 130.53199452856649, 130.7651726417048, 130.97852820238393, 131.17214034145488, 131.346136617107, 131.50061542047223, 131.63564944331452, 131.7513540362683, 131.84779549436885, 131.92503961861766, 131.98311870049992, 132.0220635466713, 132.0438538878461, 132.0459275287478, 132.02799801823082, 131.98981129104507, 131.93090606336142, 131.85078812396057, 131.74979279525792, 131.6295124917759, 131.49271970589007, 131.34247321942246])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 72) // Theoretical value: 71, error: 1.41%
    testCurveAverage(curveMetrics, 52.2912865622518) // Theoretical value: 53.423596358207, error: -2.12%
    testCurvePeak(curveMetrics, 88.50368129829111) // Theoretical value: 90.6120080005848, error: -2.33%
    testCurvePeakPosition(curveMetrics, 0.43661971830985913) // Theoretical value: 0.4714285714285714, error: -7.38%
    testCurve(curveMetrics, [1.6853339251360089, 5.3643124315253115, 9.487859384994781, 13.925709952171438, 18.572272198424855, 23.31116716941894, 28.026570410833965, 32.63782248551043, 37.10573662716363, 41.38011644936076, 45.38687279884313, 49.20602914032383, 52.83757554542568, 56.33111967142284, 59.58007317432053, 62.645736495301925, 65.53027693585284, 68.23606248696582, 70.76563300520365, 73.12167299848248, 75.3074858014603, 77.32768131127492, 79.18401444314271, 80.88011688267825, 82.41819825721385, 83.80206496651888, 85.02958684146999, 86.09215607275125, 86.99167695994888, 87.71785028037135, 88.23651379098828, 88.50368129829111, 88.4950610550834, 88.19439054390492, 87.58441621121439, 86.66395285703847, 85.44243565866519, 83.93428000251673, 82.16514412845433, 80.16939713405442, 77.97305404894175, 75.615280498541, 73.15249324253192, 70.63864451637495, 68.09908584180832, 65.54884723292339, 63.00666957962788, 60.47519195568774, 57.95385744486804, 55.44212884639051, 52.93948707280082, 50.4454298683022, 47.95947057423945, 45.48113692748919, 43.009969964911775, 40.54552306221277, 38.0873608568846, 35.63505846616194, 33.18820058597344, 30.746380674536887, 28.30920023180206, 25.876268048093518, 23.447199540373067, 21.02161607043535, 18.599144315325947, 16.179415672397074, 13.761944239478023, 11.346312939909083, 8.9321370357934, 6.519037642474358, 4.106832876083855, 1.6521948250307625])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 6.181870164949784) // Theoretical value: 6.190939989990178, error: -0.15%
    testCurvePeak(curveMetrics, 10.470510537240306) // Theoretical value: 10.748237018397049, error: -2.58%
    testCurvePeakPosition(curveMetrics, 0.4074074074074074) // Theoretical value: 0.4444444444444444, error: -8.33%
    testCurve(curveMetrics, [0.9780193439723184, 1.305990269545237, 1.6740976724562877, 2.0879401969158593, 2.53466986072425, 3.0037520789028873, 3.483510418972519, 3.9622537490846397, 4.431828214223614, 4.888253149379079, 5.3264053050499225, 5.7386991591020395, 6.133203385687636, 6.509877415344057, 6.873723541814982, 7.213829662189697, 7.536388128469516, 7.841565575059718, 8.129553100477274, 8.400565594391031, 8.654816273381943, 8.892597625539265, 9.114325032243151, 9.320134784437593, 9.510352470442093, 9.685154869828287, 9.844877732725237, 9.989286396051197, 10.11748349646508, 10.229619137647184, 10.324625191027149, 10.399071619387456, 10.448532922794701, 10.470510537240306, 10.463293286841697, 10.425066968631244, 10.355591235442837, 10.255683924468615, 10.12666341615228, 9.970992435454313, 9.792029857737585, 9.592300405174015, 9.37568549298383, 9.14784235961035, 8.914211300160183, 8.677340458241115, 8.438735059701168, 8.200294274808055, 7.962288362660207, 7.7246630981769675, 7.487367286910814, 7.2503531891828885, 7.013572388897372, 6.776976266144002, 6.540521454573321, 6.304162336659375, 6.067856883147879, 5.831564121346611, 5.595241585033335, 5.358847647383725, 5.122344896993834, 4.885694588325174, 4.648859413621688, 4.41180032220235, 4.174480681159352, 3.9368637686796855, 3.6989128133305353, 3.4605809332185693, 3.2218268664918943, 2.9826128466877857, 2.7429009026409195, 2.502673002470557, 2.257654223932167, 2.012841921418596, 1.7697265324531237, 1.5303224342379644, 1.2979383848288601, 1.0774167739192186, 0.8732482196176059, 0.6887064975622947, 0.525654929874835, 0.385633565718174])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_16 (velocity) and Impulse_Theoretical_08 (acceleration) of CurveMetrics.test.ts
   */
  test('CurveFidelity_08: Test with the cleanSimulatorDrive', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.noNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.35108617280653) // Theoretical value: 116.35273976235646, error: -0.0014%
    testCurvePeak(curveMetrics, 131.7779217145655) // Theoretical value: 131.73077482640673, error: 0.036%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.38930160571155, 97.3390047170913, 97.33197387418413, 97.37204863056562, 97.46558321224785, 97.61246075076329, 97.81150053874035, 98.0600656038561, 98.35227873456688, 98.68154868329395, 99.0495531691626, 99.45431904165298, 99.89794120540805, 100.37209446425163, 100.87558204716822, 101.40344008211105, 101.95659674635652, 102.53326704230642, 103.13122917775007, 103.75042456773616, 104.38607224743856, 105.03624383714975, 105.70013690904625, 106.37621149318983, 107.06384662117836, 107.75883730861358, 108.46102195613116, 109.16902324764021, 109.8817247607156, 110.59758875599857, 111.31508390005877, 112.03288940780487, 112.74997051767434, 113.465189712648, 114.1774590725413, 114.88589285194848, 115.58944958689972, 116.28716667044785, 116.97812957563849, 117.6617954676226, 118.3376884340986, 119.00418071964219, 119.66021486349626, 120.30526995978335, 120.93887331020227, 121.56040048544293, 122.16927927730853, 122.76554801042266, 123.34721287234106, 123.91428557682138, 124.46621142013589, 125.00263090325888, 125.52477133201057, 126.02993688023082, 126.5154798103527, 126.98288238458156, 127.43169270368696, 127.86142347567352, 128.271649073187, 128.6636737503581, 129.03358460891633, 129.38260240882235, 129.71025363886972, 130.0160526880573, 130.30353151280002, 130.56807087543353, 130.8045843965622, 131.01663089020752, 131.20370709144782, 131.3668671980606, 131.50244832433154, 131.61539884187383, 131.69796072958445, 131.7530474392454, 131.7779217145655, 131.77075504533485, 131.73352438140114, 131.66403499075915, 131.56258714082622, 131.43607686907635])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.22797146879009) // Theoretical value: 51.50207425225561, error: -2.47%
    testCurvePeak(curveMetrics, 76.51809385424626) // Theoretical value: 77.28766178403413, error: -1.00%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [0.9394520970785409, 4.241216583264589, 7.910581392619853, 11.828593463981457, 15.899099592846227, 20.024433252203764, 24.07377047852867, 28.03725620516054, 31.818877143714655, 35.4452643935936, 38.91531103122238, 42.25495696211311, 45.435306879863234, 48.44237468185031, 51.23884018665238, 53.87784959096407, 56.360673191332914, 58.688592345046516, 60.89092683526251, 62.92030416771959, 64.78608440112423, 66.50579854575669, 68.08134694301576, 69.53008381723464, 70.81923106873562, 71.97169743228353, 72.98907540206689, 73.86973252526641, 74.6174971797953, 75.23816518030813, 75.73653620697613, 76.11210900691668, 76.36580948407162, 76.50066185189418, 76.51809385424626, 76.4226922561709, 76.21654457600057, 75.90033813304684, 75.47190918264869, 74.93298381521674, 74.29353080313743, 73.55511689302709, 72.71236117301625, 71.77065883392254, 70.73177020328279, 69.59668063161661, 68.35417783894182, 67.0279016071465, 65.60801093527402, 64.09555934883427, 62.49554477265555, 60.77360849733383, 58.94726920390012, 57.05638912005024, 55.07882599661692, 53.01613609512059, 50.86959933035237, 48.64012701947666, 46.315387846806814, 43.9145061746344, 41.43151585905657, 38.866221193047124, 36.21819717679989, 33.46143719086815, 30.604698504411655, 27.673554339239214, 24.660888089588045, 21.56775888097933, 18.363795886127388, 15.108302915863877, 11.732995005787119, 8.309736273397489, 4.826355221589117, 1.3611984907706765])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.242060267004126) // Theoretical value: 6.272912834316466, error: -0.49%
    testCurvePeak(curveMetrics, 9.253221997538992) // Theoretical value: 9.328511855350165, error: -0.81%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [0.9386596469763111, 1.2310249756352283, 1.5613673565741646, 1.9296070999428312, 2.323986995052973, 2.7348829685022196, 3.152496525062393, 3.5636776008486226, 3.967309834010398, 4.35363536814983, 4.725368643760007, 5.082362023350024, 5.427273030757018, 5.757021100331183, 6.070187672055807, 6.362926821942253, 6.640590458467398, 6.90327188849669, 7.1510541455447845, 7.386879847968034, 7.605896696698422, 7.809000550882591, 7.997932707541174, 8.172850633593136, 8.335481460503967, 8.48244107215294, 8.61602210702378, 8.736351524168146, 8.843239438145922, 8.93703066433442, 9.018266082990092, 9.087391471405677, 9.144328813800726, 9.189139442538828, 9.222095310606022, 9.24331339997677, 9.253221997538992, 9.252000727926513, 9.239689782999767, 9.216053882702886, 9.181248700374285, 9.136221836844442, 9.081095243533376, 9.015310311030483, 8.939388278580578, 8.853481913290354, 8.757667667121256, 8.650818775073997, 8.535237141680312, 8.409931915022607, 8.27498602505214, 8.130882959671178, 7.974214396737534, 7.80664704611459, 7.632084546714273, 7.448348772504923, 7.255575579760793, 7.053872126555327, 6.843310629364186, 6.622691236617985, 6.393801982924059, 6.156077674221083, 5.9094787293112, 5.653942412187704, 5.386971101770767, 5.1092928561474675, 4.823303505256721, 4.528397806146261, 4.2246621945306355, 3.9090864238932905, 3.587488391713185, 3.2531863855559453, 2.913126944206821, 2.5661820188244286, 2.220106447095356, 1.8819850653549453, 1.5638180367604946, 1.2678967296850163, 0.9945528351108777, 0.753116947030239])
  }, 60000)

  /**
   * Perfect values from the impulse stream of BasicCurves.ts, as CurveMetrics.test.ts has no tests at the impulses of a recovery
   */
  test('CurveFidelity_09: Test with the cleanSimulatorRecovery', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.noNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 2 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 237) // Theoretical value: 237, error: 0%
    testCurveAverage(curveMetrics, 113.52141526435317) // Theoretical value: 113.5225495386313, error: -0.0010%
    testCurvePeak(curveMetrics, 131.19813974559253) // Theoretical value: 131.16432426900144, error: 0.026%
    testCurvePeakPosition(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurve(curveMetrics, [131.19813974559253, 131.03399271331668, 130.86367008089343, 130.68888796636244, 130.51661508280245, 130.3472473227135, 130.18093548537945, 130.01653265941732, 129.85307916961375, 129.69002159278136, 129.5272838213246, 129.36482427055313, 129.2025674129465, 129.0404214738765, 128.87847720209967, 128.71678079654902, 128.55533175622986, 128.39408514446941, 128.2329513642859, 128.07202171075113, 127.91129911401656, 127.75082914766713, 127.59061006834357, 127.43055134022373, 127.27069416926093, 127.11099431500506, 126.95149803193195, 126.79220649121245, 126.63316325080437, 126.47432176831721, 126.31563706696254, 126.1571541147977, 125.99887323632426, 125.84079418604108, 125.68300238483917, 125.52531979273623, 125.36783188646945, 125.21053839808991, 125.05343960133814, 124.89653605207845, 124.73982874126055, 124.58331853784759, 124.4270064594963, 124.27089319552456, 124.11497890107306, 123.9592634144987, 123.80380765968427, 123.64848309474341, 123.49335187801165, 123.33841383877038, 123.18366888371897, 123.02911723743873, 122.87480159439298, 122.7206361956589, 122.56666208951206, 122.4128794837939, 122.25928879003627, 122.10589059108617, 121.95272692879578, 121.79971263298022, 121.64689052460398, 121.49426123650473, 121.34182532580076, 121.18958299065594, 121.03757534900123, 120.88571642263621, 120.7340489758861, 120.58257318793534, 120.43128902299345, 120.28019622649714, 120.129316320872, 119.97860279268426, 119.82807836119284, 119.67774282449008, 119.52759585146316, 119.37763723217752, 119.2279078351532, 119.07832384276907, 118.92892449035605, 118.77970960154576, 118.63067940204985, 118.48183442054629, 118.33321634446769, 118.18474306322622, 118.03645475189546, 117.88835201267534, 117.74043562131631, 117.592706122862, 117.44524442138645, 117.2978852931672, 117.15070978663196, 117.00371849816915, 116.85691208610486, 116.71029116719015, 116.5639360368433, 116.41768270254825, 116.27161160251487, 116.12572337110024, 115.98001858533807, 115.8344979003297, 115.68924100976757, 115.54408519389442, 115.39911021244302, 115.25431669451905, 115.10970528819247, 114.96527660067866, 114.82110972667178, 114.67704320087857, 114.53315610857173, 114.38944911606967, 114.24592286697411, 114.1025779644505, 113.95949291023395, 113.81650741727726, 113.67370005277182, 113.53107143660286, 113.38862220754267, 113.246352964231, 113.1043416193267, 112.9624290885817, 112.8206933496017, 112.67913501763253, 112.53775472665986, 112.39655307082802, 112.2556073781295, 112.11475975808587, 111.97408760317414, 111.8335915240017, 111.69327214981082, 111.55313007027816, 111.41324201106829, 111.27345130670533, 111.13383475105198, 110.99439295044937, 110.85512652967086, 110.71603607420042, 110.57719773405174, 110.4384560193809, 110.29988718722939, 110.16149176714852, 110.02327041094752, 109.88522369887247, 109.74742722682605, 109.60972667051878, 109.4721976257867, 109.33484072148548, 109.19765657242495, 109.06064575493711, 108.9238833197982, 108.78721606218475, 108.65071899644751, 108.51439281856554, 108.37823809911961, 108.24225541001326, 108.10651923878157, 107.97087749804493, 107.83540478111598, 107.70010163647201, 107.56496863086052, 107.43000636289655, 107.29528874279636, 107.1606648628372, 107.0262087344289, 106.89192090170634, 106.75780192735778, 106.62385240602987, 106.49014569417481, 106.35653201747499, 106.22308480133431, 106.08980462502008, 105.95669207858023, 105.82374771358928, 105.69102451461289, 105.55841381607335, 105.4259696770627, 105.29369268298043, 105.16158324710509, 105.02964157108954, 104.89793944015106, 104.76632878889767, 104.63488144368675, 104.5035975819667, 104.3724775550628, 104.24152186052369, 104.1107663273404, 103.98013835895946, 103.84967446132148, 103.71937521272017, 103.58924102178004, 103.45927208835877, 103.32953912501989, 103.19989628023869, 103.07041430583747, 102.94109337545179, 102.81193383362401, 102.68293616878714, 102.55415512962738, 102.42547995842955, 102.29696509523575, 102.1686110978989, 102.04041853463673, 101.91242309143492, 101.7846233656452, 101.65694503661807, 101.52938702710756, 101.40198395142276, 101.27473709104702, 101.14768316552873, 101.02082250159474, 100.89408321728796, 100.76750072178756, 100.64104006888194, 100.51473670007053, 100.38866127591315, 100.26274295735496, 100.13697999354476, 100.01133699340717, 99.88581539938566, 99.76045132776605, 99.63531562991831, 99.51033839884671, 99.3855179425117, 99.26085257345267, 99.13627289265979, 99.01184955221524, 98.88765287182744, 98.76357936155759, 98.6396470296901, 98.51574532479445, 98.39104964774108, 98.26421199257062, 98.13343086601058, 97.9983938152581, 97.86115489948074, 97.72168072061763, 97.58999534007518, 97.47492070959954])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurveAverage(curveMetrics, undefined) // Theoretical value: undefined
    testCurvePeak(curveMetrics, undefined) // Theoretical value: undefined
    testCurvePeakPosition(curveMetrics, undefined) // Theoretical value: undefined
    testCurve(curveMetrics, [])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 237) // Theoretical value: 0
    testCurveAverage(curveMetrics, 0.012615013068098185) // Theoretical value: undefined
    testCurvePeak(curveMetrics, 0.6875562771723338) // Theoretical value: undefined
    testCurvePeakPosition(curveMetrics, 1) // Theoretical value: undefined
    testCurve(curveMetrics, [0.4419099720677502, 0.2971758099977695, 0.18691166570123907, 0.10328826351113096, 0.050611455717968656, 0.020776134763302423, 0.006960164673232683, 0.0019331469615240238, 0.0005824480343328275, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.000053765387344029136, 0.00008588404342768641, 0.00018993980788439835, 0.00028705026184505655, 0.0002945822727531411, 0.00031243636124367313, 0.00033904183603383764, 0.0004542231106090533, 0.0005566634291911399, 0.0005643613783330448, 0.0005759569707182166, 0.0005902703086013705, 0.0006059856871685199, 0.0006097338436241717, 0.000591121405202566, 0.0005735960534758444, 0.0005584104575757642, 0.0005467438722417395, 0.0005395268890249216, 0.0005373055278901084, 0.0005401411641021703, 0.0005476112598177263, 0.0005588657415867004, 0.0005727548503977609, 0.00058800430003636, 0.0006365900318889839, 0.0006266955918368122, 0.0006173314764588156, 0.0006091079560872625, 0.0006025940016529674, 0.0005982432283437866, 0.0005076568466655385, 0.0004920875494480725, 0.000479805910318154, 0.0004715971225084381, 0.0004680289265435178, 0.0004693725123314785, 0.0004698416640154246, 0.000464609284017925, 0.000464316642535767, 0.00046874002226338085, 0.0004773400666713279, 0.0004893359104416461, 0.0005786159750129638, 0.0005791367835994432, 0.0005818442731906348, 0.0005863371731300582, 0.00059207448993015, 0.0005984546742396901, 0.000641787219892942, 0.0006401776803410808, 0.0006385725367328288, 0.000636972777197764, 0.000635375701814711, 0.0006337820627693169, 0.0005487140751592179, 0.0005319644818824187, 0.0005161918071059368, 0.0005025256339528106, 0.0004920262066576697, 0.00048553100147374906, 0.0004013003425484829, 0.0003889132600589651, 0.00038165587387095634, 0.00037987274099959834, 0.00038357844510295003, 0.0003924495171763187, 0.0003952934693596255, 0.00038309189699337054, 0.00037594445452460157, 0.00037419047732156763, 0.0003778412101969053, 0.00038658016059422984, 0.00038938213607320193, 0.0003773633275929722, 0.00037032280691140507, 0.0003685960431389912, 0.0003721919706709542, 0.00038080001887008663, 0.0003835598733046286, 0.0003717217343754964, 0.00036478653835292363, 0.00036308473530044516, 0.0003666272238807, 0.00037510689048136925, 0.00037782575219424963, 0.0003661657519080652, 0.00035933419225298024, 0.0003576577259025715, 0.0003611470806130779, 0.000369499756307734, 0.0003721777576921603, 0.00036069095522295314, 0.000353961528302138, 0.00035231013265257793, 0.0003557473166351244, 0.0003639751026816018, 0.00036661306309215824, 0.0003552980176013687, 0.0003486692157839144, 0.00034704250398687186, 0.0003504283009390097, 0.0003585330703888001, 0.00036113158833850356, 0.0003499857184454669, 0.00034345602718310886, 0.00034185363486582965, 0.00034518880017531117, 0.0003531724041159201, 0.00035573148138134947, 0.0003447521529851283, 0.00033831998926237006, 0.00033674146851758735, 0.0003400267225361908, 0.00034789091830700336, 0.0003504117320971556, 0.00033959658799376236, 0.00033326170776981634, 0.00033170705365281883, 0.0003349434625292691, 0.0003426903120336, 0.0003451741218485349, 0.00033452177946569073, 0.00032828077455371307, 0.0003267492982672593, 0.0003299371726426248, 0.0003375680297734718, 0.00034001504357972223, 0.0003295218300489733, 0.0003233731324081557, 0.00032186459041771975, 0.0003250048046774534, 0.0003325215713019247, 0.00033493198419098924, 0.00032459478813229303, 0.00031853998012598694, 0.0003170551039954894, 0.0003201486142694332, 0.0003275531895228223, 0.0003299272454098112, 0.00031974476429352805, 0.0003137805540902594, 0.0003123178051092079, 0.00031536491356431995, 0.0003226585361626455, 0.0003249967886425065, 0.00031496621937443514, 0.00030909001182388707, 0.0003076481426349531, 0.00031064969943939147, 0.0003178342615011154, 0.00035289597184839927, 0.0003489662655096204, 0.0003487467167146985, 0.0003520702526398356, 0.0003585300120640955, 0.0003675402265295169, 0.0003699802345915604, 0.0003586333277418863, 0.0003496824721864744, 0.00034369991491112195, 0.0003410994200956363, 0.00034207861624580005, 0.00034241898384590463, 0.00033860535628904564, 0.00033839181830486176, 0.0003416162871285877, 0.0003478840149246931, 0.00035662664014179946, 0.0003589942326862605, 0.0003479842742799555, 0.00033929939953569743, 0.0003334948267736948, 0.0003309720423223528, 0.0003319227341900266, 0.00030141631354130283, 0.0002921135167579525, 0.0002866636546834389, 0.000285326411639808, 0.00028811017228536073, 0.0002337823899369873, 0.00022483926162442103, 0.00014462137429127608, 0.00011939725586174177, 0.00010124233299024787, 0.00009159826689097983, 0.000031275527384355684, 0.00002189097710325605, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.000532491968464166, 0.004117791020825656, 0.016124177265165907, 0.04362967963665354, 0.09560949013272046, 0.17864465016285547, 0.3051965734236831, 0.47443760902826615, 0.6875562771723338])
  }, 60000)
})

describe('Test of Curve fidelity with random noisy data', () => {
  /**
   * Perfect values from Impulse_Theoretical_09 (velocity) and Impulse_Theoretical_01 (acceleration) of CurveMetrics.test.ts
   */
  test('Noisy_CurveFidelity_01: Test with the Pyramid', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.randomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.54342013165297) // Theoretical value: 116.5297625875102, error: 0.012%
    testCurvePeak(curveMetrics, 131.9596193347916) // Theoretical value: 131.9138794662544, error: 0.035%
    testCurvePeakPosition(curveMetrics, 0.9240506329113924) // Theoretical value: 0.9113924050632911, error: 1.39%
    testCurve(curveMetrics, [97.48802711773453, 97.41094708132297, 97.35723172683322, 97.32485007280087, 97.33185094299682, 97.3778645563485, 97.47283281624932, 97.61579598098172, 97.80213843186439, 98.03243166037616, 98.29863617375648, 98.59875338882406, 98.9341462571955, 99.30103678727906, 99.69808485591372, 100.12347574315493, 100.58425042841895, 101.09006795107211, 101.63357716577593, 102.21321591661825, 102.82002947299424, 103.4499829223011, 104.10245002601027, 104.7779002311147, 105.48409558428835, 106.22728891667282, 107.0051883729991, 107.82266642822685, 108.66559451416879, 109.52911387534641, 110.41606837431902, 111.31574797729536, 112.22498068405173, 113.14499724784343, 114.08340404544981, 115.03316701642802, 115.98823282500246, 116.93470899706426, 117.8626828647541, 118.76253924035245, 119.61828410391945, 120.43119323304643, 121.20531855350589, 121.93745654061865, 122.63012479013412, 123.29180529888447, 123.92586895978752, 124.54004132981561, 125.13568166879918, 125.70848473962923, 126.25900469367019, 126.79240808985071, 127.30775739784451, 127.79887876115458, 128.26430584078759, 128.69799046837772, 129.097114893018, 129.45868638662466, 129.78204374365453, 130.07065470807058, 130.33057658800277, 130.569550902555, 130.78611401374957, 130.99037399774107, 131.17832480324765, 131.35002679428788, 131.50218248595542, 131.6332776277646, 131.73952254252862, 131.82500811731884, 131.88803128052106, 131.92784019041935, 131.95186644646586, 131.9596193347916, 131.94677716355721, 131.90992605231463, 131.84537814842568, 131.74924678357232, 131.62336605957404, 131.47344232604698])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 70) // Theoretical value: 70, error: 0%
    testCurveAverage(curveMetrics, 53.49820117958966) // Theoretical value: 54.120747544999226, error: -1.15%
    testCurvePeak(curveMetrics, 98.7129928662346) // Theoretical value: 107.7679295288802, error: -8.40%
    testCurvePeakPosition(curveMetrics, 0.463768115942029) // Theoretical value: 0.463768115942029, error: 0%
    testCurve(curveMetrics, [2.029513763740096, 5.1557938756723605, 8.496341270169772, 11.982132253441739, 15.409504846501504, 18.7802286226698, 22.090327988880276, 25.499982595076833, 29.106849588504986, 32.83236537642929, 36.51650335557961, 40.0658532337173, 43.38838157590877, 46.64888849444738, 49.84116929064656, 53.03811566394834, 56.35685239577361, 59.84716247946187, 63.499696968307774, 67.04108227635002, 70.42108013691781, 73.69056038080228, 76.84918228213931, 79.92313524266761, 82.89968984676824, 85.83365577206396, 88.7912335784565, 91.6032395733007, 94.08084808914582, 96.10320327048656, 97.53857298741207, 98.39651643821462, 98.7129928662346, 98.4604891046286, 97.7357732056756, 96.49761981732753, 94.85905757696372, 92.78806133969569, 90.23832660352595, 87.31442232611349, 84.25057579498458, 81.117353243515, 78.15841040829507, 75.4767256154997, 72.85872314345802, 70.28948310855475, 67.72775503765179, 65.15970691212347, 62.364914570488125, 59.323191200338734, 56.14873818985028, 52.97486779641691, 49.72508438805908, 46.43630444526828, 43.03606624082987, 39.61955003326108, 36.42917621943809, 33.431616704600486, 30.442071680567217, 27.516284639169562, 24.707856887014252, 22.064866370023317, 19.53396338524353, 17.0054066835039, 14.481149939024686, 11.98790413860427, 9.498411511313709, 6.985467823880316, 4.3151107850706865, 1.4429393214593724])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.246265512482962) // Theoretical value: 6.280222863144983, error: -0.54%
    testCurvePeak(curveMetrics, 11.470089606283056) // Theoretical value: 12.37638836469647, error: -7.32%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.4430379746835443, error: 2.86%
    testCurve(curveMetrics, [0.6771308277748569, 0.8471719605952781, 1.0659246327263205, 1.339670254522163, 1.6527744056486489, 1.9882381838382925, 2.339386145034455, 2.685812590125119, 3.027591263622539, 3.3643434722390424, 3.7119208359672884, 4.080058428860583, 4.460931720395681, 4.838440536289388, 5.2032107635905716, 5.545994873571336, 5.883467981310269, 6.215255037885202, 6.548489610404469, 6.894872320331075, 7.259180565037833, 7.640390217859577, 8.011131432593762, 8.366397737400801, 8.711488852302418, 9.046545690314566, 9.374150754598032, 9.69317533562123, 10.008760726363954, 10.327421337583422, 10.632310034119035, 10.904254225062028, 11.131079055818036, 11.299637809914527, 11.411102735851006, 11.468891599571844, 11.470089606283056, 11.423997025678773, 11.326200969707779, 11.18772920502963, 11.00489866266891, 10.773083956308948, 10.502845221339538, 10.217513254087189, 9.924203690150378, 9.647537729970267, 9.397908987091625, 9.154156803950094, 8.914819722097542, 8.67563074700844, 8.435212666156884, 8.171649386448816, 7.882884993377651, 7.580155003483249, 7.276750273923236, 6.964818188233107, 6.647956882150011, 6.318810032446513, 5.9868748154328095, 5.676516854724424, 5.384582229601046, 5.092809667630131, 4.8067295522413085, 4.532021603551135, 4.273370506603636, 4.0254356520529955, 3.7771258734302062, 3.5285867598531495, 3.282370286362347, 3.0358754589988965, 2.7863239551523566, 2.5202813278490783, 2.2335376761066357, 1.9515755548282365, 1.6713184339059635, 1.4034794199189018, 1.1409675854881722, 0.8939394485648549, 0.6718139946236756, 0.47024737938070826])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_10 (velocity) and Impulse_Theoretical_02 (acceleration) of CurveMetrics.test.ts
   */
  test('Noisy_CurveFidelity_02: Test with the Parabola', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.randomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.36651969752317) // Theoretical value: 116.35273976235646, error: 0.012%
    testCurvePeak(curveMetrics, 131.8055442048787) // Theoretical value: 131.73077482640673, error: 0.057%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9367088607594937, error: 1.35%
    testCurve(curveMetrics, [97.4880332820009, 97.43633916371076, 97.42017052754939, 97.4382592593447, 97.5084934066931, 97.63263139555727, 97.81746900297188, 98.05631907957228, 98.3468152144718, 98.6826033748842, 99.0558064086313, 99.46299471132306, 99.90433162050255, 100.3766659390563, 100.8752215832489, 101.39264457541162, 101.93662681362082, 102.51578737797433, 103.11965190697777, 103.74438643253285, 104.38458137608552, 105.03604744828925, 105.69295990481612, 106.35472863940902, 107.02920838039319, 107.72582476414715, 108.43894809823729, 109.16394629684379, 109.89523446037339, 110.62315690376994, 111.34671858818524, 112.0594604168532, 112.76207724146946, 113.45586442384763, 114.15044104961657, 114.84838171271429, 115.55295508979691, 116.26435987104446, 116.97240179589994, 117.67209969291685, 118.3548533635709, 119.02253297176424, 119.67680216298368, 120.31537297020066, 120.937155316148, 121.54728363293071, 122.14073794548557, 122.72771409168644, 123.3103951282688, 123.88599437890474, 124.44791536013338, 125.00450928763172, 125.55320214516473, 126.08878403170957, 126.60741371837679, 127.10186301724076, 127.56561393576249, 128.0000511193747, 128.39944878169706, 128.7665098662115, 129.1073604822365, 129.43036547194026, 129.731437420591, 130.02319299701435, 130.2978308383711, 130.55559966863245, 130.79425835542247, 131.00854229981235, 131.19499881605674, 131.35850760828015, 131.49483357601585, 131.60616976815018, 131.69571440980172, 131.7615710469628, 131.79829937222317, 131.8055442048787, 131.7771603986869, 131.7105704001018, 131.60563779803715, 131.46918041264274])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 49.90020850293365) // Theoretical value: 51.50207425225561, error: -3.11%
    testCurvePeak(curveMetrics, 76.14610976145164) // Theoretical value: 77.28766178403413, error: -1.48%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [0.6021300377774136, 3.598778839334029, 7.187892360455428, 11.133551667342001, 15.272086729480803, 19.477031393848772, 23.514201196282112, 27.382034299077315, 30.966693758122208, 34.5485411626297, 38.163065484887326, 41.76886313179026, 45.15744248396214, 48.21971484169257, 50.91406808833575, 53.3903969863661, 55.66133139232681, 57.844360635063886, 60.00747523830354, 62.19135871388969, 64.37829269320129, 66.31064230195214, 67.97169605558837, 69.42098781029782, 70.61864176495656, 71.65930311592743, 72.53372737143744, 73.31283072000312, 74.12038753819546, 74.85138045958217, 75.42537373995184, 75.80210960488938, 76.01473508407652, 76.12678692264596, 76.14610976145164, 76.0511159314362, 75.93651626046025, 75.72020407999277, 75.42994064376448, 75.04269346643775, 74.38797952721347, 73.47321300715187, 72.45054042356934, 71.40836827341106, 70.34798926396051, 69.41936609322624, 68.48258343015024, 67.50085077267497, 66.46723684135046, 65.3457100625618, 63.88029313028117, 62.07038390131554, 60.04941272422201, 57.9131769851737, 55.62481571887005, 53.16165129853361, 50.54547963131424, 47.7739035960725, 45.09802832302115, 42.51836515412895, 39.863916435286, 37.152484553120416, 34.484068036108646, 31.89640755706034, 29.306895692174223, 26.6457705975784, 23.904246462369407, 21.11358821141297, 18.22816787875681, 15.26244696066164, 12.007065718161293, 8.497287611587703, 4.979243456052923, 1.4799981213394091])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.2102967211008835) // Theoretical value: 6.272912834316466, error: -1.00%
    testCurvePeak(curveMetrics, 9.223134728495213) // Theoretical value: 9.328511855350165, error: -1.13%
    testCurvePeakPosition(curveMetrics, 0.46835443037974683) // Theoretical value: 0.45569620253164556, error: 2.78%
    testCurve(curveMetrics, [0.9544082059702672, 1.1993944740994171, 1.498980997769447, 1.8586741784427074, 2.255277504056432, 2.6724514388754947, 3.0977010521671664, 3.507435197944048, 3.9014509749662554, 4.268213631742614, 4.635611061007981, 5.007123901389006, 5.3786215315139225, 5.729168884612914, 6.047741104361515, 6.330003291154392, 6.591155089304295, 6.8326831756982935, 7.066103691154371, 7.298137775922673, 7.532731726606821, 7.768013464462336, 7.978051286468329, 8.161159887981384, 8.323502653975407, 8.461337840544713, 8.58400403286756, 8.69046298642131, 8.787672322959576, 8.887768835061884, 8.980211933080685, 9.056774031077808, 9.113438576383926, 9.153553732631266, 9.183738600008235, 9.204849777431207, 9.21481866637961, 9.223134728495213, 9.221296420228951, 9.211940268417687, 9.192512249214833, 9.145992098801832, 9.07316250880615, 8.989180969928615, 8.90285812006714, 8.814465601022341, 8.738862420539194, 8.662336195851488, 8.581266058192515, 8.494873538759409, 8.399351940925321, 8.269322909485062, 8.104646481833841, 7.9185182724937775, 7.720405838396216, 7.506392596378087, 7.274000374887025, 7.025443226158653, 6.760295602913311, 6.503766574287578, 6.2560885750557755, 6.000398107726182, 5.7383457911664, 5.4803303671594, 5.229883782685235, 4.97874144257962, 4.719846713351119, 4.452151339122519, 4.178672476553247, 3.894992846966673, 3.602423704619971, 3.2800747312881446, 2.9315748689631373, 2.581500443234818, 2.2323874564437958, 1.8911182571550305, 1.5546170060546722, 1.2375787018434719, 0.9498498054580227, 0.6867087580639479])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_11 (velocity) and Impulse_Theoretical_03 (acceleration) of CurveMetrics.test.ts
   */
  test('Noisy_CurveFidelity_03: Test with the dromedaryLeft', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.randomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.23578684937846) // Theoretical value: 116.2211317670387, error: 0.013%
    testCurvePeak(curveMetrics, 131.6722675666226) // Theoretical value: 131.57781622570928, error: 0.072%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.49504519212753, 97.45545999062337, 97.45902017937473, 97.50495651331711, 97.61198818594927, 97.78314511205264, 98.02516605205078, 98.32872432708254, 98.69025990274326, 99.09979538207855, 99.5496621827858, 100.03568616420517, 100.55848736645817, 101.11271009820041, 101.69018701568677, 102.28433468167339, 102.90076109150095, 103.54814909273796, 104.21645433042852, 104.89835662506931, 105.59307993822836, 106.29451860195604, 106.99247422868211, 107.68595644387221, 108.3858838875305, 109.09992805748595, 109.82213118356401, 110.54615978142351, 111.26492200518891, 111.96818886475165, 112.65537790283673, 113.31729789534916, 113.95875490379302, 114.58429500407209, 115.19860098055938, 115.80382785191517, 116.40411325049149, 116.99704684572839, 117.57460445096552, 118.12788459098414, 118.64761279626947, 119.13396069912352, 119.5903457407569, 120.01224723723436, 120.40536737334816, 120.78061757423933, 121.14128414754737, 121.50025943683295, 121.86647545776054, 122.2412909647943, 122.637323054781, 123.05787185953585, 123.50693348284943, 123.97962211899693, 124.46740499269583, 124.95741014071262, 125.44186787720241, 125.91776442780707, 126.37545300172411, 126.81404058199877, 127.2348393072304, 127.64629284372785, 128.0494832768543, 128.45129013841517, 128.8468273230265, 129.23244093183575, 129.59940425945922, 129.94194054580026, 130.2556953341532, 130.54156079827064, 130.80048600564652, 131.02970100761348, 131.2333763303874, 131.4061586818968, 131.54131133450807, 131.6305347944385, 131.6722675666226, 131.66241139082558, 131.59842568051846, 131.4899512773119])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.04624851145636) // Theoretical value: 49.84393337387397, error: -3.61%
    testCurvePeak(curveMetrics, 72.17047229075924) // Theoretical value: 73.8347843312229, error: -2.25%
    testCurvePeakPosition(curveMetrics, 0.3333333333333333) // Theoretical value: 0.32432432432432434, error: 2.78%
    testCurve(curveMetrics, [2.6917779672371354, 6.2462040535368555, 10.44766498912128, 15.031848257324771, 19.794253239182726, 24.59915957174217, 29.192714254179446, 33.54059822479625, 37.51385571414187, 41.39951757341209, 45.238182608049705, 48.97098301713555, 52.403978180659124, 55.40925287310589, 57.94236246419055, 60.1829891430588, 62.17491571312185, 64.00633211981145, 65.75975034819099, 67.433113041562, 68.97661446496848, 70.22563463749313, 71.15434997227028, 71.80312435208346, 72.11076334745974, 72.17047229075924, 72.01080056549735, 71.67880086800307, 71.2901500000544, 70.78835755476864, 70.12055973940284, 69.26631676759388, 68.20119156021394, 66.89551774043423, 65.41348101944644, 63.763149644192, 62.10842181603493, 60.30994136873057, 58.416622011580905, 56.50096142342025, 54.44607304257337, 52.30559599433981, 50.309221407710034, 48.62843457075513, 47.40401135170818, 46.84125657351382, 46.76756318111766, 47.208889780165755, 48.077485479310624, 49.19292048490196, 50.32044882685378, 51.23044907206357, 51.98757570133357, 52.66190101437173, 53.11487433006489, 53.26994907459445, 53.0776411203468, 52.44988928876021, 51.68050864591249, 50.71241672573797, 49.40897086510543, 47.93116385659355, 46.258645952437824, 44.51686810355495, 42.57643680153543, 40.3469686153891, 37.79973550363502, 35.00192870567713, 31.97328192472871, 28.664106224560843, 24.849466570897057, 20.561502009009676, 16.06815085820298, 11.449575735541003, 6.8954532727050255, 2.3408417070049476])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.183906340284489) // Theoretical value: 6.269968990381786, error: -1.37%
    testCurvePeak(curveMetrics, 8.674556119415728) // Theoretical value: 8.85566398113113, error: -2.05%
    testCurvePeakPosition(curveMetrics, 0.34177215189873417) // Theoretical value: 0.34177215189873417, error: 0%
    testCurve(curveMetrics, [1.1147402320645523, 1.4090155256363157, 1.7648968385668324, 2.1865376583616514, 2.647920140032068, 3.1286495753232155, 3.6153067687827933, 4.08227329912075, 4.52604296335955, 4.933485094119356, 5.3331624296060385, 5.729051767171636, 6.115288053335112, 6.472341719534552, 6.787221675714918, 7.055327084679863, 7.294789739566337, 7.510217932516744, 7.710202696840176, 7.902829272128659, 8.08787872760709, 8.26021617632199, 8.403104692651572, 8.513931992592134, 8.59702024076824, 8.646447961178207, 8.671395248429494, 8.674556119415728, 8.660452139996774, 8.640384976888694, 8.608676349031253, 8.559776691348155, 8.491759367329356, 8.402293776060953, 8.28853259487889, 8.156955731597778, 8.008482438663567, 7.85944911777274, 7.695676672735452, 7.521802631046915, 7.34481026784221, 7.152991591287993, 6.9518022633715155, 6.764094326090891, 6.607187736643225, 6.495482254266374, 6.449619597046302, 6.452693887759011, 6.507564347397067, 6.605488878623707, 6.728780073466467, 6.854043361837061, 6.958419495672388, 7.048244243502149, 7.130285012538585, 7.190292180132776, 7.220370325016611, 7.215473084261443, 7.166490037220546, 7.102798896491472, 7.018719739018259, 6.900827877744964, 6.7652691733713555, 6.610216270392732, 6.4480753301966995, 6.265778961009207, 6.054005616403514, 5.809694555991413, 5.539429487340011, 5.245207201362292, 4.922077885459974, 4.547433423754711, 4.1246173688380114, 3.680277789520253, 3.222222463712714, 2.769172192735017, 2.3145740163727457, 1.880292628083395, 1.4760340670303889, 1.1035552011774148])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_12 (velocity) and Impulse_Theoretical_04 (acceleration) of CurveMetrics.test.ts
   */
  test('Noisy_CurveFidelity_04: Test with the dromedaryRight', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.randomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.19271930133834) // Theoretical value: 116.175936813199, error: 0.014%
    testCurvePeak(curveMetrics, 131.7372362021671) // Theoretical value: 131.6560112556578, error: 0.062%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9493670886075949, error: 0%
    testCurve(curveMetrics, [97.49243038192215, 97.49174357253384, 97.54721170538683, 97.65786592267594, 97.84407489584422, 98.10321424714735, 98.43402612335478, 98.83312004010435, 99.2808477228154, 99.77201119324232, 100.29820293715125, 100.85555616575328, 101.43864022336913, 102.03474711620618, 102.63694274309898, 103.24054708956601, 103.85044125302272, 104.46269793789207, 105.06579341186051, 105.65656031086843, 106.22607964994944, 106.76928670921723, 107.28170633953874, 107.76371841058489, 108.22362807360304, 108.67290119590109, 109.1198542330427, 109.57637863218775, 110.0387384625019, 110.50912478863677, 110.98730875589149, 111.48186923732709, 111.9911845843447, 112.51946076527776, 113.07233788575786, 113.64702145593333, 114.24559057604222, 114.86458873535389, 115.49882930243706, 116.14356092039822, 116.78416814570716, 117.42251543640248, 118.05739918826788, 118.68857854249472, 119.31035511004353, 119.92969787541892, 120.54096263306815, 121.15015421108274, 121.76051993707364, 122.36793224096812, 122.96857568414725, 123.57232916917388, 124.17142948361658, 124.76362296715536, 125.34224354034541, 125.89934731387643, 126.42727104299803, 126.92875686109551, 127.39631232066876, 127.83266461677738, 128.24141127690808, 128.63150203668687, 128.99991783435297, 129.35968868233377, 129.7008107851077, 130.02369548086702, 130.32454944244864, 130.5985112049649, 130.84172401020035, 131.0581470343662, 131.2444953196764, 131.40256826714761, 131.53310857213404, 131.63689011878137, 131.70453594712225, 131.7372362021671, 131.72898910272815, 131.67691966316377, 131.5802949211404, 131.44786817664658])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.265804657531724) // Theoretical value: 49.9324676067311, error: -3.34%
    testCurvePeak(curveMetrics, 70.30034351681697) // Theoretical value: 71.76142805053536, error: -2.04%
    testCurvePeakPosition(curveMetrics, 0.5866666666666667) // Theoretical value: 0.581081081081081, error: 0.96%
    testCurve(curveMetrics, [3.1579792763382724, 6.8170042546659, 11.071256936062126, 15.901432272571924, 20.978528338750692, 26.119827433217708, 31.128034418718055, 35.77697412586391, 39.907404212154056, 43.461933884681955, 46.67049707208428, 49.5177575736608, 52.05616054748584, 54.12707646272199, 55.549464821184635, 56.244402924123314, 56.46006849342758, 56.23239251397721, 55.733110999099566, 55.04513653846972, 54.26445564532504, 53.457842736541224, 52.582783952016044, 51.79220487489428, 51.13243686962073, 50.650297087542704, 50.48579184213492, 50.6727955971374, 51.28197955711815, 52.35824445442467, 53.789579359755514, 55.44006931256499, 57.2221655166116, 59.056911992821526, 60.865248523297836, 62.58815130029491, 64.18548026165081, 65.69032893994138, 67.03416439130741, 68.2359658636664, 69.26334099599448, 69.91272210460959, 70.18817593274825, 70.29767380437363, 70.30034351681697, 70.20731477234236, 70.1750442210512, 70.05976786131278, 69.8425932269666, 69.50866774052625, 69.04655623677937, 68.22176661192714, 66.99148757121841, 65.52739801340083, 63.8801397627044, 62.02100384506722, 59.91403645237733, 57.60646718378517, 55.087858877519054, 52.58701273952952, 50.11599439170174, 47.51212421823911, 44.805535797506046, 42.08228195317791, 39.36338958621444, 36.573683103551566, 33.68433785287709, 30.663580004796074, 27.546598734092463, 24.297638104917173, 20.89364099182204, 17.151335921718267, 13.124063795842392, 9.028432519403315, 4.967241222547692, 1.0085631250265221])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.186313547966545) // Theoretical value: 6.262577660549046, error: -1.22%
    testCurvePeak(curveMetrics, 8.774048958389919) // Theoretical value: 8.904776297068125, error: -1.47%
    testCurvePeakPosition(curveMetrics, 0.5949367088607594) // Theoretical value: 0.569620253164557, error: 4.44%
    testCurve(curveMetrics, [1.4565460859073358, 1.8227984181823946, 2.24994716525345, 2.736039428911383, 3.2486247128184775, 3.769361319891511, 4.278483900326333, 4.753288975265349, 5.177387848480092, 5.5449269224749855, 5.87873557654161, 6.177198338923406, 6.445445275280976, 6.667297191875259, 6.824466731998197, 6.908940424655008, 6.945683111096288, 6.938195793442314, 6.903379727803612, 6.849450178856865, 6.7857827887920585, 6.718923196510572, 6.644490262312557, 6.5777903031431375, 6.523666217391672, 6.4870960782890945, 6.482308840135043, 6.513007259941938, 6.586170018155581, 6.7063517245518245, 6.8623367079240545, 7.040752061264227, 7.23279639932826, 7.430685203331226, 7.626664791403885, 7.814760460063741, 7.991020210065258, 8.158671719642696, 8.310720187299987, 8.448939967516392, 8.569683834628316, 8.652625297564551, 8.698136300137955, 8.727026328745021, 8.74504923841526, 8.753515462062355, 8.767921955578903, 8.774048958389919, 8.77009930756634, 8.75446556919157, 8.725889200899898, 8.661187550533041, 8.55584522792966, 8.426977809692136, 8.279451087307505, 8.110145629286764, 7.915221329047487, 7.699478301494018, 7.461633181021632, 7.224661206145932, 6.989871052899971, 6.741246617126372, 6.481705571198238, 6.220260517781755, 5.9587026368571845, 5.689515106332836, 5.409689704871178, 5.115888740471951, 4.811508248793225, 4.4930881912995195, 4.158212915363904, 3.7885896515164963, 3.389578048692273, 2.982882416879944, 2.578494578573683, 2.1832645272310307, 1.7955116431943732, 1.4310977705320043, 1.0982846297155273, 0.7954969673060222])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_13 (velocity) and Impulse_Theoretical_05 (acceleration) of CurveMetrics.test.ts
   */
  test('Noisy_CurveFidelity_05: Test with the camel', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.randomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 115.96753929903487) // Theoretical value: 115.95126256624819, error: 0.014%
    testCurvePeak(curveMetrics, 131.6193577972713) // Theoretical value: 131.523677276151, error: 0.073%
    testCurvePeakPosition(curveMetrics, 0.9746835443037974) // Theoretical value: 0.9746835443037974, error: 0%
    testCurve(curveMetrics, [97.48746486956404, 97.51219267904821, 97.60845695236262, 97.77558112435723, 98.036466991302, 98.38992623673448, 98.83781293127592, 99.3691197895078, 99.96005695219515, 100.60444421247655, 101.29003365858387, 102.01455098310817, 102.7690075563981, 103.54216837600353, 104.32329218411382, 105.10526032027923, 105.89328981958613, 106.68562738769685, 107.47229520368285, 108.24548686778456, 108.99971956340579, 109.72721539979551, 110.41934074384494, 111.07570020658682, 111.70804000869305, 112.32120683742573, 112.90736027426163, 113.45597379557807, 113.95142703912197, 114.37710709252627, 114.72498402577662, 114.98934308891637, 115.17002124554361, 115.26905519399897, 115.30164732069001, 115.2822437737551, 115.24250668291876, 115.20411664259917, 115.17832675487179, 115.18631594017056, 115.24664459611674, 115.3627092941044, 115.54512356782966, 115.79535771182208, 116.11151280916678, 116.49057788328048, 116.91809908017933, 117.38963332039992, 117.89569625627098, 118.43106975859143, 118.9936955949209, 119.59133425635974, 120.22339126007415, 120.87829129406424, 121.54438756090826, 122.213407448282, 122.87583423212777, 123.52898156232902, 124.16326606705593, 124.77291662358311, 125.36255968128825, 125.93816679093487, 126.50236090777031, 127.05952595572865, 127.60524555775226, 128.13347203236623, 128.63801825222498, 129.10785343231316, 129.54269684895485, 129.94074154388147, 130.30304004052383, 130.62812197992923, 130.92145382923277, 131.17165229689897, 131.37365570250978, 131.51604642426528, 131.5996915453299, 131.6193577972713, 131.57609107586123, 131.47727532374262])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 78) // Theoretical value: 77, error: 1.30%
    testCurveAverage(curveMetrics, 46.43697849469369) // Theoretical value: 48.77198966975029, error: -4.79%
    testCurvePeak(curveMetrics, 75.00268763694655) // Theoretical value: 79.53987275969335, error: -5.70%
    testCurvePeakPosition(curveMetrics, 0.2077922077922078) // Theoretical value: 0.21052631578947367, error: -1.30%
    testCurve(curveMetrics, [6.494803165149387, 11.177641463156093, 16.5903449715701, 22.71375133502788, 29.16227393949015, 35.68706632981059, 42.068020555829506, 48.019383523078616, 53.32703279828224, 57.91926829900769, 62.02273716566675, 65.68835075863439, 68.92012428279762, 71.61606119497947, 73.52760580390883, 74.56412788843535, 75.00268763694655, 74.91261616277421, 74.39405536052, 73.51120409674903, 72.26391030071174, 70.6926408823881, 68.64622000847754, 66.14963081361644, 62.9756552247978, 59.01681946758262, 54.464504512176006, 49.44535852033681, 44.04169926219358, 38.4856535120045, 32.86582693956684, 27.33585247471366, 22.072542073792892, 17.305669128105507, 13.332735841930072, 10.404672774118676, 8.897284076037177, 8.97232086178738, 10.485723299516021, 13.164977058339018, 16.78742766787024, 21.021526244134, 25.687608773182863, 30.642081183252028, 35.76635014114472, 40.871185707832716, 45.88682091164258, 50.6441727888027, 55.028708791570466, 58.99071664449979, 62.390849605556205, 65.26478477074932, 67.54085973331703, 69.27390752861018, 70.56985920007493, 71.45872852982232, 71.8641437299276, 71.78996819948938, 71.20981366520766, 70.33278703788665, 69.13275222733901, 67.55885417544464, 65.702838028516, 63.58292182795125, 61.26239236716842, 58.666711741686356, 55.68577765064705, 52.36258594241421, 48.72260546212133, 44.83689246260641, 40.57518478856091, 35.72553101034585, 30.32788068256503, 24.683500520844284, 18.900707072082245, 13.184100800174265, 7.577857239260089, 2.2340739678003025])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.146421884752948) // Theoretical value: 6.257457779907478, error: -1.77%
    testCurvePeak(curveMetrics, 9.017080608129278) // Theoretical value: 9.328341998646504, error: -3.34%
    testCurvePeakPosition(curveMetrics, 0.7215189873417721) // Theoretical value: 0.7215189873417721, error: 0%
    testCurve(curveMetrics, [1.7904467816965388, 2.2597774541675895, 2.803842776941167, 3.4207136813679293, 4.072340194610535, 4.733802339203586, 5.38313484025802, 5.991501769499759, 6.536930652522743, 7.012120471347912, 7.439485676878059, 7.824087155412513, 8.16612545015041, 8.455127796282296, 8.665955263929714, 8.789360691704065, 8.853210848029429, 8.864404328849908, 8.832710453341118, 8.764349532809502, 8.659155427596202, 8.520963771753571, 8.334399083664048, 8.101934012004783, 7.8011219877563445, 7.4213245854129735, 6.98147813746393, 6.493962116364644, 5.966574536430297, 5.422076316322359, 4.869094424734037, 4.322830335792794, 3.8009625256997017, 3.326536763343203, 2.9297478056706088, 2.636111860913052, 2.484123140944629, 2.4905728306332566, 2.6413515175122892, 2.9097656428130643, 3.274040949758607, 3.701085696372826, 4.1732144444825305, 4.6761029961978835, 5.197839465761119, 5.719412769262135, 6.2334508450624115, 6.722918238008965, 7.176096843652278, 7.587874740370934, 7.944255842903913, 8.249045173357114, 8.495067238061663, 8.687490701189661, 8.836590310657925, 8.945133190711884, 9.005195306915564, 9.017080608129278, 8.977857712223972, 8.908276805679483, 8.80585003058882, 8.665658767318867, 8.49696051253664, 8.301707922519023, 8.0860979473975, 7.842478886254323, 7.559631849404119, 7.241510348556691, 6.890643347742929, 6.514076278850896, 6.09879226631573, 5.623519557134104, 5.092420129969599, 4.535285747007823, 3.9627915486992817, 3.3950506771231392, 2.836506374869817, 2.3022147771552235, 1.8087008860153733, 1.3523080641873062])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_14 (velocity) and Impulse_Theoretical_06 (acceleration) of CurveMetrics.test.ts
   */
  test('Noisy_CurveFidelity_06: Test with the alps', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.randomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.33430875060817) // Theoretical value: 116.31901112356518, error: 0.013%
    testCurvePeak(curveMetrics, 131.71694214537132) // Theoretical value: 131.63400356610939, error: 0.063%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.49750682999905, 97.47037800644691, 97.48835724800499, 97.55237810190565, 97.67769648959039, 97.86496733459063, 98.11478329277949, 98.41976930693825, 98.77060555363849, 99.15910164514682, 99.57893120466304, 100.02560790963878, 100.49381885617888, 100.96962780534574, 101.44771384732695, 101.92133091100027, 102.39302826220023, 102.87158327785, 103.35448595690781, 103.84184187519895, 104.33190336518408, 104.83106462165745, 105.35204111047238, 105.90374040592263, 106.49458463956483, 107.13291222484969, 107.81679356217614, 108.54447684224442, 109.29966706110338, 110.07078100901299, 110.85854901478228, 111.64651419079667, 112.42959896635637, 113.20910120077758, 113.9951519980317, 114.78730775738632, 115.58625676893678, 116.386346994262, 117.17973726005755, 117.96105175912578, 118.71812693847369, 119.45005602786318, 120.157960623583, 120.83920596417022, 121.49066690029906, 122.10897851345027, 122.6943370134502, 123.25540053729418, 123.78877423143587, 124.28936664606863, 124.75911523860111, 125.20422967664604, 125.63360768842688, 126.04469680634702, 126.43987854658252, 126.82064259399073, 127.18454000373805, 127.5321997092899, 127.86691935844868, 128.18993315317582, 128.50278035672625, 128.80914446747215, 129.11177201286034, 129.4142053058634, 129.71446647937836, 130.00698427891254, 130.28444438978343, 130.5416235043773, 130.77394812621827, 130.98534312161587, 131.1731104130978, 131.33563385084116, 131.47436418058533, 131.58762324847066, 131.66799294882978, 131.71291873949957, 131.71694214537132, 131.6758155007761, 131.58967475236716, 131.4661815862205])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.37030164657777) // Theoretical value: 49.924977130234495, error: -3.11%
    testCurvePeak(curveMetrics, 84.42287102411319) // Theoretical value: 87.16166291612296, error: -3.14%
    testCurvePeakPosition(curveMetrics, 0.4666666666666667) // Theoretical value: 0.4594594594594595, error: 1.57%
    testCurve(curveMetrics, [0.3980226928237653, 3.353386386735036, 6.837944533634127, 10.83979331137476, 15.080860393239664, 19.37400842285694, 23.606366247280523, 27.48028322924711, 30.96861287210466, 33.9516841153086, 36.66900518171155, 39.11254230793248, 41.35286857414405, 43.25448201480368, 44.74083075423144, 45.86394395107965, 46.940071547903436, 48.03899088722217, 49.26307826592232, 50.83699610171752, 52.86887585398922, 55.36123338739356, 58.054091697872, 60.89977992132241, 63.8332386877389, 66.7320841122056, 69.60689194100415, 72.34004341406869, 74.87712540753137, 77.30087304138033, 79.50384715460586, 81.3182325798055, 82.65698322740776, 83.56049774907667, 84.13954219909594, 84.42287102411319, 84.3691566078607, 84.0750648658004, 83.47406391823182, 82.61111856080842, 81.4228604838493, 79.79032220692056, 77.73422397870448, 75.34131125226246, 72.71962858327508, 70.03200380731504, 67.3904082904161, 64.66622916235434, 62.00682133708499, 59.47786191859865, 57.04646252659791, 54.65255146122876, 52.21302410890344, 49.86323380795851, 47.79556004852267, 46.00713128765358, 44.412143817271435, 42.87747477936688, 41.37632311908407, 40.171428944394954, 39.05855562298692, 37.83089300477568, 36.510667558966915, 35.061466911692875, 33.59641314560044, 32.00996462492741, 30.153217314735087, 28.021175297988453, 25.69259822805011, 23.106132169558975, 20.332873763437018, 17.079769067157763, 13.447848578490477, 9.624651175015057, 5.751623487923183, 1.898683124256513])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.206056332661867) // Theoretical value: 6.271969304280637, error: -1.05%
    testCurvePeak(curveMetrics, 10.048378103798585) // Theoretical value: 10.318798349535713, error: -2.62%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [1.1803939913972108, 1.475591264991502, 1.8248161091907007, 2.226899389211252, 2.65436575462255, 3.088503666844937, 3.51803702964612, 3.913008073161942, 4.270490637120034, 4.578322328277787, 4.860337272556284, 5.115633071941494, 5.351154597887515, 5.5530076674250575, 5.713402502302931, 5.837383003335129, 5.956666904054746, 6.078454934998141, 6.21293507217155, 6.382600165883195, 6.598231981649803, 6.860244161897771, 7.142937723822813, 7.441775361535307, 7.750472058278486, 8.05700819953292, 8.362414313271795, 8.654893558693153, 8.928594699788043, 9.191508504655285, 9.432908581803327, 9.635565134414653, 9.790627965844878, 9.902173488344989, 9.981564502470237, 10.031670814815593, 10.048378103798585, 10.041208673533529, 10.003282841442005, 9.938945579314096, 9.841500383492955, 9.698999405879428, 9.513535833658748, 9.293704239838801, 9.050215697406859, 8.799256701883346, 8.552026608263812, 8.295893460127095, 8.045496823455155, 7.80724848431878, 7.5779025062107035, 7.351621848197829, 7.120348087136115, 6.897548022515096, 6.702545687670904, 6.53509445121872, 6.386526665988478, 6.243531563090947, 6.10352347760589, 5.99283754230337, 5.891074413998706, 5.77764396373228, 5.654854726027235, 5.519171015356601, 5.381854743059178, 5.232166906958755, 5.05497189816064, 4.849602988244934, 4.623796736031446, 4.371530822623144, 4.099833906466106, 3.7793171580101017, 3.420136547236102, 3.0410093478144136, 2.655857898302879, 2.271598305437819, 1.8883972232529416, 1.5211228275829582, 1.1827909159790537, 0.8720070924836261])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_15 (velocity) and Impulse_Theoretical_07 (acceleration) of CurveMetrics.test.ts
   */
  test('Noisy_CurveFidelity_07: Test with the artificialStroke', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.randomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 118.09309479468574) // Theoretical value: 118.08210601480499, error: 0.0093%
    testCurvePeak(curveMetrics, 132.08819347514014) // Theoretical value: 132.00975548138237, error: 0.059%
    testCurvePeakPosition(curveMetrics, 0.9012345679012346) // Theoretical value: 0.9012345679012346, error: 0%
    testCurve(curveMetrics, [97.49927153112908, 97.42610966280489, 97.39757132500864, 97.42114873847183, 97.51156769879925, 97.67334952907305, 97.90002698742104, 98.18828425901526, 98.52823296337328, 98.91443496323654, 99.34621960718721, 99.81856374360922, 100.32418619973419, 100.85591996670405, 101.42047499534294, 102.03027606122811, 102.6747501062926, 103.34894547911193, 104.04369145063276, 104.75394110148397, 105.4772679522398, 106.21179560724238, 106.96339234122308, 107.7398612110967, 108.53699571193397, 109.35239775778246, 110.17654232020266, 110.99967357229161, 111.82343334236396, 112.63965586133179, 113.44706220063335, 114.24878874147817, 115.0569207250561, 115.87136788441148, 116.69425147093978, 117.51782457462252, 118.33363935524096, 119.13430517578888, 119.90719807770984, 120.65075474553248, 121.36538556735786, 122.04717155436322, 122.696379806658, 123.31689568390794, 123.90728914343208, 124.48104293696582, 125.04044227673734, 125.58234847946778, 126.10249939408055, 126.61056193391352, 127.10402367209252, 127.57799221859295, 128.0308639943716, 128.45429907230556, 128.8456653714216, 129.2035085123626, 129.52552565612837, 129.81565735913594, 130.0785977573167, 130.32530278356577, 130.5506689198727, 130.76741376238073, 130.9719957362745, 131.16305712125526, 131.33826007367378, 131.4928829591246, 131.62709003039438, 131.74356076961874, 131.84164225397626, 131.9198319649504, 131.9850214280292, 132.03641637958492, 132.07165679350305, 132.08819347514014, 132.08011430241683, 132.04301984781105, 131.97691250044466, 131.88290987501014, 131.76035502250738, 131.6115513784901, 131.44200827041988, 131.26766212639058])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 72) // Theoretical value: 71, error: 1.41%
    testCurveAverage(curveMetrics, 51.93143254503443) // Theoretical value: 53.423596358207, error: -2.79%
    testCurvePeak(curveMetrics, 87.9940351438287) // Theoretical value: 90.6120080005848, error: -2.89%
    testCurvePeakPosition(curveMetrics, 0.43661971830985913) // Theoretical value: 0.4714285714285714, error: -7.38%
    testCurve(curveMetrics, [1.1851542499494823, 5.015998693557428, 9.22428065960377, 13.674586914466564, 18.203487291399796, 22.729191520274306, 27.152937445534416, 31.643661070518032, 36.17830885795517, 40.68192675013098, 44.989931477426445, 48.92269167049521, 52.43245825373258, 55.686217133818694, 58.725613071536, 61.6589788397579, 64.55883269786901, 67.4623556217052, 70.35866871288194, 72.94223236800049, 75.2296640412053, 77.26291635606378, 79.01954709224518, 80.59199232230283, 81.97412173547937, 83.2113124950809, 84.48229209807637, 85.65846656558021, 86.64244665451297, 87.35706505839089, 87.77441944015634, 87.9940351438287, 87.9633918187188, 87.6241279432258, 87.1018687768809, 86.27993507405776, 85.19699980790182, 83.85196236047642, 82.06658695443735, 79.90428999158416, 77.55743402358391, 75.11302123506937, 72.70949976013702, 70.48954521567147, 68.2895033082303, 66.15866390611944, 63.9761328976782, 61.83874356457403, 59.47401789684416, 56.84844734032516, 54.08611639993132, 51.309571684490535, 48.47977676236467, 45.58105167000727, 42.59130903381057, 39.53157865131395, 36.71105772288377, 34.07302912091145, 31.511514303489992, 28.944350688232973, 26.504310099485963, 24.232914561878307, 22.101246134061515, 19.971691926509294, 17.84206476374978, 15.740492599099293, 13.63569045535485, 11.509610379728542, 9.204087831884477, 6.684416412790853, 4.144265868969376, 1.6030319924787704])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 6.142166465943418) // Theoretical value: 6.190939989990178, error: -0.79%
    testCurvePeak(curveMetrics, 10.415901931289376) // Theoretical value: 10.748237018397049, error: -3.09%
    testCurvePeakPosition(curveMetrics, 0.4074074074074074) // Theoretical value: 0.4444444444444444, error: -8.33%
    testCurve(curveMetrics, [0.9356736447595568, 1.2573908332303194, 1.640191323820571, 2.0619914190952513, 2.5095816572535363, 2.9667129890668553, 3.425054595060674, 3.874652851513974, 4.332197244284795, 4.795263691496411, 5.256346163683863, 5.698863731256553, 6.10467380445466, 6.468835366597938, 6.8082369842674595, 7.127364795645111, 7.436822278737054, 7.743761802664704, 8.051690652674983, 8.359403270518863, 8.63626165667008, 8.883888207060103, 9.106638908180873, 9.302478242421868, 9.480563410976604, 9.640229704938477, 9.7857782838705, 9.934845111204869, 10.074601381458423, 10.195078097936236, 10.288511570927241, 10.352189630044084, 10.39640510702948, 10.415901931289376, 10.404901211617213, 10.375764581291703, 10.316572984512248, 10.230981757557638, 10.118508774014435, 9.961251923590346, 9.765555437145935, 9.550545158702306, 9.324921751117186, 9.102643611125341, 8.897937235410414, 8.694810715490222, 8.498259656870417, 8.296082200442134, 8.097835569449998, 7.876530233963245, 7.628730942309526, 7.366703600314911, 7.102659210191252, 6.8324262872897155, 6.554344921235073, 6.266150043177319, 5.969866530372386, 5.696559458790224, 5.4406912936870615, 5.191991022855611, 4.942071418412915, 4.704618497403857, 4.483675970458943, 4.276304630340449, 4.068653892165487, 3.8603538448947012, 3.654222993658747, 3.447212440468739, 3.2374934432168874, 3.0091848730004935, 2.759029742016825, 2.5063886184100523, 2.2531277211306455, 2.0014934940909876, 1.7443021388732296, 1.4839085883494147, 1.2332631020555715, 0.9880500629063989, 0.7619537258000162, 0.5741667041825957, 0.43126983000106245, 0.32559801890703666])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_16 (velocity) and Impulse_Theoretical_08 (acceleration) of CurveMetrics.test.ts
   */
  test('Noisy_CurveFidelity_08: Test with the cleanSimulatorDrive', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.randomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.36651969752317) // Theoretical value: 116.35273976235646, error: 0.012%
    testCurvePeak(curveMetrics, 131.8055442048787) // Theoretical value: 131.73077482640673, error: 0.057%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9367088607594937, error: 1.35%
    testCurve(curveMetrics, [97.4880332820009, 97.43633916371076, 97.42017052754939, 97.4382592593447, 97.5084934066931, 97.63263139555727, 97.81746900297188, 98.05631907957228, 98.3468152144718, 98.6826033748842, 99.0558064086313, 99.46299471132306, 99.90433162050255, 100.3766659390563, 100.8752215832489, 101.39264457541162, 101.93662681362082, 102.51578737797433, 103.11965190697777, 103.74438643253285, 104.38458137608552, 105.03604744828925, 105.69295990481612, 106.35472863940902, 107.02920838039319, 107.72582476414715, 108.43894809823729, 109.16394629684379, 109.89523446037339, 110.62315690376994, 111.34671858818524, 112.0594604168532, 112.76207724146946, 113.45586442384763, 114.15044104961657, 114.84838171271429, 115.55295508979691, 116.26435987104446, 116.97240179589994, 117.67209969291685, 118.3548533635709, 119.02253297176424, 119.67680216298368, 120.31537297020066, 120.937155316148, 121.54728363293071, 122.14073794548557, 122.72771409168644, 123.3103951282688, 123.88599437890474, 124.44791536013338, 125.00450928763172, 125.55320214516473, 126.08878403170957, 126.60741371837679, 127.10186301724076, 127.56561393576249, 128.0000511193747, 128.39944878169706, 128.7665098662115, 129.1073604822365, 129.43036547194026, 129.731437420591, 130.02319299701435, 130.2978308383711, 130.55559966863245, 130.79425835542247, 131.00854229981235, 131.19499881605674, 131.35850760828015, 131.49483357601585, 131.60616976815018, 131.69571440980172, 131.7615710469628, 131.79829937222317, 131.8055442048787, 131.7771603986869, 131.7105704001018, 131.60563779803715, 131.46918041264274])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 49.90020850293365) // Theoretical value: 51.50207425225561, error: -3.11%
    testCurvePeak(curveMetrics, 76.14610976145164) // Theoretical value: 77.28766178403413, error: -1.48%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [0.6021300377774136, 3.598778839334029, 7.187892360455428, 11.133551667342001, 15.272086729480803, 19.477031393848772, 23.514201196282112, 27.382034299077315, 30.966693758122208, 34.5485411626297, 38.163065484887326, 41.76886313179026, 45.15744248396214, 48.21971484169257, 50.91406808833575, 53.3903969863661, 55.66133139232681, 57.844360635063886, 60.00747523830354, 62.19135871388969, 64.37829269320129, 66.31064230195214, 67.97169605558837, 69.42098781029782, 70.61864176495656, 71.65930311592743, 72.53372737143744, 73.31283072000312, 74.12038753819546, 74.85138045958217, 75.42537373995184, 75.80210960488938, 76.01473508407652, 76.12678692264596, 76.14610976145164, 76.0511159314362, 75.93651626046025, 75.72020407999277, 75.42994064376448, 75.04269346643775, 74.38797952721347, 73.47321300715187, 72.45054042356934, 71.40836827341106, 70.34798926396051, 69.41936609322624, 68.48258343015024, 67.50085077267497, 66.46723684135046, 65.3457100625618, 63.88029313028117, 62.07038390131554, 60.04941272422201, 57.9131769851737, 55.62481571887005, 53.16165129853361, 50.54547963131424, 47.7739035960725, 45.09802832302115, 42.51836515412895, 39.863916435286, 37.152484553120416, 34.484068036108646, 31.89640755706034, 29.306895692174223, 26.6457705975784, 23.904246462369407, 21.11358821141297, 18.22816787875681, 15.26244696066164, 12.007065718161293, 8.497287611587703, 4.979243456052923, 1.4799981213394091])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.2102967211008835) // Theoretical value: 6.272912834316466, error: -1.00%
    testCurvePeak(curveMetrics, 9.223134728495213) // Theoretical value: 9.328511855350165, error: -1.13%
    testCurvePeakPosition(curveMetrics, 0.46835443037974683) // Theoretical value: 0.45569620253164556, error: 2.78%
    testCurve(curveMetrics, [0.9544082059702672, 1.1993944740994171, 1.498980997769447, 1.8586741784427074, 2.255277504056432, 2.6724514388754947, 3.0977010521671664, 3.507435197944048, 3.9014509749662554, 4.268213631742614, 4.635611061007981, 5.007123901389006, 5.3786215315139225, 5.729168884612914, 6.047741104361515, 6.330003291154392, 6.591155089304295, 6.8326831756982935, 7.066103691154371, 7.298137775922673, 7.532731726606821, 7.768013464462336, 7.978051286468329, 8.161159887981384, 8.323502653975407, 8.461337840544713, 8.58400403286756, 8.69046298642131, 8.787672322959576, 8.887768835061884, 8.980211933080685, 9.056774031077808, 9.113438576383926, 9.153553732631266, 9.183738600008235, 9.204849777431207, 9.21481866637961, 9.223134728495213, 9.221296420228951, 9.211940268417687, 9.192512249214833, 9.145992098801832, 9.07316250880615, 8.989180969928615, 8.90285812006714, 8.814465601022341, 8.738862420539194, 8.662336195851488, 8.581266058192515, 8.494873538759409, 8.399351940925321, 8.269322909485062, 8.104646481833841, 7.9185182724937775, 7.720405838396216, 7.506392596378087, 7.274000374887025, 7.025443226158653, 6.760295602913311, 6.503766574287578, 6.2560885750557755, 6.000398107726182, 5.7383457911664, 5.4803303671594, 5.229883782685235, 4.97874144257962, 4.719846713351119, 4.452151339122519, 4.178672476553247, 3.894992846966673, 3.602423704619971, 3.2800747312881446, 2.9315748689631373, 2.581500443234818, 2.2323874564437958, 1.8911182571550305, 1.5546170060546722, 1.2375787018434719, 0.9498498054580227, 0.6867087580639479])
  }, 60000)

  /**
   * Perfect values from the impulse stream of BasicCurves.ts, as CurveMetrics.test.ts has no tests at the impulses of a recovery
   */
  test('Noisy_CurveFidelity_09: Test with the cleanSimulatorRecovery', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.randomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 2 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 237) // Theoretical value: 237, error: 0%
    testCurveAverage(curveMetrics, 113.51838081669754) // Theoretical value: 113.5225495386313, error: -0.0037%
    testCurvePeak(curveMetrics, 131.4099233618711) // Theoretical value: 131.16432426900144, error: 0.19%
    testCurvePeakPosition(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurve(curveMetrics, [131.4099233618711, 131.2607748572651, 131.08668575112162, 130.8893134452908, 130.6765302564818, 130.45668812653255, 130.2284911187097, 130.00269372558927, 129.78501732181292, 129.57740399114553, 129.38802987192196, 129.21842670807763, 129.06775036475733, 128.93127951053228, 128.80368244822654, 128.67646607161933, 128.54625791858805, 128.4062769312921, 128.25001861676228, 128.08368905917933, 127.90806799348712, 127.72492121850385, 127.54525000083933, 127.37431897139132, 127.21031103591716, 127.05779298608103, 126.91125885311874, 126.76965894301007, 126.62873030370478, 126.4812535238373, 126.32888560240715, 126.17105813728485, 126.00064318595307, 125.82309190912373, 125.6459973531685, 125.47154536561209, 125.29705293613644, 125.13216889191663, 124.97206513860225, 124.81906368485107, 124.67241224441987, 124.52775478041718, 124.38991373873831, 124.2506908071517, 124.104587708051, 123.95532908090267, 123.80098895436663, 123.64040790463018, 123.47601213789574, 123.31134729956962, 123.14734712669994, 122.98797425228184, 122.83508083614898, 122.68478112606974, 122.53632530527946, 122.38322363218875, 122.22767678496615, 122.07272693778062, 121.92020226422503, 121.7763637010285, 121.64384997751198, 121.5191578535377, 121.39544280113823, 121.26757823386225, 121.13187685145992, 120.98348617073256, 120.81861409371915, 120.63753295822639, 120.44808871928963, 120.2555225829293, 120.07208570417511, 119.90298680953315, 119.75184108121006, 119.61393601471097, 119.48515576529189, 119.36243150181753, 119.24453393744274, 119.12469558768272, 118.9983749840748, 118.86065599932927, 118.71423479677517, 118.56295121603807, 118.4079482884189, 118.25167767041007, 118.09394734324479, 117.93633502744592, 117.77828489478418, 117.6228179942033, 117.4712579887876, 117.31845087217661, 117.1635367836944, 117.00742805158879, 116.85068713769644, 116.69357101793173, 116.53381471557108, 116.37504464386028, 116.21832097909466, 116.06579415452931, 115.91664682545183, 115.77327391197674, 115.63157512782493, 115.49083591846598, 115.35059123850284, 115.21200526579608, 115.0765441505139, 114.94546750704426, 114.81701534017144, 114.69362470012094, 114.5739133493328, 114.45283399596644, 114.32699343797674, 114.1980095295142, 114.05593699611451, 113.89839595568452, 113.72078166082663, 113.53329829552835, 113.33943870570518, 113.14294020520927, 112.95174101623613, 112.77102188188553, 112.60441603073586, 112.45609725436987, 112.33014051593948, 112.22325970800884, 112.13412569039588, 112.04927390135343, 111.96030768837035, 111.86532094299127, 111.75194272029111, 111.6193940632545, 111.47211156231945, 111.31305340958646, 111.14948166312296, 110.98822243769222, 110.83509476270584, 110.69582372395705, 110.57097662297868, 110.45244501296976, 110.33787295424445, 110.22155112306075, 110.0955955914884, 109.96365530096789, 109.82687830607651, 109.68793493017655, 109.54827319652844, 109.40652078269271, 109.2662242750395, 109.1236915638254, 108.97824085426424, 108.82929004395396, 108.68027485418737, 108.53067901612525, 108.3838889410393, 108.24057104002051, 108.09899766209348, 107.95803938957938, 107.8171450400008, 107.67881209749453, 107.54471903746258, 107.41152302007751, 107.28334924347587, 107.1615824071303, 107.04551649572105, 106.93346675899231, 106.8238550179846, 106.70661449915096, 106.57601239839055, 106.42988086313945, 106.26708143905742, 106.09794170245475, 105.92599977741966, 105.76104516654623, 105.60771858391506, 105.47467497268492, 105.35830480253873, 105.25819023501623, 105.16513129604928, 105.0721823107551, 104.97363848523898, 104.86652041295679, 104.74524329124279, 104.61123048287932, 104.46471145594649, 104.30856678271658, 104.14980530499454, 103.99402877159076, 103.84024542463165, 103.69435344666161, 103.55079599442811, 103.41285331978199, 103.28071319393577, 103.15350791097262, 103.02771870121425, 102.90421499026198, 102.78394556036353, 102.66532453762484, 102.54887677586576, 102.43292684089859, 102.31290432553988, 102.18428481349993, 102.04600805286303, 101.89941293913154, 101.74533324854401, 101.5884611113293, 101.4331162312894, 101.28561488701496, 101.14948344559612, 101.03046545474386, 100.92661122433786, 100.83338432382665, 100.74585956004199, 100.65582663208865, 100.5592919456948, 100.45283576931888, 100.3374741090774, 100.21541037395262, 100.09060629771984, 99.9624292425945, 99.82987929054684, 99.69502155962148, 99.5560255369842, 99.4129208331612, 99.26167562872223, 99.10508003038105, 98.94639874901671, 98.79289408593999, 98.64657698907327, 98.5165399772834, 98.40280963375545, 98.3016576122589, 98.20762585471954, 98.11726512900577, 98.0198382351935, 97.91367571288124, 97.79424161447521, 97.67647136234143, 97.5686870133457])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurveAverage(curveMetrics, undefined) // Theoretical value: undefined
    testCurvePeak(curveMetrics, undefined) // Theoretical value: undefined
    testCurvePeakPosition(curveMetrics, undefined) // Theoretical value: undefined
    testCurve(curveMetrics, [])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 237) // Theoretical value: 0
    testCurveAverage(curveMetrics, 0.04995874655538541) // Theoretical value: undefined
    testCurvePeak(curveMetrics, 0.7517119288980478) // Theoretical value: undefined
    testCurvePeakPosition(curveMetrics, 1) // Theoretical value: undefined
    testCurve(curveMetrics, [0.5756193487028987, 0.32397470937642203, 0.097145003221764, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.017746522590357694, 0.06738730120666059, 0.09687342377375185, 0.10017941190032875, 0.08889192123398337, 0.0500322936029336, 0.00598898183271368, 0, 0, 0, 0.00017096225250057273, 0.0232978831413162, 0.03030758063605954, 0.03431055580640985, 0.03138075609796043, 0.03003858380315272, 0.026898380725593807, 0.019511532612488613, 0.004677101078551793, 0, 0, 0, 0, 0, 0, 0.0002957971053290098, 0.0353884713203263, 0.05494629305195442, 0.05905641349159563, 0.048764349696447606, 0.042651018792363216, 0.033095850690302075, 0.022092678050584347, 0.02349964323243503, 0.01922842623348764, 0.007188616815271942, 0, 0, 0, 0, 0, 0.012873638529449893, 0.03770567778437561, 0.05895991575145687, 0.08753560468390753, 0.10107839682029818, 0.1063131476442356, 0.10202541126180953, 0.0851949652081152, 0.05503357974006318, 0.026029701969007668, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.03509337142435842, 0.08634407657492216, 0.11943673796763377, 0.1303555407271375, 0.12462841708063466, 0.11402435183877002, 0.08508587284127689, 0.045088912402158066, 0.007034261409328391, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.013520684825539808, 0.034660381938452334, 0.05310028349143958, 0.08303424067112108, 0.10867816440906486, 0.1274403703231899, 0.1416656538658425, 0.13944900303830443, 0.12346625776893738, 0.10377596287944124, 0.06760681037663119, 0.011615266540067282, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.016280593907761043, 0.10294969228852313, 0.17315194103594522, 0.21039835012968933, 0.22180939906520636, 0.20733685407458635, 0.17793374943224105, 0.1481137483912529, 0.1144829711430142, 0.08099915976241046, 0.05266905266316435, 0.03343741553333546, 0.02356784151622504, 0.020536660416667907, 0.02816234008648144, 0.05188470607423867, 0.07484487754157643, 0.09190229765357638, 0.10407398520100286, 0.09862617595725687, 0.08276235800012244, 0.06311165420073883, 0.037433095337435995, 0.00891533017056112, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.013316023253688192, 0.04601200870184452, 0.07763532076404456, 0.09866321267349165, 0.11383220197415311, 0.10986965082024702, 0.09526659661712555, 0.07192234789293317, 0.04416126270372067, 0.013885631412858812, 0, 0, 0, 0, 0, 0, 0, 0.01816971713848825, 0.05565318992437973, 0.08268036367814702, 0.10568220486946878, 0.11326934851725823, 0.09927124462053571, 0.06869485040820655, 0.028645725409533807, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.00972844158005759, 0.021955592836497395, 0.01785316481790722, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.03638548653058171, 0.07595617548554867, 0.11754786848514209, 0.14291652164782076, 0.16201783134000136, 0.16381958260717067, 0.1522059112790879, 0.12872957796763052, 0.09912311946739871, 0.05906059673148634, 0.013014404373589583, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.030999882663401923, 0.07594122183728991, 0.12526983341700615, 0.17648526021545197, 0.24539827336877262, 0.3282477964294268, 0.4428757490697135, 0.5824690877512504, 0.7517119288980478])
  }, 60000)
})

describe('Test of Curve fidelity with systematic noisy data', () => {
  /**
   * Perfect values from Impulse_Theoretical_09 (velocity) and Impulse_Theoretical_01 (acceleration) of CurveMetrics.test.ts
   */
  test('Biased_CurveFidelity_01: Test with the Pyramid', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.systematicNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.53344851406409) // Theoretical value: 116.5297625875102, error: 0.0032%
    testCurvePeak(curveMetrics, 131.9908287203959) // Theoretical value: 131.9138794662544, error: 0.058%
    testCurvePeakPosition(curveMetrics, 0.9240506329113924) // Theoretical value: 0.9113924050632911, error: 1.39%
    testCurve(curveMetrics, [97.38940204351628, 97.30606871510068, 97.26346793298633, 97.26703680859387, 97.3043826705929, 97.37279304056617, 97.47440288554512, 97.61749610965194, 97.80396998760182, 98.03229377929841, 98.29681337046463, 98.5956036771612, 98.92880995425384, 99.29775792547531, 99.70377695356564, 100.1405509961503, 100.60894357124732, 101.1100993304417, 101.64645586242176, 102.22142174793049, 102.82708698138259, 103.45557616769895, 104.11079717288305, 104.79758235764325, 105.51537888423934, 106.26355119634388, 107.04165970484394, 107.84190162189225, 108.66664066584246, 109.51915936547141, 110.39861210632057, 111.30514020048224, 112.22516935484634, 113.155134741506, 114.09685788027207, 115.04742916751877, 115.99729332829259, 116.9355220936327, 117.84653759880348, 118.72564045012746, 119.57300469408699, 120.39308013111724, 121.18523564645534, 121.94331405074149, 122.65250272818196, 123.31646572096793, 123.95733500372796, 124.58118630597039, 125.18904226799452, 125.77148990525836, 126.30319783311074, 126.79166361734093, 127.26062073136063, 127.72318130176382, 128.17868708054783, 128.6122737235615, 128.993885467503, 129.329635958023, 129.64855558974762, 129.96418764416939, 130.27832121646995, 130.5710431472516, 130.80989158718938, 131.00178433732412, 131.1789668101348, 131.35572454917457, 131.53134951974735, 131.6886141502246, 131.7923843967531, 131.84951704257833, 131.89131863211466, 131.9319427034553, 131.97001180824475, 131.9908287203959, 131.95639455450987, 131.87180599056222, 131.7736312232871, 131.6714032187783, 131.57426575792314, 131.46391795476828])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 71) // Theoretical value: 70, error: 1.43%
    testCurveAverage(curveMetrics, 53.13159546712881) // Theoretical value: 54.120747544999226, error: -1.83%
    testCurvePeak(curveMetrics, 98.42108899700605) // Theoretical value: 107.7679295288802, error: -8.67%
    testCurvePeakPosition(curveMetrics, 0.4714285714285714) // Theoretical value: 0.463768115942029, error: 1.65%
    testCurve(curveMetrics, [0.29975992209205293, 3.2475418441530572, 6.323251965538347, 9.506654040914363, 12.751962572984146, 16.115059761763895, 19.579264500939427, 23.124132054525624, 26.672271921016705, 30.152265039373837, 33.59221782882322, 37.02225369176827, 40.42402647905501, 43.894675724219276, 47.3954525309861, 50.841004976563354, 54.22851547545007, 57.50585230287977, 60.78332421334641, 64.10724050528985, 67.46393548905202, 70.78419551336141, 74.05220457252358, 77.22993275891837, 80.29942455866122, 83.20452883952107, 86.0424874050001, 88.77992168731626, 91.3266684469106, 93.62996970564328, 95.56218407105257, 97.04353255532648, 97.98808589211396, 98.42108899700605, 98.2734636781701, 97.5643077573616, 96.49773860232213, 95.08113220175662, 93.17142766438366, 90.8059495523083, 88.04816465197788, 85.03206536794872, 82.01590286365766, 79.0926535920909, 76.17759488689545, 73.18891302962743, 70.0883393866978, 66.94080205078149, 63.90454974517368, 61.01496533111877, 58.19753283440258, 55.325766935701814, 52.360079802293946, 49.33275169344313, 46.40182323863991, 43.55603311498142, 40.78392936200784, 37.97073343038371, 35.07506774287384, 32.10062523693016, 29.16363039027044, 26.3074985368641, 23.50130964190245, 20.73537402972261, 17.93569700178084, 15.046280070673529, 12.092070090507388, 9.199715852222242, 6.387133284545768, 3.6455449140307534, 0.9318227556040283])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.286033473451005) // Theoretical value: 6.280222863144983, error: 0.093%
    testCurvePeak(curveMetrics, 11.454045956706123) // Theoretical value: 12.37638836469647, error: -7.45%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.4430379746835443, error: 2.86%
    testCurve(curveMetrics, [0.7079478738277101, 0.9135190374808272, 1.1667940058426602, 1.4619504017987266, 1.7707021604254143, 2.090961065526956, 2.418195534502014, 2.758196144227476, 3.109341991418942, 3.469556325538507, 3.830965671309867, 4.186382267425749, 4.538630402776891, 4.890765335330508, 5.240991977039775, 5.598892834993432, 5.960619709080813, 6.317667364423505, 6.669825145698571, 7.011972016894213, 7.354970405800389, 7.703273460926955, 8.055621366233044, 8.405220169210722, 8.750488298003637, 9.08761877688656, 9.414819335798999, 9.72628380281299, 10.031820582887724, 10.328189445836633, 10.606359690315672, 10.861071101146427, 11.079198334305794, 11.252667522889006, 11.372933757106916, 11.442451586209321, 11.454045956706123, 11.409320942125975, 11.32825959174846, 11.211448274753433, 11.044551370402514, 10.831414425898993, 10.578355950541372, 10.298592185974575, 10.017518787168623, 9.744526287567282, 9.47177156860339, 9.191236313692915, 8.899112945921756, 8.60160922218389, 8.313786168846113, 8.039394617780223, 7.771686104071744, 7.498395318344095, 7.215537107678362, 6.925880932669124, 6.644307933531509, 6.36986657093823, 6.1023038464708135, 5.830549552007084, 5.550517059982729, 5.261950765809885, 4.975459568707185, 4.695597859093729, 4.420280501399754, 4.1489866337922585, 3.874286951020289, 3.59003059220879, 3.297599678277453, 3.0098850198229, 2.729670304338618, 2.4565251917900097, 2.186088848314378, 1.9101860631886636, 1.6313225844541444, 1.374212895344121, 1.1402736346011606, 0.9357450707823667, 0.743222525442438, 0.5704992501495103])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_10 (velocity) and Impulse_Theoretical_02 (acceleration) of CurveMetrics.test.ts
   */
  test('Biased_CurveFidelity_02: Test with the Parabola', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.systematicNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.35803568360453) // Theoretical value: 116.35273976235646, error: 0.0046%
    testCurvePeak(curveMetrics, 131.80546678113848) // Theoretical value: 131.73077482640673, error: 0.057%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.39482669554366, 97.34008612673105, 97.33544599101643, 97.38900140069985, 97.48733436838982, 97.63064555261357, 97.82041542730951, 98.06091756194452, 98.34804011689019, 98.67756207097571, 99.04944986071436, 99.45512322069254, 99.89612062186043, 100.36941644899917, 100.8735655537094, 101.40235574079895, 101.95595329750495, 102.53223946400703, 103.12906730247312, 103.74786498059899, 104.38667659943388, 105.03885979657048, 105.70476834434061, 106.38122573366945, 107.06902337050025, 107.76635289764522, 108.47139867471816, 109.17896317095529, 109.88934186683804, 110.60345973404947, 111.32158789873858, 112.0423121703783, 112.75903973747108, 113.46781743546808, 114.17236584975365, 114.87918481000554, 115.58851463576889, 116.29480141830584, 116.98561146895509, 117.65998068520275, 118.32700223270751, 118.99555126038388, 119.66393541980386, 120.32429075285035, 120.95741867937096, 121.5627064025789, 122.15855278186922, 122.758367141966, 123.35822867762022, 123.94567660543294, 124.49922132423148, 125.01319880879066, 125.51729922116778, 126.02371095828772, 126.53037669955063, 127.02174391016734, 127.46879599964683, 127.87322247481842, 128.26429903845616, 128.65874538572257, 129.05120888367762, 129.4263325954062, 129.7557502739431, 130.03517557117067, 130.30020905807947, 130.56226133453825, 130.81922299536865, 131.0561316493018, 131.24370111336617, 131.38144109792088, 131.5005020445765, 131.61147074177597, 131.70990713092732, 131.78532366790515, 131.80546678113848, 131.76800209955374, 131.70647488904936, 131.63238223451953, 131.55585558479248, 131.4569730636805])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.36676930078144) // Theoretical value: 51.50207425225561, error: -2.20%
    testCurvePeak(curveMetrics, 76.57211717287879) // Theoretical value: 77.28766178403413, error: -0.93%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [1.3183474134197048, 4.630274655482658, 8.408009806110973, 12.28367477216884, 16.220489495254213, 20.207936443242033, 24.218793957031505, 28.1413647387295, 31.951463916066455, 35.623789460368286, 39.162031754438864, 42.548380641633024, 45.768267304956616, 48.760743816572116, 51.58973258188593, 54.29382803225572, 56.839088664425255, 59.19832894848277, 61.38927356522, 63.374556410639634, 65.21794677265935, 66.95368203807445, 68.5214142630577, 69.91584207263003, 71.13470367242087, 72.21815824468317, 73.15809033180338, 73.98125033948625, 74.68070895317747, 75.22778594538931, 75.61513376038945, 75.98025354385429, 76.30284441141501, 76.52890764387435, 76.57211717287879, 76.4327511000516, 76.13869759911837, 75.84057932499701, 75.5983658902219, 75.23836687040539, 74.65400201003735, 73.86310540522796, 72.9070962705162, 71.93413266367821, 71.01561493422174, 70.00029112337849, 68.81118510725231, 67.43087583100187, 65.87514951401491, 64.25294132173511, 62.67190879671654, 61.02456821186306, 59.28514349340117, 57.34948081266003, 55.25348887302834, 53.107252038609786, 50.91831972329859, 48.71065108754132, 46.44834641577055, 44.025787792858736, 41.44109021353586, 38.75746040019193, 36.004306564891664, 33.23393282470755, 30.42301325720561, 27.513829743773893, 24.45623937390669, 21.20057505630237, 17.916773439367844, 14.591691284673802, 11.275264444760541, 7.958136074681083, 4.5364361382512, 1.106861685790552])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.258679050062521) // Theoretical value: 6.272912834316466, error: -0.23%
    testCurvePeak(curveMetrics, 9.256414873791444) // Theoretical value: 9.328511855350165, error: -0.77%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [0.9943237857947892, 1.2705463029055313, 1.6019616717806087, 1.9813661125565734, 2.3716228803500945, 2.769058174111061, 3.1726586409374193, 3.579806462759408, 3.979232347196155, 4.368424934714059, 4.744860766657126, 5.108715514113124, 5.458253197818362, 5.791953726022019, 6.103692197699304, 6.399727063724371, 6.683935095756163, 6.952876440580493, 7.203786041063769, 7.438482586476162, 7.6531864628174615, 7.854122508007222, 8.044733159311912, 8.218902963185634, 8.376126761283311, 8.516136935455332, 8.642910879774217, 8.7555037775774, 8.856602432976713, 8.94553924994493, 9.019452516624618, 9.07757073857452, 9.133480462359689, 9.185039700066783, 9.226941205446488, 9.25072103968035, 9.256414873791444, 9.24666036674379, 9.23618370145513, 9.230952865273638, 9.213832031340282, 9.174402787448484, 9.11440239235841, 9.03774941521676, 8.958712511225185, 8.884408523488299, 8.80022510347777, 8.698848474245475, 8.578420262949086, 8.440149490055049, 8.294292261269058, 8.15144138875605, 8.001718607773956, 7.842909280709346, 7.664525891269154, 7.469688187854706, 7.268521179249552, 7.061818199499399, 6.8528674783448835, 6.638588641136828, 6.408244277453354, 6.161167428658555, 5.902795718441083, 5.635928096275434, 5.366904819105475, 5.093746240133495, 4.810607892339144, 4.51199823192843, 4.192018311604073, 3.867656636473018, 3.538576971230399, 3.2101111414179018, 2.881181331483764, 2.541057085464313, 2.1983947064870186, 1.869321234322872, 1.5638350227716287, 1.2851278946671938, 1.0218931476769362, 0.7837691660327559])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_11 (velocity) and Impulse_Theoretical_03 (acceleration) of CurveMetrics.test.ts
   */
  test('Biased_CurveFidelity_03: Test with the dromedaryLeft', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.systematicNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.22518595893447) // Theoretical value: 116.2211317670387, error: 0.0035%
    testCurvePeak(curveMetrics, 131.59191700293815) // Theoretical value: 131.57781622570928, error: 0.011%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.40182309686676, 97.36087862832927, 97.37698619004235, 97.45968510334806, 97.59603420144956, 97.7863860429753, 98.03312965266088, 98.33970887338714, 98.69889993984359, 99.10129821312316, 99.54691878577782, 100.03027894658646, 100.55013816658993, 101.1030350780959, 101.6860383569666, 102.29050520896408, 102.9163800010839, 103.56305401354831, 104.22797949054399, 104.91144193030522, 105.6063842487697, 106.30855762269414, 107.01488659718672, 107.72206839251862, 108.42956124619587, 109.13598566231406, 109.84108145023947, 110.5396197070014, 111.2323275454965, 111.92110163832439, 112.60607036342219, 113.2844531790584, 113.9473974072834, 114.59437733224729, 115.22629758123196, 115.84412945619113, 116.44702963980319, 117.03274017529066, 117.58739397256414, 118.11275625652587, 118.61536318751382, 119.0996542476687, 119.56996026623614, 120.01281978897083, 120.42055646804727, 120.79596137625697, 121.15648433398042, 121.5274715945967, 121.91409825310734, 122.30963421551866, 122.69667337422669, 123.0813876031711, 123.48421507197736, 123.92378824709141, 124.39546891986726, 124.87515168551158, 125.33987910928874, 125.78380588577926, 126.22651710340102, 126.68872392522667, 127.1661844671388, 127.63516856367829, 128.06777402661498, 128.46589489067503, 128.85014930632394, 129.23909733678437, 129.62107033642485, 129.9827788591608, 130.29858950325922, 130.5633391623157, 130.8055277667559, 131.03534958030724, 131.24354800397083, 131.4197854207111, 131.5316805382753, 131.58171498253068, 131.59191700293815, 131.57593730562252, 131.53917008357377, 131.4677655254129])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 77) // Theoretical value: 75, error: 2.67%
    testCurveAverage(curveMetrics, 47.93023192949375) // Theoretical value: 49.84393337387397, error: -3.84%
    testCurvePeak(curveMetrics, 72.58220955231153) // Theoretical value: 73.8347843312229, error: -1.70%
    testCurvePeakPosition(curveMetrics, 0.35526315789473684) // Theoretical value: 0.32432432432432434, error: 9.54%
    testCurve(curveMetrics, [0.21975790720801092, 3.479506668372782, 7.3434039261366495, 11.723530741123929, 16.23136516220731, 20.77849743442817, 25.321711342523763, 29.85550148173537, 34.253090908366936, 38.41873528585197, 42.379663306246634, 46.12356171423097, 49.65750939827638, 52.962938323320905, 55.91860749230732, 58.61311517027743, 61.10859858487183, 63.36234120781634, 65.35431769570617, 67.04735405078826, 68.46595172627876, 69.62744314074632, 70.60449795432518, 71.39403169153806, 71.9748927567966, 72.3278774419252, 72.54027968642939, 72.58220955231153, 72.42526837528048, 72.09598084454679, 71.55901941212508, 70.84477618409026, 70.00283178380073, 69.03703025178919, 67.82219294024674, 66.35814023650866, 64.65349858978452, 62.75772203878716, 60.83800935527257, 58.89078110037138, 56.93044324901178, 54.9204587041584, 52.896883651757776, 51.082690293936864, 49.56994080060571, 48.484472322009786, 47.940480805107455, 47.61652926133188, 47.49316692159687, 47.66229092946773, 48.16630044418315, 49.02275435794938, 50.07527533201179, 51.04953272261219, 51.88946046352101, 52.43221651396725, 52.803396159202755, 53.08644572999629, 52.988009032463616, 52.676586307769476, 52.02854156710588, 50.96452945707595, 49.5408586602934, 47.8474759689161, 45.85971024348639, 43.705036910853345, 41.27734263394044, 38.48222880722595, 35.265579173184996, 31.69817879936079, 27.94951918635773, 24.01140918724191, 19.96127689502553, 15.650475821972195, 11.219453638798205, 6.811460102643898, 2.6119046501223098])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.238399006728871) // Theoretical value: 6.269968990381786, error: -0.50%
    testCurvePeak(curveMetrics, 8.736553291833024) // Theoretical value: 8.85566398113113, error: -1.35%
    testCurvePeakPosition(curveMetrics, 0.35443037974683544) // Theoretical value: 0.34177215189873417, error: 3.70%
    testCurve(curveMetrics, [1.162037477070905, 1.4873800603930496, 1.8745331105047784, 2.3149200318623766, 2.769350183790543, 3.22898730968124, 3.6895691644240207, 4.150636081021602, 4.599339554461629, 5.025885196869327, 5.4330114971240455, 5.81936797354255, 6.185646396889451, 6.529917679848432, 6.839987130146049, 7.124523606502294, 7.389755023663987, 7.631399966714594, 7.847399775551532, 8.034049281485105, 8.19363109389801, 8.327777382060496, 8.443686939972634, 8.540967619940975, 8.61748846407229, 8.671291156653284, 8.711106408164792, 8.733802643617196, 8.736553291833024, 8.72206157941486, 8.686792739582607, 8.633711438463418, 8.567535031009475, 8.488626447514896, 8.38447290998969, 8.255076619986914, 8.101271207936614, 7.927937022286422, 7.7514114898630915, 7.571373997297437, 7.38944181084588, 7.202076393177888, 7.01300502482889, 6.8441541878211565, 6.704508371866437, 6.60673457817221, 6.56276313821223, 6.541154557518624, 6.540116240931414, 6.568653614218762, 6.63050006242178, 6.72759342322779, 6.844886183630634, 6.9554779986361055, 7.05362963216716, 7.122327999101354, 7.173456333985453, 7.215185894785148, 7.218739166989142, 7.2016131914149355, 7.151308858223583, 7.059160955484293, 6.929944218813642, 6.772709452697858, 6.585615610926614, 6.3819955871916125, 6.150865230103727, 5.882358143772905, 5.57024921132208, 5.221451551490789, 4.853817373068086, 4.466843830909632, 4.067987442928095, 3.6420389265526936, 3.2020292826714503, 2.7623710982594725, 2.342318234609835, 1.9424805379507806, 1.5586252250052217, 1.2074599772687424])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_12 (velocity) and Impulse_Theoretical_04 (acceleration) of CurveMetrics.test.ts
   */
  test('Biased_CurveFidelity_04: Test with the dromedaryRight', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.systematicNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.18141670790831) // Theoretical value: 116.175936813199, error: 0.0047%
    testCurvePeak(curveMetrics, 131.70462658924657) // Theoretical value: 131.6560112556578, error: 0.037%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9493670886075949, error: -1.33%
    testCurve(curveMetrics, [97.39482471090214, 97.39221575475918, 97.46147459871614, 97.60829943342452, 97.82163213270204, 98.09594146594374, 98.43559088815613, 98.83054010984765, 99.27874211858239, 99.76786071414386, 100.29639118106581, 100.85262336407442, 101.4317289593331, 102.03194703280775, 102.64152883161944, 103.25381327386458, 103.86752308058618, 104.47533914026349, 105.07667736429647, 105.66430771563478, 106.23534155242942, 106.78413335895613, 107.3066287647041, 107.7980720451074, 108.26104538743232, 108.7068940659193, 109.14367777685754, 109.57892882340542, 110.0202352329033, 110.47450224995765, 110.9540596237818, 111.4581327642394, 111.98303707740524, 112.52858717020666, 113.0940310272548, 113.67852960883351, 114.27909815392712, 114.89514733668119, 115.51303905702684, 116.13241473491729, 116.75461408979214, 117.38850224343383, 118.03288702681488, 118.67910282589071, 119.31119161933441, 119.92785324385903, 120.54148312002297, 121.16470889796994, 121.79389865784742, 122.41982314564581, 123.0143314889533, 123.58007430250615, 124.13716487299723, 124.69995224035722, 125.26516106769611, 125.81804639297968, 126.32916312024184, 126.80216985111241, 127.2628219136505, 127.7254009158471, 128.18393910394457, 128.62512183602536, 129.02193491256406, 129.37167215911893, 129.70358671762514, 130.0305938522239, 130.3481161986121, 130.64108650054652, 130.88548064937476, 131.0793565194822, 131.24907558441015, 131.4060964343345, 131.54611892006196, 131.6548343909144, 131.70462658924657, 131.69574721736672, 131.65600193014637, 131.5967533254175, 131.5281165848774, 131.4321884867499])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.37853578594812) // Theoretical value: 49.9324676067311, error: -3.11%
    testCurvePeak(curveMetrics, 70.41583949073798) // Theoretical value: 71.76142805053536, error: -1.88%
    testCurvePeakPosition(curveMetrics, 0.6133333333333333) // Theoretical value: 0.581081081081081, error: 5.55%
    testCurve(curveMetrics, [3.5841787036118933, 7.561170464666653, 12.127480399841456, 17.14547084570419, 22.200572683253608, 27.156815837630432, 32.043099545795044, 36.69138076266135, 40.84958713200141, 44.44420104358455, 47.62492588152192, 50.372300096130466, 52.68721336339081, 54.50269181878161, 55.781166669594896, 56.55417822124785, 56.9058048381526, 56.85343086340391, 56.32188488628996, 55.42866062216861, 54.40013853156706, 53.29002909085193, 52.16315458358386, 51.16015665644879, 50.417506927112385, 49.99336230952859, 49.88524658077524, 50.132004329966165, 50.77652179410149, 51.81053568463095, 53.20760959559787, 54.856533431656395, 56.651134606295024, 58.55577797286599, 60.48269663290109, 62.23163136703818, 63.71910477672807, 64.98159763226725, 66.25117009731524, 67.48478533437397, 68.58042764621109, 69.34493609107334, 69.83244288660697, 70.04913331312737, 70.21677397392436, 70.4043702827546, 70.41583949073798, 70.16572230064007, 69.65558888072962, 68.92223925149422, 68.03412097899603, 67.15871588536672, 66.10578398424741, 64.90456785366844, 63.447315281903386, 61.77806358259775, 60.00629241936742, 58.10176020691305, 56.10789217261052, 54.00899119096016, 51.69836521889111, 49.19808324353031, 46.49793226523902, 43.638257664764375, 40.71792593266517, 37.70900472872035, 34.581202902403625, 31.28171793199381, 27.656263671724858, 23.977044574743214, 20.23535070904667, 16.414529494304027, 12.545564988171114, 8.577793054220328, 4.638594564126717, 0.8731984985432109])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.202390830514339) // Theoretical value: 6.262577660549046, error: -0.96%
    testCurvePeak(curveMetrics, 8.794686710960914) // Theoretical value: 8.904776297068125, error: -1.24%
    testCurvePeakPosition(curveMetrics, 0.5822784810126582) // Theoretical value: 0.569620253164557, error: 2.22%
    testCurve(curveMetrics, [1.4986537210196813, 1.8966895283665361, 2.35539885195094, 2.8611414184423696, 3.3721670798219003, 3.874745054257403, 4.371883441288496, 4.846538640023946, 5.273445112303846, 5.644965142596828, 5.976062198166096, 6.264519344999063, 6.5103190442489955, 6.706723580916328, 6.849691616943134, 6.942219149156554, 6.992691730076068, 7.002666380819407, 6.964601109950356, 6.890070618212299, 6.801656027996556, 6.70458203497377, 6.605223986809962, 6.517526993740705, 6.455208046736419, 6.424375541005488, 6.424987507911293, 6.461127797067005, 6.537289473051477, 6.652830641788641, 6.8054380321292935, 6.9839675087800925, 7.177700939213539, 7.383074115105358, 7.591289250649838, 7.782285585026841, 7.947633082584057, 8.090974153655367, 8.235166256353143, 8.375892215883454, 8.502978516199834, 8.597341111780606, 8.664370160914666, 8.704442511197728, 8.739300232036978, 8.77580685255497, 8.794686710960914, 8.787751689262084, 8.755056960624584, 8.700017361836231, 8.62865065597021, 8.557787031050564, 8.468971751380428, 8.365558535681323, 8.236665092023348, 8.086254651570048, 7.924387121249257, 7.748131420038846, 7.562609080323308, 7.36668309218018, 7.149490371651726, 6.912827070613892, 6.654827591203452, 6.379433669109206, 6.097441753199004, 5.806455144071892, 5.503297142137177, 5.182206940909394, 4.826979531685884, 4.464792837599724, 4.095599387671382, 3.7180911655676776, 3.3352322860331634, 2.941496785164164, 2.548758800066533, 2.171561602971325, 1.8163491531554765, 1.4893773253455262, 1.178778270124836, 0.8973971200070379])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_13 (velocity) and Impulse_Theoretical_05 (acceleration) of CurveMetrics.test.ts
   */
  test('Biased_CurveFidelity_05: Test with the camel', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.systematicNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 115.95732401350924) // Theoretical value: 115.95126256624819, error: 0.0052%
    testCurvePeak(curveMetrics, 131.52545080299657) // Theoretical value: 131.523677276151, error: 0.0013%
    testCurvePeakPosition(curveMetrics, 0.9746835443037974) // Theoretical value: 0.9746835443037974, error: 0%
    testCurve(curveMetrics, [97.38981650842291, 97.41649950266648, 97.52581502716406, 97.72612220433926, 98.01215137563048, 98.38179523724625, 98.83978729428807, 99.37219715842389, 99.96255139801832, 100.59614350885823, 101.27719776862318, 102.00048474536919, 102.75739197991481, 103.54252935875496, 104.3337810977734, 105.12445414866636, 105.91577789443818, 106.70157723708121, 107.47646673655947, 108.24127851470081, 108.99544229040936, 109.73567186567982, 110.4486452567013, 111.12759888398443, 111.76716247804069, 112.36613458428911, 112.93348691571543, 113.46592823489254, 113.94358614833578, 114.3543512083856, 114.69028380433875, 114.95585071619155, 115.15258140029643, 115.2833741011207, 115.34660846340022, 115.33980061851165, 115.28228284950706, 115.21436895694654, 115.1723541801945, 115.18303061510204, 115.24748332673636, 115.36664100965058, 115.55441549534413, 115.81138443086513, 116.13229031690105, 116.51021514017125, 116.94427154336728, 117.41826380079891, 117.92490455534386, 118.46766816438219, 119.03005235718035, 119.61283087415217, 120.21312610691916, 120.83345999245012, 121.47229910671501, 122.12146674650756, 122.76310902747917, 123.39118930526104, 124.01796938299407, 124.65307233674719, 125.29304117232783, 125.91974937949504, 126.50985025280221, 127.06751589172569, 127.60571290374861, 128.13795605081987, 128.654095933642, 129.14101708459066, 129.57957745034736, 129.96452051285382, 130.317438257723, 130.64198480806783, 130.93345361409408, 131.17955337374627, 131.35428830222975, 131.45775497418066, 131.51024197918446, 131.52545080299657, 131.50785294973866, 131.44639009747937])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 78) // Theoretical value: 77, error: 1.30%
    testCurveAverage(curveMetrics, 46.71214646904991) // Theoretical value: 48.77198966975029, error: -4.22%
    testCurvePeak(curveMetrics, 75.7322356226004) // Theoretical value: 79.53987275969335, error: -4.79%
    testCurvePeakPosition(curveMetrics, 0.22077922077922077) // Theoretical value: 0.21052631578947367, error: 4.87%
    testCurve(curveMetrics, [7.0577154362791985, 12.008712889029264, 17.74946157155826, 24.07262469234195, 30.504152763996153, 36.86651110456195, 43.08070258253095, 48.989408280062385, 54.296047544879535, 58.91354650892218, 63.020451041162126, 66.65174536950457, 69.71686698044456, 72.19186185023146, 73.90384197625161, 74.98263679321882, 75.57176066795402, 75.7322356226004, 75.49954587754522, 74.73010849885972, 73.34820600626317, 71.3303869994053, 68.85139926881932, 65.97596414499144, 62.77121342190586, 59.18957687431598, 54.96596249257868, 49.98814335492373, 44.55408385770098, 38.82650812014966, 32.94999626574275, 27.294303452551382, 22.126096883630552, 17.6295201236986, 13.79445782248557, 11.070681449810161, 9.624018958068747, 9.407966185926357, 10.583306495077066, 13.056749352794546, 16.467625810067943, 20.711034162975043, 25.530930491137944, 30.620436361582648, 35.832875264900416, 41.02373948927438, 46.055685059663745, 50.448145821772734, 54.1658408987593, 57.48618162992722, 60.647620074582775, 63.597280065472205, 66.22989941983599, 68.19296570460499, 69.5758011210655, 70.49308816206656, 71.10232630515289, 71.52310916237424, 71.54031439376877, 71.1504205595366, 70.27302124897707, 68.93405830037705, 67.14244272790421, 65.07867601794915, 62.58131141176013, 59.769185018460234, 56.61350357197024, 53.08642436659743, 49.09517572927559, 44.652558296659606, 39.896518734098386, 34.881827377343676, 29.677877688822438, 24.202202187015654, 18.634487995596697, 13.099215361766886, 7.824881754889941, 2.8302572551340717])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.177549124063615) // Theoretical value: 6.257457779907478, error: -1.28%
    testCurvePeak(curveMetrics, 9.009386579926442) // Theoretical value: 9.328341998646504, error: -3.42%
    testCurvePeakPosition(curveMetrics, 0.7341772151898734) // Theoretical value: 0.7215189873417721, error: 1.75%
    testCurve(curveMetrics, [1.8462207243067832, 2.342440191778244, 2.919649889462405, 3.5572982364700056, 4.207821888052051, 4.853417474514864, 5.4863121055014945, 6.0904546186631086, 6.635790064864077, 7.113271437376931, 7.540893746456509, 7.922054021916318, 8.247496279421494, 8.5147069348904, 8.70584127535511, 8.833729612310815, 8.912768697569692, 8.948908849800647, 8.945559800510656, 8.888364449314514, 8.769722980787002, 8.587195452078285, 8.357913036996345, 8.088159686458274, 7.784494384700635, 7.442104743053687, 7.0346810171683405, 6.550886606531115, 6.019990108523786, 5.457928520268466, 4.8789356490427185, 4.320129264780174, 3.808231608487767, 3.3617459854360474, 2.9796087122706054, 2.7067699800915372, 2.5603650844847485, 2.5368571394363735, 2.6533455442660214, 2.9012327063962156, 3.244446123137238, 3.6725133819692446, 4.1601955129487465, 4.676799352218127, 5.20750865985127, 5.737679289808895, 6.253553707202968, 6.706587743527382, 7.093056893361228, 7.4408408763597205, 7.773350772592213, 8.085323875777137, 8.36614887284961, 8.580620087033829, 8.737642866690207, 8.84846546193764, 8.928331609066792, 8.989030127757617, 9.009386579926442, 8.989336158975078, 8.920729896471483, 8.805618223826473, 8.644177237083378, 8.454586966755596, 8.221071185772551, 7.955934006524673, 7.655977110761732, 7.318000370838397, 6.932110918628567, 6.49941061810024, 6.034369240029909, 5.542575874257242, 5.030822062165591, 4.490458337437631, 3.938642601335033, 3.3878293869861307, 2.8615271662941737, 2.3620459717836875, 1.8849086988071575, 1.449017588443809])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_14 (velocity) and Impulse_Theoretical_06 (acceleration) of CurveMetrics.test.ts
   */
  test('Biased_CurveFidelity_06: Test with the alps', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.systematicNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.3223549154217) // Theoretical value: 116.31901112356518, error: 0.0029%
    testCurvePeak(curveMetrics, 131.67530284874897) // Theoretical value: 131.63400356610939, error: 0.031%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9620253164556962, error: -1.32%
    testCurve(curveMetrics, [97.4017394483175, 97.37050048213007, 97.40230905014782, 97.50090061160456, 97.65628913256819, 97.85861051403715, 98.11086122808258, 98.41351111480938, 98.76612579037229, 99.15894158359472, 99.58117334670797, 100.02461292399695, 100.48178866649187, 100.95279305825386, 101.43358836940035, 101.91390312607058, 102.3915435688682, 102.86747035250318, 103.34499665564022, 103.83022603092684, 104.32765052487076, 104.84084455922857, 105.3745878089324, 105.93722791972726, 106.53313935864617, 107.17047148278516, 107.84529144238695, 108.55325307384993, 109.288331841385, 110.04968664880903, 110.8328428929949, 111.63083921337841, 112.42690276275107, 113.21810512045374, 114.01000774651504, 114.80669884178167, 115.6072130671538, 116.40280174103168, 117.18125408978176, 117.94258780248663, 118.69017110204561, 119.42764845746319, 120.14919778032788, 120.84744337124926, 121.50461800038926, 122.12306294737317, 122.71282073998805, 123.28311416037349, 123.82917078913488, 124.3461039919681, 124.80297564342055, 125.20719661570968, 125.59067561748134, 125.97207000374368, 126.35560582589767, 126.73101646096308, 127.07662663450793, 127.39767571128826, 127.72605585968725, 128.07403341364613, 128.44024486097723, 128.80990387128688, 129.13863972560466, 129.4311305911368, 129.71830512189695, 130.01480060148575, 130.31014949704692, 130.58978201885702, 130.82627072580613, 131.0115974077231, 131.1787188121619, 131.34229600603544, 131.49055870429945, 131.61287626892099, 131.67393274498752, 131.67530284874897, 131.645409320505, 131.59760702925604, 131.5397351896526, 131.45222576721193])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.713079370415436) // Theoretical value: 49.924977130234495, error: -2.43%
    testCurvePeak(curveMetrics, 84.62868055187789) // Theoretical value: 87.16166291612296, error: -2.91%
    testCurvePeakPosition(curveMetrics, 0.48) // Theoretical value: 0.4594594594594595, error: 4.47%
    testCurve(curveMetrics, [0.7438506898435057, 4.027120826134283, 7.79643185183813, 11.973786326778697, 16.165398683746037, 20.29335201621244, 24.362405167904267, 28.263774519776497, 31.757624514864208, 34.7778942178259, 37.440942815808086, 39.76922010178135, 41.84300131161251, 43.58711129093339, 45.07564444707241, 46.39967158526679, 47.74379005227163, 49.06391530340552, 50.406226271820984, 51.898016778292764, 53.7980085106335, 56.11493663109211, 58.6701906537713, 61.38387432874332, 64.1351015734347, 66.96491267405295, 69.80140206964802, 72.52128273461945, 75.06805390580129, 77.40771024248775, 79.48779427616309, 81.2099253683163, 82.5467943790824, 83.55051564616902, 84.2645289498879, 84.62819591739395, 84.62868055187789, 84.29188711318515, 83.71300168598096, 82.92648727348279, 81.75181647390298, 80.1664870295586, 78.17600498957844, 75.87419856811334, 73.3740935701574, 70.69800242008574, 67.8137067630001, 64.77805166445502, 61.655894786518125, 58.41811776810278, 55.52136697564016, 53.02378398791274, 50.859809582935036, 48.85835593443517, 47.01968154882792, 45.35068548285559, 44.00721588466866, 43.090842143241375, 42.34207614381896, 41.5876958068791, 40.66258075119958, 39.61182318922215, 38.2638036822165, 36.74257769003709, 35.03716413186318, 33.20632310545257, 31.11786079734025, 28.744218163240376, 25.947820802608103, 22.861773721142654, 19.663395518695776, 16.293012335485738, 12.848264911974507, 9.20144527871669, 5.428071678114214, 1.6935456105612108])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.243596656148719) // Theoretical value: 6.271969304280637, error: -0.45%
    testCurvePeak(curveMetrics, 10.077346887304408) // Theoretical value: 10.318798349535713, error: -2.34%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [1.2144819462484426, 1.5424061415683563, 1.9204586542232476, 2.340920915838854, 2.764145355686307, 3.1821068544252222, 3.5953592715318585, 3.993033559992449, 4.3511228672788045, 4.662794507160895, 4.939449290906507, 5.183146073620722, 5.401746748102337, 5.587733052979133, 5.748428102197989, 5.8926998846649115, 6.038972444040946, 6.182855745873192, 6.329054001502967, 6.4904621744318955, 6.693093627973327, 6.937917186963716, 7.207180818170057, 7.493107337615602, 7.78371976890376, 8.083350429755415, 8.384718671096344, 8.675388312890146, 8.949562304314306, 9.203828836788315, 9.432832150935726, 9.626549887298191, 9.781803708406423, 9.903729467271663, 9.996825093959469, 10.05513388525167, 10.077346887304408, 10.06581456766582, 10.029718326648922, 9.972498794361803, 9.876171858177523, 9.738582233200267, 9.560107581142475, 9.349917598039328, 9.118795570318717, 8.869024227308874, 8.597657401505987, 8.310646335312628, 8.014333247437822, 7.705647811627434, 7.429361400389674, 7.191497196723559, 6.986440367216622, 6.797624095327588, 6.625202015444632, 6.469552607944923, 6.34561204377557, 6.263700406620403, 6.198816108079223, 6.133998895513656, 6.052683046174682, 5.958929337830337, 5.834182255862471, 5.690995570314726, 5.529226527993025, 5.35521325354841, 5.15539730781165, 4.926562491033748, 4.654071983441012, 4.3509897693972945, 4.0360974791942, 3.7038823259768656, 3.3637457572441667, 3.002566300422684, 2.6267833081193306, 2.253000606385288, 1.9003146886335196, 1.5713053362705454, 1.2563827720855976, 0.9672157172008051])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_15 (velocity) and Impulse_Theoretical_07 (acceleration) of CurveMetrics.test.ts
   */
  test('Biased_CurveFidelity_07: Test with the artificialStroke', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.systematicNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 118.09007710618529) // Theoretical value: 118.08210601480499, error: 0.0068%
    testCurvePeak(curveMetrics, 132.08252771678497) // Theoretical value: 132.00975548138237, error: 0.055%
    testCurvePeakPosition(curveMetrics, 0.8888888888888888) // Theoretical value: 0.9012345679012346, error: -1.37%
    testCurve(curveMetrics, [97.4113760026902, 97.37358698517795, 97.37918126198527, 97.42786006493631, 97.53022718503493, 97.69111748065689, 97.91306289146024, 98.19151810552125, 98.52329909559694, 98.90430507894328, 99.33509178942145, 99.811202313423, 100.32240705772801, 100.86301430267503, 101.4357409911326, 102.04247216216612, 102.68280849665382, 103.35328989516563, 104.04999205502628, 104.76338584514099, 105.4945451463152, 106.2429770539336, 107.00862740229184, 107.78969016957785, 108.57834847827269, 109.37117188838431, 110.17059282891216, 110.97956563898458, 111.79732240382498, 112.62089476887422, 113.44274739671505, 114.26048826354724, 115.0783269304967, 115.8999300532497, 116.72436419240489, 117.54285420375231, 118.3377589048697, 119.11288949884124, 119.8705162715413, 120.61834602506497, 121.34972165253873, 122.05493410184476, 122.71476181038258, 123.33238477932474, 123.92913525529764, 124.51575028015287, 125.0915911846626, 125.64499571110173, 126.15085851652378, 126.6144318343716, 127.06352198122613, 127.50927663629432, 127.9519638703004, 128.37472161871102, 128.74797236936473, 129.07639755374612, 129.39168425386242, 129.70815432983198, 130.02680554179364, 130.32855122937175, 130.57862173288544, 130.78279441480169, 130.97341685019614, 131.16847538065355, 131.36705687234186, 131.5511518324504, 131.682709816626, 131.76876612472316, 131.8418293461561, 131.9197322936356, 131.9999456814282, 132.0661036779748, 132.08252771678497, 132.05670463017665, 132.0154342687896, 131.97480151123494, 131.93566857836782, 131.8821470071075, 131.77927053768752, 131.6317815210718, 131.47648663971358, 131.3263851812967])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 72) // Theoretical value: 71, error: 1.41%
    testCurveAverage(curveMetrics, 52.39383415961521) // Theoretical value: 53.423596358207, error: -1.93%
    testCurvePeak(curveMetrics, 88.30101207329083) // Theoretical value: 90.6120080005848, error: -2.55%
    testCurvePeakPosition(curveMetrics, 0.4507042253521127) // Theoretical value: 0.4714285714285714, error: -4.40%
    testCurve(curveMetrics, [2.4382655589894933, 6.241205698963655, 10.233829335960102, 14.416471661647384, 18.76835635203574, 23.292113164129162, 27.94077373572991, 32.547231070380384, 37.006927132645465, 41.30707091989237, 45.41110644667564, 49.274243361618524, 52.941121084258185, 56.48031609398651, 59.846826285057936, 63.01883094549045, 65.9697228265497, 68.66433206793556, 71.11054042957991, 73.40203642056015, 75.55822845652041, 77.53494631594126, 79.31165910408188, 80.90222398403681, 82.29630036507974, 83.56390034275987, 84.69712759743655, 85.6766037718833, 86.4903209572812, 87.22055758564868, 87.85931997959474, 88.2492572738768, 88.30101207329083, 87.99997869843429, 87.38143965521907, 86.59747900663413, 85.61790837106359, 84.30441039957607, 82.63392324773348, 80.62602631808758, 78.36119288986025, 76.02727119739791, 73.66868838959907, 71.25864867249231, 68.74512380894409, 66.09784368164713, 63.3633629117526, 60.67586114100512, 58.18500806121774, 55.76997739257238, 53.3201348175395, 50.73729531443837, 48.0617392450927, 45.464418973450854, 43.0031649965094, 40.613186201840875, 38.22286528087817, 35.75548421511555, 33.192785362856384, 30.672154956807525, 28.192941511239404, 25.78764552071718, 23.424571333114308, 21.021945178699728, 18.531376098470567, 16.002935454222367, 13.505949569183315, 11.090516858065456, 8.7317906249353, 6.372551585337938, 3.947245179708464, 1.4164389713160914])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 6.1951754019245175) // Theoretical value: 6.190939989990178, error: 0.068%
    testCurvePeak(curveMetrics, 10.45399406313496) // Theoretical value: 10.748237018397049, error: -2.74%
    testCurvePeakPosition(curveMetrics, 0.4074074074074074) // Theoretical value: 0.4444444444444444, error: -8.33%
    testCurve(curveMetrics, [1.0420188144048586, 1.3840717997285352, 1.7648771015111553, 2.165678892284287, 2.586760911410172, 3.0261609881756946, 3.4842087668552812, 3.956105165004673, 4.425058688281099, 4.8805183093384015, 5.321230453223582, 5.743444362550812, 6.14244529803686, 6.522576556299717, 6.890780379949781, 7.24261158289068, 7.575890935529138, 7.887884580723934, 8.174988406454181, 8.437764486664214, 8.685626873165509, 8.920515126239916, 9.138015738691733, 9.336036266385229, 9.515768394529024, 9.676091129344766, 9.82407950357634, 9.95902574115232, 10.078974998651589, 10.182650077870326, 10.27808494110251, 10.364412678369405, 10.425996528932547, 10.45399406313496, 10.446919283600067, 10.4080576140242, 10.35212712152703, 10.276201585166499, 10.166489820876047, 10.020897296653251, 9.841184362741766, 9.635112740794517, 9.420905481402647, 9.203082447860808, 8.979578237988266, 8.74549731184563, 8.49778613018008, 8.240747963181812, 7.987043590778777, 7.751797508219912, 7.523750375135513, 7.292164794948758, 7.047219622413927, 6.7924253809128885, 6.543972514921705, 6.3077818285341305, 6.078342910350244, 5.848930558727086, 5.611896767004707, 5.364816235678951, 5.120345745366629, 4.878592447067374, 4.643821528407249, 4.413425668782322, 4.179191092739217, 3.9357046270779508, 3.6867714434091203, 3.439549034229061, 3.200079932842827, 2.9664419573341085, 2.7328274453432533, 2.4921547513181292, 2.2393426664311713, 1.9869695033145827, 1.7494029424262512, 1.524467301090234, 1.3063085767664364, 1.0905432319217956, 0.8803564303507612, 0.6974818015160924, 0.5424781773860452, 0.4190486267571336])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_16 (velocity) and Impulse_Theoretical_08 (acceleration) of CurveMetrics.test.ts
   */
  test('Biased_CurveFidelity_08: Test with the cleanSimulatorDrive', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.35803568360453) // Theoretical value: 116.35273976235646, error: 0.0046%
    testCurvePeak(curveMetrics, 131.80546678113848) // Theoretical value: 131.73077482640673, error: 0.057%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.39482669554366, 97.34008612673105, 97.33544599101643, 97.38900140069985, 97.48733436838982, 97.63064555261357, 97.82041542730951, 98.06091756194452, 98.34804011689019, 98.67756207097571, 99.04944986071436, 99.45512322069254, 99.89612062186043, 100.36941644899917, 100.8735655537094, 101.40235574079895, 101.95595329750495, 102.53223946400703, 103.12906730247312, 103.74786498059899, 104.38667659943388, 105.03885979657048, 105.70476834434061, 106.38122573366945, 107.06902337050025, 107.76635289764522, 108.47139867471816, 109.17896317095529, 109.88934186683804, 110.60345973404947, 111.32158789873858, 112.0423121703783, 112.75903973747108, 113.46781743546808, 114.17236584975365, 114.87918481000554, 115.58851463576889, 116.29480141830584, 116.98561146895509, 117.65998068520275, 118.32700223270751, 118.99555126038388, 119.66393541980386, 120.32429075285035, 120.95741867937096, 121.5627064025789, 122.15855278186922, 122.758367141966, 123.35822867762022, 123.94567660543294, 124.49922132423148, 125.01319880879066, 125.51729922116778, 126.02371095828772, 126.53037669955063, 127.02174391016734, 127.46879599964683, 127.87322247481842, 128.26429903845616, 128.65874538572257, 129.05120888367762, 129.4263325954062, 129.7557502739431, 130.03517557117067, 130.30020905807947, 130.56226133453825, 130.81922299536865, 131.0561316493018, 131.24370111336617, 131.38144109792088, 131.5005020445765, 131.61147074177597, 131.70990713092732, 131.78532366790515, 131.80546678113848, 131.76800209955374, 131.70647488904936, 131.63238223451953, 131.55585558479248, 131.4569730636805])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.36676930078144) // Theoretical value: 51.50207425225561, error: -2.20%
    testCurvePeak(curveMetrics, 76.57211717287879) // Theoretical value: 77.28766178403413, error: -0.93%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [1.3183474134197048, 4.630274655482658, 8.408009806110973, 12.28367477216884, 16.220489495254213, 20.207936443242033, 24.218793957031505, 28.1413647387295, 31.951463916066455, 35.623789460368286, 39.162031754438864, 42.548380641633024, 45.768267304956616, 48.760743816572116, 51.58973258188593, 54.29382803225572, 56.839088664425255, 59.19832894848277, 61.38927356522, 63.374556410639634, 65.21794677265935, 66.95368203807445, 68.5214142630577, 69.91584207263003, 71.13470367242087, 72.21815824468317, 73.15809033180338, 73.98125033948625, 74.68070895317747, 75.22778594538931, 75.61513376038945, 75.98025354385429, 76.30284441141501, 76.52890764387435, 76.57211717287879, 76.4327511000516, 76.13869759911837, 75.84057932499701, 75.5983658902219, 75.23836687040539, 74.65400201003735, 73.86310540522796, 72.9070962705162, 71.93413266367821, 71.01561493422174, 70.00029112337849, 68.81118510725231, 67.43087583100187, 65.87514951401491, 64.25294132173511, 62.67190879671654, 61.02456821186306, 59.28514349340117, 57.34948081266003, 55.25348887302834, 53.107252038609786, 50.91831972329859, 48.71065108754132, 46.44834641577055, 44.025787792858736, 41.44109021353586, 38.75746040019193, 36.004306564891664, 33.23393282470755, 30.42301325720561, 27.513829743773893, 24.45623937390669, 21.20057505630237, 17.916773439367844, 14.591691284673802, 11.275264444760541, 7.958136074681083, 4.5364361382512, 1.106861685790552])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.258679050062521) // Theoretical value: 6.272912834316466, error: -0.23%
    testCurvePeak(curveMetrics, 9.256414873791444) // Theoretical value: 9.328511855350165, error: -0.77%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [0.9943237857947892, 1.2705463029055313, 1.6019616717806087, 1.9813661125565734, 2.3716228803500945, 2.769058174111061, 3.1726586409374193, 3.579806462759408, 3.979232347196155, 4.368424934714059, 4.744860766657126, 5.108715514113124, 5.458253197818362, 5.791953726022019, 6.103692197699304, 6.399727063724371, 6.683935095756163, 6.952876440580493, 7.203786041063769, 7.438482586476162, 7.6531864628174615, 7.854122508007222, 8.044733159311912, 8.218902963185634, 8.376126761283311, 8.516136935455332, 8.642910879774217, 8.7555037775774, 8.856602432976713, 8.94553924994493, 9.019452516624618, 9.07757073857452, 9.133480462359689, 9.185039700066783, 9.226941205446488, 9.25072103968035, 9.256414873791444, 9.24666036674379, 9.23618370145513, 9.230952865273638, 9.213832031340282, 9.174402787448484, 9.11440239235841, 9.03774941521676, 8.958712511225185, 8.884408523488299, 8.80022510347777, 8.698848474245475, 8.578420262949086, 8.440149490055049, 8.294292261269058, 8.15144138875605, 8.001718607773956, 7.842909280709346, 7.664525891269154, 7.469688187854706, 7.268521179249552, 7.061818199499399, 6.8528674783448835, 6.638588641136828, 6.408244277453354, 6.161167428658555, 5.902795718441083, 5.635928096275434, 5.366904819105475, 5.093746240133495, 4.810607892339144, 4.51199823192843, 4.192018311604073, 3.867656636473018, 3.538576971230399, 3.2101111414179018, 2.881181331483764, 2.541057085464313, 2.1983947064870186, 1.869321234322872, 1.5638350227716287, 1.2851278946671938, 1.0218931476769362, 0.7837691660327559])
  }, 60000)

  /**
   * Perfect values from the impulse stream of BasicCurves.ts, as CurveMetrics.test.ts has no tests at the impulses of a recovery
   */
  test('Biased_CurveFidelity_09: Test with the cleanSimulatorRecovery', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 2 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 237) // Theoretical value: 237, error: 0%
    testCurveAverage(curveMetrics, 113.5291925756558) // Theoretical value: 113.5225495386313, error: 0.0059%
    testCurvePeak(curveMetrics, 131.23337811323097) // Theoretical value: 131.16432426900144, error: 0.053%
    testCurvePeakPosition(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurve(curveMetrics, [131.23337811323097, 131.01877591850317, 130.8445878358514, 130.72338916843577, 130.61231667302684, 130.44356615865414, 130.2152512867887, 129.99887475222968, 129.83505859550013, 129.72430056364885, 129.6166331421032, 129.45226491912143, 129.2318790560403, 129.02191658501454, 128.8536370683458, 128.74079613619398, 128.63101824198435, 128.46930732726855, 128.256286458185, 128.05213534648504, 127.89133586843633, 127.7772449608558, 127.6662227076417, 127.5056138515527, 127.29756948273547, 127.0974535017412, 126.93364919416759, 126.81720044424264, 126.7045121325423, 126.54512622718191, 126.34089564055436, 126.14446912577587, 125.98205089631158, 125.86436052933664, 125.75004642004123, 125.59186564088822, 125.39137943126119, 125.19857451891089, 125.03751446026774, 124.91862210187521, 124.80273182919132, 124.64575060800152, 124.44895349255981, 124.2597320939187, 124.10002809920398, 123.98001730525986, 123.86260025531261, 123.70681124320308, 123.51364469360401, 123.3279594428927, 123.16960112397082, 123.04851416047342, 122.92976847922542, 122.77515263110269, 122.58553512494974, 122.40327864606053, 122.24621093312645, 122.12403667770269, 122.00396699769605, 121.85046577671424, 121.66429631382198, 121.4853676509431, 121.3295596168266, 121.20632941435503, 121.08515783558421, 120.93275903381436, 120.75006143985564, 120.57439571102242, 120.41982108613632, 120.29559873435817, 120.17321181712126, 120.02194210920672, 119.8427836830515, 119.67033343193756, 119.51698981832591, 119.39184485562528, 119.26823873277465, 119.11811528952781, 118.94255801727893, 118.77326231967777, 118.62112595103639, 118.49503846491614, 118.37005940597676, 118.22091503130414, 118.04905637193023, 117.88284501314484, 117.73188664449808, 117.60485214619459, 117.47846730179542, 117.33027513975, 117.16176678205251, 116.99862578336774, 116.84900854314172, 116.72101878524245, 116.59338271834366, 116.44640560598964, 116.28128596315304, 116.1212634666334, 115.97306067855142, 115.8433936783942, 115.71460483741865, 115.56891766489959, 115.40678128463242, 115.24989136801874, 115.10344627207638, 114.97348946488931, 114.84379299628026, 114.69944158905972, 114.5402243241964, 114.38608705288077, 114.24101127324025, 114.1096173860703, 113.97885492388845, 113.8356814656097, 113.67968536637191, 113.5279985509998, 113.38411453924182, 113.25221812936317, 113.12081499346881, 112.97888902873586, 112.82612264360628, 112.67689920997523, 112.53448890718533, 112.4017790006874, 112.26918293773271, 112.12844190238445, 111.97915238481752, 111.83231605176081, 111.69049356364901, 111.5563005930998, 111.42239356988404, 111.28284345419253, 111.13675997933996, 110.99272901913763, 110.85275160563539, 110.71767279970965, 110.58276931875712, 110.44438822961827, 110.30170023215804, 110.1607024316104, 110.02191419768863, 109.8858753177766, 109.74960492973901, 109.61219396066689, 109.47239502604218, 109.3338227730367, 109.1968624809212, 109.06091004973793, 108.92466590995468, 108.78793752268103, 108.65010514310441, 108.51362293561489, 108.37744743689709, 108.24128748372684, 108.10542499192422, 107.96940750623455, 107.83435802002346, 107.69990200052283, 107.56460713509624, 107.42847550095448, 107.2921702606923, 107.15691485680418, 107.02356824848972, 106.89099837353892, 106.75674726637058, 106.62120701552102, 106.48509095759633, 106.35150882814479, 106.22115011515551, 106.0912727268086, 105.957779750306, 105.82115765042789, 105.68375872099872, 105.5511289388543, 105.42301385179638, 105.29602200349947, 105.1637611602463, 105.02652608077878, 104.88786624294734, 104.75665041174528, 104.63118799017536, 104.507414219666, 104.37633849760387, 104.23811226169673, 104.09840763446839, 103.96807281618571, 103.844973298852, 103.72405676546998, 103.59364825260516, 103.45442750428573, 103.3140746123277, 103.18493839214165, 103.06442607696802, 102.94625820574417, 102.81666330917943, 102.67687702496046, 102.53651165921929, 102.40876694716567, 102.29089281405142, 102.17514070011714, 102.04607733795191, 101.90566821075363, 101.76469236798638, 101.6380436800378, 101.52259541357353, 101.40923394739883, 101.28076461013752, 101.13982389351337, 100.99814255787, 100.87238428472297, 100.75928417218786, 100.64817030770655, 100.52059131219504, 100.3794332291066, 100.23717717846655, 100.1123336152823, 100.00168709551224, 99.89311161715383, 99.76654106139219, 99.62535277473644, 99.48238293817013, 99.35849140904463, 99.2502651860317, 99.14379070332208, 99.01834618437377, 98.87705315962242, 98.7333913407825, 98.60900063556365, 98.5028881170128, 98.39006734530372, 98.25929174648013, 98.11477983455889, 97.96818483482282, 97.83082320459937, 97.7056953605762, 97.59115294596674, 97.48397322049226])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurveAverage(curveMetrics, undefined) // Theoretical value: undefined
    testCurvePeak(curveMetrics, undefined) // Theoretical value: undefined
    testCurvePeakPosition(curveMetrics, undefined) // Theoretical value: undefined
    testCurve(curveMetrics, [])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 237) // Theoretical value: 0
    testCurveAverage(curveMetrics, 0.029518586129679485) // Theoretical value: undefined
    testCurvePeak(curveMetrics, 0.7599005079298891) // Theoretical value: undefined
    testCurvePeakPosition(curveMetrics, 1) // Theoretical value: undefined
    testCurve(curveMetrics, [0.46383543173163266, 0.328132515915575, 0.24130009270470176, 0.1687369804859873, 0.11621908572346595, 0.059193841115380286, 0.019542982892002403, 0.015666934189375592, 0.02623716249225927, 0.04454802824962023, 0.04246912790346302, 0.020335805181938005, 0, 0.0018584812253514826, 0.02341195496881343, 0.047300752801751056, 0.04771571264630259, 0.030764335904933215, 0.015158114125723765, 0.020038162168288798, 0.0490764854508825, 0.06739740997042776, 0.06514943787896521, 0.04607236806739379, 0.03005287038834137, 0.03209716627029424, 0.04832264520301499, 0.06314622627078026, 0.06119904609505822, 0.043310727778180125, 0.028140619308767434, 0.029897390045501737, 0.04503451029428818, 0.05903344538044952, 0.05737595673244522, 0.040638613957743264, 0.02629112445588566, 0.027769955280930292, 0.04185388723003203, 0.05505376764924508, 0.05367550111807762, 0.03805272266875859, 0.024502196428517253, 0.025713276932523454, 0.03877898836136273, 0.05120606558331775, 0.050096872523847535, 0.035553148724756456, 0.022774491174680556, 0.023727434428567173, 0.03580868133405013, 0.04748731649529092, 0.04628487692125871, 0.03272191537231617, 0.02063084804247106, 0.021282973779751302, 0.03237460345872867, 0.043307507734980266, 0.041980063560619785, 0.02937759171332366, 0.01798159669573529, 0.01838775800831849, 0.02857901523518458, 0.03885258175790707, 0.037764966930666555, 0.026093320493563832, 0.015163365585511235, 0.01529849391289173, 0.024589257633623296, 0.03420121672187282, 0.03369493963669434, 0.02297451351350377, 0.012255717484718875, 0.01213548901017858, 0.02056336425830052, 0.02954235515315884, 0.029721699041685312, 0.01994748983610073, 0.009637855011577656, 0.009256187430166207, 0.016835891167558126, 0.02518776195564909, 0.02572921478173873, 0.01691339636433775, 0.00729634393700529, 0.006645559393644751, 0.013384685922570805, 0.021106624222332337, 0.021873490905348403, 0.01398297999090481, 0.005747401683943831, 0.004967369238988217, 0.010761289406493235, 0.018170162189388828, 0.019230339009830955, 0.01228416822438727, 0.005412402540749595, 0.004487465620335529, 0.009316262555803423, 0.017826600363948675, 0.019335088893130514, 0.013436760435868722, 0.007370729647337315, 0.006706807100139267, 0.01095254069798024, 0.018131273065640663, 0.019630434730083746, 0.014244967654300167, 0.008424126448755676, 0.007958802309839808, 0.011650489106489026, 0.01651337848120682, 0.018271656033336248, 0.013722473047714567, 0.007846010602386988, 0.007635782135583691, 0.011596085664322464, 0.016812615003454656, 0.01819658096037613, 0.014134561391427658, 0.00795372014414042, 0.006734882273580656, 0.009153861069933766, 0.013866378804503032, 0.015301948639354412, 0.011330470613190924, 0.004809616813315154, 0.0021934952048585643, 0.0030539585356201826, 0.007406238377573704, 0.010244710022032866, 0.006932721501181627, 0.0011210305193598558, 0, 0, 0.0029850506659763187, 0.005845781197296951, 0.004059592096032016, 0, 0, 0, 0.0006673077116994275, 0.003386125442963017, 0.0036077020178391095, 0.0006431354340690199, 0, 0, 0.000425033012541709, 0.0020564606309740885, 0.0028112983814212456, 0.00154472417660112, 0.0010192883999737834, 0.0013987560558788026, 0.0014372932771906655, 0.0013520073995036963, 0.0019715789879255485, 0.0009995134448221865, 0.0002765198297656202, 0.0012428198620129116, 0.002908930748735994, 0.004336646382202103, 0.004448458627986707, 0.0028830626032003703, 0.0014249119120031128, 0.0017394849206819885, 0.004273986669969698, 0.008455136512628858, 0.008228850603608118, 0.006474511383166126, 0.003192285894766389, 0.0017194914555354046, 0.003351602329941805, 0.007470273105479874, 0.00848240683648993, 0.006709305153156375, 0.0020893273344069208, 0.0000950439154512317, 0.001970888602162102, 0.005570901395895778, 0.007712560924800327, 0.006351392388871169, 0.0017535526019796244, 0, 0.0007272519765473273, 0.003952244688640194, 0.005962695302842214, 0.0050229995643664704, 0.0015147970646505193, 0, 0.00047816266718547773, 0.004038259088955165, 0.006692227515165072, 0.006299046946742992, 0.0034013236450241013, 0.001048557623433588, 0.0017522779909386887, 0.0054607907027550695, 0.008781507305154479, 0.008549187875222852, 0.004979321011946647, 0.0015336599481940993, 0.00138478958646715, 0.0049734521754614125, 0.008741872165570541, 0.008705267583407394, 0.004279386692960685, 0.00007108700951707903, 0, 0.003533227344791001, 0.007800608590691427, 0.008128555271785576, 0.003985912793139645, 0, 0, 0.0031036089539964173, 0.008072909499509562, 0.008813124936016825, 0.00521747805086159, 0.000006614013885686276, 0, 0.0034531669982427182, 0.008961865334518038, 0.009995001819171678, 0.006301351724170345, 0.0007266699565233736, 0, 0.0037843007672373474, 0.012629391788542055, 0.01624101082391083, 0.030606573985093144, 0.0472825047989196, 0.07495888227906367, 0.12514044070715524, 0.2243287918160468, 0.37103708300494953, 0.5529811418404422, 0.7599005079298891])
  }, 60000)
})

describe('Test of Curve fidelity with random and systematic noisy data', () => {
  /**
   * Perfect values from Impulse_Theoretical_09 (velocity) and Impulse_Theoretical_01 (acceleration) of CurveMetrics.test.ts
   */
  test('RandomAndSystematic_CurveFidelity_01: Test with the Pyramid', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.systematicPlusRandomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.5438332431193) // Theoretical value: 116.5297625875102, error: 0.012%
    testCurvePeak(curveMetrics, 131.9867474819429) // Theoretical value: 131.9138794662544, error: 0.055%
    testCurvePeakPosition(curveMetrics, 0.9240506329113924) // Theoretical value: 0.9113924050632911, error: 1.39%
    testCurve(curveMetrics, [97.49479049091408, 97.39423665520609, 97.32679064028349, 97.30730547612193, 97.32990351293715, 97.37893481520703, 97.46239418511472, 97.58554472167475, 97.77199086980248, 98.00705079337224, 98.27603678703126, 98.57612012928081, 98.911769404549, 99.2791809967041, 99.68120676270149, 100.12804366623601, 100.60776573398488, 101.11926969593355, 101.65866456381644, 102.2306529920914, 102.83083207937614, 103.44338680714225, 104.08186912877807, 104.75522550911222, 105.46861635687077, 106.22130256961464, 107.01170214885451, 107.83985269118227, 108.6902771695867, 109.55509971143124, 110.44158759374636, 111.34107114704625, 112.24892197949293, 113.157029314998, 114.08224147494184, 115.0241461694178, 115.9771365970056, 116.92605636664837, 117.85203223835163, 118.75018487249372, 119.60520586231075, 120.42091214269453, 121.20410997942884, 121.94069708071584, 122.62486173712387, 123.26882011567011, 123.88860171443525, 124.50527090137643, 125.1148648666263, 125.71157969921666, 126.27508518344251, 126.80221046681407, 127.31273883351298, 127.81568255531698, 128.30082455523723, 128.7526032377006, 129.13566185993307, 129.46314995935077, 129.75596390051786, 130.03728600033983, 130.30388262860416, 130.55924206089014, 130.7786692144739, 130.96867153905265, 131.1554651818456, 131.3491457994801, 131.5387535848568, 131.70857872847682, 131.8234175612126, 131.88873473161516, 131.9327920582123, 131.96521234143242, 131.9864056967899, 131.9867474819429, 131.9448225514211, 131.87193928402627, 131.79283208265485, 131.70293190385334, 131.60269966310202, 131.48335988478433])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 70) // Theoretical value: 70, error: 0%
    testCurveAverage(curveMetrics, 53.77115615142201) // Theoretical value: 54.120747544999226, error: -0.65%
    testCurvePeak(curveMetrics, 97.73422470367778) // Theoretical value: 107.7679295288802, error: -9.31%
    testCurvePeakPosition(curveMetrics, 0.463768115942029) // Theoretical value: 0.463768115942029, error: 0%
    testCurve(curveMetrics, [1.903597431155375, 5.027686779013155, 8.320681523237356, 11.784978832487205, 15.288774899923562, 18.99857273191218, 22.830015643067494, 26.602415540744044, 30.30303360768687, 33.90062272581458, 37.48505860027205, 40.91000683231603, 44.324882415915106, 47.65822035373664, 50.84817363534614, 53.95113868433127, 57.037065120468476, 60.27266750745765, 63.717704923351704, 67.24758455564557, 70.69249516600965, 74.0675277911633, 77.1930498069036, 80.19718494573048, 83.03761373955463, 85.79033647914181, 88.5492059618162, 91.1174381973546, 93.43145581637735, 95.3101082512219, 96.65633732992264, 97.41978668672459, 97.73422470367778, 97.51074751275584, 96.83722541237292, 95.76355960831478, 94.3648084428951, 92.50181281793368, 90.06296218986695, 87.1766774010386, 84.12339017702354, 81.25746175706554, 78.5537865277127, 76.2018059237855, 73.77699471756779, 71.3115751696993, 68.64722390620673, 65.83218430711399, 63.039529625967084, 60.047567670370555, 56.742907664400164, 53.38631234659404, 49.8512877680886, 46.34413144934643, 42.996560216482585, 39.659920797083224, 36.65471111040844, 33.84286184788749, 31.217624946015636, 28.836981417847845, 26.31083890644272, 23.69231976944143, 21.183560364702707, 18.47486738960986, 15.611442589066655, 12.588225373348601, 9.537732727605945, 6.526662744788509, 3.4779915723208616, 0.4250292108886008])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.2601239480185455) // Theoretical value: 6.280222863144983, error: -0.32%
    testCurvePeak(curveMetrics, 11.374339927138042) // Theoretical value: 12.37638836469647, error: -8.10%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.4430379746835443, error: 2.86%
    testCurve(curveMetrics, [0.650129479029266, 0.8182883460389343, 1.0525718800409951, 1.3263946423176132, 1.6396436100858125, 1.9704175991599295, 2.3191444315270955, 2.6727558319630695, 3.0484758921266764, 3.437523756041541, 3.821474438746808, 4.198992452772952, 4.56706271724544, 4.934599783809731, 5.28703217979915, 5.639571303507419, 5.984790041973586, 6.31648209843209, 6.640209554516149, 6.963100533121802, 7.301747955446954, 7.661753361243357, 8.030988847771175, 8.392693061363378, 8.748524089755563, 9.080502427930801, 9.401433933366269, 9.707104854662456, 10.004741707824234, 10.303545775042714, 10.584020493021535, 10.83958399361884, 11.051986872145926, 11.211298872853897, 11.312940597008874, 11.370302272464393, 11.374339927138042, 11.33343178173579, 11.252036492450236, 11.137513092795434, 10.97547446622548, 10.75483212684682, 10.488615831226504, 10.204465877329028, 9.937658132134338, 9.686014973618333, 9.46895726467702, 9.24460839978347, 9.016073492354522, 8.767326217603161, 8.502574246354815, 8.239032277987697, 7.955099340703743, 7.639695270327193, 7.318605163620543, 6.978680037887128, 6.639463867016255, 6.314530965287754, 5.989638502444028, 5.697584188589266, 5.424443868387453, 5.169648497497521, 4.938225008682757, 4.69132395021059, 4.435083686392738, 4.190055764167421, 3.9248949582017323, 3.643628964929537, 3.3446352852224033, 3.0413472339448586, 2.741333429125949, 2.4371877603179546, 2.132257273564473, 1.8356253520129662, 1.5369105183368545, 1.2663300088641556, 1.023773236823295, 0.8022276278016214, 0.603100370801299, 0.41980142228512807])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_10 (velocity) and Impulse_Theoretical_02 (acceleration) of CurveMetrics.test.ts
   */
  test('RandomAndSystematic_CurveFidelity_02: Test with the Parabola', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.systematicPlusRandomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.36966433404625) // Theoretical value: 116.35273976235646, error: 0.015%
    testCurvePeak(curveMetrics, 131.79915656084754) // Theoretical value: 131.73077482640673, error: 0.052%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.49571540947697, 97.42445828734463, 97.4001983152624, 97.43141893317477, 97.51598687215065, 97.64221447857946, 97.81354659842009, 98.03622687411436, 98.32544214898493, 98.66272557886319, 99.03601979477233, 99.4448590811057, 99.88587263043422, 100.3571822100771, 100.86160362636525, 101.39674839791405, 101.95748631907611, 102.54060935241944, 103.14173625833354, 103.75695216921645, 104.39344114631302, 105.03126413570396, 105.68079387884683, 106.34037945345761, 107.01727342752292, 107.7200778214592, 108.44294430642321, 109.17741472610658, 109.9161503100334, 110.64209204034626, 111.36749614343569, 112.08050798163242, 112.78451408955607, 113.47224138106037, 114.16227121034194, 114.85830104710726, 115.56720795014428, 116.28399242487205, 116.99134794494296, 117.68718720631068, 118.36023197839324, 119.02249607498374, 119.68185978817456, 120.32213477970532, 120.93335034831625, 121.52237379876175, 122.10152113219505, 122.69179618229498, 123.2913564517246, 123.8908266044902, 124.46968789657024, 125.02286458810596, 125.56388012919342, 126.10880027296287, 126.64376841458073, 127.14967652415532, 127.59900530506036, 128.00096242147066, 128.37066894610956, 128.72942904500178, 129.07690788013764, 129.41603607972147, 129.72144749288864, 129.9991465708019, 130.27478655735612, 130.55260141251793, 130.8251305418888, 131.07633177450546, 131.2735826219557, 131.42074523599865, 131.5411381140753, 131.6430382214097, 131.72733520654134, 131.7867465457816, 131.79915656084754, 131.77126291159323, 131.72774370417886, 131.6626176622197, 131.5809148242095, 131.4758841611121])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.19893714172794) // Theoretical value: 51.50207425225561, error: -2.53%
    testCurvePeak(curveMetrics, 75.92170759779647) // Theoretical value: 77.28766178403413, error: -1.77%
    testCurvePeakPosition(curveMetrics, 0.4520547945205479) // Theoretical value: 0.4583333333333333, error: -1.37%
    testCurve(curveMetrics, [0.47486789764228554, 3.567779574978839, 7.153686438883357, 11.11121135324766, 15.190677780172173, 19.36130788685297, 23.496352371707086, 27.611384625256417, 31.630364390928733, 35.52145363204616, 39.24944421266198, 42.787147138068995, 46.14330156147767, 49.154330846428806, 51.930911872048085, 54.44746635680955, 56.739032520249964, 58.813954589994765, 60.82437333903542, 62.82057058894431, 64.81107817962551, 66.66013011960419, 68.41494923862808, 69.9661141602253, 71.13918009353473, 72.14422325140247, 72.96745801946268, 73.65944732974806, 74.37954841701773, 74.95592278123372, 75.35587226281275, 75.67235743549098, 75.85573562356139, 75.92170759779647, 75.79551451089773, 75.52516668135407, 75.31819998256871, 75.10397659526176, 74.86539195011886, 74.64537223093238, 73.98774251382429, 73.07972180118124, 72.09105332141901, 71.21812136680528, 70.43554434078303, 69.89483958176699, 69.28906789862091, 68.51887942059189, 67.41929041977963, 66.07311126476922, 64.61410310868864, 62.74373633569871, 60.57761629328207, 58.277547025692115, 55.73592734918522, 53.09755751410075, 50.47946528098994, 47.76992720621959, 45.24521417164748, 42.897647722177375, 40.59704589369985, 38.38377454121235, 36.00493246455896, 33.44115726748648, 30.930119717052527, 28.121211617087738, 25.004641101774627, 21.69719474902122, 18.252718832785252, 14.77319123282717, 11.200446933602729, 7.515468467102811, 3.8940992483075485, 0.27226704541165314])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.232206625491772) // Theoretical value: 6.272912834316466, error: -0.65%
    testCurvePeak(curveMetrics, 9.169664010301162) // Theoretical value: 9.328511855350165, error: -1.70%
    testCurvePeakPosition(curveMetrics, 0.4430379746835443) // Theoretical value: 0.45569620253164556, error: -2.78%
    testCurve(curveMetrics, [0.9453563771574732, 1.1861154550201973, 1.495148941131093, 1.854827892307482, 2.252953794314601, 2.6642634630532536, 3.0857606609864847, 3.504910193367556, 3.923637412960174, 4.333907376067899, 4.732258260515385, 5.115164295934687, 5.479833543559059, 5.827105782249877, 6.140685404432993, 6.431605082739019, 6.697190770891741, 6.940881201408374, 7.163412609197081, 7.379924620985255, 7.595636608550111, 7.810909870339071, 8.012417825180286, 8.204850831406455, 8.377446787063413, 8.512974500235348, 8.632323545568319, 8.733902865067764, 8.822586408426748, 8.91387524064287, 8.99088909642273, 9.050035823221108, 9.100706048877587, 9.137727971420606, 9.163174068643567, 9.169664010301162, 9.162197305094983, 9.16141538379626, 9.15976566893909, 9.155472257231333, 9.15250601522314, 9.105535831897518, 9.03352345407383, 8.952991460256328, 8.883299821839453, 8.822095268351902, 8.784896044150562, 8.741591627873031, 8.682187324514233, 8.589893593225435, 8.472386927963262, 8.342895984414172, 8.171935089726551, 7.971557649082847, 7.757540739630357, 7.5185267137063345, 7.268156956978354, 7.018410401983645, 6.758555499808614, 6.516896290909892, 6.292650966269383, 6.072876481600089, 5.860821894027162, 5.631351649066214, 5.3833237430077645, 5.140661223253761, 4.868034472234466, 4.563957774806934, 4.2390900532308695, 3.898935431447253, 3.5544324269523138, 3.200017806718554, 2.8338146817277545, 2.47319364707115, 2.1110406376802358, 1.764880846640785, 1.4487445779519035, 1.1509456345067024, 0.8812271200591977, 0.6382310207715207])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_11 (velocity) and Impulse_Theoretical_03 (acceleration) of CurveMetrics.test.ts
   */
  test('RandomAndSystematic_CurveFidelity_03: Test with the dromedaryLeft', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.systematicPlusRandomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.2399194992878) // Theoretical value: 116.2211317670387, error: 0.016%
    testCurvePeak(curveMetrics, 131.62122532215716) // Theoretical value: 131.57781622570928, error: 0.033%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.50351652187253, 97.44739319314154, 97.44540934618311, 97.50397506960837, 97.624287489057, 97.79941974835019, 98.02772558208376, 98.31687443755985, 98.67574203585701, 99.08453155039456, 99.5326937422617, 100.01918012578051, 100.54132524531411, 101.09450357648103, 101.67955528418565, 102.28695312572745, 102.91659990869482, 103.5679881478697, 104.2336844553069, 104.90977870580718, 105.60350721172136, 106.29233511362446, 106.98214965937899, 107.67377451274427, 108.37265467416887, 109.08765097137439, 109.8170470282609, 110.546973051549, 111.26859164799168, 111.97625717442776, 112.6709874715205, 113.33939285111194, 113.98734604210546, 114.60853534016599, 115.2189678095603, 115.82088759486237, 116.4177275461758, 117.01077051826144, 117.58432369844542, 118.13120197894762, 118.64100528386655, 119.12699659195624, 119.595441242368, 120.02364256186786, 120.41389183029821, 120.77490370563919, 121.12495076469583, 121.48848786746305, 121.87407288713229, 122.27167223190827, 122.67163638350252, 123.07872941539273, 123.51616633317735, 123.98779568484957, 124.49319471163972, 124.99394722553603, 125.46414524785484, 125.91134017015503, 126.34279346780477, 126.77712957498926, 127.21246833720545, 127.64277269602161, 128.04460508776384, 128.42785158598406, 128.8248651250218, 129.2255576471278, 129.62826864891954, 130.00537704169648, 130.3292487796529, 130.60523259007698, 130.8516915763832, 131.07341647755948, 131.27025472295435, 131.43247732858433, 131.53965013995114, 131.59567316126697, 131.62122532215716, 131.6109099815245, 131.56908222686639, 131.4887690962741])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.331162184714216) // Theoretical value: 49.84393337387397, error: -3.04%
    testCurvePeak(curveMetrics, 72.93807100231368) // Theoretical value: 73.8347843312229, error: -1.21%
    testCurvePeakPosition(curveMetrics, 0.3333333333333333) // Theoretical value: 0.32432432432432434, error: 2.78%
    testCurve(curveMetrics, [2.5910821392732166, 6.198642317655658, 10.408052843484217, 14.998632130173545, 19.7016921989022, 24.46978155027113, 29.168628896638662, 33.69181318064983, 38.043895122855375, 42.21431038427511, 46.17016299504515, 49.88823606322585, 53.322458184593955, 56.3183283408992, 58.940997852493474, 61.256909469497224, 63.28038084204499, 65.03000767749286, 66.6265895936353, 68.12564265367274, 69.50835100756365, 70.6847993242977, 71.71173811520421, 72.4891596918746, 72.86574361242036, 72.93807100231368, 72.78161792355331, 72.4542451126325, 71.98717265547089, 71.31251862068518, 70.48474734809903, 69.52526564866987, 68.35579681055954, 66.95761423372407, 65.30250383522407, 63.468414829307406, 61.632624036445556, 59.867110193770685, 58.01922038779405, 56.16875934155508, 54.16219341497828, 51.99032155415977, 50.02048533189862, 48.48636779072025, 47.44937757519854, 47.11195695458867, 47.206888292227255, 47.592357995594426, 48.30710981577003, 49.245565504092696, 50.47547133869181, 51.43626820889117, 52.25075697835287, 52.88097196993749, 53.13887441844298, 53.24213212962805, 53.138332868165556, 52.709744572509315, 52.179622433314506, 51.56808959831024, 50.578730011852244, 49.429035295650415, 47.9094896190875, 46.161820844565696, 44.18071188220752, 41.844804594097006, 39.009745194973654, 35.632260004635505, 31.974301343769774, 28.048482030734764, 23.870907928416003, 19.384918861282955, 14.84915396551661, 10.114391715708507, 5.488810817855971, 1.13615501450864])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.207581216935775) // Theoretical value: 6.269968990381786, error: -1.00%
    testCurvePeak(curveMetrics, 8.751388003637732) // Theoretical value: 8.85566398113113, error: -1.18%
    testCurvePeakPosition(curveMetrics, 0.34177215189873417) // Theoretical value: 0.34177215189873417, error: 0%
    testCurve(curveMetrics, [1.110815953083969, 1.3984764208051956, 1.7595468148650864, 2.1822783974698368, 2.644611532275739, 3.1194933660539057, 3.6021421962476277, 4.0793071009552975, 4.540558105797657, 4.985899094910799, 5.414035344885077, 5.821661509658281, 6.206402702412963, 6.563548386679675, 6.877665861406758, 7.155056385461211, 7.402378247379306, 7.621062117066654, 7.812793723948724, 7.989573548294294, 8.157147138683472, 8.313065111554309, 8.448475613390947, 8.569081137366506, 8.66501338188115, 8.721360712929961, 8.747753973696666, 8.751388003637732, 8.737819018658014, 8.71001616274047, 8.661204861190406, 8.596466417101109, 8.51809158594625, 8.418061778498478, 8.294932942176713, 8.145938478686595, 7.978973295218752, 7.811816632068591, 7.6512292151168095, 7.481718800792621, 7.31096730587237, 7.1239714465074515, 6.919981632046868, 6.735109218519305, 6.59279966772354, 6.499441827899145, 6.475823525611616, 6.495906220634938, 6.545748119047375, 6.628939245249592, 6.734630652449727, 6.869745095928567, 6.978860567918815, 7.074393466888904, 7.152542408393478, 7.193344803982685, 7.217807601310005, 7.2209020997549045, 7.19105601490382, 7.151178733960101, 7.103228102463385, 7.01734830876405, 6.914588645542874, 6.774272937531908, 6.611582818366078, 6.425677209292045, 6.204357580408003, 5.9323131079888975, 5.604341001288785, 5.246817871382798, 4.861573183379074, 4.45036454508307, 4.00751152075911, 3.558593572239462, 3.088024668952185, 2.6267723805264627, 2.1918783353181324, 1.7779337118381358, 1.3930601410523025, 1.0362469870885318])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_12 (velocity) and Impulse_Theoretical_04 (acceleration) of CurveMetrics.test.ts
   */
  test('RandomAndSystematic_CurveFidelity_04: Test with the dromedaryRight', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.systematicPlusRandomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.19479932873955) // Theoretical value: 116.175936813199, error: 0.016%
    testCurvePeak(curveMetrics, 131.70264402734142) // Theoretical value: 131.6560112556578, error: 0.035%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9493670886075949, error: -1.33%
    testCurve(curveMetrics, [97.5015743320655, 97.48453010239439, 97.53429417444444, 97.6572768100657, 97.85260548648085, 98.10943360948743, 98.4313969755921, 98.82390991603381, 99.27372537856931, 99.76939413007591, 100.29753981900404, 100.8532712738999, 101.42760596420277, 102.02134724021903, 102.6239674613459, 103.23283807890539, 103.84369147416322, 104.45472522933267, 105.05908772223381, 105.64974226483974, 106.22084911217536, 106.76337764601885, 107.27433688141053, 107.7581043865543, 108.2222417698377, 108.68017736917227, 109.13273232852788, 109.59121710328867, 110.05415663352608, 110.52294647491226, 111.00138449332854, 111.49602191904893, 112.00636350714655, 112.53041815980492, 113.0763912847629, 113.64762454544388, 114.25233734613965, 114.8823277259716, 115.51974154447316, 116.15883012677062, 116.78833610029989, 117.41889910087934, 118.05300937816662, 118.67998977439515, 119.29328763047579, 119.895106409942, 120.4909246098174, 121.1026579705669, 121.73241841554272, 122.371835897361, 122.99572707888024, 123.59807237968317, 124.19095179901649, 124.79088025530626, 125.38440763300957, 125.95063855348593, 126.46532512250235, 126.93627907181974, 127.3730543119924, 127.79982324523564, 128.21270667860063, 128.6181196598273, 128.99040578588074, 129.33531909648875, 129.67848296615176, 130.02090707595124, 130.3546371364636, 130.66356985046843, 130.91563894920802, 131.1172973785604, 131.2896059554701, 131.43804691519009, 131.56411259162087, 131.65897873208354, 131.70264402734142, 131.70109505425577, 131.67793362780128, 131.62870745317497, 131.5560786348434, 131.4544961897334])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 75, error: 0%
    testCurveAverage(curveMetrics, 48.95710492407077) // Theoretical value: 49.9324676067311, error: -1.95%
    testCurvePeak(curveMetrics, 70.80940787829094) // Theoretical value: 71.76142805053536, error: -1.33%
    testCurvePeakPosition(curveMetrics, 0.6486486486486487) // Theoretical value: 0.581081081081081, error: 11.63%
    testCurve(curveMetrics, [3.1747434125084646, 6.745830478367934, 11.037427551806058, 15.858640101525403, 20.937178578836857, 26.06978052350291, 31.040690077631965, 35.69531115540617, 39.89332892726684, 43.61736812670694, 46.93129843274137, 49.80766254763722, 52.274569963400836, 54.27788281749184, 55.70058667258136, 56.544434718506196, 56.9333908098523, 56.75856499313148, 56.2399923212464, 55.53002229413777, 54.71891199511301, 53.8640603547465, 52.999238757477194, 52.229182670747804, 51.53372068661813, 50.98048187102964, 50.68618382445073, 50.71888739063249, 51.098633327192154, 52.06339880819764, 53.4279469569533, 54.980021146270424, 56.640279687696776, 58.416865962632016, 60.155862900148605, 61.81318362058443, 63.27829136805465, 64.60431814957042, 65.84794182850463, 67.06437176150824, 68.26479362098607, 68.96858401809912, 69.25958273012643, 69.48303575294948, 69.75093343756453, 70.01773699875234, 70.46728083454602, 70.7252155383876, 70.80940787829094, 70.56468376253058, 69.97368128525952, 69.16525704543896, 67.85030267966023, 66.21265273349478, 64.35438406857011, 62.17430859229146, 59.87451004545463, 57.54645152707595, 55.03288469612514, 52.64913073652375, 50.40118803570577, 48.13404584695707, 45.91959089909914, 43.47914737538686, 40.79723112638202, 38.07039631205863, 35.04545216504697, 31.684168676368525, 28.10134556475428, 24.30022188974143, 20.36496073499968, 16.336225280489415, 12.09061778641828, 7.948937553417421, 3.7740345039397707])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.186571824102743) // Theoretical value: 6.262577660549046, error: -1.21%
    testCurvePeak(curveMetrics, 8.86563943766454) // Theoretical value: 8.904776297068125, error: -0.44%
    testCurvePeakPosition(curveMetrics, 0.6075949367088608) // Theoretical value: 0.569620253164557, error: 6.67%
    testCurve(curveMetrics, [1.4581705876198359, 1.8152377390147363, 2.245990781181775, 2.731473747852012, 3.244416452571026, 3.7642271744073152, 4.269405978222658, 4.744621255902384, 5.175531895477405, 5.5601431189431025, 5.904542745583107, 6.205876295041073, 6.466749971478555, 6.681771927949334, 6.83897809877952, 6.93848272720578, 6.992591010376516, 6.990358766410086, 6.953638881545264, 6.897500274881568, 6.830823029467114, 6.759113422730828, 6.685663832021358, 6.621059837367141, 6.563469136096925, 6.520004947760925, 6.502370159594985, 6.517673274078788, 6.56788338075647, 6.676860483411223, 6.826165483114564, 6.994730050666712, 7.17460454202247, 7.366556122609651, 7.555405459346052, 7.736839180024706, 7.900028232806678, 8.050079633481365, 8.19218343526649, 8.331709291561014, 8.469462221041807, 8.557627190583872, 8.604667571186884, 8.644840081518337, 8.689164195029583, 8.733138820637333, 8.79531917530141, 8.838866997758931, 8.86563943766454, 8.859865997081505, 8.819069997107395, 8.755964508830882, 8.641960352300112, 8.495949735285043, 8.32774897410056, 8.12659495107635, 7.911969352707197, 7.69324643069472, 7.454962745413813, 7.2294122823562, 7.017073080584175, 6.802622384161589, 6.5924598168088675, 6.358859593199075, 6.101062062766091, 5.838773360552988, 5.546400139010144, 5.219608648029386, 4.868877548510967, 4.494723738488547, 4.1062279512631825, 3.7076298036091018, 3.286621735672324, 2.875034987524542, 2.458506670208184, 2.058659576437603, 1.6923450709307981, 1.3484738933637175, 1.0339494503144444, 0.7494330344786915])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_13 (velocity) and Impulse_Theoretical_05 (acceleration) of CurveMetrics.test.ts
   */
  test('RandomAndSystematic_CurveFidelity_05: Test with the camel', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.systematicPlusRandomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 115.97234359566278) // Theoretical value: 115.95126256624819, error: 0.018%
    testCurvePeak(curveMetrics, 131.56363096593273) // Theoretical value: 131.523677276151, error: 0.030%
    testCurvePeakPosition(curveMetrics, 0.9746835443037974) // Theoretical value: 0.9746835443037974, error: 0%
    testCurve(curveMetrics, [97.5000536383441, 97.51152497966808, 97.6021533877095, 97.780580032598, 98.05010175487683, 98.40379341997965, 98.84172614894041, 99.36565034178477, 99.96156903561882, 100.60297232501466, 101.2886354515984, 102.00812281236392, 102.7587094363862, 103.53137433673692, 104.31408809740327, 105.10271177076072, 105.89658979096737, 106.68821839402278, 107.47247079646587, 108.24558446331588, 109.00145319255938, 109.73061875895365, 110.42209902666167, 111.07751400576353, 111.7048422852651, 112.30845729427159, 112.8957272781816, 113.44785617470939, 113.94614097690692, 114.37713826318216, 114.7327361653243, 115.00558773272638, 115.19166295412857, 115.2983955706078, 115.33457804327062, 115.3150927885544, 115.26001488467165, 115.20124597614124, 115.17952686761302, 115.19485036157752, 115.25689716407213, 115.37948955106211, 115.57137995395563, 115.82649647883045, 116.13594423628282, 116.50759405648444, 116.92522483159138, 117.393606740243, 117.90133356392369, 118.4422866613229, 119.01290096433803, 119.60475689016647, 120.22837097270678, 120.88327398548836, 121.56077053389174, 122.23583784817521, 122.88697866365914, 123.51896345528667, 124.13254970461469, 124.74052883536785, 125.34177783955533, 125.93291874017586, 126.49469037452309, 127.03764823121696, 127.58574137779567, 128.12814881207072, 128.6580149785006, 129.158319954942, 129.60630738586593, 130.0011989107457, 130.35841129030223, 130.6784535776732, 130.96058959435464, 131.19499528549008, 131.36429578137563, 131.47753994466714, 131.54525820487368, 131.56363096593273, 131.5371895680448, 131.4650027278252])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 78) // Theoretical value: 77, error: 1.30%
    testCurveAverage(curveMetrics, 46.56092109824623) // Theoretical value: 48.77198966975029, error: -4.53%
    testCurvePeak(curveMetrics, 75.2665901906177) // Theoretical value: 79.53987275969335, error: -5.37%
    testCurvePeakPosition(curveMetrics, 0.2077922077922078) // Theoretical value: 0.21052631578947367, error: -1.30%
    testCurve(curveMetrics, [6.663582701031155, 11.236905962944267, 16.693459653128777, 22.83097177996412, 29.24660883067837, 35.73564899983916, 42.053046270887606, 47.96677853123152, 53.29643018716658, 57.911856592165066, 62.17549995706202, 65.92678069315264, 69.16129606715806, 71.79923190352243, 73.63898169876518, 74.72808668392602, 75.2665901906177, 75.21772796558867, 74.71730314644013, 73.8265390232287, 72.57675328423474, 70.8851459195564, 68.72641438126479, 66.17073678501747, 63.117353614087364, 59.47561657550025, 55.03971306046512, 50.055314138665864, 44.64543121477077, 39.00568366675469, 33.25378844442715, 27.63263454450994, 22.344861163272117, 17.563111456921114, 13.517937238654588, 10.495305612295628, 8.908203566348698, 8.832215661780996, 10.269661482015833, 12.888300777782645, 16.496586973803048, 20.716064340628396, 25.33326695760903, 30.25436592621481, 35.37281406339415, 40.543322833452414, 45.69226700448824, 50.47664473732217, 54.636533484535086, 58.349069301424855, 61.753365129152485, 64.90566040204021, 67.35159234906945, 69.2152090507633, 70.51113357391283, 71.27714597804479, 71.66109762349794, 71.77168657713061, 71.42660112940933, 70.80203287604476, 69.97089685969043, 68.71320144152419, 67.23232171065477, 65.24835257997279, 62.97149037772542, 60.389519921536966, 57.414309939861475, 53.88286705466851, 49.77593465122736, 45.25149467798711, 40.32455437749895, 35.109941591658284, 29.47696107501437, 23.761087188890333, 17.90012707978173, 12.144248383019455, 6.6706700970665835, 1.4698969166638582])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.156597778265969) // Theoretical value: 6.257457779907478, error: -1.61%
    testCurvePeak(curveMetrics, 9.014532033529045) // Theoretical value: 9.328341998646504, error: -3.36%
    testCurvePeakPosition(curveMetrics, 0.7215189873417721) // Theoretical value: 0.7215189873417721, error: 0%
    testCurve(curveMetrics, [1.8073734294350903, 2.2654314385714347, 2.813753655390527, 3.432300521672971, 4.08083723066115, 4.738725302572789, 5.381458744675857, 5.985880424328936, 6.533627464281837, 7.011063332030381, 7.45445972806521, 7.847509071096844, 8.18972098268037, 8.472898784726242, 8.676572872336724, 8.805403415085165, 8.879401449485625, 8.894697801930999, 8.864752891200736, 8.795593291155765, 8.690188015803088, 8.539990393815666, 8.342162673245284, 8.103754099522426, 7.8148754480481735, 7.46655798072865, 7.038389118681422, 6.554441995839297, 6.0265047549757504, 5.473770664952936, 4.907779022952335, 4.352620999192963, 3.8284531508505437, 3.3527510605949757, 2.9488301526121834, 2.645725604971197, 2.4853332765837592, 2.4761021859181382, 2.6193902845562604, 2.8819395454570826, 3.2448442436170337, 3.670605642846684, 4.138103819252704, 4.637787337441484, 5.158754587957672, 5.686694286916566, 6.213798118675361, 6.705879767548346, 7.136615439808262, 7.523576960036163, 7.880600675269973, 8.213086726109227, 8.475865780060387, 8.68135569601802, 8.830781387337874, 8.927201756019386, 8.984781695028982, 9.014532033529045, 8.998217214640878, 8.95384868323651, 8.888689010874224, 8.78061206107832, 8.649386796998556, 8.467304544218255, 8.256131609693927, 8.014314628832711, 7.7328178253999145, 7.394793347292399, 6.997595302089234, 6.556996537132272, 6.074966316786851, 5.5630051803192595, 5.007998841169838, 4.443211354935635, 3.861861536313736, 3.2892686550849985, 2.7435000881555265, 2.223482572555332, 1.7343873754429322, 1.2895445648662855])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_14 (velocity) and Impulse_Theoretical_06 (acceleration) of CurveMetrics.test.ts
   */
  test('RandomAndSystematic_CurveFidelity_06: Test with the alps', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.systematicPlusRandomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.33505343537244) // Theoretical value: 116.31901112356518, error: 0.014%
    testCurvePeak(curveMetrics, 131.67987869273836) // Theoretical value: 131.63400356610939, error: 0.035%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9620253164556962, error: -1.32%
    testCurve(curveMetrics, [97.50552144470544, 97.45854801117211, 97.46875305764297, 97.5457990003163, 97.68658434130323, 97.87382707677625, 98.11104553596846, 98.40892258184468, 98.76034445171206, 99.15690156147022, 99.58109453351457, 100.02569835451604, 100.48289540716351, 100.95060319011213, 101.42836283876505, 101.9122486876579, 102.39698108473038, 102.87698112545274, 103.35665961105246, 103.84449479489797, 104.33394251096729, 104.8287593501264, 105.34246304496133, 105.8901782902106, 106.48065239284688, 107.12365099011691, 107.81643311502188, 108.549466454651, 109.3113525946867, 110.08252673194522, 110.87272379596322, 111.66473545414772, 112.44791192159335, 113.21855575539564, 113.99594528186321, 114.7854732870129, 115.58668799797351, 116.39371954147362, 117.18793002833252, 117.96736008070309, 118.72232648299052, 119.45222234181449, 120.16515625155853, 120.84432494028886, 121.47720407352517, 122.07514033162693, 122.64723394087486, 123.20834680397309, 123.76072668038984, 124.28682676489063, 124.76726782363767, 125.20619341738785, 125.63183184143395, 126.0538221472383, 126.47094758289313, 126.86795137920399, 127.21774007347778, 127.53581347625655, 127.84175272596895, 128.15698486560555, 128.48357284902008, 128.80977001509413, 129.11023421886904, 129.39464337054156, 129.69342953444948, 130.00041735728794, 130.31417360576927, 130.60959954608575, 130.84988207302135, 131.045407550598, 131.21664801728917, 131.36993611554786, 131.50777547736385, 131.6135736416628, 131.66777808330312, 131.67987869273836, 131.66843426881724, 131.6280167453867, 131.56562633416274, 131.472928076983])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.51154113086541) // Theoretical value: 49.924977130234495, error: -2.83%
    testCurvePeak(curveMetrics, 83.93708758755456) // Theoretical value: 87.16166291612296, error: -3.70%
    testCurvePeakPosition(curveMetrics, 0.4666666666666667) // Theoretical value: 0.4594594594594595, error: 1.57%
    testCurve(curveMetrics, [0.27297704912710485, 3.1913193398685635, 6.759166220087473, 10.728616232236908, 14.935873396622888, 19.215266583122027, 23.3963802355501, 27.291566349036138, 30.879925318006325, 34.05544686775969, 36.881527767491974, 39.367584817693505, 41.50664401450091, 43.33225628382126, 44.75517776939196, 46.01864565709165, 47.18542707380247, 48.267907747241075, 49.428069113291144, 50.89273186822873, 52.81957509963095, 55.30774849555125, 58.071391441894754, 60.983806574088774, 63.96081403180795, 66.82723100299344, 69.6681039677348, 72.32788979177984, 74.79780445297398, 77.20009224700493, 79.29665190726871, 81.0379456021824, 82.33417418424409, 83.20051887026202, 83.71650117522026, 83.93708758755456, 83.81921715320142, 83.49615175952343, 82.94930343863939, 82.18458796477718, 81.11793300844805, 79.42337690992501, 77.3455216619462, 75.01253925586823, 72.64104467868349, 70.21972275349425, 67.9140512692778, 65.52611015999763, 62.95925221092072, 60.35659379777702, 57.86194535597255, 55.58938642169106, 53.22294850019223, 50.92782257255717, 48.67915227368288, 46.56329221050281, 44.727333915122585, 43.21969785743638, 41.87312828230813, 40.75919851080262, 39.88207750022816, 38.93191622485918, 37.93246392423546, 36.6438092386529, 35.18329491832233, 33.55834769972651, 31.60755668333692, 29.153766070707192, 26.303464646852856, 23.139472249164566, 19.768901896217635, 16.252100482865927, 12.466457157121354, 8.594909620544431, 4.561801007340348, 0.6576285666821526])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.2153111197453335) // Theoretical value: 6.271969304280637, error: -0.90%
    testCurvePeak(curveMetrics, 9.992971913367882) // Theoretical value: 10.318798349535713, error: -3.16%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [1.1678017088651078, 1.4588291840731793, 1.816209281627058, 2.2153536013459165, 2.6397971827875133, 3.0725569625050113, 3.4966634184156176, 3.8935937246027614, 4.261100275074268, 4.588384918393356, 4.881388438766598, 5.140888505509132, 5.366005082686787, 5.560050324120145, 5.7140832918960145, 5.852359499222869, 5.981034362630942, 6.101210287869292, 6.229209353373575, 6.387947417441243, 6.593047206498094, 6.854528649043996, 7.144120625188457, 7.449531922433778, 7.762572997159239, 8.065977193377382, 8.368211070865831, 8.65348132742114, 8.920630974530507, 9.181395726173609, 9.412205739261093, 9.607652047814245, 9.758459468306986, 9.866042225459932, 9.938880677061157, 9.982629250310733, 9.992971913367882, 9.983091002326457, 9.950605191060808, 9.896043864551913, 9.810707269677216, 9.661935958492018, 9.474435178454002, 9.260539041039747, 9.04154916996193, 8.81664413325187, 8.602640983274998, 8.380156565370823, 8.139578798756885, 7.894706907544752, 7.659346230355694, 7.445024805960664, 7.220951806205235, 7.003950273153049, 6.791494057377493, 6.591761387634592, 6.4186433558972595, 6.277449195605826, 6.1520298759669725, 6.050205972965759, 5.972460498075762, 5.887417204361537, 5.796668235679287, 5.676493327436493, 5.539581998454141, 5.386488148590475, 5.201011549606877, 4.964633884017362, 4.686854949178311, 4.376282006467054, 4.044275198061437, 3.6970718402874976, 3.322475596871409, 2.9382730406164783, 2.536270786501104, 2.1458453903383123, 1.780501700628333, 1.43493592882812, 1.1144017191268967, 0.8226497161332931])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_15 (velocity) and Impulse_Theoretical_07 (acceleration) of CurveMetrics.test.ts
   */
  test('RandomAndSystematic_CurveFidelity_07: Test with the artificialStroke', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.systematicPlusRandomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 118.09715594207134) // Theoretical value: 118.08210601480499, error: 0.013%
    testCurvePeak(curveMetrics, 132.08172367078583) // Theoretical value: 132.00975548138237, error: 0.055%
    testCurvePeakPosition(curveMetrics, 0.8888888888888888) // Theoretical value: 0.9012345679012346, error: -1.37%
    testCurve(curveMetrics, [97.48234406449255, 97.42095474393481, 97.40703687961778, 97.43838806443372, 97.5188497032264, 97.66206902531962, 97.88422993670483, 98.17161465069893, 98.50564110044431, 98.89013956598555, 99.32273261948751, 99.7976362177111, 100.31267917607323, 100.86160824425991, 101.44415752605715, 102.06151901133654, 102.7020897742521, 103.3677691836383, 104.05713620973631, 104.75469363971615, 105.46432617567376, 106.19316572463686, 106.94679825964283, 107.73008485146363, 108.53743417974715, 109.36087587999941, 110.19314164719015, 111.01713576935163, 111.8431701968833, 112.66265810115749, 113.47355924150872, 114.26782960894411, 115.068736894106, 115.87942275056196, 116.70008001625592, 117.52831439012812, 118.3417642483762, 119.13446460444243, 119.90441594715321, 120.64626778606487, 121.37000734666026, 122.05520215055992, 122.69290709552865, 123.28852752303675, 123.86409398097106, 124.43892687120763, 125.01267708426963, 125.58000757873253, 126.11474698566627, 126.61579814644779, 127.10633871945828, 127.59244430937486, 128.06648705316212, 128.5044942713974, 128.87987234920877, 129.2041726904598, 129.4939622635771, 129.77530992248717, 130.04969756785846, 130.3144158309094, 130.54465106452798, 130.74533528277465, 130.94858106054346, 131.15955064989953, 131.37141692808584, 131.56444914264475, 131.70496362816357, 131.80075991416336, 131.87921643951668, 131.95040409200436, 132.01918078874348, 132.06847700796058, 132.08172367078583, 132.06603170923762, 132.04256644442933, 132.0111592768639, 131.96794662796793, 131.90391953492218, 131.79171286356282, 131.63378469807753, 131.45355547585103, 131.28037559773324])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 72) // Theoretical value: 71, error: 1.41%
    testCurveAverage(curveMetrics, 52.30279713516586) // Theoretical value: 53.423596358207, error: -2.10%
    testCurvePeak(curveMetrics, 87.76733076578198) // Theoretical value: 90.6120080005848, error: -3.14%
    testCurvePeakPosition(curveMetrics, 0.43661971830985913) // Theoretical value: 0.4714285714285714, error: -7.38%
    testCurve(curveMetrics, [1.0733949441787252, 4.894443724739278, 9.010321930543885, 13.420664339704798, 17.994608422183745, 22.774699547548625, 27.642109266492618, 32.455960162577504, 37.132765203000936, 41.616179162192054, 45.9095526886717, 49.827252864903045, 53.385742369747355, 56.68008853514063, 59.74263249187647, 62.599450569806194, 65.31666546815026, 67.97899298760609, 70.61011799315814, 73.11395060990287, 75.487447826928, 77.68054033048348, 79.47091936528432, 81.01608757354259, 82.37095244713431, 83.54018346588273, 84.747976800888, 85.73053681020865, 86.5385779700168, 87.17162350298507, 87.63666157163196, 87.76733076578198, 87.6185829202725, 87.18763866660736, 86.57643226603729, 85.8461846344731, 84.91217465255801, 83.67446017047953, 81.89054294806989, 79.71730714103892, 77.38464794949574, 75.13823655674099, 72.9636945624046, 71.119994655302, 69.2280690869326, 67.19125622061736, 64.98223271231564, 62.594145527719895, 60.22568827949546, 57.66463547769248, 54.79908746005505, 51.85431062027073, 48.784963227287, 45.724455711729, 42.73292879501286, 39.76047226300188, 37.09565103772371, 34.66391479152725, 32.42358396910878, 30.388513148844574, 28.25118422296863, 26.037427798071533, 23.94064212990306, 21.659392352067766, 19.125365791693074, 16.48890375060047, 13.917634608659426, 11.34041479643824, 8.715704297689218, 6.014739032246583, 3.3200013550358416, 0.5077464308605975])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 6.166311114991184) // Theoretical value: 6.190939989990178, error: -0.40%
    testCurvePeak(curveMetrics, 10.382054977775407) // Theoretical value: 10.748237018397049, error: -3.41%
    testCurvePeakPosition(curveMetrics, 0.4074074074074074) // Theoretical value: 0.4444444444444444, error: -8.33%
    testCurve(curveMetrics, [0.923243645384848, 1.246397367269214, 1.6285589453309823, 2.0412914217463296, 2.4846491680840477, 2.94585555782886, 3.4295560350724315, 3.9235452557989374, 4.413295521395542, 4.890551906307193, 5.349631551708363, 5.790746291891935, 6.195276465512935, 6.564733489931817, 6.908640524469985, 7.230278217050882, 7.53198625969077, 7.820441361076586, 8.104100117511136, 8.384955478579428, 8.6534912913967, 8.909590888573243, 9.148395790341706, 9.347792030615308, 9.523416690205385, 9.680570785365187, 9.819539037400704, 9.962313216004258, 10.08275926618712, 10.185722722014779, 10.271096429135028, 10.339354270536663, 10.374476492962595, 10.382054977775407, 10.36182261936687, 10.32392139020267, 10.273848819666512, 10.202945100092919, 10.101136636081934, 9.943981807819442, 9.74746062632982, 9.533977552810825, 9.327841835024621, 9.12775233271356, 8.960269044150131, 8.788015967498696, 8.601306494489926, 8.3972442465419, 8.174348352970696, 7.952462154068042, 7.711036737275947, 7.439053285962634, 7.158824947012481, 6.86506945143562, 6.570307126308017, 6.280899327228494, 5.992352981571666, 5.734358133258303, 5.499496839055598, 5.283510859089949, 5.087007656643745, 4.879353717530595, 4.664139558510136, 4.460887222585204, 4.239208984665167, 3.991643801482211, 3.732173323815445, 3.4778185585685533, 3.222321452906353, 2.9618417991844734, 2.693653865422484, 2.4254729145222753, 2.144386107878183, 1.8734847658867873, 1.6303344345893993, 1.386763526146801, 1.1567183677247077, 0.9287921069564564, 0.706600124873298, 0.5052179813337794, 0.3680799830879198, 0.26005803677947936])
  }, 60000)

  /**
   * Perfect values from Impulse_Theoretical_16 (velocity) and Impulse_Theoretical_08 (acceleration) of CurveMetrics.test.ts
   */
  test('RandomAndSystematic_CurveFidelity_08: Test with the cleanSimulatorDrive', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicPlusRandomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.36966433404625) // Theoretical value: 116.35273976235646, error: 0.015%
    testCurvePeak(curveMetrics, 131.79915656084754) // Theoretical value: 131.73077482640673, error: 0.052%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.49571540947697, 97.42445828734463, 97.4001983152624, 97.43141893317477, 97.51598687215065, 97.64221447857946, 97.81354659842009, 98.03622687411436, 98.32544214898493, 98.66272557886319, 99.03601979477233, 99.4448590811057, 99.88587263043422, 100.3571822100771, 100.86160362636525, 101.39674839791405, 101.95748631907611, 102.54060935241944, 103.14173625833354, 103.75695216921645, 104.39344114631302, 105.03126413570396, 105.68079387884683, 106.34037945345761, 107.01727342752292, 107.7200778214592, 108.44294430642321, 109.17741472610658, 109.9161503100334, 110.64209204034626, 111.36749614343569, 112.08050798163242, 112.78451408955607, 113.47224138106037, 114.16227121034194, 114.85830104710726, 115.56720795014428, 116.28399242487205, 116.99134794494296, 117.68718720631068, 118.36023197839324, 119.02249607498374, 119.68185978817456, 120.32213477970532, 120.93335034831625, 121.52237379876175, 122.10152113219505, 122.69179618229498, 123.2913564517246, 123.8908266044902, 124.46968789657024, 125.02286458810596, 125.56388012919342, 126.10880027296287, 126.64376841458073, 127.14967652415532, 127.59900530506036, 128.00096242147066, 128.37066894610956, 128.72942904500178, 129.07690788013764, 129.41603607972147, 129.72144749288864, 129.9991465708019, 130.27478655735612, 130.55260141251793, 130.8251305418888, 131.07633177450546, 131.2735826219557, 131.42074523599865, 131.5411381140753, 131.6430382214097, 131.72733520654134, 131.7867465457816, 131.79915656084754, 131.77126291159323, 131.72774370417886, 131.6626176622197, 131.5809148242095, 131.4758841611121])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.19893714172794) // Theoretical value: 51.50207425225561, error: -2.53%
    testCurvePeak(curveMetrics, 75.92170759779647) // Theoretical value: 77.28766178403413, error: -1.77%
    testCurvePeakPosition(curveMetrics, 0.4520547945205479) // Theoretical value: 0.4583333333333333, error: -1.37%
    testCurve(curveMetrics, [0.47486789764228554, 3.567779574978839, 7.153686438883357, 11.11121135324766, 15.190677780172173, 19.36130788685297, 23.496352371707086, 27.611384625256417, 31.630364390928733, 35.52145363204616, 39.24944421266198, 42.787147138068995, 46.14330156147767, 49.154330846428806, 51.930911872048085, 54.44746635680955, 56.739032520249964, 58.813954589994765, 60.82437333903542, 62.82057058894431, 64.81107817962551, 66.66013011960419, 68.41494923862808, 69.9661141602253, 71.13918009353473, 72.14422325140247, 72.96745801946268, 73.65944732974806, 74.37954841701773, 74.95592278123372, 75.35587226281275, 75.67235743549098, 75.85573562356139, 75.92170759779647, 75.79551451089773, 75.52516668135407, 75.31819998256871, 75.10397659526176, 74.86539195011886, 74.64537223093238, 73.98774251382429, 73.07972180118124, 72.09105332141901, 71.21812136680528, 70.43554434078303, 69.89483958176699, 69.28906789862091, 68.51887942059189, 67.41929041977963, 66.07311126476922, 64.61410310868864, 62.74373633569871, 60.57761629328207, 58.277547025692115, 55.73592734918522, 53.09755751410075, 50.47946528098994, 47.76992720621959, 45.24521417164748, 42.897647722177375, 40.59704589369985, 38.38377454121235, 36.00493246455896, 33.44115726748648, 30.930119717052527, 28.121211617087738, 25.004641101774627, 21.69719474902122, 18.252718832785252, 14.77319123282717, 11.200446933602729, 7.515468467102811, 3.8940992483075485, 0.27226704541165314])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.232206625491772) // Theoretical value: 6.272912834316466, error: -0.65%
    testCurvePeak(curveMetrics, 9.169664010301162) // Theoretical value: 9.328511855350165, error: -1.70%
    testCurvePeakPosition(curveMetrics, 0.4430379746835443) // Theoretical value: 0.45569620253164556, error: -2.78%
    testCurve(curveMetrics, [0.9453563771574732, 1.1861154550201973, 1.495148941131093, 1.854827892307482, 2.252953794314601, 2.6642634630532536, 3.0857606609864847, 3.504910193367556, 3.923637412960174, 4.333907376067899, 4.732258260515385, 5.115164295934687, 5.479833543559059, 5.827105782249877, 6.140685404432993, 6.431605082739019, 6.697190770891741, 6.940881201408374, 7.163412609197081, 7.379924620985255, 7.595636608550111, 7.810909870339071, 8.012417825180286, 8.204850831406455, 8.377446787063413, 8.512974500235348, 8.632323545568319, 8.733902865067764, 8.822586408426748, 8.91387524064287, 8.99088909642273, 9.050035823221108, 9.100706048877587, 9.137727971420606, 9.163174068643567, 9.169664010301162, 9.162197305094983, 9.16141538379626, 9.15976566893909, 9.155472257231333, 9.15250601522314, 9.105535831897518, 9.03352345407383, 8.952991460256328, 8.883299821839453, 8.822095268351902, 8.784896044150562, 8.741591627873031, 8.682187324514233, 8.589893593225435, 8.472386927963262, 8.342895984414172, 8.171935089726551, 7.971557649082847, 7.757540739630357, 7.5185267137063345, 7.268156956978354, 7.018410401983645, 6.758555499808614, 6.516896290909892, 6.292650966269383, 6.072876481600089, 5.860821894027162, 5.631351649066214, 5.3833237430077645, 5.140661223253761, 4.868034472234466, 4.563957774806934, 4.2390900532308695, 3.898935431447253, 3.5544324269523138, 3.200017806718554, 2.8338146817277545, 2.47319364707115, 2.1110406376802358, 1.764880846640785, 1.4487445779519035, 1.1509456345067024, 0.8812271200591977, 0.6382310207715207])
  }, 60000)

  /**
   * Perfect values from the impulse stream of BasicCurves.ts, as CurveMetrics.test.ts has no tests at the impulses of a recovery
   */
  test('RandomAndSystematic_CurveFidelity_09: Test with the cleanSimulatorRecovery', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicPlusRandomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 2 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86)

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 237) // Theoretical value: 237, error: 0%
    testCurveAverage(curveMetrics, 113.52666483088491) // Theoretical value: 113.5225495386313, error: 0.0036%
    testCurvePeak(curveMetrics, 131.46162999150792) // Theoretical value: 131.16432426900144, error: 0.23%
    testCurvePeakPosition(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurve(curveMetrics, [131.46162999150792, 131.27491567799862, 131.096368302408, 130.94651400806413, 130.76923944099784, 130.5370797626806, 130.25398333814476, 129.97553150987497, 129.75561599253604, 129.60227454442912, 129.46254896683607, 129.2923018241211, 129.09291785585626, 128.91118785735893, 128.77670113259413, 128.68613961218944, 128.58497106549413, 128.43586742715013, 128.24495264232365, 128.04557154071824, 127.8843868838595, 127.76575957101193, 127.64920133502544, 127.49618207902014, 127.30692128192555, 127.12256297141359, 126.96742243079478, 126.83743986011169, 126.70977471764935, 126.54352168617746, 126.32842776468668, 126.11624825750982, 125.93841980116432, 125.7962331834485, 125.66458120411572, 125.51370730553327, 125.33629418354056, 125.16198931702813, 125.01444256442872, 124.88849818944342, 124.76538201436249, 124.61475355192565, 124.42772667226085, 124.24050702720366, 124.07853777622022, 123.94325406542784, 123.80787881641618, 123.65160322022116, 123.46997237759803, 123.2917355931871, 123.13733289330203, 123.00875281806158, 122.88314919458328, 122.73398952480771, 122.55882831160739, 122.38180497901276, 122.2261247713951, 122.1018487289057, 121.9806730453103, 121.84679739262603, 121.6958172822125, 121.5505191495306, 121.41816874950419, 121.3014774920968, 121.16809626038197, 121.00708796926007, 120.81470968846968, 120.61701589464411, 120.42508333097108, 120.25259596290749, 120.09110186731903, 119.91677278033656, 119.73971704454064, 119.57650092540135, 119.44222964572835, 119.33538869514778, 119.23975401900552, 119.13044053980735, 118.99706108471214, 118.86043298594193, 118.73199651197042, 118.61348923280673, 118.48330591404965, 118.32492786998456, 118.14233915833496, 117.9541976299249, 117.78661671694894, 117.63586691210055, 117.49345697561586, 117.33366615602051, 117.15383323834956, 116.97747262232025, 116.82006677588964, 116.68023917703066, 116.53411317545897, 116.37650544443538, 116.20644999114386, 116.04072433387203, 115.89564621462496, 115.76747109193687, 115.64586325827503, 115.51080198301493, 115.36556456833091, 115.22279860463686, 115.09343373075927, 114.9750844002373, 114.85543511136288, 114.72786436796899, 114.59396853952339, 114.45919415470708, 114.32707180557486, 114.20264646771057, 114.06605073110849, 113.90963564662464, 113.73182569657718, 113.5469072863509, 113.36166873984746, 113.17107252301896, 112.9830053686306, 112.7952370344509, 112.61475782344458, 112.45451464485582, 112.32183429090033, 112.21578024553105, 112.12233817114489, 112.03448207599209, 111.94361660131646, 111.84901703920325, 111.74407570197869, 111.6195131346162, 111.47936393187355, 111.32472093960665, 111.16459949092201, 111.00535996851274, 110.85556291793633, 110.71883682728804, 110.59017438246511, 110.46661054626402, 110.34576287470436, 110.22372332083098, 110.09488865156169, 109.96321661020956, 109.82799778545983, 109.68820853456914, 109.54774239268477, 109.4050581215254, 109.26558459318571, 109.12491704219705, 108.97989075991173, 108.82935495667839, 108.67936292165949, 108.52857459266914, 108.3807043650544, 108.23848113748546, 108.09809703617155, 107.9564843991296, 107.81600147403162, 107.68016464821275, 107.54823873489384, 107.41721783416727, 107.2890530262483, 107.16669346583826, 107.04943780611804, 106.93625425771931, 106.82429796579828, 106.7027546709054, 106.56762016105047, 106.41681371689178, 106.25458728032241, 106.08925505823285, 105.92029356644414, 105.75545733463142, 105.60049313427726, 105.4652183415973, 105.35028581159649, 105.25495416734749, 105.16340886458138, 105.06814516508493, 104.96819492466324, 104.86263668438315, 104.74631758022909, 104.61773365470188, 104.470360530689, 104.30922922543725, 104.1410953937551, 103.9796514302401, 103.8255758567993, 103.68133938925665, 103.5357827891536, 103.39380166581198, 103.26001553348821, 103.13490627496134, 103.01808325884346, 102.90229773045257, 102.78665082392413, 102.66566934726784, 102.54091045748063, 102.42234413773548, 102.30729894970482, 102.18520497285809, 102.04935093090776, 101.90023120031786, 101.74384916336358, 101.58332607474907, 101.43501365885122, 101.29388781163871, 101.15927426482043, 101.03199356699207, 100.91724150520062, 100.81930422891364, 100.73887812553491, 100.65993141568913, 100.56569180708567, 100.45260223709631, 100.32836927979702, 100.19937198241018, 100.07821049356707, 99.95219090516072, 99.8159254802568, 99.66546441835013, 99.51263410737305, 99.36649977610374, 99.23024296824372, 99.09426479976968, 98.94329920255313, 98.78477478771529, 98.63116336766801, 98.50474848042867, 98.4044299942104, 98.31818576988822, 98.22682685209864, 98.12303997938761, 98.01230255059482, 97.90828724231893, 97.80558829763368, 97.69951990805563, 97.59222597255066])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurveAverage(curveMetrics, undefined) // Theoretical value: undefined
    testCurvePeak(curveMetrics, undefined) // Theoretical value: undefined
    testCurvePeakPosition(curveMetrics, undefined) // Theoretical value: undefined
    testCurve(curveMetrics, [])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 237) // Theoretical value: 0
    testCurveAverage(curveMetrics, 0.06032142352818302) // Theoretical value: undefined
    testCurvePeak(curveMetrics, 0.7497707905351869) // Theoretical value: undefined
    testCurvePeakPosition(curveMetrics, 1) // Theoretical value: undefined
    testCurve(curveMetrics, [0.5722927147820409, 0.31919765475811057, 0.10712135354770758, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.07753391934643572, 0.15743021674567714, 0.24098305244141516, 0.2476098688071855, 0.2295372980996897, 0.21780807296738924, 0.20080127995423735, 0.20385848391647676, 0.1991706409787406, 0.1776584161596333, 0.12873225881606154, 0.07467767203912223, 0.025115231082672773, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.01983666165793263, 0.02849278165762148, 0.049552106132137785, 0.06127494304414771, 0.07574200599571146, 0.08479291544805423, 0.10623724333325035, 0.12472702764505406, 0.10980071664608837, 0.08356493508479979, 0.05015568205127208, 0.014678184254068194, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.03289580399623859, 0.11273875203941675, 0.16980582763882635, 0.18745130942628885, 0.1904055690236004, 0.18867676506934017, 0.16882160676904379, 0.12542919119121732, 0.06659350963632327, 0.003950834980454454, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.019075966844461556, 0.06252681152644768, 0.09768618205777457, 0.11882049698597541, 0.13634841572459933, 0.14887234411493377, 0.15893041131733043, 0.169153010306621, 0.1514014942844164, 0.12240663204590763, 0.09341348562515717, 0.051431021296221235, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.05824873815020615, 0.14317251990545077, 0.20012244356556752, 0.23078815969544553, 0.23615452061266806, 0.22757080075864944, 0.2134921572960473, 0.18483515843951337, 0.14967202773876842, 0.11565189772177376, 0.08877734591964082, 0.07252035496803533, 0.062266294618325446, 0.05921177708596903, 0.06566665268761573, 0.07637257233393857, 0.082786615143005, 0.08749694712094258, 0.08261684714731654, 0.06762788952299759, 0.049182406702783954, 0.025980540295618137, 0.00030518247093747064, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.015734444747628418, 0.04341999117301332, 0.07169444419232351, 0.08879157730802145, 0.09992546750822084, 0.09070957969535542, 0.07119382797551421, 0.04269968923045031, 0.012015337074225751, 0, 0, 0, 0, 0, 0, 0, 0, 0.020396694818904715, 0.06016051213732809, 0.0852909939706763, 0.10646661082040687, 0.11117803577232444, 0.09138918537339591, 0.05293616340157925, 0.005914834477389386, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.0020655181911009013, 0.023246206375883594, 0.030590490005155235, 0.02589881391758464, 0.006213903993846914, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.036765029770978064, 0.07732854356746, 0.10465016040760511, 0.12226473551898276, 0.11731102706299734, 0.10578416787389155, 0.08618337500943007, 0.06451413857775501, 0.026221056216326755, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.029768578951111735, 0.07495506182236977, 0.11852575875215376, 0.15030645352352345, 0.18893358893211465, 0.2291445569312769, 0.29101251867822675, 0.36130017635688705, 0.46390038918529664, 0.5938663171509254, 0.7497707905351869])
  }, 60000)
})

/**
 * A session of 200 strokes of the cleanSimulatorDrive, the series the testers downstream use. The flywheel's state is that of the datapoint before the
 * flank, in the last recovery. The theoretical work is that of 200 drives of 525.5005399959887 J each. The curves of the last drive show the
 * flywheel with a cyclic error filter that has long settled; their perfect values are those of the 200th drive's impulses
 */
describe('Test of Flywheel totals over a session of 200 strokes', () => {
  test('Totals_01: Flywheel totals over 200 strokes with clean data', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.noNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 200, 200 * cleanSimulatorRecovery.duration + 199 * 63 / 86, 200 * cleanSimulatorRecovery.duration + 200 * 63 / 86)

    testSpinningTime(flywheel, 589.144773045899) // Theoretical value: 589.144773045899, error: 0%
    testAngularPosition(flywheel, 66745.23032061754) // Theoretical value: 66745.23032061754, error: 0%
    testTotalWork(flywheel, 104807.75541790445) // Theoretical value: 105100.10799919773, error: -0.28%
    testDeltaTime(flywheel, 0.010564239789324113) // Theoretical value: 0.010564239789346175, error: -2.1e-10%
    testAngularVelocity(flywheel, 99.0639606552013) // Theoretical value: 99.06444105128931, error: -0.00048%
    testAngularAcceleration(flywheel, -11.76340707606939) // Theoretical value: -11.764751425539709, error: -0.011%
    testTorque(flywheel, 0.0001231477689211946) // Theoretical value: 0
    testDragFactor(flywheel, 120.0000000000035) // Theoretical value: 120, error: 2.9e-12%
    testDragFactorGoodnessOfFit(flywheel, 1) // Theoretical value: 1, error: 0%
    testIsDragFactorReliable(flywheel, true) // Theoretical value: true
    testIsDwelling(flywheel, false) // Theoretical value: false
    testIsUnpowered(flywheel, true) // Theoretical value: true
    testIsPowered(flywheel, false) // Theoretical value: false
    testIsAboveMinimumSpeed(flywheel, true) // Theoretical value: true

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.41204507973013) // Theoretical value: 116.41387376247887, error: -0.0016%
    testCurvePeak(curveMetrics, 131.77593792830135) // Theoretical value: 131.73223038744894, error: 0.033%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.38109025957692, 97.33283482080344, 97.32903707896139, 97.37634711706869, 97.47755735585179, 97.63297271203737, 97.8399861659691, 98.09433724524206, 98.3910357645982, 98.73294251757397, 99.108233760242, 99.52373610256109, 99.9687181553345, 100.44499829312554, 100.95047605644504, 101.48298186113243, 102.04053455292524, 102.62094131470076, 103.22213152470067, 103.84230861844844, 104.47959117789287, 105.13197893869801, 105.79794720312202, 106.47543661723466, 107.1630599095588, 107.85932434438291, 108.56263901761122, 109.2715614421686, 109.98484478172759, 110.70099180909165, 111.4186259924536, 112.13640146472608, 112.85337994682777, 113.56822732864384, 114.28005831174232, 114.98785438297637, 115.69062830386974, 116.3873958228287, 117.0776946799815, 117.76044920935965, 118.43439816007594, 119.09904804280814, 119.75342837579956, 120.39686865912518, 121.02885174965922, 121.6487043079469, 122.25584170930233, 122.84963229076675, 123.42936338308937, 123.99455985298846, 124.54486410517711, 125.07946293037821, 125.5980562764089, 126.09885775492876, 126.58218481067888, 127.04744089645101, 127.4941054396404, 127.92172302746621, 128.32980297549148, 128.717913547458, 129.0855686515133, 129.43217085817378, 129.75725950270862, 130.06161943242842, 130.34535016624432, 130.60252575390405, 130.8384009906731, 131.04710371611145, 131.230627767025, 131.38848435356886, 131.52011339130695, 131.6252707646836, 131.70401118867267, 131.75498071540278, 131.77593792830135, 131.76610596626324, 131.72512564268527, 131.649757463083, 131.54789211736534, 131.41889975045888])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.286375560991) // Theoretical value: 51.49992685956333, error: -2.36%
    testCurvePeak(curveMetrics, 76.51031528292079) // Theoretical value: 77.29240943783363, error: -1.01%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4444444444444444, error: 4.79%
    testCurve(curveMetrics, [1.408421967018516, 4.818382090453352, 8.54516057893208, 12.507016350747156, 16.60886033773683, 20.74061939902251, 24.81534254483674, 28.74595789178309, 32.58456510984632, 36.183627695933, 39.6719780262798, 42.931798847809716, 46.027686053473225, 48.96074522749152, 51.73230353931545, 54.34388730336911, 56.79719987302862, 59.09410021872635, 61.23658133871371, 63.22675034466422, 65.06859708933158, 66.7640038945006, 68.31536602970083, 69.72440759159731, 70.99395222113061, 72.12686975476801, 73.12420548893672, 73.98545290679917, 74.71462296645379, 75.31726697471, 75.79777722114454, 76.15559804409935, 76.39200490422662, 76.50938956452558, 76.51031528292079, 76.39873858936659, 76.17625239532036, 75.83660659268664, 75.38684729003221, 74.8429158379868, 74.19580816961367, 73.4442660502353, 72.58902638900709, 71.63524845791261, 70.58391214386009, 69.43690323603282, 68.19489704888267, 66.85769726132261, 65.42629214104191, 63.90803959466126, 62.29804171366516, 60.56826214166457, 58.763018730935784, 56.868487831093475, 54.88570447645079, 52.81560593808031, 50.65899958645758, 48.416538453460895, 46.0887097094542, 43.67583799683644, 41.17810288461724, 38.595565924206866, 35.90115653946939, 33.103508882028265, 30.248587587264918, 27.251983840914917, 24.22079632464007, 21.108783030517294, 17.917253911109423, 14.649411677024535, 11.305021434579674, 7.88646956243964, 4.418630880249812, 0.9730465841834566])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.2478750666565) // Theoretical value: 6.272704219708949, error: -0.40%
    testCurvePeak(curveMetrics, 9.25363231007694) // Theoretical value: 9.328748108143532, error: -0.81%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [0.9747432971063545, 1.2778247270090435, 1.6190730223005547, 1.9932289312947966, 2.3921772392774283, 2.806410603078222, 3.2248555489970294, 3.638715668688185, 4.039165895227174, 4.431498240077078, 4.8006741722519, 5.159761886168109, 5.496722417820272, 5.8180750958054235, 6.123890431194683, 6.414259057176745, 6.689295602088891, 6.949126618848032, 7.193896444274857, 7.423768799110371, 7.638915906224881, 7.83969452811015, 8.0262614657269, 8.198810371912783, 8.357483769020494, 8.50253067909843, 8.634201253308497, 8.752565866243764, 8.857543765769924, 8.949498909444056, 9.028951650334065, 9.096306203851599, 9.151481608065158, 9.194568761941593, 9.225781702737283, 9.245347358492486, 9.25363231007694, 9.250765973541991, 9.236106710917456, 9.210326221491094, 9.174980675487255, 9.129150387142753, 9.072677064559533, 9.005610259490377, 8.928446325338022, 8.841258476776723, 8.744212913772936, 8.637353053070399, 8.520632425277013, 8.39412994809471, 8.25856554442289, 8.113418621172158, 7.955867649230115, 7.7902888062184585, 7.615301573265897, 7.430985286693246, 7.237411785024394, 7.034641925282354, 6.822720098998908, 6.601675994077728, 6.371521467573533, 6.132250521117383, 5.883849716251558, 5.623628751527246, 5.352450476286391, 5.074725985481178, 4.782166043331183, 4.485302919182283, 4.179566501050138, 3.8650691749894746, 3.5421109360456855, 3.2106580740666377, 2.87094919078259, 2.5254299443110058, 2.181189701102848, 1.8478794348200238, 1.5326962257181935, 1.2355318849506673, 0.9717546148757328, 0.7340062415556987])
  }, 300000) // Timeout in ms

  test('Totals_02: Flywheel totals over 200 strokes with random noisy data', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.randomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 200, 200 * cleanSimulatorRecovery.duration + 199 * 63 / 86, 200 * cleanSimulatorRecovery.duration + 200 * 63 / 86)

    testSpinningTime(flywheel, 589.1435654274969) // Theoretical value: 589.144773045899, error: -0.00020%
    testAngularPosition(flywheel, 66745.23032061754) // Theoretical value: 66745.23032061754, error: 0%
    testTotalWork(flywheel, 104491.5822246437) // Theoretical value: 105100.10799919773, error: -0.58%
    testDeltaTime(flywheel, 0.010585707533497976) // Theoretical value: 0.010564239789346175, error: 0.20%
    testAngularVelocity(flywheel, 98.94137284311819) // Theoretical value: 99.06444105128931, error: -0.12%
    testAngularAcceleration(flywheel, -11.851657793926995) // Theoretical value: -11.764751425539709, error: 0.74%
    testTorque(flywheel, -0.011650871167265375) // Theoretical value: 0
    testDragFactor(flywheel, 119.99720542442535) // Theoretical value: 120, error: -0.0023%
    testDragFactorGoodnessOfFit(flywheel, 0.9997122142177206) // Theoretical value: 1, error: -0.029%
    testIsDragFactorReliable(flywheel, true) // Theoretical value: true
    testIsDwelling(flywheel, false) // Theoretical value: false
    testIsUnpowered(flywheel, false) // Theoretical value: true
    testIsPowered(flywheel, false) // Theoretical value: false
    testIsAboveMinimumSpeed(flywheel, true) // Theoretical value: true

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.42232873264388) // Theoretical value: 116.41387376247887, error: 0.0073%
    testCurvePeak(curveMetrics, 131.90345540834) // Theoretical value: 131.73223038744894, error: 0.13%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9367088607594937, error: 1.35%
    testCurve(curveMetrics, [97.44943537765505, 97.40489085361651, 97.397810014897, 97.43227459939408, 97.51354916938544, 97.64639133959645, 97.8331047324209, 98.06974273387823, 98.36411926749679, 98.71047812273173, 99.09600570418115, 99.51074825435353, 99.95811024839713, 100.43863731921738, 100.94570083882718, 101.48407861254964, 102.04653621943726, 102.6303219388501, 103.23253702773945, 103.85000429684442, 104.48199146963452, 105.12731815189909, 105.77816939922195, 106.43190785516344, 107.08741197010386, 107.74282626561762, 108.40607080069458, 109.08208020837628, 109.77766012125358, 110.4959406864582, 111.2374937065324, 112.00010734777607, 112.77336592890788, 113.54840804244304, 114.3185792294098, 115.06283658545726, 115.78307518588554, 116.47562271250354, 117.14193855057238, 117.78698345659359, 118.42024858523655, 119.0507907980791, 119.68846191828197, 120.33231055892247, 120.98077841650229, 121.62670083464036, 122.2645966189084, 122.887209985769, 123.49087082455662, 124.07709497639007, 124.63859527085151, 125.18003413508995, 125.70558009716478, 126.2149070410378, 126.7121169573802, 127.19070408313928, 127.64607530860303, 128.07241648202398, 128.46706137577348, 128.83238295629417, 129.17109952215833, 129.48279753916358, 129.77422457741704, 130.04485298774307, 130.2954503281726, 130.52873826468021, 130.74348165154333, 130.94202927282822, 131.1190270964762, 131.2792796353333, 131.4252689167406, 131.56022756970196, 131.68613500788706, 131.7872033565027, 131.86201618072732, 131.90345540834, 131.90070064448855, 131.85375972083875, 131.76310158660272, 131.63024777354804])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.09756334826777) // Theoretical value: 51.49992685956333, error: -2.72%
    testCurvePeak(curveMetrics, 78.33364902591562) // Theoretical value: 77.29240943783363, error: 1.35%
    testCurvePeakPosition(curveMetrics, 0.4383561643835616) // Theoretical value: 0.4444444444444444, error: -1.37%
    testCurve(curveMetrics, [1.7181759502299812, 4.954714747332743, 8.342877582684427, 11.88602698375585, 15.644508080582503, 19.649204217280342, 23.79194706382209, 27.938694362062186, 32.001064924085846, 35.84083529434105, 39.29484644340626, 42.47609870122159, 45.54266159756211, 48.49324054529745, 51.34710923529267, 54.01446277317136, 56.41805299698253, 58.495446518508146, 60.285817151577156, 61.949810032886596, 63.479007839313404, 64.9334477131908, 66.38561186023476, 67.90284635702363, 69.50430015262437, 71.05317914097856, 72.56250947045292, 74.0292668542959, 75.39415031307388, 76.59697864248184, 77.53034409174957, 78.1127596001764, 78.33364902591562, 78.17029251439457, 77.77153251899762, 77.09153226391399, 76.21018386136785, 75.39740816088849, 74.73241660476532, 74.15782411818647, 73.63246679013393, 73.05866512394506, 72.50146108748713, 71.89504797394584, 71.23111093971593, 70.47061267675647, 69.43896054814154, 68.26129702572118, 66.87784442879422, 65.27637173941397, 63.40289740193778, 61.32279025995406, 59.123570215389684, 56.86801174026179, 54.46233451002443, 51.959898831301366, 49.3944535591449, 46.7639363172687, 44.12030034789549, 41.37373278950087, 38.64521561684128, 35.852241907244796, 33.104376060193175, 30.543689531509475, 28.11441203823037, 25.7985471463838, 23.53390900326733, 21.329016982139628, 18.961689850886533, 16.380204988406632, 13.475954600728773, 10.294037240857461, 6.903688706927788, 3.41210348535328])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.235700605125069) // Theoretical value: 6.272704219708949, error: -0.59%
    testCurvePeak(curveMetrics, 9.39305826595983) // Theoretical value: 9.328748108143532, error: 0.69%
    testCurvePeakPosition(curveMetrics, 0.43037974683544306) // Theoretical value: 0.45569620253164556, error: -5.56%
    testCurve(curveMetrics, [1.0192660517381606, 1.3104884299522699, 1.6343004434161637, 1.9742612930196757, 2.3308318003490944, 2.710166742095013, 3.1154165601729655, 3.5356679565572033, 3.957696261839006, 4.372530388177704, 4.7660423717628975, 5.121673138187444, 5.4508244141761315, 5.769342618446464, 6.0769490439037455, 6.375699038488637, 6.65643808882032, 6.9113756275336256, 7.1341992189738, 7.328758964963396, 7.511123862320591, 7.680428162373493, 7.842489382099329, 8.004498212116012, 8.173168529239746, 8.350369997805085, 8.52261553287923, 8.691341972326807, 8.856432093712144, 9.01204267536151, 9.152176583382362, 9.266035273870528, 9.345191542587056, 9.388351152634641, 9.39305826595983, 9.373628170061284, 9.325511376258772, 9.256589974067706, 9.19391026117195, 9.145528947444998, 9.105961637903045, 9.071341212676828, 9.032171695659091, 8.994939585514384, 8.953015249360808, 8.90535938746748, 8.847902344228743, 8.76294971460918, 8.662912636251534, 8.54184426421423, 8.398294929731119, 8.226991152347765, 8.034594289545327, 7.829849191530315, 7.619158375663426, 7.392931499896141, 7.156362804541483, 6.9126442267473625, 6.661478207304958, 6.408129628849325, 6.143684778463847, 5.880234612993174, 5.6097242742520095, 5.343100437335231, 5.094604404008351, 4.858735213298962, 4.633649758599084, 4.413194179561513, 4.198050467019206, 3.9661269030503528, 3.7123224069302827, 3.425865904140684, 3.111333244807109, 2.7751547399700405, 2.42801392529545, 2.0713737510375885, 1.703736460282262, 1.3334093424933866, 0.9692285432760541, 0.6292526089017956])
  }, 300000) // Timeout in ms

  test('Totals_03: Flywheel totals over 200 strokes with systematic noisy data', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.systematicNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 200, 200 * cleanSimulatorRecovery.duration + 199 * 63 / 86, 200 * cleanSimulatorRecovery.duration + 200 * 63 / 86)

    testSpinningTime(flywheel, 589.1442175435378) // Theoretical value: 589.144773045899, error: -0.000094%
    testAngularPosition(flywheel, 66745.23032061754) // Theoretical value: 66745.23032061754, error: 0%
    testTotalWork(flywheel, 104823.46672785011) // Theoretical value: 105100.10799919773, error: -0.26%
    testDeltaTime(flywheel, 0.010564239789323943) // Theoretical value: 0.010564239789346175, error: -2.1e-10%
    testAngularVelocity(flywheel, 99.06396781255353) // Theoretical value: 99.06444105128931, error: -0.00048%
    testAngularAcceleration(flywheel, -11.761743139420481) // Theoretical value: -11.764751425539709, error: -0.026%
    testTorque(flywheel, 0.0002898779960400777) // Theoretical value: 0
    testDragFactor(flywheel, 120.0000000000034) // Theoretical value: 120, error: 2.8e-12%
    testDragFactorGoodnessOfFit(flywheel, 1) // Theoretical value: 1, error: 0%
    testIsDragFactorReliable(flywheel, true) // Theoretical value: true
    testIsDwelling(flywheel, false) // Theoretical value: false
    testIsUnpowered(flywheel, true) // Theoretical value: true
    testIsPowered(flywheel, false) // Theoretical value: false
    testIsAboveMinimumSpeed(flywheel, true) // Theoretical value: true

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.41239323495452) // Theoretical value: 116.41387376247887, error: -0.0013%
    testCurvePeak(curveMetrics, 131.78147453083704) // Theoretical value: 131.73223038744894, error: 0.037%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.37841307074859, 97.33134114008953, 97.32902354112048, 97.37763055021605, 97.48047162015246, 97.63716943231157, 97.84497110406846, 98.0997508354194, 98.39625187158526, 98.73313220001728, 99.10858123931393, 99.52369877938327, 99.96866685360874, 100.44503399346286, 100.9505302237776, 101.48317803199097, 102.04087032255848, 102.62123510389938, 103.22248330074217, 103.8427040152601, 104.4801013993274, 105.13265398764634, 105.79840990267985, 106.47586770077032, 107.16344837773795, 107.85957439549384, 108.56277837617381, 109.27168135464308, 109.98485585243179, 110.70101037695713, 111.41863962060597, 112.13643044931086, 112.85338967656571, 113.56823486759822, 114.27999737085338, 114.98778150854923, 115.69063092046417, 116.3875933015297, 117.07776227063005, 117.7603394286707, 118.43431559210148, 119.09935809608578, 119.75469778371189, 120.39859756523947, 121.03049734760862, 121.65016042032221, 122.25757991411956, 122.85092661469389, 123.43161282734218, 123.99630313538364, 124.54571827939799, 125.07934346951515, 125.5963361349859, 126.09682542661903, 126.58221111837338, 127.04750914048418, 127.49384731032114, 127.92112072125383, 128.32943517293825, 128.71940344773247, 129.09017113722075, 129.4361186522474, 129.76028334418515, 130.0621238265885, 130.341337162532, 130.59742431324048, 130.83161232194107, 131.03997141311447, 131.22372087169606, 131.38245132071643, 131.5154456157652, 131.62425808712214, 131.70745421043557, 131.75968658499232, 131.78147453083704, 131.7709312442264, 131.7275457503065, 131.65197602371336, 131.54730881828164, 131.41804568060525])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.28286752787651) // Theoretical value: 51.49992685956333, error: -2.36%
    testCurvePeak(curveMetrics, 76.51124980165815) // Theoretical value: 77.29240943783363, error: -1.01%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4444444444444444, error: 4.79%
    testCurve(curveMetrics, [1.5288848451168495, 4.943573368354784, 8.670692346182635, 12.631858587968496, 16.725667036531615, 20.84637707507006, 24.908025675719028, 28.82460068145216, 32.584565063957015, 36.18362708181681, 39.67197813365944, 42.93179893217995, 46.02768613946831, 48.96074530236423, 51.73230362870658, 54.343887207681036, 56.797199877847795, 59.094100226101766, 61.236581371674994, 63.22675035369846, 65.06859700579174, 66.76400389902996, 68.31536602862272, 69.72440758535521, 70.99395221975848, 72.1268697537189, 73.12420547664657, 73.98545290736487, 74.71437996560121, 75.31695824839618, 75.7974233446006, 76.15550599867537, 76.3919412720089, 76.51013834757538, 76.51124980165815, 76.39839918947499, 76.17310555806496, 75.83673070620533, 75.39218037220215, 74.84933685506853, 74.19608888267177, 73.42710432000167, 72.55857379968663, 71.59924480648068, 70.54327499020732, 69.3793563298786, 68.13287823181398, 66.76489706809787, 65.32928420061016, 63.80336124048778, 62.188102202949146, 60.47914056497373, 58.68839302306886, 56.7769526889678, 54.80239816917598, 52.73248732910589, 50.57751400526746, 48.34845494807467, 45.974604657165145, 43.53077630179372, 41.01560298563319, 38.419063932573295, 35.7422465549334, 32.98584854035344, 30.150093171066388, 27.267614987490983, 24.26510732597842, 21.181690970560467, 18.016177801106164, 14.769547228220132, 11.479460525420212, 8.076855234752223, 4.589257966131558, 1.1196346067906855])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.24778617998897) // Theoretical value: 6.272704219708949, error: -0.40%
    testCurvePeak(curveMetrics, 9.253598408799498) // Theoretical value: 9.328748108143532, error: -0.81%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [0.9858930570858035, 1.289848169171647, 1.631604352988504, 2.005824655641838, 2.4047421263301603, 2.818201292927317, 3.2355589496572645, 3.6481207038160717, 4.047161214098567, 4.431502730185261, 4.800682375922259, 5.159761005426873, 5.496721195409784, 5.818075965034561, 6.123891751062114, 6.414263844050296, 6.6893038154311295, 6.949133855082575, 7.193905159685462, 7.423778656568813, 7.638928701014901, 7.839711552418132, 8.026273214845192, 8.198821387781006, 8.357493759479068, 8.502537151851111, 8.63420488419781, 8.75256900974084, 8.857544058052888, 8.949475078374224, 9.028921111253275, 9.096271560864139, 9.151472657846341, 9.19456259784117, 9.22585498448221, 9.245438892696967, 9.253598408799498, 9.250456491305023, 9.23612103388698, 9.21085696034017, 9.175621072364747, 9.129187349023454, 9.070995659384396, 9.00261191282986, 8.924890159713906, 8.837233210154618, 8.738503470195777, 8.631183131415298, 8.511409761935715, 8.384471331430163, 8.248112773180619, 8.102410090047055, 7.946894728617808, 7.782757267529795, 7.606139704759705, 7.422648406190739, 7.229083713882052, 7.0264667271171195, 6.815893612118973, 6.5903001050551016, 6.357143381918041, 6.116106916272978, 5.866276035678229, 5.607737606662832, 5.340547139687457, 5.0647067948941125, 4.783517554178947, 4.48951413628448, 4.1866470564826965, 3.8747812196956364, 3.5539891698064894, 3.2280874366328627, 2.890115628350034, 2.5426585234868764, 2.196038267682405, 1.8578436557605966, 1.5358346567254981, 1.2374904714266153, 0.9677905454217375, 0.7301656424749825])
  }, 300000) // Timeout in ms

  test('Totals_04: Flywheel totals over 200 strokes with random and systematic noisy data', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.systematicPlusRandomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 200, 200 * cleanSimulatorRecovery.duration + 199 * 63 / 86, 200 * cleanSimulatorRecovery.duration + 200 * 63 / 86)

    testSpinningTime(flywheel, 589.1430177619692) // Theoretical value: 589.144773045899, error: -0.00030%
    testAngularPosition(flywheel, 66745.23032061754) // Theoretical value: 66745.23032061754, error: 0%
    testTotalWork(flywheel, 104499.43915586369) // Theoretical value: 105100.10799919773, error: -0.57%
    testDeltaTime(flywheel, 0.010585727308450553) // Theoretical value: 0.010564239789346175, error: 0.20%
    testAngularVelocity(flywheel, 98.94147331672866) // Theoretical value: 99.06444105128931, error: -0.12%
    testAngularAcceleration(flywheel, -11.854190649170352) // Theoretical value: -11.764751425539709, error: 0.76%
    testTorque(flywheel, -0.011894510602207697) // Theoretical value: 0
    testDragFactor(flywheel, 119.99797294627318) // Theoretical value: 120, error: -0.0017%
    testDragFactorGoodnessOfFit(flywheel, 0.9997122137847154) // Theoretical value: 1, error: -0.029%
    testIsDragFactorReliable(flywheel, true) // Theoretical value: true
    testIsDwelling(flywheel, false) // Theoretical value: false
    testIsUnpowered(flywheel, false) // Theoretical value: true
    testIsPowered(flywheel, false) // Theoretical value: false
    testIsAboveMinimumSpeed(flywheel, true) // Theoretical value: true

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.42232690782733) // Theoretical value: 116.41387376247887, error: 0.0073%
    testCurvePeak(curveMetrics, 131.90392146394709) // Theoretical value: 131.73223038744894, error: 0.13%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9367088607594937, error: 1.35%
    testCurve(curveMetrics, [97.44913223607944, 97.40453495566453, 97.3974141667145, 97.43185459975211, 97.51312172560756, 97.64597293981569, 97.83297698086244, 98.06961478733865, 98.36399251817784, 98.710353231927, 99.09588520336183, 99.51063390566196, 99.95800357175904, 100.4385358946638, 100.94560544078195, 101.48399205905298, 102.04645593951864, 102.63024614240567, 103.23246351579292, 103.84992896108452, 104.48191371725261, 105.12723441537673, 105.77807865432987, 106.43181099368667, 107.08730811126588, 107.74271217582282, 108.40594590830005, 109.08195118021104, 109.77752726835024, 110.4958079895805, 111.237367341746, 111.99987838825473, 112.7731291974851, 113.54816097870207, 114.31833098189963, 115.06259354205395, 115.78284010807693, 116.47539830292953, 117.1417317325031, 117.78680925722438, 118.4201059750485, 119.0506890263132, 119.688388916853, 120.33236372685496, 120.98084780798672, 121.62679424798262, 122.26476437881502, 122.88741018358996, 123.49109981143556, 124.07735575199331, 124.63869030118076, 125.18012794884999, 125.70583845555666, 126.2151733968858, 126.71239728768705, 127.19099465092586, 127.64637657577623, 128.07272243891566, 128.4673258728253, 128.83265785166805, 129.17138055629766, 129.4830403479864, 129.7743616156913, 130.0449037000617, 130.2953680294122, 130.52864629519536, 130.74338954048835, 130.9419520059546, 131.11898145881423, 131.27927067067867, 131.42535852027504, 131.56037685659066, 131.68633807225615, 131.78746933383536, 131.86251753721785, 131.90392146394709, 131.90110179604926, 131.8541955249393, 131.7635315742109, 131.63067409806354])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.09789439468735) // Theoretical value: 51.49992685956333, error: -2.72%
    testCurvePeak(curveMetrics, 78.33474939050207) // Theoretical value: 77.29240943783363, error: 1.35%
    testCurvePeakPosition(curveMetrics, 0.4383561643835616) // Theoretical value: 0.4444444444444444, error: -1.37%
    testCurve(curveMetrics, [1.7127658596897304, 4.949660449688949, 8.338310516612093, 11.882035286217445, 15.641164609997878, 19.64931499909268, 23.79211020789094, 27.93892219209008, 32.0013674190942, 35.84119273279548, 39.295223067119046, 42.476476749545526, 45.543066706984135, 48.4936544457246, 51.347457029698745, 54.01474888209358, 56.418241221705756, 58.49550781151389, 60.28576174602083, 61.94961348283561, 63.4786870431336, 64.93304607817035, 66.3851769132776, 67.90243981945878, 69.50393892204855, 71.05291739056757, 72.5624297618585, 74.0293757140445, 75.39447374721522, 76.59753060852218, 77.53107856210286, 78.1137015120525, 78.33474939050207, 78.17153095115837, 77.77287477840765, 77.09291442061665, 76.21170651507356, 75.39899853668916, 74.73392653178088, 74.15931696134543, 73.63402493452928, 73.06036794326046, 72.5032961119616, 71.89701620142093, 71.23322907134619, 70.47283400125002, 69.44125517949966, 68.26370762059425, 66.87994506401229, 65.27834446051506, 63.40473040244804, 61.32453128439286, 59.12496111327012, 56.8690563697635, 54.46311348464315, 51.96032082230312, 49.39465063053474, 46.763976302526004, 44.120205520469455, 41.37346853537193, 38.64537679586784, 35.85250246236496, 33.10491518105722, 30.54428353702488, 28.115169143065845, 25.799378105831, 23.534723666057932, 21.329876649407204, 18.962399791971542, 16.38066861167336, 13.47613523313729, 10.293950259158034, 6.903099315802607, 3.411261825894394])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.23572854961247) // Theoretical value: 6.272704219708949, error: -0.59%
    testCurvePeak(curveMetrics, 9.393185453111293) // Theoretical value: 9.328748108143532, error: 0.69%
    testCurvePeakPosition(curveMetrics, 0.43037974683544306) // Theoretical value: 0.45569620253164556, error: -5.56%
    testCurve(curveMetrics, [1.0187062424214897, 1.3099458421834815, 1.6337925362262071, 1.9738015948498409, 2.3304295263246093, 2.709829573802167, 3.1154319960798604, 3.5356886576623747, 3.957723501614448, 4.372565187799962, 4.766082822604995, 5.1217157076269855, 5.450867366480683, 5.7693884677744895, 6.07699598524535, 6.375739649354237, 6.656472754793741, 6.9114006861919695, 7.13421171256425, 7.328759818818629, 7.511110616642381, 7.6804024204552785, 7.842455462572994, 8.004460894068483, 8.173133967322975, 8.350339798300297, 8.522595102159075, 8.691339748302887, 8.856448739915958, 9.0120809031338, 9.152237958827886, 9.266112267837828, 9.345289182014927, 9.388464462208262, 9.393185453111293, 9.373765980257488, 9.325653487117473, 9.25674653127629, 9.194074175510472, 9.14568581522996, 9.106117781701576, 9.071505153295785, 9.032351045927877, 8.995135920528233, 8.953225517423636, 8.90558549316466, 8.848141094795462, 8.763196902085474, 8.663172428063838, 8.542074119278745, 8.398507165016234, 8.227189481217394, 8.034788488767973, 7.830008715397888, 7.619283791341697, 7.393030761486567, 7.156426780666087, 6.912685947069864, 6.66150303171423, 6.408141375352729, 6.14367984507993, 5.880271160502952, 5.609767550021865, 5.34316896614898, 5.094674320592774, 4.858821195270604, 4.633743167298258, 4.413286458940727, 4.1981482789739495, 3.9662109133709653, 3.712384898951844, 3.4259019833598088, 3.1113442653975474, 2.775117484580261, 2.4279588866726147, 2.0712941813124846, 1.7036455714823073, 1.3333239881235748, 0.9691509056586252, 0.6291863562758093])
  }, 300000) // Timeout in ms
})

/**
 * Six strokes followed by the 30 s spin-down of the dwell, which ends at 22.9 rad/s. The flywheel's state is that of the datapoint before the flank
 */
describe('Test of Flywheel behaviour in a dwell', () => {
  test('Dwell_01: Flywheel state after six strokes and a dwell with clean data', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.noNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    simulateStrokeChain(flywheel, stream, 6, 0, 0)

    testSpinningTime(flywheel, 47.02825967728456) // Theoretical value: 47.028259677284936, error: -8.0e-13%
    testAngularPosition(flywheel, 3436.9023630272336) // Theoretical value: 3436.9023630272336, error: 0%
    testDeltaTime(flywheel, 0.044875167427293625) // Theoretical value: 0.044875167427292695, error: 2.1e-12%
    testAngularVelocity(flywheel, 23.321023861899164) // Theoretical value: 23.32114997802584, error: -0.00054%
    testAngularAcceleration(flywheel, -0.6519364766477649) // Theoretical value: -0.6519992443127768, error: -0.0096%
    testTorque(flywheel, 0.000005577163630920978) // Theoretical value: 0
    testDragFactor(flywheel, 119.99999999999956) // Theoretical value: 120, error: -3.7e-13%
    testDragFactorGoodnessOfFit(flywheel, 1) // Theoretical value: 1, error: 0%
    testIsDwelling(flywheel, true) // Theoretical value: true
    testIsUnpowered(flywheel, true) // Theoretical value: true
    testIsPowered(flywheel, false) // Theoretical value: false
    testIsAboveMinimumSpeed(flywheel, false) // Theoretical value: false
  }, 60000)

  test('Dwell_02: Flywheel state after six strokes and a dwell with random noisy data', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.randomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    simulateStrokeChain(flywheel, stream, 6, 0, 0)

    testSpinningTime(flywheel, 47.0282286082619) // Theoretical value: 47.028259677284936, error: -0.000066%
    testAngularPosition(flywheel, 3436.9023630272336) // Theoretical value: 3436.9023630272336, error: 0%
    testDeltaTime(flywheel, 0.044851645609401115) // Theoretical value: 0.044875167427292695, error: -0.052%
    testAngularVelocity(flywheel, 23.325119371474855) // Theoretical value: 23.32114997802584, error: 0.017%
    testAngularAcceleration(flywheel, -0.6692174601510553) // Theoretical value: -0.6519992443127768, error: 2.64%
    testTorque(flywheel, -0.0016737382032069176) // Theoretical value: 0
    testDragFactor(flywheel, 120.05070443363229) // Theoretical value: 120, error: 0.042%
    testDragFactorGoodnessOfFit(flywheel, 0.9997139585287513) // Theoretical value: 1, error: -0.029%
    testIsDwelling(flywheel, false) // Theoretical value: true
    testIsUnpowered(flywheel, false) // Theoretical value: true
    testIsPowered(flywheel, false) // Theoretical value: false
    testIsAboveMinimumSpeed(flywheel, false) // Theoretical value: false
  }, 60000)

  test('Dwell_03: Flywheel state after six strokes and a dwell with systematic noisy data', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.systematicNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    simulateStrokeChain(flywheel, stream, 6, 0, 0)

    testSpinningTime(flywheel, 47.02770550003699) // Theoretical value: 47.028259677284936, error: -0.0012%
    testAngularPosition(flywheel, 3436.9023630272336) // Theoretical value: 3436.9023630272336, error: 0%
    testDeltaTime(flywheel, 0.04487547942030372) // Theoretical value: 0.044875167427292695, error: 0.00070%
    testAngularVelocity(flywheel, 23.321034444027028) // Theoretical value: 23.32114997802584, error: -0.00050%
    testAngularAcceleration(flywheel, -0.6519868727015412) // Theoretical value: -0.6519992443127768, error: -0.0019%
    testTorque(flywheel, -0.000018798189803242993) // Theoretical value: 0
    testDragFactor(flywheel, 119.96434825595738) // Theoretical value: 120, error: -0.030%
    testDragFactorGoodnessOfFit(flywheel, 0.9999318931365991) // Theoretical value: 1, error: -0.0068%
    testIsDwelling(flywheel, true) // Theoretical value: true
    testIsUnpowered(flywheel, true) // Theoretical value: true
    testIsPowered(flywheel, false) // Theoretical value: false
    testIsAboveMinimumSpeed(flywheel, false) // Theoretical value: false
  }, 60000)

  test('Dwell_04: Flywheel state after six strokes and a dwell with random and systematic noisy data', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.systematicPlusRandomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    simulateStrokeChain(flywheel, stream, 6, 0, 0)

    testSpinningTime(flywheel, 47.02760766357086) // Theoretical value: 47.028259677284936, error: -0.0014%
    testAngularPosition(flywheel, 3436.9023630272336) // Theoretical value: 3436.9023630272336, error: 0%
    testDeltaTime(flywheel, 0.04485204226899181) // Theoretical value: 0.044875167427292695, error: -0.052%
    testAngularVelocity(flywheel, 23.32522642555599) // Theoretical value: 23.32114997802584, error: 0.017%
    testAngularAcceleration(flywheel, -0.6698574760164764) // Theoretical value: -0.6519992443127768, error: 2.74%
    testTorque(flywheel, -0.0017406052024253188) // Theoretical value: 0
    testDragFactor(flywheel, 120.04445343407014) // Theoretical value: 120, error: 0.037%
    testDragFactorGoodnessOfFit(flywheel, 0.9996479314239587) // Theoretical value: 1, error: -0.035%
    testIsDwelling(flywheel, false) // Theoretical value: true
    testIsUnpowered(flywheel, false) // Theoretical value: true
    testIsPowered(flywheel, false) // Theoretical value: false
    testIsAboveMinimumSpeed(flywheel, false) // Theoretical value: false
  }, 60000)
})

describe('Test of Flywheel with recorded data', () => {
  /**
   * @description Test against a theoretical model, based on perfect clean data, as described in
   * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/discussions/215|this discussion}
   */
  test('Theoretical_01: Correct Flywheel behaviour with perfect clean data', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)
    flywheel.maintainStateAndMetrics()

    // Inject the data
    await replayRowingSession(flywheel.pushValue, { filename: 'recordings/Theoretical_Simulation_Clean.csv', realtime: false, loop: false })

    testSpinningTime(flywheel, 98.9709819388311)
    testAngularPosition(flywheel, 7972.314957259698)
    testDeltaTime(flywheel, 0.05977130668982511)
    testAngularVelocity(flywheel, 17.532919092592316)
    testAngularAcceleration(flywheel, -0.3277266076776471)
    testTorque(flywheel, -0.011902012298830082)
    testIsDwelling(flywheel, true)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  }, 10000)

  /**
   * @description Test against a theoretical model, based on noise-injected data, as described in
   * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/discussions/215|this discussion}
   */
  test('Theoretical_02: Correct Flywheel behaviour with noise-injected data', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)
    flywheel.maintainStateAndMetrics()

    // Inject the data
    await replayRowingSession(flywheel.pushValue, { filename: 'recordings/Theoretical_Simulation_Random_Noise.csv', realtime: false, loop: false })

    testSpinningTime(flywheel, 248.53909245603822)
    testAngularPosition(flywheel, 21826.738559590685)
    testDeltaTime(flywheel, 0.09678841914560446)
    testAngularVelocity(flywheel, 10.81263264593504)
    testAngularAcceleration(flywheel, -0.14023636280131943)
    testTorque(flywheel, -0.006087574234368143)
    testIsDwelling(flywheel, true)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  }, 20000)

  /**
   * @description Test against a theoretical model, based on a simulation of magnet positioning errors, as described in
   * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/discussions/215|this discussion}
   * Magnet errors -0.01, +0.1, +0.2, -0.2, -0.1, +0.01 degrees
   */
  test('Theoretical_03: Correct Flywheel behaviour with structural magnet errors', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)
    flywheel.maintainStateAndMetrics()

    // Inject the data
    await replayRowingSession(flywheel.pushValue, { filename: 'recordings/Theoretical_Simulation_Systematic_Noise.csv', realtime: false, loop: false })

    testSpinningTime(flywheel, 248.5384526565442)
    testAngularPosition(flywheel, 21826.738559590685)
    testDeltaTime(flywheel, 0.09696462739685785)
    testAngularVelocity(flywheel, 10.811648077924879)
    testAngularAcceleration(flywheel, -0.14152191407230424)
    testTorque(flywheel, -0.006217705675696676)
    testIsDwelling(flywheel, true)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  }, 20000)

  /**
   * @description Test behaviour for the C2 Model C
   */
  test('C2_ModelC_01: A full session for a Concept2 Model C should produce plausible results', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Concept2_Model_C))
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Concept2_Model_C.dragFactor)
    flywheel.maintainStateAndMetrics()

    await replayRowingSession(flywheel.pushValue, { filename: 'recordings/Concept2_Model_C.csv', realtime: false, loop: false })

    testSpinningTime(flywheel, 181.47141999999985)
    testAngularPosition(flywheel, 15634.659439365203)
    testDeltaTime(flywheel, 0.1269760000000133)
    testAngularVelocity(flywheel, 17.0005954835583)
    testAngularAcceleration(flywheel, 18.127954214380683)
    testTorque(flywheel, 1.871417020822866)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, false)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Concept2_Model_C.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  }, 20000)

  /**
   * @description Test behaviour for the C2 RowErg
   */
  test('C2_RowErg_01: A full session for a Concept2 RowErg should produce plausible results', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Concept2_RowErg))
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Concept2_RowErg.dragFactor)
    flywheel.maintainStateAndMetrics()

    await replayRowingSession(flywheel.pushValue, { filename: 'recordings/Concept2_RowErg_Session_2000meters.csv', realtime: false, loop: false })

    testSpinningTime(flywheel, 591.0432650000008)
    testAngularPosition(flywheel, 65960.87935477128)
    testDeltaTime(flywheel, 0.009975)
    testAngularVelocity(flywheel, 103.61722620172714)
    testAngularAcceleration(flywheel, -10.889412652814773)
    testTorque(flywheel, -0.3756813973597636)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, false)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Concept2_RowErg.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  }, 60000)

  /**
   * @description Test behaviour for the DKN R-320
   */
  test('DKN_R320_01: Correct Flywheel behaviour with a DKN R-320', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.DKN_R320))

    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.DKN_R320.dragFactor)
    flywheel.maintainStateAndMetrics()

    // Inject 10 strokes
    await replayRowingSession(flywheel.pushValue, { filename: 'recordings/DKNR320.csv', realtime: false, loop: false })

    testSpinningTime(flywheel, 22.249536391000003)
    testAngularPosition(flywheel, 490.0884539600077)
    testDeltaTime(flywheel, 0.301283162)
    testAngularVelocity(flywheel, 18.449095403540923)
    testAngularAcceleration(flywheel, -13.540617584465894)
    testTorque(flywheel, -9.827554878455226)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.DKN_R320.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  }, 10000)

  /**
   * @description Test behaviour for the NordicTrack RX800
   */
  test('NordicT_RX800_01: Correct Flywheel behaviour with a NordicTrack RX800', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.NordicTrack_RX800))
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.NordicTrack_RX800.dragFactor)
    flywheel.maintainStateAndMetrics()

    // Inject data
    await replayRowingSession(flywheel.pushValue, { filename: 'recordings/RX800.csv', realtime: false, loop: false })

    testSpinningTime(flywheel, 22.721492397999985)
    testAngularPosition(flywheel, 1448.2742133048946)
    testDeltaTime(flywheel, 0.027508437)
    testAngularVelocity(flywheel, 56.914294031340546)
    testAngularAcceleration(flywheel, -9.697829867037145)
    testTorque(flywheel, -1.0167810814223617)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.NordicTrack_RX800.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  }, 10000)

  /**
   * @description Test behaviour for the Merarch R50
   */
  test('Merarch_R50_01: Correct Flywheel behaviour with a Merarch R50', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Merach_R50))
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Merach_R50.dragFactor)
    flywheel.maintainStateAndMetrics()

    // Inject data
    await replayRowingSession(flywheel.pushValue, { filename: 'recordings/Merach_R50_510m.csv', realtime: false, loop: false })

    testSpinningTime(flywheel, 167.08544299999994)
    testAngularPosition(flywheel, 15104.777478459726)
    testDeltaTime(flywheel, 0.08684500000003936)
    testAngularVelocity(flywheel, 72.08365670381261)
    testAngularAcceleration(flywheel, -6.128049127897483)
    testTorque(flywheel, -0.08746742710337307)
    testIsDwelling(flywheel, true)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Merach_R50.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  }, 10000)

  /**
   * @description Test behaviour for the Oartec Slider
   */
  test('Oartec_Slider_01: Correct Flywheel behaviour with a Oartec Slider', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Oartec_Slider))
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Oartec_Slider.dragFactor)
    flywheel.maintainStateAndMetrics()

    // Inject data
    await replayRowingSession(flywheel.pushValue, { filename: 'recordings/Oartec_Slider.csv', realtime: false, loop: false })

    testSpinningTime(flywheel, 67.32300999999995)
    testAngularPosition(flywheel, 5168.967112706406)
    testDeltaTime(flywheel, 0.08461499999998523)
    testAngularVelocity(flywheel, 24.789134248256886)
    testAngularAcceleration(flywheel, -0.9465231091652987)
    testTorque(flywheel, -0.007872316122056716)
    testIsDwelling(flywheel, true)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Oartec_Slider.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  }, 10000)

  /**
   * @description Test behaviour for the Schwinn Windrigger
   */
  test('Schwinn_Wndrggr_01: Correct Flywheel behaviour with a Schwinn Windrigger', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Schwinn_Windrigger))
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Schwinn_Windrigger.dragFactor)
    flywheel.maintainStateAndMetrics()

    // Inject data
    await replayRowingSession(flywheel.pushValue, { filename: 'recordings/Schwinn_Windrigger.csv', realtime: false, loop: false })

    testSpinningTime(flywheel, 124.52743099999996)
    testAngularPosition(flywheel, 10197.609753552468)
    testDeltaTime(flywheel, 0.53818)
    testAngularVelocity(flywheel, 11.094363509817754)
    testAngularAcceleration(flywheel, -2.1935917562363763)
    testTorque(flywheel, -0.16317885033011253)
    testIsDwelling(flywheel, true)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Schwinn_Windrigger.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  })

  /**
   * @description Test behaviour for the WRX700
   */
  test('Sportstech_WRX700_01: Correct Flywheel behaviour with a SportsTech WRX700', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Sportstech_WRX700))
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Sportstech_WRX700.dragFactor)
    flywheel.maintainStateAndMetrics()

    // Inject 16 strokes
    await replayRowingSession(flywheel.pushValue, { filename: 'recordings/WRX700_2magnets.csv', realtime: false, loop: false })

    testSpinningTime(flywheel, 46.302522627)
    testAngularPosition(flywheel, 738.2742735936014)
    testDeltaTime(flywheel, 0.374942146)
    testAngularVelocity(flywheel, 7.737248151967037)
    testAngularAcceleration(flywheel, -3.4832490689734055)
    testTorque(flywheel, -0.5922590427770971)
    testIsDwelling(flywheel, true)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Sportstech_WRX700.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  })

  /**
   * @description Test behaviour for the SportsTech WRX700
   */
  test('Sportstech_WRX700_02: Correct Flywheel behaviour with a full session on a SportsTech WRX700', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Sportstech_WRX700))
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Sportstech_WRX700.dragFactor)
    flywheel.maintainStateAndMetrics()

    // Inject 846 strokes
    await replayRowingSession(flywheel.pushValue, { filename: 'recordings/WRX700_2magnets_session.csv', realtime: false, loop: false })

    testSpinningTime(flywheel, 2340.0100514160117)
    testAngularPosition(flywheel, 37322.120724646746)
    testDeltaTime(flywheel, 0.381367661)
    testAngularVelocity(flywheel, 7.510250161552904)
    testAngularAcceleration(flywheel, -3.3685328633016502)
    testTorque(flywheel, -0.6204202219258148)
    testIsDwelling(flywheel, true)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Sportstech_WRX700.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  })

  /**
   * @description Test behaviour for the Topiom V2
   */
  test('TopiomV2_01: Correct Flywheel behaviour with a Topiom V2', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Topiom_V2))
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Topiom_V2.dragFactor)
    flywheel.maintainStateAndMetrics()

    // Inject data
    await replayRowingSession(flywheel.pushValue, { filename: 'recordings/Topiom_V2_1magnet.csv', realtime: false, loop: false })

    testSpinningTime(flywheel, 2452.8183219999933)
    testAngularPosition(flywheel, 48562.739239191025)
    testDeltaTime(flywheel, 1.6244899999999802)
    testAngularVelocity(flywheel, 3.5706653819793246)
    testAngularAcceleration(flywheel, -0.33024582035373223)
    testTorque(flywheel, 0.02904532292852202)
    testIsDwelling(flywheel, true)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Topiom_V2.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  })
})

/**
 * The seven recoveries of CECFilter_01, with an impulse missed or added halfway the third drive or the third recovery. From then on the flywheel
 * attributes the impulses to the wrong magnet, until the cyclic error filter has learned the new alignment. The theoretical spinning time and angular
 * position are those of the flywheel itself, so the count of impulses is off by one after the disturbance
 */
describe('Edge cases of the Flywheel', () => {
  test('Edge_01: Flywheel drag calculation with systematic noisy data and a missed impulse in the third drive (causing magnet misalignment)', async () => {
    const config = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    config.dragFactorSmoothing = 1 // We need to set this to see the dragfactor and GoF react to updates, we set this identical to the CEC-test
    config.flankLength = 12
    config.systematicErrorAgressiveness = 1
    config.systematicErrorNumberOfDatapoints = 440
    config.minimumTimeBetweenImpulses = 0.002
    config.maximumTimeBetweenImpulses = 0.02
    const flywheel = createFlywheel(config)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 7), 6, fuzzing.systematicNoise)
    const disturbedStream = createMissedImpulseStream(stream, findImpulse(stream, 3 * cleanSimulatorRecovery.duration + 2.5 * 63 / 86))
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)
    testIsDragFactorReliable(flywheel, false)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, disturbedStream, 7, 0, 0)

    // The first recovery
    testRecoverySpinningTime(results, 0, 2.201832157956495) // Theoretical value: 2.20136431481688, error: 0.021%
    testRecoveryAngularPosition(results, 0, 248.18581963359364) // Theoretical value: 248.18581963359367, error: -1.1e-14%
    testRecoveryDragFactor(results, 0, 121.17541312681432) // Theoretical value: 120, error: 0.98%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9406481913304257) // Theoretical value: 1, error: -5.94%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.130779075084891) // Theoretical value: 5.130708891481624, error: 0.0014%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 120.11673634206875) // Theoretical value: 120, error: 0.097%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.9876146045553824) // Theoretical value: 1, error: -1.24%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.070677734850186) // Theoretical value: 8.070787957677926, error: -0.0014%
    testRecoveryAngularPosition(results, 2, 913.1562646434331) // Theoretical value: 913.1562646434331, error: 0%
    testRecoveryDragFactor(results, 2, 119.91262043476118) // Theoretical value: 120, error: -0.073%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.9998453052086534) // Theoretical value: 1, error: -0.015%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.000474105325479) // Theoretical value: 11.000133485508984, error: 0.0031%
    testRecoveryAngularPosition(results, 3, 1244.070690821558) // Theoretical value: 1245.1178883727546, error: -0.084%
    testRecoveryDragFactor(results, 3, 119.03601390764466) // Theoretical value: 120, error: -0.80%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.9469944767461899) // Theoretical value: 1, error: -5.30%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.940474937575276) // Theoretical value: 13.940211812624707, error: 0.0019%
    testRecoveryAngularPosition(results, 4, 1577.079512102076) // Theoretical value: 1578.1267096532727, error: -0.066%
    testRecoveryDragFactor(results, 4, 119.99311307867907) // Theoretical value: 120, error: -0.0057%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.9735041720863752) // Theoretical value: 1, error: -2.65%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.869528958609152) // Theoretical value: 16.86955829147231, error: -0.00017%
    testRecoveryAngularPosition(results, 5, 1909.0411358313975) // Theoretical value: 1910.088333382594, error: -0.055%
    testRecoveryDragFactor(results, 5, 120.01436676778063) // Theoretical value: 120, error: 0.012%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9946578592479679) // Theoretical value: 1, error: -0.53%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.809619992907532) // Theoretical value: 19.809635879623823, error: -0.000080%
    testRecoveryAngularPosition(results, 6, 2242.0499571119153) // Theoretical value: 2243.097154663112, error: -0.047%
    testRecoveryDragFactor(results, 6, 120.02893881727012) // Theoretical value: 120, error: 0.024%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.999998472500352) // Theoretical value: 1, error: -0.00015%
  }, 60000)

  test('Edge_02: Flywheel drag calculation with systematic noisy data and a missed impulse in the third recovery (causing magnet misalignment)', async () => {
    const config = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    config.dragFactorSmoothing = 1 // We need to set this to see the dragfactor and GoF react to updates, we set this identical to the CEC-test
    config.flankLength = 12
    config.systematicErrorAgressiveness = 1
    config.systematicErrorNumberOfDatapoints = 440
    config.minimumTimeBetweenImpulses = 0.002
    config.maximumTimeBetweenImpulses = 0.02
    const flywheel = createFlywheel(config)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 7), 6, fuzzing.systematicNoise)
    const disturbedStream = createMissedImpulseStream(stream, findImpulse(stream, 2.5 * cleanSimulatorRecovery.duration + 2 * 63 / 86))
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)
    testIsDragFactorReliable(flywheel, false)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, disturbedStream, 7, 0, 0)

    // The first recovery
    testRecoverySpinningTime(results, 0, 2.201832157956495) // Theoretical value: 2.20136431481688, error: 0.021%
    testRecoveryAngularPosition(results, 0, 248.18581963359364) // Theoretical value: 248.18581963359367, error: -1.1e-14%
    testRecoveryDragFactor(results, 0, 121.17541312681432) // Theoretical value: 120, error: 0.98%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9406481913304257) // Theoretical value: 1, error: -5.94%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.130779075084891) // Theoretical value: 5.130708891481624, error: 0.0014%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 120.11673634206875) // Theoretical value: 120, error: 0.097%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.9876146045553824) // Theoretical value: 1, error: -1.24%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.071043836570047) // Theoretical value: 8.070787957677926, error: 0.0032%
    testRecoveryAngularPosition(results, 2, 912.1090670922365) // Theoretical value: 913.1562646434331, error: -0.11%
    testRecoveryDragFactor(results, 2, 120.11673634206875) // Theoretical value: 120, error: 0.097%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.9876146045553824) // Theoretical value: 1, error: -1.24%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.00097166649674) // Theoretical value: 11.000133485508984, error: 0.0076%
    testRecoveryAngularPosition(results, 3, 1244.070690821558) // Theoretical value: 1245.1178883727546, error: -0.084%
    testRecoveryDragFactor(results, 3, 120.2414159367451) // Theoretical value: 120, error: 0.20%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.9509878617580007) // Theoretical value: 1, error: -4.90%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.941138513074149) // Theoretical value: 13.940211812624707, error: 0.0066%
    testRecoveryAngularPosition(results, 4, 1577.079512102076) // Theoretical value: 1578.1267096532727, error: -0.066%
    testRecoveryDragFactor(results, 4, 120.08757469773472) // Theoretical value: 120, error: 0.073%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.9763053903999647) // Theoretical value: 1, error: -2.37%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.870270416255025) // Theoretical value: 16.86955829147231, error: 0.0042%
    testRecoveryAngularPosition(results, 5, 1909.0411358313975) // Theoretical value: 1910.088333382594, error: -0.055%
    testRecoveryDragFactor(results, 5, 120.03690652968398) // Theoretical value: 120, error: 0.031%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9951821494561661) // Theoretical value: 1, error: -0.48%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.810364104625155) // Theoretical value: 19.809635879623823, error: 0.0037%
    testRecoveryAngularPosition(results, 6, 2242.0499571119153) // Theoretical value: 2243.097154663112, error: -0.047%
    testRecoveryDragFactor(results, 6, 120.00134082864989) // Theoretical value: 120, error: 0.0011%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.9999991317397666) // Theoretical value: 1, error: -0.000087%
  }, 60000)

  test('Edge_03: Flywheel drag calculation with systematic noisy data and a stray datapoint in the third drive (causing magnet misalignment)', async () => {
    const config = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    config.dragFactorSmoothing = 1 // We need to set this to see the dragfactor and GoF react to updates, we set this identical to the CEC-test
    config.flankLength = 12
    config.systematicErrorAgressiveness = 1
    config.systematicErrorNumberOfDatapoints = 440
    config.minimumTimeBetweenImpulses = 0.002
    config.maximumTimeBetweenImpulses = 0.02
    const flywheel = createFlywheel(config)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 7), 6, fuzzing.systematicNoise)
    const disturbedStream = createStrayImpulseStream(stream, findImpulse(stream, 3 * cleanSimulatorRecovery.duration + 2.5 * 63 / 86), 0.0021)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)
    testIsDragFactorReliable(flywheel, false)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, disturbedStream, 7, 0, 0)

    // The first recovery
    testRecoverySpinningTime(results, 0, 2.201832157956495) // Theoretical value: 2.20136431481688, error: 0.021%
    testRecoveryAngularPosition(results, 0, 248.18581963359364) // Theoretical value: 248.18581963359367, error: -1.1e-14%
    testRecoveryDragFactor(results, 0, 121.17541312681432) // Theoretical value: 120, error: 0.98%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9406481913304257) // Theoretical value: 1, error: -5.94%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.130779075084891) // Theoretical value: 5.130708891481624, error: 0.0014%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 120.11673634206875) // Theoretical value: 120, error: 0.097%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.9876146045553824) // Theoretical value: 1, error: -1.24%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.070677734850186) // Theoretical value: 8.070787957677926, error: -0.0014%
    testRecoveryAngularPosition(results, 2, 913.1562646434331) // Theoretical value: 913.1562646434331, error: 0%
    testRecoveryDragFactor(results, 2, 119.91262043476118) // Theoretical value: 120, error: -0.073%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.9998453052086534) // Theoretical value: 1, error: -0.015%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.000348841019216) // Theoretical value: 11.000133485508984, error: 0.0020%
    testRecoveryAngularPosition(results, 3, 1246.1650859239512) // Theoretical value: 1245.1178883727546, error: 0.084%
    testRecoveryDragFactor(results, 3, 119.19941758477135) // Theoretical value: 120, error: -0.67%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.9408419191924148) // Theoretical value: 1, error: -5.92%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.94102017348907) // Theoretical value: 13.940211812624707, error: 0.0058%
    testRecoveryAngularPosition(results, 4, 1579.1739072044693) // Theoretical value: 1578.1267096532727, error: 0.066%
    testRecoveryDragFactor(results, 4, 118.59061563718272) // Theoretical value: 120, error: -1.17%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.9718760114707743) // Theoretical value: 1, error: -2.81%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.87067047853123) // Theoretical value: 16.86955829147231, error: 0.0066%
    testRecoveryAngularPosition(results, 5, 1911.1355309337907) // Theoretical value: 1910.088333382594, error: 0.055%
    testRecoveryDragFactor(results, 5, 119.4277186978375) // Theoretical value: 120, error: -0.48%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9947909151003619) // Theoretical value: 1, error: -0.52%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.810784105513946) // Theoretical value: 19.809635879623823, error: 0.0058%
    testRecoveryAngularPosition(results, 6, 2244.1443522143086) // Theoretical value: 2243.097154663112, error: 0.047%
    testRecoveryDragFactor(results, 6, 119.99683731013394) // Theoretical value: 120, error: -0.0026%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.9999992079477814) // Theoretical value: 1, error: -0.000079%
  }, 60000)

  test('Edge_04: Flywheel drag calculation with systematic noisy data and a stray datapoint in the third recovery (causing magnet misalignment)', async () => {
    const config = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    config.dragFactorSmoothing = 1 // We need to set this to see the dragfactor and GoF react to updates, we set this identical to the CEC-test
    config.flankLength = 12
    config.systematicErrorAgressiveness = 1
    config.systematicErrorNumberOfDatapoints = 440
    config.minimumTimeBetweenImpulses = 0.002
    config.maximumTimeBetweenImpulses = 0.02
    const flywheel = createFlywheel(config)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 7), 6, fuzzing.systematicNoise)
    const disturbedStream = createStrayImpulseStream(stream, findImpulse(stream, 2.5 * cleanSimulatorRecovery.duration + 2 * 63 / 86), 0.0021)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)
    testIsDragFactorReliable(flywheel, false)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, disturbedStream, 7, 0, 0)

    // The first recovery
    testRecoverySpinningTime(results, 0, 2.201832157956495) // Theoretical value: 2.20136431481688, error: 0.021%
    testRecoveryAngularPosition(results, 0, 248.18581963359364) // Theoretical value: 248.18581963359367, error: -1.1e-14%
    testRecoveryDragFactor(results, 0, 121.17541312681432) // Theoretical value: 120, error: 0.98%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9406481913304257) // Theoretical value: 1, error: -5.94%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.130779075084891) // Theoretical value: 5.130708891481624, error: 0.0014%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 120.11673634206875) // Theoretical value: 120, error: 0.097%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.9876146045553824) // Theoretical value: 1, error: -1.24%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.07104486843751) // Theoretical value: 8.070787957677926, error: 0.0032%
    testRecoveryAngularPosition(results, 2, 914.2034621946298) // Theoretical value: 913.1562646434331, error: 0.11%
    testRecoveryDragFactor(results, 2, 120.11673634206875) // Theoretical value: 120, error: 0.097%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.9876146045553824) // Theoretical value: 1, error: -1.24%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.000980353873295) // Theoretical value: 11.000133485508984, error: 0.0077%
    testRecoveryAngularPosition(results, 3, 1246.1650859239512) // Theoretical value: 1245.1178883727546, error: 0.084%
    testRecoveryDragFactor(results, 3, 119.71524526948735) // Theoretical value: 120, error: -0.24%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.9498787471367784) // Theoretical value: 1, error: -5.01%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.94179333920084) // Theoretical value: 13.940211812624707, error: 0.011%
    testRecoveryAngularPosition(results, 4, 1579.1739072044693) // Theoretical value: 1578.1267096532727, error: 0.066%
    testRecoveryDragFactor(results, 4, 118.72781570839874) // Theoretical value: 120, error: -1.06%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.9743510419955802) // Theoretical value: 1, error: -2.56%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.87147403339981) // Theoretical value: 16.86955829147231, error: 0.011%
    testRecoveryAngularPosition(results, 5, 1911.1355309337907) // Theoretical value: 1910.088333382594, error: 0.055%
    testRecoveryDragFactor(results, 5, 119.24154818359817) // Theoretical value: 120, error: -0.63%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9948739555456464) // Theoretical value: 1, error: -0.51%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.811602159525478) // Theoretical value: 19.809635879623823, error: 0.0099%
    testRecoveryAngularPosition(results, 6, 2244.1443522143086) // Theoretical value: 2243.097154663112, error: 0.047%
    testRecoveryDragFactor(results, 6, 119.99054080030486) // Theoretical value: 120, error: -0.0079%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.9999995298662417) // Theoretical value: 1, error: -0.000047%
  }, 60000)

  test('Edge_05: Flywheel drag calculation with systematic noisy data and a stray datapoint in the third drive (debounce failure causing magnet misalignment)', async () => {
    const config = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    config.dragFactorSmoothing = 1 // We need to set this to see the dragfactor and GoF react to updates, we set this identical to the CEC-test
    config.flankLength = 12
    config.systematicErrorAgressiveness = 1
    config.systematicErrorNumberOfDatapoints = 440
    config.minimumTimeBetweenImpulses = 0.002
    config.maximumTimeBetweenImpulses = 0.02
    const flywheel = createFlywheel(config)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 7), 6, fuzzing.systematicNoise)
    const disturbedStream = createStrayImpulseStream(stream, findImpulse(stream, 3 * cleanSimulatorRecovery.duration + 2.5 * 63 / 86), 0.0000021)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)
    testIsDragFactorReliable(flywheel, false)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, disturbedStream, 7, 0, 0)

    // The first recovery
    testRecoverySpinningTime(results, 0, 2.201832157956495) // Theoretical value: 2.20136431481688, error: 0.021%
    testRecoveryAngularPosition(results, 0, 248.18581963359364) // Theoretical value: 248.18581963359367, error: -1.1e-14%
    testRecoveryDragFactor(results, 0, 121.17541312681432) // Theoretical value: 120, error: 0.98%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9406481913304257) // Theoretical value: 1, error: -5.94%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.130779075084891) // Theoretical value: 5.130708891481624, error: 0.0014%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 120.11673634206875) // Theoretical value: 120, error: 0.097%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.9876146045553824) // Theoretical value: 1, error: -1.24%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.070677734850186) // Theoretical value: 8.070787957677926, error: -0.0014%
    testRecoveryAngularPosition(results, 2, 913.1562646434331) // Theoretical value: 913.1562646434331, error: 0%
    testRecoveryDragFactor(results, 2, 119.91262043476118) // Theoretical value: 120, error: -0.073%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.9998453052086534) // Theoretical value: 1, error: -0.015%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.000424407002333) // Theoretical value: 11.000133485508984, error: 0.0026%
    testRecoveryAngularPosition(results, 3, 1246.1650859239512) // Theoretical value: 1245.1178883727546, error: 0.084%
    testRecoveryDragFactor(results, 3, 119.19941758477137) // Theoretical value: 120, error: -0.67%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.9408419191924144) // Theoretical value: 1, error: -5.92%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.941095739472189) // Theoretical value: 13.940211812624707, error: 0.0063%
    testRecoveryAngularPosition(results, 4, 1579.1739072044693) // Theoretical value: 1578.1267096532727, error: 0.066%
    testRecoveryDragFactor(results, 4, 118.59061563718046) // Theoretical value: 120, error: -1.17%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.9718760114707824) // Theoretical value: 1, error: -2.81%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.87074604451434) // Theoretical value: 16.86955829147231, error: 0.0070%
    testRecoveryAngularPosition(results, 5, 1911.1355309337907) // Theoretical value: 1910.088333382594, error: 0.055%
    testRecoveryDragFactor(results, 5, 119.4277186978245) // Theoretical value: 120, error: -0.48%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9947909151003321) // Theoretical value: 1, error: -0.52%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.81085967149706) // Theoretical value: 19.809635879623823, error: 0.0062%
    testRecoveryAngularPosition(results, 6, 2244.1443522143086) // Theoretical value: 2243.097154663112, error: 0.047%
    testRecoveryDragFactor(results, 6, 119.99683731013496) // Theoretical value: 120, error: -0.0026%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.9999992079477813) // Theoretical value: 1, error: -0.000079%
  }, 60000)

  test('Edge_06: Flywheel drag calculation with systematic noisy data and a stray datapoint in the third recovery (debounce failure causing magnet misalignment)', async () => {
    const config = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    config.dragFactorSmoothing = 1 // We need to set this to see the dragfactor and GoF react to updates, we set this identical to the CEC-test
    config.flankLength = 12
    config.systematicErrorAgressiveness = 1
    config.systematicErrorNumberOfDatapoints = 440
    config.minimumTimeBetweenImpulses = 0.002
    config.maximumTimeBetweenImpulses = 0.02
    const flywheel = createFlywheel(config)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 7), 6, fuzzing.systematicNoise)
    const disturbedStream = createStrayImpulseStream(stream, findImpulse(stream, 2.5 * cleanSimulatorRecovery.duration + 2 * 63 / 86), 0.0000021)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)
    testIsDragFactorReliable(flywheel, false)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, disturbedStream, 7, 0, 0)

    // The first recovery
    testRecoverySpinningTime(results, 0, 2.201832157956495) // Theoretical value: 2.20136431481688, error: 0.021%
    testRecoveryAngularPosition(results, 0, 248.18581963359364) // Theoretical value: 248.18581963359367, error: -1.1e-14%
    testRecoveryDragFactor(results, 0, 121.17541312681432) // Theoretical value: 120, error: 0.98%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9406481913304257) // Theoretical value: 1, error: -5.94%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.130779075084891) // Theoretical value: 5.130708891481624, error: 0.0014%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 120.11673634206875) // Theoretical value: 120, error: 0.097%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.9876146045553824) // Theoretical value: 1, error: -1.24%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.071006051515564) // Theoretical value: 8.070787957677926, error: 0.0027%
    testRecoveryAngularPosition(results, 2, 914.2034621946298) // Theoretical value: 913.1562646434331, error: 0.11%
    testRecoveryDragFactor(results, 2, 119.32819552608483) // Theoretical value: 120, error: -0.56%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.9766612905475953) // Theoretical value: 1, error: -2.33%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 10.999275527760485) // Theoretical value: 11.000133485508984, error: -0.0078%
    testRecoveryAngularPosition(results, 3, 1246.1650859239512) // Theoretical value: 1245.1178883727546, error: 0.084%
    testRecoveryDragFactor(results, 3, 121.01949392440183) // Theoretical value: 120, error: 0.85%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.964383957546429) // Theoretical value: 1, error: -3.56%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.938428155441004) // Theoretical value: 13.940211812624707, error: -0.013%
    testRecoveryAngularPosition(results, 4, 1579.1739072044693) // Theoretical value: 1578.1267096532727, error: 0.066%
    testRecoveryDragFactor(results, 4, 120.509089052855) // Theoretical value: 120, error: 0.42%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.9897709430399546) // Theoretical value: 1, error: -1.02%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.867468704574108) // Theoretical value: 16.86955829147231, error: -0.012%
    testRecoveryAngularPosition(results, 5, 1911.1355309337907) // Theoretical value: 1910.088333382594, error: 0.055%
    testRecoveryDragFactor(results, 5, 120.4491652110438) // Theoretical value: 120, error: 0.37%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9987056234968781) // Theoretical value: 1, error: -0.13%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.807527223740056) // Theoretical value: 19.809635879623823, error: -0.011%
    testRecoveryAngularPosition(results, 6, 2244.1443522143086) // Theoretical value: 2243.097154663112, error: 0.047%
    testRecoveryDragFactor(results, 6, 119.99270938360917) // Theoretical value: 120, error: -0.0061%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.9999985718794153) // Theoretical value: 1, error: -0.00014%
  }, 60000)

  /**
   * The flat line of 8.2 ms is taken as the truth, so the theoretical values are those of a flywheel spinning at a constant 127.7 rad/s
   */
  test('Edge_07: Behaviour when the flywheel datapoints flatline in the recovery', async () => {
    const config = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    config.dragFactorSmoothing = 1 // We need to set this to see the dragfactor and GoF react to updates, we set this identical to the CEC-test
    config.flankLength = 12
    config.systematicErrorAgressiveness = 1
    config.systematicErrorNumberOfDatapoints = 440
    config.minimumTimeBetweenImpulses = 0.002
    config.maximumTimeBetweenImpulses = 0.02
    const flywheel = createFlywheel(config)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 1), 6, fuzzing.systematicNoise)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)
    testIsDragFactorReliable(flywheel, false)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    simulateStrokeChain(flywheel, stream, 1, 0, 0)

    // The second recovery continues as a flat line
    for (let i = 0; i < 1000; i++) {
      flywheel.pushValue(0.0082)
    }

    testSpinningTime(flywheel, 13.233460885771962) // Theoretical value: 13.232308891481626, error: 0.0087%
    testAngularPosition(flywheel, 1614.7786239451536) // Theoretical value: 1614.7786239451536, error: 0%
    testAngularVelocity(flywheel, 127.69115733242975) // Theoretical value: 127.70701843860945, error: -0.012%
    testAngularAcceleration(flywheel, 0.3262503368955228) // Theoretical value: 0
  }, 60000)

  /**
   * The flat line of 8.2 ms is taken as the truth, so the theoretical values are those of a flywheel spinning at a constant 127.7 rad/s
   */
  test('Edge_08: Behaviour when the flywheel datapoints flatline directly after the first recovery', async () => {
    const config = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    config.dragFactorSmoothing = 1 // We need to set this to see the dragfactor and GoF react to updates, we set this identical to the CEC-test
    config.flankLength = 12
    config.systematicErrorAgressiveness = 1
    config.systematicErrorNumberOfDatapoints = 440
    config.minimumTimeBetweenImpulses = 0.002
    config.maximumTimeBetweenImpulses = 0.02
    const flywheel = createFlywheel(config)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 0), 6, fuzzing.systematicNoise)
    testSpinningTime(flywheel, 0)
    testAngularPosition(flywheel, 0)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor)
    testIsDragFactorReliable(flywheel, false)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    simulateStrokeChain(flywheel, stream, 0, 0, 0)
    flywheel.markRecoveryPhaseCompleted()
    testDragFactor(flywheel, 121.17541312674976) // Theoretical value: 120, error: 0.98%

    // The drive continues as a flat line
    for (let i = 0; i < 1000; i++) {
      flywheel.pushValue(0.0082)
    }

    testSpinningTime(flywheel, 10.304700313217388) // Theoretical value: 10.302964314816881, error: 0.017%
    testAngularPosition(flywheel, 1282.8170002158322) // Theoretical value: 1282.8170002158322, error: 0%
    testAngularVelocity(flywheel, 127.78476162399338) // Theoretical value: 127.70701843860945, error: 0.061%
    testAngularAcceleration(flywheel, 0.14536944870834742) // Theoretical value: 0
  }, 60000)
})

/**
 * @ToDo Edge case Tests to be added
 * - Not maintianing state and above maxmumspeed
 * - Maintaining state and above pause time
 */

/**
 * @todo Test behaviour after reset
 */

/**
 * @description Feeds the impulses of a stroke chain to the flywheel, and marks the phases at the true phase boundaries, as Rower.js would. The flywheel
 * handles the datapoint that leaves its flank, 12 impulses behind the one pushed as its reset adds a datapoint at 0, and reports the state of that
 * datapoint after the push. So a phase is marked just before the push that hands its first datapoint to the flywheel. At each completed recovery the
 * drag calculation is recorded, and the curves hold the datapoints between recordStart and recordEnd
 */
function simulateStrokeChain (flywheel, stream, numberOfStrokes: Readonly<number>, recordStart: Readonly<number>, recordEnd: Readonly<number>) {
  const results = {
    spinningTime: [],
    angularPosition: [],
    dragFactor: [],
    dragFactorGoodnessOfFit: [],
    angularVelocityCurve: createCurveMetrics(0.000000001),
    angularAccelerationCurve: createCurveMetrics(0.000000001),
    torqueCurve: createCurveMetrics(0.000000001)
  }
  let impulse = 0
  while (impulse < stream.currentDt.length) {
    const datapoint = impulse - 12
    if (datapoint >= 0) {
      const isRecovery = isRecoveryDatapoint(stream, datapoint, numberOfStrokes)
      const wasRecovery = (datapoint === 0 || isRecoveryDatapoint(stream, datapoint - 1, numberOfStrokes))
      if (isRecovery && !wasRecovery) {
        flywheel.markRecoveryPhaseStart()
      }
      if (!isRecovery && wasRecovery) {
        flywheel.markRecoveryPhaseCompleted()
        results.spinningTime.push(flywheel.spinningTime())
        results.angularPosition.push(flywheel.angularPosition())
        results.dragFactor.push(flywheel.dragFactor() * 1000000)
        results.dragFactorGoodnessOfFit.push(flywheel.dragFactorGoodnessOfFit())
      }
    }
    flywheel.pushValue(stream.currentDt[impulse])
    if (datapoint >= 0 && stream.time[datapoint] > recordStart && stream.time[datapoint] <= recordEnd) {
      results.angularVelocityCurve.push(flywheel.angularVelocity())
      results.angularAccelerationCurve.push(flywheel.angularAcceleration())
      results.torqueCurve.push(flywheel.torque())
    }
    impulse++
  }
  return results
}

/**
 * @description A datapoint belongs to a recovery when its whole time step lies within it: the step that crosses the catch belongs to the drive.
 * The recovery after the last drive lasts until the end of the chain, as it can be the dwell
 */
function isRecoveryDatapoint (stream, datapoint: Readonly<number>, numberOfStrokes: Readonly<number>): boolean {
  const stepStart = (datapoint > 0 ? stream.time[datapoint - 1] : 0)
  const cycleDuration = cleanSimulatorRecovery.duration + 63 / 86
  const recovery = Math.floor(stepStart / cycleDuration)
  return (recovery >= numberOfStrokes || stream.time[datapoint] <= recovery * cycleDuration + cleanSimulatorRecovery.duration)
}

/**
 * @description The impulses as the flywheel receives them when the sensor misses the given impulse: its currentDt merges with the next one, so from
 * then on the flywheel attributes every impulse to the previous magnet
 */
function createMissedImpulseStream (stream, impulse: Readonly<number>) {
  const currentDt = []
  const time = []
  let i = 0
  while (i < stream.currentDt.length) {
    if (i !== impulse) {
      currentDt.push(i === impulse + 1 ? stream.currentDt[impulse] + stream.currentDt[i] : stream.currentDt[i])
      time.push(stream.time[i])
    }
    i++
  }
  return { currentDt, time }
}

/**
 * @description The impulses as the flywheel receives them when a stray impulse splits the currentDt of the given impulse, so from then on the
 * flywheel attributes every impulse to the next magnet
 */
function createStrayImpulseStream (stream, impulse: Readonly<number>, strayDeltaTime: Readonly<number>) {
  const currentDt = []
  const time = []
  let i = 0
  while (i < stream.currentDt.length) {
    if (i === impulse) {
      currentDt.push(strayDeltaTime)
      time.push((impulse > 0 ? stream.time[impulse - 1] : 0) + strayDeltaTime)
      currentDt.push(stream.currentDt[i] - strayDeltaTime)
    } else {
      currentDt.push(stream.currentDt[i])
    }
    time.push(stream.time[i])
    i++
  }
  return { currentDt, time }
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

function testDeltaTime (flywheel, expectedValue) {
  assert.strictEqual(flywheel.deltaTime(), expectedValue, `deltaTime should be ${expectedValue} sec at ${flywheel.spinningTime()} sec, is ${flywheel.deltaTime()}`)
}

function testSpinningTime (flywheel, expectedValue) {
  assert.strictEqual(flywheel.spinningTime(), expectedValue, `spinningTime should be ${expectedValue} sec at ${flywheel.spinningTime()} sec, is ${flywheel.spinningTime()}`)
}

function testAngularPosition (flywheel, expectedValue) {
  assert.strictEqual(flywheel.angularPosition(), expectedValue, `angularPosition should be ${expectedValue} Radians at ${flywheel.spinningTime()} sec, is ${flywheel.angularPosition()}`)
}

function testAngularVelocity (flywheel, expectedValue) {
  assert.strictEqual(flywheel.angularVelocity(), expectedValue, `angularVelocity should be ${expectedValue} Radians/sec at ${flywheel.spinningTime()} sec, is ${flywheel.angularVelocity()}`)
}

function testAngularAcceleration (flywheel, expectedValue) {
  assert.strictEqual(flywheel.angularAcceleration(), expectedValue, `angularAcceleration should be ${expectedValue} Radians/sec^2 at ${flywheel.spinningTime()} sec, is ${flywheel.angularAcceleration()}`)
}

function testTorque (flywheel, expectedValue) {
  assert.strictEqual(flywheel.torque(), expectedValue, `Torque should be ${expectedValue} N/M at ${flywheel.spinningTime()} sec, is ${flywheel.torque()}`)
}

function testDragFactor (flywheel, expectedValue) {
  assert.strictEqual(flywheel.dragFactor() * 1000000, expectedValue, `Drag Factor should be ${expectedValue} N*m*s^2 at ${flywheel.spinningTime()} sec, is ${flywheel.dragFactor() * 1000000}`)
}

function testDragFactorGoodnessOfFit (flywheel, expectedValue) {
  assert.strictEqual(flywheel.dragFactorGoodnessOfFit(), expectedValue, `Drag Factor goodness of fit should be ${expectedValue} at ${flywheel.spinningTime()} sec, is ${flywheel.dragFactorGoodnessOfFit()}`)
}

function testIsDragFactorReliable (flywheel, expectedValue) {
  assert.strictEqual(flywheel.dragFactorIsReliable(), expectedValue, `Drag Factor should be ${expectedValue} at ${flywheel.spinningTime()} sec, is ${flywheel.dragFactorIsReliable()}`)
}

function testIsDwelling (flywheel, expectedValue) {
  assert.strictEqual(flywheel.isDwelling(), expectedValue, `isDwelling should be ${expectedValue} at ${flywheel.spinningTime()} sec, is ${flywheel.isDwelling()}`)
}

function testIsUnpowered (flywheel, expectedValue) {
  assert.strictEqual(flywheel.isUnpowered(), expectedValue, `isUnpowered should be ${expectedValue} at ${flywheel.spinningTime()} sec, is ${flywheel.isUnpowered()}`)
}

function testIsPowered (flywheel, expectedValue) {
  assert.strictEqual(flywheel.isPowered(), expectedValue, `isPowered should be ${expectedValue} at ${flywheel.spinningTime()} sec, is ${flywheel.isPowered()}`)
}

function testIsAboveMinimumSpeed (flywheel, expectedValue) {
  assert.strictEqual(flywheel.isAboveMinimumSpeed(), expectedValue, `isAboveMinimumSpeed should be ${expectedValue} at ${flywheel.spinningTime()} sec, is ${flywheel.isAboveMinimumSpeed()}`)
}

function testCurve (curveMetrics: Readonly<CurveAndMetrics>, expectedValue: Readonly<number>) {
  assert.strictEqual(curveMetrics.curve.toString(), expectedValue.toString(), `Expected curve should be ${expectedValue}, encountered ${curveMetrics.curve}`)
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

function testTotalWork (flywheel, expectedValue) {
  assert.strictEqual(flywheel.totalWork(), expectedValue, `totalWork should be ${expectedValue} Joules at ${flywheel.spinningTime()} sec, is ${flywheel.totalWork()}`)
}

function testRecoverySpinningTime (results, recovery: Readonly<number>, expectedValue) {
  assert.strictEqual(results.spinningTime[recovery], expectedValue, `spinningTime at the end of recovery ${recovery} should be ${expectedValue} sec, is ${results.spinningTime[recovery]}`)
}

function testRecoveryAngularPosition (results, recovery: Readonly<number>, expectedValue) {
  assert.strictEqual(results.angularPosition[recovery], expectedValue, `angularPosition at the end of recovery ${recovery} should be ${expectedValue} Radians, is ${results.angularPosition[recovery]}`)
}

function testRecoveryDragFactor (results, recovery: Readonly<number>, expectedValue) {
  assert.strictEqual(results.dragFactor[recovery], expectedValue, `Drag Factor after recovery ${recovery} should be ${expectedValue}, is ${results.dragFactor[recovery]}`)
}

function testRecoveryDragFactorGoodnessOfFit (results, recovery: Readonly<number>, expectedValue) {
  assert.strictEqual(results.dragFactorGoodnessOfFit[recovery], expectedValue, `Drag Factor goodness of fit after recovery ${recovery} should be ${expectedValue}, is ${results.dragFactorGoodnessOfFit[recovery]}`)
}
