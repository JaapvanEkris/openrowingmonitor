/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file This test is a test of the Flywheel object, that tests whether it translates the impulses of the magnets correctly into the angular position,
 * velocity, acceleration, torque and drag factor of the flywheel, and whether it reports the flywheel's state correctly to the stroke detection.
 *
 * The tests, in order of appearance:
 * - Init_01 to _04: Behaviour at initialisation, and with datapoints pushed before and after triggering maintainStateAndMetrics()
 * - Init_05: The state inspection functions before the flank is complete and while the datapoint at 0 that the reset adds is in it
 * - Init_06: Angular position and spinning time start with the same datapoint, at the start and after a softReset()
 * - Init_07: The datapoint at 0 has no weight in the stroke detection
 * - StrokeDetection_01 to _04: The state inspection functions used by the stroke detection, with constant datapoints (with a recovery slope above and
 *   at 0), slightly decaying and slightly accelerating datapoints
 * - Behaviour_01: Behaviour when switching maintainStateOnly on
 * - Data_Behaviour_01: Response to a noise-free stroke
 * - Alg_Integration_01 to _03: Integration with the underlying MovingRegressor, for a quadratic and a cubic function, the latter also with +/- 0.0001 error
 * - Drag_01 and _02: Drag factor after one and after seven recoveries of the stroke chain with clean data, Drag_02 being the baseline for the CECFilter
 *   and Edge tests
 * - Drag_03 and _04: Rejection of a recovery with a slope of 0, and acceptance of a recovery with a marginal slope
 * - Drag_05: Rejection of a recovery with too few datapoints
 * - CECFilter_01 to _03: The seven recoveries of Drag_02 with systematic, random, and random and systematic noise, testing the cyclic error filter
 * - CurveFidelity_01 to _09: Velocity, acceleration and torque curves of the third drive of a three-stroke chain with clean data, for the pyramid,
 *   parabola, dromedaryLeft, dromedaryRight, camel, alps, artificialStroke and cleanSimulatorDrive; _09 takes the recovery before that drive
 * - Noisy_CurveFidelity_01 to _09, Biased_CurveFidelity_01 to _09 and RandomAndSystematic_CurveFidelity_01 to _09: The same with random, systematic,
 *   and random and systematic noise
 * - Totals_01 to _04: Totals, state and the curves of the last drive after 200 strokes, with clean data, random, systematic, and random and
 *   systematic noise, and the stability of the drag factor, spinning time and work over those 200 strokes
 * - Dwell_01 to _04: State after six strokes and a dwell, with the same four noise variants
 * - Theoretical_01 to _03: Recorded simulations of the theoretical model: clean, with random noise and with magnet positioning errors
 * - C2_ModelC_01, C2_RowErg_01, DKN_R320_01, NordicT_RX800_01, Merarch_R50_01, Oartec_Slider_01, Schwinn_Wndrggr_01, Sportstech_WRX700_01 and _02,
 *   TopiomV2_01: Recorded sessions with the supported machine profiles. As the Flywheel doesn't detect strokes, none of the recorded data triggers
 *   the drag calculation
 * - Edge_01 to _06: The seven recoveries of CECFilter_01 with a missed impulse, a stray datapoint or a debounce failure halfway the third drive or the
 *   third recovery, causing a magnet misalignment
 * - Edge_07 and _08: Datapoints that flatline in the second recovery, and in the drive directly after the first recovery
 * - Input_01 to _03: Skipping of datapoints that aren't a positive number or exceed maximumStrokeTimeBeforePause, and of datapoints below
 *   minimumTimeBetweenImpulses at startup and in a pause; acceptance of the latter otherwise, and of datapoints above maximumTimeBetweenImpulses
 * - Config_01 and _02: A fixed drag factor (autoAdjustDragFactor off) and a fixed minimumRecoverySlope (autoAdjustRecoverySlope off)
 * - Reset_01 to _03: Behaviour after reset(), compared with a new flywheel, and after softReset(), which keeps the totals and the drag factor and
 *   returns the flank, the filter and the recovery slope to their start
 * - Pause_01: A recovery that ends in a pause, and the totals during the pause
 * - Phase_01: Completing a recovery without datapoints
 * - Work_01: The work as the sum of the positive torques in the drive
 * - STRESS_01 and _02: Interval sessions of 200 strokes with four pauses, with clean data and with random and systematic noise
 *
 * Test coverage:
 *  - Statement coverage: 100%
 *  - Branch coverage: 99.11%
 *  - Function coverage: 100%
 *  - Line coverage: 100%
 */
// @vitest-environment node
import { test, assert, describe } from 'vitest'
import { deepMerge } from '../tools/Helper.js'
import { alps, artificialStroke, camel, cleanSimulatorDrive, cleanSimulatorDwell, cleanSimulatorRecovery, createImpulseStream, createStrokeChain, dromedaryLeft, dromedaryRight, parabola, pyramid, fuzzing, type impulseStream } from './utils/BasicCurves.ts'
import { createCurveMetrics, type CurveMetrics } from './utils/CurveMetrics.ts'
import { replayRowingSession } from '../recorders/RowingReplayer.js'
import rowerProfiles from '../../config/rowerProfiles.js'

import { createFlywheel, type Flywheel } from './Flywheel.ts'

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
    testAngularPosition(flywheel, 251.32741228718342)
    testAngularVelocity(flywheel, 130.89969389957477)
    testAngularAcceleration(flywheel, 7.641968291334616e-13)
    testTorque(flywheel, 1.88482028493034)
    testDragFactor(flywheel, baseConfig.dragFactor)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, false)
    testIsPowered(flywheel, true)
    testIsAboveMinimumSpeed(flywheel, true)
  })

  /**
   * @description The datapoint at 0 that the reset adds may not make the flywheel look like it is spinning, as Rower.js would start a session on it
   */
  test('Init_05: No state inspection function is true before the flank is complete, and isAboveMinimumSpeed() only once the datapoint at 0 has left it', () => {
    const flywheel = createFlywheel(baseConfig)
    let impulse = 0
    while (impulse < baseConfig.flankLength - 1) {
      flywheel.pushValue(0.008)
      testIsAboveMinimumSpeed(flywheel, false)
      testIsUnpowered(flywheel, false)
      testIsDwelling(flywheel, false)
      // With the last push, the flank is complete, but still starts with the datapoint at 0
      if (impulse < baseConfig.flankLength - 2) { testIsPowered(flywheel, false) }
      impulse++
    }
    flywheel.pushValue(0.008)
    testIsAboveMinimumSpeed(flywheel, true)
    testIsPowered(flywheel, true)
  }, 120000)

  /**
   * @description The angular position and the spinning time count the same datapoints: both start with the first datapoint that leaves the flank
   * after the metrics are maintained, also when that happens while the datapoint at 0 that the reset adds is still in the flank
   */
  test('Init_06: Angular position and spinning time start with the same datapoint', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const angleBetweenImpulses = (2 * Math.PI) / settings.numOfImpulsesPerRevolution
    const flywheel = createFlywheel(settings)

    // As Rower.js starts: the metrics are maintained once the flank is complete
    let impulse = 0
    while (impulse < 20) {
      flywheel.pushValue(0.008)
      impulse++
    }
    flywheel.maintainStateAndMetrics()
    while (impulse < 120) {
      flywheel.pushValue(0.008)
      impulse++
    }
    assert.closeTo(flywheel.angularPosition() / angleBetweenImpulses, 100, 1e-9, 'After 100 pushes, 100 datapoints should have left the flank')
    assert.closeTo(flywheel.spinningTime() / 0.008, 100, 1e-9, 'The spinning time should count the same 100 datapoints')

    // After a softReset(), with the metrics maintained at once, the datapoint at 0 leaves the flank with the 12th push
    const pausedAngularPosition = flywheel.angularPosition()
    const pausedSpinningTime = flywheel.spinningTime()
    flywheel.softReset()
    while (impulse < 220) {
      flywheel.pushValue(0.008)
      impulse++
    }
    assert.closeTo((flywheel.angularPosition() - pausedAngularPosition) / angleBetweenImpulses, 100 - settings.flankLength, 1e-9, 'The datapoint at 0 shouldn\'t count as an impulse')
    assert.closeTo((flywheel.spinningTime() - pausedSpinningTime) / 0.008, 100 - settings.flankLength, 1e-9, 'The spinning time should count the same datapoints')
  }, 120000)

  /**
   * @description The datapoint at 0 that the reset adds has no weight in the stroke detection, so a spin-down is unpowered as soon as the flank is
   * complete, while that datapoint is still at its begin
   */
  test('Init_07: The datapoint at 0 has no weight in the stroke detection', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const flywheel = createFlywheel(settings)
    const stream = createImpulseStream(cleanSimulatorRecovery, 6, fuzzing.noNoise)

    let impulse = 0
    while (impulse < settings.flankLength - 2) {
      flywheel.pushValue(stream.currentDt[impulse])
      testIsUnpowered(flywheel, false)
      impulse++
    }
    flywheel.pushValue(stream.currentDt[impulse])
    testIsUnpowered(flywheel, true)
    testIsAboveMinimumSpeed(flywheel, false)
  }, 120000)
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
    testAngularVelocity(flywheel, 52.044510029312505)
    testAngularAcceleration(flywheel, -172.21459767391784)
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
    testAngularVelocity(flywheel, +0)
    testAngularAcceleration(flywheel, +0)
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
    testAngularVelocity(flywheel, +0) // Theoretical value: 4, error: -100.00%
    testAngularAcceleration(flywheel, +0) // Theoretical value: 4, error: -100.00%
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
    testAngularVelocity(flywheel, 13.084525503650074) // Theoretical value: 13.13431974, error: -0.38%
    testAngularAcceleration(flywheel, 11.036808699308276) // Theoretical value: 11.20766866, error: -1.52%
    flywheel.pushValue(0.045533402601137) // Datapoint 22
    testDeltaTime(flywheel, 0.077155055952201) // Values from Datapoint 10 are now passsing through
    testSpinningTime(flywheel, 1.278433166524482)
    testAngularPosition(flywheel, 10.471975511965976)
    testAngularVelocity(flywheel, 13.95737477525168) // Theoretical value: 14.01690675, error: -0.42%
    testAngularAcceleration(flywheel, 11.460464596168197) // Theoretical value: 11.670599, error: -1.80%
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
    testAngularVelocity(flywheel, 15.659331443869462) // Theoretical value: 15.72146448, error: -0.40%
    testAngularAcceleration(flywheel, 12.30330906135852) // Theoretical value: 12.51629233, error: -1.70%
    flywheel.pushValue(0.041735157665124) // Datapoint 25
    testDeltaTime(flywheel, 0.064914611722656) // Values from Datapoint 13 are now passsing through, so we cleared all startup noise
    testSpinningTime(flywheel, 1.484296667019730)
    testAngularPosition(flywheel, 13.613568165555769)
    testAngularVelocity(flywheel, 16.492736769012833) // Theoretical value: 16.54659646, error: -0.33%
    testAngularAcceleration(flywheel, 12.721354618927766) // Theoretical value: 12.90578, error: -1.43%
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
    testAngularVelocity(flywheel, 18.106493986726207) // Theoretical value: 18.1491213, error: -0.23%
    testAngularAcceleration(flywheel, 13.486098587089874) // Theoretical value: 13.63046058, error: -1.06%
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
    testAngularVelocity(flywheel, +0) // Theoretical value: 4, error: -100.00%
    testAngularAcceleration(flywheel, +0) // Theoretical value: 4, error: -100.00%
    flywheel.pushValue(0.065014611722656) // Datapoint 13
    testDeltaTime(flywheel, 0.231915755285445) // Values from Datapoint 1 are now passsing through
    testSpinningTime(flywheel, 0.231915755285445)
    testAngularPosition(flywheel, 1.0471975511965976)
    testAngularVelocity(flywheel, 4.531860464970179) // Theoretical value: 5.088478654, error: -10.94%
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
    testAngularVelocity(flywheel, 8.311508791861899) // Theoretical value: 8.33516595, error: -0.28%
    testAngularAcceleration(flywheel, 8.926483737064178) // Theoretical value: 8.247544568, error: 8.23%
    flywheel.pushValue(0.054329670373632) // Datapoint 17
    testDeltaTime(flywheel, 0.118590308292909) // Values from Datapoint 5 are now passsing through
    testSpinningTime(flywheel, 0.8265144029711239)
    testAngularPosition(flywheel, 5.235987755982988)
    testAngularVelocity(flywheel, 9.350932841462953) // Theoretical value: 9.354539908, error: -0.039%
    testAngularAcceleration(flywheel, 9.338349982724095) // Theoretical value: 8.958486418, error: 4.24%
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
    testAngularVelocity(flywheel, 15.65917726744215) // Theoretical value: 15.72146448, error: -0.40%
    testAngularAcceleration(flywheel, 12.293943917142027) // Theoretical value: 12.51629233, error: -1.78%
    flywheel.pushValue(0.041835157665124) // Datapoint 25
    testDeltaTime(flywheel, 0.065014611722656) // Values from Datapoint 13 are now passsing through, so we cleared all startup noise
    testSpinningTime(flywheel, 1.4843966670197288)
    testAngularPosition(flywheel, 13.613568165555769)
    testAngularVelocity(flywheel, 16.494472505420337) // Theoretical value: 16.54659646, error: -0.32%
    testAngularAcceleration(flywheel, 12.710407075808066) // Theoretical value: 12.90578, error: -1.51%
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
    testAngularVelocity(flywheel, 19.664430174199648) // Theoretical value: 19.69507697, error: -0.16%
    testAngularAcceleration(flywheel, 14.154531841305216) // Theoretical value: 14.29478659, error: -0.98%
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
    testAngularVelocity(flywheel, 21.166541683421823) // Theoretical value: 21.19144586, error: -0.12%
    testAngularAcceleration(flywheel, 14.78202878960406) // Theoretical value: 14.90963951, error: -0.86%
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
    testRecoveryDragFactorGoodnessOfFit(results, 0, 1) // Theoretical value: 1, error: 0%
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
    testRecoveryDragFactorGoodnessOfFit(results, 0, 1) // Theoretical value: 1, error: 0%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.130708891481624) // Theoretical value: 5.130708891481624, error: 0%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 119.9999999999965) // Theoretical value: 120, error: -2.9e-12%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 1) // Theoretical value: 1, error: 0%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.070787957677926) // Theoretical value: 8.070787957677926, error: 0%
    testRecoveryAngularPosition(results, 2, 913.1562646434331) // Theoretical value: 913.1562646434331, error: 0%
    testRecoveryDragFactor(results, 2, 119.9999999999997) // Theoretical value: 120, error: -2.5e-13%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 1) // Theoretical value: 1, error: 0%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.000133485508984) // Theoretical value: 11.000133485508984, error: 0%
    testRecoveryAngularPosition(results, 3, 1245.1178883727546) // Theoretical value: 1245.1178883727546, error: 0%
    testRecoveryDragFactor(results, 3, 119.99999999999729) // Theoretical value: 120, error: -2.3e-12%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 1) // Theoretical value: 1, error: 0%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.940211812624707) // Theoretical value: 13.940211812624707, error: 0%
    testRecoveryAngularPosition(results, 4, 1578.1267096532727) // Theoretical value: 1578.1267096532727, error: 0%
    testRecoveryDragFactor(results, 4, 120.00000000000203) // Theoretical value: 120, error: 1.7e-12%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 1) // Theoretical value: 1, error: 0%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.86955829147231) // Theoretical value: 16.86955829147231, error: 0%
    testRecoveryAngularPosition(results, 5, 1910.088333382594) // Theoretical value: 1910.088333382594, error: 0%
    testRecoveryDragFactor(results, 5, 119.99999999999838) // Theoretical value: 120, error: -1.4e-12%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 1) // Theoretical value: 1, error: 0%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.809635879623823) // Theoretical value: 19.809635879623823, error: 0%
    testRecoveryAngularPosition(results, 6, 2243.097154663112) // Theoretical value: 2243.097154663112, error: 0%
    testRecoveryDragFactor(results, 6, 119.99999999999184) // Theoretical value: 120, error: -6.8e-12%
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
    testDragFactorGoodnessOfFit(flywheel, 0.997080291970803)
  })

  /**
   * A recovery needs more datapoints than minimumRecoveryTime / maximumTimeBetweenImpulses, 65 for the theoretical model. Clean data gives the true
   * drag factor of 120, so a rejected recovery shows as the profile's drag factor of 68
   */
  test('Drag_05: A recovery with too few datapoints is rejected', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const minimumDragFactorSamples = Math.floor(settings.minimumRecoveryTime / settings.maximumTimeBetweenImpulses)
    const stream = createImpulseStream(cleanSimulatorRecovery, 6, fuzzing.noNoise)
    const rejected = createFlywheel(settings)
    const accepted = createFlywheel(settings)

    rejected.maintainStateAndMetrics()
    accepted.maintainStateAndMetrics()
    rejected.markRecoveryPhaseStart()
    accepted.markRecoveryPhaseStart()
    // The 12th push hands over the datapoint at 0 that the reset adds, which isn't an impulse, so after 12 + n pushes the recovery holds n datapoints
    let impulse = 0
    while (impulse < 12 + minimumDragFactorSamples) {
      rejected.pushValue(stream.currentDt[impulse])
      accepted.pushValue(stream.currentDt[impulse])
      impulse++
    }
    accepted.pushValue(stream.currentDt[impulse])
    rejected.markRecoveryPhaseCompleted()
    accepted.markRecoveryPhaseCompleted()

    testDragFactor(rejected, rowerProfiles.Theoretical_Model.dragFactor)
    testIsDragFactorReliable(rejected, false)
    testIsDragFactorReliable(accepted, true)
    assert.closeTo(accepted.dragFactor() * 1000000, theoreticalDragFactor, 1e-9, 'The recovery with enough datapoints should give the true drag factor')
  }, 120000)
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
    testRecoveryDragFactor(results, 0, 121.17541312678206) // Theoretical value: 120, error: 0.98%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9406485727223571) // Theoretical value: 1, error: -5.94%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.13076607913644) // Theoretical value: 5.130708891481624, error: 0.0011%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 120.5670841433743) // Theoretical value: 120, error: 0.47%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.986403350790236) // Theoretical value: 1, error: -1.36%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.070662343908497) // Theoretical value: 8.070787957677926, error: -0.0016%
    testRecoveryAngularPosition(results, 2, 913.1562646434331) // Theoretical value: 913.1562646434331, error: 0%
    testRecoveryDragFactor(results, 2, 119.89967020714161) // Theoretical value: 120, error: -0.084%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.9998397693582225) // Theoretical value: 1, error: -0.016%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.000041081083616) // Theoretical value: 11.000133485508984, error: -0.00084%
    testRecoveryAngularPosition(results, 3, 1245.1178883727546) // Theoretical value: 1245.1178883727546, error: 0%
    testRecoveryDragFactor(results, 3, 120.0199757357106) // Theoretical value: 120, error: 0.017%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.9999966745835542) // Theoretical value: 1, error: -0.00033%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.940144440819727) // Theoretical value: 13.940211812624707, error: -0.00048%
    testRecoveryAngularPosition(results, 4, 1578.1267096532727) // Theoretical value: 1578.1267096532727, error: 0%
    testRecoveryDragFactor(results, 4, 120.01920092356333) // Theoretical value: 120, error: 0.016%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.999998469095877) // Theoretical value: 1, error: -0.00015%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.86949695616875) // Theoretical value: 16.86955829147231, error: -0.00036%
    testRecoveryAngularPosition(results, 5, 1910.088333382594) // Theoretical value: 1910.088333382594, error: 0%
    testRecoveryDragFactor(results, 5, 119.99994565397287) // Theoretical value: 120, error: -0.000045%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9999999980402952) // Theoretical value: 1, error: -2.0e-7%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.809574662634187) // Theoretical value: 19.809635879623823, error: -0.00031%
    testRecoveryAngularPosition(results, 6, 2243.097154663112) // Theoretical value: 2243.097154663112, error: 0%
    testRecoveryDragFactor(results, 6, 119.99998174700934) // Theoretical value: 120, error: -0.000015%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.9999999999890622) // Theoretical value: 1, error: -1.1e-9%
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
    testRecoveryDragFactor(results, 0, 120.0149035624853) // Theoretical value: 120, error: 0.012%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.999734203980143) // Theoretical value: 1, error: -0.027%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.130677692224149) // Theoretical value: 5.130708891481624, error: -0.00061%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 119.96388613578752) // Theoretical value: 120, error: -0.030%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.9997198398488609) // Theoretical value: 1, error: -0.028%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.070843504884417) // Theoretical value: 8.070787957677926, error: 0.00069%
    testRecoveryAngularPosition(results, 2, 913.1562646434331) // Theoretical value: 913.1562646434331, error: 0%
    testRecoveryDragFactor(results, 2, 119.98301275368571) // Theoretical value: 120, error: -0.014%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.999717177477176) // Theoretical value: 1, error: -0.028%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.000177565927414) // Theoretical value: 11.000133485508984, error: 0.00040%
    testRecoveryAngularPosition(results, 3, 1245.1178883727546) // Theoretical value: 1245.1178883727546, error: 0%
    testRecoveryDragFactor(results, 3, 120.00151075987344) // Theoretical value: 120, error: 0.0013%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.9997161125782341) // Theoretical value: 1, error: -0.028%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.940216934587372) // Theoretical value: 13.940211812624707, error: 0.000037%
    testRecoveryAngularPosition(results, 4, 1578.1267096532727) // Theoretical value: 1578.1267096532727, error: 0%
    testRecoveryDragFactor(results, 4, 120.10238539432748) // Theoretical value: 120, error: 0.085%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.9997042667802701) // Theoretical value: 1, error: -0.030%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.869545840118985) // Theoretical value: 16.86955829147231, error: -0.000074%
    testRecoveryAngularPosition(results, 5, 1910.088333382594) // Theoretical value: 1910.088333382594, error: 0%
    testRecoveryDragFactor(results, 5, 120.05014367556696) // Theoretical value: 120, error: 0.042%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9997186185978899) // Theoretical value: 1, error: -0.028%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.809510148708707) // Theoretical value: 19.809635879623823, error: -0.00063%
    testRecoveryAngularPosition(results, 6, 2243.097154663112) // Theoretical value: 2243.097154663112, error: 0%
    testRecoveryDragFactor(results, 6, 119.90442370411735) // Theoretical value: 120, error: -0.080%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.9997069197982071) // Theoretical value: 1, error: -0.029%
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
    testRecoveryDragFactor(results, 0, 119.98722409070686) // Theoretical value: 120, error: -0.011%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9476601209692764) // Theoretical value: 1, error: -5.23%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.130735367374946) // Theoretical value: 5.130708891481624, error: 0.00052%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 120.06272002052769) // Theoretical value: 120, error: 0.052%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.989893237707031) // Theoretical value: 1, error: -1.01%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.070728002677399) // Theoretical value: 8.070787957677926, error: -0.00074%
    testRecoveryAngularPosition(results, 2, 913.1562646434331) // Theoretical value: 913.1562646434331, error: 0%
    testRecoveryDragFactor(results, 2, 119.92455430602554) // Theoretical value: 120, error: -0.063%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.9995830857044383) // Theoretical value: 1, error: -0.042%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.00009149026686) // Theoretical value: 11.000133485508984, error: -0.00038%
    testRecoveryAngularPosition(results, 3, 1245.1178883727546) // Theoretical value: 1245.1178883727546, error: 0%
    testRecoveryDragFactor(results, 3, 120.00235257074624) // Theoretical value: 120, error: 0.0020%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.9997122076736475) // Theoretical value: 1, error: -0.029%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.940148097295904) // Theoretical value: 13.940211812624707, error: -0.00046%
    testRecoveryAngularPosition(results, 4, 1578.1267096532727) // Theoretical value: 1578.1267096532727, error: 0%
    testRecoveryDragFactor(results, 4, 120.098503363427) // Theoretical value: 120, error: 0.082%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.9997053709533013) // Theoretical value: 1, error: -0.029%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.869480052067363) // Theoretical value: 16.86955829147231, error: -0.00046%
    testRecoveryAngularPosition(results, 5, 1910.088333382594) // Theoretical value: 1910.088333382594, error: 0%
    testRecoveryDragFactor(results, 5, 120.04930967783895) // Theoretical value: 120, error: 0.041%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9997185789608617) // Theoretical value: 1, error: -0.028%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.809444043494032) // Theoretical value: 19.809635879623823, error: -0.00097%
    testRecoveryAngularPosition(results, 6, 2243.097154663112) // Theoretical value: 2243.097154663112, error: 0%
    testRecoveryDragFactor(results, 6, 119.90370097822401) // Theoretical value: 120, error: -0.080%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.9997068930628066) // Theoretical value: 1, error: -0.029%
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
    testCurveAverage(curveMetrics, 116.52703864044356) // Theoretical value: 116.5297625875102, error: -0.0023%
    testCurvePeak(curveMetrics, 131.95314397815358) // Theoretical value: 131.9138794662544, error: 0.030%
    testCurvePeakPosition(curveMetrics, 0.9113924050632911) // Theoretical value: 0.9113924050632911, error: 0%
    testCurve(curveMetrics, [97.39146486262683, 97.31496842134459, 97.26877629820723, 97.25845492941934, 97.28745914745612, 97.35713918936163, 97.46761333835906, 97.61749138311406, 97.80488099114851, 98.02975350687998, 98.2916303326906, 98.58986442297211, 98.92395317077194, 99.29341399703347, 99.69771816244088, 100.13629715122562, 100.60854591737507, 101.11382622510394, 101.65147004576926, 102.22078297501753, 102.8210476361649, 103.45152703847384, 104.11146786195809, 104.80010364365404, 105.51665784366003, 106.26037648833005, 107.03069652783734, 107.82694249051758, 108.64909953278936, 109.5002660987293, 110.37882321367306, 111.28171744829604, 112.2078853744265, 113.15279255792325, 114.10939804754878, 115.06867470401824, 116.02106009864349, 116.95741923991261, 117.8696480648722, 118.75132631044517, 119.5980684441763, 120.4102974560567, 121.18672053879425, 121.92675956177766, 122.63437344541535, 123.31189253629725, 123.96016576888633, 124.5800032662703, 125.1720097693796, 125.73669492351456, 126.27453463502616, 126.7859734081701, 127.27142616222477, 127.73127988002352, 128.1658951043724, 128.5756072967029, 128.960728070588, 129.3215463113451, 129.6583291914419, 129.97132309042007, 130.26075442700488, 130.52683041006827, 130.769739714481, 130.98965308701023, 131.18672364525105, 131.36108684032723, 131.51286275010432, 131.64215989970933, 131.74906468565075, 131.8336460766808, 131.89592187428576, 131.93577390149872, 131.95314397815358, 131.94818393948853, 131.91985280279954, 131.86731332728647, 131.7908161123363, 131.6910176372498, 131.5703292112193, 131.4321533638041])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 70) // Theoretical value: 70, error: 0%
    testCurveAverage(curveMetrics, 53.49951779515222) // Theoretical value: 54.120747544999226, error: -1.15%
    testCurvePeak(curveMetrics, 98.72052634889943) // Theoretical value: 107.7679295288802, error: -8.40%
    testCurvePeakPosition(curveMetrics, 0.463768115942029) // Theoretical value: 0.463768115942029, error: 0%
    testCurve(curveMetrics, [2.6878405060213897, 5.729559306349681, 8.965722315455537, 12.3343993035543, 15.778611834103344, 19.244948711607584, 22.720314909223987, 26.193624642746435, 29.658334134024447, 33.11221818944787, 36.55419251578151, 39.98315706352281, 43.39805429865739, 46.797871624559946, 50.18164343986239, 53.5484528305143, 56.89743289845974, 60.22776773519205, 63.53869305124354, 66.82949647711321, 70.09951755383142, 73.34814743345095, 76.57426557684744, 79.77206871463979, 82.92834620565057, 86.0114054155976, 88.91491223481884, 91.58252648015984, 93.96278555668974, 95.93609654977827, 97.41703598151021, 98.35413658652509, 98.72052634889943, 98.50879341789059, 97.72941987526758, 96.4120209101614, 94.6040688521385, 92.37520576022946, 89.85549572137326, 87.10747877699019, 84.18499978473756, 81.19599848192465, 78.19613235679293, 75.20550029208441, 72.22918570089344, 69.26759536053831, 66.31992462087929, 63.38539526244281, 60.463259778948654, 57.55279887910914, 54.653319194296316, 51.76415117057328, 48.884647122717844, 46.01417943335134, 43.15213888127226, 40.29793308524263, 37.450985049960224, 34.610731803117005, 31.776623114490153, 28.94812028706925, 26.124695011605393, 23.30583379911347, 20.491049957028522, 17.679843914045218, 14.8716192568288, 12.06590844895385, 9.262294283199337, 6.461197501353514, 3.6667350038734403, 0.8868590843199736])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.246961733580649) // Theoretical value: 6.280222863144983, error: -0.53%
    testCurvePeak(curveMetrics, 11.476036587500406) // Theoretical value: 12.37638836469647, error: -7.27%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.4430379746835443, error: 2.86%
    testCurve(curveMetrics, [0.6595109035446458, 0.8760985956361422, 1.1250364572980922, 1.4041576812836842, 1.709310851449752, 2.0348783099135033, 2.374665648270885, 2.7229399994656225, 3.0743147355150415, 3.4274834311276745, 3.78133117795391, 4.135194610848646, 4.488846862075697, 4.842176518412078, 5.195070222874328, 5.5474185961546265, 5.8991164910114735, 6.250063210795883, 6.600162691830388, 6.949323649778891, 7.2974596907325395, 7.644489388020523, 7.990336326203611, 8.334929113984995, 8.678201367987958, 9.02003609761542, 9.359852478243518, 9.696325398408023, 10.02629690161563, 10.339219707788462, 10.62942905434823, 10.891709310813724, 11.114076409456851, 11.287871837387936, 11.407763639044026, 11.470820675301525, 11.476036587500406, 11.42419947934556, 11.31803376529957, 11.162092592157837, 10.963201853668307, 10.734371889724184, 10.481805173770448, 10.210854642120488, 9.932422194082601, 9.652131589820964, 9.372005302931615, 9.092562754318296, 8.813850139154557, 8.535790428584686, 8.25830903744561, 7.981334270239619, 7.704797077882813, 7.428630834523721, 7.152771132322975, 6.877155591989965, 6.601723687417998, 6.32641658285823, 6.051176981278738, 5.775948982605934, 5.500677950759101, 5.225310388588303, 4.949793819734798, 4.674076676564327, 4.398108738584307, 4.121842317003187, 3.8452283440432513, 3.5682080791758324, 3.2907353612055266, 3.0127688862928297, 2.7343499747336018, 2.4558859860862103, 2.178170459026741, 1.9022466354002412, 1.632411130209019, 1.3734869744379639, 1.130243687625952, 0.9075127428634271, 0.7082264991324485, 0.5341134217459347])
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
    testCurveAverage(curveMetrics, 116.3509813776365) // Theoretical value: 116.35273976235646, error: -0.0015%
    testCurvePeak(curveMetrics, 131.77830066879469) // Theoretical value: 131.73077482640673, error: 0.036%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.39131316111774, 97.33843260793887, 97.32878708900752, 97.36922682064977, 97.46319969930708, 97.6108904504798, 97.81042893942124, 98.05761967268644, 98.34824552876063, 98.68020003796201, 99.05064755884337, 99.45728709917168, 99.89781013752045, 100.37001464790615, 100.87172199869161, 101.40078466643939, 101.95509368765647, 102.53258502141051, 103.13124486614475, 103.74911398759616, 104.3842911247504, 105.03493554744335, 105.69923371602971, 106.37549828361705, 107.0620973995189, 107.75746026119498, 108.45999690704338, 109.16829973751555, 109.88119104308572, 110.5971850812889, 111.31480173118575, 112.03270474852195, 112.74984391820226, 113.4651269270397, 114.17744335950272, 114.88590004855484, 115.58952172294585, 116.28739561642146, 116.97856517578145, 117.6622237210463, 118.33770388908124, 119.00410338280278, 119.66044822417581, 120.30590118754475, 120.93996430320482, 121.56194908303519, 122.17120765971953, 122.7671305794475, 123.34907422621882, 123.91643929482512, 124.46864228884414, 125.00511386260382, 125.52529721078605, 126.02864650209966, 126.51462535305666, 126.98270533776088, 127.43236452923782, 127.86308606782478, 128.2743567517578, 128.66566564500977, 129.0365026972503, 129.3863573704772, 129.7147172667531, 130.0210667512337, 130.30488556423555, 130.56564741600636, 130.80281855729856, 131.01585631850224, 131.2042076095949, 131.36730650789758, 131.5045187993983, 131.6151252425286, 131.69821138373533, 131.75332650678604, 131.77830066879469, 131.7712002701666, 131.73178257435836, 131.66029106928858, 131.55959027693262, 131.43400823124205])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.13258827696181) // Theoretical value: 51.50207425225561, error: -2.66%
    testCurvePeak(curveMetrics, 76.51680920018345) // Theoretical value: 77.28766178403413, error: -1.00%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [0.8817524849709443, 4.209492646984014, 7.862320234014418, 11.763605295471997, 15.818147454986583, 19.923838845349454, 23.987512809951333, 27.93500561417722, 31.741018702442542, 35.38361220094811, 38.86123918626052, 42.172869723365146, 45.31934590036659, 48.30177782986508, 51.12150541370107, 53.78007465054444, 56.27921425437704, 58.62081284168765, 60.806896904188015, 62.83960974295737, 64.72119149829217, 66.45461939873101, 68.04164911300418, 69.48436520731863, 70.78486137131077, 71.94675722804392, 72.97162528514944, 73.8580761336957, 74.61007382876943, 75.23350210221376, 75.73322985171335, 76.1091708021553, 76.36373343837737, 76.49890170485541, 76.51680920018345, 76.42025285073407, 76.21134775633483, 75.89075623769988, 75.4611648022913, 74.92730083816377, 74.28821614681496, 73.54217123514785, 72.68951626118938, 71.73528065688491, 70.68120189326196, 69.52869780381995, 68.27994746175287, 66.93568004303063, 65.49710728119108, 63.96536862995367, 62.34153157490105, 60.62659195458035, 58.82147427211011, 56.92703198090716, 54.944047729409725, 52.87323354977786, 50.715230977251046, 48.47061108763384, 46.13987443950529, 43.723450908772286, 41.221699405226786, 38.63490745684306, 35.96329064947009, 33.206991909945074, 30.366080618377968, 27.44055153441518, 24.43032352311509, 21.335238061968163, 18.155077269189015, 14.890797023552762, 11.545334250843803, 8.135019616065003, 4.676487718139084, 1.2344261844809588])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.232477637533663) // Theoretical value: 6.272912834316466, error: -0.64%
    testCurvePeak(curveMetrics, 9.252979814215198) // Theoretical value: 9.328511855350165, error: -0.81%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [0.9308871248697044, 1.2252358792540181, 1.5581173495091782, 1.924710215222976, 2.317425925551984, 2.726742872388421, 3.142401869537105, 3.5549856453809108, 3.9569793498093815, 4.345809797658358, 4.719223275134046, 5.077020277399921, 5.419052955741497, 5.745363305477198, 6.056020476647249, 6.351116987627825, 6.630766407982551, 6.895101065803869, 7.144269805569815, 7.3784358184945615, 7.597774563304025, 7.80247179123371, 7.992786762791674, 8.168858672422251, 8.33086008120268, 8.478965052301364, 8.613498910016295, 8.734585811153059, 8.842058558388587, 8.9362768720084, 9.017791770565974, 9.087055540148839, 9.144031273725217, 9.188929920609876, 9.221918689309515, 9.24318500453434, 9.252979814215198, 9.251486915919124, 9.238742864663896, 9.214990463627139, 9.180680273308973, 9.135687630929548, 9.079806084943572, 9.013041761010724, 8.935878589633427, 8.848465205299487, 8.750919127886489, 8.643434943006788, 8.526060865803187, 8.398894510148189, 8.262026549445745, 8.115540729663893, 7.959513883436227, 7.794015943336358, 7.619109952675713, 7.434852072301498, 7.241291581874261, 7.038470874277379, 6.826425441881408, 6.605183853299286, 6.374767719368597, 6.1351916472952945, 5.886463181501226, 5.6285827299074, 5.361543474414516, 5.085331264118933, 4.799924489698981, 4.505293937488263, 4.201402621338407, 3.8882075409426022, 3.5657813978169806, 3.2343929016222353, 2.895645729369103, 2.551189106058167, 2.207428524325167, 1.8717115366802948, 1.5513297715484626, 1.2539948603279865, 0.984756098488557, 0.747056859017921])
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
    testCurveAverage(curveMetrics, 116.21926047179042) // Theoretical value: 116.2211317670387, error: -0.0016%
    testCurvePeak(curveMetrics, 131.62757254308602) // Theoretical value: 131.57781622570928, error: 0.038%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.39738654545043, 97.35547507463562, 97.36488599445957, 97.43383126761255, 97.56633828127559, 97.76217828214328, 98.01906558241903, 98.33111819242279, 98.69196876890828, 99.09843383790238, 99.54630954389822, 100.03224653232473, 100.55283089524966, 101.1048462900589, 101.68509244271132, 102.29056681868036, 102.91832329044036, 103.56549478698247, 104.22921054367981, 104.90690518653611, 105.59637504999904, 106.29488637993387, 106.99972494414106, 107.70843310433537, 108.41914692960535, 109.12980464179026, 109.83838270645657, 110.543234757373, 111.24255548390533, 111.93464926837157, 112.61780619890504, 113.29053583732411, 113.95159338332252, 114.59929173264356, 115.23191637197823, 115.84790117888684, 116.44636882101958, 117.02593300732133, 117.58503566479908, 118.12277904247782, 118.63354582988285, 119.11596751192076, 119.57080173171897, 119.99815235426337, 120.40015815776837, 120.78150713490703, 121.14972806251905, 121.51297071415422, 121.87906348106367, 122.25515141087499, 122.64695989636567, 123.05764901484139, 123.48473511160955, 123.92634066022117, 124.38122351565636, 124.84485744774946, 125.31193760490868, 125.77941048868661, 126.24482124422144, 126.70566388098183, 127.1593983177479, 127.60377144029167, 128.03671515790018, 128.45604192255058, 128.85897440840324, 129.24302523714147, 129.60633916938, 129.94705201346406, 130.26302808675257, 130.55225125130042, 130.81264567492076, 131.04200959047222, 131.23787723006146, 131.39790626790278, 131.51867920070862, 131.59610159453052, 131.62757254308602, 131.6126030660742, 131.55348768347108, 131.45584997037534])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.40060125363836) // Theoretical value: 49.84393337387397, error: -2.90%
    testCurvePeak(curveMetrics, 72.5016980080361) // Theoretical value: 73.8347843312229, error: -1.81%
    testCurvePeakPosition(curveMetrics, 0.3466666666666667) // Theoretical value: 0.32432432432432434, error: 6.89%
    testCurve(curveMetrics, [2.959502465537241, 6.856576157562052, 11.121736778314109, 15.658688959582816, 20.346534754251476, 25.063185224774287, 29.68796577253816, 34.11989649015875, 38.326497071255595, 42.2782429496267, 45.97514561148264, 49.41657651187346, 52.6048489137726, 55.54368615703453, 58.23485082705104, 60.68119984237128, 62.885980374343, 64.85430304807633, 66.58835748174104, 68.08581876412866, 69.35379110812076, 70.40181032559823, 71.23855110695278, 71.8626154038471, 72.2788048730388, 72.49054845208926, 72.5016980080361, 72.31687070926473, 71.93942845736814, 71.371105755472, 70.6165198789142, 69.6833904312971, 68.56969193972388, 67.27294256687165, 65.79334458496093, 64.14078711549504, 62.31879425749367, 60.34261660992832, 58.23429585548945, 56.10823403336499, 54.041082455000485, 52.09262951754564, 50.36494167890116, 48.9564375886478, 47.925568518352996, 47.29211520651667, 47.05612441291409, 47.20152516851483, 47.69047863738946, 48.454799408693326, 49.41916186311583, 50.43805498994293, 51.427657914624234, 52.318039696030766, 53.01009468790146, 53.43059428647162, 53.54964379676989, 53.3662277970926, 52.88356894174324, 52.10196079201975, 51.024938823684536, 49.66067335411969, 48.01063654961802, 46.067410523646885, 43.82709998261607, 41.29840517690007, 38.48719691322424, 35.39358095314775, 32.019973770063736, 28.369852413956274, 24.44623201933527, 20.27080545662686, 15.879956112360185, 11.355388805579828, 6.809629428224799, 2.377772006419385])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.218375932913315) // Theoretical value: 6.269968990381786, error: -0.82%
    testCurvePeak(curveMetrics, 8.72390749606817) // Theoretical value: 8.85566398113113, error: -1.49%
    testCurvePeakPosition(curveMetrics, 0.35443037974683544) // Theoretical value: 0.34177215189873417, error: 3.70%
    testCurve(curveMetrics, [1.0877131060439835, 1.4336168200412376, 1.8239337963376543, 2.2524880285675133, 2.7097376087281964, 3.1835813491969205, 3.6617533071179738, 4.132046430427736, 4.584214202602871, 5.014942307527699, 5.421188248514785, 5.802886117265867, 6.1599039249643734, 6.492408169469009, 6.800705947329086, 7.084911774998238, 7.345249856491236, 7.581984040728433, 7.795563134779489, 7.986149634620304, 8.153461789133285, 8.298146834385655, 8.421094150167004, 8.523111753220904, 8.604013172438297, 8.66422607912982, 8.704040337922537, 8.723796780679255, 8.72390749606817, 8.704660673402554, 8.666180118889244, 8.608883101116273, 8.533503258324608, 8.439785883041186, 8.327428897034881, 8.196402137860964, 8.047663607653163, 7.881519584723204, 7.699444796128874, 7.503611926580658, 7.305304410280344, 7.112145999701664, 6.930133409918245, 6.769477450270446, 6.6400831727535214, 6.547930104580686, 6.4952115253269955, 6.482166299946169, 6.5074134031708715, 6.567375557182201, 6.655398633428689, 6.764040300225082, 6.8786668811634115, 6.990837106385868, 7.09351842516288, 7.176659089996802, 7.232772292831392, 7.258774556402449, 7.25448998940722, 7.2201642822109395, 7.155747784944977, 7.061523074545165, 6.938241454158413, 6.785979283385733, 6.6039040276873155, 6.391543856953675, 6.1497067365543, 5.878916770252538, 5.579112231769701, 5.250466211197301, 4.893256018853707, 4.5077088184365905, 4.095913276590671, 3.6614327794378823, 3.2123339768824097, 2.759747980350662, 2.3171131202728255, 1.8966029205322184, 1.50857324690564, 1.1598279893542869])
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
    testCurveAverage(curveMetrics, 116.17566687138847) // Theoretical value: 116.175936813199, error: -0.00023%
    testCurvePeak(curveMetrics, 131.7051272696723) // Theoretical value: 131.6560112556578, error: 0.037%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9493670886075949, error: 0%
    testCurve(curveMetrics, [97.39023567021961, 97.38559712578811, 97.4467344929392, 97.58148921714472, 97.79166202984715, 98.07421738255731, 98.42213557484476, 98.82615232183866, 99.27770184945618, 99.7699359691652, 100.29729352579528, 100.85321456640514, 101.43103770595502, 102.02521473962526, 102.63114714515518, 103.24385203310004, 103.85842281443746, 104.47055473279613, 105.07572665322641, 105.66733130203994, 106.23836062486276, 106.78521496910452, 107.30645111599637, 107.79989219637179, 108.26652764889809, 108.71190985019996, 109.14547781673525, 109.57651783735633, 110.01453383409188, 110.46829178420558, 110.94427537105554, 111.44483236654872, 111.9696010153803, 112.51817889047453, 113.08834889798305, 113.675532737592, 114.275580731986, 114.886298890587, 115.50587198878003, 116.13219060434392, 116.76316026767188, 117.39707755348411, 118.0324371000757, 118.66765908136472, 119.30118683764357, 119.93173864551153, 120.5578954077256, 121.17828661233756, 121.79160894062636, 122.39663656131154, 122.9923212923689, 123.57723938938659, 124.14996525709262, 124.70940075435828, 125.25469315139117, 125.7847569993504, 126.29858095066879, 126.79520682646415, 127.2736192831212, 127.73285907090059, 128.17198276219892, 128.59006004236028, 128.98617100677967, 129.3594034575756, 129.70885019175253, 130.03360627162203, 130.33276626674714, 130.6054214556278, 130.85065697366534, 131.06754507511346, 131.2550656018389, 131.41211614754982, 131.53730405232636, 131.6297441198927, 131.6864400806093, 131.7051272696723, 131.68521982831064, 131.62731939317942, 131.535031344702, 131.4136423618076])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.52234323759203) // Theoretical value: 49.9324676067311, error: -2.82%
    testCurvePeak(curveMetrics, 70.62240525735028) // Theoretical value: 71.76142805053536, error: -1.59%
    testCurvePeakPosition(curveMetrics, 0.5866666666666667) // Theoretical value: 0.581081081081081, error: 0.96%
    testCurve(curveMetrics, [2.851221809478749, 7.065374037640689, 11.703409092155168, 16.659538975133344, 21.791569337830538, 26.929556604680318, 31.89162058687973, 36.5367932874238, 40.76350497040559, 44.51285033393555, 47.75868091511742, 50.50725668134095, 52.776943944537315, 54.57999498267838, 55.913099207706544, 56.78570950229403, 57.203946369117055, 57.18092954476135, 56.74282688693316, 55.96696861416535, 54.96312571614536, 53.83327845751835, 52.69249051872563, 51.67052418375808, 50.87758543427932, 50.39275207228094, 50.28010649450845, 50.56801615801693, 51.26478061967553, 52.356841993878916, 53.80072189889924, 55.50061701718321, 57.343905900540555, 59.24771759149127, 61.13314802198852, 62.90675467532317, 64.50800486549856, 65.91911490238141, 67.13532168300706, 68.1617774676247, 69.00698563227009, 69.674430123981, 70.16407259141944, 70.4793526475718, 70.62240525735028, 70.59595362186786, 70.40337033113424, 70.04665749587474, 69.52769361425652, 68.84970467493955, 68.01800490459992, 67.02998762429785, 65.88265602712329, 64.5791145287288, 63.12516222044853, 61.52229013044102, 59.77233441864831, 57.87798959706087, 55.83987886485218, 53.65931484408223, 51.33749002279254, 48.87547468642593, 46.27421482204808, 43.534529941318254, 40.657110775267725, 37.642516789251815, 34.491173469040106, 31.203369326153396, 27.77925257032051, 24.218914506150085, 20.52415146659913, 16.699680613279465, 12.768225116506779, 8.7561523782714, 4.7471105768100195, 0.8329784888712608])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.211737055112339) // Theoretical value: 6.262577660549046, error: -0.81%
    testCurvePeak(curveMetrics, 8.792689589693227) // Theoretical value: 8.904776297068125, error: -1.26%
    testCurvePeakPosition(curveMetrics, 0.569620253164557) // Theoretical value: 0.569620253164557, error: 0%
    testCurve(curveMetrics, [1.4235902635969464, 1.8453184844734039, 2.311015177725232, 2.810277495951149, 3.3289211902240323, 3.849874869952646, 4.354781233280249, 4.829326013999847, 5.2631542976787555, 5.6502211332219225, 5.987789610235212, 6.276340900407526, 6.517562738061024, 6.712554830886118, 6.860879514411099, 6.963364679095566, 7.020503670288928, 7.033502664172005, 7.004865971186452, 6.942163746817376, 6.856199596377174, 6.757081029917346, 6.656279235057618, 6.566717481700127, 6.49944322306933, 6.462508003628699, 6.462566899441526, 6.502700008780768, 6.583988258597443, 6.705309102353743, 6.8624881305928636, 7.046005842765035, 7.244587966829342, 7.4499374006077534, 7.654105075777703, 7.8476213521809095, 8.024320289232342, 8.182366802461672, 8.321238476135639, 8.441396207856892, 8.543635533273537, 8.628259313582369, 8.695222411335106, 8.744824797444078, 8.777235547965224, 8.792689589693227, 8.791482107563372, 8.773771672893302, 8.739705651788674, 8.689567834944084, 8.62385562257671, 8.542261852604447, 8.444439533115538, 8.33066152070711, 8.201477317040819, 8.056997853263445, 7.8973704613250355, 7.722829695565714, 7.533400774222713, 7.329179410263841, 7.110249611104766, 6.876683441114999, 6.628540781005861, 6.36586907867396, 6.088703086772304, 5.797064581804517, 5.490962059780044, 5.170390403180239, 4.835330513941887, 4.485757506707676, 4.121814631343762, 3.743935341834554, 3.354346817044852, 2.955657597513204, 2.5561439888711757, 2.1649300126305073, 1.7914152435090966, 1.444670240965122, 1.1307805901729702, 0.8539815108178976])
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
    testCurveAverage(curveMetrics, 115.95048208870404) // Theoretical value: 115.95126256624819, error: -0.00067%
    testCurvePeak(curveMetrics, 131.56850442243123) // Theoretical value: 131.523677276151, error: 0.034%
    testCurvePeakPosition(curveMetrics, 0.9746835443037974) // Theoretical value: 0.9746835443037974, error: 0%
    testCurve(curveMetrics, [97.39040524066256, 97.40856507842506, 97.50851229669621, 97.70069820900477, 97.98794308540795, 98.36682124079698, 98.82932494528359, 99.36253866058553, 99.95534571114013, 100.59902700216969, 101.28624341401348, 102.00904810701815, 102.75932247775103, 103.5294884830152, 104.31385509395835, 105.10649760110402, 105.90138761251751, 106.69371825173732, 107.47832275392443, 108.25039667293788, 109.00492072521587, 109.73776881525657, 110.44518514597473, 111.12293010525264, 111.76595157365767, 112.36981824163752, 112.93185120455706, 113.44816145479706, 113.91460431159396, 114.32802225779662, 114.67342048668607, 114.94470170664522, 115.14300886703798, 115.2690248184239, 115.32437534127943, 115.32213400288848, 115.28255600413024, 115.22928956866127, 115.18701831724013, 115.17941901423414, 115.22680997443965, 115.3426082005592, 115.52780634940287, 115.78154823190798, 116.10477279826856, 116.4895850874536, 116.92074548556747, 117.39345575220341, 117.90238149983463, 118.44276811317712, 119.01066655713032, 119.60187090397108, 120.21157641061683, 120.8350991256583, 121.4688410763909, 122.10920752835699, 122.75244509404615, 123.39514370023494, 124.03416966964579, 124.66632497710827, 125.28825790667423, 125.89709435396344, 126.4901219076815, 127.0646929540435, 127.61727324236489, 128.1446863608473, 128.64459489704115, 129.11476994878626, 129.5525946276233, 129.95563740436046, 130.32128484770857, 130.64695880247967, 130.92942423281076, 131.166195526918, 131.35217194569432, 131.48228933103914, 131.55453828986913, 131.56850442243123, 131.5278749353709, 131.4401507215234])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 78) // Theoretical value: 77, error: 1.30%
    testCurveAverage(curveMetrics, 46.8853355966301) // Theoretical value: 48.77198966975029, error: -3.87%
    testCurvePeak(curveMetrics, 75.96453108524207) // Theoretical value: 79.53987275969335, error: -4.50%
    testCurvePeakPosition(curveMetrics, 0.22077922077922077) // Theoretical value: 0.21052631578947367, error: 4.87%
    testCurve(curveMetrics, [6.066406209866804, 11.32942655401748, 17.14251873088461, 23.37649930824423, 29.855152245952223, 36.36714852052795, 42.690855151304696, 48.624236762220484, 54.042428891766235, 58.87308157984529, 63.07716177030827, 66.65720793752222, 69.63499694640866, 72.03573891380344, 73.85824737759826, 75.11351165805146, 75.81201308076514, 75.96453108524207, 75.58528608815324, 74.68536201067761, 73.26836017599068, 71.34792830874318, 68.94232692767139, 66.05391994645082, 62.673597734561994, 58.798213201437974, 54.45088931747717, 49.64401768943284, 44.40309550246459, 38.79440645282474, 33.09656810366159, 27.54640003302261, 22.307926633009973, 17.64081726252832, 13.89972675696672, 11.264219352403055, 9.844960747494833, 9.695942123460847, 10.81806031068663, 13.157480074126434, 16.602671404306353, 20.980535372205516, 25.927122288572, 31.179980420200977, 36.576131203579344, 41.88443837953436, 46.83069670855828, 51.34589126039156, 55.414039788990415, 59.031505517011304, 62.194438788922, 64.90230516241115, 67.1718840398086, 69.02039005722823, 70.44953303527795, 71.46110859446746, 72.06324548117233, 72.25916615931702, 72.05697328187478, 71.46396841630862, 70.48139723902474, 69.11595647489999, 67.3783214538867, 65.27445416289088, 62.79513374639096, 59.9356166310207, 56.70761114930138, 53.12016676821636, 49.17445967905234, 44.875030347338736, 40.22677660938222, 35.23285464479466, 29.92970460746054, 24.361370596012176, 18.649864365110822, 12.946361254113558, 7.406830603035635, 2.187573367499853])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.19047438370689) // Theoretical value: 6.257457779907478, error: -1.07%
    testCurvePeak(curveMetrics, 9.06030591120385) // Theoretical value: 9.328341998646504, error: -2.87%
    testCurvePeakPosition(curveMetrics, 0.7215189873417721) // Theoretical value: 0.7215189873417721, error: 0%
    testCurve(curveMetrics, [1.7454341855605366, 2.2726870241336945, 2.8569153213993568, 3.4854387524185038, 4.140697178632927, 4.801475349427129, 5.445422856942468, 6.052035790587446, 6.608575668413838, 7.1076151741965194, 7.545092265798607, 7.921088022029981, 8.237600597065892, 8.496980063538313, 8.6989762062452, 8.844547617527471, 8.934594977175406, 8.97007550335848, 8.952277920863764, 8.882182542850652, 8.760011582693954, 8.58701297225129, 8.36490359609136, 8.093794058060967, 7.772622484969495, 7.400938267662996, 6.9809663826580675, 6.513824411209089, 6.001934308852765, 5.451827686733282, 4.8909656711105, 4.342868777357139, 3.82397295487889, 3.3602795778899535, 2.9873280341151425, 2.723451708093184, 2.5802886970857015, 2.5638985074982554, 2.6750537397576952, 2.9090195831548566, 3.2551935359973587, 3.6966216627387145, 4.1969058258746905, 4.729760069379451, 5.278908925462817, 5.821011093853059, 6.328208027514803, 6.793470529578558, 7.215061970477865, 7.592496420450272, 7.925287973295806, 8.213273649604995, 8.45800436475993, 8.661075586413485, 8.822559779124324, 8.942535997890616, 9.021710405853389, 9.06030591120385, 9.059040054992304, 9.01854634846827, 8.938845571941116, 8.820516647150002, 8.664540090360495, 8.47142520516604, 8.240133099591727, 7.9700825018675845, 7.662363691591949, 7.317803551769839, 6.936428386843077, 6.518606660949462, 6.064736812722094, 5.575044091264386, 5.053065126799063, 4.503121698541523, 3.9372585919297656, 3.3704418504645206, 2.8182153287231673, 2.296208656801395, 1.8166800932353435, 1.3877788856133753])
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
    testCurveAverage(curveMetrics, 116.31753336457442) // Theoretical value: 116.31901112356518, error: -0.0013%
    testCurvePeak(curveMetrics, 131.68054744396957) // Theoretical value: 131.63400356610939, error: 0.035%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9620253164556962, error: -1.32%
    testCurve(curveMetrics, [97.3966085448155, 97.36681881619228, 97.39105086501093, 97.47636476541514, 97.62489152502917, 97.83455136548815, 98.10036542250305, 98.41404651444682, 98.76847368865458, 99.15823422793522, 99.57848572168794, 100.02337904458707, 100.4869925732894, 100.96427412266769, 101.44980430152714, 101.93719486198916, 102.42095842111962, 102.89874224994992, 103.372250555861, 103.84671446684285, 104.32973626587983, 104.83012823030663, 105.35672043373575, 105.91611486496572, 106.51314321645583, 107.15093322325788, 107.82875380100091, 108.54157266703419, 109.28280126743266, 110.04538075782432, 110.82448317889657, 111.61531389623951, 112.4139674288599, 113.21699747831428, 114.02100779952855, 114.82287198457789, 115.619788195978, 116.40889287648929, 117.18730710744558, 117.95252385806077, 118.7020384030252, 119.4338131747736, 120.14502826650596, 120.83272424178313, 121.49479734988654, 122.12898799609155, 122.73313293051069, 123.30268127044712, 123.83504341272936, 124.32831553178283, 124.78427621335766, 125.20691046001804, 125.60154463527408, 125.97445387050857, 126.33282422994927, 126.68311161777046, 127.03084401441629, 127.37913990032763, 127.72931854104408, 128.07956543596677, 128.42705182530642, 128.76808968647026, 129.10015517334423, 129.42089553610415, 129.72805293622653, 130.01932020438701, 130.29336560185217, 130.5484097858499, 130.7826733902555, 130.99448581961755, 131.18197827788828, 131.34335179492555, 131.47635861931693, 131.57923409929734, 131.6484601896036, 131.68054744396957, 131.67410051359332, 131.62859926865463, 131.54678618249443, 131.43356073332544])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.510785594187475) // Theoretical value: 49.924977130234495, error: -2.83%
    testCurvePeak(curveMetrics, 84.8820137361046) // Theoretical value: 87.16166291612296, error: -2.62%
    testCurvePeakPosition(curveMetrics, 0.4666666666666667) // Theoretical value: 0.4594594594594595, error: 1.57%
    testCurve(curveMetrics, [0.12014850574819508, 3.5967995249723006, 7.435298683690445, 11.550708913275765, 15.826926542227923, 20.123676907579785, 24.293635618722227, 28.203267462205027, 31.766251895202398, 34.93312499644372, 37.67541977211374, 40.006621695171475, 41.9542033542074, 43.54994372555543, 44.855455005629224, 45.98301548334988, 47.065419911941135, 48.24177170063891, 49.60492574963663, 51.21697275725597, 53.11262927838668, 55.31050704209271, 57.80976881610443, 60.56727728220951, 63.517447630496235, 66.58815502833804, 69.6841364939548, 72.6752184355296, 75.43767355301523, 77.86654260874522, 79.93249511314667, 81.63678022157555, 82.98068621460094, 83.96479784691634, 84.59620681284457, 84.8820137361046, 84.82935377281711, 84.44645894926207, 83.73716516267322, 82.70821099235766, 81.36640160865637, 79.72327308253027, 77.77461119431234, 75.5177531221657, 72.96440961780439, 70.15410350727215, 67.12841830238163, 63.98858229199084, 60.837861023610344, 57.79193737524956, 54.931013899738666, 52.316260137605745, 49.99335050524612, 47.992027860594554, 46.30783682573325, 44.923708267198954, 43.809063126515625, 42.8973396643231, 42.11701948622709, 41.35113137417737, 40.50453822215594, 39.48939170159343, 38.267348905877654, 36.81834999383372, 35.13028990857659, 33.19554976736278, 31.023961503588964, 28.616966194632003, 25.974389723830853, 23.099123512407726, 19.99269094439083, 16.656875765399636, 13.115370038319437, 9.397576187236325, 5.585024341913823, 1.7790429770547465])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.220587609789432) // Theoretical value: 6.271969304280637, error: -0.82%
    testCurvePeak(curveMetrics, 10.095570563356926) // Theoretical value: 10.318798349535713, error: -2.16%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [1.1503587881492336, 1.4976753212159488, 1.882475412868347, 2.296422964764532, 2.727949680309856, 3.162971991355093, 3.5866347289575264, 3.985386019128443, 4.35042718208413, 4.67668846196826, 4.96121449742351, 5.2052239943463166, 5.4113320369270745, 5.582603524822156, 5.725078581201659, 5.8498428534430555, 5.970054860053388, 6.099579486028545, 6.247751729736667, 6.420915785668276, 6.622737455083466, 6.855304449087379, 7.1187624833583305, 7.4089712625198, 7.719502469154575, 8.04323301721044, 8.370626880598094, 8.688542125040474, 8.98443880099968, 9.247639214271533, 9.475090689450319, 9.666799095718435, 9.82279469885316, 9.943046886636875, 10.028175128320154, 10.078804606678474, 10.095570563356926, 10.079214181708723, 10.030034026434954, 9.948627666473364, 9.835597671550488, 9.69203192309728, 9.5174179186098, 9.311392757251676, 9.075055696713012, 8.812284526151872, 8.527165302341004, 8.229683232446051, 7.9300840457072965, 7.63987653641894, 7.367128362174817, 7.118070091007485, 6.897424147347139, 6.708349552202254, 6.550612363605722, 6.422696489845866, 6.321707458686002, 6.241077134208403, 6.173687108366465, 6.107773260427079, 6.033725192902595, 5.942634619909837, 5.830583633372132, 5.69548901854681, 5.536066146083437, 5.3514773668823175, 5.142661880892197, 4.90970479179636, 4.652529330447729, 4.371368901409523, 4.066313734521557, 3.7374823914035646, 3.387172485931196, 3.0182687578812715, 2.6388189850608037, 2.2588541910203954, 1.8887141429523853, 1.5391356329272736, 1.2178748280302556, 0.9305135716171682])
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
    testCurveAverage(curveMetrics, 118.08106503450911) // Theoretical value: 118.08210601480499, error: -0.00088%
    testCurvePeak(curveMetrics, 132.04377080469675) // Theoretical value: 132.00975548138237, error: 0.026%
    testCurvePeakPosition(curveMetrics, 0.9012345679012346) // Theoretical value: 0.9012345679012346, error: 0%
    testCurve(curveMetrics, [97.40824573064754, 97.35358201933883, 97.34594940047145, 97.39384337025272, 97.50225163307061, 97.67230773023357, 97.90256260998373, 98.18878627131778, 98.52525239591975, 98.90947745883821, 99.33814265319549, 99.8083961288923, 100.31749211543598, 100.86282279038835, 101.4418204447087, 102.05196018566994, 102.69076954971382, 103.35583657300168, 104.04481639483674, 104.75543648871349, 105.48550062912693, 106.23289171045406, 106.99555135947173, 107.77152765884625, 108.55896669471599, 109.35610493416777, 110.16121038085043, 110.97285686269674, 111.78992951156602, 112.6106162030411, 113.43345182181429, 114.25811647886519, 115.08358747196996, 115.90826952886152, 116.72900715677997, 117.54226880335762, 118.34378965207463, 119.12929685246354, 119.89476940978295, 120.63693759128591, 121.35342808597193, 122.04196554663633, 122.70172272755929, 123.33375059103389, 123.93967096265914, 124.52080895795916, 125.0775323261986, 125.6104914266046, 126.12014433059068, 126.60689228860628, 127.07107841907163, 127.51302428507148, 127.9330312040002, 128.33138124076993, 128.7083381160083, 129.06414803624975, 129.39904045273485, 129.71322875439643, 130.00691090015462, 130.2802699950204, 130.5334748140693, 130.7666802778287, 130.9800278822722, 131.17364608624234, 131.34765065881027, 131.50214409832094, 131.63721768241476, 131.75295357225556, 131.84941985038895, 131.9266698054087, 131.98474821972007, 132.023684550909, 132.04338701431152, 132.04377080469675, 132.02488890691043, 131.98611625170057, 131.9269077106869, 131.84688559144706, 131.74632065984255, 131.62677628356766, 131.49093666632746, 131.34176413749196])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 72) // Theoretical value: 71, error: 1.41%
    testCurveAverage(curveMetrics, 52.0585668305767) // Theoretical value: 53.423596358207, error: -2.56%
    testCurvePeak(curveMetrics, 88.49960468653367) // Theoretical value: 90.6120080005848, error: -2.33%
    testCurvePeakPosition(curveMetrics, 0.43661971830985913) // Theoretical value: 0.4714285714285714, error: -7.38%
    testCurve(curveMetrics, [1.7029608917821788, 5.401588282978016, 9.49119751105974, 13.891258323839894, 18.497345409721014, 23.19544988135155, 27.87528045874994, 32.43506895772512, 36.83997209265591, 41.06157264744351, 45.09394848145602, 48.93564462171319, 52.5876270417205, 56.051337507154, 59.32851579729143, 62.421167089433936, 65.33152987514362, 68.06204479357967, 70.61532469850272, 72.99412620974785, 75.20132293683454, 77.24030290664352, 79.11404847162764, 80.82518070907099, 82.37633453535022, 83.77098488833843, 85.00750147339036, 86.07723646281178, 86.98210896527691, 87.71269671552575, 88.2319129238954, 88.49960468653367, 88.4789059183793, 88.15470018752774, 87.51552856761693, 86.56331121043392, 85.30719905564706, 83.762992467248, 81.95708995427923, 79.92525424082315, 77.69471590027646, 75.30492892737793, 72.8157317339911, 70.2775955342306, 67.72739205079888, 65.17621083011858, 62.63391795895892, 60.10156023919165, 57.57934252225235, 55.066728526184264, 52.563195653045845, 50.06823838506128, 47.58136699411122, 45.10210634299162, 42.62999476782139, 40.164583034209656, 37.70543335993505, 35.252118496152605, 32.80422086248857, 30.361331730463103, 27.923050449786388, 25.48898371236232, 23.058744851892193, 20.63195317355985, 18.208253685846117, 15.787280234265825, 13.368609169047858, 10.951863659126868, 8.53674120710958, 6.122887789564346, 3.7100466792311177, 1.3005054897657904])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 6.159852936420226) // Theoretical value: 6.190939989990178, error: -0.50%
    testCurvePeak(curveMetrics, 10.468905715850797) // Theoretical value: 10.748237018397049, error: -2.60%
    testCurvePeakPosition(curveMetrics, 0.4074074074074074) // Theoretical value: 0.4444444444444444, error: -8.33%
    testCurve(curveMetrics, [0.9831080779108662, 1.3077927771069344, 1.6778470508875998, 2.088336158028601, 2.5313176470386107, 2.996369839195009, 3.4720539449955066, 3.9472401038530145, 4.41161744582985, 4.86165137421651, 5.294431412303492, 5.709310155532376, 6.10608993355316, 6.4848185494256585, 6.8455920366825005, 7.188536740637383, 7.513806123737831, 7.821577614946483, 8.112049542073562, 8.38543817919303, 8.641974934753067, 8.881903699716947, 9.105520082241101, 9.313080512880505, 9.504806498956944, 9.680922009353287, 9.841734660031559, 9.987047892718607, 10.11596997075157, 10.228647213219658, 10.324098700289555, 10.398604545437683, 10.44811828177225, 10.468905715850797, 10.45936482218844, 10.418246604271351, 10.345617758070178, 10.24226534969776, 10.109646233790532, 9.950297189791812, 9.767716490492461, 9.564550024156041, 9.344708916867834, 9.114200430754675, 8.878112357576352, 8.64016376791032, 8.401465395232224, 8.163014654463765, 7.924921076659371, 7.6872088074749145, 7.449826601941351, 7.212724448348921, 6.975853919109881, 6.739168045450198, 6.502621201003631, 6.2661689932576845, 6.029768162135013, 5.793376484996347, 5.556952687280969, 5.3204563583321605, 5.083847871863593, 4.847088310529687, 4.610139394092369, 4.372963410981464, 4.135523152704009, 3.897783862247868, 3.6597096009501078, 3.4212586708232466, 3.1823938940647007, 2.9430853395451138, 2.7032979192501436, 2.463006066478791, 2.2224353260309107, 1.9821322789189035, 1.7428111761723903, 1.5073902633802105, 1.2792328787615617, 1.0629127067493789, 0.8627944879460485, 0.6820012272705771, 0.5222849000733183, 0.3851118412482173])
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
    testCurveAverage(curveMetrics, 116.3509813776365) // Theoretical value: 116.35273976235646, error: -0.0015%
    testCurvePeak(curveMetrics, 131.77830066879469) // Theoretical value: 131.73077482640673, error: 0.036%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.39131316111774, 97.33843260793887, 97.32878708900752, 97.36922682064977, 97.46319969930708, 97.6108904504798, 97.81042893942124, 98.05761967268644, 98.34824552876063, 98.68020003796201, 99.05064755884337, 99.45728709917168, 99.89781013752045, 100.37001464790615, 100.87172199869161, 101.40078466643939, 101.95509368765647, 102.53258502141051, 103.13124486614475, 103.74911398759616, 104.3842911247504, 105.03493554744335, 105.69923371602971, 106.37549828361705, 107.0620973995189, 107.75746026119498, 108.45999690704338, 109.16829973751555, 109.88119104308572, 110.5971850812889, 111.31480173118575, 112.03270474852195, 112.74984391820226, 113.4651269270397, 114.17744335950272, 114.88590004855484, 115.58952172294585, 116.28739561642146, 116.97856517578145, 117.6622237210463, 118.33770388908124, 119.00410338280278, 119.66044822417581, 120.30590118754475, 120.93996430320482, 121.56194908303519, 122.17120765971953, 122.7671305794475, 123.34907422621882, 123.91643929482512, 124.46864228884414, 125.00511386260382, 125.52529721078605, 126.02864650209966, 126.51462535305666, 126.98270533776088, 127.43236452923782, 127.86308606782478, 128.2743567517578, 128.66566564500977, 129.0365026972503, 129.3863573704772, 129.7147172667531, 130.0210667512337, 130.30488556423555, 130.56564741600636, 130.80281855729856, 131.01585631850224, 131.2042076095949, 131.36730650789758, 131.5045187993983, 131.6151252425286, 131.69821138373533, 131.75332650678604, 131.77830066879469, 131.7712002701666, 131.73178257435836, 131.66029106928858, 131.55959027693262, 131.43400823124205])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.13258827696181) // Theoretical value: 51.50207425225561, error: -2.66%
    testCurvePeak(curveMetrics, 76.51680920018345) // Theoretical value: 77.28766178403413, error: -1.00%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [0.8817524849709443, 4.209492646984014, 7.862320234014418, 11.763605295471997, 15.818147454986583, 19.923838845349454, 23.987512809951333, 27.93500561417722, 31.741018702442542, 35.38361220094811, 38.86123918626052, 42.172869723365146, 45.31934590036659, 48.30177782986508, 51.12150541370107, 53.78007465054444, 56.27921425437704, 58.62081284168765, 60.806896904188015, 62.83960974295737, 64.72119149829217, 66.45461939873101, 68.04164911300418, 69.48436520731863, 70.78486137131077, 71.94675722804392, 72.97162528514944, 73.8580761336957, 74.61007382876943, 75.23350210221376, 75.73322985171335, 76.1091708021553, 76.36373343837737, 76.49890170485541, 76.51680920018345, 76.42025285073407, 76.21134775633483, 75.89075623769988, 75.4611648022913, 74.92730083816377, 74.28821614681496, 73.54217123514785, 72.68951626118938, 71.73528065688491, 70.68120189326196, 69.52869780381995, 68.27994746175287, 66.93568004303063, 65.49710728119108, 63.96536862995367, 62.34153157490105, 60.62659195458035, 58.82147427211011, 56.92703198090716, 54.944047729409725, 52.87323354977786, 50.715230977251046, 48.47061108763384, 46.13987443950529, 43.723450908772286, 41.221699405226786, 38.63490745684306, 35.96329064947009, 33.206991909945074, 30.366080618377968, 27.44055153441518, 24.43032352311509, 21.335238061968163, 18.155077269189015, 14.890797023552762, 11.545334250843803, 8.135019616065003, 4.676487718139084, 1.2344261844809588])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.232477637533663) // Theoretical value: 6.272912834316466, error: -0.64%
    testCurvePeak(curveMetrics, 9.252979814215198) // Theoretical value: 9.328511855350165, error: -0.81%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [0.9308871248697044, 1.2252358792540181, 1.5581173495091782, 1.924710215222976, 2.317425925551984, 2.726742872388421, 3.142401869537105, 3.5549856453809108, 3.9569793498093815, 4.345809797658358, 4.719223275134046, 5.077020277399921, 5.419052955741497, 5.745363305477198, 6.056020476647249, 6.351116987627825, 6.630766407982551, 6.895101065803869, 7.144269805569815, 7.3784358184945615, 7.597774563304025, 7.80247179123371, 7.992786762791674, 8.168858672422251, 8.33086008120268, 8.478965052301364, 8.613498910016295, 8.734585811153059, 8.842058558388587, 8.9362768720084, 9.017791770565974, 9.087055540148839, 9.144031273725217, 9.188929920609876, 9.221918689309515, 9.24318500453434, 9.252979814215198, 9.251486915919124, 9.238742864663896, 9.214990463627139, 9.180680273308973, 9.135687630929548, 9.079806084943572, 9.013041761010724, 8.935878589633427, 8.848465205299487, 8.750919127886489, 8.643434943006788, 8.526060865803187, 8.398894510148189, 8.262026549445745, 8.115540729663893, 7.959513883436227, 7.794015943336358, 7.619109952675713, 7.434852072301498, 7.241291581874261, 7.038470874277379, 6.826425441881408, 6.605183853299286, 6.374767719368597, 6.1351916472952945, 5.886463181501226, 5.6285827299074, 5.361543474414516, 5.085331264118933, 4.799924489698981, 4.505293937488263, 4.201402621338407, 3.8882075409426022, 3.5657813978169806, 3.2343929016222353, 2.895645729369103, 2.551189106058167, 2.207428524325167, 1.8717115366802948, 1.5513297715484626, 1.2539948603279865, 0.984756098488557, 0.747056859017921])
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
    testCurveAverage(curveMetrics, 113.52141814695518) // Theoretical value: 113.5225495386313, error: -0.0010%
    testCurvePeak(curveMetrics, 131.2001355586333) // Theoretical value: 131.16432426900144, error: 0.027%
    testCurvePeakPosition(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurve(curveMetrics, [131.2001355586333, 131.03442145295134, 130.86259870724558, 130.68894989197565, 130.51669506033045, 130.34728454970798, 130.18091152379404, 130.01652908845716, 129.85310652760165, 129.6900305804162, 129.52726992812327, 129.36476572324, 129.20246546204407, 129.04036882178835, 128.87847554701008, 128.7167853825617, 128.555298073629, 128.39401336570364, 128.23293100461143, 128.07205073648896, 127.911372307785, 127.75089546527613, 127.59061995605242, 127.4305455275299, 127.2706719274229, 127.11099890378031, 126.95152620495618, 126.79225357962564, 126.6331807767791, 126.47430754571789, 126.31563363606622, 126.15715879775341, 125.998882781018, 125.84080533642789, 125.68292621485745, 125.52524516749128, 125.3677619458161, 125.21047630165239, 125.05338798711514, 124.89649675464112, 124.73980235696557, 124.58330454714444, 124.42700307854241, 124.27089770482645, 124.11498817997335, 123.95927425828397, 123.80375569434464, 123.64843224306748, 123.49330365966311, 123.33836969965006, 123.18363011886092, 123.02908467342232, 122.87473311976989, 122.7205752146584, 122.56661071513366, 122.41283937854614, 122.25926096255499, 122.10587522513111, 121.95268192453217, 121.79968081933113, 121.64687166840623, 121.49425423092572, 121.34182826637063, 121.18959353451493, 121.03754979544613, 120.885696809543, 120.73403433748501, 120.58256214025857, 120.43127997914263, 120.28018761572429, 120.12928481187852, 119.9785713297876, 119.82804693193144, 119.67771138108579, 119.52756444032399, 119.37760587301072, 119.22783544282244, 119.07825291372001, 118.92885804996276, 118.77965061610978, 118.63063037700691, 118.48179709780649, 118.33315054394649, 118.18469048116296, 118.03641667548744, 117.88832889324378, 117.74042690104483, 117.5927104657964, 117.44517935470904, 117.29783333527116, 117.15067217526705, 117.00369564277119, 116.85690350615334, 116.71029553407531, 116.56387149547884, 116.41763115960515, 116.27157429598539, 116.12570067443384, 115.98001006505329, 115.83450223823824, 115.68917696467827, 115.54403401533055, 115.39907316145977, 115.25429417461156, 115.10969682661187, 114.96528088958016, 114.821046135918, 114.67699233831686, 114.533119269749, 114.3894267034715, 114.24591441302844, 114.10258217224678, 113.95942975523774, 113.81645693638984, 113.67366349039015, 113.53104919219214, 113.38861381703947, 113.2463571404566, 113.10427893825135, 112.9623789865058, 112.82065706159004, 112.67911294015127, 112.5377463991239, 112.39655721571589, 112.25554516740996, 112.11471003197423, 111.97405158746136, 111.83356961218558, 111.69326388476136, 111.55313418406114, 111.41318028924742, 111.27340197974883, 111.13379903528084, 110.99437123583358, 110.85511836166933, 110.71604019333384, 110.57713651162805, 110.43840709765273, 110.29985173277208, 110.16147019862056, 110.02326227711626, 109.8852277504446, 109.74736640106445, 109.60967801170725, 109.47216236537744, 109.33481924535982, 109.19764843519333, 109.06064971871025, 108.92382287999084, 108.78716770340851, 108.6506839735927, 108.5143714754471, 108.37822999414622, 108.24225931513551, 108.10645922412264, 107.97082950709394, 107.83536995029236, 107.70008034024369, 107.56496046373155, 107.43001010780615, 107.29522905979172, 107.16061710727512, 107.0261740381053, 106.89189964040686, 106.75779370256978, 106.62385601323247, 106.49008636132312, 106.35648453601821, 106.22305032676134, 106.08978352326525, 105.95668391550849, 105.82375129372012, 105.6909854484057, 105.55838617032697, 105.42595325050385, 105.2936864802354, 105.16158565106736, 105.02965055480037, 104.89788098352452, 104.76627672956067, 104.63483758550466, 104.50356334421393, 104.3724537988041, 104.24150874264402, 104.11072796936641, 103.98011127286539, 103.84965844728926, 103.71936928705169, 103.58924358681101, 103.4592811414934, 103.32948174628916, 103.19984519662705, 103.0703712882026, 102.94105981696924, 102.81191057913617, 102.68292337116729, 102.55409798977358, 102.42543423193278, 102.29693189487222, 102.16859077607782, 102.04041067328005, 101.91239138447187, 101.7845327079042, 101.65683444205943, 101.52929638569857, 101.40191833782038, 101.27470009767791, 101.14764146478078, 101.02074223888123, 100.8940022199919, 100.76742120837281, 100.64099900453509, 100.51473540923757, 100.38863022349062, 100.26268324855565, 100.13689428593977, 100.01126313740973, 99.88578960496243, 99.76047349086011, 99.63531459760561, 99.5103127279455, 99.38546768488689, 99.26077927166925, 99.13624729179337, 99.01187154899374, 98.88765184725436, 98.7635724512018, 98.63963141397771, 98.51571693497782, 98.39104992041594, 98.26433191215926, 98.13351930536221, 97.99827612911825, 97.85955023502056, 97.7221684325742, 97.59238981928695, 97.47902494354244])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurveAverage(curveMetrics, undefined) // Theoretical value: undefined
    testCurvePeak(curveMetrics, undefined) // Theoretical value: undefined
    testCurvePeakPosition(curveMetrics, undefined) // Theoretical value: undefined
    testCurve(curveMetrics, [])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 237) // Theoretical value: 0
    testCurveAverage(curveMetrics, 0.012266717725073517) // Theoretical value: undefined
    testCurvePeak(curveMetrics, 0.6783302887049218) // Theoretical value: undefined
    testCurvePeakPosition(curveMetrics, 1) // Theoretical value: undefined
    testCurve(curveMetrics, [0.4462838838673773, 0.2980752991134239, 0.18474253379250527, 0.10364477828463992, 0.05107246729011816, 0.021215431426111042, 0.007210186118232986, 0.0020484358336441133, 0.000627882553857706, 0.00006697859868287637, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.00006837324106934162, 0.0005925637495618474, 0.004177508725059287, 0.01600166116861268, 0.0435491272163413, 0.09553060500906252, 0.18072755740203483, 0.3039202417450023, 0.4693262970021649, 0.6783302887049218])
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
    testCurveAverage(curveMetrics, 116.54342708732254) // Theoretical value: 116.5297625875102, error: 0.012%
    testCurvePeak(curveMetrics, 131.95967843538676) // Theoretical value: 131.9138794662544, error: 0.035%
    testCurvePeakPosition(curveMetrics, 0.9240506329113924) // Theoretical value: 0.9113924050632911, error: 1.39%
    testCurve(curveMetrics, [97.48813414408846, 97.41104824182557, 97.35735304269105, 97.32483644017992, 97.33180213042858, 97.37753073392898, 97.47248608176857, 97.61527028033612, 97.80164726597556, 98.03202713322598, 98.29839273087073, 98.59860644335208, 98.93414713614251, 99.30109690384344, 99.69809407965411, 100.12340306247899, 100.58421576881494, 101.0899240852392, 101.633516416117, 102.21311942803203, 102.82025353270865, 103.45023671467465, 104.10271834746095, 104.77806027793343, 105.48418802028829, 106.22723127739198, 107.00494390986353, 107.82231427165618, 108.66508080180392, 109.52857763828047, 110.41556909676808, 111.31530614906535, 112.22505994081803, 113.1452341506847, 114.08364133227997, 115.03340738312738, 115.98848034706543, 116.93489138720395, 117.86284797984626, 118.76280300216104, 119.61829494418703, 120.4312881972179, 121.20546836410085, 121.93751226445966, 122.63019755541893, 123.29202285163933, 123.92600451143028, 124.54013856733712, 125.13583342828827, 125.70825347653368, 126.25878155418258, 126.79187782142469, 127.30736820071513, 127.79862643757241, 128.2642028336573, 128.69814895778921, 129.0976356910786, 129.4593330027387, 129.78278348642544, 130.07151644798438, 130.33151506759776, 130.56995881850239, 130.78647385021935, 130.9905048826643, 131.17842550463612, 131.3500095743014, 131.50194760104193, 131.63310642879296, 131.73944070665075, 131.82500360818642, 131.88790154764385, 131.92767973970453, 131.95175404211557, 131.95967843538676, 131.9469124846039, 131.91003538551405, 131.84552364968937, 131.74926228608146, 131.62321337242065, 131.47303429579011])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 70) // Theoretical value: 70, error: 0%
    testCurveAverage(curveMetrics, 53.50127975511974) // Theoretical value: 54.120747544999226, error: -1.14%
    testCurvePeak(curveMetrics, 98.71453628823797) // Theoretical value: 107.7679295288802, error: -8.40%
    testCurvePeakPosition(curveMetrics, 0.463768115942029) // Theoretical value: 0.463768115942029, error: 0%
    testCurve(curveMetrics, [2.0266882726949245, 5.153221392688291, 8.49931624327025, 11.985482401752737, 15.414264761799405, 18.78563555691207, 22.096466772858534, 25.506512238165183, 29.113125704582615, 32.839789767777056, 36.52359593378184, 40.07428490387243, 43.39604714370849, 46.65589013412965, 49.84383786104999, 53.041317843250255, 56.359072156354344, 59.84325318359805, 63.49482762699577, 67.03538188167836, 70.414403880248, 73.68238488754561, 76.84048921574612, 79.91190124820628, 82.88813327677934, 85.8268806019799, 88.78632816109167, 91.6002019439918, 94.07898033323032, 96.10760491512458, 97.54024101952653, 98.39832510432947, 98.71453628823797, 98.46215590089955, 97.73735801237108, 96.50004641698594, 94.86140664493483, 92.78718086441853, 90.23660663593587, 87.31298046432552, 84.25182551261412, 81.11976998120093, 78.16418303228043, 75.48289360073278, 72.86450474612026, 70.2940555403506, 67.74037055174898, 65.17345645567418, 62.38517726543646, 59.345073850066576, 56.174592488669404, 53.00237745452294, 49.7478854106779, 46.4550345259494, 43.05255446222103, 39.63450873908398, 36.441099871175176, 33.441561608242594, 30.44407557946202, 27.51708885747619, 24.702577777549415, 22.059203351908767, 19.527297894274145, 16.99939391461633, 14.478742678161476, 11.988204926178847, 9.496089395803784, 6.980338668795848, 4.31140080947779, 1.4380863110805915])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.246316723335373) // Theoretical value: 6.280222863144983, error: -0.54%
    testCurvePeak(curveMetrics, 11.470268357842869) // Theoretical value: 12.37638836469647, error: -7.32%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.4430379746835443, error: 2.86%
    testCurve(curveMetrics, [0.676760509788042, 0.8467654814354675, 1.065546062487258, 1.3393906359484602, 1.652519291974368, 1.98853171325158, 2.339716926756732, 2.686280295763126, 3.0281245364421325, 3.3649520310526277, 3.7125723132025374, 4.0806868157494325, 4.461678572062645, 4.839155612251371, 5.2040587002477805, 5.546764188118006, 5.884171780822353, 6.2155224817868095, 6.548812518002329, 6.895096046804857, 7.258798714466179, 7.639913087171179, 8.010571566650539, 8.365737561335335, 8.710676973691394, 9.045678252134294, 9.37302422331104, 9.692013745552252, 10.008073538413147, 10.32692068364187, 10.631997283659288, 10.904060080124445, 11.131526490453366, 11.299815985080405, 11.411295131840111, 11.46905766485549, 11.470268357842869, 11.424165880824287, 11.326453721576318, 11.187977122414575, 11.004816172882471, 10.77291993939454, 10.50271072545114, 10.21764552486618, 9.92445335354909, 9.648127673568297, 9.398536159287708, 9.154744231064331, 8.915287817793244, 8.676892475250416, 8.436588178044373, 8.173667541708156, 7.885069599097243, 7.582741369755819, 7.27950695382964, 6.967111640571677, 6.6498541109511375, 6.320486839903483, 5.988401500159166, 5.677743617679191, 5.385613398952403, 5.09302939526018, 4.806827725170525, 4.531503676081866, 4.272813224003325, 4.024774325963478, 3.77652303031107, 3.5283468452810687, 3.28240427860277, 3.03564935153276, 2.785812905905141, 2.519911368653237, 2.233054821937924, 1.94986255259007, 1.6692773484009011, 1.4013728148562792, 1.1385555307291308, 0.8912626595700137, 0.6688599701235949, 0.4674446391104914])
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
    testCurveAverage(curveMetrics, 116.36655460051318) // Theoretical value: 116.35273976235646, error: 0.012%
    testCurvePeak(curveMetrics, 131.8058821973514) // Theoretical value: 131.73077482640673, error: 0.057%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9367088607594937, error: 1.35%
    testCurve(curveMetrics, [97.48822247474652, 97.43658128938104, 97.4204153299556, 97.43842031722718, 97.50869895031596, 97.63289730041816, 97.81760743820472, 98.05634931258018, 98.34681342472884, 98.6825706504211, 99.05576204442477, 99.46294419838483, 99.90436856517269, 100.37676617532935, 100.87533434329947, 101.39273850516389, 101.93677223035309, 102.51596474197021, 103.11964725028707, 103.74430672749577, 104.38454501722867, 105.03596869653347, 105.69287231336119, 106.35475191111317, 107.02923804808273, 107.7259341344751, 108.43921937107524, 109.16437678185338, 109.89572318573732, 110.62363248611575, 111.34686903819261, 112.05958891933142, 112.76224924680457, 113.45590594730197, 114.1504053360461, 114.84843649133416, 115.55298176848555, 116.26430987058245, 116.97237279711862, 117.67219965062066, 118.35495867640736, 119.02271195688047, 119.67700900881817, 120.31566235263404, 120.93740348116626, 121.54754539217691, 122.14013534970405, 122.72698874842189, 123.30961397931077, 123.88515787751629, 124.44719905265885, 125.00377540818437, 125.552676422675, 126.08859139905667, 126.60753759036572, 127.10223850716932, 127.56605960078224, 128.0006948145189, 128.399474999419, 128.76663784107575, 129.10749369162144, 129.43037486456853, 129.7314144903087, 130.0229272672056, 130.29749999871237, 130.55530065196353, 130.79394522575305, 131.0083064822552, 131.19481694525666, 131.3584249045234, 131.49493761313826, 131.60643032506172, 131.69602118596345, 131.76186080463253, 131.7987451359214, 131.8058821973514, 131.77734988136982, 131.71075785259973, 131.60578441577252, 131.46925936687637])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 49.90526289573606) // Theoretical value: 51.50207425225561, error: -3.10%
    testCurvePeak(curveMetrics, 76.14305262645203) // Theoretical value: 77.28766178403413, error: -1.48%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [0.6021152694501857, 3.598560618995222, 7.186292595658988, 11.130828477015244, 15.268437838205692, 19.47217285501501, 23.509191976510323, 27.376845976153817, 30.962191480328958, 34.54451203096669, 38.15858600688376, 41.76631539787444, 45.15479179362525, 48.216336739536835, 50.91038237111979, 53.387416481027635, 55.65933648073303, 57.846590013556714, 60.01103330711268, 62.19584044624611, 64.38415128298399, 66.31882463607842, 67.98072167707521, 69.43118289097741, 70.6301965585235, 71.67067436799992, 72.54280945805517, 73.32105469365544, 74.12685033863998, 74.8532168345184, 75.42494175998837, 75.80050473566742, 76.01289200865146, 76.12339961181641, 76.14305262645203, 76.04771489107286, 75.93412163092816, 75.71873686991577, 75.43004761846935, 75.04323505992434, 74.38723295332666, 73.47071094439335, 72.44729388075476, 71.40570002436696, 70.34107256957246, 69.42732111296344, 68.49200848835834, 67.5126620169776, 66.48125541542207, 65.36214472050236, 63.902708855975725, 62.093294288192816, 60.07408501341219, 57.93738276472901, 55.64833344774558, 53.183251374035216, 50.56709098014896, 47.77984952455525, 45.103203917685576, 42.52200765167569, 39.86781172151874, 37.15629829117954, 34.48643872950732, 31.902450693639885, 29.31454017147522, 26.65741173251759, 23.91690487139384, 21.12572900487991, 18.24269632305525, 15.275128885322287, 12.019954661845027, 8.510746573848541, 4.990448159183162, 1.4881768128984503])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.210800120028053) // Theoretical value: 6.272912834316466, error: -0.99%
    testCurvePeak(curveMetrics, 9.222898670723843) // Theoretical value: 9.328511855350165, error: -1.13%
    testCurvePeakPosition(curveMetrics, 0.46835443037974683) // Theoretical value: 0.45569620253164556, error: 2.78%
    testCurve(curveMetrics, [0.9545243817642227, 1.199402196729824, 1.4989684153164484, 1.858521347615056, 2.255013267087085, 2.6720959686047125, 3.0972215292887233, 3.5069380712039653, 3.900935187629303, 4.267765809480438, 4.635210348573065, 5.00667798832827, 5.378371110215088, 5.728909721372256, 6.04740947976318, 6.329640469142345, 6.590864171969605, 6.832491766585694, 7.066330701233266, 7.298495967007701, 7.533183499635938, 7.768602037561161, 7.978872281368645, 8.162068163812478, 8.324528214371071, 8.462501629338707, 8.585153738420011, 8.691387823295726, 8.788512933900485, 8.888432948880746, 8.98040439659535, 9.056738927172297, 9.11328732399772, 9.153375170431957, 9.18340340996524, 9.204550185589428, 9.21448394020117, 9.222898670723843, 9.22115383973627, 9.211958961629078, 9.192574676319428, 9.145927760546195, 9.072923332575378, 8.98886974309918, 8.902603683357604, 8.81378638294259, 8.73964661778853, 8.663263897625836, 8.582430917887748, 8.496257651748135, 8.400981432577913, 8.271550534997676, 8.106929849121656, 7.920988067384808, 7.722838576648982, 7.508764196790342, 7.276182252228738, 7.02763240260411, 6.760897744775149, 6.504294787562186, 6.256463530723208, 6.000794563302439, 5.738733107268253, 5.480565685356358, 5.230484685753005, 4.979503641657139, 4.721008540825573, 4.453417431102821, 4.179888461297379, 3.896450970396248, 3.6037028946954446, 3.2813796008379166, 2.932938272440871, 2.582637668581555, 2.233226718338711, 1.8917413960492708, 1.555146874594365, 1.2380696138821494, 0.9500829373534929, 0.6871425036682846])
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
    testCurveAverage(curveMetrics, 116.23592252113704) // Theoretical value: 116.2211317670387, error: 0.013%
    testCurvePeak(curveMetrics, 131.67242435327537) // Theoretical value: 131.57781622570928, error: 0.072%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.49523073401501, 97.4556838645621, 97.45924581565205, 97.50529497245549, 97.61222248977177, 97.78336217501726, 98.02539357229837, 98.32901687727784, 98.6904671475724, 99.09986252865636, 99.54969680807562, 100.03570295457848, 100.55843066084589, 101.11261547263086, 101.68997243383313, 102.28424461779338, 102.90069815524691, 103.54803145568877, 104.2163839605306, 104.8983906317672, 105.59313706360115, 106.2944400378812, 106.99240671715552, 107.68587120574279, 108.38584958131253, 109.09992966783363, 109.82207125519335, 110.54618445145968, 111.26496232745006, 111.96822592504532, 112.65553242386619, 113.31747430588473, 113.95906641629722, 114.58449609125825, 115.19881391982074, 115.8039207411399, 116.40416508576482, 116.99706986675727, 117.57445951283427, 118.12771124097355, 118.64739688221061, 119.13374780133876, 119.59014531470206, 120.01208039565415, 120.40518354397534, 120.78046771853559, 121.14123081005528, 121.50014444580273, 121.86625532169711, 122.24143666622166, 122.63767649451262, 123.05832429554943, 123.50728991359642, 123.98008563470808, 124.4679993914632, 124.95802374847545, 125.4424249062256, 125.91834473920926, 126.37611587393292, 126.81484894884068, 127.23557295157616, 127.64678983432702, 128.04996697634817, 128.4515151281047, 128.84690772597781, 129.2324352968147, 129.59936798423877, 129.9419721167073, 130.25571833670915, 130.5416264899663, 130.80056611339666, 131.02996807869752, 131.23367999905085, 131.40659674571793, 131.54166592267782, 131.63085040890917, 131.67242435327537, 131.66253069921575, 131.59857345079502, 131.49011506620934])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.046143924948986) // Theoretical value: 49.84393337387397, error: -3.61%
    testCurvePeak(curveMetrics, 72.17230008698726) // Theoretical value: 73.8347843312229, error: -2.25%
    testCurvePeakPosition(curveMetrics, 0.3333333333333333) // Theoretical value: 0.32432432432432434, error: 2.78%
    testCurve(curveMetrics, [2.6942410059759845, 6.248430684875278, 10.445303555893643, 15.026625763441887, 19.789063792228458, 24.593691965002417, 29.18555143085504, 33.53307274489776, 37.506224382676, 41.391722987752324, 45.22975486221474, 48.96230558958925, 52.39586415301297, 55.4026775805443, 57.9392018412991, 60.180466890712964, 62.17285813893184, 64.0044059181909, 65.75956351382509, 67.43132414536066, 68.9763164332008, 70.22625269178774, 71.15639978792578, 71.80513917430764, 72.11304227034043, 72.17230008698726, 72.01212657883906, 71.68073237699227, 71.29205893965322, 70.79046508194091, 70.12212360184255, 69.26825017499732, 68.20075890509167, 66.89400187025602, 65.4124846576475, 63.764003348681186, 62.10947923797456, 60.31068076192778, 58.419121104722144, 56.503839951165325, 54.44850922484974, 52.30801189770191, 50.31219086581911, 48.633185100245974, 47.40808502000817, 46.84480547032358, 46.7687122016086, 47.20923653915595, 48.07732271168246, 49.19243934758622, 50.32003764389702, 51.23225114043239, 51.99011216251091, 52.66416088793363, 53.116918654223234, 53.270935339270274, 53.08035029653565, 52.45223242624456, 51.681281357230034, 50.711559826761345, 49.406139228103335, 47.9273210439914, 46.253464967813265, 44.510691106639925, 42.57311181787599, 40.34651365999489, 37.79905545270143, 35.0022868375849, 31.972836238606888, 28.667382416104633, 24.85474390247309, 20.56713273083459, 16.074602931208627, 11.457463585059191, 6.902968030065727, 2.34695824948319])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.183925901611795) // Theoretical value: 6.269968990381786, error: -1.37%
    testCurvePeak(curveMetrics, 8.674694149967053) // Theoretical value: 8.85566398113113, error: -2.04%
    testCurvePeakPosition(curveMetrics, 0.34177215189873417) // Theoretical value: 0.34177215189873417, error: 0%
    testCurve(curveMetrics, [1.1150782935667247, 1.4092709192839161, 1.7651286095050907, 2.1863128098083155, 2.6474064761832574, 3.1281388372391286, 3.6147684635023563, 4.08156687633198, 4.525298270808277, 4.932726525266324, 5.3323867833005485, 5.728212354279731, 6.114421915704503, 6.4715310930553365, 6.786562180735546, 7.055012469904679, 7.2945397302749555, 7.51001311926513, 7.710012249963298, 7.9028156059969445, 8.08770534211625, 8.260188631317313, 8.403169175027678, 8.51413938151617, 8.597225494695737, 8.6466806450211, 8.67158121303177, 8.674694149967053, 8.660651263400618, 8.640581819891699, 8.608896310842182, 8.559942908923219, 8.49196635351067, 8.402260984085698, 8.28839178398487, 8.156863671380641, 8.008574489625294, 7.859560811809956, 7.6957518478620575, 7.522053177033449, 7.345097608475649, 7.153234758101888, 6.952043776252819, 6.76439223512564, 6.607663460244503, 6.495891226576649, 6.449978865730009, 6.452811159710496, 6.50759826181617, 6.605482536009215, 6.728748026369149, 6.85402131549707, 6.958616241179638, 7.048517772554287, 7.130534864774849, 7.190521148202454, 7.220491795581578, 7.215767830841765, 7.166750754719622, 7.102906953961218, 7.018662513240456, 6.900565843881788, 6.764905599665294, 6.609710856799968, 6.447465805226196, 6.265452299591878, 6.053965327485312, 5.809633881400734, 5.5394725004141385, 5.245171119440672, 4.922414845776176, 4.547976604159411, 4.1251971094941915, 3.680944015249949, 3.223029803365713, 2.7699409712876024, 2.3151978223672005, 1.8807150419285195, 1.4763371189918697, 1.1041594184324495])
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
    testCurveAverage(curveMetrics, 116.19270155169711) // Theoretical value: 116.175936813199, error: 0.014%
    testCurvePeak(curveMetrics, 131.73779838824203) // Theoretical value: 131.6560112556578, error: 0.062%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9493670886075949, error: 0%
    testCurve(curveMetrics, [97.492488603633, 97.49169036488426, 97.5471322021648, 97.65775609672198, 97.84384620366914, 98.10285468626971, 98.43366798138848, 98.83284154324292, 99.28059785168745, 99.77182036093933, 100.29807691616321, 100.85554263102841, 101.43861401176838, 102.0346054457882, 102.63682356718493, 103.2405030082673, 103.85045203295448, 104.46270306566907, 105.06573800545624, 105.65656470979945, 106.22602512821862, 106.76929238500719, 107.2817222217148, 107.76368960953755, 108.22356517665418, 108.67275102612672, 109.11969556651059, 109.57636274044722, 110.03877455929756, 110.50913494750449, 110.98726180783245, 111.48192644812951, 111.99112593629832, 112.51944451878063, 113.07234512024814, 113.64701099496313, 114.24548021734233, 114.86452727552091, 115.4987933567233, 116.14361873808338, 116.78427497818916, 117.4226689941766, 118.05756559012747, 118.68874562476435, 119.31041434656129, 119.92976699588775, 120.54093947502537, 121.15006900132335, 121.76031177438193, 122.36783938793951, 122.96846737038089, 123.57220036348298, 124.17135250727682, 124.76353183307191, 125.34213927911975, 125.89921059510903, 126.42710732445636, 126.92861664886408, 127.39624497922017, 127.8326367651137, 128.24145347390572, 128.63162645471232, 129.00001200265405, 129.35954999077924, 129.70069431381248, 130.02356903948126, 130.324356041426, 130.5983875878704, 130.8416134642341, 131.05829947316118, 131.24468590141237, 131.40277315486344, 131.5333836070607, 131.63720951212662, 131.70521926804523, 131.73779838824203, 131.7293138084345, 131.67709336780814, 131.58034795448378, 131.447766433163])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.26856217861371) // Theoretical value: 49.9324676067311, error: -3.33%
    testCurvePeak(curveMetrics, 70.30326717280197) // Theoretical value: 71.76142805053536, error: -2.03%
    testCurvePeakPosition(curveMetrics, 0.5866666666666667) // Theoretical value: 0.581081081081081, error: 0.96%
    testCurve(curveMetrics, [3.154218655090609, 6.814033309293872, 11.068579263434705, 15.899127771990832, 20.977855688142167, 26.120235643664408, 31.130245221678653, 35.77959929307184, 39.91087250817883, 43.46554287839767, 46.67448108918517, 49.52385945164405, 52.06209655674654, 54.133544664726884, 55.556054630163175, 56.249380449360864, 56.46334934830147, 56.23528453051141, 55.736425377298616, 55.04862559606036, 54.268562700069914, 53.46166061845185, 52.58567339986914, 51.79480157173411, 51.134822143324456, 50.650824439125365, 50.48699659268993, 50.67480616467691, 51.284040875016764, 52.35930004983849, 53.78982368702887, 55.43981704137876, 57.22194951440802, 59.05701465292929, 60.86643778404283, 62.5893554911415, 64.18830862852681, 65.69325773669043, 67.03637446384836, 68.23861188355076, 69.26631485753019, 69.91561128097091, 70.19074394763511, 70.30181079097494, 70.30326717280197, 70.20959589081707, 70.17656376765362, 70.06140651417842, 69.84281758277798, 69.50801784294146, 69.0473005629013, 68.22335562661233, 66.99221360936917, 65.52842971793031, 63.8810313718092, 62.02082466613307, 59.9158065333473, 57.6102313120523, 55.09110409176451, 52.58918538334176, 50.11794400120612, 47.515961696106615, 44.80795736084616, 42.087262542013335, 39.37096654120179, 36.58217861648114, 33.69532999969661, 30.675617011244725, 27.55702452959114, 24.303284591305864, 20.901261923590493, 17.16076685404154, 13.132353756764862, 9.033870227264371, 4.965387007342632, 1.0020750271171637])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.186528064389349) // Theoretical value: 6.262577660549046, error: -1.21%
    testCurvePeak(curveMetrics, 8.7742172320875) // Theoretical value: 8.904776297068125, error: -1.47%
    testCurvePeakPosition(curveMetrics, 0.5949367088607594) // Theoretical value: 0.569620253164557, error: 4.44%
    testCurve(curveMetrics, [1.4561753627552272, 1.8225041345994697, 2.249681626978132, 2.7358105423238355, 3.248556395230474, 3.769398124631792, 4.278701179325714, 4.753549622827656, 5.177733585930985, 5.545288172617818, 5.879135950563107, 6.177813467749516, 6.4460435441888215, 6.66794595802066, 6.825128261012237, 6.909442464166252, 6.946016732499609, 6.93849041043331, 6.903715155576616, 6.849804657530842, 6.786197682887419, 6.719310732640273, 6.64478517588183, 6.578054806126616, 6.5239087137434115, 6.487150358550905, 6.482430734015047, 6.513213598731142, 6.586382854612387, 6.706463251925001, 6.862365556055891, 7.040734031211831, 7.232778945249949, 7.4307008391352625, 7.626789888032421, 7.814886629271994, 7.991306281501509, 8.15896924052294, 8.310946528604617, 8.449212623277251, 8.569990758196433, 8.65292514560954, 8.698404455660775, 8.727451651354167, 8.745350111589568, 8.753752378351447, 8.768080046696818, 8.7742172320875, 8.770122472987083, 8.754404645457035, 8.725967436831858, 8.66134978460309, 8.555922671892507, 8.427085483555285, 8.279544396395375, 8.110130822040563, 7.9154008672601766, 7.69985819831028, 7.461963401035156, 7.224885317206967, 6.9900750391266335, 6.7416421668067725, 6.4819585058828695, 6.22076243303851, 5.959465169077333, 5.69036930449833, 5.410791748728204, 5.11709758181897, 4.812556240240124, 4.493666065046341, 4.1589896616059026, 3.7895480561661623, 3.390424478385339, 2.9834447566442837, 2.5783385122716496, 2.182640789103948, 1.7945669572451486, 1.4300972094645181, 1.0970228593773013, 0.7944565185581745])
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
    testCurveAverage(curveMetrics, 115.96759555828278) // Theoretical value: 115.95126256624819, error: 0.014%
    testCurvePeak(curveMetrics, 131.61881552876486) // Theoretical value: 131.523677276151, error: 0.072%
    testCurvePeakPosition(curveMetrics, 0.9746835443037974) // Theoretical value: 0.9746835443037974, error: 0%
    testCurve(curveMetrics, [97.48713619445157, 97.51190949168817, 97.60818772890352, 97.77537523581252, 98.03646083086011, 98.38999258839809, 98.83792557797324, 99.36926632754592, 99.96023620103063, 100.60468278481812, 101.29020446084502, 102.01461861685107, 102.76887171319561, 103.54193736131299, 104.32297423376764, 105.10490801081556, 105.89296740584382, 106.68542746605249, 107.47210675351795, 108.24518971744868, 108.99962790354408, 109.72715333568266, 110.41921943856585, 111.07578183181329, 111.7081359481229, 112.32124580226781, 112.90729542530556, 113.45599113458314, 113.95162919621367, 114.37759951971918, 114.7255277929597, 114.98972916922925, 115.17041610878283, 115.26942713654941, 115.30194337447627, 115.28224991115391, 115.24251374462034, 115.20417887312664, 115.1783186993846, 115.18630413605038, 115.24681342047037, 115.36287418887926, 115.5452882729892, 115.7955269654912, 116.111685836497, 116.4907416851839, 116.91817023751577, 117.38964931343884, 117.89564472979146, 118.43102038088512, 118.99360335570776, 119.59125681290652, 120.2233999639235, 120.87832586639428, 121.54446108270668, 122.21356031182114, 122.87595593526157, 123.52906214141473, 124.16299511586044, 124.77264849781744, 125.36233023820375, 125.93773296157639, 126.50195387390858, 127.05894136815198, 127.60503591578453, 128.13339483120023, 128.63804387183723, 129.10798915735563, 129.54287044362263, 129.94252212831913, 130.3044746199332, 130.6295382481331, 130.92261253829636, 131.17249288346238, 131.374208514282, 131.51596183281436, 131.59934150416052, 131.61881552876486, 131.5755030776123, 131.4765298269594])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 78) // Theoretical value: 77, error: 1.30%
    testCurveAverage(curveMetrics, 46.43286867139119) // Theoretical value: 48.77198966975029, error: -4.80%
    testCurvePeak(curveMetrics, 74.99365358563755) // Theoretical value: 79.53987275969335, error: -5.72%
    testCurvePeakPosition(curveMetrics, 0.2077922077922078) // Theoretical value: 0.21052631578947367, error: -1.30%
    testCurve(curveMetrics, [6.4970377297810895, 11.179803664291379, 16.593092782603318, 22.7178692796493, 29.165696112227582, 35.68909855613371, 42.06880045936208, 48.020181819958985, 53.32387465918817, 57.913630855961, 62.0156847636191, 65.6806888375548, 68.9088167894518, 71.60590062591969, 73.51808112314082, 74.55354950052363, 74.99365358563755, 74.90086148940358, 74.38188634406217, 73.49973036948063, 72.25404608935543, 70.6841804938404, 68.63715303257612, 66.14010859798111, 62.96666192622227, 59.008423248206434, 54.458542753887734, 49.44262151708665, 44.038002771864114, 38.485696587255596, 32.86651951163288, 27.33622440081676, 22.074075513905566, 17.306547845307044, 13.334576867970595, 10.406902766980815, 8.899691560176462, 8.97363845045568, 10.486225276757459, 13.165218220224958, 16.789352915437302, 21.023761579803008, 25.68950753444274, 30.64249374546021, 35.76591681832556, 40.87172643042078, 45.887422951631585, 50.64473756889322, 55.030078177683976, 58.99375982579744, 62.39380063148579, 65.26776221893182, 67.54430930568977, 69.27602930913753, 70.5712186608566, 71.45970014427758, 71.86595385124949, 71.78988418426167, 71.21394030712784, 70.33667610209297, 69.13493430115368, 67.5630551890233, 65.70756013073779, 63.594863652627375, 61.2710209118513, 58.67680939730309, 55.69793594792856, 52.37529950799478, 48.73373837368966, 44.81783831114828, 40.549726345661796, 35.69609247920247, 30.298331874838706, 24.648212359065774, 18.86316460887197, 13.14013246039195, 7.542385154771764, 2.201626318789303])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.145946735485603) // Theoretical value: 6.257457779907478, error: -1.78%
    testCurvePeak(curveMetrics, 9.017080275977921) // Theoretical value: 9.328341998646504, error: -3.34%
    testCurvePeakPosition(curveMetrics, 0.7215189873417721) // Theoretical value: 0.7215189873417721, error: 0%
    testCurve(curveMetrics, [1.7906663158219978, 2.2599908089705245, 2.8041150788347227, 3.4211246210554203, 4.0726861924753575, 4.734010940861421, 5.383219222507845, 5.991588854713189, 6.536622547844312, 7.011565696448553, 7.4387877081679505, 7.823325732833276, 8.16499415756548, 8.454108980348575, 8.664997941252775, 8.788297027723862, 8.852302527199463, 8.863226811218315, 8.83149178088851, 8.763197662454193, 8.658170052055866, 8.520119741496613, 8.333492810771975, 8.100987613819346, 7.800228982794089, 7.420489877723081, 6.980884361244054, 6.49369341355058, 5.966214886897228, 5.422099021325309, 4.869183628623054, 4.3228831489051815, 3.801131881346908, 3.3266399651019922, 2.9299452404757034, 2.636340207866816, 2.4843692768629655, 2.4907113898320743, 2.6414064887363615, 2.9097944034732577, 3.2742432878525465, 3.7013189801812505, 4.173414054857007, 4.676153995912609, 5.197805937708084, 5.719476533874831, 6.233518202224658, 6.722980360711707, 7.176237643518275, 7.58818318875461, 7.94455388575849, 8.249346325626972, 8.495418180092166, 8.68770954186849, 8.836734044905729, 8.945240501060507, 9.005385717813326, 9.017080275977921, 8.978268463635356, 8.90866387710241, 8.806067413028167, 8.66607209101155, 8.497426804992967, 8.302891493736466, 8.086961315945306, 7.8434934089302075, 7.56085585528341, 7.242793396138946, 6.891769405191182, 6.51223077599903, 6.096295064486071, 5.620623518000256, 5.08950508852892, 4.531786276486735, 3.9590574107141956, 3.390653225204587, 2.8329510216841776, 2.2989560987831723, 1.8051826053251414, 1.3493265678527118])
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
    testCurveAverage(curveMetrics, 116.33427466513993) // Theoretical value: 116.31901112356518, error: 0.013%
    testCurvePeak(curveMetrics, 131.71696529908283) // Theoretical value: 131.63400356610939, error: 0.063%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.497434040008, 97.47024995590347, 97.48827684801506, 97.55222184935435, 97.67760691351624, 97.86490476457475, 98.11482673084123, 98.41984265106619, 98.77066887031592, 99.15910286104199, 99.57895797461339, 100.02565989121939, 100.49396212543229, 100.96984022091942, 101.44789487372515, 101.92156100904725, 102.39329261744842, 102.87172584872849, 103.35463888331606, 103.8418867596377, 104.3322122055726, 104.83118685264321, 105.35205987460438, 105.90360491362725, 106.49430044408462, 107.1325907698307, 107.81652140481788, 108.544264436643, 109.2994468742022, 110.07069369003682, 110.85845431671339, 111.6464369389729, 112.42985766026425, 113.20936891915994, 113.99540021698488, 114.78746136570851, 115.58635431620394, 116.38636324844981, 117.17979970053625, 117.96107812904756, 118.71805495630213, 119.45005547962626, 120.15793152886192, 120.83898836358378, 121.4904917387214, 122.1087942111738, 122.69414631456544, 123.25525596642615, 123.78868397411719, 124.28932398713823, 124.75908813340976, 125.20377163424865, 125.63300874919895, 126.04419012885018, 126.43943448172269, 126.82020197429051, 127.18422258714875, 127.53200120422022, 127.86675920077826, 128.19004461300275, 128.50283627932689, 128.80930953359703, 129.11194158464974, 129.41419936265066, 129.7143348760954, 130.0068335099621, 130.28437393827434, 130.54142561109035, 130.7737683775153, 130.9855251586907, 131.1732368968245, 131.33588854045502, 131.47458380584186, 131.58784719141786, 131.66815340087243, 131.7131031787991, 131.71696529908283, 131.6757370342776, 131.58957729226526, 131.4658711452871])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.37025615051787) // Theoretical value: 49.924977130234495, error: -3.11%
    testCurvePeak(curveMetrics, 84.41814463249128) // Theoretical value: 87.16166291612296, error: -3.15%
    testCurvePeakPosition(curveMetrics, 0.4666666666666667) // Theoretical value: 0.4594594594594595, error: 1.57%
    testCurve(curveMetrics, [0.39797961542034693, 3.3545001148497087, 6.8412471230595475, 10.843298791793394, 15.084082916058994, 19.37795176697428, 23.609990565346333, 27.484829474819534, 30.9721440413601, 33.95647361773866, 36.67432149024722, 39.11792460269117, 41.35812133252995, 43.257155709217784, 44.74333611320055, 45.86475079592137, 46.940073825219486, 48.03695380718979, 49.260464271737774, 50.8325265720909, 52.857153519642814, 55.345624279626264, 58.03689285270407, 60.8823470307018, 63.817471131118964, 66.71872765554046, 69.5916851001328, 72.32593354428849, 74.86424024916303, 77.28866851485131, 79.49226679775235, 81.30799065392615, 82.6527978378433, 83.55665856129978, 84.13552155380098, 84.41814463249128, 84.36195391590412, 84.06848252258122, 83.46956878236375, 82.6073148303672, 81.42004418948119, 79.78766696395701, 77.7322914934991, 75.34099241908966, 72.71908323132268, 70.03163545548884, 67.39148762189333, 64.66693465586181, 62.009973831066546, 59.47843692556109, 57.04749596055684, 54.660501703589205, 52.223606232839856, 49.875772912371175, 47.80840785823526, 46.01962987973643, 44.42689032891576, 42.89262278414517, 41.39121659398135, 40.18430323693472, 39.07131614131639, 37.84535621165225, 36.5238312006114, 35.066247091716946, 33.60012195452818, 32.01517286823349, 30.158497738795024, 28.028729258036748, 25.699015444165344, 23.105918329211153, 20.332762515938775, 17.0805218768272, 13.445176382348114, 9.617042800538536, 5.742900508416856, 1.890292324927383])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.206011211513232) // Theoretical value: 6.271969304280637, error: -1.05%
    testCurvePeak(curveMetrics, 10.04766480108906) // Theoretical value: 10.318798349535713, error: -2.63%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [1.1803915203239879, 1.475703296104149, 1.8251483608304149, 2.2272501779703022, 2.654689786633062, 3.088900496925663, 3.5184044356533324, 3.9134684959587434, 4.270849245073244, 4.57880545224333, 4.860873771684884, 5.116176817563369, 5.351687619224565, 5.553284251961317, 5.713661532753914, 5.837473269213412, 5.956677536449677, 6.078258488300776, 6.2126811868573215, 6.382157904696143, 6.597070366612316, 6.858688862320548, 7.141220731841843, 7.440031067292155, 7.748890691346852, 8.055667233117616, 8.36088940092052, 8.653480020706304, 8.927303574162174, 9.190289042145718, 9.43175145075377, 9.634542495184556, 9.79022070058673, 9.901801237019667, 9.981173670912622, 10.03120684668657, 10.04766480108906, 10.040555285190965, 10.002839753487038, 9.938570760185577, 9.841221676363713, 9.698738919968724, 9.513346935822854, 9.293671458747719, 9.050161503902448, 8.799219988410757, 8.552134647090607, 8.295965467907111, 8.045815420028369, 7.8073105295623355, 7.578010944462255, 7.352409749889398, 7.121395185327216, 6.898793784579323, 6.703824240068226, 6.536338147156003, 6.387999134885138, 6.245047867153957, 6.105015495820387, 5.994135814257543, 5.892359622860636, 5.779103018903757, 5.656183875406844, 5.519655570940127, 5.3822281714622795, 5.232689849901119, 5.055504594368887, 4.8503592937978315, 4.624439834530751, 4.371521535796719, 4.099833167040107, 3.7794069721895434, 3.419882434120657, 3.040261276666054, 2.654996261302133, 2.2707706839881934, 1.8875350175152983, 1.520170741938344, 1.1818931092418792, 0.8711433396990431])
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
    testCurveAverage(curveMetrics, 118.09292112711354) // Theoretical value: 118.08210601480499, error: 0.0092%
    testCurvePeak(curveMetrics, 132.08804178857872) // Theoretical value: 132.00975548138237, error: 0.059%
    testCurvePeakPosition(curveMetrics, 0.9012345679012346) // Theoretical value: 0.9012345679012346, error: 0%
    testCurve(curveMetrics, [97.49923259783199, 97.42559636723172, 97.39716434026187, 97.42047616412442, 97.51082582747037, 97.672491014836, 97.89918965533322, 98.18747544791867, 98.52751575558227, 98.91376258824047, 99.34575267240356, 99.81817638684424, 100.32387770291353, 100.85594800232872, 101.4207033279472, 102.03050678296603, 102.67501784115188, 103.34911380778738, 104.04387152953205, 104.7540055541989, 105.47710177735053, 106.21157520939539, 106.9630153253795, 107.73958547630139, 108.53671889948316, 109.35209431975693, 110.17627600894309, 110.99944159025006, 111.82319417694248, 112.63958237829308, 113.44702088616373, 114.2489103193966, 115.05693891324074, 115.87138239088006, 116.69415612069349, 117.51780887052348, 118.33360979995211, 119.13427338259169, 119.90724672689305, 120.65083166247143, 121.36555376434592, 122.04712666056957, 122.6962321034066, 123.31682112626447, 123.90703241746655, 124.48079888506828, 125.04004549603843, 125.58198325806325, 126.10192593924609, 126.61065366995996, 127.10423760850136, 127.5780439501163, 128.03101999634646, 128.4545229284658, 128.84573904011557, 129.20327177124534, 129.52509417571824, 129.81504468283387, 130.07785131890427, 130.3247006467496, 130.5500034215616, 130.76762385813367, 130.97212954091174, 131.16305803374055, 131.3382138486333, 131.4928479587707, 131.6271793416331, 131.7434687456442, 131.84150847867699, 131.91948056641075, 131.98466452005135, 132.0363716840668, 132.07154864052688, 132.08804178857872, 132.07992624801756, 132.04286503118664, 131.97675975254646, 131.8828769853094, 131.76039957750396, 131.61160636579248, 131.44216932663824, 131.26762166774432])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 72) // Theoretical value: 71, error: 1.41%
    testCurveAverage(curveMetrics, 51.922277621394876) // Theoretical value: 53.423596358207, error: -2.81%
    testCurvePeak(curveMetrics, 87.98437994224793) // Theoretical value: 90.6120080005848, error: -2.90%
    testCurvePeakPosition(curveMetrics, 0.43661971830985913) // Theoretical value: 0.4714285714285714, error: -7.38%
    testCurve(curveMetrics, [1.1810751687104195, 5.00937143845538, 9.216010587015742, 13.666667537331397, 18.201594343122625, 22.72671048642266, 27.156049291831092, 31.646997787635012, 36.180965525230555, 40.68408164352476, 44.992703108098986, 48.923818109091236, 52.43325818540802, 55.688338860509816, 58.72597942558775, 61.65777192598298, 64.55110694968256, 67.45477897023657, 70.34620127704862, 72.932262227751, 75.21965712793893, 77.25520225515207, 79.00984434565076, 80.5828387567893, 81.96345446765048, 83.20106948953902, 84.47207022498309, 85.64894204428549, 86.63581412202772, 87.34951196257872, 87.76798670284552, 87.98437994224793, 87.95429535670671, 87.61517559224926, 87.0946991501533, 86.27621755004314, 85.19655890628484, 83.85266264489564, 82.07003017595245, 79.90592219361118, 77.55846014883022, 75.11606295754994, 72.71272669858241, 70.49655525956832, 68.29610703503688, 66.16562564785013, 63.98442097252238, 61.84519429109451, 59.46146705422639, 56.83210239577666, 54.06649263385772, 51.28833634008732, 48.45638616183166, 45.55136435097674, 42.56252636956184, 39.49708685119476, 36.679198954841944, 34.040943478204674, 31.47434626543505, 28.908753477884147, 26.485289248619384, 24.21452069001126, 22.08106712277528, 19.952755300535948, 17.82107171302655, 15.72165934271341, 13.614761900770509, 11.4928957040343, 9.188605148982303, 6.671016589815498, 4.137596909804656, 1.5965158641657584])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 6.14131834378765) // Theoretical value: 6.190939989990178, error: -0.80%
    testCurvePeak(curveMetrics, 10.414990615160276) // Theoretical value: 10.748237018397049, error: -3.10%
    testCurvePeakPosition(curveMetrics, 0.4074074074074074) // Theoretical value: 0.4444444444444444, error: -8.33%
    testCurve(curveMetrics, [0.9349786237973955, 1.2569696953888174, 1.6395176022408982, 2.0611470404963113, 2.508770745798145, 2.9665025579680706, 3.424785743634841, 3.87494445651787, 4.332513452689524, 4.795512817892965, 5.256549882594814, 5.699131030450047, 6.104778262481458, 6.468915236649906, 6.8084540341823265, 7.127406213905583, 7.436707148997385, 7.742991703797499, 8.050935787303171, 8.358155949191401, 8.635258475769053, 8.882879920553108, 9.105856058932357, 9.30149886331379, 9.479638909149006, 9.639152913340556, 9.78474486673132, 9.933814655360033, 10.073640476028547, 10.194411095794987, 10.28775326599896, 10.35154791465537, 10.395437976176794, 10.414990615160276, 10.40400123128432, 10.375045261933947, 10.316198807603364, 10.230935484422757, 10.118579026103117, 9.961597555195862, 9.765722442060607, 9.5506452682054, 9.325220574404362, 9.102963103623878, 8.898629977547209, 8.695463116146401, 8.498943267699495, 8.296899464818098, 8.098462557721946, 7.875275292224105, 7.627099937831712, 7.3647394343179755, 7.10053692400879, 6.830090357800401, 6.551374059354837, 6.263260112364563, 5.966399037283037, 5.693349851696613, 5.437454756956955, 5.1882502009979135, 4.938485813972488, 4.702719620375172, 4.481837462176609, 4.274283249039135, 4.066755384202586, 3.858249837726488, 3.652339103867018, 3.445113078962353, 3.2358145657950845, 3.0076224252619514, 2.757675607091406, 2.5057181286725125, 2.252470517623316, 2.0010217394373697, 1.743891509302551, 1.4835530251710969, 1.2329386316288615, 0.9879555612621684, 0.7619307738733498, 0.5742709224249736, 0.4308160270225694, 0.3252101091480055])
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
    testCurveAverage(curveMetrics, 116.36655460051318) // Theoretical value: 116.35273976235646, error: 0.012%
    testCurvePeak(curveMetrics, 131.8058821973514) // Theoretical value: 131.73077482640673, error: 0.057%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9367088607594937, error: 1.35%
    testCurve(curveMetrics, [97.48822247474652, 97.43658128938104, 97.4204153299556, 97.43842031722718, 97.50869895031596, 97.63289730041816, 97.81760743820472, 98.05634931258018, 98.34681342472884, 98.6825706504211, 99.05576204442477, 99.46294419838483, 99.90436856517269, 100.37676617532935, 100.87533434329947, 101.39273850516389, 101.93677223035309, 102.51596474197021, 103.11964725028707, 103.74430672749577, 104.38454501722867, 105.03596869653347, 105.69287231336119, 106.35475191111317, 107.02923804808273, 107.7259341344751, 108.43921937107524, 109.16437678185338, 109.89572318573732, 110.62363248611575, 111.34686903819261, 112.05958891933142, 112.76224924680457, 113.45590594730197, 114.1504053360461, 114.84843649133416, 115.55298176848555, 116.26430987058245, 116.97237279711862, 117.67219965062066, 118.35495867640736, 119.02271195688047, 119.67700900881817, 120.31566235263404, 120.93740348116626, 121.54754539217691, 122.14013534970405, 122.72698874842189, 123.30961397931077, 123.88515787751629, 124.44719905265885, 125.00377540818437, 125.552676422675, 126.08859139905667, 126.60753759036572, 127.10223850716932, 127.56605960078224, 128.0006948145189, 128.399474999419, 128.76663784107575, 129.10749369162144, 129.43037486456853, 129.7314144903087, 130.0229272672056, 130.29749999871237, 130.55530065196353, 130.79394522575305, 131.0083064822552, 131.19481694525666, 131.3584249045234, 131.49493761313826, 131.60643032506172, 131.69602118596345, 131.76186080463253, 131.7987451359214, 131.8058821973514, 131.77734988136982, 131.71075785259973, 131.60578441577252, 131.46925936687637])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 49.90526289573606) // Theoretical value: 51.50207425225561, error: -3.10%
    testCurvePeak(curveMetrics, 76.14305262645203) // Theoretical value: 77.28766178403413, error: -1.48%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [0.6021152694501857, 3.598560618995222, 7.186292595658988, 11.130828477015244, 15.268437838205692, 19.47217285501501, 23.509191976510323, 27.376845976153817, 30.962191480328958, 34.54451203096669, 38.15858600688376, 41.76631539787444, 45.15479179362525, 48.216336739536835, 50.91038237111979, 53.387416481027635, 55.65933648073303, 57.846590013556714, 60.01103330711268, 62.19584044624611, 64.38415128298399, 66.31882463607842, 67.98072167707521, 69.43118289097741, 70.6301965585235, 71.67067436799992, 72.54280945805517, 73.32105469365544, 74.12685033863998, 74.8532168345184, 75.42494175998837, 75.80050473566742, 76.01289200865146, 76.12339961181641, 76.14305262645203, 76.04771489107286, 75.93412163092816, 75.71873686991577, 75.43004761846935, 75.04323505992434, 74.38723295332666, 73.47071094439335, 72.44729388075476, 71.40570002436696, 70.34107256957246, 69.42732111296344, 68.49200848835834, 67.5126620169776, 66.48125541542207, 65.36214472050236, 63.902708855975725, 62.093294288192816, 60.07408501341219, 57.93738276472901, 55.64833344774558, 53.183251374035216, 50.56709098014896, 47.77984952455525, 45.103203917685576, 42.52200765167569, 39.86781172151874, 37.15629829117954, 34.48643872950732, 31.902450693639885, 29.31454017147522, 26.65741173251759, 23.91690487139384, 21.12572900487991, 18.24269632305525, 15.275128885322287, 12.019954661845027, 8.510746573848541, 4.990448159183162, 1.4881768128984503])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.210800120028053) // Theoretical value: 6.272912834316466, error: -0.99%
    testCurvePeak(curveMetrics, 9.222898670723843) // Theoretical value: 9.328511855350165, error: -1.13%
    testCurvePeakPosition(curveMetrics, 0.46835443037974683) // Theoretical value: 0.45569620253164556, error: 2.78%
    testCurve(curveMetrics, [0.9545243817642227, 1.199402196729824, 1.4989684153164484, 1.858521347615056, 2.255013267087085, 2.6720959686047125, 3.0972215292887233, 3.5069380712039653, 3.900935187629303, 4.267765809480438, 4.635210348573065, 5.00667798832827, 5.378371110215088, 5.728909721372256, 6.04740947976318, 6.329640469142345, 6.590864171969605, 6.832491766585694, 7.066330701233266, 7.298495967007701, 7.533183499635938, 7.768602037561161, 7.978872281368645, 8.162068163812478, 8.324528214371071, 8.462501629338707, 8.585153738420011, 8.691387823295726, 8.788512933900485, 8.888432948880746, 8.98040439659535, 9.056738927172297, 9.11328732399772, 9.153375170431957, 9.18340340996524, 9.204550185589428, 9.21448394020117, 9.222898670723843, 9.22115383973627, 9.211958961629078, 9.192574676319428, 9.145927760546195, 9.072923332575378, 8.98886974309918, 8.902603683357604, 8.81378638294259, 8.73964661778853, 8.663263897625836, 8.582430917887748, 8.496257651748135, 8.400981432577913, 8.271550534997676, 8.106929849121656, 7.920988067384808, 7.722838576648982, 7.508764196790342, 7.276182252228738, 7.02763240260411, 6.760897744775149, 6.504294787562186, 6.256463530723208, 6.000794563302439, 5.738733107268253, 5.480565685356358, 5.230484685753005, 4.979503641657139, 4.721008540825573, 4.453417431102821, 4.179888461297379, 3.896450970396248, 3.6037028946954446, 3.2813796008379166, 2.932938272440871, 2.582637668581555, 2.233226718338711, 1.8917413960492708, 1.555146874594365, 1.2380696138821494, 0.9500829373534929, 0.6871425036682846])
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
    testCurveAverage(curveMetrics, 113.5183336541765) // Theoretical value: 113.5225495386313, error: -0.0037%
    testCurvePeak(curveMetrics, 131.40964037968436) // Theoretical value: 131.16432426900144, error: 0.19%
    testCurvePeakPosition(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurve(curveMetrics, [131.40964037968436, 131.2604384657215, 131.0863897538967, 130.88920343614114, 130.6763417605898, 130.45656620651036, 130.22848353884646, 130.00277222273525, 129.78516886860982, 129.577639071755, 129.38829262333107, 129.21871479928998, 129.06802402828743, 128.93146693786937, 128.80382795561576, 128.67647370362994, 128.54625739114874, 128.40620881593975, 128.24992444477033, 128.0836451315155, 127.90797338714785, 127.72487229823747, 127.54522424582387, 127.37434130231698, 127.210190714635, 127.05767923385054, 126.91123851912903, 126.7697252911943, 126.62875028533371, 126.48123309453251, 126.3288525761641, 126.17102541728154, 126.00052055716438, 125.82299944563245, 125.64594637074391, 125.47149650607423, 125.29692596403824, 125.132052920701, 124.97199365274231, 124.81901262687371, 124.67234223687743, 124.52774448306913, 124.38999133489577, 124.25074630644875, 124.10460572023374, 123.95535337386791, 123.80097196603187, 123.64030756426016, 123.47589648309585, 123.31117549707916, 123.14720563073827, 122.98780103630338, 122.83495728480779, 122.68483676320757, 122.53617656324312, 122.3830701536916, 122.22750548007885, 122.07249807707552, 121.91988755034978, 121.77596494930371, 121.64347864169254, 121.51881463498599, 121.39500791922498, 121.26717872280244, 121.13156412980541, 120.98339651342538, 120.81882784853808, 120.63774334129083, 120.44820081535164, 120.25553332993529, 120.07201954473436, 119.90283247312898, 119.7517335492168, 119.61377012054835, 119.48488987093106, 119.36228467724642, 119.24441032982084, 119.1246446554398, 118.99839644511817, 118.86073425880183, 118.71429525801916, 118.5629777889442, 118.40798152414763, 118.25173604305641, 118.09388392649278, 117.93623978411792, 117.77818099050039, 117.62270481750316, 117.47114342445226, 117.31837772917966, 117.16352475110584, 117.00732929863037, 116.85062035745885, 116.69349222634047, 116.53369577363418, 116.37473430728753, 116.21793194002751, 116.06538789708135, 115.91626824392394, 115.7729806300468, 115.63131862252483, 115.49069614790781, 115.35059122654957, 115.21221551876143, 115.07677524716193, 114.94571903458181, 114.81725137038995, 114.69353035487175, 114.57380476689876, 114.45280876899695, 114.32691407484577, 114.19789084655245, 114.05578722416791, 113.8982490319925, 113.72067015338628, 113.5332600810746, 113.33946398845336, 113.14298173184186, 112.95178183159979, 112.77104133511742, 112.6044764053218, 112.45609579396432, 112.3301261824189, 112.2232075663329, 112.1340658993553, 112.0491395368354, 111.96014913720012, 111.86507658664661, 111.75175941300793, 111.61925630854414, 111.47211588184274, 111.31311938158838, 111.14963977979627, 110.98830845664887, 110.83522248647981, 110.69597657403719, 110.57113680713249, 110.452563897179, 110.33793132740483, 110.22141829149126, 110.09538625265715, 109.96343584612917, 109.82672893440467, 109.6877332654526, 109.54814954348983, 109.4063845167654, 109.26612217801309, 109.12358837698892, 108.97812452113094, 108.82915314446528, 108.68007760149366, 108.53035612974247, 108.38359907089225, 108.2403043382052, 108.09877270361262, 107.95785608710614, 107.81688869454442, 107.67862576678873, 107.54456825094304, 107.41142539863158, 107.28336200004087, 107.1616450973607, 107.04561837906765, 106.93352016475299, 106.82395771055161, 106.70671269832539, 106.57615769187622, 106.43003808025942, 106.2672006826553, 106.09801831401892, 105.92600791061787, 105.76108779068889, 105.6078183675037, 105.47473848154317, 105.35820888459803, 105.25802315229326, 105.16470515007596, 105.07180301902592, 104.97329678352129, 104.86629704535584, 104.74513183871689, 104.61115213344158, 104.46484785824053, 104.30883268807004, 104.15008586594419, 103.99435874436828, 103.84033538760833, 103.69439580541741, 103.55062097458396, 103.41267122567729, 103.28052826294432, 103.15344810424948, 103.02770196444115, 102.9042298287655, 102.78409215307884, 102.66548301728831, 102.54906859960836, 102.43323482307599, 102.31312852825246, 102.18458427949798, 102.04623991063124, 101.8995699354833, 101.74548774930642, 101.58857276263937, 101.43316368222476, 101.28565530837602, 101.14954242252345, 101.03054524721654, 100.92663899932612, 100.83349079964755, 100.74591142326648, 100.65592546040476, 100.55928414800198, 100.45277579270605, 100.3373234974913, 100.21521514178049, 100.09032959905842, 99.96219404843922, 99.8298456191281, 99.69503742836157, 99.55609688655095, 99.41299159433133, 99.2617545779606, 99.105114017459, 98.94637110795895, 98.79283245101712, 98.64645593168672, 98.51642974899194, 98.4025363959076, 98.3014321328697, 98.20748130472387, 98.11714833751255, 98.0198523928489, 97.91371614723718, 97.7943256507547, 97.67657366511943, 97.56872660696526])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurveAverage(curveMetrics, undefined) // Theoretical value: undefined
    testCurvePeak(curveMetrics, undefined) // Theoretical value: undefined
    testCurvePeakPosition(curveMetrics, undefined) // Theoretical value: undefined
    testCurve(curveMetrics, [])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 237) // Theoretical value: 0
    testCurveAverage(curveMetrics, 0.050066840962537086) // Theoretical value: undefined
    testCurvePeak(curveMetrics, 0.7519713406894224) // Theoretical value: undefined
    testCurvePeakPosition(curveMetrics, 1) // Theoretical value: undefined
    testCurve(curveMetrics, [0.5755610037123327, 0.3241808160198969, 0.09766978039960472, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.01764377140422857, 0.06710381727190162, 0.09644011175799116, 0.09993231304310712, 0.08870203964569767, 0.04996059292833466, 0.006070031909060969, 0, 0, 0, 0.0008099965121031172, 0.024178329945974575, 0.031258706860159746, 0.03524370558859058, 0.03218656844429968, 0.030721423377124246, 0.027511577731553105, 0.02003832614192791, 0.0052542856780188885, 0, 0, 0, 0, 0, 0, 0.0005505175921356464, 0.03580045876629123, 0.05530688992191535, 0.059239835591185175, 0.04883737410549305, 0.042605618602206796, 0.03295992996360164, 0.02202321415146291, 0.02348920053578074, 0.01942409216310992, 0.007418216976265768, 0, 0, 0, 0, 0, 0.013613153581770954, 0.0384172240688736, 0.0596364948441086, 0.08814258601497982, 0.10168439724786804, 0.10666315566403628, 0.10226322763050777, 0.08532841157778903, 0.05525597019396389, 0.026175859182065775, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.035226498750604796, 0.08633670513759073, 0.11941960721968248, 0.13041075380481737, 0.12479850686985405, 0.11418753155229533, 0.0851783667906223, 0.044973960957913395, 0.006746081652055702, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.013718170648796102, 0.03501472081288437, 0.05353278451145971, 0.0834579290926094, 0.10910131745167106, 0.1278632274903453, 0.1419686370419737, 0.13966061525200169, 0.12316024238954304, 0.10345287616248999, 0.0673083096644922, 0.011330092907954725, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.016165877622116298, 0.1027449760535375, 0.17288171261835084, 0.21015407105581208, 0.22166168939453135, 0.20723462128897774, 0.17814054283581005, 0.1484337819633359, 0.114734744809593, 0.08112590651960594, 0.05283874958708412, 0.03368215931136698, 0.023617454579346386, 0.020657953528479878, 0.028255850941639515, 0.0519268201389953, 0.07481760403085014, 0.09191025255488317, 0.10406890440387984, 0.09876663015393472, 0.08304210375688181, 0.06352653062396696, 0.037875480988217136, 0.00924509993489453, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.013882938309865533, 0.04654159779294065, 0.07843928040056514, 0.09946326653637927, 0.1144641584673689, 0.11055337249817065, 0.09589276490743837, 0.0725176049773193, 0.04478474430921486, 0.014430200348242606, 0, 0, 0, 0, 0, 0, 0, 0.018087000680946153, 0.0557534708462315, 0.08282084988831384, 0.10623945964581982, 0.11389036428819943, 0.1001063021981008, 0.06957095347272224, 0.029580368612854846, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.010143660542087485, 0.022377688650810246, 0.018230306655135253, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.0360581260977495, 0.07551791708508704, 0.1170573981929608, 0.14254517460331528, 0.1615920873889829, 0.16350905013420047, 0.15188816149915274, 0.1284460557773861, 0.09889689288311909, 0.05882332047300065, 0.012831096672569986, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.03093225769119834, 0.07595809525867625, 0.12535410511831246, 0.17668453254352623, 0.24575818429725838, 0.3286182417204567, 0.4432306083832672, 0.5827388259778523, 0.7519713406894224])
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
    testCurveAverage(curveMetrics, 116.53343212171191) // Theoretical value: 116.5297625875102, error: 0.0031%
    testCurvePeak(curveMetrics, 131.98684777315117) // Theoretical value: 131.9138794662544, error: 0.055%
    testCurvePeakPosition(curveMetrics, 0.9240506329113924) // Theoretical value: 0.9113924050632911, error: 1.39%
    testCurve(curveMetrics, [97.3901235062671, 97.30766083346438, 97.26623989958009, 97.26917756528542, 97.30491102755607, 97.37289681958035, 97.47416756201197, 97.61772380307647, 97.80407119939875, 98.03152423379494, 98.29516814855947, 98.59383596151736, 98.9273791384918, 99.29721000967541, 99.70384725970982, 100.14049665813383, 100.6084292915616, 101.10932574585854, 101.64636706727532, 102.2205822957581, 102.82590359426814, 103.45462078588866, 104.11055846844135, 104.7987002109931, 105.51713013104967, 106.26618697029812, 107.04357339399996, 107.84378366866258, 108.66875721447423, 109.52176641963263, 110.40143441516693, 111.30700960057015, 112.22640681199209, 113.15581107156288, 114.0971548594066, 115.04704812557259, 115.99691516353084, 116.93538604245998, 117.84584741043398, 118.72468695947896, 119.57139891977852, 120.39183654863723, 121.1833183737034, 121.94287990947839, 122.65101279601231, 123.31537583159343, 123.95464679521535, 124.57806891025535, 125.18664372953765, 125.77048110732176, 126.30443701818831, 126.79427556156298, 127.26278051036888, 127.72510503887565, 128.17961501575348, 128.614758957613, 128.9985014136622, 129.33327441897822, 129.64933294782708, 129.96418496239116, 130.2757918039083, 130.56906649216424, 130.81107830346298, 131.0035460964207, 131.17940838297315, 131.3555385763758, 131.52971936253797, 131.68733052775568, 131.79464425235824, 131.84947692989914, 131.8877973364625, 131.92794183469414, 131.96502162578332, 131.98684777315117, 131.9555174753395, 131.87193509529016, 131.77275050774574, 131.67166896350147, 131.57397888378378, 131.46376140215375])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 71) // Theoretical value: 70, error: 1.43%
    testCurveAverage(curveMetrics, 53.1104656088728) // Theoretical value: 54.120747544999226, error: -1.87%
    testCurvePeak(curveMetrics, 98.42067754836465) // Theoretical value: 107.7679295288802, error: -8.67%
    testCurvePeakPosition(curveMetrics, 0.4714285714285714) // Theoretical value: 0.463768115942029, error: 1.65%
    testCurve(curveMetrics, [0.2702015648932022, 3.207193132077736, 6.268194204783712, 9.45003616101396, 12.690111627100618, 16.06598032636866, 19.534437378136953, 23.078550896710166, 26.62863784879301, 30.106751093826315, 33.556735121094725, 36.97772459184603, 40.412906763317, 43.88502273685348, 47.39155740013353, 50.83911818899659, 54.23146181386967, 57.53202688681193, 60.823836113187134, 64.14717470056799, 67.49545721877978, 70.81181238395052, 74.08518956977443, 77.27199541175321, 80.32611459525107, 83.23119862040387, 86.05786957789122, 88.78146111684853, 91.31795954949763, 93.5944876735362, 95.51418387360539, 97.00302038928793, 97.9618749544044, 98.42067754836465, 98.258814342922, 97.53931561483698, 96.47887604429617, 95.05539813877196, 93.16862718371505, 90.82693568437625, 88.09107100672847, 85.0619930248647, 82.06872392451676, 79.1371373362509, 76.25140799697171, 73.25597009445158, 70.18530350942521, 67.04171916875636, 63.96712185007714, 61.062119909152294, 58.22083271821745, 55.328967499663314, 52.353835193658206, 49.32336304308804, 46.304197600851474, 43.46381587794767, 40.66942851882975, 37.85625411009666, 34.98105628456698, 32.016089291923166, 29.053042559593575, 26.19079663678139, 23.38740517607541, 20.62026789815948, 17.820134138949193, 14.945970930317282, 11.99971158099274, 9.105070381508263, 6.320782101718905, 3.592060564495228, 0.8684802586899336])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.284566930424161) // Theoretical value: 6.280222863144983, error: 0.069%
    testCurvePeak(curveMetrics, 11.452912128489748) // Theoretical value: 12.37638836469647, error: -7.46%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.4430379746835443, error: 2.86%
    testCurve(curveMetrics, [0.7062278648258022, 0.9130913718551525, 1.1641412615484716, 1.458202804210433, 1.7654446766560152, 2.0855378241386147, 2.4122410250656228, 2.753531631692658, 3.105101101205106, 3.4652205826850793, 3.826805416167582, 4.182032315836304, 4.5352941264271465, 4.886546327277058, 5.240134072135803, 5.598180982379404, 5.960475486090475, 6.317720390145025, 6.670381372802646, 7.014837922950363, 7.3592660206240765, 7.707520044927608, 8.059047115764539, 8.40829283540205, 8.754118421731235, 9.09218452403144, 9.417832429162834, 9.729298801403592, 10.033716744091434, 10.328718038951152, 10.60587362151069, 10.857885285287258, 11.074748059648838, 11.248957158495884, 11.370650151591176, 11.442737380914771, 11.452912128489748, 11.40716409214385, 11.32670603996959, 11.20920452832033, 11.0445894819649, 10.83384876087348, 10.58296951806236, 10.301954411018475, 10.023145863187699, 9.749334583306975, 9.479471982403007, 9.198251145459738, 8.909146522473499, 8.612083900897742, 8.320494051750167, 8.044604344495593, 7.774497475898064, 7.49919074887487, 7.215359576645899, 6.925439765228001, 6.635103048998301, 6.361175262008526, 6.091295165302247, 5.819520804451969, 5.541460102083131, 5.253861424979661, 4.96486338250123, 4.684409098986526, 4.409331394195966, 4.137898626820764, 3.8631087331361567, 3.580391235543983, 3.2888691046382235, 3.0008530400842885, 2.723360496523152, 2.4514883841152226, 2.180034076505948, 1.9060754746622786, 1.6332754210960243, 1.376940378669686, 1.1434363435235673, 0.937472812536464, 0.7452748728834737, 0.5734916385886519])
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
    testCurveAverage(curveMetrics, 116.35810532459948) // Theoretical value: 116.35273976235646, error: 0.0046%
    testCurvePeak(curveMetrics, 131.80609603454397) // Theoretical value: 131.73077482640673, error: 0.057%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.3938597518158, 97.33975195097696, 97.33532163988119, 97.38886977520067, 97.48775677617921, 97.63169527941221, 97.82170565858829, 98.0620455120301, 98.34987277942554, 98.67911528357192, 99.0498913827642, 99.45552247729921, 99.89597775374745, 100.36847046490539, 100.87212533805729, 101.40101830135137, 101.9540593033841, 102.53072686300771, 103.12783879108122, 103.74719194736667, 104.38684800265264, 105.03945031868585, 105.70560799415512, 106.38225629054023, 107.06963656996123, 107.76737027244866, 108.47199743971709, 109.17894068672354, 109.88842429038777, 110.60235941808787, 111.31958247924547, 112.04004091581317, 112.75700379425598, 113.4658947350398, 114.17067251999902, 114.87794964328975, 115.5870988862805, 116.29430605560651, 116.98648774324488, 117.66091495299872, 118.32788555591321, 118.99576815287526, 119.66400919168586, 120.32492619012942, 120.95851646760553, 121.56422858286271, 122.15844647191926, 122.75780650642457, 123.35741607326736, 123.94629752883532, 124.50039838040402, 125.01433749221621, 125.51712965642605, 126.02315210786753, 126.52991661754851, 127.02288032434234, 127.47266795666667, 127.8771772797133, 128.266028935429, 128.6597179809924, 129.05043638803977, 129.42545929629713, 129.75486125558555, 130.03469335091893, 130.29844715687688, 130.55975063786505, 130.81676560098663, 131.0544126956608, 131.24386819260957, 131.38244750940396, 131.49908799667853, 131.60950251441375, 131.70848637156266, 131.78518458777015, 131.80609603454397, 131.77034681460512, 131.70889710626415, 131.63566140664773, 131.55909881392705, 131.4605547449978])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.3478780540444) // Theoretical value: 51.50207425225561, error: -2.24%
    testCurvePeak(curveMetrics, 76.64344084572588) // Theoretical value: 77.28766178403413, error: -0.83%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [1.3294107932456842, 4.647733922499141, 8.418503312466719, 12.292628906878166, 16.22361158770123, 20.18809978878301, 24.1904132698906, 28.1121084105092, 31.910919590271163, 35.58283488494879, 39.119108130786316, 42.50724288248105, 45.71577575116072, 48.70880364030056, 51.54073163193889, 54.26091598165914, 56.81261308457069, 59.19003360424979, 61.37795771980958, 63.365570915157846, 65.20403813068603, 66.92341233178408, 68.48872319990711, 69.87905060831744, 71.09649614803774, 72.17772112936083, 73.12658184474833, 73.94534151592447, 74.6529034884163, 75.20539342896991, 75.61452957103013, 75.99161992520835, 76.33247832886718, 76.59013277582086, 76.64344084572588, 76.51375843357134, 76.21869401655236, 75.90725446088115, 75.6564530183892, 75.30111228420044, 74.72161122364504, 73.92725264939145, 72.9503390703725, 71.96726732408814, 71.02250627570908, 69.9959909671822, 68.80668551890253, 67.42413842100524, 65.86114336120903, 64.24115167191819, 62.644348996632274, 60.991702277788725, 59.24188715021974, 57.298854055905856, 55.190125494128445, 52.98820624208315, 50.80355303217339, 48.59562865864641, 46.326889187998496, 43.91258059094114, 41.345474361966836, 38.64850137578563, 35.887369330690284, 33.119587233009376, 30.324421219897097, 27.425581956331087, 24.398405619588885, 21.203755613378686, 17.903166343759185, 14.593556931275122, 11.300257105081934, 7.97720774518044, 4.555667555406586, 1.1840081422859174])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.257838208064846) // Theoretical value: 6.272912834316466, error: -0.24%
    testCurvePeak(curveMetrics, 9.264825071746694) // Theoretical value: 9.328511855350165, error: -0.68%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [0.9933845249726453, 1.2718875447923046, 1.603948028714897, 1.9826552908812263, 2.372771436468688, 2.769638392850715, 3.1709473381755844, 3.577237352875331, 3.976593761969734, 4.364651592924374, 4.741021903515717, 5.10468063532684, 5.454386350015024, 5.786933387470284, 6.098717540472817, 6.395051672694017, 6.680859256309732, 6.950457034530334, 7.20319643219602, 7.437607560126315, 7.652569180752714, 7.853026511331748, 8.042009423483913, 8.215945526457965, 8.372752046677125, 8.5126348665208, 8.639178773753098, 8.752653151638848, 8.853291653748315, 8.943038616160813, 9.017473373034672, 9.077769204615981, 9.134887277899132, 9.188281926625757, 9.23335577173741, 9.258162962605914, 9.264825071746694, 9.254999037336468, 9.243231511134134, 9.23714683278989, 9.220495007932655, 9.181537755327282, 9.121190802761738, 9.042465589214675, 8.962434296054093, 8.885519656617207, 8.800172068409422, 8.698765800172074, 8.578109795216152, 8.43915772199775, 8.293542598428292, 8.149115396395617, 7.99882535710526, 7.838967384823161, 7.659852416032543, 7.463791646550794, 7.257137673248117, 7.050868588392515, 6.841826593144073, 6.626882959332063, 6.397312958571385, 6.151996270660757, 5.892290526580702, 5.624638792696592, 5.355836586056972, 5.084233069641624, 4.802133415041981, 4.506592904582458, 4.192781195336378, 3.8667665118454337, 3.539159983538864, 3.2129923422405855, 2.8834877886281536, 2.5434206160932873, 2.206580010951169, 1.8788446863695345, 1.574316222019942, 1.2936772762963398, 1.0317329886655529, 0.7937436348805667])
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
    testCurveAverage(curveMetrics, 116.22571491678791) // Theoretical value: 116.2211317670387, error: 0.0039%
    testCurvePeak(curveMetrics, 131.59491013120234) // Theoretical value: 131.57781622570928, error: 0.013%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.40027263703213, 97.36071895438624, 97.37734691573976, 97.45974935286864, 97.59591939056094, 97.78615032600307, 98.03347141854904, 98.33941759230797, 98.69873426191879, 99.1008358199947, 99.54625554604738, 100.02912250182123, 100.54913480490865, 101.10350972651577, 101.68661167705869, 102.2911615342133, 102.91691114098018, 103.56348970553967, 104.2285140480347, 104.91154886285744, 105.60718464144406, 106.30873732666868, 107.01430010123909, 107.72125217894529, 108.42899318979323, 109.13623637044407, 109.84105993039378, 110.5393802746371, 111.23230826980705, 111.9208401992467, 112.60606758671639, 113.28468095864531, 113.94803441713611, 114.59488797650465, 115.22662439266605, 115.84441180499749, 116.44825072023866, 117.03347500296013, 117.58786299471592, 118.11297335526257, 118.61534405195039, 119.09971065620249, 119.56978248423951, 120.01361784848768, 120.42169025604431, 120.79725373296924, 121.1584274810296, 121.52849058055278, 121.9162343613151, 122.31134975290087, 122.69793035610093, 123.08331761181785, 123.48460278694171, 123.9234472400098, 124.39447119077442, 124.87765526785608, 125.3425887329197, 125.78727625964478, 126.23005591681311, 126.69138111358097, 127.16938537696467, 127.63825413091968, 128.07138342890863, 128.46875249534702, 128.8508367685708, 129.23820746648792, 129.6190803469601, 129.98221258432866, 130.29689169243335, 130.5619448792123, 130.80306279504305, 131.0312481498883, 131.24056555431315, 131.41847119011302, 131.53270529231943, 131.58288606453604, 131.59491013120234, 131.57964606261578, 131.54358619788178, 131.47209714303554])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 77) // Theoretical value: 75, error: 2.67%
    testCurveAverage(curveMetrics, 47.94215152014859) // Theoretical value: 49.84393337387397, error: -3.82%
    testCurvePeak(curveMetrics, 72.59727138989348) // Theoretical value: 73.8347843312229, error: -1.68%
    testCurvePeakPosition(curveMetrics, 0.35526315789473684) // Theoretical value: 0.32432432432432434, error: 9.54%
    testCurve(curveMetrics, [0.2059625172148554, 3.4739405313877616, 7.3365866706461755, 11.713488222590444, 16.227840457809716, 20.759094823250155, 25.316614065837584, 29.854059803960727, 34.23090263015967, 38.393503630977555, 42.367610064772215, 46.11243640533378, 49.65467593800388, 52.953713801729435, 55.91298203594465, 58.601923054349925, 61.08633001379629, 63.350818383937565, 65.33912435129523, 67.02866866119399, 68.45670280894629, 69.6225075904363, 70.59881320632923, 71.39031492280516, 71.96762053745263, 72.3364994250688, 72.5447792975964, 72.59727138989348, 72.44811190492186, 72.1136126256253, 71.58200666261664, 70.86668004237818, 70.02598805801982, 69.05529798248644, 67.83448008356788, 66.37736209845605, 64.67060828251982, 62.7862540477111, 60.8816664925782, 58.924412156131254, 56.966205565800465, 54.96776103131569, 52.948543393540945, 51.12427003510586, 49.61146970502149, 48.526573277096986, 47.972268351224386, 47.65105352819001, 47.52330464401436, 47.67623418307939, 48.16173930791415, 49.02426293656642, 50.10420041722032, 51.08253526491885, 51.944420922736576, 52.45544469252369, 52.827487105252466, 53.09249777729108, 53.009550122825935, 52.678882502734204, 52.032085378342664, 50.95805423186855, 49.51238270081906, 47.7962985176801, 45.78671555753182, 43.64324822642183, 41.201297458993885, 38.473195676194365, 35.26714972960708, 31.71205714079119, 27.967242283859573, 24.08694291261377, 20.04269144834348, 15.733230122312488, 11.321524205777687, 6.944226989890938, 2.7173540262857996])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.240191919534011) // Theoretical value: 6.269968990381786, error: -0.47%
    testCurvePeak(curveMetrics, 8.739125133778662) // Theoretical value: 8.85566398113113, error: -1.32%
    testCurvePeakPosition(curveMetrics, 0.35443037974683544) // Theoretical value: 0.34177215189873417, error: 3.70%
    testCurve(curveMetrics, [1.1608393422081917, 1.4870380540543355, 1.8740781203047931, 2.3141356264099118, 2.7692146270211255, 3.2272603860411437, 3.689288915108178, 4.150708208055876, 4.5973395359964835, 5.023575290108153, 5.4320179381784435, 5.818457592135052, 6.185571993018824, 6.5292418923746975, 6.83967681769624, 7.12366104301881, 7.3877836746835595, 7.630505056928213, 7.846143183967989, 8.032435740714009, 8.19298314436168, 8.327548910443044, 8.443367273823624, 8.540842407325352, 8.617017211553915, 8.672435846146243, 8.711834868435163, 8.735586143889964, 8.739125133778662, 8.724108756499751, 8.689386509205494, 8.636206577207975, 8.570170260810075, 8.490772366823451, 8.386018511965307, 8.257318494499248, 8.103331206121435, 7.931130044666282, 7.756114127493008, 7.575068790312292, 7.393345981228591, 7.207140537671771, 7.018501213862754, 6.848671951934142, 6.709033107646554, 6.611323374094896, 6.566340641924958, 6.544981261684296, 6.5435388587833065, 6.5704452342650805, 6.630428217731809, 6.728151369449828, 6.848145222075325, 6.959126035142738, 7.059458684946411, 7.125088398214854, 7.176312269089839, 7.216262002271939, 7.221370750103501, 7.202294603997517, 7.152134882167436, 7.058983655370993, 6.927583647252785, 6.768055949125112, 6.578713532528334, 6.376168609704606, 6.143579102031067, 5.881826400708252, 5.570745311807038, 5.223190674142285, 4.855909071152769, 4.474672081875223, 4.076440721610103, 3.650679955997824, 3.2126784676426667, 2.776097929571661, 2.353368284056991, 1.951081790635647, 1.5683400210393947, 1.2158041347942734])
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
    testCurveAverage(curveMetrics, 116.18132007554978) // Theoretical value: 116.175936813199, error: 0.0046%
    testCurvePeak(curveMetrics, 131.70363529484965) // Theoretical value: 131.6560112556578, error: 0.036%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9493670886075949, error: -1.33%
    testCurve(curveMetrics, [97.39464664016987, 97.3921066774364, 97.4602347385765, 97.60641321245606, 97.81985871794414, 98.09420609631538, 98.43471049920407, 98.83096367619228, 99.27877173266617, 99.76809239269102, 100.29678227377042, 100.85230830272172, 101.43107771709816, 102.03134451550886, 102.64095510107126, 103.25353022782019, 103.86738253035219, 104.47564328393958, 105.07700134467427, 105.66499651877001, 106.23538769280992, 106.78409767882255, 107.30633774805682, 107.79748881465343, 108.26011217552417, 108.70615150642237, 109.14238294858143, 109.57772250511908, 110.01957634680747, 110.47508404204012, 110.95424918208096, 111.45847749865868, 111.9834238351122, 112.52871033237528, 113.0943363269671, 113.67849176613765, 114.27932827171196, 114.89533061084074, 115.51244546990489, 116.13212387599737, 116.75321007249283, 117.38736486309375, 118.03218246163266, 118.67923511626282, 119.31187892543949, 119.92874335846705, 120.54284742929258, 121.16461852191952, 121.79352980963222, 122.41952868156778, 123.01342932850474, 123.58048473862317, 124.13599039129645, 124.69904833118625, 125.26446284949662, 125.81840513835812, 126.33283210178439, 126.80575101105984, 127.26543635519545, 127.72711066042757, 128.1854970379302, 128.62644957968678, 129.02302955927803, 129.37346263468925, 129.70383504179247, 130.029452260437, 130.344700519916, 130.64022390908994, 130.8866239234015, 131.08129545373956, 131.25053291562983, 131.4055650151557, 131.54528930800396, 131.654380316636, 131.70363529484965, 131.69506811540882, 131.65411482073068, 131.59524840248685, 131.52616233323621, 131.432664628147])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.35867832877828) // Theoretical value: 49.9324676067311, error: -3.15%
    testCurvePeak(curveMetrics, 70.4530915245023) // Theoretical value: 71.76142805053536, error: -1.82%
    testCurvePeakPosition(curveMetrics, 0.6133333333333333) // Theoretical value: 0.581081081081081, error: 5.55%
    testCurve(curveMetrics, [3.563778208059225, 7.559685686273221, 12.118939510292995, 17.138187047970714, 22.191542092098942, 27.162317909774867, 32.0532276891786, 36.70543629346956, 40.862788593954775, 44.46058122017399, 47.64478775251431, 50.39827433551774, 52.713173126333785, 54.51941018229309, 55.79909997080794, 56.564436803548936, 56.916801282507116, 56.84657101667701, 56.318773869796246, 55.42804911310959, 54.38720097382587, 53.270789960846756, 52.134521565251674, 51.122328356787904, 50.3762215796175, 49.95591125937171, 49.848541291707775, 50.109721204866105, 50.757085455859496, 51.79496954943474, 53.18864505602224, 54.8349592273024, 56.63234078276187, 58.54151896069718, 60.472526925713936, 62.23126842916436, 63.71410242770439, 64.9783242733196, 66.2656598298303, 67.48465806975896, 68.61589122201312, 69.39465583582452, 69.88076436513161, 70.09418682920385, 70.25676032810465, 70.44178215914043, 70.4530915245023, 70.21113525055588, 69.71293737180514, 68.97860126720934, 68.0687841508923, 67.18547858424672, 66.1020205370574, 64.89821784637999, 63.44498178735119, 61.76829626097323, 59.9392276207747, 58.0118624911912, 56.00875943544964, 53.884967578125035, 51.55989682322721, 49.05033334820088, 46.33705330892388, 43.48308519879228, 40.58300955496861, 37.59642574272421, 34.50013610742396, 31.17867338524007, 27.588101764233443, 23.896892805036604, 20.138481441735347, 16.351730892581823, 12.496777685060389, 8.53828342839884, 4.649232401348237, 0.8918797691251807])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.200971842973867) // Theoretical value: 6.262577660549046, error: -0.98%
    testCurvePeak(curveMetrics, 8.798801094549054) // Theoretical value: 8.904776297068125, error: -1.19%
    testCurvePeakPosition(curveMetrics, 0.5822784810126582) // Theoretical value: 0.569620253164557, error: 2.22%
    testCurve(curveMetrics, [1.4968332902918737, 1.8967641641667783, 2.3547409986851666, 2.860594872649803, 3.371449228375784, 3.875483982017688, 4.3731071166885185, 4.8481881962692635, 5.2750019341588725, 5.646847321064191, 5.978299284440931, 6.267353875880905, 6.513146674180424, 6.708630155234857, 6.851723398787608, 6.943492823339522, 6.994045806482016, 7.002247204798955, 6.9645607368153435, 6.890292706228369, 6.800630841993161, 6.70292675054661, 6.602624446476002, 6.514001916021838, 6.4513301271663455, 6.42088861949529, 6.421562935146705, 6.459151345256204, 6.535614641559723, 6.65157847784703, 6.8038378215376785, 6.982112920345607, 7.176128633831082, 7.381951580761486, 7.590584061270713, 7.782555874911173, 7.947449582294836, 8.090965826728077, 8.236917860159075, 8.376192436611195, 8.506813544859881, 8.602614026382213, 8.66951882464012, 8.709291458182863, 8.743661475606002, 8.779919851733064, 8.798801094549054, 8.792644402019137, 8.761139893857989, 8.706007321457717, 8.632454023219031, 8.560841752078368, 8.468926851153572, 8.365266006419128, 8.23678405002487, 8.085664662801676, 7.918165291792535, 7.739624606270197, 7.553151449428609, 7.354709206130642, 7.136068867095614, 6.89847223311728, 6.639153865858035, 6.364355046498874, 6.084344872814047, 5.795552833645678, 5.4954798295984215, 5.172271410535692, 4.820600334175715, 4.457239788166394, 4.086358861024187, 3.7121993291492763, 3.330734410062402, 2.9379401489943215, 2.550205223696638, 2.173823003829899, 1.8189986555215147, 1.4905243587091135, 1.1804352164554563, 0.9051788858374099])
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
    testCurveAverage(curveMetrics, 115.95790555680146) // Theoretical value: 115.95126256624819, error: 0.0057%
    testCurvePeak(curveMetrics, 131.52741247958136) // Theoretical value: 131.523677276151, error: 0.0028%
    testCurvePeakPosition(curveMetrics, 0.9746835443037974) // Theoretical value: 0.9746835443037974, error: 0%
    testCurve(curveMetrics, [97.39061273057641, 97.41874781388641, 97.5274706108446, 97.72832955525027, 98.01455909291033, 98.38406306578955, 98.84141775031455, 99.37406377127576, 99.96434238453088, 100.59756500659915, 101.2777301116435, 102.00120040169162, 102.75703318827311, 103.54186338781966, 104.33265521903218, 105.12346595545182, 105.9155370402217, 106.70186976670425, 107.47742858288836, 108.24194804639467, 108.99591631415512, 109.73606234391201, 110.44874281973506, 111.12728262426089, 111.76731977941188, 112.3663418853306, 112.93330307351863, 113.46584633721545, 113.94390331233939, 114.35559784112124, 114.69140656170808, 114.95592377606208, 115.15257721199318, 115.28230717199611, 115.34462119768187, 115.33743303043667, 115.28150840421665, 115.21402110619557, 115.17227704389278, 115.1835468602491, 115.24776651863515, 115.36838468288508, 115.55574688075393, 115.81292864687529, 116.13366039017183, 116.51091818562568, 116.94396871712388, 117.417460685565, 117.92425714019419, 118.46701578106223, 119.0294678021707, 119.61257558838884, 120.21051515779561, 120.83140218522612, 121.47167203511799, 122.12156737020933, 122.76312670605688, 123.39101412576184, 124.01854195424363, 124.65405364954296, 125.29380153113198, 125.92217991381273, 126.5139770856174, 127.07187344952587, 127.60907087098013, 128.14086080425471, 128.65624816488884, 129.14329547177795, 129.58033193669917, 129.96436500015005, 130.31689437036192, 130.64164515955983, 130.93273174620379, 131.18062024222502, 131.35600626873213, 131.45788787072047, 131.5122301584649, 131.52741247958136, 131.5092162852366, 131.44790935325284])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 78) // Theoretical value: 77, error: 1.30%
    testCurveAverage(curveMetrics, 46.726561436304) // Theoretical value: 48.77198966975029, error: -4.19%
    testCurvePeak(curveMetrics, 75.78296096312943) // Theoretical value: 79.53987275969335, error: -4.72%
    testCurvePeakPosition(curveMetrics, 0.22077922077922077) // Theoretical value: 0.21052631578947367, error: 4.87%
    testCurve(curveMetrics, [7.064853146417232, 12.021713144275353, 17.75265888190526, 24.07080271462405, 30.493610938065896, 36.853813488522135, 43.0612648150204, 48.96882797284007, 54.27632859755531, 58.89456863919832, 63.00047131580121, 66.64391963386069, 69.7274474543969, 72.22141246431664, 73.93819056183102, 75.0290087718461, 75.62551966299448, 75.78296096312943, 75.5511331342668, 74.79586747492357, 73.41539037397025, 71.40037370513822, 68.91778922450456, 66.04643821504636, 62.81071338205531, 59.21290125598036, 54.987636914465156, 49.99895719614096, 44.554906436812544, 38.80669812131854, 32.92148428990481, 27.23991271871735, 22.06140339123697, 17.566725128531136, 13.74398422510123, 11.014275566094186, 9.590505114328453, 9.37921796697434, 10.552435330118637, 13.02907713553492, 16.459559287821, 20.711228362902432, 25.52975383142865, 30.6241717272871, 35.836187362102216, 41.02080402721171, 46.042522550577935, 50.455720762622555, 54.176552790486895, 57.49866987490335, 60.65696424842051, 63.61505409343278, 66.27695424099134, 68.25597589248113, 69.63864577499518, 70.55390243279707, 71.18653723217658, 71.623253531539, 71.64833474880936, 71.24704697475977, 70.39231016394685, 69.04403007203895, 67.23756571338507, 65.15242852160254, 62.59704733232662, 59.788184910896966, 56.634942944669255, 53.09958454221201, 49.09154861901377, 44.629922203708624, 39.87204256611556, 34.85611746259093, 29.638643081450763, 24.163673701287035, 18.610260326182242, 13.112175949299901, 7.840212937545762, 2.8280617679271263])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.179351740313409) // Theoretical value: 6.257457779907478, error: -1.25%
    testCurvePeak(curveMetrics, 9.020608691745089) // Theoretical value: 9.328341998646504, error: -3.30%
    testCurvePeakPosition(curveMetrics, 0.7341772151898734) // Theoretical value: 0.7215189873417721, error: 1.75%
    testCurve(curveMetrics, [1.847195713154897, 2.344036163416892, 2.9202512929486852, 3.557411248417911, 4.207068343456365, 4.8524468921389525, 5.484654243131739, 6.088690929022554, 6.634114045784036, 7.111664178372609, 7.539168293479215, 7.9215535198166265, 8.248815781179406, 8.517921764740988, 8.709528915444352, 8.83862828250528, 8.91842990603105, 8.95428428523273, 8.951043092547314, 8.895263108533781, 8.776763498396491, 8.59451849302865, 8.364872336474544, 8.09552060348755, 7.788771102973681, 7.444767082495844, 7.037170865013851, 6.552295141181483, 6.020412208678321, 5.456313272115771, 4.876447980520831, 4.315023752635386, 3.802093809767246, 3.3557695441145405, 2.9748404804627775, 2.701397345150739, 2.557327785473278, 2.5343083076108477, 2.650591457042145, 2.898815325894761, 3.2439852030332954, 3.672920571534108, 4.1604552115265125, 4.677558267927017, 5.208222362086596, 5.737751296246772, 6.252576367167137, 6.7076748997283415, 7.094465414648287, 7.442430256470013, 7.774630689663392, 8.087460553196628, 8.371152121011008, 8.587239957458186, 8.744291575134273, 8.854936225643055, 8.937145952675928, 8.999437633679488, 9.020608691745089, 8.999434099881846, 8.933093928737133, 8.817104294215484, 8.654232674200012, 8.462514425549315, 8.223164581021491, 7.958344065749989, 7.658611829104218, 7.319813710752211, 6.932199516838281, 6.497570605198105, 6.03233519864143, 5.540426865981788, 5.027309122578751, 4.487074087525936, 3.936711636522525, 3.3895716141217536, 2.863565694629532, 2.362329351815607, 1.8860812142327645, 1.45151706532535])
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
    testCurveAverage(curveMetrics, 116.3221380301919) // Theoretical value: 116.31901112356518, error: 0.0027%
    testCurvePeak(curveMetrics, 131.67099054460635) // Theoretical value: 131.63400356610939, error: 0.028%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9620253164556962, error: -1.32%
    testCurve(curveMetrics, [97.40270674590623, 97.37215694017173, 97.4034512702475, 97.502090859586, 97.65744119516671, 97.85976006362264, 98.11285700777927, 98.41414005155085, 98.7661682319362, 99.15828441539563, 99.58008975910406, 100.0243427606423, 100.48161313191301, 100.95263551131228, 101.43414760030316, 101.9152282245384, 102.39316404595598, 102.86938455811736, 103.34779141389714, 103.83146110998024, 104.32749809207348, 104.83977924178544, 105.37382367663821, 105.93711508864038, 106.53320630507193, 107.17070264065956, 107.8458355694691, 108.55397212978278, 109.28837485395843, 110.04930599956708, 110.83234469760941, 111.63001455802635, 112.42603915224947, 113.21682729814313, 114.00921515102834, 114.80613724943737, 115.60635274891786, 116.40270134278501, 117.18089752764922, 117.94254413982162, 118.68951890471783, 119.42522354967707, 120.1469707041947, 120.84602936312581, 121.50511723346449, 122.12401979043489, 122.71267909955003, 123.28418929676235, 123.8297857997257, 124.34692707453956, 124.8031665757672, 125.20748878721878, 125.58947286818858, 125.96946934203856, 126.35260130123362, 126.72987564998328, 127.07701409025265, 127.39940043740964, 127.72783834174604, 128.07682047440395, 128.44247426065354, 128.8124258535036, 129.14267280322105, 129.4343875486233, 129.7180474832724, 130.01275551492267, 130.30714422326474, 130.58990425225755, 130.82633330182256, 131.01192756246638, 131.17762050583474, 131.33808193276533, 131.48671521980265, 131.60934548133218, 131.668807874869, 131.67099054460635, 131.6416641528402, 131.59465251759866, 131.53744525573967, 131.45243508108445])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.7321895412922) // Theoretical value: 49.924977130234495, error: -2.39%
    testCurvePeak(curveMetrics, 84.68534686603543) // Theoretical value: 87.16166291612296, error: -2.84%
    testCurvePeakPosition(curveMetrics, 0.48) // Theoretical value: 0.4594594594594595, error: 4.47%
    testCurve(curveMetrics, [0.738304111547333, 4.0386622519761906, 7.7948221204628645, 11.972287609988499, 16.150372736167125, 20.27624243426684, 24.347325921025053, 28.260657217127488, 31.765199161040883, 34.796402834786356, 37.47196827253228, 39.806587542691176, 41.88764093299921, 43.62901158736421, 45.11567744399281, 46.43209634035723, 47.77924802457816, 49.09116749406275, 50.426741756094586, 51.910573343388485, 53.811684702267264, 56.12113658733574, 58.65107526088841, 61.36957493436239, 64.11278665499154, 66.93635846482755, 69.77314841610331, 72.49706503065755, 75.04739469057633, 77.39771563233813, 79.4881595868555, 81.19748701804743, 82.52038669925072, 83.53793064407203, 84.2915455223444, 84.6640765939905, 84.68534686603543, 84.35389388901635, 83.78891019346175, 82.9986373782819, 81.82838856350384, 80.27325138558824, 78.28955604445072, 76.00361895908657, 73.50376956792095, 70.81282487629689, 67.9317474205503, 64.88176532716531, 61.76232505257933, 58.5353616302694, 55.63212987215657, 53.14913204487869, 51.00801468813902, 48.98582358802498, 47.17239969724971, 45.472073099108876, 44.12810627825185, 43.198623711121385, 42.42306616600772, 41.665230308333236, 40.699790684397925, 39.606118983385485, 38.19783856444449, 36.634853867664035, 34.90389672469094, 33.07879312227325, 30.972296463187334, 28.599982123206466, 25.796584084434105, 22.711248740589475, 19.50581973250397, 16.18768416078671, 12.762274549625552, 9.153117065524569, 5.483387445183569, 1.7602066434725132])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.246200084157784) // Theoretical value: 6.271969304280637, error: -0.41%
    testCurvePeak(curveMetrics, 10.083336088325565) // Theoretical value: 10.318798349535713, error: -2.28%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [1.2141913048639563, 1.5438419777726664, 1.9205661898177355, 2.341041206736411, 2.762911492133588, 3.180665424694809, 3.5941423665014067, 3.9929833718529384, 4.352130845129803, 4.664882286216346, 4.942781871417357, 5.187135186290546, 5.406468399527862, 5.592183333984826, 5.752711406748441, 5.896242922013378, 6.042829017288817, 6.185900860135715, 6.331449377680566, 6.492024823576893, 6.694736342882244, 6.938791242940518, 7.205531161171162, 7.491959276089446, 7.78177716978839, 8.080790991421484, 8.382201169353273, 8.673283373646195, 8.947800019847664, 9.20312713802339, 9.433168688075872, 9.625600449147283, 9.779459278114528, 9.90276180242594, 9.999839190043442, 10.05904615002873, 10.083336088325565, 10.072364154661924, 10.0376568793219, 9.980074501494016, 9.884177347150676, 9.749563439631952, 9.571777837274093, 9.36320391086845, 9.132167188222219, 8.88092635581552, 8.609853086552754, 8.321447505564707, 8.02539623539606, 7.717802807829127, 7.440851680153137, 7.204453093694127, 7.00164160302597, 6.810709518419564, 6.640804974616577, 6.482078307524649, 6.358136797174705, 6.274956032874197, 6.207393946407629, 6.142264183380406, 6.056897267581276, 5.958859536535961, 5.828129608464529, 5.680740940663423, 5.5163075148291405, 5.342814638896873, 5.141165193519246, 4.912563173261365, 4.639371605083875, 4.336370303003145, 4.020728314221917, 3.693645828712058, 3.3554575317102726, 2.998058656295801, 2.632600330187093, 2.259979015807924, 1.9075717206240401, 1.5777931660132203, 1.2657937884386654, 0.9811640160092656])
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
    testCurveAverage(curveMetrics, 118.08901248422433) // Theoretical value: 118.08210601480499, error: 0.0058%
    testCurvePeak(curveMetrics, 132.07990171780727) // Theoretical value: 132.00975548138237, error: 0.053%
    testCurvePeakPosition(curveMetrics, 0.8888888888888888) // Theoretical value: 0.9012345679012346, error: -1.37%
    testCurve(curveMetrics, [97.40904998052203, 97.37092762536591, 97.37694517900647, 97.42626578657077, 97.52900073730508, 97.6901470960064, 97.91326446255141, 98.1920100041263, 98.52430545801201, 98.90431629743509, 99.3349862123766, 99.81133981034804, 100.32295033101855, 100.86419768607283, 101.43722560530847, 102.04294622567306, 102.68330543232139, 103.35282821938955, 104.04880519968367, 104.7619453952936, 105.49426671823994, 106.24314583985404, 107.00904665485064, 107.79018505252361, 108.57928254085994, 109.37166005774657, 110.1714979117188, 110.97975914717233, 111.79639818940734, 112.62071632017307, 113.44266547024324, 114.26076723694962, 115.07881729018197, 115.90033073726022, 116.72332299680636, 117.54147201366459, 118.3376128234089, 119.11190425321217, 119.8693127553505, 120.6163125080385, 121.34661528970821, 122.05505758710888, 122.71742178051795, 123.33459221418246, 123.92979928038369, 124.51557775875267, 125.08923993138984, 125.64439144577898, 126.15114842428272, 126.61363573415173, 127.06128663970611, 127.50606950883952, 127.94762427885081, 128.37316398851317, 128.74866209184393, 129.07578250876824, 129.38956895071513, 129.70611082623, 130.0213887723303, 130.32569097316616, 130.57670423097974, 130.78133660269486, 130.971550734212, 131.1664290923631, 131.36223684441558, 131.54700808465748, 131.6808577022037, 131.7677594773326, 131.83921771815739, 131.91685332888966, 131.99560551927584, 132.06168670193682, 132.07990171780727, 132.05499735440057, 132.01355516182957, 131.97377418009307, 131.93239353747285, 131.87871166967196, 131.77813169343182, 131.6322051130664, 131.47478386583546, 131.3252561283981])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 72) // Theoretical value: 71, error: 1.41%
    testCurveAverage(curveMetrics, 52.422104556045184) // Theoretical value: 53.423596358207, error: -1.87%
    testCurvePeak(curveMetrics, 88.34397587894895) // Theoretical value: 90.6120080005848, error: -2.50%
    testCurvePeakPosition(curveMetrics, 0.4507042253521127) // Theoretical value: 0.4714285714285714, error: -4.40%
    testCurve(curveMetrics, [2.466654071541892, 6.274785176914275, 10.283382910045999, 14.463382606467972, 18.839646897714992, 23.384863857910133, 28.03170701244294, 32.625826326536476, 37.07348466677555, 41.364559898499024, 45.45892320678353, 49.31599615479273, 52.977200811218246, 56.5100231922762, 59.87824713977762, 63.047191521663656, 65.98414770977102, 68.67803027130081, 71.12748959477771, 73.41339958371701, 75.55738296392707, 77.53167829003394, 79.31884247246781, 80.90421314086804, 82.3096695154228, 83.57240776339327, 84.6972653833317, 85.695924116415, 86.50489875414208, 87.22672968775848, 87.85725516567796, 88.27480831943019, 88.34397587894895, 88.06914656259225, 87.44745227531224, 86.6523229519175, 85.67402812826136, 84.3858107152863, 82.73507336229561, 80.7203892920331, 78.42331075131659, 76.06012438529696, 73.71745908386572, 71.29992280617549, 68.77003244512152, 66.12882052907253, 63.369020966014354, 60.70775329606664, 58.21895593172458, 55.793488773406345, 53.33259347470354, 50.78546614768355, 48.14318668037791, 45.549117185817884, 43.06863860897852, 40.66978728973744, 38.27788133897254, 35.81761600070595, 33.26210916921551, 30.703528660631545, 28.19144250362113, 25.781284000872628, 23.410032593344656, 21.001881310480236, 18.5243972544159, 15.972971548888228, 13.431612922083918, 11.023822023931992, 8.664151565390064, 6.281338018762644, 3.9209060181523268, 1.4106573999806695])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 6.198380342541226) // Theoretical value: 6.190939989990178, error: 0.12%
    testCurvePeak(curveMetrics, 10.458161392004468) // Theoretical value: 10.748237018397049, error: -2.70%
    testCurvePeakPosition(curveMetrics, 0.4074074074074074) // Theoretical value: 0.4444444444444444, error: -8.33%
    testCurve(curveMetrics, [1.0448900040581144, 1.386749221193822, 1.7680840337762274, 2.1704997379715003, 2.5913256016740087, 3.0331717057937686, 3.49339471726036, 3.9651154725184425, 4.432845484429534, 4.887075746854116, 5.326876421139351, 5.748126942790179, 6.146529579556338, 6.526107388442771, 6.893679575450708, 7.2456564191912, 7.578628665301463, 7.889202119393245, 8.176213430022264, 8.439306737404866, 8.686637533044763, 8.920313368992112, 9.137576204779993, 9.336643150998054, 9.515865062356614, 9.677313527572629, 9.824824492397477, 9.95891219285134, 10.08074965718408, 10.183968030480624, 10.278562082407536, 10.36407320015669, 10.428425284318593, 10.458161392004468, 10.453667187654716, 10.414477773129589, 10.357462186432913, 10.28163831795167, 10.174448719215183, 10.030806927287072, 9.850381036454461, 9.64117409179724, 9.42411056312878, 9.207866212116308, 8.983564334728936, 8.747818702530257, 8.500647848355008, 8.241126241424396, 7.990073580916469, 7.754998985148045, 7.5258618771380394, 7.2931386656985016, 7.051731884400554, 6.800352892514945, 6.552293827406954, 6.314137407730357, 6.083762751752738, 5.854192934750163, 5.617764920996479, 5.371483182998738, 5.123242612500117, 4.878212542755705, 4.642941424944449, 4.411720705664311, 4.17684479541023, 3.9346887970759017, 3.683526861942889, 3.4318892457441352, 3.193133986802356, 2.9593927447861614, 2.7233717662527908, 2.489190304074091, 2.238492847024783, 1.9878937119689601, 1.7514918054395434, 1.5262727259849922, 1.310029677213767, 1.0977384219259643, 0.8910532848263752, 0.7107479184290006, 0.5568974558689583, 0.43392721431913994])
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
    testCurveAverage(curveMetrics, 116.35810532459948) // Theoretical value: 116.35273976235646, error: 0.0046%
    testCurvePeak(curveMetrics, 131.80609603454397) // Theoretical value: 131.73077482640673, error: 0.057%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.3938597518158, 97.33975195097696, 97.33532163988119, 97.38886977520067, 97.48775677617921, 97.63169527941221, 97.82170565858829, 98.0620455120301, 98.34987277942554, 98.67911528357192, 99.0498913827642, 99.45552247729921, 99.89597775374745, 100.36847046490539, 100.87212533805729, 101.40101830135137, 101.9540593033841, 102.53072686300771, 103.12783879108122, 103.74719194736667, 104.38684800265264, 105.03945031868585, 105.70560799415512, 106.38225629054023, 107.06963656996123, 107.76737027244866, 108.47199743971709, 109.17894068672354, 109.88842429038777, 110.60235941808787, 111.31958247924547, 112.04004091581317, 112.75700379425598, 113.4658947350398, 114.17067251999902, 114.87794964328975, 115.5870988862805, 116.29430605560651, 116.98648774324488, 117.66091495299872, 118.32788555591321, 118.99576815287526, 119.66400919168586, 120.32492619012942, 120.95851646760553, 121.56422858286271, 122.15844647191926, 122.75780650642457, 123.35741607326736, 123.94629752883532, 124.50039838040402, 125.01433749221621, 125.51712965642605, 126.02315210786753, 126.52991661754851, 127.02288032434234, 127.47266795666667, 127.8771772797133, 128.266028935429, 128.6597179809924, 129.05043638803977, 129.42545929629713, 129.75486125558555, 130.03469335091893, 130.29844715687688, 130.55975063786505, 130.81676560098663, 131.0544126956608, 131.24386819260957, 131.38244750940396, 131.49908799667853, 131.60950251441375, 131.70848637156266, 131.78518458777015, 131.80609603454397, 131.77034681460512, 131.70889710626415, 131.63566140664773, 131.55909881392705, 131.4605547449978])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.3478780540444) // Theoretical value: 51.50207425225561, error: -2.24%
    testCurvePeak(curveMetrics, 76.64344084572588) // Theoretical value: 77.28766178403413, error: -0.83%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [1.3294107932456842, 4.647733922499141, 8.418503312466719, 12.292628906878166, 16.22361158770123, 20.18809978878301, 24.1904132698906, 28.1121084105092, 31.910919590271163, 35.58283488494879, 39.119108130786316, 42.50724288248105, 45.71577575116072, 48.70880364030056, 51.54073163193889, 54.26091598165914, 56.81261308457069, 59.19003360424979, 61.37795771980958, 63.365570915157846, 65.20403813068603, 66.92341233178408, 68.48872319990711, 69.87905060831744, 71.09649614803774, 72.17772112936083, 73.12658184474833, 73.94534151592447, 74.6529034884163, 75.20539342896991, 75.61452957103013, 75.99161992520835, 76.33247832886718, 76.59013277582086, 76.64344084572588, 76.51375843357134, 76.21869401655236, 75.90725446088115, 75.6564530183892, 75.30111228420044, 74.72161122364504, 73.92725264939145, 72.9503390703725, 71.96726732408814, 71.02250627570908, 69.9959909671822, 68.80668551890253, 67.42413842100524, 65.86114336120903, 64.24115167191819, 62.644348996632274, 60.991702277788725, 59.24188715021974, 57.298854055905856, 55.190125494128445, 52.98820624208315, 50.80355303217339, 48.59562865864641, 46.326889187998496, 43.91258059094114, 41.345474361966836, 38.64850137578563, 35.887369330690284, 33.119587233009376, 30.324421219897097, 27.425581956331087, 24.398405619588885, 21.203755613378686, 17.903166343759185, 14.593556931275122, 11.300257105081934, 7.97720774518044, 4.555667555406586, 1.1840081422859174])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.257838208064846) // Theoretical value: 6.272912834316466, error: -0.24%
    testCurvePeak(curveMetrics, 9.264825071746694) // Theoretical value: 9.328511855350165, error: -0.68%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [0.9933845249726453, 1.2718875447923046, 1.603948028714897, 1.9826552908812263, 2.372771436468688, 2.769638392850715, 3.1709473381755844, 3.577237352875331, 3.976593761969734, 4.364651592924374, 4.741021903515717, 5.10468063532684, 5.454386350015024, 5.786933387470284, 6.098717540472817, 6.395051672694017, 6.680859256309732, 6.950457034530334, 7.20319643219602, 7.437607560126315, 7.652569180752714, 7.853026511331748, 8.042009423483913, 8.215945526457965, 8.372752046677125, 8.5126348665208, 8.639178773753098, 8.752653151638848, 8.853291653748315, 8.943038616160813, 9.017473373034672, 9.077769204615981, 9.134887277899132, 9.188281926625757, 9.23335577173741, 9.258162962605914, 9.264825071746694, 9.254999037336468, 9.243231511134134, 9.23714683278989, 9.220495007932655, 9.181537755327282, 9.121190802761738, 9.042465589214675, 8.962434296054093, 8.885519656617207, 8.800172068409422, 8.698765800172074, 8.578109795216152, 8.43915772199775, 8.293542598428292, 8.149115396395617, 7.99882535710526, 7.838967384823161, 7.659852416032543, 7.463791646550794, 7.257137673248117, 7.050868588392515, 6.841826593144073, 6.626882959332063, 6.397312958571385, 6.151996270660757, 5.892290526580702, 5.624638792696592, 5.355836586056972, 5.084233069641624, 4.802133415041981, 4.506592904582458, 4.192781195336378, 3.8667665118454337, 3.539159983538864, 3.2129923422405855, 2.8834877886281536, 2.5434206160932873, 2.206580010951169, 1.8788446863695345, 1.574316222019942, 1.2936772762963398, 1.0317329886655529, 0.7937436348805667])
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
    testCurveAverage(curveMetrics, 113.5300725799969) // Theoretical value: 113.5225495386313, error: 0.0066%
    testCurvePeak(curveMetrics, 131.23982817269422) // Theoretical value: 131.16432426900144, error: 0.058%
    testCurvePeakPosition(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurve(curveMetrics, [131.23982817269422, 131.023213683669, 130.84907582788293, 130.7268694062001, 130.6170432748795, 130.4488687883183, 130.21920526605464, 129.9984705626107, 129.83384274409636, 129.72290224875087, 129.61656989376905, 129.45436997432893, 129.23458682903356, 129.02062241840702, 128.85831560306895, 128.74600041540685, 128.63768056887602, 128.47749943583173, 128.26288390669342, 128.05357728015557, 127.89225245911199, 127.77717691734726, 127.66677017736608, 127.50778074533565, 127.29809990370454, 127.09355991761556, 126.93422932768004, 126.81837627864718, 126.70693573309411, 126.54960098133043, 126.34406026499202, 126.14340121557997, 125.98269524989219, 125.86562038093145, 125.7525401639387, 125.59636900333027, 125.39464546538869, 125.19771681057158, 125.03834065679234, 124.92009648893051, 124.8054297457199, 124.65041275718337, 124.45262095685624, 124.2593083612635, 124.10121131980144, 123.98178240811077, 123.86550694043223, 123.71155833794445, 123.51758608771749, 123.32774821681599, 123.17085489558156, 123.05023545679309, 122.9324434106932, 122.77953249193736, 122.58956794429031, 122.40318560934753, 122.2474656318197, 122.12564573556763, 122.00625540526448, 121.8542810120816, 121.66823406489117, 121.4852445468645, 121.33070012009196, 121.20773013758628, 121.08689488824616, 120.93589958925031, 120.75373526700002, 120.5741138394646, 120.42076422035622, 120.29672998891515, 120.17443097266182, 120.02448724696995, 119.84584513428835, 119.66955657804324, 119.51743571624918, 119.39240048602147, 119.26875410133069, 119.11995402672919, 118.94487405661758, 118.77196843506714, 118.62116019627946, 118.49515206676588, 118.37030819356039, 118.22252780727449, 118.05056475625103, 117.88105490846259, 117.73162881332372, 117.60472375606093, 117.47881340467647, 117.3321038764992, 117.16320125536134, 116.9970507538337, 116.8489893631507, 116.7207280675954, 116.59377022142803, 116.44816482846385, 116.28232742401569, 116.1195256116187, 115.97269010922291, 115.84375119680467, 115.71583420016088, 115.57142742310589, 115.40867313751524, 115.24927691442775, 115.1037707123246, 114.973459155087, 114.84441029118155, 114.70110044469695, 114.54159363605218, 114.38526332093191, 114.24079415085285, 114.10992830962485, 113.98012310209968, 113.83790600130435, 113.68159942128526, 113.52806155216162, 113.38460829954106, 113.252343025085, 113.12120470474473, 112.98003270666527, 112.82704808300491, 112.67658454049818, 112.53385302431597, 112.40055665083221, 112.2686101854797, 112.12857345322512, 111.97941170160232, 111.83162932202367, 111.69012146158546, 111.55568427873328, 111.42229456081868, 111.28327958612152, 111.13736320316896, 110.99249710959373, 110.85235428540084, 110.7174250743951, 110.58306339337248, 110.44534619203915, 110.30299107850429, 110.16193448175976, 110.02310733349292, 109.88699236691211, 109.7515441727114, 109.61451112021041, 109.4747397991021, 109.33583684432308, 109.1983824190578, 109.06165286419944, 108.92498265346512, 108.78809404548869, 108.65007795466491, 108.51295948128721, 108.37662580032001, 108.24068920887031, 108.10528686738071, 107.96986007166225, 107.83461308985392, 107.69990232760016, 107.56425223297666, 107.42798408220983, 107.29213962951341, 107.15686984087587, 107.02346738872326, 106.89090647274679, 106.75638352047365, 106.6204494077746, 106.48510322893712, 106.35167423658402, 106.22075500464375, 106.09055952738856, 105.9568714720345, 105.82080859374283, 105.68439352225707, 105.55229144017481, 105.42416411333737, 105.29652859243588, 105.16382742890299, 105.02630539063342, 104.88847178135767, 104.7571505519994, 104.63109009995091, 104.50578438382479, 104.37455750054755, 104.23729494791235, 104.09845051550603, 103.96851600107256, 103.84542294980314, 103.72259791972722, 103.59279803983854, 103.45483599809124, 103.31506564067385, 103.18617321301386, 103.06505312600031, 102.94484111613448, 102.81601753989128, 102.6774710471088, 102.53716986877916, 102.4095354796614, 102.29105643576347, 102.1735394838967, 102.04524386530197, 101.90618907562106, 101.76530419236994, 101.63905894492896, 101.52303897655904, 101.40798439958095, 101.2799185834615, 101.14025156675261, 100.99876195176755, 100.87363092404853, 100.76024996183106, 100.64782417319068, 100.52027308117916, 100.38007512144291, 100.2383362051646, 100.11430459234764, 100.0033765252112, 99.89313392440759, 99.76618446442419, 99.62535617611768, 99.48338576271559, 99.36020947665055, 99.25176714541601, 99.14368864900504, 99.0176941899081, 98.87637749647774, 98.73425612562166, 98.61045845358292, 98.50395444021309, 98.39064476772455, 98.25958730707686, 98.11439685053908, 97.9683082425929, 97.83170183543085, 97.7059446157837, 97.59040318839263, 97.48308964874064])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurveAverage(curveMetrics, undefined) // Theoretical value: undefined
    testCurvePeak(curveMetrics, undefined) // Theoretical value: undefined
    testCurvePeakPosition(curveMetrics, undefined) // Theoretical value: undefined
    testCurve(curveMetrics, [])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 237) // Theoretical value: 0
    testCurveAverage(curveMetrics, 0.03076190411523807) // Theoretical value: undefined
    testCurvePeak(curveMetrics, 0.7592754568212959) // Theoretical value: undefined
    testCurvePeakPosition(curveMetrics, 1) // Theoretical value: undefined
    testCurve(curveMetrics, [0.48273324139886076, 0.34901896126655996, 0.2550900868849342, 0.1772939764884769, 0.12469970108622608, 0.061925860290017676, 0.020805546738270397, 0.01729270323976584, 0.03147185055199686, 0.05306916602992584, 0.05143066988845413, 0.030059835288276826, 0.009280269180580891, 0.013424996130010802, 0.029926363481439955, 0.051552117547345455, 0.049729828418604294, 0.03066693522173236, 0.012464666674940394, 0.01571468350413463, 0.040872969336001486, 0.057995523881660294, 0.05638207273289719, 0.037646199105336065, 0.02170686202903971, 0.024669369135343677, 0.04805508659515523, 0.06324588015801558, 0.06133715025320896, 0.04297150230788982, 0.026907721383299554, 0.02863620977064807, 0.044752520492536974, 0.05913271580684021, 0.05753430417645711, 0.040351407322769095, 0.025090273563654897, 0.026690795010708257, 0.041728687152417177, 0.05530070993442804, 0.05397492375602542, 0.0379093847995422, 0.02292403924185238, 0.024055560119601527, 0.0379554472051673, 0.05066524993555155, 0.04954538303587919, 0.03453249240296974, 0.019873213672125578, 0.020566903527027947, 0.03341974601716702, 0.045372476203002776, 0.04438359596095953, 0.030464480784888615, 0.01660577124525564, 0.01696424127444396, 0.028787481920695912, 0.03999651242965463, 0.03936032238827525, 0.026546110111298482, 0.01351680334842964, 0.013607716896506306, 0.024487613750570514, 0.0350191446288457, 0.03491201646154751, 0.023159644042001437, 0.01091449404765843, 0.010719253404350981, 0.02065184942788223, 0.03048798550442755, 0.030569107857588262, 0.01982882703163713, 0.00905906336796991, 0.008706063216132431, 0.01783564720585029, 0.027206462850919655, 0.027543722924590508, 0.017847753866424343, 0.008548804151825129, 0.008035064915755896, 0.016340041575901187, 0.025451709397807498, 0.02604833179990984, 0.017648265476557068, 0.009106609054513548, 0.008513171195186686, 0.016071308757610092, 0.024856484118173983, 0.02570796341937731, 0.018411055665317422, 0.010500515027511703, 0.00972521402098625, 0.016440071643061493, 0.025081181997005153, 0.026197551156033505, 0.01926496184148152, 0.011976506999026526, 0.011027801312281316, 0.017245661008702617, 0.024735649786829628, 0.025943663148676466, 0.01930044267685438, 0.012279623723427724, 0.01050954651792635, 0.015570207670585923, 0.021770411369384846, 0.023086470957350835, 0.017149923997358263, 0.009686115713652521, 0.007360952960784539, 0.011336263282469394, 0.01675111440172783, 0.01755025948889788, 0.012348338985838092, 0.004646870168444783, 0.0030198516958261923, 0.006460102910340826, 0.011630298662691052, 0.013155266098637153, 0.009320285682808516, 0.003176868586477477, 0.0018759690664142958, 0.005498134911396502, 0.011572772992951563, 0.01445380503288285, 0.01171380831729918, 0.006140162740106314, 0.003490977095795378, 0.006283954820675897, 0.011859480085233631, 0.015313078572774419, 0.013220007543721879, 0.007761901017250938, 0.005009723887475781, 0.005614875585396861, 0.00974711085895641, 0.013253105720097969, 0.011461284130374283, 0.0065759871045913965, 0.003567933490205899, 0.0027126471210581204, 0.005302755725370201, 0.007329350622599984, 0.006254286084095506, 0.002316252034227251, 0, 0, 0.0002980088282691362, 0.0018437101977217818, 0.0028064568547894186, 0.00187925123477517, 0.0014196512475372902, 0.0019278960951849555, 0.0022469642415761104, 0.002692453602995748, 0.003492282569976579, 0.0032280840924225895, 0.0027912507978553602, 0.004085183713971707, 0.005305807965612086, 0.006241785595062943, 0.006854974484677534, 0.005511295053143517, 0.003745774844539751, 0.004879959071258488, 0.008877602604860702, 0.012829192358704278, 0.013363373222680996, 0.011464203508779303, 0.008613891582030853, 0.0073414751400808775, 0.008977492857055624, 0.012905932911984497, 0.012657459038146301, 0.010445738471190236, 0.007264956582587301, 0.004522497344710663, 0.004594073046449321, 0.008135728173009227, 0.009394711710111192, 0.00812557704362682, 0.005086238597693082, 0.0023190265464372306, 0.003542407560646277, 0.006972217275846626, 0.009286842968104558, 0.00828142091637174, 0.004929414539281973, 0.0020037988179733013, 0.0026817743811329287, 0.006215677157000332, 0.008406392831670662, 0.007250668284413342, 0.0035938863673492527, 0.0012545320410435323, 0.0016899054543491054, 0.005740420796068291, 0.008354949674774126, 0.007875342967500254, 0.0035986100612253047, 0.0012652573487710317, 0.0013741644765035144, 0.005183611601182303, 0.008243173392155967, 0.007985678582634215, 0.0038668294903674294, 0.0010311405438054866, 0.0010891878618353168, 0.004693705060931697, 0.008738760896496833, 0.008672110507215613, 0.005044347858588649, 0.0013883177806313096, 0.0014537983273603672, 0.005121361800819679, 0.009990767945350587, 0.010157498691223843, 0.006371589350463003, 0.0016593616281983525, 0.0015487516503867038, 0.005562238154744659, 0.01087292884410651, 0.011668804577389169, 0.0077780826061222275, 0.0024595943699601275, 0.0018879694965132643, 0.006168971830427861, 0.014900297068785928, 0.018393914152670554, 0.030906536471967172, 0.04676937517623814, 0.0753466728673795, 0.12706193878926064, 0.2256558922303099, 0.37213772257820543, 0.5530451482493172, 0.7592754568212959])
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
    testCurveAverage(curveMetrics, 116.54392534418889) // Theoretical value: 116.5297625875102, error: 0.012%
    testCurvePeak(curveMetrics, 131.98836202215378) // Theoretical value: 131.9138794662544, error: 0.056%
    testCurvePeakPosition(curveMetrics, 0.9240506329113924) // Theoretical value: 0.9113924050632911, error: 1.39%
    testCurve(curveMetrics, [97.49340790195474, 97.39357545065049, 97.32823430567852, 97.3093180203692, 97.33178222456911, 97.38033885250277, 97.46360228184042, 97.58759060540532, 97.77293234733241, 98.00740961765675, 98.2744727521607, 98.57485732264817, 98.91025634335725, 99.27812640412614, 99.68218492659088, 100.12936270301532, 100.60890583367643, 101.11938478214728, 101.65884468397576, 102.23176666734412, 102.83140428252835, 103.44472089339769, 104.0829415611118, 104.75571876281168, 105.46866671246306, 106.22158039073338, 107.01315122870301, 107.84197118844224, 108.6923488355236, 109.55700428816203, 110.44358770101906, 111.34236381587345, 112.24980545145797, 113.15805184579563, 114.08197974632674, 115.02279285963596, 115.97563364458074, 116.92417692796141, 117.84987102967148, 118.7469676087187, 119.60212312831413, 120.41778212347424, 121.20263717705325, 121.93949271528663, 122.62518444189686, 123.27111225441581, 123.89145778868556, 124.50571254967412, 125.11654877030202, 125.7136787444914, 126.27848318854939, 126.80289752412097, 127.3136859253949, 127.81576877785773, 128.29983385499196, 128.74982354614747, 129.13302930488658, 129.46007235083172, 129.75299921796878, 130.0336602364416, 130.30324558635795, 130.56083161902018, 130.78389958928273, 130.97137090693576, 131.15873968635, 131.35139946881895, 131.53900891763024, 131.70891516223693, 131.82288397087817, 131.88722858501598, 131.9301912105422, 131.96207777557703, 131.98541862134687, 131.98836202215378, 131.9476195960785, 131.87391003402536, 131.79281246886887, 131.69981674298614, 131.59896928125315, 131.48024986704996])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 70) // Theoretical value: 70, error: 0%
    testCurveAverage(curveMetrics, 53.791280031948716) // Theoretical value: 54.120747544999226, error: -0.61%
    testCurvePeak(curveMetrics, 97.69814884498106) // Theoretical value: 107.7679295288802, error: -9.34%
    testCurvePeakPosition(curveMetrics, 0.463768115942029) // Theoretical value: 0.463768115942029, error: 0%
    testCurve(curveMetrics, [1.9153469738086077, 5.03938282151535, 8.330414299183941, 11.793911467159992, 15.297949375335895, 18.993871576446395, 22.81259372474765, 26.56788158984534, 30.277878067204153, 33.8857510120088, 37.48366888007288, 40.91128247787906, 44.317389905851016, 47.64162887735588, 50.83679395054225, 53.9413979580136, 57.033935514481, 60.27086158565545, 63.70702247235406, 67.23580925049534, 70.68850954872804, 74.06184915920086, 77.18274613620282, 80.18845435136794, 83.02086942983702, 85.7688738649966, 88.50984484864976, 91.06754352345085, 93.37913211055904, 95.25269125482615, 96.60447053476386, 97.3766536276065, 97.69814884498106, 97.48322067886569, 96.82952890501251, 95.79013148427025, 94.43164860359082, 92.58033196329696, 90.16256539521999, 87.27640566889478, 84.24632624609804, 81.36990633411114, 78.65668293382151, 76.27706816096315, 73.87713582684034, 71.38276007182317, 68.70302193385363, 65.82051413897186, 63.04368991823625, 60.042651466139866, 56.73495389372625, 53.419360069464474, 49.876099184898614, 46.40900793894153, 43.09783871707169, 39.793508328284, 36.75704644361679, 33.95874293899229, 31.310122735976073, 28.95184320796502, 26.375220268352557, 23.75788264241283, 21.24612014413346, 18.514750930391063, 15.636190395639494, 12.583576923198127, 9.511003261341521, 6.497881269653075, 3.470532329967549, 0.41977186724693344])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.261777919735815) // Theoretical value: 6.280222863144983, error: -0.29%
    testCurvePeak(curveMetrics, 11.371578453135823) // Theoretical value: 12.37638836469647, error: -8.12%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.4430379746835443, error: 2.86%
    testCurve(curveMetrics, [0.6528540583356628, 0.8203254415852124, 1.0536562934885982, 1.3276429458754833, 1.6408834556422598, 1.9714498791247856, 2.320092106936272, 2.6737474304804087, 3.0480528213796143, 3.4358138119013573, 3.818006405993956, 4.196470367523551, 4.5655641789896535, 4.9344617736299865, 5.28720969832734, 5.638879660842794, 5.983183681553699, 6.3153729851587554, 6.639266393030627, 6.962842377420555, 7.301609429402932, 7.660745623596414, 8.029865738331527, 8.39233569044744, 8.747986524286668, 9.07950812594393, 9.400627668868427, 9.705514498636841, 10.002678750386867, 10.29968771786048, 10.579111481635337, 10.83441390036072, 11.04629674193028, 11.206168830096278, 11.308650436328525, 11.366688928676343, 11.371578453135823, 11.332645007769287, 11.254672177498314, 11.144149645764081, 10.983283828062676, 10.764750554527307, 10.498594882842944, 10.216776099339437, 9.948963329824283, 9.69642311659587, 9.476616738133131, 9.254686955179244, 9.023291290697284, 8.773016950239471, 8.501551428261951, 8.239512398552357, 7.954679276038268, 7.638945201690753, 7.321926535325995, 6.981121895046009, 6.645920803824785, 6.32461793839438, 6.002963110657353, 5.7077598217968495, 5.436068818342775, 5.179002663155952, 4.949932286063937, 4.697898975525709, 4.441795330373313, 4.19643491526001, 3.928941387095771, 3.646162998926047, 3.3441993273281745, 3.0386702296026065, 2.7384163832231376, 2.4363881746664413, 2.131746098853775, 1.8341752783998488, 1.5335447359771428, 1.2606492073391649, 1.0199836321686997, 0.8003417123461711, 0.6015931749906755, 0.4201749560184058])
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
    testCurveAverage(curveMetrics, 116.37038699660533) // Theoretical value: 116.35273976235646, error: 0.015%
    testCurvePeak(curveMetrics, 131.80119756159658) // Theoretical value: 131.73077482640673, error: 0.053%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.49413300110281, 97.42332068103036, 97.39993444113891, 97.43090746115212, 97.5152370272841, 97.6418418295676, 97.81333256038842, 98.03678783433865, 98.3254865096444, 98.66247962418791, 99.03589710896284, 99.44360731595992, 99.88408994767136, 100.35546461687318, 100.86028950181856, 101.39496134592554, 101.95474116595574, 102.53743595156459, 103.13890305982619, 103.75548575437517, 104.39249445763954, 105.031599737688, 105.68189057374144, 106.34153516449317, 107.01813184025804, 107.71971333860989, 108.4428055989431, 109.17667255887284, 109.91463387404559, 110.64137877355017, 111.36827534744555, 112.08321027194211, 112.7881897225443, 113.47618205811727, 114.16669701423666, 114.86200441270796, 115.56987713446586, 116.28436168752239, 116.9912227961654, 117.68702007402078, 118.36101914188703, 119.02484392996894, 119.68447739663253, 120.32524407507276, 120.93612863810131, 121.5241105555013, 122.10047706280784, 122.68861867760296, 123.28844209500659, 123.88708517366183, 124.4671667527873, 125.02069705251319, 125.56310316861368, 126.11119607020584, 126.64775105524183, 127.15705257317939, 127.60643657055613, 128.00731206896285, 128.37415089997774, 128.73221330672214, 129.08104681520865, 129.4175273584904, 129.72453352711207, 129.99912112290312, 130.27589993511893, 130.55372512546552, 130.8272164601904, 131.0796557825699, 131.27719574723864, 131.42313082005228, 131.5435736522741, 131.64650980075334, 131.73144134374112, 131.7902952431524, 131.80119756159658, 131.77165624286994, 131.727173336934, 131.65982029879962, 131.57780697831868, 131.4726731348573])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.22854356400327) // Theoretical value: 51.50207425225561, error: -2.47%
    testCurvePeak(curveMetrics, 75.88713217806287) // Theoretical value: 77.28766178403413, error: -1.81%
    testCurvePeakPosition(curveMetrics, 0.4520547945205479) // Theoretical value: 0.4583333333333333, error: -1.37%
    testCurve(curveMetrics, [0.4782009672414378, 3.5619902525079508, 7.144472982167714, 11.098892194441792, 15.180467260621516, 19.349096498977218, 23.48143804724633, 27.591424617959902, 31.59472712820253, 35.475057528670426, 39.20533796627404, 42.7509083865927, 46.119828438781354, 49.14273073040067, 51.927238041854736, 54.46373577956289, 56.768090342017345, 58.85470993876889, 60.86941259377953, 62.86248220654382, 64.85850030832053, 66.71200093028541, 68.45804018558216, 70.00574605916213, 71.19827323379602, 72.20705300048901, 73.03283248330222, 73.71377097324174, 74.42430289596324, 74.9879533082518, 75.37459951647034, 75.67720688886509, 75.8472872685252, 75.88713217806287, 75.74355901558155, 75.4577831645161, 75.2377157155927, 75.01814106917615, 74.75866581995885, 74.53382823186134, 73.85753783496166, 72.95762755818839, 71.97910227288477, 71.11236170936996, 70.34047570525372, 69.86667755920567, 69.30531645621157, 68.53969969985187, 67.47603700046893, 66.14846904304052, 64.76341184621013, 62.9091687841829, 60.77468883289101, 58.47889332301731, 55.89170850726917, 53.260412022215874, 50.640805502046256, 47.887163299009785, 45.331523225939335, 42.98788177307909, 40.67211335861708, 38.47937939274644, 36.10133414755337, 33.55374680409927, 31.065623710655288, 28.25230655602194, 25.18666335022645, 21.815031427917564, 18.359191284352825, 14.851721728949894, 11.263665271224466, 7.571848991737159, 3.913146280651353, 0.26285532657553046])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.234782905496756) // Theoretical value: 6.272912834316466, error: -0.61%
    testCurvePeak(curveMetrics, 9.164600414927232) // Theoretical value: 9.328511855350165, error: -1.76%
    testCurvePeakPosition(curveMetrics, 0.4430379746835443) // Theoretical value: 0.45569620253164556, error: -2.78%
    testCurve(curveMetrics, [0.9466109971624959, 1.1864477544928935, 1.494588500711057, 1.8539189224763037, 2.2517284002253906, 2.6632580228616667, 3.0845587298330766, 3.5034560315449195, 3.9216661815081966, 4.330360159572278, 4.727637187326785, 5.110745702888618, 5.476189865081334, 5.8247415598791665, 6.139519495478466, 6.431221209397431, 6.698779843827373, 6.943739790975596, 7.167450410799905, 7.384425185236273, 7.599837241817827, 7.81569462880598, 8.017667610746567, 8.20922380389582, 8.381466447326112, 8.518911172057718, 8.638640478543403, 8.740459117836302, 8.828016354951378, 8.918368795786947, 8.994149166142636, 9.052016505820768, 9.101324779980963, 9.137023828211118, 9.159868964556441, 9.164600414927232, 9.155561753696112, 9.153405182233934, 9.151206430496698, 9.144821097411679, 9.14140008163821, 9.09260707517526, 9.021415088004419, 8.9419134330898, 8.872832796989114, 8.81266882011487, 8.782086100903431, 8.743164620878137, 8.684225665881465, 8.595503549132108, 8.47989616791633, 8.357818354412201, 8.188513413586987, 7.991399405225229, 7.7778591827088555, 7.534388434686384, 7.284729510439067, 7.034799146920158, 6.770441912032683, 6.525665903017427, 6.301855893904612, 6.080481593536793, 5.870532752393449, 5.641045621087089, 5.394673903183635, 5.154305711273735, 4.881268078588212, 4.582328441724153, 4.2510451456639125, 3.9097144892016695, 3.5624162246466256, 3.2065017111707608, 2.839634305583473, 2.475258662679225, 2.1102092751657966, 1.7593379698963978, 1.4440038793213754, 1.1472477090029187, 0.8789698095743179, 0.6351648728655097])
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
    testCurveAverage(curveMetrics, 116.23993706555086) // Theoretical value: 116.2211317670387, error: 0.016%
    testCurvePeak(curveMetrics, 131.62158683435334) // Theoretical value: 131.57781622570928, error: 0.033%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.5031323211483, 97.4472004895515, 97.44480053019635, 97.50333548851779, 97.62356047264825, 97.79985625324406, 98.02817834613053, 98.31830756208652, 98.67711185172521, 99.08702086721621, 99.53646744501026, 100.021493494798, 100.54271204977584, 101.09576235530096, 101.6803926371166, 102.2877935657894, 102.91708676032164, 103.56850447371005, 104.23371017792323, 104.90926342819006, 105.60371933939342, 106.29307316514428, 106.98341366645172, 107.6749291665343, 108.37363264193863, 109.08835154996785, 109.81778794252108, 110.54815984498356, 111.27047212247322, 111.97787940044054, 112.6717782314741, 113.34020531031916, 113.98803872762039, 114.6089298796528, 115.22073086196957, 115.82296921170092, 116.41983134410611, 117.01182525731627, 117.58546972538193, 118.13232565627095, 118.64198506435764, 119.12877174325712, 119.59598463455802, 120.02483479960046, 120.41468551956189, 120.77513946238435, 121.12479026283711, 121.4872431342477, 121.87131060754422, 122.2685072369618, 122.66783287356697, 123.07626597847911, 123.51312570724207, 123.98628298634901, 124.49065594460745, 124.99296279311608, 125.46424973393755, 125.91189228653894, 126.34248814311923, 126.77635757116764, 127.2121031256753, 127.64247352950036, 128.04380096972932, 128.42755143117182, 128.82388482634315, 129.22378694036738, 129.62481036327804, 130.00197130087648, 130.32585168390895, 130.60250450329457, 130.84979392633582, 131.07059603628397, 131.27043946132068, 131.4328474364239, 131.54008098438632, 131.59694163271786, 131.62158683435334, 131.61087475817425, 131.56919630353008, 131.4892890969009])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.34113972881988) // Theoretical value: 49.84393337387397, error: -3.01%
    testCurvePeak(curveMetrics, 72.94323324738407) // Theoretical value: 73.8347843312229, error: -1.21%
    testCurvePeakPosition(curveMetrics, 0.3333333333333333) // Theoretical value: 0.32432432432432434, error: 2.78%
    testCurve(curveMetrics, [2.619257055797855, 6.245808559038697, 10.454697894942154, 15.048249309654064, 19.756624960010154, 24.515917681152256, 29.221838517095367, 33.7262994591544, 38.05919263877831, 42.21092221813509, 46.16129588296913, 49.87588103167696, 53.31008579196782, 56.28033789766383, 58.90013688032893, 61.21660337410323, 63.250230306713576, 65.01326928471107, 66.61852210446241, 68.11844542219255, 69.51222619340702, 70.70045012908047, 71.70948725492401, 72.47680128773922, 72.85667343186465, 72.94323324738407, 72.78286366057272, 72.43966825449851, 71.96559280714354, 71.28892308011278, 70.44719818547208, 69.4993014915968, 68.3312480754521, 66.9039257936522, 65.24326727622243, 63.40555394112058, 61.56529277480573, 59.777508277471235, 57.92826593894185, 56.09125880471028, 54.05767675517223, 51.881380278296746, 49.899269128256584, 48.35322416792115, 47.31500809477523, 47.01913441852055, 47.12987124997832, 47.53851695985858, 48.253804773502, 49.23955853251492, 50.451033342561395, 51.414832897641624, 52.25887109563675, 52.9121945659934, 53.18820515116018, 53.280743743047964, 53.167699977175516, 52.729321265003335, 52.200000719005885, 51.545511210481514, 50.57398377184795, 49.40056860655922, 47.94197421752347, 46.20755375757437, 44.2449750769848, 41.90887593401056, 39.106431282769215, 35.78269992454243, 32.14941292899518, 28.21466718289507, 24.061157653122024, 19.607228347912862, 15.064785277287259, 10.352798456711538, 5.66981673333036, 1.331475735020979])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.2092812449331465) // Theoretical value: 6.269968990381786, error: -0.97%
    testCurvePeak(curveMetrics, 8.75158543300917) // Theoretical value: 8.85566398113113, error: -1.18%
    testCurvePeakPosition(curveMetrics, 0.34177215189873417) // Theoretical value: 0.34177215189873417, error: 0%
    testCurve(curveMetrics, [1.1138681874545933, 1.4013242810579183, 1.7642859772140445, 2.1869646990060367, 2.649593356716026, 3.125034666109644, 3.6068035108517957, 4.084699820107708, 4.544075481650203, 4.987522696620283, 5.413819749963842, 5.820863196262246, 6.205233540680824, 6.56237494244064, 6.873918346683631, 7.151022146800395, 7.398391384228763, 7.618093087993634, 7.811155530860894, 7.9887901772294, 8.156469717474618, 8.31350997911454, 8.450113339129908, 8.568924792379995, 8.663841381049705, 8.720511295938103, 8.748330946859438, 8.75158543300917, 8.736451870561202, 8.70794192986173, 8.658907178283384, 8.592773203463704, 8.515555379332074, 8.415659640087732, 8.289652281354625, 8.1401120275766, 7.9727854342984745, 7.805152602515728, 7.642339067728186, 7.472693216986628, 7.303284907607454, 7.113607971407079, 6.909140486220574, 6.72305843898599, 6.579543867854376, 6.48604751544209, 6.466576852519733, 6.488210358699912, 6.540328004554797, 6.623561034343251, 6.733968213558504, 6.867277247847659, 6.976676290139197, 7.07521258762525, 7.1556442817911, 7.198306030241039, 7.2217289080801015, 7.22391194469052, 7.193060272747994, 7.153249375952356, 7.1010114896638505, 7.016919049027949, 6.911769774551702, 6.777571076575333, 6.6161864083037605, 6.432111429821191, 6.21072029366487, 5.941942214019096, 5.619351156217766, 5.264318640983158, 4.878206543503117, 4.469377845361224, 4.02982868972814, 3.5802482522871113, 3.1119611909182954, 2.6449895815456888, 2.211499838112383, 1.7973247446402711, 1.4110604640586122, 1.0525608244211129])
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
    testCurveAverage(curveMetrics, 116.1951844613) // Theoretical value: 116.175936813199, error: 0.017%
    testCurvePeak(curveMetrics, 131.70841459566174) // Theoretical value: 131.6560112556578, error: 0.040%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9493670886075949, error: -1.33%
    testCurve(curveMetrics, [97.49810404784203, 97.48119164305446, 97.53148147597307, 97.65550100844479, 97.8515602461712, 98.109563846588, 98.43248736227079, 98.82606464463248, 99.27608628943247, 99.77005779448905, 100.29789069739542, 100.85354575445137, 101.4288956966268, 102.02197077190323, 102.62482358685514, 103.23413113226962, 103.84493716057659, 104.45599005077258, 105.06023670967619, 105.65114658305265, 106.22206269057847, 106.76565954259411, 107.27498715128945, 107.75843414669743, 108.22198621167888, 108.67986027601665, 109.13225873083007, 109.59095148799531, 110.0542979158339, 110.52404523555629, 111.00296238879031, 111.49813819938709, 112.00817250931357, 112.53233828299523, 113.07636853614935, 113.64745625942084, 114.25179391163857, 114.88120666682107, 115.51871909938632, 116.1583537458605, 116.78754556713034, 117.41829831218291, 118.05271114610616, 118.68019112860486, 119.29328688494132, 119.89469468160019, 120.48998021456867, 121.10148033852533, 121.73254758438003, 122.37237093153772, 122.99779066059875, 123.59966917930069, 124.19172742932227, 124.79213448395058, 125.38483960734982, 125.95275168352265, 126.46712866637387, 126.93679094498208, 127.37322218245384, 127.80070391583001, 128.21517162094915, 128.61910337218092, 128.99239180964452, 129.33527691651403, 129.67711298958974, 130.01808088217481, 130.3510368912282, 130.66025925148384, 130.91390701969175, 131.1159076187099, 131.28907250920577, 131.43947829291415, 131.5665411778104, 131.66255469974533, 131.70841459566174, 131.70576429378357, 131.6810223288852, 131.62875604135786, 131.55562529037223, 131.45369426752598])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 75, error: 0%
    testCurveAverage(curveMetrics, 49.012656207500534) // Theoretical value: 49.9324676067311, error: -1.84%
    testCurvePeak(curveMetrics, 70.85441382726724) // Theoretical value: 71.76142805053536, error: -1.26%
    testCurvePeakPosition(curveMetrics, 0.6486486486486487) // Theoretical value: 0.581081081081081, error: 11.63%
    testCurve(curveMetrics, [3.2276973772265394, 6.8296131277687175, 11.142921989578241, 15.974591627251186, 21.05929755428496, 26.197876265861247, 31.174626542165598, 35.82867217588709, 40.009571686449476, 43.684090583661536, 47.0001903838271, 49.877240888817425, 52.35346173167387, 54.334124472651354, 55.73800889057209, 56.57287281115629, 56.95385756566594, 56.76623609723844, 56.23635960454571, 55.50894656785637, 54.693919687726435, 53.8185710051192, 52.96073214715487, 52.182928989058865, 51.49036516071709, 50.94587112362537, 50.66355172994698, 50.68995565742111, 51.058421291529875, 52.016672924965626, 53.372527121054574, 54.92578065633666, 56.57439979387369, 58.36570778136628, 60.08385262748293, 61.74383080196028, 63.20248779037482, 64.53353814137651, 65.77021240549959, 67.00774961727288, 68.24083436641776, 68.96188464751796, 69.26164160147191, 69.4840116176327, 69.76527992917714, 70.03505360106618, 70.49890858694083, 70.77343994076722, 70.85441382726724, 70.63229606491281, 70.04783848108329, 69.25330896396831, 67.93152200774021, 66.30132811643095, 64.48022933299258, 62.29857748322568, 60.003044473308904, 57.7027057831068, 55.18395433416905, 52.7899708057384, 50.54300231118378, 48.25281962456777, 46.032405775774585, 43.60065687045733, 40.94112958731567, 38.25231307318103, 35.217558272529494, 31.900675324138874, 28.300787942708407, 24.471089659521986, 20.544309787749263, 16.508577638829458, 12.2813359315148, 8.116474802624765, 3.9145005975051914])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.192082836715334) // Theoretical value: 6.262577660549046, error: -1.13%
    testCurvePeak(curveMetrics, 8.870198625956725) // Theoretical value: 8.904776297068125, error: -0.39%
    testCurvePeakPosition(curveMetrics, 0.6075949367088608) // Theoretical value: 0.569620253164557, error: 6.67%
    testCurve(curveMetrics, [1.4634223832232156, 1.8235785719497146, 2.256517259918116, 2.7430712735645337, 3.256648537518018, 3.7770853090721466, 4.282871668910708, 4.758054946120389, 5.187257493789874, 5.566871723575362, 5.911481432720503, 6.212882267612395, 6.474713356372503, 6.687452323645615, 6.842780904619043, 6.941397594600242, 6.994707385866127, 6.9911953915244265, 6.953341687836514, 6.895464093450844, 6.828390540582642, 6.75465709542883, 6.681865133693811, 6.616477799598657, 6.559162383177602, 6.5165722518788245, 6.500132729382721, 6.514811006973583, 6.563903014997618, 6.6722538379066325, 6.820701819228196, 6.989399402441195, 7.168101178381479, 7.36153002955607, 7.548240032350933, 7.729936232563073, 7.892469724563309, 8.04300847181825, 8.184419697560319, 8.326073956596115, 8.467088064847932, 8.556986475975478, 8.60491254162112, 8.644991327259838, 8.690648581460103, 8.734909181804504, 8.798507111684511, 8.84370984540309, 8.870198625956725, 8.866700547245625, 8.826605397784611, 8.764877731798192, 8.650165891156368, 8.50491657341922, 8.340412464683997, 8.139151990618753, 7.924944681077361, 7.708957785130403, 7.470145037844924, 7.243592837791354, 7.031400334524692, 6.8145981689180255, 6.603870548497549, 6.371078186948859, 6.115480779393232, 5.856952472868215, 5.563573065963146, 5.241235155896062, 4.888845530765872, 4.511842261875903, 4.124222520091211, 3.7249860771848846, 3.3058480577149654, 2.8919772859794834, 2.472808570436098, 2.0673066877480832, 1.6975379677026385, 1.3515525629679082, 1.0362728979399924, 0.7499131646756823])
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
    testCurveAverage(curveMetrics, 115.97251983945164) // Theoretical value: 115.95126256624819, error: 0.018%
    testCurvePeak(curveMetrics, 131.56459725392926) // Theoretical value: 131.523677276151, error: 0.031%
    testCurvePeakPosition(curveMetrics, 0.9746835443037974) // Theoretical value: 0.9746835443037974, error: 0%
    testCurve(curveMetrics, [97.49827297714967, 97.5098130657385, 97.60267964599171, 97.78057783765122, 98.05026335217738, 98.40369891403546, 98.84309078455254, 99.36794356054713, 99.9620236652483, 100.6028948078685, 101.28801541598983, 102.00743490597898, 102.75748824455417, 103.52960127552342, 104.31429881541771, 105.10266682189467, 105.89666775147157, 106.68903375766729, 107.47333076814652, 108.24729055266306, 109.00204138458969, 109.73105135190951, 110.42183072802754, 111.0783432618025, 111.70533602831216, 112.3086381874702, 112.89567437754437, 113.4483135550754, 113.94654953910953, 114.37734730167651, 114.73270708882407, 115.00615774309769, 115.1919797504996, 115.29875414451864, 115.33435008321855, 115.31568100707764, 115.25987102090966, 115.20206663703932, 115.17979517940611, 115.1957528104063, 115.25758984073778, 115.37892219606212, 115.57036838345964, 115.82596165441899, 116.13568097835625, 116.50601491136226, 116.9248427855282, 117.39275596118023, 117.89918955688296, 118.43863736080675, 119.00994881927045, 119.60307649127321, 120.22757226076317, 120.88300240136397, 121.5592733091263, 122.23467748531425, 122.88734046132862, 123.518984503686, 124.13374887737666, 124.74183534625598, 125.3426448924302, 125.93237594048907, 126.4977730517457, 127.04188287526875, 127.58889218180599, 128.131119237505, 128.6597431064298, 129.15986930674808, 129.60684881801302, 130.00096018285268, 130.35791179872632, 130.67692489175127, 130.95898426006752, 131.1925957655663, 131.36593887443962, 131.48040460347545, 131.54543729581428, 131.56459725392926, 131.53902479536902, 131.46890633836622])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 78) // Theoretical value: 77, error: 1.30%
    testCurveAverage(curveMetrics, 46.56078374257328) // Theoretical value: 48.77198966975029, error: -4.53%
    testCurvePeak(curveMetrics, 75.26343898593117) // Theoretical value: 79.53987275969335, error: -5.38%
    testCurvePeakPosition(curveMetrics, 0.2077922077922078) // Theoretical value: 0.21052631578947367, error: -1.30%
    testCurve(curveMetrics, [6.674310101174812, 11.26103687278238, 16.694835937610552, 22.838686971750477, 29.25789331713098, 35.73111883891218, 42.05601322612986, 47.95869213067409, 53.269365047773576, 57.88158454070547, 62.140622974312116, 65.89738828198425, 69.14246421947695, 71.78321198128853, 73.65555608435179, 74.73155857253315, 75.26343898593117, 75.21078496907698, 74.71537132410631, 73.8260701078981, 72.57024473802804, 70.87587219378261, 68.73023242482164, 66.1501699398741, 63.09532247168911, 59.451786953836404, 55.01675005125071, 50.035248259532786, 44.63767523836284, 39.012594154722514, 33.252172895345, 27.62745544132567, 22.32835072459253, 17.54752749190203, 13.476080436375002, 10.476288040986402, 8.88639725901899, 8.802621522270814, 10.246647434224485, 12.856834966922134, 16.44937509862603, 20.676427321480123, 25.312488969436462, 30.242735849382992, 35.3579247023112, 40.553082436985314, 45.70989744060892, 50.4894899848211, 54.66569201272985, 58.42380391304387, 61.820492497747956, 64.98236071367945, 67.44408539714749, 69.29349945992551, 70.60695220035655, 71.3945304649968, 71.78391866776546, 71.86698449333063, 71.52491850007786, 70.91649668637228, 70.06065238252974, 68.76903525969287, 67.22661466234743, 65.22227002709825, 62.943529189779284, 60.350887101039255, 57.33571380198557, 53.76396252148201, 49.667641761011204, 45.15368883505255, 40.227512087479674, 34.99548676404228, 29.40255147089974, 23.721018867178277, 17.921082329200786, 12.166655218462305, 6.709744162445627, 1.5216515436944282])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.156821109465321) // Theoretical value: 6.257457779907478, error: -1.61%
    testCurvePeak(curveMetrics, 9.024112565624717) // Theoretical value: 9.328341998646504, error: -3.26%
    testCurvePeakPosition(curveMetrics, 0.7215189873417721) // Theoretical value: 0.7215189873417721, error: 0%
    testCurve(curveMetrics, [1.80843087766922, 2.2678321874916785, 2.8139290865797957, 3.4330981954269637, 4.081996184169709, 4.738295362065324, 5.3818140879133045, 5.985151912149176, 6.530955728999422, 7.008058152722875, 7.450980766814613, 7.844577736492239, 8.187833898002875, 8.471279663566637, 8.678266189080091, 8.805779204109012, 8.87911782664976, 8.894053958396157, 8.864612416641029, 8.795621830991228, 8.689583499599005, 8.539105513901031, 8.34257018776434, 8.101750280364211, 7.8127165574309805, 7.464211063749417, 7.036122994378866, 6.552480088800882, 6.025774090704167, 5.474502942564968, 4.90765152428356, 4.352153483782875, 3.826844510086274, 3.351236389073346, 2.9446693653161917, 2.643873594622157, 2.4831818277033157, 2.473197799762384, 2.6171292843363587, 2.8788500602609175, 3.2401728280880766, 3.6666576858782447, 4.136031425953183, 4.636643993482293, 5.157292707632472, 5.687663192335954, 6.215588577221353, 6.7071782758768554, 7.1395105406738, 7.53099151420036, 7.887273511041133, 8.220754262853259, 8.48513974841153, 8.689223562679636, 8.840368475885903, 8.938957661536358, 8.997126921157793, 9.024112565624717, 9.008135488491158, 8.965387005563494, 8.897741406555557, 8.786226815030584, 8.648951643868731, 8.464865682608078, 8.253472447022409, 8.01058246967235, 7.72504773015964, 7.382983392309287, 6.986816705730587, 6.547243685023109, 6.065281967738846, 5.551545752623905, 5.000545624967693, 4.439170776578953, 3.864056848908276, 3.29164792921149, 2.747463087282828, 2.2287397574037984, 1.7412018770805031, 1.2986028884451508])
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
    testCurveAverage(curveMetrics, 116.33540090191875) // Theoretical value: 116.31901112356518, error: 0.014%
    testCurvePeak(curveMetrics, 131.6822186690846) // Theoretical value: 131.63400356610939, error: 0.037%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9620253164556962, error: -1.32%
    testCurve(curveMetrics, [97.5042098763409, 97.457906090667, 97.4684333450096, 97.54567700935192, 97.68579916971638, 97.87350125468234, 98.1111784187208, 98.40860534712841, 98.75944663808917, 99.15550926290499, 99.57976199456968, 100.02346307712418, 100.48374240446688, 100.95208854716677, 101.42960044532992, 101.91310011498467, 102.39701019146179, 102.87764764102832, 103.35748029593293, 103.84549783228385, 104.33435740882692, 104.8288731405014, 105.34231027444139, 105.89010194197579, 106.48096143292764, 107.12366793223481, 107.81590756491948, 108.54834184308265, 109.31038715653187, 110.08227352447102, 110.87403325492699, 111.66676242511971, 112.45038637417872, 113.22223489380849, 113.99982252115069, 114.78943561040933, 115.59078958013401, 116.39645158985832, 117.1884427028383, 117.96582485297824, 118.72078733109959, 119.44858121022094, 120.16285289037512, 120.84177359527087, 121.47573493217106, 122.07426677257172, 122.64686115623368, 123.207448659781, 123.76086639804004, 124.28682817725786, 124.7671346736796, 125.20777304443175, 125.6337559868258, 126.05374084430878, 126.46994301960058, 126.86655721657587, 127.21704330383443, 127.53571439699536, 127.84083218937428, 128.15551276316884, 128.4836435808257, 128.809727820764, 129.11144063275165, 129.3977905288088, 129.69668409356177, 130.00300885774476, 130.31466856773147, 130.60824649875713, 130.8508746326036, 131.04754817762273, 131.21969434780814, 131.37250213667457, 131.5100708798291, 131.61547319134746, 131.67073421813348, 131.6822186690846, 131.67018516683146, 131.62788665837962, 131.56384028001136, 131.47079967013855])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.57069384215067) // Theoretical value: 49.924977130234495, error: -2.71%
    testCurvePeak(curveMetrics, 83.88936907463383) // Theoretical value: 87.16166291612296, error: -3.75%
    testCurvePeakPosition(curveMetrics, 0.4666666666666667) // Theoretical value: 0.4594594594594595, error: 1.57%
    testCurve(curveMetrics, [0.29961901982168426, 3.2085108375859543, 6.781404177765787, 10.752144271957937, 14.96691114029325, 19.241667936391888, 23.431513437809652, 27.31309519076983, 30.889947220212914, 34.073998864923645, 36.88812526360002, 39.36761072537476, 41.53653571970516, 43.371728059937524, 44.79518078482964, 46.06237794973746, 47.22245308838051, 48.30845289459504, 49.44645914483683, 50.91436899474724, 52.85154562616759, 55.32000062284757, 58.09769540517803, 61.00508871085618, 63.97859253432487, 66.84940817564306, 69.69497607120573, 72.35750106466588, 74.82634613438834, 77.22861428011181, 79.33342373020217, 81.0631474657867, 82.33132812984663, 83.19208473190909, 83.6767298495838, 83.88936907463383, 83.76798902187308, 83.43664734373691, 82.90495636540574, 82.15821704609053, 81.0983826453867, 79.46831782296773, 77.39658561478343, 75.08995752710389, 72.73727854653733, 70.33676797159578, 68.06508146789429, 65.70564772489888, 63.13518954822288, 60.54868856381813, 58.03475691594231, 55.70979574525817, 53.35806132625904, 51.021148239038574, 48.8349839687914, 46.72952214374906, 44.89760998387508, 43.3731092075754, 42.019357415815065, 40.89966653135837, 40.017983886114656, 39.04791783504135, 38.03783913387532, 36.79254816488607, 35.300377168259736, 33.676778101402896, 31.694779028328284, 29.26151094396264, 26.381183298346926, 23.221967102036256, 19.82547197050253, 16.28421306717982, 12.532152536765624, 8.671000963562282, 4.632417477858046, 0.6989163067230556])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.221214016177447) // Theoretical value: 6.271969304280637, error: -0.81%
    testCurvePeak(curveMetrics, 9.987993264407013) // Theoretical value: 10.318798349535713, error: -3.21%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [1.1704631797030032, 1.4605603107469176, 1.8184530973817186, 2.2177312156927806, 2.642911044586695, 3.0752175701243774, 3.50020898663357, 3.8957670341421187, 4.262108141018926, 4.590235006656342, 4.882043391772919, 5.140864072717973, 5.369044521629114, 5.5640645351675655, 5.718145078441824, 5.856785549337172, 5.984769274625425, 6.105313463300105, 6.2310989646079875, 6.390166971082873, 6.596286799993424, 6.855787182308731, 7.1467793114593245, 7.451690153095482, 7.764390682297928, 8.06822809117403, 8.370918297355313, 8.656447472867889, 8.92349446430908, 9.1842763312881, 9.415954132954093, 9.610262229191672, 9.758274973541583, 9.86533200797249, 9.935040181451265, 9.977996799457099, 9.987993264407013, 9.977246943785048, 9.946216996255375, 9.893397705145395, 9.808743933399077, 9.666368152435977, 9.479518687428804, 9.268253487740655, 9.05117861864371, 8.828374418193787, 8.61778815282184, 8.398142109415991, 8.157235020782803, 7.913976728852621, 7.676682093191008, 7.457166934139573, 7.2345765848210695, 7.01333198339669, 6.8071048788025434, 6.608401385963129, 6.435709777588192, 6.292845909707783, 6.166682655217945, 6.064265250751021, 5.986110822789043, 5.899071799947296, 5.807298009011449, 5.691524337052485, 5.551447948291574, 5.39846881908346, 5.20980315679961, 4.97542212751386, 4.694711293918594, 4.384652727994687, 4.05007957021243, 3.7004130979172443, 3.3291701350026273, 2.9459958470319068, 2.5434789987953534, 2.150098347256169, 1.7862370971663415, 1.4404535490563732, 1.1191450493007205, 0.8252263670805677])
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
    testCurveAverage(curveMetrics, 118.09739287097007) // Theoretical value: 118.08210601480499, error: 0.013%
    testCurvePeak(curveMetrics, 132.0839381093004) // Theoretical value: 132.00975548138237, error: 0.056%
    testCurvePeakPosition(curveMetrics, 0.8888888888888888) // Theoretical value: 0.9012345679012346, error: -1.37%
    testCurve(curveMetrics, [97.48228979820522, 97.42108904106388, 97.40771465719098, 97.4386323798589, 97.51947973529525, 97.66295799010496, 97.88566719814109, 98.17211688601722, 98.50639831723743, 98.89008736660179, 99.32187579706593, 99.79622711021943, 100.31126717613614, 100.86110147170041, 101.4445031621292, 102.06161292855683, 102.70254911548108, 103.36880817990107, 104.05798696681842, 104.75528208233965, 105.46516935908511, 106.19356526991464, 106.94664493544985, 107.7293316765797, 108.53616058948865, 109.35976747340635, 110.19182438622113, 111.01642449674193, 111.84302243831564, 112.66425114981723, 113.47601211676579, 114.27036385618726, 115.07065207689277, 115.87937690224737, 116.69981745465088, 117.52683163247355, 118.33944513602603, 119.132208144566, 119.90065613478373, 120.64355276360675, 121.36790465123022, 122.0561652007716, 122.69528632638628, 123.29273237967374, 123.86892587760161, 124.44292041072896, 125.01612719122295, 125.5832715887168, 126.12066270511008, 126.62121867135806, 127.10971627358458, 127.59442491617688, 128.06625421398047, 128.5047303093569, 128.88181795243776, 129.20645105544068, 129.4960227999617, 129.7745586171336, 130.048605043072, 130.31209807651038, 130.54588855903296, 130.7434439996905, 130.9477846314873, 131.15550839160403, 131.36735020335283, 131.56162939711848, 131.70596104678404, 131.79987713714328, 131.87911345387963, 131.9497057115791, 132.01885831879662, 132.0676522038372, 132.0839381093004, 132.06732073503977, 132.0444712953037, 132.00955663701654, 131.96770236517972, 131.903834136283, 131.79258158270096, 131.6326896673219, 131.45141137604935, 131.2773168473023])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 72) // Theoretical value: 71, error: 1.41%
    testCurveAverage(curveMetrics, 52.37879647424124) // Theoretical value: 53.423596358207, error: -1.96%
    testCurvePeak(curveMetrics, 87.78037066788475) // Theoretical value: 90.6120080005848, error: -3.13%
    testCurvePeakPosition(curveMetrics, 0.43661971830985913) // Theoretical value: 0.4714285714285714, error: -7.38%
    testCurve(curveMetrics, [1.0594122171653224, 4.876242419208077, 8.982946755878935, 13.385845242853591, 17.969433591476168, 22.774392132416924, 27.643616750803375, 32.456599811775405, 37.13217412399948, 41.617001831540996, 45.92452337118561, 49.848819955253745, 53.41398274905347, 56.718971988771855, 59.789945890530305, 62.66190729245567, 65.36024345773801, 68.00752242638683, 70.62611917596598, 73.13390057629641, 75.51199981655918, 77.70218343135738, 79.4962725702387, 81.05746107426161, 82.42273889021484, 83.59614240622273, 84.79011760352311, 85.75977821362478, 86.57222076213394, 87.1976592934588, 87.65564794766122, 87.78037066788475, 87.6353784510327, 87.2033922996502, 86.59417079097328, 85.85967681398887, 84.92670741779186, 83.74608289885056, 81.98327150144286, 79.8332497979848, 77.49183582857846, 75.24637573069626, 73.05140403249385, 71.18922749835913, 69.2855913257373, 67.2485914443468, 65.05602174017136, 62.618260720400386, 60.26722532566037, 57.65188068803902, 54.82633796167074, 51.929215003547995, 48.89513195120067, 45.821057195603906, 42.84848996087021, 39.88992584420152, 37.24800655328026, 34.823793727701506, 32.55813954133736, 30.558675157776136, 28.46127651369382, 26.257480379207465, 24.188987464375906, 21.87397007010334, 19.35747471207251, 16.7279746362609, 14.183838588042553, 11.589677567280594, 8.933796071112706, 6.22436402838544, 3.557136444442106, 0.7040580291070452])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 6.17379204255103) // Theoretical value: 6.190939989990178, error: -0.28%
    testCurvePeak(curveMetrics, 10.383670632755377) // Theoretical value: 10.748237018397049, error: -3.39%
    testCurvePeakPosition(curveMetrics, 0.4074074074074074) // Theoretical value: 0.4444444444444444, error: -8.33%
    testCurve(curveMetrics, [0.922112504805396, 1.2449553877308286, 1.6267074040335379, 2.0385114153078954, 2.48113298222129, 2.9433107199675104, 3.4295131457766175, 3.9236618366377396, 4.413330985774907, 4.890444670694168, 5.349646236132525, 5.792163414029131, 6.197353150711764, 6.567499369031532, 6.912491893402639, 7.234966707230358, 7.5381989901412485, 7.824778127229887, 8.10692530979678, 8.3865194424114, 8.655456362240239, 8.912004723885186, 9.15050355825946, 9.35025483663427, 9.52746858955945, 9.685668244817577, 9.82504754401327, 9.966453539602352, 10.085622463407567, 10.189072658383068, 10.27370775327342, 10.341261781279048, 10.375771272440371, 10.383670632755377, 10.363326987626296, 10.325589047279584, 10.275066455426433, 10.204267347166901, 10.10812902901809, 9.953115621163686, 9.758934697139441, 9.54466393139717, 9.338664540210631, 9.136583683578834, 8.967269425293926, 8.793819061468211, 8.607074427620454, 8.404653385446752, 8.176865179280071, 7.9567079643030825, 7.709785652636972, 7.441763753506127, 7.166237180006651, 6.87602554302733, 6.579957575257641, 6.292457709793236, 6.005295024439912, 5.74950487100072, 5.515385630249828, 5.296826062839138, 5.103998037457014, 4.900242750414948, 4.686059677975448, 4.485536969900572, 4.260477350296215, 4.014705982074707, 3.7560527819522944, 3.504354466513078, 3.247186111368914, 2.9835672940790054, 2.714543648014941, 2.449100469105115, 2.1640235552797784, 1.8839710618935777, 1.6395362194330374, 1.3931767851228256, 1.1626860342317644, 0.9338176418738826, 0.7130832392824793, 0.5116191650112898, 0.3778729203396187, 0.2711778877690816])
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
    testCurveAverage(curveMetrics, 116.37038699660533) // Theoretical value: 116.35273976235646, error: 0.015%
    testCurvePeak(curveMetrics, 131.80119756159658) // Theoretical value: 131.73077482640673, error: 0.053%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.49413300110281, 97.42332068103036, 97.39993444113891, 97.43090746115212, 97.5152370272841, 97.6418418295676, 97.81333256038842, 98.03678783433865, 98.3254865096444, 98.66247962418791, 99.03589710896284, 99.44360731595992, 99.88408994767136, 100.35546461687318, 100.86028950181856, 101.39496134592554, 101.95474116595574, 102.53743595156459, 103.13890305982619, 103.75548575437517, 104.39249445763954, 105.031599737688, 105.68189057374144, 106.34153516449317, 107.01813184025804, 107.71971333860989, 108.4428055989431, 109.17667255887284, 109.91463387404559, 110.64137877355017, 111.36827534744555, 112.08321027194211, 112.7881897225443, 113.47618205811727, 114.16669701423666, 114.86200441270796, 115.56987713446586, 116.28436168752239, 116.9912227961654, 117.68702007402078, 118.36101914188703, 119.02484392996894, 119.68447739663253, 120.32524407507276, 120.93612863810131, 121.5241105555013, 122.10047706280784, 122.68861867760296, 123.28844209500659, 123.88708517366183, 124.4671667527873, 125.02069705251319, 125.56310316861368, 126.11119607020584, 126.64775105524183, 127.15705257317939, 127.60643657055613, 128.00731206896285, 128.37415089997774, 128.73221330672214, 129.08104681520865, 129.4175273584904, 129.72453352711207, 129.99912112290312, 130.27589993511893, 130.55372512546552, 130.8272164601904, 131.0796557825699, 131.27719574723864, 131.42313082005228, 131.5435736522741, 131.64650980075334, 131.73144134374112, 131.7902952431524, 131.80119756159658, 131.77165624286994, 131.727173336934, 131.65982029879962, 131.57780697831868, 131.4726731348573])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.22854356400327) // Theoretical value: 51.50207425225561, error: -2.47%
    testCurvePeak(curveMetrics, 75.88713217806287) // Theoretical value: 77.28766178403413, error: -1.81%
    testCurvePeakPosition(curveMetrics, 0.4520547945205479) // Theoretical value: 0.4583333333333333, error: -1.37%
    testCurve(curveMetrics, [0.4782009672414378, 3.5619902525079508, 7.144472982167714, 11.098892194441792, 15.180467260621516, 19.349096498977218, 23.48143804724633, 27.591424617959902, 31.59472712820253, 35.475057528670426, 39.20533796627404, 42.7509083865927, 46.119828438781354, 49.14273073040067, 51.927238041854736, 54.46373577956289, 56.768090342017345, 58.85470993876889, 60.86941259377953, 62.86248220654382, 64.85850030832053, 66.71200093028541, 68.45804018558216, 70.00574605916213, 71.19827323379602, 72.20705300048901, 73.03283248330222, 73.71377097324174, 74.42430289596324, 74.9879533082518, 75.37459951647034, 75.67720688886509, 75.8472872685252, 75.88713217806287, 75.74355901558155, 75.4577831645161, 75.2377157155927, 75.01814106917615, 74.75866581995885, 74.53382823186134, 73.85753783496166, 72.95762755818839, 71.97910227288477, 71.11236170936996, 70.34047570525372, 69.86667755920567, 69.30531645621157, 68.53969969985187, 67.47603700046893, 66.14846904304052, 64.76341184621013, 62.9091687841829, 60.77468883289101, 58.47889332301731, 55.89170850726917, 53.260412022215874, 50.640805502046256, 47.887163299009785, 45.331523225939335, 42.98788177307909, 40.67211335861708, 38.47937939274644, 36.10133414755337, 33.55374680409927, 31.065623710655288, 28.25230655602194, 25.18666335022645, 21.815031427917564, 18.359191284352825, 14.851721728949894, 11.263665271224466, 7.571848991737159, 3.913146280651353, 0.26285532657553046])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.234782905496756) // Theoretical value: 6.272912834316466, error: -0.61%
    testCurvePeak(curveMetrics, 9.164600414927232) // Theoretical value: 9.328511855350165, error: -1.76%
    testCurvePeakPosition(curveMetrics, 0.4430379746835443) // Theoretical value: 0.45569620253164556, error: -2.78%
    testCurve(curveMetrics, [0.9466109971624959, 1.1864477544928935, 1.494588500711057, 1.8539189224763037, 2.2517284002253906, 2.6632580228616667, 3.0845587298330766, 3.5034560315449195, 3.9216661815081966, 4.330360159572278, 4.727637187326785, 5.110745702888618, 5.476189865081334, 5.8247415598791665, 6.139519495478466, 6.431221209397431, 6.698779843827373, 6.943739790975596, 7.167450410799905, 7.384425185236273, 7.599837241817827, 7.81569462880598, 8.017667610746567, 8.20922380389582, 8.381466447326112, 8.518911172057718, 8.638640478543403, 8.740459117836302, 8.828016354951378, 8.918368795786947, 8.994149166142636, 9.052016505820768, 9.101324779980963, 9.137023828211118, 9.159868964556441, 9.164600414927232, 9.155561753696112, 9.153405182233934, 9.151206430496698, 9.144821097411679, 9.14140008163821, 9.09260707517526, 9.021415088004419, 8.9419134330898, 8.872832796989114, 8.81266882011487, 8.782086100903431, 8.743164620878137, 8.684225665881465, 8.595503549132108, 8.47989616791633, 8.357818354412201, 8.188513413586987, 7.991399405225229, 7.7778591827088555, 7.534388434686384, 7.284729510439067, 7.034799146920158, 6.770441912032683, 6.525665903017427, 6.301855893904612, 6.080481593536793, 5.870532752393449, 5.641045621087089, 5.394673903183635, 5.154305711273735, 4.881268078588212, 4.582328441724153, 4.2510451456639125, 3.9097144892016695, 3.5624162246466256, 3.2065017111707608, 2.839634305583473, 2.475258662679225, 2.1102092751657966, 1.7593379698963978, 1.4440038793213754, 1.1472477090029187, 0.8789698095743179, 0.6351648728655097])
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
    testCurveAverage(curveMetrics, 113.52731028904562) // Theoretical value: 113.5225495386313, error: 0.0042%
    testCurvePeak(curveMetrics, 131.46202229339875) // Theoretical value: 131.16432426900144, error: 0.23%
    testCurvePeakPosition(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurve(curveMetrics, [131.46202229339875, 131.27231741823326, 131.0946022287426, 130.9431720243078, 130.76661569302573, 130.5358061353301, 130.2532312642955, 129.97614732497314, 129.7563107588651, 129.6050612676836, 129.46650921580022, 129.29654627451993, 129.09755941898584, 128.91224081526894, 128.7782177922811, 128.68847779220863, 128.58707842983756, 128.43939700536572, 128.24733572076352, 128.04766849097956, 127.88457508683139, 127.76564280138095, 127.6492151367064, 127.49609193706704, 127.30782373460588, 127.12191115168568, 126.96717278806369, 126.84020691073435, 126.71545380165355, 126.55059632599539, 126.33698629816999, 126.12418752897467, 125.94564274989904, 125.80329774334851, 125.67104333041613, 125.51942822506098, 125.33905115824903, 125.16162238620207, 125.01488888802777, 124.89041928782169, 124.76820965615259, 124.61884663283129, 124.43194115465886, 124.24330082712538, 124.07777245008047, 123.93996329847845, 123.80371399062449, 123.64761046791475, 123.46520792573548, 123.28659592774018, 123.13334204431305, 123.00692045164314, 122.88389283244321, 122.7363445500497, 122.56160115820784, 122.38385328263149, 122.22998965782723, 122.10409861433052, 121.9846679734517, 121.85083493532353, 121.6986442985009, 121.55230047703763, 121.41996923257966, 121.30217555622845, 121.1695640621345, 121.00887570492294, 120.81604874951341, 120.61684847256718, 120.42538058508921, 120.25387537337697, 120.09251868092252, 119.91910781008842, 119.7398143822998, 119.57580460766815, 119.44121583225187, 119.33444165490344, 119.23878233384347, 119.130421465736, 118.99566227963236, 118.8581929181798, 118.72937147880276, 118.61206538222142, 118.48321231084151, 118.32624392270253, 118.14346444315798, 117.95514042187497, 117.78711334764755, 117.63916674897642, 117.49786353423067, 117.3397141545956, 117.15974596411331, 116.98237303113173, 116.8245146376871, 116.68350537736714, 116.53700263093276, 116.37814463872994, 116.206631224985, 116.0400878176141, 115.89203748420852, 115.76354249561761, 115.64278573186861, 115.50888477342293, 115.36424765126924, 115.22093143048455, 115.0918553371068, 114.97379346734732, 114.85455023545055, 114.72692064732439, 114.59324126196309, 114.4588300509866, 114.32578099125803, 114.20196019882815, 114.0662623354751, 113.91049381507524, 113.73215170703226, 113.54658868426212, 113.36261613028465, 113.17289387604647, 112.98549858601372, 112.798484738876, 112.61858699923356, 112.45782498449483, 112.32399307023906, 112.2178800447449, 112.12448906000066, 112.03579370085738, 111.94346803306279, 111.84809058512394, 111.74257940637283, 111.61797960287042, 111.47902039306855, 111.32502033116927, 111.16570998963557, 111.00663379324652, 110.85791706541863, 110.7211546125, 110.59265722366223, 110.4686658114013, 110.34756043602013, 110.22524173255898, 110.09610871991744, 109.96416658637702, 109.8290676880809, 109.68866360766474, 109.54773155439908, 109.40445159837417, 109.26528125032188, 109.12444232514814, 108.98009864038778, 108.82993471018558, 108.6801632460427, 108.52980979031966, 108.38218174987618, 108.24021625143834, 108.09961076934309, 107.95715997203651, 107.81666390414628, 107.68035012170272, 107.54771946134856, 107.41628064205024, 107.28855244157172, 107.16648401332266, 107.0492554023626, 106.93632954572162, 106.82453433915404, 106.70343940456918, 106.56849026372075, 106.41697173703113, 106.25469198753399, 106.08861726592166, 105.91992989550856, 105.7548368264525, 105.60057117414247, 105.46515632881825, 105.34980821187516, 105.25387429356567, 105.16295121854372, 105.06786399552318, 104.96906638767648, 104.86348165293947, 104.74704518838429, 104.6176509701701, 104.47038719566177, 104.30852185498924, 104.14051007212205, 103.97841963868044, 103.82394688876018, 103.67993366052957, 103.53525636615848, 103.39342486910371, 103.26062462641951, 103.13589273583612, 103.01946650961058, 102.90318114277775, 102.78690680428689, 102.66543294625237, 102.54025773150101, 102.4210311609192, 102.30561871272296, 102.18354852947854, 102.04722290039517, 101.89872382969278, 101.74384694247547, 101.5835158170339, 101.43506999846254, 101.29379958971523, 101.15925872161358, 101.03188106219791, 100.91769492310641, 100.8198480975859, 100.73957182729661, 100.65967076695739, 100.5652085492067, 100.45217873001297, 100.32857746580098, 100.19979253995942, 100.07800523000633, 99.95218017085232, 99.815385405731, 99.66587362359039, 99.51433256600959, 99.36889557147353, 99.23276194741817, 99.0956087622522, 98.94428806507885, 98.78454635844689, 98.63044836628318, 98.50380033618278, 98.40322314066538, 98.31680778289952, 98.22546821308998, 98.12266781185122, 98.01314874275657, 97.90929485838852, 97.80639506680629, 97.69977457253836, 97.59179705221632])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurveAverage(curveMetrics, undefined) // Theoretical value: undefined
    testCurvePeak(curveMetrics, undefined) // Theoretical value: undefined
    testCurvePeakPosition(curveMetrics, undefined) // Theoretical value: undefined
    testCurve(curveMetrics, [])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 237) // Theoretical value: 0
    testCurveAverage(curveMetrics, 0.06250303608787526) // Theoretical value: undefined
    testCurvePeak(curveMetrics, 0.7525309130083311) // Theoretical value: undefined
    testCurvePeakPosition(curveMetrics, 1) // Theoretical value: undefined
    testCurve(curveMetrics, [0.5759586755040569, 0.32815621351913515, 0.11521027059489919, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.0028001599705838043, 0.08569216307706573, 0.17005306730447645, 0.2494125079672207, 0.2538104056679551, 0.2367312879669181, 0.22543400331343766, 0.21246460523438482, 0.21436903265167073, 0.2121426847962855, 0.1936322935818442, 0.14614589445624526, 0.10023033213710164, 0.053486231657393635, 0.028342272991734863, 0.006777190383661313, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.0034045075170472394, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.024576115747159122, 0.03762521134571917, 0.05680785133906263, 0.0692555810331148, 0.08099211895151548, 0.08996991863490678, 0.10685405788697033, 0.12077583841506123, 0.1045524022690747, 0.07894919758993302, 0.046965974000617416, 0.01078441483201975, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.03163523750163355, 0.11214356609773546, 0.16746197025186982, 0.18527819448303706, 0.18863930744236046, 0.1891218632010021, 0.1716647656163126, 0.12807553079604705, 0.07356761666905531, 0.01058459460199579, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.01655679921892128, 0.06276170011170201, 0.10028774340926838, 0.12441244628752512, 0.144478157422526, 0.15899287768504267, 0.16968171150833733, 0.1805742476248906, 0.1631538308951066, 0.13325216737690226, 0.10410046270215556, 0.06268311562159656, 0.009285474760894585, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.05979930406894596, 0.14471894246715822, 0.20156469380915176, 0.23254176397021542, 0.23659277059738515, 0.2280127228350297, 0.21562971476037296, 0.18770354408529744, 0.15355696236787253, 0.12041138342836466, 0.09443551068835343, 0.0778522418097094, 0.0669202923600758, 0.06322653927710853, 0.06893495795706306, 0.07845402222831122, 0.08429166121644482, 0.08819065279555116, 0.08215341335368453, 0.06658338762314275, 0.04822415919486733, 0.024936533588882703, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.019843280926491014, 0.04776312604734256, 0.07640005727601973, 0.0932993456961797, 0.10411022190513819, 0.09601688639088546, 0.07700648824347267, 0.0492722980454543, 0.018352193949725093, 0, 0, 0, 0, 0, 0, 0, 0, 0.021324641912612963, 0.06070506698613287, 0.08587986845135598, 0.10620007289327615, 0.11145899512430191, 0.0917302642177924, 0.0527215826001739, 0.00571561795757769, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.004605739522925312, 0.024736011879015418, 0.030725130510803167, 0.025122014321133257, 0.005132975079862989, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.0004930460089378474, 0.03898304268733521, 0.07874452895801753, 0.10576298848237009, 0.12346223380376431, 0.11947266904917098, 0.10777993129047436, 0.08937001309323689, 0.06893071100612014, 0.031245955501676193, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.032115935295912834, 0.07726131375751999, 0.12106928789983895, 0.15339000280142345, 0.1916943420534395, 0.23295235789767188, 0.2947479446876824, 0.3652252209921054, 0.46760961069121554, 0.5967645858153422, 0.7525309130083311])
  }, 60000)
})

/**
 * A session of 200 strokes of the cleanSimulatorDrive, the series the testers downstream use. The flywheel's state is that of the datapoint before the
 * flank, in the last recovery. The theoretical work is that of 200 drives of 525.5005399959887 J each. The curves of the last drive show the
 * flywheel with a cyclic error filter that has long settled; their perfect values are those of the 200th drive's impulses.
 * As these are the longest sessions in this tester, they also check every completed recovery against the truth: from the 20th on, when the drag factor
 * and the cyclic error filter have settled, the drag factor, the spinning time and the work of each drive have to stay within bounds, and the work
 * may not drift. The bounds are those of the systematic noise and of the noise free chain, with a margin for the random noise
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
    testTotalWork(flywheel, 104595.21466470843) // Theoretical value: 105100.10799919773, error: -0.48%
    testDeltaTime(flywheel, 0.010564239789323965) // Theoretical value: 0.010564239789346175, error: -2.1e-10%
    testAngularVelocity(flywheel, 99.06387965341764) // Theoretical value: 99.06444105128931, error: -0.00057%
    testAngularAcceleration(flywheel, -11.765144207360747) // Theoretical value: -11.764751425539709, error: 0.0033%
    testTorque(flywheel, -0.000052664918326561505) // Theoretical value: 0
    testDragFactor(flywheel, 120.00000000000678) // Theoretical value: 120, error: 5.6e-12%
    testDragFactorGoodnessOfFit(flywheel, 1) // Theoretical value: 1, error: 0%
    testIsDragFactorReliable(flywheel, true) // Theoretical value: true
    testIsDwelling(flywheel, false) // Theoretical value: false
    testIsUnpowered(flywheel, true) // Theoretical value: true
    testIsPowered(flywheel, false) // Theoretical value: false
    testIsAboveMinimumSpeed(flywheel, true) // Theoretical value: true

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.41223993354637) // Theoretical value: 116.41387376247887, error: -0.0014%
    testCurvePeak(curveMetrics, 131.77920521574498) // Theoretical value: 131.73223038744894, error: 0.036%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.3813953169489, 97.33436417206315, 97.33166620049633, 97.3797368756168, 97.48158194748885, 97.63696523413455, 97.84342563004975, 98.09689100407923, 98.39363701397451, 98.73136635695118, 99.10719313058507, 99.51886312424904, 99.96409693353053, 100.44069598355418, 100.94648562624934, 101.47932349227995, 102.03710672311718, 102.61777822631848, 103.21933184608497, 103.83981652087095, 104.47733959990728, 105.13006392574607, 105.79619451654435, 106.47405517831794, 107.16201926886424, 107.85851041660499, 108.5619692831242, 109.27102017979632, 109.98443621338811, 110.70074885045324, 111.41846847323905, 112.13629480938835, 112.85322247957811, 113.56813230645639, 114.2799408205683, 114.98775902011403, 115.69060991251172, 116.38756934376579, 117.07772027353349, 117.76027530893043, 118.43451544399431, 119.0995214759314, 119.75435613673471, 120.39818553379155, 121.03055016128201, 121.6507389880353, 122.2581068497675, 122.85204865004926, 123.43192359733075, 123.99713476533361, 124.54710079720826, 125.08125426270999, 125.5990400306473, 126.09991373788944, 126.58334024659416, 127.04879214179891, 127.4957483252656, 127.92369255024823, 128.33211202334496, 128.72049603041523, 129.0883345289658, 129.43511680097072, 129.76033006536818, 130.06345809770937, 130.34397986265685, 130.6013680795113, 130.835087803207, 131.0445949548266, 131.2293348073017, 131.38873774008607, 131.52216781891184, 131.62886161649294, 131.70790174879585, 131.75877215763285, 131.77920521574498, 131.76751614867499, 131.7233987423615, 131.6474673686298, 131.54285356657965, 131.41406427143374])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.13252965357418) // Theoretical value: 51.49992685956333, error: -2.66%
    testCurvePeak(curveMetrics, 76.50937222904545) // Theoretical value: 77.29240943783363, error: -1.01%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4444444444444444, error: 4.79%
    testCurve(curveMetrics, [1.3492430010338812, 4.7270188305179435, 8.419846626346652, 12.348742173125295, 16.416453501489983, 20.517162707278004, 24.564843972275025, 28.493235376921312, 32.2770823122328, 35.896096451452394, 39.349719948267065, 42.63744091591827, 45.76015273626189, 48.719000173398726, 51.515354348557906, 54.15078908277303, 56.62705757541248, 58.94606969075571, 61.10987006799447, 63.12061720390341, 64.98066307977808, 66.69281075437193, 68.25877500230601, 69.68072916170982, 70.9610708627747, 72.10292131524949, 73.10739282732196, 73.97403517490129, 74.7070161867702, 75.31219991910658, 75.79428261420615, 76.15252233583593, 76.38971422216575, 76.50795344178802, 76.50937222904545, 76.39662355158141, 76.17154186613101, 75.83527399744236, 75.39078156386091, 74.8417902486159, 74.18732086097913, 73.42582895698135, 72.55793397803176, 71.58923420744638, 70.52087382419987, 69.35431140942818, 68.09168954422279, 66.73373006310432, 65.28163425770444, 63.73653115456788, 62.09947788046057, 60.37145994905431, 58.55339159084343, 56.646116017889064, 54.65040566558376, 52.56696238699883, 50.396417542934515, 48.13933202465172, 45.796196195885436, 43.36742971499133, 40.85338120091525, 38.254327840481636, 35.570474762598195, 32.801954341448976, 29.94882524787361, 27.011071368823167, 23.988600491045442, 20.881242774167962, 17.68881092939256, 14.412249364057022, 11.056222826820697, 7.638096395250943, 4.178177845898865, 0.7442146988758176])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.2321862905927174) // Theoretical value: 6.272704219708949, error: -0.65%
    testCurvePeak(curveMetrics, 9.253420084144864) // Theoretical value: 9.328748108143532, error: -0.81%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [0.9718069709139577, 1.271936638257133, 1.609988974378691, 1.9807642257730875, 2.3764281498081044, 2.7872442331150036, 3.202568299681362, 3.6137008845847394, 4.013929797810422, 4.40068186377983, 4.771867542417222, 5.127387460926762, 5.46714631677184, 5.791191298059173, 6.099595072592149, 6.392453341864812, 6.669882524996627, 6.932017472271566, 7.179009232054984, 7.411022893216897, 7.6282355208957275, 7.830844015209635, 8.019090529414605, 8.193110308864767, 8.353084793940882, 8.499218185678494, 8.631786564612153, 8.750868724151024, 8.85639006610892, 8.948731015821915, 9.028440225933313, 9.095953523311488, 9.151169464700281, 9.194336874708092, 9.22563472439738, 9.245250327063678, 9.253420084144864, 9.250299296529793, 9.235974037277803, 9.210715127442782, 9.174871337700994, 9.128314340079609, 9.070858176240797, 9.002535960780591, 8.923889632846594, 8.835007745362716, 8.736011934942562, 8.627093226278491, 8.50829915086932, 8.379726320797795, 8.241464406611144, 8.093596155986134, 7.936197403694861, 7.769337087607914, 7.593077256749006, 7.407473077287847, 7.212572835861028, 7.008417929930708, 6.795042852832433, 6.572475171006182, 6.3407354878462066, 6.0998373935654415, 5.849787407873121, 5.590584899616346, 5.3222219999515605, 5.044683488621063, 4.757946668076061, 4.4619812131787135, 4.156748999370356, 3.842210022624286, 3.518435836676546, 3.1858667702193313, 2.846210015133192, 2.5014804872330343, 2.1583869626327985, 1.82430642528798, 1.5068170446750022, 1.213264065135669, 0.9484294475587147, 0.7155300051934419])

    testSessionStability(results, stream, 0, { dragFactor: 1e-10, spinningTime: 1e-10, driveWork: 0.01 })
  }, 300000) // Timeout in ms

  test('Totals_02: Flywheel totals over 200 strokes with random noisy data', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.randomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 200, 200 * cleanSimulatorRecovery.duration + 199 * 63 / 86, 200 * cleanSimulatorRecovery.duration + 200 * 63 / 86)

    testSpinningTime(flywheel, 589.143565700542) // Theoretical value: 589.144773045899, error: -0.00020%
    testAngularPosition(flywheel, 66745.23032061754) // Theoretical value: 66745.23032061754, error: 0%
    testTotalWork(flywheel, 104491.5792980087) // Theoretical value: 105100.10799919773, error: -0.58%
    testDeltaTime(flywheel, 0.010585707533498046) // Theoretical value: 0.010564239789346175, error: 0.20%
    testAngularVelocity(flywheel, 98.94137284601675) // Theoretical value: 99.06444105128931, error: -0.12%
    testAngularAcceleration(flywheel, -11.851657793927023) // Theoretical value: -11.764751425539709, error: 0.74%
    testTorque(flywheel, -0.01165087109842422) // Theoretical value: 0
    testDragFactor(flywheel, 119.99720542442707) // Theoretical value: 120, error: -0.0023%
    testDragFactorGoodnessOfFit(flywheel, 0.9997122142177209) // Theoretical value: 1, error: -0.029%
    testIsDragFactorReliable(flywheel, true) // Theoretical value: true
    testIsDwelling(flywheel, false) // Theoretical value: false
    testIsUnpowered(flywheel, false) // Theoretical value: true
    testIsPowered(flywheel, false) // Theoretical value: false
    testIsAboveMinimumSpeed(flywheel, true) // Theoretical value: true

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.4223287349816) // Theoretical value: 116.41387376247887, error: 0.0073%
    testCurvePeak(curveMetrics, 131.90345541384738) // Theoretical value: 131.73223038744894, error: 0.13%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9367088607594937, error: 1.35%
    testCurve(curveMetrics, [97.4494353767684, 97.40489085213596, 97.39781001288839, 97.43227459801619, 97.51354916759192, 97.6463913380212, 97.83310473104575, 98.06974273411834, 98.36411926942674, 98.71047813040059, 99.09600571620467, 99.51074826747208, 99.95811026341835, 100.4386373328125, 100.94570085288433, 101.48407862607928, 102.04653623110426, 102.6303219517722, 103.2325370404651, 103.85000430801301, 104.48199147816922, 105.12731815581355, 105.77816940298362, 106.4319078612898, 107.08741195929906, 107.74282625380147, 108.40607078408357, 109.08208018616278, 109.77766009591869, 110.49594065509154, 111.23749367373966, 112.0001073112071, 112.77336589594779, 113.548408010407, 114.31857920134644, 115.06283655910374, 115.78307517796202, 116.47562270750495, 117.14193854724726, 117.7869834578014, 118.42024859150115, 119.05079080504947, 119.68846193103673, 120.33231057658122, 120.98077843111241, 121.62670084938873, 122.26459663297283, 122.88721000269288, 123.4908708416915, 124.07709499242628, 124.63859528753528, 125.18003415085695, 125.70558011029789, 126.21490705534234, 126.71211696758837, 127.19070409346023, 127.64607531986985, 128.07241649538264, 128.46706138750596, 128.83238296555282, 129.17109953071122, 129.4827975464359, 129.77422458373258, 130.04485299276348, 130.2954503315741, 130.5287382671213, 130.74348165264564, 130.94202927334663, 131.11902710058166, 131.27927963773618, 131.42526891895432, 131.56022757304618, 131.686135011817, 131.7872033613544, 131.86201618586642, 131.90345541384738, 131.90070065097188, 131.85375972804468, 131.76310159368404, 131.63024778092768])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.097563348267805) // Theoretical value: 51.49992685956333, error: -2.72%
    testCurvePeak(curveMetrics, 78.33364902591484) // Theoretical value: 77.29240943783363, error: 1.35%
    testCurvePeakPosition(curveMetrics, 0.4383561643835616) // Theoretical value: 0.4444444444444444, error: -1.37%
    testCurve(curveMetrics, [1.7181759502284983, 4.954714747334198, 8.342877582684162, 11.886026983759777, 15.644508080584226, 19.649204217280015, 23.791947063822896, 27.93869436206448, 32.00106492408591, 35.84083529434402, 39.29484644340805, 42.476098701223876, 45.54266159756078, 48.49324054529481, 51.34710923529173, 54.014462773171616, 56.41805299698245, 58.49544651850669, 60.28581715157749, 61.94981003288267, 63.47900783931399, 64.93344771319084, 66.38561186023523, 67.90284635701946, 69.50430015262326, 71.05317914097911, 72.56250947045638, 74.02926685429841, 75.39415031307392, 76.59697864248224, 77.5303440917489, 78.11275960017561, 78.33364902591484, 78.17029251439405, 77.77153251899752, 77.09153226391496, 76.21018386136893, 75.39740816088911, 74.73241660476565, 74.15782411818617, 73.63246679013342, 73.05866512394536, 72.50146108748737, 71.89504797394547, 71.23111093971579, 70.47061267675626, 69.43896054814121, 68.26129702572187, 66.87784442879432, 65.27637173941478, 63.40289740193684, 61.32279025995426, 59.123570215389186, 56.86801174026187, 54.4623345100255, 51.95989883130126, 49.39445355914448, 46.76393631726847, 44.12030034789606, 41.37373278949929, 38.64521561684161, 35.85224190724451, 33.10437606019114, 30.543689531509365, 28.114412038230302, 25.798547146384113, 23.53390900326768, 21.329016982139727, 18.96168985088614, 16.38020498840659, 13.475954600728706, 10.29403724085732, 6.903688706927241, 3.4121034853530885])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.235700605198484) // Theoretical value: 6.272704219708949, error: -0.59%
    testCurvePeak(curveMetrics, 9.393058265189858) // Theoretical value: 9.328748108143532, error: 0.69%
    testCurvePeakPosition(curveMetrics, 0.43037974683544306) // Theoretical value: 0.45569620253164556, error: -5.56%
    testCurve(curveMetrics, [1.019266051717453, 1.3104884299175277, 1.6343004433693742, 1.9742612929874461, 2.330831800307531, 2.710166742058286, 3.115416560140661, 3.535667956562952, 3.9576962618848124, 4.372530388359403, 4.76604237204916, 5.121673138500938, 5.4508244145367275, 5.769342618774054, 6.076949044244053, 6.375699038818083, 6.6564380891060955, 6.911375627851916, 7.134199219288953, 7.328758965241807, 7.511123862534226, 7.680428162472332, 7.842489382194846, 8.004498212272564, 8.173168528961659, 8.350369997499456, 8.52261553244714, 8.691341971745643, 8.85643209304494, 9.012042674529742, 9.152176582506975, 9.266035272887532, 9.345191541694932, 9.38835115176157, 9.393058265189858, 9.373628169333559, 9.325511376038719, 9.25658997392811, 9.193910261078557, 9.145528947479196, 9.10596163808108, 9.071341212875954, 9.03217169602552, 8.994939586024401, 8.953015249784997, 8.905359387897992, 8.847902344641437, 8.762949715108295, 8.662912636759458, 8.54184426469179, 8.39829493023028, 8.226991152821377, 8.03459428994158, 7.829849191963588, 7.6191583759738934, 7.392931500211324, 7.156362804886651, 6.912644227157949, 6.661478207666691, 6.40812962913568, 6.1436847787288595, 5.8802346132192245, 5.609724274448708, 5.343100437491744, 5.094604404114735, 4.8587352133754536, 4.633649758633734, 4.413194179577869, 4.198050467148436, 3.9661269031260487, 3.7123224070001317, 3.4258659042462964, 3.111333244931326, 2.7751547401234657, 2.4280139254580937, 2.071373751211973, 1.7037364604875977, 1.3334093427215117, 0.9692285435000223, 0.6292526091347563])

    testSessionStability(results, stream, 20, { dragFactor: 0.001, spinningTime: 0.00002, driveWork: 0.015 })
  }, 300000) // Timeout in ms

  test('Totals_03: Flywheel totals over 200 strokes with systematic noisy data', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.systematicNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 200, 200 * cleanSimulatorRecovery.duration + 199 * 63 / 86, 200 * cleanSimulatorRecovery.duration + 200 * 63 / 86)

    testSpinningTime(flywheel, 589.1442053105635) // Theoretical value: 589.144773045899, error: -0.000096%
    testAngularPosition(flywheel, 66745.23032061754) // Theoretical value: 66745.23032061754, error: 0%
    testTotalWork(flywheel, 104606.38338532385) // Theoretical value: 105100.10799919773, error: -0.47%
    testDeltaTime(flywheel, 0.010564239789323924) // Theoretical value: 0.010564239789346175, error: -2.1e-10%
    testAngularVelocity(flywheel, 99.06387965731574) // Theoretical value: 99.06444105128931, error: -0.00057%
    testAngularAcceleration(flywheel, -11.76514420736074) // Theoretical value: -11.764751425539709, error: 0.0033%
    testTorque(flywheel, -0.00005266482567711783) // Theoretical value: 0
    testDragFactor(flywheel, 120.00000000000372) // Theoretical value: 120, error: 3.1e-12%
    testDragFactorGoodnessOfFit(flywheel, 1) // Theoretical value: 1, error: 0%
    testIsDragFactorReliable(flywheel, true) // Theoretical value: true
    testIsDwelling(flywheel, false) // Theoretical value: false
    testIsUnpowered(flywheel, true) // Theoretical value: true
    testIsPowered(flywheel, false) // Theoretical value: false
    testIsAboveMinimumSpeed(flywheel, true) // Theoretical value: true

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.41223992981176) // Theoretical value: 116.41387376247887, error: -0.0014%
    testCurvePeak(curveMetrics, 131.7792052147036) // Theoretical value: 131.73223038744894, error: 0.036%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.38139531897093, 97.33436417582539, 97.33166620189331, 97.37973687677277, 97.48158194959524, 97.63696523605176, 97.8434256330911, 98.09689100330979, 98.393637015899, 98.73136635883566, 99.10719312843503, 99.51886312196075, 99.96409692684028, 100.44069597627822, 100.94648562048678, 101.47932347782262, 102.03710670226064, 102.61777820837597, 103.21933182617067, 103.83981650180795, 104.47733957246965, 105.1300638989851, 105.79619449701568, 106.47405515779974, 107.16201924977213, 107.85851039548288, 108.56196926232951, 109.27102016704157, 109.98443620503531, 110.70074884036148, 111.41846846688713, 112.13629480655072, 112.8532224834853, 113.56813231569686, 114.27994082847727, 114.98775902353373, 115.69060992047162, 116.38756935457059, 117.0777202875106, 117.76027531985892, 118.43451544591517, 119.09952146859723, 119.75435612921865, 120.39818552564975, 121.03055015168502, 121.65073897364346, 122.25810683180316, 122.85204864409025, 123.4319235836665, 123.99713475324825, 124.54710079156212, 125.08125426242623, 125.59904004319105, 126.09991375186655, 126.58334025460499, 127.04879215227265, 127.49574833356019, 127.92369255889207, 128.33211203584506, 128.72049603648338, 129.08833453762782, 129.4351168044741, 129.76033006121725, 130.06345809217964, 130.34397985331816, 130.60136807377057, 130.83508779933072, 131.04459494761613, 131.22933480167922, 131.38873773389787, 131.5221678129892, 131.62886161168444, 131.70790174618014, 131.75877215610308, 131.7792052147036, 131.76751614873547, 131.72339874199724, 131.6474673688399, 131.5428535660085, 131.41406427034872])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.132529653574586) // Theoretical value: 51.49992685956333, error: -2.66%
    testCurvePeak(curveMetrics, 76.50937222904558) // Theoretical value: 77.29240943783363, error: -1.01%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4444444444444444, error: 4.79%
    testCurve(curveMetrics, [1.349243001037083, 4.727018830516978, 8.419846626341432, 12.348742173122277, 16.416453501492352, 20.517162707282555, 24.564843972272676, 28.49323537692722, 32.27708231223216, 35.8960964514471, 39.349719948260784, 42.63744091591265, 45.76015273626016, 48.71900017339647, 51.51535434855012, 54.15078908277087, 56.627057575413325, 58.94606969075633, 61.10987006799178, 63.12061720390056, 64.98066307977828, 66.69281075437283, 68.25877500230737, 69.68072916171022, 70.96107086277462, 72.10292131524949, 73.107392827323, 73.97403517490172, 74.70701618677033, 75.31219991910655, 75.79428261420641, 76.15252233583618, 76.38971422216603, 76.50795344178795, 76.50937222904558, 76.39662355158121, 76.1715418661309, 75.83527399744273, 75.39078156386137, 74.84179024861699, 74.18732086097968, 73.42582895698132, 72.55793397803167, 71.58923420744604, 70.52087382419994, 69.3543114094287, 68.09168954422275, 66.73373006310473, 65.2816342577048, 63.73653115456903, 62.09947788045986, 60.37145994905378, 58.55339159084032, 56.64611601788886, 54.65040566558648, 52.56696238700096, 50.39641754293264, 48.13933202464908, 45.79619619588522, 43.36742971498817, 40.85338120091369, 38.254327840479164, 35.57047476260047, 32.801954341454746, 29.948825247878325, 27.011071368826503, 23.98860049104982, 20.881242774172392, 17.688810929398493, 14.412249364066248, 11.05622282682913, 7.6380963952556655, 4.178177845903069, 0.7442146988837225])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.232186290496137) // Theoretical value: 6.272704219708949, error: -0.65%
    testCurvePeak(curveMetrics, 9.253420084365816) // Theoretical value: 9.328748108143532, error: -0.81%
    testCurvePeakPosition(curveMetrics, 0.45569620253164556) // Theoretical value: 0.45569620253164556, error: 0%
    testCurve(curveMetrics, [0.9718069709615532, 1.2719366383453112, 1.6099889744111986, 1.9807642257995521, 2.3764281498570536, 2.7872442331601377, 3.2025682997532066, 3.6137008845663594, 4.013929797856429, 4.40068186382439, 4.771867542365522, 5.127387460871448, 5.46714631661074, 5.791191297883578, 6.099595072452281, 6.392453341511892, 6.669882524485626, 6.932017471829726, 7.179009231561683, 7.411022892741514, 7.628235520207421, 7.830844014534409, 8.019090528918806, 8.193110308340552, 8.35308479344986, 8.499218185131681, 8.631786564070314, 8.750868723816597, 8.856390065888444, 8.94873101555377, 9.028440225763418, 9.095953523235107, 9.151169464806092, 9.194336874959943, 9.225634724614254, 9.245250327158022, 9.253420084365816, 9.25029929683155, 9.235974037670536, 9.210715127751651, 9.174871337755658, 9.12831433986998, 9.07085817602473, 9.002535960545277, 8.923889632567748, 8.835007744942493, 8.73601193441546, 8.627093226102742, 8.50829915046453, 8.379726320438131, 8.241464406442441, 8.093596155977496, 7.936197404072875, 7.769337088030556, 7.593077256992306, 7.407473077607431, 7.212572836114997, 7.008417930195851, 6.795042853217116, 6.572475171193572, 6.340735488114199, 6.099837393674065, 5.849787407743552, 5.59058489944391, 5.3222219996599485, 5.044683488441543, 4.757946667954626, 4.461981212952324, 4.156748999193667, 3.8422100224296925, 3.5184358364904673, 3.185866770068217, 2.8462100150509295, 2.501480487185028, 2.158386962600601, 1.8243064252906473, 1.506817044664253, 1.2132640651431617, 0.9484294475414752, 0.7155300051598348])

    testSessionStability(results, stream, 20, { dragFactor: 1e-9, spinningTime: 0.00002, driveWork: 0.01 })
  }, 300000) // Timeout in ms

  test('Totals_04: Flywheel totals over 200 strokes with random and systematic noisy data', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.systematicPlusRandomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 200, 200 * cleanSimulatorRecovery.duration + 199 * 63 / 86, 200 * cleanSimulatorRecovery.duration + 200 * 63 / 86)

    testSpinningTime(flywheel, 589.1430081633447) // Theoretical value: 589.144773045899, error: -0.00030%
    testAngularPosition(flywheel, 66745.23032061754) // Theoretical value: 66745.23032061754, error: 0%
    testTotalWork(flywheel, 104501.31735374354) // Theoretical value: 105100.10799919773, error: -0.57%
    testDeltaTime(flywheel, 0.010585727308450685) // Theoretical value: 0.010564239789346175, error: 0.20%
    testAngularVelocity(flywheel, 98.94147331583099) // Theoretical value: 99.06444105128931, error: -0.12%
    testAngularAcceleration(flywheel, -11.854190649170302) // Theoretical value: -11.764751425539709, error: 0.76%
    testTorque(flywheel, -0.011894510623541299) // Theoretical value: 0
    testDragFactor(flywheel, 119.99797294627085) // Theoretical value: 120, error: -0.0017%
    testDragFactorGoodnessOfFit(flywheel, 0.9997122137847155) // Theoretical value: 1, error: -0.029%
    testIsDragFactorReliable(flywheel, true) // Theoretical value: true
    testIsDwelling(flywheel, false) // Theoretical value: false
    testIsUnpowered(flywheel, false) // Theoretical value: true
    testIsPowered(flywheel, false) // Theoretical value: false
    testIsAboveMinimumSpeed(flywheel, true) // Theoretical value: true

    let curveMetrics = results.angularVelocityCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.42232690915918) // Theoretical value: 116.41387376247887, error: 0.0073%
    testCurvePeak(curveMetrics, 131.90392146775417) // Theoretical value: 131.73223038744894, error: 0.13%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9367088607594937, error: 1.35%
    testCurve(curveMetrics, [97.44913223413118, 97.40453495283145, 97.39741416309198, 97.43185459632696, 97.51312172018424, 97.64597293389488, 97.83297697506896, 98.06961478092671, 98.36399251208968, 98.71035322441821, 99.09588519599856, 99.51063390013223, 99.95800356754262, 100.43853589284845, 100.94560544136039, 101.48399206056274, 102.04645594354952, 102.63024614783353, 103.2324635222758, 103.84992896601034, 104.48191372162546, 105.12723442048446, 105.77807865809154, 106.43181099499634, 107.0873081125028, 107.74271217161731, 108.4059459013879, 109.08195117340074, 109.77752726221661, 110.49580798575334, 111.23736734135309, 111.99987838840025, 112.77312920012628, 113.5481609855924, 114.31833099423966, 115.06259355240763, 115.7828401111401, 116.47539830843016, 117.1417317355299, 117.7868092570643, 118.42010597096669, 119.05068901777122, 119.68838891708583, 120.33236373075488, 120.9808478123814, 121.6267942556151, 122.26476438580721, 122.88741019624285, 123.49109982974187, 124.07735576909909, 124.63869031656941, 125.18012795963296, 125.70583846337104, 126.2151734027284, 126.71239727982174, 127.19099464178362, 127.64637656512059, 128.07272241961618, 128.46732585259088, 128.83265783229217, 129.1713805394429, 129.48304033172099, 129.7743616123371, 130.0449037003782, 130.29536803266456, 130.52864629998112, 130.74338954991254, 130.94195201940784, 131.1189814724621, 131.279270688603, 131.42535853759728, 131.56037687130538, 131.68633808504092, 131.78746934525407, 131.8625175383347, 131.90392146775417, 131.90110180147167, 131.85419553064548, 131.76353157900576, 131.63067410298208])
    curveMetrics = results.angularAccelerationCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.09789439494941) // Theoretical value: 51.49992685956333, error: -2.72%
    testCurvePeak(curveMetrics, 78.33474939050153) // Theoretical value: 77.29240943783363, error: 1.35%
    testCurvePeakPosition(curveMetrics, 0.4383561643835616) // Theoretical value: 0.4444444444444444, error: -1.37%
    testCurve(curveMetrics, [1.7127658638317709, 4.9496604538617435, 8.338310520218993, 11.88203528944163, 15.641164612557313, 19.649315000765274, 23.7921102078937, 27.938922192094054, 32.00136741909462, 35.84119273279335, 39.2952230671161, 42.4764767495454, 45.54306670698742, 48.49365444572765, 51.34745702969865, 54.01474888209343, 56.4182412217043, 58.49550781151419, 60.285761746020164, 61.949613482836604, 63.47868704313304, 64.93304607816921, 66.38517691327695, 67.90243981945845, 69.5039389220471, 71.05291739056794, 72.56242976185892, 74.02937571404429, 75.3944737472157, 76.59753060852269, 77.53107856210322, 78.11370151205378, 78.33474939050153, 78.1715309511586, 77.77287477840669, 77.0929144206162, 76.21170651507515, 75.39899853668913, 74.73392653178101, 74.15931696134592, 73.63402493452921, 73.06036794326108, 72.50329611196184, 71.8970162014219, 71.23322907134715, 70.47283400124972, 69.44125517949897, 68.26370762059486, 66.87994506401172, 65.27834446051655, 63.40473040244837, 61.324531284392194, 59.12496111326872, 56.869056369763676, 54.46311348464275, 51.96032082230266, 49.394650630535274, 46.76397630252575, 44.12020552046996, 41.373468535370556, 38.645376795868145, 35.852502462369884, 33.10491518105551, 30.54428353702481, 28.115169143065696, 25.79937810583072, 23.53472366605837, 21.329876649407304, 18.962399791971983, 16.380668611673038, 13.47613523313882, 10.293950259158601, 6.903099315803435, 3.411261825894267])
    curveMetrics = results.torqueCurve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 6.235728549686006) // Theoretical value: 6.272704219708949, error: -0.59%
    testCurvePeak(curveMetrics, 9.393185453449847) // Theoretical value: 9.328748108143532, error: 0.69%
    testCurvePeakPosition(curveMetrics, 0.43037974683544306) // Theoretical value: 0.45569620253164556, error: -5.56%
    testCurve(curveMetrics, [1.0187062427813134, 1.3099458425318495, 1.6337925365592056, 1.973801595130778, 2.3304295265204074, 2.7098295739195923, 3.1154319961112362, 3.5356886575117157, 3.9577235014711003, 4.372565187622097, 4.766082822429642, 5.121715707494606, 5.450867366379496, 5.769388467731036, 6.076995985259646, 6.375739649390975, 6.6564727548924205, 6.911400686325491, 7.134211712724871, 7.328759818941306, 7.511110616752105, 7.680402420584066, 7.842455462668349, 8.004460894101845, 8.173133967354705, 8.35033979819138, 8.52259510197925, 8.691339748124614, 8.856448739754311, 9.012080903032329, 9.152237958817418, 9.266112267841745, 9.345289182086509, 9.388464462395946, 9.393185453449847, 9.373765980543272, 9.325653487202514, 9.25674653143018, 9.194074175595532, 9.145685815225416, 9.106117781585587, 9.071505153051687, 9.032351045934593, 8.99513592064085, 8.9532255175513, 8.905585493387514, 8.848141095000571, 8.763196902458533, 8.663172428606414, 8.542074119788028, 8.398507165476666, 8.227189481541341, 8.03478848900362, 7.8300087155746905, 7.6192837911024895, 7.393030761207418, 7.156426780339571, 6.912685946476672, 6.661503031090304, 6.408141374753652, 6.143679844557246, 5.8802711599974895, 5.609767549917851, 5.343168966158648, 5.09467432069443, 4.85882119542047, 4.633743167593902, 4.413286459363505, 4.198148279403391, 3.966210913935702, 3.712384899498142, 3.4259019838245237, 3.111344265801616, 2.7751174849414593, 2.427958886707906, 2.071294181432953, 1.70364557165392, 1.3333239883040324, 0.9691509058101888, 0.6291863564313052])

    testSessionStability(results, stream, 20, { dragFactor: 0.001, spinningTime: 0.00002, driveWork: 0.015 })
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

    testSpinningTime(flywheel, 47.02825967728467) // Theoretical value: 47.028259677284936, error: -5.6e-13%
    testAngularPosition(flywheel, 3436.9023630272336) // Theoretical value: 3436.9023630272336, error: 0%
    testDeltaTime(flywheel, 0.044875167427297843) // Theoretical value: 0.044875167427292695, error: 1.1e-11%
    testAngularVelocity(flywheel, 23.321017817330585) // Theoretical value: 23.32114997802584, error: -0.00057%
    testAngularAcceleration(flywheel, -0.6520210122584059) // Theoretical value: -0.6519992443127768, error: 0.0033%
    testTorque(flywheel, -0.000002918682716498977) // Theoretical value: 0
    testDragFactor(flywheel, 119.99999999999973) // Theoretical value: 120, error: -2.3e-13%
    testDragFactorGoodnessOfFit(flywheel, 1) // Theoretical value: 1, error: 0%
    testIsDwelling(flywheel, true) // Theoretical value: true
    testIsUnpowered(flywheel, true) // Theoretical value: true
    testIsPowered(flywheel, false) // Theoretical value: false
    testIsAboveMinimumSpeed(flywheel, false) // Theoretical value: false
  }, 120000)

  test('Dwell_02: Flywheel state after six strokes and a dwell with random noisy data', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.randomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    simulateStrokeChain(flywheel, stream, 6, 0, 0)

    testSpinningTime(flywheel, 47.0282288441608) // Theoretical value: 47.028259677284936, error: -0.000066%
    testAngularPosition(flywheel, 3436.9023630272336) // Theoretical value: 3436.9023630272336, error: 0%
    testDeltaTime(flywheel, 0.044851620760436584) // Theoretical value: 0.044875167427292695, error: -0.052%
    testAngularVelocity(flywheel, 23.325120724702554) // Theoretical value: 23.32114997802584, error: 0.017%
    testAngularAcceleration(flywheel, -0.6692065220331264) // Theoretical value: -0.6519992443127768, error: 2.64%
    testTorque(flywheel, -0.0016726425464797107) // Theoretical value: 0
    testDragFactor(flywheel, 120.05069188451958) // Theoretical value: 120, error: 0.042%
    testDragFactorGoodnessOfFit(flywheel, 0.9997139470898087) // Theoretical value: 1, error: -0.029%
    testIsDwelling(flywheel, false) // Theoretical value: true
    testIsUnpowered(flywheel, false) // Theoretical value: true
    testIsPowered(flywheel, false) // Theoretical value: false
    testIsAboveMinimumSpeed(flywheel, false) // Theoretical value: false
  }, 120000)

  test('Dwell_03: Flywheel state after six strokes and a dwell with systematic noisy data', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.systematicNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    simulateStrokeChain(flywheel, stream, 6, 0, 0)

    testSpinningTime(flywheel, 47.02769250471747) // Theoretical value: 47.028259677284936, error: -0.0012%
    testAngularPosition(flywheel, 3436.9023630272336) // Theoretical value: 3436.9023630272336, error: 0%
    testDeltaTime(flywheel, 0.04487548469146331) // Theoretical value: 0.044875167427292695, error: 0.00071%
    testAngularVelocity(flywheel, 23.321039030962833) // Theoretical value: 23.32114997802584, error: -0.00048%
    testAngularAcceleration(flywheel, -0.6519541462284006) // Theoretical value: -0.6519992443127768, error: -0.0069%
    testTorque(flywheel, -0.000009624719071482657) // Theoretical value: 0
    testDragFactor(flywheel, 119.97514472532187) // Theoretical value: 120, error: -0.021%
    testDragFactorGoodnessOfFit(flywheel, 0.9999306190151603) // Theoretical value: 1, error: -0.0069%
    testIsDwelling(flywheel, true) // Theoretical value: true
    testIsUnpowered(flywheel, true) // Theoretical value: true
    testIsPowered(flywheel, false) // Theoretical value: false
    testIsAboveMinimumSpeed(flywheel, false) // Theoretical value: false
  }, 120000)

  test('Dwell_04: Flywheel state after six strokes and a dwell with random and systematic noisy data', async () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.systematicPlusRandomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    simulateStrokeChain(flywheel, stream, 6, 0, 0)

    testSpinningTime(flywheel, 47.02759859364952) // Theoretical value: 47.028259677284936, error: -0.0014%
    testAngularPosition(flywheel, 3436.9023630272336) // Theoretical value: 3436.9023630272336, error: 0%
    testDeltaTime(flywheel, 0.04485212663740153) // Theoretical value: 0.044875167427292695, error: -0.051%
    testAngularVelocity(flywheel, 23.32523654702328) // Theoretical value: 23.32114997802584, error: 0.018%
    testAngularAcceleration(flywheel, -0.6698371035960555) // Theoretical value: -0.6519992443127768, error: 2.74%
    testTorque(flywheel, -0.0017393558486121508) // Theoretical value: 0
    testDragFactor(flywheel, 120.04289736188434) // Theoretical value: 120, error: 0.036%
    testDragFactorGoodnessOfFit(flywheel, 0.9996468740924205) // Theoretical value: 1, error: -0.035%
    testIsDwelling(flywheel, false) // Theoretical value: true
    testIsUnpowered(flywheel, false) // Theoretical value: true
    testIsPowered(flywheel, false) // Theoretical value: false
    testIsAboveMinimumSpeed(flywheel, false) // Theoretical value: false
  }, 120000)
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
    testAngularVelocity(flywheel, 17.532828616875356)
    testAngularAcceleration(flywheel, -0.32533603956543644)
    testTorque(flywheel, -0.011662932167506988)
    testIsDwelling(flywheel, true)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  }, 120000)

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
    testAngularVelocity(flywheel, 10.812629014185362)
    testAngularAcceleration(flywheel, -0.14022888372227768)
    testTorque(flywheel, -0.006086830919108584)
    testIsDwelling(flywheel, true)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  }, 120000)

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
    testAngularVelocity(flywheel, 10.811728616272234)
    testAngularAcceleration(flywheel, -0.14032466991921685)
    testTorque(flywheel, -0.006097743113223052)
    testIsDwelling(flywheel, true)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Theoretical_Model.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  }, 120000)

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
    testAngularVelocity(flywheel, 16.93715941660048)
    testAngularAcceleration(flywheel, 16.293553782350315)
    testTorque(flywheel, 1.6850252484342771)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, false)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Concept2_Model_C.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  }, 120000)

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
  }, 300000)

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
  }, 120000)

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
    testAngularVelocity(flywheel, 56.9142940313406)
    testAngularAcceleration(flywheel, -9.697829867037141)
    testTorque(flywheel, -1.0167810814223595)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.NordicTrack_RX800.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  }, 120000)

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
  }, 120000)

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
    testAngularVelocity(flywheel, 24.789529747820566)
    testAngularAcceleration(flywheel, -0.9709822281378222)
    testTorque(flywheel, -0.010454703746455699)
    testIsDwelling(flywheel, true)
    testIsUnpowered(flywheel, true)
    testIsPowered(flywheel, false)
    testDragFactor(flywheel, rowerProfiles.Oartec_Slider.dragFactor) // As Flywheel.js doesn't detect strokes (this is a function of Rower.js), the dragcalculation shouldn't be triggered
  }, 120000)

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
  }, 120000)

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
  }, 120000)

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
  }, 120000)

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
  }, 120000)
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
    testRecoveryDragFactor(results, 0, 121.17541312678206) // Theoretical value: 120, error: 0.98%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9406485727223571) // Theoretical value: 1, error: -5.94%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.13076607913644) // Theoretical value: 5.130708891481624, error: 0.0011%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 120.5670841433743) // Theoretical value: 120, error: 0.47%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.986403350790236) // Theoretical value: 1, error: -1.36%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.070662343908497) // Theoretical value: 8.070787957677926, error: -0.0016%
    testRecoveryAngularPosition(results, 2, 913.1562646434331) // Theoretical value: 913.1562646434331, error: 0%
    testRecoveryDragFactor(results, 2, 119.89967020714161) // Theoretical value: 120, error: -0.084%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.9998397693582225) // Theoretical value: 1, error: -0.016%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.000433367078603) // Theoretical value: 11.000133485508984, error: 0.0027%
    testRecoveryAngularPosition(results, 3, 1244.070690821558) // Theoretical value: 1245.1178883727546, error: -0.084%
    testRecoveryDragFactor(results, 3, 119.07446358478444) // Theoretical value: 120, error: -0.77%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.9470035977839162) // Theoretical value: 1, error: -5.30%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.940436006999734) // Theoretical value: 13.940211812624707, error: 0.0016%
    testRecoveryAngularPosition(results, 4, 1577.079512102076) // Theoretical value: 1578.1267096532727, error: -0.066%
    testRecoveryDragFactor(results, 4, 119.99317708053664) // Theoretical value: 120, error: -0.0057%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.973547687366899) // Theoretical value: 1, error: -2.65%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.869491269951823) // Theoretical value: 16.86955829147231, error: -0.00040%
    testRecoveryAngularPosition(results, 5, 1909.0411358313975) // Theoretical value: 1910.088333382594, error: -0.055%
    testRecoveryDragFactor(results, 5, 120.01374594139493) // Theoretical value: 120, error: 0.011%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9946557480006442) // Theoretical value: 1, error: -0.53%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.809582235362033) // Theoretical value: 19.809635879623823, error: -0.00027%
    testRecoveryAngularPosition(results, 6, 2242.0499571119153) // Theoretical value: 2243.097154663112, error: -0.047%
    testRecoveryDragFactor(results, 6, 120.02837314705293) // Theoretical value: 120, error: 0.024%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.9999984857122423) // Theoretical value: 1, error: -0.00015%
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
    testRecoveryDragFactor(results, 0, 121.17541312678206) // Theoretical value: 120, error: 0.98%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9406485727223571) // Theoretical value: 1, error: -5.94%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.13076607913644) // Theoretical value: 5.130708891481624, error: 0.0011%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 120.5670841433743) // Theoretical value: 120, error: 0.47%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.986403350790236) // Theoretical value: 1, error: -1.36%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.071029403407108) // Theoretical value: 8.070787957677926, error: 0.0030%
    testRecoveryAngularPosition(results, 2, 912.1090670922365) // Theoretical value: 913.1562646434331, error: -0.11%
    testRecoveryDragFactor(results, 2, 120.5670841433743) // Theoretical value: 120, error: 0.47%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.986403350790236) // Theoretical value: 1, error: -1.36%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.00096102046041) // Theoretical value: 11.000133485508984, error: 0.0075%
    testRecoveryAngularPosition(results, 3, 1244.070690821558) // Theoretical value: 1245.1178883727546, error: -0.084%
    testRecoveryDragFactor(results, 3, 120.2282380803587) // Theoretical value: 120, error: 0.19%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.9511967215733931) // Theoretical value: 1, error: -4.88%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.941128210726788) // Theoretical value: 13.940211812624707, error: 0.0066%
    testRecoveryAngularPosition(results, 4, 1577.079512102076) // Theoretical value: 1578.1267096532727, error: -0.066%
    testRecoveryDragFactor(results, 4, 120.05721752633696) // Theoretical value: 120, error: 0.048%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.9763955428845632) // Theoretical value: 1, error: -2.36%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.87026304436307) // Theoretical value: 16.86955829147231, error: 0.0042%
    testRecoveryAngularPosition(results, 5, 1909.0411358313975) // Theoretical value: 1910.088333382594, error: -0.055%
    testRecoveryDragFactor(results, 5, 119.98323511089428) // Theoretical value: 120, error: -0.014%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9953176212306983) // Theoretical value: 1, error: -0.47%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.810358205731024) // Theoretical value: 19.809635879623823, error: 0.0036%
    testRecoveryAngularPosition(results, 6, 2242.0499571119153) // Theoretical value: 2243.097154663112, error: -0.047%
    testRecoveryDragFactor(results, 6, 120.00035505818181) // Theoretical value: 120, error: 0.00030%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.9999991099828395) // Theoretical value: 1, error: -0.000089%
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
    testRecoveryDragFactor(results, 0, 121.17541312678206) // Theoretical value: 120, error: 0.98%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9406485727223571) // Theoretical value: 1, error: -5.94%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.13076607913644) // Theoretical value: 5.130708891481624, error: 0.0011%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 120.5670841433743) // Theoretical value: 120, error: 0.47%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.986403350790236) // Theoretical value: 1, error: -1.36%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.070662343908497) // Theoretical value: 8.070787957677926, error: -0.0016%
    testRecoveryAngularPosition(results, 2, 913.1562646434331) // Theoretical value: 913.1562646434331, error: 0%
    testRecoveryDragFactor(results, 2, 119.89967020714161) // Theoretical value: 120, error: -0.084%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.9998397693582225) // Theoretical value: 1, error: -0.016%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.000308096681941) // Theoretical value: 11.000133485508984, error: 0.0016%
    testRecoveryAngularPosition(results, 3, 1246.1650859239512) // Theoretical value: 1245.1178883727546, error: 0.084%
    testRecoveryDragFactor(results, 3, 119.23892606386686) // Theoretical value: 120, error: -0.63%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.9408527727734325) // Theoretical value: 1, error: -5.91%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.94098425110709) // Theoretical value: 13.940211812624707, error: 0.0055%
    testRecoveryAngularPosition(results, 4, 1579.1739072044693) // Theoretical value: 1578.1267096532727, error: 0.066%
    testRecoveryDragFactor(results, 4, 118.5711496408532) // Theoretical value: 120, error: -1.19%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.9718342248278838) // Theoretical value: 1, error: -2.82%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.870636703218576) // Theoretical value: 16.86955829147231, error: 0.0064%
    testRecoveryAngularPosition(results, 5, 1911.1355309337907) // Theoretical value: 1910.088333382594, error: 0.055%
    testRecoveryDragFactor(results, 5, 119.42745005985925) // Theoretical value: 120, error: -0.48%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9947883508707275) // Theoretical value: 1, error: -0.52%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.810750238524268) // Theoretical value: 19.809635879623823, error: 0.0056%
    testRecoveryAngularPosition(results, 6, 2244.1443522143086) // Theoretical value: 2243.097154663112, error: 0.047%
    testRecoveryDragFactor(results, 6, 119.99647708785328) // Theoretical value: 120, error: -0.0029%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.9999991859371129) // Theoretical value: 1, error: -0.000081%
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
    testRecoveryDragFactor(results, 0, 121.17541312678206) // Theoretical value: 120, error: 0.98%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9406485727223571) // Theoretical value: 1, error: -5.94%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.13076607913644) // Theoretical value: 5.130708891481624, error: 0.0011%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 120.5670841433743) // Theoretical value: 120, error: 0.47%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.986403350790236) // Theoretical value: 1, error: -1.36%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.071031535791102) // Theoretical value: 8.070787957677926, error: 0.0030%
    testRecoveryAngularPosition(results, 2, 914.2034621946298) // Theoretical value: 913.1562646434331, error: 0.11%
    testRecoveryDragFactor(results, 2, 120.5670841433743) // Theoretical value: 120, error: 0.47%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.986403350790236) // Theoretical value: 1, error: -1.36%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.000964026175502) // Theoretical value: 11.000133485508984, error: 0.0076%
    testRecoveryAngularPosition(results, 3, 1246.1650859239512) // Theoretical value: 1245.1178883727546, error: 0.084%
    testRecoveryDragFactor(results, 3, 119.8008585728406) // Theoretical value: 120, error: -0.17%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.9501113143647834) // Theoretical value: 1, error: -4.99%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.941738507535522) // Theoretical value: 13.940211812624707, error: 0.011%
    testRecoveryAngularPosition(results, 4, 1579.1739072044693) // Theoretical value: 1578.1267096532727, error: 0.066%
    testRecoveryDragFactor(results, 4, 118.73068985085347) // Theoretical value: 120, error: -1.06%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.9742683327776596) // Theoretical value: 1, error: -2.57%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.871426137198817) // Theoretical value: 16.86955829147231, error: 0.011%
    testRecoveryAngularPosition(results, 5, 1911.1355309337907) // Theoretical value: 1910.088333382594, error: 0.055%
    testRecoveryDragFactor(results, 5, 119.21315556868457) // Theoretical value: 120, error: -0.66%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9948624712541998) // Theoretical value: 1, error: -0.51%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.811555703366864) // Theoretical value: 19.809635879623823, error: 0.0097%
    testRecoveryAngularPosition(results, 6, 2244.1443522143086) // Theoretical value: 2243.097154663112, error: 0.047%
    testRecoveryDragFactor(results, 6, 119.98852220924532) // Theoretical value: 120, error: -0.0096%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.9999995191298723) // Theoretical value: 1, error: -0.000048%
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
    testRecoveryDragFactor(results, 0, 121.17541312678206) // Theoretical value: 120, error: 0.98%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9406485727223571) // Theoretical value: 1, error: -5.94%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.13076607913644) // Theoretical value: 5.130708891481624, error: 0.0011%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 120.5670841433743) // Theoretical value: 120, error: 0.47%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.986403350790236) // Theoretical value: 1, error: -1.36%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.070662343908497) // Theoretical value: 8.070787957677926, error: -0.0016%
    testRecoveryAngularPosition(results, 2, 913.1562646434331) // Theoretical value: 913.1562646434331, error: 0%
    testRecoveryDragFactor(results, 2, 119.89967020714161) // Theoretical value: 120, error: -0.084%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.9998397693582225) // Theoretical value: 1, error: -0.016%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 11.000383460418458) // Theoretical value: 11.000133485508984, error: 0.0023%
    testRecoveryAngularPosition(results, 3, 1246.1650859239512) // Theoretical value: 1245.1178883727546, error: 0.084%
    testRecoveryDragFactor(results, 3, 119.23892606386686) // Theoretical value: 120, error: -0.63%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.940852772773432) // Theoretical value: 1, error: -5.91%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.941059614843601) // Theoretical value: 13.940211812624707, error: 0.0061%
    testRecoveryAngularPosition(results, 4, 1579.1739072044693) // Theoretical value: 1578.1267096532727, error: 0.066%
    testRecoveryDragFactor(results, 4, 118.57114964085928) // Theoretical value: 120, error: -1.19%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.9718342248279214) // Theoretical value: 1, error: -2.82%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.870712066955083) // Theoretical value: 16.86955829147231, error: 0.0068%
    testRecoveryAngularPosition(results, 5, 1911.1355309337907) // Theoretical value: 1910.088333382594, error: 0.055%
    testRecoveryDragFactor(results, 5, 119.42745005986521) // Theoretical value: 120, error: -0.48%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9947883508707265) // Theoretical value: 1, error: -0.52%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.810825602260792) // Theoretical value: 19.809635879623823, error: 0.0060%
    testRecoveryAngularPosition(results, 6, 2244.1443522143086) // Theoretical value: 2243.097154663112, error: 0.047%
    testRecoveryDragFactor(results, 6, 119.99647708785575) // Theoretical value: 120, error: -0.0029%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.999999185937113) // Theoretical value: 1, error: -0.000081%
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
    testRecoveryDragFactor(results, 0, 121.17541312678206) // Theoretical value: 120, error: 0.98%
    testRecoveryDragFactorGoodnessOfFit(results, 0, 0.9406485727223571) // Theoretical value: 1, error: -5.94%

    // The second recovery
    testRecoverySpinningTime(results, 1, 5.13076607913644) // Theoretical value: 5.130708891481624, error: 0.0011%
    testRecoveryAngularPosition(results, 1, 580.147443362915) // Theoretical value: 580.147443362915, error: 0%
    testRecoveryDragFactor(results, 1, 120.5670841433743) // Theoretical value: 120, error: 0.47%
    testRecoveryDragFactorGoodnessOfFit(results, 1, 0.986403350790236) // Theoretical value: 1, error: -1.36%

    // The third recovery
    testRecoverySpinningTime(results, 2, 8.070992615364025) // Theoretical value: 8.070787957677926, error: 0.0025%
    testRecoveryAngularPosition(results, 2, 914.2034621946298) // Theoretical value: 913.1562646434331, error: 0.11%
    testRecoveryDragFactor(results, 2, 119.37565606208254) // Theoretical value: 120, error: -0.52%
    testRecoveryDragFactorGoodnessOfFit(results, 2, 0.9766204740751587) // Theoretical value: 1, error: -2.34%

    // The fourth recovery
    testRecoverySpinningTime(results, 3, 10.99925414943777) // Theoretical value: 11.000133485508984, error: -0.0080%
    testRecoveryAngularPosition(results, 3, 1246.1650859239512) // Theoretical value: 1245.1178883727546, error: 0.084%
    testRecoveryDragFactor(results, 3, 121.08264397652897) // Theoretical value: 120, error: 0.90%
    testRecoveryDragFactorGoodnessOfFit(results, 3, 0.9644143956665643) // Theoretical value: 1, error: -3.56%

    // The fifth recovery
    testRecoverySpinningTime(results, 4, 13.938417291594215) // Theoretical value: 13.940211812624707, error: -0.013%
    testRecoveryAngularPosition(results, 4, 1579.1739072044693) // Theoretical value: 1578.1267096532727, error: 0.066%
    testRecoveryDragFactor(results, 4, 120.52224809374404) // Theoretical value: 120, error: 0.44%
    testRecoveryDragFactorGoodnessOfFit(results, 4, 0.9897623216924128) // Theoretical value: 1, error: -1.02%

    // The sixth recovery
    testRecoverySpinningTime(results, 5, 16.867459510154067) // Theoretical value: 16.86955829147231, error: -0.012%
    testRecoveryAngularPosition(results, 5, 1911.1355309337907) // Theoretical value: 1910.088333382594, error: 0.055%
    testRecoveryDragFactor(results, 5, 120.45036725777155) // Theoretical value: 120, error: 0.38%
    testRecoveryDragFactorGoodnessOfFit(results, 5, 0.9987055686961969) // Theoretical value: 1, error: -0.13%

    // The seventh recovery
    testRecoverySpinningTime(results, 6, 19.80751798588886) // Theoretical value: 19.809635879623823, error: -0.011%
    testRecoveryAngularPosition(results, 6, 2244.1443522143086) // Theoretical value: 2243.097154663112, error: 0.047%
    testRecoveryDragFactor(results, 6, 119.99304630960957) // Theoretical value: 120, error: -0.0058%
    testRecoveryDragFactorGoodnessOfFit(results, 6, 0.9999985779911217) // Theoretical value: 1, error: -0.00014%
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

    testSpinningTime(flywheel, 13.233375354139516) // Theoretical value: 13.232308891481626, error: 0.0081%
    testAngularPosition(flywheel, 1614.7786239451536) // Theoretical value: 1614.7786239451536, error: 0%
    testAngularVelocity(flywheel, 127.68926310306081) // Theoretical value: 127.70701843860945, error: -0.014%
    testAngularAcceleration(flywheel, 0.3186298405172722) // Theoretical value: 0
  }, 120000)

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
    testDragFactor(flywheel, 121.17541312674142) // Theoretical value: 120, error: 0.98%

    // The drive continues as a flat line
    for (let i = 0; i < 1000; i++) {
      flywheel.pushValue(0.0082)
    }

    testSpinningTime(flywheel, 10.304661331393968) // Theoretical value: 10.302964314816881, error: 0.016%
    testAngularPosition(flywheel, 1282.8170002158322) // Theoretical value: 1282.8170002158322, error: 0%
    testAngularVelocity(flywheel, 127.7845484934635) // Theoretical value: 127.70701843860945, error: 0.061%
    testAngularAcceleration(flywheel, 0.1002438195571059) // Theoretical value: 0
  }, 60000)
})

/**
 * Datapoints outside the range of normal operation. Each flywheel is compared with a reference flywheel that only gets the datapoints it has to accept,
 * so a skipped datapoint may leave no trace in any of the reported values
 */
describe('Test of Flywheel input handling', () => {
  test('Input_01: Datapoints that aren\'t a positive number or exceed maximumStrokeTimeBeforePause are skipped', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const flywheel = createFlywheel(settings)
    const reference = createFlywheel(settings)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicNoise)
    const invalidDatapoints = [NaN, 0, -0.01, undefined as unknown as number, Infinity, -Infinity, settings.maximumStrokeTimeBeforePause + 0.001]

    flywheel.maintainStateAndMetrics()
    reference.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    reference.markRecoveryPhaseStart()
    let impulse = 0
    while (impulse < stream.currentDt.length) {
      markPhases(flywheel, stream, impulse - 12, 3)
      markPhases(reference, stream, impulse - 12, 3)
      if (impulse % 50 === 3) { flywheel.pushValue(invalidDatapoints[Math.floor(impulse / 50) % invalidDatapoints.length]) }
      flywheel.pushValue(stream.currentDt[impulse])
      reference.pushValue(stream.currentDt[impulse])
      testIdenticalState(flywheel, reference, `impulse ${impulse}`)
      impulse++
    }
    testIsDragFactorReliable(reference, true)
  }, 120000)

  test('Input_02: Datapoints below minimumTimeBetweenImpulses are skipped at startup and in a pause, and accepted otherwise', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const flywheel = createFlywheel(settings)
    const reference = createFlywheel(settings)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.noNoise)
    const shortDatapoint = settings.minimumTimeBetweenImpulses * 0.8

    flywheel.maintainStateAndMetrics()
    reference.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    reference.markRecoveryPhaseStart()
    let impulse = 0
    while (impulse < 400) {
      markPhases(flywheel, stream, impulse - 12, 3)
      markPhases(reference, stream, impulse - 12, 3)
      if (impulse === 100) {
        flywheel.maintainStateOnly()
        reference.maintainStateOnly()
      }
      if (impulse === 120) {
        flywheel.maintainStateAndMetrics()
        reference.maintainStateAndMetrics()
      }
      // In the startup, with an incomplete flank, and in the pause, with a complete one
      if (impulse === 5 || impulse === 110) { flywheel.pushValue(shortDatapoint) }
      flywheel.pushValue(stream.currentDt[impulse])
      reference.pushValue(stream.currentDt[impulse])
      testIdenticalState(flywheel, reference, `impulse ${impulse}`)
      impulse++
    }

    // With a complete flank while maintaining metrics, the datapoint is accepted. Once it has left the flank, the flywheel is one impulse ahead
    flywheel.pushValue(shortDatapoint)
    while (impulse < 413) {
      flywheel.pushValue(stream.currentDt[impulse])
      reference.pushValue(stream.currentDt[impulse])
      impulse++
    }
    assert.closeTo(flywheel.angularPosition() - reference.angularPosition(), Math.PI / 3, 1e-9, 'The accepted datapoint should add one impulse to the angular position')
    assert.closeTo(flywheel.spinningTime() - reference.spinningTime(), shortDatapoint, 1e-9, 'The accepted datapoint should add its currentDt to the spinning time')
  }, 120000)

  test('Input_03: Datapoints above maximumTimeBetweenImpulses, but below maximumStrokeTimeBeforePause, are accepted', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const flywheel = createFlywheel(settings)
    const reference = createFlywheel(settings)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.noNoise)
    const longDatapoint = settings.maximumTimeBetweenImpulses * 2

    flywheel.maintainStateAndMetrics()
    reference.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    reference.markRecoveryPhaseStart()
    let impulse = 0
    while (impulse < 400) {
      markPhases(flywheel, stream, impulse - 12, 3)
      markPhases(reference, stream, impulse - 12, 3)
      flywheel.pushValue(stream.currentDt[impulse])
      reference.pushValue(stream.currentDt[impulse])
      impulse++
    }
    flywheel.pushValue(longDatapoint)
    while (impulse < 413) {
      flywheel.pushValue(stream.currentDt[impulse])
      reference.pushValue(stream.currentDt[impulse])
      impulse++
    }
    assert.closeTo(flywheel.angularPosition() - reference.angularPosition(), Math.PI / 3, 1e-9, 'The accepted datapoint should add one impulse to the angular position')
    assert.closeTo(flywheel.spinningTime() - reference.spinningTime(), longDatapoint, 1e-9, 'The accepted datapoint should add its currentDt to the spinning time')
  }, 120000)
})

/**
 * The settings that switch the automatic adjustments off
 */
describe('Test of Flywheel configuration options', () => {
  test('Config_01: With autoAdjustDragFactor off, the drag factor stays fixed and the cyclic error filter is off', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model, { autoAdjustDragFactor: false, dragFactor: 120 })
    const flywheel = createFlywheel(settings)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 7), 6, fuzzing.systematicNoise)

    testIsDragFactorReliable(flywheel, true)
    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 7, 0, 0)

    let recovery = 0
    while (recovery < results.dragFactor.length) {
      testRecoveryDragFactor(results, recovery, 120)
      testRecoveryDragFactorGoodnessOfFit(results, recovery, undefined)
      recovery++
    }
    assert.strictEqual(results.dragFactor.length, 7)
    testIsDragFactorReliable(flywheel, true)

    // Without the filter, the flywheel uses the raw currentDt, so the spinning time is their sum
    const lastDatapoint = stream.currentDt.length - 13
    let rawSpinningTime = 0
    let datapoint = 0
    while (datapoint <= lastDatapoint) {
      rawSpinningTime += stream.currentDt[datapoint]
      datapoint++
    }
    testDeltaTime(flywheel, stream.currentDt[lastDatapoint])
    testSpinningTime(flywheel, rawSpinningTime)
  }, 120000)

  test('Config_02: With autoAdjustRecoverySlope off, minimumRecoverySlope stays fixed and the drag calculation is unaffected', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const flywheel = createFlywheel(deepMerge(settings, { autoAdjustRecoverySlope: false }))
    const reference = createFlywheel(settings)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 7), 6, fuzzing.noNoise)

    flywheel.maintainStateAndMetrics()
    reference.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    reference.markRecoveryPhaseStart()
    let differences = 0
    let impulse = 0
    while (impulse < stream.currentDt.length) {
      markPhases(flywheel, stream, impulse - 12, 7)
      markPhases(reference, stream, impulse - 12, 7)
      flywheel.pushValue(stream.currentDt[impulse])
      reference.pushValue(stream.currentDt[impulse])
      testDragFactor(flywheel, reference.dragFactor() * 1000000)
      // The fixed minimumRecoverySlope lies below the adjusted one, so the flywheel is unpowered at least as often, and powered at most as often
      assert.isTrue(!reference.isUnpowered() || flywheel.isUnpowered(), `isUnpowered at impulse ${impulse} should be true, as it is for the reference`)
      assert.isTrue(!flywheel.isPowered() || reference.isPowered(), `isPowered at impulse ${impulse} should be false, as it is for the reference`)
      if (flywheel.isUnpowered() !== reference.isUnpowered()) { differences++ }
      impulse++
    }
    assert.isAbove(differences, 0, 'The fixed minimumRecoverySlope should make a difference in isUnpowered')
  }, 120000)
})

/**
 * reset() starts a new session, and softReset() is what SessionManager.js calls at a pause: after maintainStateOnly() and closing the open recovery,
 * like Rower.js does in a pause. A flywheel after a reset() behaves like a new flywheel. A softReset() keeps the totals and the drag factor
 */
describe('Test of Flywheel resets', () => {
  test('Reset_01: After a reset(), the flywheel behaves exactly like a new one', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const flywheel = createFlywheel(settings)
    const reference = createFlywheel(settings)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 7), 6, fuzzing.systematicPlusRandomNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    simulateStrokeChain(flywheel, stream, 7, 0, 0)
    flywheel.reset()
    testIdenticalState(flywheel, reference, 'after the reset')

    // The session ended in a recovery, so without a marked phase, the flywheel should be back in its drive
    flywheel.maintainStateAndMetrics()
    reference.maintainStateAndMetrics()
    let impulse = 0
    while (impulse < 300) {
      flywheel.pushValue(stream.currentDt[impulse])
      reference.pushValue(stream.currentDt[impulse])
      testIdenticalState(flywheel, reference, `impulse ${impulse} after the reset`)
      impulse++
    }
    flywheel.reset()
    reference.reset()

    flywheel.maintainStateAndMetrics()
    reference.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    reference.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 7, 0, 0)
    const referenceResults = simulateStrokeChain(reference, stream, 7, 0, 0)
    assert.deepStrictEqual(results.spinningTime, referenceResults.spinningTime)
    assert.deepStrictEqual(results.angularPosition, referenceResults.angularPosition)
    assert.deepStrictEqual(results.totalWork, referenceResults.totalWork)
    assert.deepStrictEqual(results.dragFactor, referenceResults.dragFactor)
    assert.deepStrictEqual(results.dragFactorGoodnessOfFit, referenceResults.dragFactorGoodnessOfFit)
    testIdenticalState(flywheel, reference, 'at the end of the session after the reset')
  }, 120000)

  test('Reset_02: After a softReset(), the flywheel keeps its totals and drag factor, and starts its flank and filter anew', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const flywheel = createFlywheel(settings)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 7), 6, fuzzing.systematicNoise)

    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    simulateStrokeChain(flywheel, stream, 7, 0, 0)
    flywheel.maintainStateOnly()
    flywheel.markRecoveryPhaseCompleted()
    const pausedSpinningTime = flywheel.spinningTime()
    const pausedAngularPosition = flywheel.angularPosition()
    const pausedTotalWork = flywheel.totalWork()
    const pausedDragFactor = flywheel.dragFactor() * 1000000
    const pausedDragFactorGoodnessOfFit = flywheel.dragFactorGoodnessOfFit()
    flywheel.softReset()
    testSpinningTime(flywheel, pausedSpinningTime)
    testAngularPosition(flywheel, pausedAngularPosition)
    testTotalWork(flywheel, pausedTotalWork)
    testDragFactor(flywheel, pausedDragFactor)
    testIsDragFactorReliable(flywheel, true)
    testDragFactorGoodnessOfFit(flywheel, pausedDragFactorGoodnessOfFit)
    testDeltaTime(flywheel, 0)
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    testTorque(flywheel, 0)
    testIsDwelling(flywheel, false)
    testIsUnpowered(flywheel, false)
    testIsPowered(flywheel, false)
    testIsAboveMinimumSpeed(flywheel, false)

    // As Rower.js restarts: the flank is filled before the metrics are maintained again
    let impulse = 0
    while (impulse < 12) {
      flywheel.pushValue(stream.currentDt[impulse])
      impulse++
    }
    flywheel.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    // Until the first recovery has trained it, the filter passes the raw currentDt, so the totals continue with the raw datapoints
    let rawSpinningTime = pausedSpinningTime
    while (!markPhases(flywheel, stream, impulse - 12, 7)) {
      flywheel.pushValue(stream.currentDt[impulse])
      testDeltaTime(flywheel, stream.currentDt[impulse - 12])
      rawSpinningTime += stream.currentDt[impulse - 12]
      assert.closeTo(flywheel.spinningTime(), rawSpinningTime, 1e-9, `spinningTime at impulse ${impulse}`)
      assert.closeTo(flywheel.angularPosition(), pausedAngularPosition + (impulse - 11) * Math.PI / 3, 1e-9, `angularPosition at impulse ${impulse}`)
      impulse++
    }
    // The first recovery adjusts the drag factor that was kept, instead of replacing the profile's
    assert.closeTo(flywheel.dragFactor() * 1000000, theoreticalDragFactor, 0.01 * theoreticalDragFactor, 'The drag factor should stay close to the truth')
  }, 120000)

  test('Reset_03: After a softReset(), the recovery slope returns to the profile\'s', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const flywheel = createFlywheel(settings)
    const paused = createFlywheel(settings)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.noNoise)
    // A spin-down whose currentDt rise with a slope of 0.0012: above the profile's minimumRecoverySlope of 0.0007, but below the 0.00125 of the
    // drag factor of 120 the flywheels learn. Its deceleration fits a drag factor of 114.8, so the torque stays below minimumForceBeforeStroke
    const spinDown = [0.01]
    while (spinDown.length < 30) { spinDown.push(spinDown[spinDown.length - 1] / (1 - 0.0012)) }

    flywheel.maintainStateAndMetrics()
    paused.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    paused.markRecoveryPhaseStart()
    simulateStrokeChain(flywheel, stream, 3, 0, 0)
    simulateStrokeChain(paused, stream, 3, 0, 0)
    flywheel.maintainStateOnly()
    paused.maintainStateOnly()
    flywheel.markRecoveryPhaseCompleted()
    paused.markRecoveryPhaseCompleted()
    flywheel.softReset()

    let impulse = 0
    while (impulse < spinDown.length) {
      flywheel.pushValue(spinDown[impulse])
      paused.pushValue(spinDown[impulse])
      impulse++
    }
    testIsUnpowered(flywheel, true)
    testIsUnpowered(paused, false)
  }, 120000)
})

/**
 * Rower.js ends a recovery that turns into a dwell with maintainStateOnly() and markRecoveryPhaseCompleted(): the spin-down of a pause isn't a
 * reliable recovery, so it may not change the drag factor. A recovery can also be completed without any data, as a session may start that way
 */
describe('Test of Flywheel phase handling', () => {
  test('Pause_01: A recovery that ends in a pause doesn\'t change the drag factor, and the totals freeze during the pause', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const flywheel = createFlywheel(settings)
    const reference = createFlywheel(settings)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 6, cleanSimulatorDwell), 6, fuzzing.systematicNoise)
    const dwellEnd = findImpulse(stream, 6 * (cleanSimulatorRecovery.duration + 63 / 86) + 8)

    flywheel.maintainStateAndMetrics()
    reference.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    reference.markRecoveryPhaseStart()
    let impulse = 0
    while (impulse < dwellEnd) {
      markPhases(flywheel, stream, impulse - 12, 6)
      markPhases(reference, stream, impulse - 12, 6)
      flywheel.pushValue(stream.currentDt[impulse])
      reference.pushValue(stream.currentDt[impulse])
      impulse++
    }
    flywheel.maintainStateOnly()
    // From here on, the metrics are no longer maintained, even before the next push
    testAngularVelocity(flywheel, 0)
    testAngularAcceleration(flywheel, 0)
    testTorque(flywheel, 0)
    flywheel.markRecoveryPhaseCompleted()
    testDragFactor(flywheel, reference.dragFactor() * 1000000)
    testDragFactorGoodnessOfFit(flywheel, reference.dragFactorGoodnessOfFit())

    const pausedSpinningTime = flywheel.spinningTime()
    const pausedAngularPosition = flywheel.angularPosition()
    const pausedTotalWork = flywheel.totalWork()
    while (impulse < dwellEnd + 50) {
      flywheel.pushValue(stream.currentDt[impulse])
      testSpinningTime(flywheel, pausedSpinningTime)
      testAngularPosition(flywheel, pausedAngularPosition)
      testTotalWork(flywheel, pausedTotalWork)
      testDeltaTime(flywheel, 0)
      testAngularVelocity(flywheel, 0)
      testAngularAcceleration(flywheel, 0)
      testTorque(flywheel, 0)
      impulse++
    }
    flywheel.maintainStateAndMetrics()
    flywheel.pushValue(stream.currentDt[impulse])
    assert.closeTo(flywheel.angularPosition(), pausedAngularPosition + Math.PI / 3, 1e-9, 'angularPosition should continue after the pause')
  }, 120000)

  test('Phase_01: Completing a recovery without any datapoints changes nothing', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const flywheel = createFlywheel(settings)
    const reference = createFlywheel(settings)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicNoise)

    flywheel.markRecoveryPhaseCompleted()
    flywheel.markRecoveryPhaseStart()
    flywheel.markRecoveryPhaseCompleted()
    testIdenticalState(flywheel, reference, 'after completing the empty recoveries')

    flywheel.maintainStateAndMetrics()
    reference.maintainStateAndMetrics()
    flywheel.markRecoveryPhaseStart()
    reference.markRecoveryPhaseStart()
    const results = simulateStrokeChain(flywheel, stream, 3, 0, 0)
    const referenceResults = simulateStrokeChain(reference, stream, 3, 0, 0)
    assert.deepStrictEqual(results.dragFactor, referenceResults.dragFactor)
    testIdenticalState(flywheel, reference, 'at the end of the session')
  }, 120000)
})

/**
 * The work adds the torque of each datapoint in the drive times the angle between impulses, and leaves out a negative torque, as the rower can't take
 * energy from the flywheel
 */
describe('Test of Flywheel work', () => {
  test('Work_01: The work is the sum of the positive torques in the drive times the angle between impulses', () => {
    const settings = deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model)
    const flywheel = createFlywheel(settings)
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.noNoise)
    const angleBetweenImpulses = (2 * Math.PI) / settings.numOfImpulsesPerRevolution
    let expectedWork = 0
    let negativeTorques = 0

    // Without a marked recovery the flywheel stays in its drive, and with the profile's drag factor of 68 the recoveries have a negative torque
    flywheel.maintainStateAndMetrics()
    let impulse = 0
    while (impulse < stream.currentDt.length) {
      flywheel.pushValue(stream.currentDt[impulse])
      expectedWork += Math.max(flywheel.torque() * angleBetweenImpulses, 0)
      if (flywheel.torque() < 0) { negativeTorques++ }
      testTotalWork(flywheel, expectedWork)
      impulse++
    }
    assert.isAbove(negativeTorques, 0, 'The recoveries should have a negative torque')
  }, 120000)
})

/**
 * Interval sessions of 200 strokes of the theoretical model, paused four times halfway a recovery for three strokes and restarted at a catch, as
 * Rower.js and SessionManager.js do: maintainStateOnly(), markRecoveryPhaseCompleted() and softReset() at the pause, maintainStateAndMetrics() at the
 * restart. The impulses continue during the pauses, so the magnets stay aligned. The totals freeze during each pause and continue with the datapoints
 * the flywheel handles after the restart, which also gives their truth. The cyclic error filter learns anew after each restart, the drag factor
 * continues, and from the 20th recovery after a restart the bounds of Totals_01 to _04 apply
 */
describe('Stress test of the Flywheel in interval sessions', () => {
  test('STRESS_01: Interval session of 200 strokes with four pauses, with clean data', () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.noNoise)
    const results = simulateIntervalSession(flywheel, stream, 200, [40, 80, 120, 160], 3)

    testIntervalSession(results, 0, { dragFactor: 1e-10, spinningTime: 1e-10, driveWork: 0.01 })
  }, 600000)

  test('STRESS_02: Interval session of 200 strokes with four pauses, with random and systematic noisy data', () => {
    const flywheel = createFlywheel(deepMerge(rowerProfiles.DEFAULT, rowerProfiles.Theoretical_Model))
    const stream = createImpulseStream(createStrokeChain(cleanSimulatorDrive, 200), 6, fuzzing.systematicPlusRandomNoise)
    const results = simulateIntervalSession(flywheel, stream, 200, [40, 80, 120, 160], 3)

    testIntervalSession(results, 20, { dragFactor: 0.001, spinningTime: 0.00002, driveWork: 0.015 })
  }, 600000)
})

interface datapointStream {
  currentDt: number[]
  time: number[]
}

interface strokeChainResults {
  datapoint: number[]
  spinningTime: number[]
  angularPosition: number[]
  totalWork: number[]
  dragFactor: number[]
  dragFactorGoodnessOfFit: Array<number | undefined>
  nonFiniteValues: number
  angularVelocityCurve: CurveMetrics
  angularAccelerationCurve: CurveMetrics
  torqueCurve: CurveMetrics
}

interface stabilityBounds {
  dragFactor: number
  spinningTime: number
  driveWork: number
}

interface intervalSessionResults {
  spinningTime: number[]
  expectedSpinningTime: number[]
  angularPosition: number[]
  expectedAngularPosition: number[]
  totalWork: number[]
  dragFactor: number[]
  recoveriesSinceRestart: number[]
  changesDuringPauses: number
  nonFiniteValues: number
}

const theoreticalDragFactor = 120
const theoreticalDriveWork = 525.5005399959887
const theoreticalAngleBetweenImpulses = Math.PI / 3

/**
 * @description Feeds the impulses of a stroke chain to the flywheel, and marks the phases at the true phase boundaries, as Rower.js would. The flywheel
 * handles the datapoint that leaves its flank, 12 impulses behind the one pushed as its reset adds a datapoint at 0, and reports the state of that
 * datapoint after the push. So a phase is marked just before the push that hands its first datapoint to the flywheel. At each completed recovery the
 * drag calculation and the totals are recorded, with the datapoint that the next push hands over. The curves hold the datapoints between recordStart
 * and recordEnd
 */
function simulateStrokeChain (flywheel: Flywheel, stream: Readonly<datapointStream>, numberOfStrokes: Readonly<number>, recordStart: Readonly<number>, recordEnd: Readonly<number>): strokeChainResults {
  const results: strokeChainResults = {
    datapoint: [],
    spinningTime: [],
    angularPosition: [],
    totalWork: [],
    dragFactor: [],
    dragFactorGoodnessOfFit: [],
    nonFiniteValues: 0,
    angularVelocityCurve: createCurveMetrics(0.000000001),
    angularAccelerationCurve: createCurveMetrics(0.000000001),
    torqueCurve: createCurveMetrics(0.000000001)
  }
  let impulse = 0
  while (impulse < stream.currentDt.length) {
    const datapoint = impulse - 12
    if (markPhases(flywheel, stream, datapoint, numberOfStrokes)) {
      results.datapoint.push(datapoint)
      results.spinningTime.push(flywheel.spinningTime())
      results.angularPosition.push(flywheel.angularPosition())
      results.totalWork.push(flywheel.totalWork())
      results.dragFactor.push(flywheel.dragFactor() * 1000000)
      results.dragFactorGoodnessOfFit.push(flywheel.dragFactorGoodnessOfFit())
    }
    flywheel.pushValue(stream.currentDt[impulse])
    if (!isFiniteState(flywheel)) { results.nonFiniteValues++ }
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
 * @description Marks the phase change at the datapoint that the next push hands over to the flywheel, as Rower.js would
 * @returns whether a recovery was completed
 */
function markPhases (flywheel: Flywheel, stream: Readonly<datapointStream>, datapoint: Readonly<number>, numberOfStrokes: Readonly<number>): boolean {
  if (datapoint < 0) { return false }
  const isRecovery = isRecoveryDatapoint(stream, datapoint, numberOfStrokes)
  const wasRecovery = (datapoint === 0 || isRecoveryDatapoint(stream, datapoint - 1, numberOfStrokes))
  if (isRecovery && !wasRecovery) {
    flywheel.markRecoveryPhaseStart()
  }
  if (!isRecovery && wasRecovery) {
    flywheel.markRecoveryPhaseCompleted()
    return true
  }
  return false
}

/**
 * @description A datapoint belongs to a recovery when its whole time step lies within it: the step that crosses the catch belongs to the drive.
 * The recovery after the last drive lasts until the end of the chain, as it can be the dwell
 */
function isRecoveryDatapoint (stream: Readonly<datapointStream>, datapoint: Readonly<number>, numberOfStrokes: Readonly<number>): boolean {
  const stepStart = (datapoint > 0 ? stream.time[datapoint - 1] : 0)
  const cycleDuration = cleanSimulatorRecovery.duration + 63 / 86
  const recovery = Math.floor(stepStart / cycleDuration)
  return (recovery >= numberOfStrokes || stream.time[datapoint] <= recovery * cycleDuration + cleanSimulatorRecovery.duration)
}

/**
 * @description An undefined, NaN or infinite value makes the sum NaN or infinite
 */
function isFiniteState (flywheel: Readonly<Flywheel>): boolean {
  return Number.isFinite(flywheel.spinningTime() + flywheel.totalWork() + flywheel.deltaTime() + flywheel.angularPosition() + flywheel.angularVelocity() + flywheel.angularAcceleration() + flywheel.torque() + flywheel.dragFactor())
}

/**
 * @description Feeds a stroke chain to the flywheel as an interval session: at each of the pausedStrokes, the session pauses halfway the recovery after
 * that stroke's drive, and restarts at the catch pauseLength strokes later. The truth of the totals is that of the datapoints the flywheel handles
 * while it maintains its metrics, as that is what the totals count
 */
function simulateIntervalSession (flywheel: Flywheel, stream: Readonly<impulseStream>, numberOfStrokes: Readonly<number>, pausedStrokes: Readonly<number[]>, pauseLength: Readonly<number>): intervalSessionResults {
  const cycleDuration = cleanSimulatorRecovery.duration + 63 / 86
  const results: intervalSessionResults = {
    spinningTime: [],
    expectedSpinningTime: [],
    angularPosition: [],
    expectedAngularPosition: [],
    totalWork: [],
    dragFactor: [],
    recoveriesSinceRestart: [],
    changesDuringPauses: 0,
    nonFiniteValues: 0
  }
  let pause = 0
  let isPaused = false
  let recoveriesSinceRestart = 0
  let expectedSpinningTime = 0
  let expectedImpulses = -1
  let pausedSpinningTime = 0
  let pausedAngularPosition = 0
  let pausedTotalWork = 0

  flywheel.maintainStateAndMetrics()
  flywheel.markRecoveryPhaseStart()
  let impulse = 0
  while (impulse < stream.currentDt.length) {
    const datapoint = impulse - 12
    if (isPaused) {
      if (!isRecoveryDatapoint(stream, datapoint, numberOfStrokes) && isRecoveryDatapoint(stream, datapoint - 1, numberOfStrokes) && stream.time[datapoint] > (pausedStrokes[pause] + pauseLength) * cycleDuration) {
        // Rower.js restarts in its drive phase, so the recovery stays closed
        flywheel.maintainStateAndMetrics()
        isPaused = false
        recoveriesSinceRestart = 0
        pause++
      }
    } else if (pause < pausedStrokes.length && datapoint >= 0 && stream.time[datapoint] > pausedStrokes[pause] * cycleDuration + cleanSimulatorRecovery.duration / 2) {
      flywheel.maintainStateOnly()
      flywheel.markRecoveryPhaseCompleted()
      flywheel.softReset()
      isPaused = true
      pausedSpinningTime = flywheel.spinningTime()
      pausedAngularPosition = flywheel.angularPosition()
      pausedTotalWork = flywheel.totalWork()
    } else if (markPhases(flywheel, stream, datapoint, numberOfStrokes)) {
      recoveriesSinceRestart++
      results.spinningTime.push(flywheel.spinningTime())
      results.expectedSpinningTime.push(expectedSpinningTime)
      results.angularPosition.push(flywheel.angularPosition())
      results.expectedAngularPosition.push(Math.max(expectedImpulses, 0) * theoreticalAngleBetweenImpulses)
      results.totalWork.push(flywheel.totalWork())
      results.dragFactor.push(flywheel.dragFactor() * 1000000)
      results.recoveriesSinceRestart.push(recoveriesSinceRestart)
    }
    flywheel.pushValue(stream.currentDt[impulse])
    if (isPaused) {
      if (flywheel.spinningTime() !== pausedSpinningTime || flywheel.angularPosition() !== pausedAngularPosition || flywheel.totalWork() !== pausedTotalWork) { results.changesDuringPauses++ }
    } else if (datapoint >= -1) {
      expectedImpulses++
      if (datapoint >= 0) { expectedSpinningTime += stream.time[datapoint] - (datapoint > 0 ? stream.time[datapoint - 1] : 0) }
    }
    if (!isFiniteState(flywheel)) { results.nonFiniteValues++ }
    impulse++
  }
  return results
}

/**
 * @description Checks every completed recovery of a stroke chain of the theoretical model against its truth. From settledRecovery on, the drag factor and
 * the cyclic error filter have settled, so the bounds must hold for the rest of the session, and the work per drive may not drift
 */
function testSessionStability (results: Readonly<strokeChainResults>, stream: Readonly<datapointStream>, settledRecovery: Readonly<number>, bounds: Readonly<stabilityBounds>): void {
  assert.strictEqual(results.nonFiniteValues, 0, `The flywheel reported ${results.nonFiniteValues} times a value that isn't finite`)
  let recovery = 0
  while (recovery < results.dragFactor.length) {
    const datapoint = results.datapoint[recovery]
    const expectedSpinningTime = (datapoint > 0 ? stream.time[datapoint - 1] : 0)
    assert.closeTo(results.angularPosition[recovery], datapoint * theoreticalAngleBetweenImpulses, 1e-9, `angularPosition at the end of recovery ${recovery}`)
    if (recovery >= settledRecovery) {
      assert.isAtMost(Math.abs(results.dragFactor[recovery] / theoreticalDragFactor - 1), bounds.dragFactor, `Drag factor after recovery ${recovery} is ${results.dragFactor[recovery]}`)
      assert.isAtMost(Math.abs(results.spinningTime[recovery] / expectedSpinningTime - 1), bounds.spinningTime, `spinningTime at the end of recovery ${recovery} is ${results.spinningTime[recovery]}, the truth ${expectedSpinningTime}`)
    }
    if (recovery > settledRecovery) {
      const driveWork = results.totalWork[recovery] - results.totalWork[recovery - 1]
      assert.isAtMost(Math.abs(driveWork / theoreticalDriveWork - 1), bounds.driveWork, `Work of drive ${recovery} is ${driveWork} J`)
    }
    recovery++
  }
  const lastRecovery = results.totalWork.length - 1
  const firstMeanWork = (results.totalWork[settledRecovery + 20] - results.totalWork[settledRecovery]) / 20
  const lastMeanWork = (results.totalWork[lastRecovery] - results.totalWork[lastRecovery - 20]) / 20
  assert.isAtMost(Math.abs(lastMeanWork / firstMeanWork - 1), 0.001, `The mean work of the last 20 drives, ${lastMeanWork} J, should match that of the first 20 settled drives, ${firstMeanWork} J`)
}

/**
 * @description Checks an interval session like testSessionStability. The work between the last recovery before a pause and the first after it
 * spans the pause, so it is left out
 */
function testIntervalSession (results: Readonly<intervalSessionResults>, settledRecovery: Readonly<number>, bounds: Readonly<stabilityBounds>): void {
  assert.strictEqual(results.changesDuringPauses, 0, `The totals changed ${results.changesDuringPauses} times during a pause`)
  assert.strictEqual(results.nonFiniteValues, 0, `The flywheel reported ${results.nonFiniteValues} times a value that isn't finite`)
  let block = 0
  let firstBlockWork = 0
  let firstBlockDrives = 0
  let blockWork = 0
  let blockDrives = 0
  let recovery = 0
  while (recovery < results.dragFactor.length) {
    assert.closeTo(results.angularPosition[recovery], results.expectedAngularPosition[recovery], 1e-9, `angularPosition at the end of recovery ${recovery}`)
    if (results.recoveriesSinceRestart[recovery] > settledRecovery) {
      assert.isAtMost(Math.abs(results.dragFactor[recovery] / theoreticalDragFactor - 1), bounds.dragFactor, `Drag factor after recovery ${recovery} is ${results.dragFactor[recovery]}`)
      assert.isAtMost(Math.abs(results.spinningTime[recovery] / results.expectedSpinningTime[recovery] - 1), bounds.spinningTime, `spinningTime at the end of recovery ${recovery} is ${results.spinningTime[recovery]}, the truth ${results.expectedSpinningTime[recovery]}`)
    }
    if (recovery > 0 && results.recoveriesSinceRestart[recovery] < results.recoveriesSinceRestart[recovery - 1]) {
      block++
      blockWork = 0
      blockDrives = 0
    }
    if (recovery > 0 && results.recoveriesSinceRestart[recovery - 1] > settledRecovery && results.recoveriesSinceRestart[recovery] === results.recoveriesSinceRestart[recovery - 1] + 1) {
      const driveWork = results.totalWork[recovery] - results.totalWork[recovery - 1]
      assert.isAtMost(Math.abs(driveWork / theoreticalDriveWork - 1), bounds.driveWork, `Work of drive ${recovery} is ${driveWork} J`)
      if (block === 0) {
        firstBlockWork += driveWork
        firstBlockDrives++
      }
      blockWork += driveWork
      blockDrives++
    }
    recovery++
  }
  assert.strictEqual(block, 4, 'The session should have restarted four times')
  assert.isAtMost(Math.abs((blockWork / blockDrives) / (firstBlockWork / firstBlockDrives) - 1), 0.001, `The mean work of the settled drives after the last restart, ${blockWork / blockDrives} J, should match that before the first pause, ${firstBlockWork / firstBlockDrives} J`)
}

/**
 * @description Compares every reported value of the flywheel with that of the reference flywheel
 */
function testIdenticalState (flywheel: Readonly<Flywheel>, reference: Readonly<Flywheel>, moment: Readonly<string>): void {
  assert.strictEqual(flywheel.spinningTime(), reference.spinningTime(), `spinningTime at ${moment}`)
  assert.strictEqual(flywheel.totalWork(), reference.totalWork(), `totalWork at ${moment}`)
  assert.strictEqual(flywheel.deltaTime(), reference.deltaTime(), `deltaTime at ${moment}`)
  assert.strictEqual(flywheel.angularPosition(), reference.angularPosition(), `angularPosition at ${moment}`)
  assert.strictEqual(flywheel.angularVelocity(), reference.angularVelocity(), `angularVelocity at ${moment}`)
  assert.strictEqual(flywheel.angularAcceleration(), reference.angularAcceleration(), `angularAcceleration at ${moment}`)
  assert.strictEqual(flywheel.torque(), reference.torque(), `torque at ${moment}`)
  assert.strictEqual(flywheel.dragFactor(), reference.dragFactor(), `dragFactor at ${moment}`)
  assert.strictEqual(flywheel.dragFactorIsReliable(), reference.dragFactorIsReliable(), `dragFactorIsReliable at ${moment}`)
  assert.strictEqual(flywheel.dragFactorGoodnessOfFit(), reference.dragFactorGoodnessOfFit(), `dragFactorGoodnessOfFit at ${moment}`)
  assert.strictEqual(flywheel.isDwelling(), reference.isDwelling(), `isDwelling at ${moment}`)
  assert.strictEqual(flywheel.isAboveMinimumSpeed(), reference.isAboveMinimumSpeed(), `isAboveMinimumSpeed at ${moment}`)
  assert.strictEqual(flywheel.isUnpowered(), reference.isUnpowered(), `isUnpowered at ${moment}`)
  assert.strictEqual(flywheel.isPowered(), reference.isPowered(), `isPowered at ${moment}`)
}

/**
 * @description The impulses as the flywheel receives them when the sensor misses the given impulse: its currentDt merges with the next one, so from
 * then on the flywheel attributes every impulse to the previous magnet
 */
function createMissedImpulseStream (stream: Readonly<datapointStream>, impulse: Readonly<number>): datapointStream {
  const currentDt: number[] = []
  const time: number[] = []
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
function createStrayImpulseStream (stream: Readonly<datapointStream>, impulse: Readonly<number>, strayDeltaTime: Readonly<number>): datapointStream {
  const currentDt: number[] = []
  const time: number[] = []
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
function findImpulse (stream: Readonly<datapointStream>, moment: Readonly<number>): number {
  let impulse = 0
  while (impulse < stream.time.length && stream.time[impulse] < moment) {
    impulse++
  }
  return impulse
}

function testDeltaTime (flywheel: Readonly<Flywheel>, expectedValue: Readonly<number>) {
  assert.strictEqual(flywheel.deltaTime(), expectedValue, `deltaTime should be ${expectedValue} sec at ${flywheel.spinningTime()} sec, is ${flywheel.deltaTime()}`)
}

function testSpinningTime (flywheel: Readonly<Flywheel>, expectedValue: Readonly<number>) {
  assert.strictEqual(flywheel.spinningTime(), expectedValue, `spinningTime should be ${expectedValue} sec at ${flywheel.spinningTime()} sec, is ${flywheel.spinningTime()}`)
}

function testAngularPosition (flywheel: Readonly<Flywheel>, expectedValue: Readonly<number>) {
  assert.strictEqual(flywheel.angularPosition(), expectedValue, `angularPosition should be ${expectedValue} Radians at ${flywheel.spinningTime()} sec, is ${flywheel.angularPosition()}`)
}

function testAngularVelocity (flywheel: Readonly<Flywheel>, expectedValue: Readonly<number>) {
  assert.strictEqual(flywheel.angularVelocity(), expectedValue, `angularVelocity should be ${expectedValue} Radians/sec at ${flywheel.spinningTime()} sec, is ${flywheel.angularVelocity()}`)
}

function testAngularAcceleration (flywheel: Readonly<Flywheel>, expectedValue: Readonly<number>) {
  assert.strictEqual(flywheel.angularAcceleration(), expectedValue, `angularAcceleration should be ${expectedValue} Radians/sec^2 at ${flywheel.spinningTime()} sec, is ${flywheel.angularAcceleration()}`)
}

function testTorque (flywheel: Readonly<Flywheel>, expectedValue: Readonly<number>) {
  assert.strictEqual(flywheel.torque(), expectedValue, `Torque should be ${expectedValue} N/M at ${flywheel.spinningTime()} sec, is ${flywheel.torque()}`)
}

function testDragFactor (flywheel: Readonly<Flywheel>, expectedValue: Readonly<number>) {
  assert.strictEqual(flywheel.dragFactor() * 1000000, expectedValue, `Drag Factor should be ${expectedValue} N*m*s^2 at ${flywheel.spinningTime()} sec, is ${flywheel.dragFactor() * 1000000}`)
}

function testDragFactorGoodnessOfFit (flywheel: Readonly<Flywheel>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(flywheel.dragFactorGoodnessOfFit(), expectedValue, `Drag Factor goodness of fit should be ${expectedValue} at ${flywheel.spinningTime()} sec, is ${flywheel.dragFactorGoodnessOfFit()}`)
}

function testIsDragFactorReliable (flywheel: Readonly<Flywheel>, expectedValue: Readonly<boolean>) {
  assert.strictEqual(flywheel.dragFactorIsReliable(), expectedValue, `Drag Factor should be ${expectedValue} at ${flywheel.spinningTime()} sec, is ${flywheel.dragFactorIsReliable()}`)
}

function testIsDwelling (flywheel: Readonly<Flywheel>, expectedValue: Readonly<boolean>) {
  assert.strictEqual(flywheel.isDwelling(), expectedValue, `isDwelling should be ${expectedValue} at ${flywheel.spinningTime()} sec, is ${flywheel.isDwelling()}`)
}

function testIsUnpowered (flywheel: Readonly<Flywheel>, expectedValue: Readonly<boolean>) {
  assert.strictEqual(flywheel.isUnpowered(), expectedValue, `isUnpowered should be ${expectedValue} at ${flywheel.spinningTime()} sec, is ${flywheel.isUnpowered()}`)
}

function testIsPowered (flywheel: Readonly<Flywheel>, expectedValue: Readonly<boolean>) {
  assert.strictEqual(flywheel.isPowered(), expectedValue, `isPowered should be ${expectedValue} at ${flywheel.spinningTime()} sec, is ${flywheel.isPowered()}`)
}

function testIsAboveMinimumSpeed (flywheel: Readonly<Flywheel>, expectedValue: Readonly<boolean>) {
  assert.strictEqual(flywheel.isAboveMinimumSpeed(), expectedValue, `isAboveMinimumSpeed should be ${expectedValue} at ${flywheel.spinningTime()} sec, is ${flywheel.isAboveMinimumSpeed()}`)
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

function testTotalWork (flywheel: Readonly<Flywheel>, expectedValue: Readonly<number>) {
  assert.strictEqual(flywheel.totalWork(), expectedValue, `totalWork should be ${expectedValue} Joules at ${flywheel.spinningTime()} sec, is ${flywheel.totalWork()}`)
}

function testRecoverySpinningTime (results: Readonly<strokeChainResults>, recovery: Readonly<number>, expectedValue: Readonly<number>) {
  assert.strictEqual(results.spinningTime[recovery], expectedValue, `spinningTime at the end of recovery ${recovery} should be ${expectedValue} sec, is ${results.spinningTime[recovery]}`)
}

function testRecoveryAngularPosition (results: Readonly<strokeChainResults>, recovery: Readonly<number>, expectedValue: Readonly<number>) {
  assert.strictEqual(results.angularPosition[recovery], expectedValue, `angularPosition at the end of recovery ${recovery} should be ${expectedValue} Radians, is ${results.angularPosition[recovery]}`)
}

function testRecoveryDragFactor (results: Readonly<strokeChainResults>, recovery: Readonly<number>, expectedValue: Readonly<number>) {
  assert.strictEqual(results.dragFactor[recovery], expectedValue, `Drag Factor after recovery ${recovery} should be ${expectedValue}, is ${results.dragFactor[recovery]}`)
}

function testRecoveryDragFactorGoodnessOfFit (results: Readonly<strokeChainResults>, recovery: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(results.dragFactorGoodnessOfFit[recovery], expectedValue, `Drag Factor goodness of fit after recovery ${recovery} should be ${expectedValue}, is ${results.dragFactorGoodnessOfFit[recovery]}`)
}
