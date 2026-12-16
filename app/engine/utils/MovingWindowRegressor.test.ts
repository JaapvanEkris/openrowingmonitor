/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file Tests of the movingRegressor object:
 * - Initialisation, startup and the integration with the TSQuadraticSeries on quadratic, cubic and fifth-order functions (Alg_Integration_01 to _05)
 * - The first and second derivatives of the basic curves of BasicCurves.ts and of the impulses of a stroke chain, with the four noise variants
 * - Input_01: invalid datapoints, which are ignored without shifting the flank, invalid and negative weights, which count as 0.01, and a missing
 *   weight, which counts as 1
 * - Coefficients_01 and ProjectY_01: the coefficients, derivatives and projections at every position of a flank on a parabola, and just beyond it,
 *   and the projection of y values with two, one and no roots, on a straight line and on a horizontal line
 * - Position_01: positions that don't exist
 * - Weights_01: a datapoint without weight, which leaves every result unchanged
 * - Edge_01 to _03: being stuck in position, in time, and in both
 * - Reset: a reset after a full flank, and the reuse of the regressor after a reset, against a fresh regressor
 * - Reference_01 to _03: seeded sequences, compared after every push with a reference that recalculates each flank: flanks of 3, 12 (the
 *   Flywheel's) and 7 datapoints, the last with a reset halfway
 *
 * Test coverage:
 *  - Statement coverage: 100%
 *  - Branch coverge: 98.59%
 *  - Function coverage: 100%
 *  - Line coverage: 100%
 */
// @vitest-environment node
import { test, assert, describe } from 'vitest'
import { alps, artificialStroke, camel, cleanSimulatorDrive, cleanSimulatorRecovery, createImpulseStream, createStrokeChain, dromedaryLeft, dromedaryRight, parabola, pyramid, fuzzing } from './BasicCurves.ts'
import type { curveSimulator, fuzzingFunction, impulseStream } from './BasicCurves.ts'
import { createCurveMetrics } from './CurveMetrics.ts'
import type { CurveAndMetrics, CurveMetrics } from './CurveMetrics.ts'
import { createMovingRegressor } from './MovingWindowRegressor.ts'
import type { MovingRegressor } from './MovingWindowRegressor.ts'
import { createTSQuadraticSeries } from './TSQuadraticSeries.ts'

function flywheelPosition (position: number): number {
  return ((position * Math.PI) / 3)
}

describe('Initialisation of the Moving Regressor object', () => {
  /**
   * @description Test behaviour for no datapoints
   */
  test('Correct movingRegressor behaviour at initialisation', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
  })
})

describe('Test of the Moving Regressor object during pushes', () => {
  /**
   * @todo Test behaviour for one datapoint
   */
  /**
   * @description Test of the integration of the underlying FullTSQuadraticEstimator object
   * This uses the same data as the function y = 2 x^2 + 4 * x
   */
  test('Test of startup behaviour of the movingRegressor object for quadratic function f(x) = 2 * x^2 + 4 * x, flanklength = 4', () => {
    const flankLength = 4
    const movingRegressor = createMovingRegressor(flankLength)

    movingRegressor.push(0, flywheelPosition(0)) // Datapoint 0
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.234341433963188, flywheelPosition(1)) // Datapoint 1
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.430803114057485, flywheelPosition(2)) // Datapoint 2
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.603370302455080, flywheelPosition(3)) // Datapoint 3
    testFirstDerivative(movingRegressor, 3.9999999999999933)
    testSecondDerivative(movingRegressor, 4.000000000000056)
  })

  /**
   * @todo Test behaviour for perfect upgoing flank
   */

  /**
   * @todo Test behaviour for perfect downgoing flank
   */
})

describe('Test of the Moving Regressor object in basic quadratic equations', () => {
  /**
   * @description Test of the integration of the underlying TSQuadraticEstimator object
   * This uses the same data as the function y = 2 x^2 + 4 * x
   */
  test('Alg_Integration_01: Test of correct algorithmic integration of TSQuadraticEstimator and movingRegressor object for quadratic function f(x) = 2 * x^2 + 4 * x', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)

    movingRegressor.push(0, flywheelPosition(0)) // Datapoint 0
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.234341433963188, flywheelPosition(1)) // Datapoint 1
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.430803114057485, flywheelPosition(2)) // Datapoint 2
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.603370302455080, flywheelPosition(3)) // Datapoint 3
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.759089282098323, flywheelPosition(4)) // Datapoint 4
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.902102488824273, flywheelPosition(5)) // Datapoint 5
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(1.035090330572530, flywheelPosition(6)) // Datapoint 6
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(1.159905421352540, flywheelPosition(7)) // Datapoint 7
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(1.27789161392424, flywheelPosition(8)) // Datapoint 8
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(1.39006045538281, flywheelPosition(9)) // Datapoint 9
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(1.4971959786895, flywheelPosition(10)) // Datapoint 10
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(1.59992048562668, flywheelPosition(11)) // Datapoint 11
    testFirstDerivative(movingRegressor, 4.000000000000013) // Values from Datapoint 0 are now passsing through
    testSecondDerivative(movingRegressor, 3.9999999999999925)
    movingRegressor.push(1.69873772478535, flywheelPosition(12)) // Datapoint 12
    testFirstDerivative(movingRegressor, 4.937365735852763) // Values from Datapoint 1 are now passsing through
    testSecondDerivative(movingRegressor, 3.9999999999999916)
    movingRegressor.push(1.79406229042552, flywheelPosition(13)) // Datapoint 13
    testFirstDerivative(movingRegressor, 5.7232124562299465) // Values from Datapoint 2 are now passsing through
    testSecondDerivative(movingRegressor, 3.999999999999983)
    movingRegressor.push(1.88624026345282, flywheelPosition(14)) // Datapoint 14
    testFirstDerivative(movingRegressor, 6.413481209820322) // Values from Datapoint 3 are now passsing through
    testSecondDerivative(movingRegressor, 3.999999999999973)
    movingRegressor.push(1.97556408668583, flywheelPosition(15)) // Datapoint 15
    testFirstDerivative(movingRegressor, 7.036357128393287) // Values from Datapoint 4 are now passsing through
    testSecondDerivative(movingRegressor, 3.9999999999999742)
    movingRegressor.push(2.06228352860619, flywheelPosition(16)) // Datapoint 16
    testFirstDerivative(movingRegressor, 7.608409955297077) // Values from Datapoint 5 are now passsing through
    testSecondDerivative(movingRegressor, 3.9999999999999805)
    movingRegressor.push(2.14661392375536, flywheelPosition(17)) // Datapoint 17
    testFirstDerivative(movingRegressor, 8.140361322290106) // Values from Datapoint 6 are now passsing through
    testSecondDerivative(movingRegressor, 3.9999999999999853)
    movingRegressor.push(2.22874247359082, flywheelPosition(18)) // Datapoint 18
    testFirstDerivative(movingRegressor, 8.639621685410138) // Values from Datapoint 7 are now passsing through
    testSecondDerivative(movingRegressor, 4.000000000000005)
    movingRegressor.push(2.30883313818749, flywheelPosition(19)) // Datapoint 19
    testFirstDerivative(movingRegressor, 9.111566455696929) // Values from Datapoint 8 are now passsing through
    testSecondDerivative(movingRegressor, 4.000000000000032)
    movingRegressor.push(2.38703048583357, flywheelPosition(20)) // Datapoint 20
    testFirstDerivative(movingRegressor, 9.560241821531205) // Values from Datapoint 9 are now passsing through
    testSecondDerivative(movingRegressor, 4.000000000000049)
    movingRegressor.push(2.46346275966182, flywheelPosition(21)) // Datapoint 21
    testFirstDerivative(movingRegressor, 9.98878391475797) // Values from Datapoint 10 are now passsing through
    testSecondDerivative(movingRegressor, 4.0000000000000595)
    movingRegressor.push(2.53824434757728, flywheelPosition(22)) // Datapoint 22
    testFirstDerivative(movingRegressor, 10.399681942506698) // Values from Datapoint 11 are now passsing through
    testSecondDerivative(movingRegressor, 4.000000000000068)
    movingRegressor.push(2.61147779153643, flywheelPosition(23)) // Datapoint 23
    testFirstDerivative(movingRegressor, 10.794950899141392) // Values from Datapoint 12 are now passsing through
    testSecondDerivative(movingRegressor, 4.000000000000071)
    movingRegressor.push(2.68325543702296, flywheelPosition(24)) // Datapoint 24
    testFirstDerivative(movingRegressor, 11.176249161702092) // Values from Datapoint 13 are now passsing through
    testSecondDerivative(movingRegressor, 4.000000000000046)
    movingRegressor.push(2.75366079846827, flywheelPosition(25)) // Datapoint 25
    testFirstDerivative(movingRegressor, 11.544961053811312) // Values from Datapoint 14 are now passsing through
    testSecondDerivative(movingRegressor, 4.000000000000035)
    movingRegressor.push(2.82276969821042, flywheelPosition(26)) // Datapoint 26
    testFirstDerivative(movingRegressor, 11.902256346743362) // Values from Datapoint 15 are now passsing through
    testSecondDerivative(movingRegressor, 4.0000000000000195)
    movingRegressor.push(2.89065122327279, flywheelPosition(27)) // Datapoint 27
    testFirstDerivative(movingRegressor, 12.249134114424812) // Values from Datapoint 16 are now passsing through
    testSecondDerivative(movingRegressor, 3.9999999999999956)
    movingRegressor.push(2.95736853436123, flywheelPosition(28)) // Datapoint 28
    testFirstDerivative(movingRegressor, 12.586455695021494) // Values from Datapoint 17 are now passsing through
    testSecondDerivative(movingRegressor, 3.9999999999999707)
    movingRegressor.push(3.02297955405576, flywheelPosition(29)) // Datapoint 29
    testFirstDerivative(movingRegressor, 12.914969894363328) // Values from Datapoint 18 are now passsing through
    testSecondDerivative(movingRegressor, 3.999999999999961)
    movingRegressor.push(3.08753755553988, flywheelPosition(30)) // Datapoint 30
    testFirstDerivative(movingRegressor, 13.235332552749997) // Values from Datapoint 19 are now passsing through
    testSecondDerivative(movingRegressor, 3.999999999999946)
    movingRegressor.push(3.15109166889232, flywheelPosition(31)) // Datapoint 31
    testFirstDerivative(movingRegressor, 13.548121943334298) // Values from Datapoint 20 are now passsing through
    testSecondDerivative(movingRegressor, 3.9999999999999494)
  })
})

describe('Test of the Moving Regressor object in approximation higher order equations', () => {
  /**
   * @description Test of the integration of the underlying FullTSQuadraticEstimator object
   * The data follows the function y = X^3 + 2 * x^2 + 4 * x
   * To test if multiple quadratic regressions can decently approximate a cubic function
   */
  test('Alg_Integration_02: Test of correct algorithmic integration of FullTSQuadraticEstimator and movingRegressor object for cubic function f(x) = X^3 + 2 * x^2 + 4 * x (noisefree)', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)

    movingRegressor.push(0, flywheelPosition(0)) // Datapoint 0
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.231815755285445, flywheelPosition(1)) // Datapoint 1
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.41798587349477, flywheelPosition(2)) // Datapoint 2
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.573659684819169, flywheelPosition(3)) // Datapoint 3
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.707924094678216, flywheelPosition(4)) // Datapoint 4
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.826414402971124, flywheelPosition(5)) // Datapoint 5
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.932810595231392, flywheelPosition(6)) // Datapoint 6
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(1.02963328885463, flywheelPosition(7)) // Datapoint 7
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(1.11868033498976, flywheelPosition(8)) // Datapoint 8
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(1.20127811057228, flywheelPosition(9)) // Datapoint 9
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(1.27843316652448, flywheelPosition(10)) // Datapoint 10
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(1.35092771853781, flywheelPosition(11)) // Datapoint 11
    testFirstDerivative(movingRegressor, 3.161918034819259) // Datapoint 0, Theoretical value: 4
    testSecondDerivative(movingRegressor, 7.251030903075475) // Datapoint 0, Theoretical value: 4
    movingRegressor.push(1.41938205529707, flywheelPosition(12)) // Datapoint 12
    testFirstDerivative(movingRegressor, 4.795017218822007) // Datapoint 1, Theoretical value: 5.088478654, error: -6,64%
    testSecondDerivative(movingRegressor, 7.324931987847055) // Datapoint 1, Theoretical value: 5.390894532, error: 38,46%
    movingRegressor.push(1.48429666701973, flywheelPosition(13)) // Datapoint 13
    testFirstDerivative(movingRegressor, 6.098616528981548) // Datapoint 2, Theoretical value: 6.196080065, error: -2,14%
    testSecondDerivative(movingRegressor, 7.6561045683954765) // Datapoint 2, Theoretical value: 6.507915241, error: 18,21%
    movingRegressor.push(1.54608149753959, flywheelPosition(14)) // Datapoint 14
    testFirstDerivative(movingRegressor, 7.261045139237177) // Datapoint 3, Theoretical value: 7.281895041, error: -0,79%
    testSecondDerivative(movingRegressor, 8.125127495540696) // Datapoint 3,  Theoretical value: 7.441958109, error: 9,49%
    movingRegressor.push(1.60507676311623, flywheelPosition(15)) // Datapoint 15
    testFirstDerivative(movingRegressor, 8.335452313764025) // Datapoint 4, Theoretical value: 8.33516595, error: -0,42%
    testSecondDerivative(movingRegressor, 8.591085536724766) // Datapoint 4, Theoretical value: 8.247544568, error: 4,32%
    movingRegressor.push(1.66156809465495, flywheelPosition(16)) // Datapoint 16
    testFirstDerivative(movingRegressor, 9.34619801868055) // Datapoint 5, Theoretical value: 9.354539908, error: -0,44%
    testSecondDerivative(movingRegressor, 9.058162881022819) // Datapoint 5, Theoretical value: 8.958486418, error: 1,06%
    movingRegressor.push(1.71579776502858, flywheelPosition(17)) // Datapoint 17
    testFirstDerivative(movingRegressor, 10.314972131493393) // Datapoint 6, Theoretical value: 10.3416492, error: -0,56%
    testSecondDerivative(movingRegressor, 9.531782375541846) // Datapoint 6, Theoretical value: 9.596863571, error: -0,95%
    movingRegressor.push(1.76797315746226, flywheelPosition(18)) // Datapoint 18
    testFirstDerivative(movingRegressor, 11.25302645231061) // Datapoint 7, Theoretical value: 11.29896728, error: -0,68%
    testSecondDerivative(movingRegressor, 10.006689897351245) // Datapoint 7, Theoretical value: 10.17779973, error: -2,15%
    movingRegressor.push(1.81827325164023, flywheelPosition(19)) // Datapoint 19
    testFirstDerivative(movingRegressor, 12.167114512670171) // Datapoint 8, Theoretical value: 12.22905842, error: -0,76%
    testSecondDerivative(movingRegressor, 10.47992650635247) // Datapoint 8, Theoretical value: 10.71208201, error: -2,78%
    movingRegressor.push(1.86685366056842, flywheelPosition(20)) // Datapoint 20
    testFirstDerivative(movingRegressor, 13.062289354590174) // Datapoint 9, Theoretical value: 13.13431974, error: -0,79%
    testSecondDerivative(movingRegressor, 10.945741910040528) // Datapoint 9, Theoretical value: 11.20766866, error: -3,03%
    movingRegressor.push(1.91385059111525, flywheelPosition(21)) // Datapoint 21
    testFirstDerivative(movingRegressor, 13.940750926159179) // Datapoint 10, Theoretical value: 14.01690675, error: -0,78%
    testSecondDerivative(movingRegressor, 11.403650678499757) // Datapoint 10, Theoretical value: 11.670599, error: -2,98%
    movingRegressor.push(1.95938399371638, flywheelPosition(22)) // Datapoint 22
    testFirstDerivative(movingRegressor, 14.8066949829334) // Datapoint 11, Theoretical value: 14.87872798, error: -0,69%
    testSecondDerivative(movingRegressor, 11.856689688594766) // Datapoint 11, Theoretical value: 12.10556631, error: -2,69%
    movingRegressor.push(2.00356009326199, flywheelPosition(23)) // Datapoint 23
    testFirstDerivative(movingRegressor, 15.659331443869455) // Datapoint 12, Theoretical value: 15.72146448, error: -0,57%
    testSecondDerivative(movingRegressor, 12.303309061358213) // Datapoint 12, Theoretical value: 12.51629233, error: -2,22%
    movingRegressor.push(2.04647344207189, flywheelPosition(24)) // Datapoint 24
    testFirstDerivative(movingRegressor, 16.492736769012758) // Datapoint 13, Theoretical value: 16.54659646, error: -0,47%
    testSecondDerivative(movingRegressor, 12.721354618927618) // Datapoint 13, Theoretical value: 12.90578, error: -1,86%
    movingRegressor.push(2.08820859973702, flywheelPosition(25)) // Datapoint 25
    testFirstDerivative(movingRegressor, 17.307691210729043) // Datapoint 14, Theoretical value: 17.35542998, error: -0,40%
    testSecondDerivative(movingRegressor, 13.113972551052122) // Datapoint 14, Theoretical value: 13.27648899, error: -1,59%
    movingRegressor.push(2.12884151869732, flywheelPosition(26)) // Datapoint 26
    testFirstDerivative(movingRegressor, 18.106493986725905) // Datapoint 15, Theoretical value: 18.1491213, error: -0,34%
    testSecondDerivative(movingRegressor, 13.486098587090314) // Datapoint 15, Theoretical value: 13.63046058, error: -1,38%
    movingRegressor.push(2.1684406955958, flywheelPosition(27)) // Datapoint 27
    testFirstDerivative(movingRegressor, 18.890426542395595) // Datapoint 16, Theoretical value: 18.92869798, error: -0,29%
    testSecondDerivative(movingRegressor, 13.840428977177096) // Datapoint 16, Theoretical value: 13.96940857, error: -1,20%
    movingRegressor.push(2.20706813459232, flywheelPosition(28)) // Datapoint 28
    testFirstDerivative(movingRegressor, 19.660398675998472) // Datapoint 17, Theoretical value: 19.69507697, error: -0,26%
    testSecondDerivative(movingRegressor, 14.178743620220505) // Datapoint 17, Theoretical value: 14.29478659, error: -1,06%
    movingRegressor.push(2.24478015850658, flywheelPosition(29)) // Datapoint 29
    testFirstDerivative(movingRegressor, 20.41744737019314) // Datapoint 18, Theoretical value: 20.44907989, error: -0,23%
    testSecondDerivative(movingRegressor, 14.502790132817758) // Datapoint 18, Theoretical value: 14.60783894, error: -0,94%
    movingRegressor.push(2.28162809590139, flywheelPosition(30)) // Datapoint 30
    testFirstDerivative(movingRegressor, 21.16237626736313) // Datapoint 19, Theoretical value: 21.19144586, error: -0,20%
    testSecondDerivative(movingRegressor, 14.813903373332982) // Datapoint 19, Theoretical value: 14.90963951, error: -0,83%
    movingRegressor.push(2.31765886632097, flywheelPosition(31)) // Datapoint 31
    testFirstDerivative(movingRegressor, 21.895970768480787) // Datapoint 20, Theoretical value: , error: %
    testSecondDerivative(movingRegressor, 15.113402988994972) // Datapoint 20, Theoretical value: , error: %
  })

  /**
   * @description Test of the integration of the underlying FullTSQuadraticEstimator object
   * The data follows the function y = X^3 + 2 * x^2 + 4 * x with a +/-0.0001 sec injected noise in currentDt
   * To test if multiple quadratic regressions can decently approximate a cubic function with noise
   * Please note: theoretical values are based on the perfect function (i.e. without noise)
   */
  test('Alg_Integration_03: Test of correct algorithmic integration of TSQuadraticEstimator and movingRegressor object for cubic function f(x) = X^3 + 2 * x^2 + 4 * x with +/- 0.0001 error', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)

    movingRegressor.push(0, flywheelPosition(0)) // Datapoint 0
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.231815755285445, flywheelPosition(1)) // Datapoint 1
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.41798587349477, flywheelPosition(2)) // Datapoint 2
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.573659684819169, flywheelPosition(3)) // Datapoint 3
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.707924094678216, flywheelPosition(4)) // Datapoint 4
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.826414402971124, flywheelPosition(5)) // Datapoint 5
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.932810595231392, flywheelPosition(6)) // Datapoint 6
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(1.02963328885463, flywheelPosition(7)) // Datapoint 7
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(1.11868033498976, flywheelPosition(8)) // Datapoint 8
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(1.20127811057228, flywheelPosition(9)) // Datapoint 9
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(1.27843316652448, flywheelPosition(10)) // Datapoint 10
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(1.35092771853781, flywheelPosition(11)) // Datapoint 11
    testFirstDerivative(movingRegressor, 3.161918034819259) // Datapoint 0, Theoretical value: 4
    testSecondDerivative(movingRegressor, 7.251030903075475) // Datapoint 0, Theoretical value: 4
    movingRegressor.push(1.41938205529707, flywheelPosition(12)) // Datapoint 12
    testFirstDerivative(movingRegressor, 4.795017218822007) // Datapoint 1, Theoretical value: 5.088478654, error: -5.77%
    testSecondDerivative(movingRegressor, 7.324931987847055) // Datapoint 1, Theoretical value: 5.390894532, error: 35.88%
    movingRegressor.push(1.48429666701973, flywheelPosition(13)) // Datapoint 13
    testFirstDerivative(movingRegressor, 6.098616528981548) // Datapoint 2, Theoretical value: 6.196080065, error: -1.57%
    testSecondDerivative(movingRegressor, 7.6561045683954765) // Datapoint 2, Theoretical value: 6.507915241, error: 17.64%
    movingRegressor.push(1.54608149753959, flywheelPosition(14)) // Datapoint 14
    testFirstDerivative(movingRegressor, 7.261045139237177) // Datapoint 3, Theoretical value: 7.281895041, error: -0.29%
    testSecondDerivative(movingRegressor, 8.125127495540696) // Datapoint 3, Theoretical value: 7.441958109, error: 9.18%
    movingRegressor.push(1.60507676311623, flywheelPosition(15)) // Datapoint 15
    testFirstDerivative(movingRegressor, 8.335452313764025) // Datapoint 4, Theoretical value: 8.33516595, error: 0.0034%
    testSecondDerivative(movingRegressor, 8.591085536724766) // Datapoint 4, Theoretical value: 8.247544568, error: 4.17%
    movingRegressor.push(1.66156809465495, flywheelPosition(16)) // Datapoint 16
    testFirstDerivative(movingRegressor, 9.34619801868055) // Datapoint 5, Theoretical value: 9.354539908, error: -0.089%
    testSecondDerivative(movingRegressor, 9.058162881022819) // Datapoint 5, Theoretical value: 8.958486418, error: 1.11%
    movingRegressor.push(1.71579776502858, flywheelPosition(17)) // Datapoint 17
    testFirstDerivative(movingRegressor, 10.314972131493393) // Datapoint 6, Theoretical value: 10.3416492, error: -0.26%
    testSecondDerivative(movingRegressor, 9.531782375541846) // Datapoint 6, Theoretical value: 9.596863571, error: -0.68%
    movingRegressor.push(1.76797315746226, flywheelPosition(18)) // Datapoint 18
    testFirstDerivative(movingRegressor, 11.25302645231061) // Datapoint 7, Theoretical value: 11.29896728, error: -0.41%
    testSecondDerivative(movingRegressor, 10.006689897351245) // Datapoint 7, Theoretical value: 10.17779973, error: -1.68%
    movingRegressor.push(1.81827325164023, flywheelPosition(19)) // Datapoint 19
    testFirstDerivative(movingRegressor, 12.167114512670171) // Datapoint 8, Theoretical value: 12.22905842, error: -0.51%
    testSecondDerivative(movingRegressor, 10.47992650635247) // Datapoint 8, Theoretical value: 10.71208201, error: -2.17%
    movingRegressor.push(1.86685366056842, flywheelPosition(20)) // Datapoint 20
    testFirstDerivative(movingRegressor, 13.062289354590174) // Datapoint 9, Theoretical value: 13.13431974, error: -0.55%
    testSecondDerivative(movingRegressor, 10.945741910040528) // Datapoint 9, Theoretical value: 11.20766866, error: -2.34%
    movingRegressor.push(1.91385059111525, flywheelPosition(21)) // Datapoint 21
    testFirstDerivative(movingRegressor, 13.940750926159179) // Datapoint 10, Theoretical value: 14.01690675, error: -0.54%
    testSecondDerivative(movingRegressor, 11.403650678499757) // Datapoint 10, Theoretical value: 11.670599, error: -2.29%
    movingRegressor.push(1.95938399371638, flywheelPosition(22)) // Datapoint 22
    testFirstDerivative(movingRegressor, 14.8066949829334) // Datapoint 11, Theoretical value: 14.87872798, error: -0.48%
    testSecondDerivative(movingRegressor, 11.856689688594766) // Datapoint 11, Theoretical value: 12.10556631, error: -2.06%
    movingRegressor.push(2.00356009326199, flywheelPosition(23)) // Datapoint 23
    testFirstDerivative(movingRegressor, 15.659331443869455) // Datapoint 12, Theoretical value: 15.72146448, error: -0.40%
    testSecondDerivative(movingRegressor, 12.303309061358213) // Datapoint 12, Theoretical value: 12.51629233, error: -1.70%
    movingRegressor.push(2.04647344207189, flywheelPosition(24)) // Datapoint 24
    testFirstDerivative(movingRegressor, 16.492736769012758) // Datapoint 13, Theoretical value: 16.54659646, error: -0.33%
    testSecondDerivative(movingRegressor, 12.721354618927618) // Datapoint 13, Theoretical value: 12.90578, error: -1.43%
    movingRegressor.push(2.08820859973702, flywheelPosition(25)) // Datapoint 25
    testFirstDerivative(movingRegressor, 17.307691210729043) // Datapoint 14, Theoretical value: 17.35542998, error: -0.28%
    testSecondDerivative(movingRegressor, 13.113972551052122) // Datapoint 14, Theoretical value: 13.27648899, error: -1.22%
    movingRegressor.push(2.12884151869732, flywheelPosition(26)) // Datapoint 26
    testFirstDerivative(movingRegressor, 18.106493986725905) // Datapoint 15, Theoretical value: 18.1491213, error: -0.23%
    testSecondDerivative(movingRegressor, 13.486098587090314) // Datapoint 15, Theoretical value: 13.63046058, error: -1.06%
    movingRegressor.push(2.1684406955958, flywheelPosition(27)) // Datapoint 27
    testFirstDerivative(movingRegressor, 18.890426542395595) // Datapoint 16, Theoretical value: 18.92869798, error: -0.20%
    testSecondDerivative(movingRegressor, 13.840428977177096) // Datapoint 16, Theoretical value: 13.96940857, error: -0.92%
    movingRegressor.push(2.20706813459232, flywheelPosition(28)) // Datapoint 28
    testFirstDerivative(movingRegressor, 19.660398675998472) // Datapoint 17, Theoretical value: 19.69507697, error: -0.18%
    testSecondDerivative(movingRegressor, 14.178743620220505) // Datapoint 17, Theoretical value: 14.29478659, error: -0.81%
    movingRegressor.push(2.24478015850658, flywheelPosition(29)) // Datapoint 29
    testFirstDerivative(movingRegressor, 20.41744737019314) // Datapoint 18, Theoretical value: 20.44907989, error: -0.15%
    testSecondDerivative(movingRegressor, 14.502790132817758) // Datapoint 18, Theoretical value: 14.60783894, error: -0.72%
    movingRegressor.push(2.28162809590139, flywheelPosition(30)) // Datapoint 30
    testFirstDerivative(movingRegressor, 21.16237626736313) // Datapoint 19, Theoretical value: 21.19144586, error: -0.14%
    testSecondDerivative(movingRegressor, 14.813903373332982) // Datapoint 19, Theoretical value: 14.90963951, error: -0.64%
    movingRegressor.push(2.31765886632097, flywheelPosition(31)) // Datapoint 31
    testFirstDerivative(movingRegressor, 21.895970768480787) // Datapoint 20, Theoretical value: 21.92284241, error: -0.12%
    testSecondDerivative(movingRegressor, 15.113402988994972) // Datapoint 20, Theoretical value: 15.20112196, error: -0.58%
  })

  /**
   * @description Test of the integration of the underlying FullTSQuadraticEstimator object
   * The data follows the function y = (x + 3,22398390803294)^3 + 33,5103216382911
   * To test if multiple quadratic regressions can decently approximate a cubic function
   */
  test('Alg_Integration_04: Test of correct algorithmic behaviourof TSQuadraticEstimator in movingRegressor object for function f(x) = (x + 3,22398390803294)^3 + 33,5103216382911', () => {
    const flankLength = 11
    const movingRegressor = createMovingRegressor(flankLength)

    movingRegressor.push(0, flywheelPosition(0)) // Datapoint 0
    movingRegressor.push(0.0339391931958861, flywheelPosition(1)) // Datapoint 1
    movingRegressor.push(0.0686163387311174, flywheelPosition(2)) // Datapoint 2
    movingRegressor.push(0.104072908191785, flywheelPosition(3)) // Datapoint 3
    movingRegressor.push(0.140354232816639, flywheelPosition(4)) // Datapoint 4
    movingRegressor.push(0.177510015343162, flywheelPosition(5)) // Datapoint 5
    movingRegressor.push(0.215594931499885, flywheelPosition(6)) // Datapoint 6
    movingRegressor.push(0.254669340957169, flywheelPosition(7)) // Datapoint 7
    movingRegressor.push(0.294800132909893, flywheelPosition(8)) // Datapoint 8
    movingRegressor.push(0.336061738566166, flywheelPosition(9)) // Datapoint 9
    movingRegressor.push(0.378537352322414, flywheelPosition(10)) // Datapoint 10
    testFirstDerivative(movingRegressor, 31.151754338242476) // Datapoint: 0, Theoretical value: 31.182216717766, Error: -0.0977%
    testSecondDerivative(movingRegressor, -18.70425512401736) // Datapoint: 0, Theoretical value: -19.3439034481976, Error: -3.3067%
    movingRegressor.push(0.422320416281029, flywheelPosition(11)) // Datapoint 11
    testFirstDerivative(movingRegressor, 30.513098889123363) // Datapoint: 1, Theoretical value: 30.5291558479794, Error: -0.0526%
    testSecondDerivative(movingRegressor, -18.68164918370834) // Datapoint: 1, Theoretical value: -19.1402682890223, Error: -2.3961%
    movingRegressor.push(0.467516440428408, flywheelPosition(12)) // Datapoint 12
    testFirstDerivative(movingRegressor, 29.859861559559057) // Datapoint: 2, Theoretical value: 29.8690334922051, Error: -0.0307%
    testSecondDerivative(movingRegressor, -18.589545542159982) // Datapoint: 2, Theoretical value: -18.9322054158109, Error: -1.8099%
    movingRegressor.push(0.514245255352352, flywheelPosition(13)) // Datapoint 13
    testFirstDerivative(movingRegressor, 29.195872708833107) // Datapoint: 3, Theoretical value: 29.2015339407895, Error: -0.0194%
    testSecondDerivative(movingRegressor, -18.44603370099646) // Datapoint: 3, Theoretical value: -18.7194659990469, Error: -1.4607%
    movingRegressor.push(0.562643829050002, flywheelPosition(14)) // Datapoint 14
    testFirstDerivative(movingRegressor, 28.521980523259884) // Datapoint: 4, Theoretical value: 28.5263159216238, Error: -0.0152%
    testSecondDerivative(movingRegressor, -18.289734522926246) // Datapoint: 4, Theoretical value: -18.5017780512978, Error: -1.1461%
    movingRegressor.push(0.612869829134886, flywheelPosition(15)) // Datapoint 15
    testFirstDerivative(movingRegressor, 27.83807149899323) // Datapoint: 5, Theoretical value: 27.8430095365212, Error: -0.0177%
    testSecondDerivative(movingRegressor, -18.11804227160114) // Datapoint: 5, Theoretical value: -18.2788433561387, Error: -0.8797%
    movingRegressor.push(0.665106184462922, flywheelPosition(16)) // Datapoint 16
    testFirstDerivative(movingRegressor, 27.14424370245411) // Datapoint: 6, Theoretical value: 27.1512127023768, Error: -0.0257%
    testSecondDerivative(movingRegressor, -17.929615535082863) // Datapoint: 6, Theoretical value: -18.0503338591983, Error: -0.6688%
    movingRegressor.push(0.719567008604913, flywheelPosition(17)) // Datapoint 17
    testFirstDerivative(movingRegressor, 26.440640309846852) // Datapoint: 7, Theoretical value: 26.4504869947451, Error: -0.0372%
    testSecondDerivative(movingRegressor, -17.72429855259537) // Datapoint: 7, Theoretical value: -17.8158874024546, Error: -0.5141%
    movingRegressor.push(0.776505412873583, flywheelPosition(18)) // Datapoint 18
    testFirstDerivative(movingRegressor, 25.727388210906742) // Datapoint: 8, Theoretical value: 25.7403527653323, Error: -0.0504%
    testSecondDerivative(movingRegressor, -17.50260895809085) // Datapoint: 8, Theoretical value: -17.5751026507383, Error: -0.4125%
    movingRegressor.push(0.836223994993886, flywheelPosition(19)) // Datapoint 19
    testFirstDerivative(movingRegressor, 25.00444790033533) // Datapoint: 9, Theoretical value: 25.020283370693, Error: -0.0633%
    testSecondDerivative(movingRegressor, -17.26541148119747) // Datapoint: 9, Theoretical value: -17.3275330168006, Error: -0.3585%
    movingRegressor.push(0.899089205013686, flywheelPosition(20)) // Datapoint 20
    testFirstDerivative(movingRegressor, 24.271609293004744) // Datapoint: 10, Theoretical value: 24.2896983042147, Error: -0.0745%
    testSecondDerivative(movingRegressor, -17.01327023725217) // Datapoint: 10, Theoretical value: -17.0726793342632, Error: -0.348%
    movingRegressor.push(0.96555148010585, flywheelPosition(21)) // Datapoint 21
    testFirstDerivative(movingRegressor, 23.52863399381976) // Datapoint: 11, Theoretical value: 23.5479549630465, Error: -0.082%
    testSecondDerivative(movingRegressor, -16.745483084938588) // Datapoint: 11, Theoretical value: -16.8099809505115, Error: -0.3837%
    movingRegressor.push(1.03617422913716, flywheelPosition(22)) // Datapoint 22
    testFirstDerivative(movingRegressor, 22.77362314936548) // Datapoint: 12, Theoretical value: 22.7943386998864, Error: -0.0909%
    testSecondDerivative(movingRegressor, -16.468465526498022) // Datapoint: 12, Theoretical value: -16.5388048056272, Error: -0.4253%
    movingRegressor.push(1.11167688752162, flywheelPosition(23)) // Datapoint 23
    testFirstDerivative(movingRegressor, 22.005733141869758) // Datapoint: 13, Theoretical value: 22.0280506974936, Error: -0.1013%
    testSecondDerivative(movingRegressor, -16.18133180794136) // Datapoint: 13, Theoretical value: -16.2584319160835, Error: -0.4742%
    movingRegressor.push(1.19300131290642, flywheelPosition(24)) // Datapoint 24
    testFirstDerivative(movingRegressor, 21.223976516691025) // Datapoint: 14, Theoretical value: 21.2481930480027, Error: -0.114%
    testSecondDerivative(movingRegressor, -15.883041508980634) // Datapoint: 14, Theoretical value: -15.9680404738976, Error: -0.5323%
    movingRegressor.push(1.28141893909019, flywheelPosition(25)) // Datapoint 25
    testFirstDerivative(movingRegressor, 20.427255162207505) // Datapoint: 15, Theoretical value: 20.4537501990589, Error: -0.1295%
    testSecondDerivative(movingRegressor, -15.572356144457421) // Datapoint: 15, Theoretical value: -15.6666844733883, Error: -0.6021%
    movingRegressor.push(1.37871375938891, flywheelPosition(26)) // Datapoint 26
    testFirstDerivative(movingRegressor, 19.614341957383886) // Datapoint: 16, Theoretical value: 19.6435656125486, Error: -0.1488%
    testSecondDerivative(movingRegressor, -15.247777333846964) // Datapoint: 16, Theoretical value: -15.3532663414201, Error: -0.6871%
    movingRegressor.push(1.48751821514026, flywheelPosition(27)) // Datapoint 27
    testFirstDerivative(movingRegressor, 18.78368585371839) // Datapoint: 17, Theoretical value: 18.8163120184221, Error: -0.1734%
    testSecondDerivative(movingRegressor, -14.907455157937779) // Datapoint: 17, Theoretical value: -15.0265013965682, Error: -0.7922%
    movingRegressor.push(1.61199195401647, flywheelPosition(28)) // Datapoint 28
    testFirstDerivative(movingRegressor, 17.933422588955423) // Datapoint: 18, Theoretical value: 17.9704529528025, Error: -0.2061%
    testSecondDerivative(movingRegressor, -14.548790942109019) // Datapoint: 18, Theoretical value: -14.6848709709561, Error: -0.9267%
    movingRegressor.push(1.75939202047142, flywheelPosition(29)) // Datapoint 29
    testFirstDerivative(movingRegressor, 17.061479737483165) // Datapoint: 19, Theoretical value: 17.1041922069488, Error: -0.2497%
    testSecondDerivative(movingRegressor, -14.168437758434504) // Datapoint: 19, Theoretical value: -14.3265594782343, Error: -1.1037%
    movingRegressor.push(1.94454504624793, flywheelPosition(30)) // Datapoint 30
    testFirstDerivative(movingRegressor, 16.16525797993381) // Datapoint: 20, Theoretical value: 16.2154061403809, Error: -0.3093%
    testSecondDerivative(movingRegressor, -13.763237670446507) // Datapoint: 20, Theoretical value: -13.9493682181155, Error: -1.3343%
    movingRegressor.push(2.20849261046968, flywheelPosition(31)) // Datapoint 31
    testFirstDerivative(movingRegressor, 15.24093106061575) // Datapoint: 21, Theoretical value: 15.3015510945379, Error: -0.3962%
    testSecondDerivative(movingRegressor, -13.326034952347596) // Datapoint: 21, Theoretical value: -13.5505945675625, Error: -1.6572%
    movingRegressor.push(3.22398390803294, flywheelPosition(32)) // Datapoint 32
    testFirstDerivative(movingRegressor, 14.287862620800269) // Datapoint: 22, Theoretical value: 14.3595335732101, Error: -0.4991%
    testSecondDerivative(movingRegressor, -12.869400650884304) // Datapoint: 22, Theoretical value: -13.1268580733747, Error: -1.9613%
    movingRegressor.push(4.2394752055962, flywheelPosition(33)) // Datapoint 33
    testFirstDerivative(movingRegressor, 13.343447664532667) // Datapoint: 23, Theoretical value: 13.3855228467043, Error: -0.3143%
    testSecondDerivative(movingRegressor, -12.59366216872584) // Datapoint: 23, Theoretical value: -12.6738421230679, Error: -0.6326%
    movingRegressor.push(4.50342276981795, flywheelPosition(34)) // Datapoint 34
    testFirstDerivative(movingRegressor, 12.272440313197723) // Datapoint: 24, Theoretical value: 12.3746709051205, Error: -0.8261%
    testSecondDerivative(movingRegressor, -11.943119634385885) // Datapoint: 24, Theoretical value: -12.1858955707591, Error: -1.9923%
    movingRegressor.push(4.68857579559446, flywheelPosition(35)) // Datapoint 35
    testFirstDerivative(movingRegressor, 11.111306514134931) // Datapoint: 25, Theoretical value: 11.3206759756907, Error: -1.8494%
    testSecondDerivative(movingRegressor, -11.101767823133533) // Datapoint: 25, Theoretical value: -11.6553898136565, Error: -4.7499%
    movingRegressor.push(4.83597586204941, flywheelPosition(36)) // Datapoint 36
    testFirstDerivative(movingRegressor, 9.856823848219397) // Datapoint: 26, Theoretical value: 10.2150657644303, Error: -3.507%
    testSecondDerivative(movingRegressor, -10.1319764802963) // Datapoint: 26, Theoretical value: -11.0716208918642, Error: -8.487%
    movingRegressor.push(4.96044960092562, flywheelPosition(37)) // Datapoint 37
    testFirstDerivative(movingRegressor, 8.331884385395172) // Datapoint: 27, Theoretical value: 9.04593930777978, Error: -7.8937%
    testSecondDerivative(movingRegressor, -8.903272568867488) // Datapoint: 27, Theoretical value: -10.4187941573561, Error: -14.546%
    movingRegressor.push(5.06925405667697, flywheelPosition(38)) // Datapoint 38
    testFirstDerivative(movingRegressor, 6.61622782460293) // Datapoint: 28, Theoretical value: 7.79555417944151, Error: -15.1282%
    testSecondDerivative(movingRegressor, -7.486302210876577) // Datapoint: 28, Theoretical value: -9.67195172409882, Error: -22.5978%
    movingRegressor.push(5.16654887697569, flywheelPosition(39)) // Datapoint 39
    testFirstDerivative(movingRegressor, 4.869076014710423) // Datapoint: 29, Theoretical value: 6.43508819133308, Error: -24.3355%
    testSecondDerivative(movingRegressor, -5.9359346689765475) // Datapoint: 29, Theoretical value: -8.78755132536914, Error: -32.4506%
    movingRegressor.push(5.25496650315946, flywheelPosition(40)) // Datapoint 40
    testFirstDerivative(movingRegressor, 3.5569275784551397) // Datapoint: 30, Theoretical value: 4.91089140313715, Error: -27.5706%
    testSecondDerivative(movingRegressor, -4.70056562536189) // Datapoint: 30, Theoretical value: -7.67663317071005, Error: -38.7679%
    movingRegressor.push(5.33629092854426, flywheelPosition(41)) // Datapoint 41
    testFirstDerivative(movingRegressor, 2.2437581589606905) // Datapoint: 31, Theoretical value: 3.09366772628014, Error: -27.4726%
    testSecondDerivative(movingRegressor, -3.4267538805637847) // Datapoint: 31, Theoretical value: -6.09294778537956, Error: -43.7587%
    movingRegressor.push(5.41179358692871, flywheelPosition(42)) // Datapoint 42
    testFirstDerivative(movingRegressor, 0.87407117720436) // Datapoint: 32, Theoretical value: 0
    testSecondDerivative(movingRegressor, 1.6697563997062854e-14) // Datapoint: 32, Theoretical value: 0
    movingRegressor.push(5.48241633596003, flywheelPosition(43)) // Datapoint 43
    testFirstDerivative(movingRegressor, 2.243758158960711) // Datapoint: 33, Theoretical value: 3.09366772628014, Error: -27.4726%
    testSecondDerivative(movingRegressor, 3.426753880563776) // Datapoint: 33, Theoretical value: 6.09294778537956, Error: -43.7587%
    movingRegressor.push(5.54887861105219, flywheelPosition(44)) // Datapoint 44
    testFirstDerivative(movingRegressor, 3.55692757845506) // Datapoint: 34, Theoretical value: 4.91089140313715, Error: -27.5706%
    testSecondDerivative(movingRegressor, 4.700565625362118) // Datapoint: 34, Theoretical value: 7.67663317071005, Error: -38.7679%
    movingRegressor.push(5.61174382107199, flywheelPosition(45)) // Datapoint 45
    testFirstDerivative(movingRegressor, 4.869076014710515) // Datapoint: 35, Theoretical value: 6.43508819133308, Error: -24.3355%
    testSecondDerivative(movingRegressor, 5.935934668976664) // Datapoint: 35, Theoretical value: 8.78755132536914, Error: -32.4506%
    movingRegressor.push(5.6714624031923, flywheelPosition(46)) // Datapoint 46
    testFirstDerivative(movingRegressor, 6.616227824603207) // Datapoint: 36, Theoretical value: 7.79555417944151, Error: -15.1282%
    testSecondDerivative(movingRegressor, 7.486302210876469) // Datapoint: 36, Theoretical value: 9.67195172409882, Error: -22.5978%
    movingRegressor.push(5.72840080746097, flywheelPosition(47)) // Datapoint 47
    testFirstDerivative(movingRegressor, 8.33188438539537) // Datapoint: 37, Theoretical value: 9.04593930777979, Error: -7.8937%
    testSecondDerivative(movingRegressor, 8.903272568867509) // Datapoint: 37, Theoretical value: 10.4187941573561, Error: -14.546%
    movingRegressor.push(5.78286163160296, flywheelPosition(48)) // Datapoint 48
    testFirstDerivative(movingRegressor, 9.856823848219747) // Datapoint: 38, Theoretical value: 10.2150657644303, Error: -3.507%
    testSecondDerivative(movingRegressor, 10.131976480295975) // Datapoint: 38, Theoretical value: 11.0716208918642, Error: -8.487%
    movingRegressor.push(5.83509798693099, flywheelPosition(49)) // Datapoint 49
    testFirstDerivative(movingRegressor, 11.111306514135407) // Datapoint: 39, Theoretical value: 11.3206759756907, Error: -1.8494%
    testSecondDerivative(movingRegressor, 11.1017678231327) // Datapoint: 39, Theoretical value: 11.6553898136565, Error: -4.7499%
    movingRegressor.push(5.88532398701588, flywheelPosition(50)) // Datapoint 50
    testFirstDerivative(movingRegressor, 12.272440313198096) // Datapoint: 40, Theoretical value: 12.3746709051205, Error: -0.8261%
    testSecondDerivative(movingRegressor, 11.943119634385033) // Datapoint: 40, Theoretical value: 12.1858955707591, Error: -1.9923%
    movingRegressor.push(5.93372256071353, flywheelPosition(51)) // Datapoint 51
    testFirstDerivative(movingRegressor, 13.343447664532654) // Datapoint: 41, Theoretical value: 13.3855228467043, Error: -0.3143%
    testSecondDerivative(movingRegressor, 12.593662168725576) // Datapoint: 41, Theoretical value: 12.6738421230679, Error: -0.6326%
    movingRegressor.push(5.98045137563747, flywheelPosition(52)) // Datapoint 52
    testFirstDerivative(movingRegressor, 14.28786262080002) // Datapoint: 42, Theoretical value: 14.3595335732101, Error: -0.4991%
    testSecondDerivative(movingRegressor, 12.869400650884165) // Datapoint: 42, Theoretical value: 13.1268580733747, Error: -1.9613%
    movingRegressor.push(6.02564739978485, flywheelPosition(53)) // Datapoint 53
    testFirstDerivative(movingRegressor, 15.24093106061563) // Datapoint: 43, Theoretical value: 15.3015510945379, Error: -0.3962%
    testSecondDerivative(movingRegressor, 13.326034952347069) // Datapoint: 43, Theoretical value: 13.5505945675625, Error: -1.6572%
    movingRegressor.push(6.06943046374346, flywheelPosition(54)) // Datapoint 54
    testFirstDerivative(movingRegressor, 16.165257979933465) // Datapoint: 44, Theoretical value: 16.2154061403809, Error: -0.3093%
    testSecondDerivative(movingRegressor, 13.763237670446475) // Datapoint: 44, Theoretical value: 13.9493682181155, Error: -1.3343%
    movingRegressor.push(6.11190607749971, flywheelPosition(55)) // Datapoint 55
    testFirstDerivative(movingRegressor, 17.061479737482642) // Datapoint: 45, Theoretical value: 17.1041922069488, Error: -0.2497%
    testSecondDerivative(movingRegressor, 14.168437758434749) // Datapoint: 45, Theoretical value: 14.3265594782343, Error: -1.1037%
    movingRegressor.push(6.15316768315598, flywheelPosition(56)) // Datapoint 56
    testFirstDerivative(movingRegressor, 17.93342258895497) // Datapoint: 46, Theoretical value: 17.9704529528025, Error: -0.2061%
    testSecondDerivative(movingRegressor, 14.54879094210982) // Datapoint: 46, Theoretical value: 14.6848709709561, Error: -0.9267%
    movingRegressor.push(6.19329847510871, flywheelPosition(57)) // Datapoint 57
    testFirstDerivative(movingRegressor, 18.783685853718026) // Datapoint: 47, Theoretical value: 18.8163120184221, Error: -0.1734%
    testSecondDerivative(movingRegressor, 14.90745515793918) // Datapoint: 47, Theoretical value: 15.0265013965682, Error: -0.7922%
    movingRegressor.push(6.23237288456599, flywheelPosition(58)) // Datapoint 58
    testFirstDerivative(movingRegressor, 19.614341957383544) // Datapoint: 48, Theoretical value: 19.6435656125486, Error: -0.1488%
    testSecondDerivative(movingRegressor, 15.247777333848534) // Datapoint: 48, Theoretical value: 15.3532663414201, Error: -0.6871%
    movingRegressor.push(6.27045780072272, flywheelPosition(59)) // Datapoint 59
    testFirstDerivative(movingRegressor, 20.427255162207487) // Datapoint: 49, Theoretical value: 20.4537501990589, Error: -0.1295%
    testSecondDerivative(movingRegressor, 15.572356144458672) // Datapoint: 49, Theoretical value: 15.6666844733883, Error: -0.6021%
    movingRegressor.push(6.30761358324924, flywheelPosition(60)) // Datapoint 60
    testFirstDerivative(movingRegressor, 21.223976516691536) // Datapoint: 50, Theoretical value: 21.2481930480027, Error: -0.114%
    testSecondDerivative(movingRegressor, 15.883041508981321) // Datapoint: 50, Theoretical value: 15.9680404738976, Error: -0.5323%
    movingRegressor.push(6.34389490787409, flywheelPosition(61)) // Datapoint 61
    testFirstDerivative(movingRegressor, 22.005733141870408) // Datapoint: 51, Theoretical value: 22.0280506974936, Error: -0.1013%
    testSecondDerivative(movingRegressor, 16.18133180794125) // Datapoint: 51, Theoretical value: 16.2584319160835, Error: -0.4742%
    movingRegressor.push(6.37935147733476, flywheelPosition(62)) // Datapoint 62
    testFirstDerivative(movingRegressor, 22.773623149366117) // Datapoint: 52, Theoretical value: 22.7943386998864, Error: -0.0909%
    testSecondDerivative(movingRegressor, 16.468465526496) // Datapoint: 52, Theoretical value: 16.5388048056272, Error: -0.4253%
    movingRegressor.push(6.41402862286999, flywheelPosition(63)) // Datapoint 63
    testFirstDerivative(movingRegressor, 23.528633993820165) // Datapoint: 53, Theoretical value: 23.5479549630465, Error: -0.082%
    testSecondDerivative(movingRegressor, 16.745483084937682) // Datapoint: 53, Theoretical value: 16.8099809505115, Error: -0.3837%
    movingRegressor.push(6.41402862286999, flywheelPosition(64)) // Datapoint 64
    testFirstDerivative(movingRegressor, 24.271487691834196) // Datapoint: 54, Theoretical value: 24.2896983042147, Error: -0.075%
    testSecondDerivative(movingRegressor, 17.01350462593756) // Datapoint: 54, Theoretical value: 17.0726793342632, Error: -0.3466%
    movingRegressor.push(6.44796781606588, flywheelPosition(65)) // Datapoint 65
    testFirstDerivative(movingRegressor, 25.00297852997855) // Datapoint: 55, Theoretical value: 25.020283370693, Error: -0.0692%
    testSecondDerivative(movingRegressor, 17.278409794067567) // Datapoint: 55, Theoretical value: 17.3275330168006, Error: -0.2835%
    movingRegressor.push(6.48264496160111, flywheelPosition(66)) // Datapoint 66
    testFirstDerivative(movingRegressor, 25.725058406697144) // Datapoint: 56, Theoretical value: 25.7403527653323, Error: -0.0594%
    testSecondDerivative(movingRegressor, 17.543873010489328) // Datapoint: 56, Theoretical value: 17.5751026507383, Error: -0.1777%
    movingRegressor.push(6.51810153106178, flywheelPosition(67)) // Datapoint 67
    testFirstDerivative(movingRegressor, 26.47378681400542) // Datapoint: 57, Theoretical value: 26.4504869947451, Error: 0.0881%
    testSecondDerivative(movingRegressor, 18.423189993232302) // Datapoint: 57, Theoretical value: 17.8158874024546, Error: 3.4088%
    movingRegressor.push(6.55438285568663, flywheelPosition(68)) // Datapoint 68
    testFirstDerivative(movingRegressor, 27.410880446048594) // Datapoint: 58, Theoretical value: 27.1512127023768, Error: 0.9564%
    testSecondDerivative(movingRegressor, 18.781820240428942) // Datapoint: 58, Theoretical value: 18.0503338591983, Error: 4.0525%
    movingRegressor.push(6.59153863821315, flywheelPosition(69)) // Datapoint 69
    testFirstDerivative(movingRegressor, 28.740298353519933) // Datapoint: 59, Theoretical value: 27.8430095365212, Error: 3.2227%
    testSecondDerivative(movingRegressor, 16.62032844876894) // Datapoint: 59, Theoretical value: 18.2788433561387, Error: -9.0734%
    movingRegressor.push(6.62962355436988, flywheelPosition(70)) // Datapoint 70
    testFirstDerivative(movingRegressor, 30.044854758564227) // Datapoint: 60, Theoretical value: 28.5263159216238, Error: 5.3233%
    testSecondDerivative(movingRegressor, 13.265258335570858) // Datapoint: 60, Theoretical value: 18.5017780512978, Error: -28.3028%
    movingRegressor.push(6.66869796382716, flywheelPosition(71)) // Datapoint 71
    testFirstDerivative(movingRegressor, 30.95473970457165) // Datapoint: 61, Theoretical value: 29.2015339407895, Error: 6.0038%
    testSecondDerivative(movingRegressor, 9.92555136483447) // Datapoint: 61, Theoretical value: 18.7194659990469, Error: -46.9774%
    movingRegressor.push(6.70882875577989, flywheelPosition(72)) // Datapoint 72
    testFirstDerivative(movingRegressor, 31.596365004458107) // Datapoint: 62, Theoretical value: 29.8690334922051, Error: 5.783%
    testSecondDerivative(movingRegressor, 6.150141281936406) // Datapoint: 62, Theoretical value: 18.9322054158109, Error: -67.5149%
    movingRegressor.push(6.75009036143616, flywheelPosition(73)) // Datapoint 73
    testFirstDerivative(movingRegressor, 31.9260998610224) // Datapoint: 63, Theoretical value: 30.5291558479794, Error: 4.5758%
    testSecondDerivative(movingRegressor, 1.9720107333984311) // Datapoint: 63, Theoretical value: 19.1402682890223, Error: -89.6971%
    movingRegressor.push(6.79256597519241, flywheelPosition(74)) // Datapoint 74
    testFirstDerivative(movingRegressor, 31.993795993540747) // Datapoint: 64, Theoretical value: 31.182216717766, Error: 2.6027%
    testSecondDerivative(movingRegressor, -1.939919627014151) // Datapoint: 64, Theoretical value: -19.3439034481976, Error: -89.9714%, This is expected as it is a welding point between two graphs
    movingRegressor.push(6.83634903915102, flywheelPosition(75)) // Datapoint 75
    testFirstDerivative(movingRegressor, 31.800854788876073) // Datapoint: 65, Theoretical value: 30.5291558479794, Error: 4.1655%
    testSecondDerivative(movingRegressor, -6.131789250430106) // Datapoint: 65, Theoretical value: -19.1402682890223, Error: -67.9639%
    movingRegressor.push(6.8815450632984, flywheelPosition(76)) // Datapoint 76
    testFirstDerivative(movingRegressor, 31.291089551996762) // Datapoint: 66, Theoretical value: 29.8690334922051, Error: 4.761%
    testSecondDerivative(movingRegressor, -9.910656988604144) // Datapoint: 66, Theoretical value: -18.9322054158109, Error: -47.6519%
    movingRegressor.push(6.92827387822234, flywheelPosition(77)) // Datapoint 77
    testFirstDerivative(movingRegressor, 30.510534620317856) // Datapoint: 67, Theoretical value: 29.2015339407895, Error: 4.4826%
    testSecondDerivative(movingRegressor, -13.23338984886296) // Datapoint: 67, Theoretical value: -18.7194659990469, Error: -29.3068%
    movingRegressor.push(6.97667245191999, flywheelPosition(78)) // Datapoint 78
    testFirstDerivative(movingRegressor, 29.29726516145881) // Datapoint: 68, Theoretical value: 28.5263159216238, Error: 2.7026%
    testSecondDerivative(movingRegressor, -16.69189626326032) // Datapoint: 68, Theoretical value: -18.5017780512978, Error: -9.7822%
    movingRegressor.push(7.02689845200488, flywheelPosition(79)) // Datapoint 79
    testFirstDerivative(movingRegressor, 28.040217324635847) // Datapoint: 69, Theoretical value: 27.8430095365212, Error: 0.7083%
    testSecondDerivative(movingRegressor, -18.882882522346886) // Datapoint: 69, Theoretical value: -18.2788433561387, Error: 3.3046%
    movingRegressor.push(7.07913480733291, flywheelPosition(80)) // Datapoint 80
    testFirstDerivative(movingRegressor, 27.17026680938416) // Datapoint: 70, Theoretical value: 27.1512127023768, Error: 0.0702%
    testSecondDerivative(movingRegressor, -18.55475004633213) // Datapoint: 70, Theoretical value: -18.0503338591983, Error: 2.7945%
    movingRegressor.push(7.1335956314749, flywheelPosition(81)) // Datapoint 81
    testFirstDerivative(movingRegressor, 26.436565492802558) // Datapoint: 71, Theoretical value: 26.4504869947451, Error: -0.0526%
    testSecondDerivative(movingRegressor, -17.77849760328863) // Datapoint: 71, Theoretical value: -17.8158874024546, Error: -0.2099%
    movingRegressor.push(7.19053403574357, flywheelPosition(82)) // Datapoint 82
    testFirstDerivative(movingRegressor, 25.724876137761242) // Datapoint: 72, Theoretical value: 25.7403527653323, Error: -0.0601%
    testSecondDerivative(movingRegressor, -17.521344182009386) // Datapoint: 72, Theoretical value: -17.5751026507383, Error: -0.3059%
    movingRegressor.push(7.25025261786388, flywheelPosition(83)) // Datapoint 83
    testFirstDerivative(movingRegressor, 25.004297503023395) // Datapoint: 73, Theoretical value: 25.020283370693, Error: -0.0639%
    testSecondDerivative(movingRegressor, -17.265484886965346) // Datapoint: 73, Theoretical value: -17.3275330168006, Error: -0.3581%
    movingRegressor.push(7.31311782788368, flywheelPosition(84)) // Datapoint 84
    testFirstDerivative(movingRegressor, 24.272777859410198) // Datapoint: 74, Theoretical value: 24.2896983042147, Error: -0.0697%
    testSecondDerivative(movingRegressor, -17.007291771196076) // Datapoint: 74, Theoretical value: -17.0726793342632, Error: -0.383%
    movingRegressor.push(7.37958010297584, flywheelPosition(85)) // Datapoint 85
    testFirstDerivative(movingRegressor, 23.528633993820137) // Datapoint: 75, Theoretical value: 23.5479549630465, Error: -0.082%
    testSecondDerivative(movingRegressor, -16.74548308493774) // Datapoint: 75, Theoretical value: -16.8099809505115, Error: -0.3837%
    movingRegressor.push(7.45020285200716, flywheelPosition(86)) // Datapoint 86
    testFirstDerivative(movingRegressor, 22.773623149366145) // Datapoint: 76, Theoretical value: 22.7943386998864, Error: -0.0909%
    testSecondDerivative(movingRegressor, -16.46846552649593) // Datapoint: 76, Theoretical value: -16.5388048056272, Error: -0.4253%
    movingRegressor.push(7.52570551039161, flywheelPosition(87)) // Datapoint 87
    testFirstDerivative(movingRegressor, 22.005733141870465) // Datapoint: 77, Theoretical value: 22.0280506974936, Error: -0.1013%
    testSecondDerivative(movingRegressor, -16.18133180794118) // Datapoint: 77, Theoretical value: -16.2584319160835, Error: -0.4742%
    movingRegressor.push(7.60702993577641, flywheelPosition(88)) // Datapoint 88
    testFirstDerivative(movingRegressor, 21.223976516691465) // Datapoint: 78, Theoretical value: 21.2481930480027, Error: -0.114%
    testSecondDerivative(movingRegressor, -15.88304150898126) // Datapoint: 78, Theoretical value: -15.9680404738976, Error: -0.5323%
    movingRegressor.push(7.69544756196018, flywheelPosition(89)) // Datapoint 89
    testFirstDerivative(movingRegressor, 20.427255162207558) // Datapoint: 79, Theoretical value: 20.4537501990589, Error: -0.1295%
    testSecondDerivative(movingRegressor, -15.572356144458569) // Datapoint: 79, Theoretical value: -15.6666844733883, Error: -0.6021%
    movingRegressor.push(7.7927423822589, flywheelPosition(90)) // Datapoint 90
    testFirstDerivative(movingRegressor, 19.6143419573836) // Datapoint: 80, Theoretical value: 19.6435656125486, Error: -0.1488%
    testSecondDerivative(movingRegressor, -15.247777333848555) // Datapoint: 80, Theoretical value: -15.3532663414201, Error: -0.6871%
    movingRegressor.push(7.90154683801025, flywheelPosition(91)) // Datapoint 91
    testFirstDerivative(movingRegressor, 18.78368585371807) // Datapoint: 81, Theoretical value: 18.8163120184221, Error: -0.1734%
    testSecondDerivative(movingRegressor, -14.907455157939312) // Datapoint: 81, Theoretical value: -15.0265013965682, Error: -0.7922%
    movingRegressor.push(8.02602057688646, flywheelPosition(92)) // Datapoint 92
    testFirstDerivative(movingRegressor, 17.933422588955025) // Datapoint: 82, Theoretical value: 17.9704529528025, Error: -0.2061%
    testSecondDerivative(movingRegressor, -14.548790942109957) // Datapoint: 82, Theoretical value: -14.6848709709561, Error: -0.9267%
    movingRegressor.push(8.17342064334141, flywheelPosition(93)) // Datapoint 93
    testFirstDerivative(movingRegressor, 17.061479737482614) // Datapoint: 83, Theoretical value: 17.1041922069488, Error: -0.2497%
    testSecondDerivative(movingRegressor, -14.168437758434903) // Datapoint: 83, Theoretical value: -14.3265594782343, Error: -1.1037%
    movingRegressor.push(8.35857366911792, flywheelPosition(94)) // Datapoint 94
    testFirstDerivative(movingRegressor, 16.16525797993347) // Datapoint: 84, Theoretical value: 16.2154061403809, Error: -0.3093%
    testSecondDerivative(movingRegressor, -13.763237670446617) // Datapoint: 84, Theoretical value: -13.9493682181155, Error: -1.3343%
    movingRegressor.push(8.62252123333967, flywheelPosition(95)) // Datapoint 95
    testFirstDerivative(movingRegressor, 15.240931060615551) // Datapoint: 85, Theoretical value: 15.3015510945379, Error: -0.3962%
    testSecondDerivative(movingRegressor, -13.326034952347225) // Datapoint: 85, Theoretical value: -13.5505945675625, Error: -1.6572%
    movingRegressor.push(9.63801253090293, flywheelPosition(96)) // Datapoint 96
    testFirstDerivative(movingRegressor, 14.287862620799984) // Datapoint: 86, Theoretical value: 14.3595335732101, Error: -0.4991%
    testSecondDerivative(movingRegressor, -12.869400650884229) // Datapoint: 86, Theoretical value: -13.1268580733747, Error: -1.9613%
    movingRegressor.push(10.6535038284662, flywheelPosition(97)) // Datapoint 97
    testFirstDerivative(movingRegressor, 13.343447664532647) // Datapoint: 87, Theoretical value: 13.3855228467043, Error: -0.3143%
    testSecondDerivative(movingRegressor, -12.593662168725546) // Datapoint: 87, Theoretical value: -12.6738421230679, Error: -0.6326%
    movingRegressor.push(10.9174513926879, flywheelPosition(98)) // Datapoint 98
    testFirstDerivative(movingRegressor, 12.27244031319809) // Datapoint: 88, Theoretical value: 12.3746709051205, Error: -0.8261%
    testSecondDerivative(movingRegressor, -11.943119634384992) // Datapoint: 88, Theoretical value: -12.1858955707591, Error: -1.9923%
    movingRegressor.push(11.1026044184645, flywheelPosition(99)) // Datapoint 99
    testFirstDerivative(movingRegressor, 11.111306514135322) // Datapoint: 89, Theoretical value: 11.3206759756907, Error: -1.8494%
    testSecondDerivative(movingRegressor, -11.101767823132782) // Datapoint: 89, Theoretical value: -11.6553898136565, Error: -4.7499%
    movingRegressor.push(11.2500044849194, flywheelPosition(100)) // Datapoint 100
    testFirstDerivative(movingRegressor, 9.856823848219719) // Datapoint: 90, Theoretical value: 10.2150657644303, Error: -3.507%
    testSecondDerivative(movingRegressor, -10.131976480296002) // Datapoint: 90, Theoretical value: -11.0716208918642, Error: -8.487%
    movingRegressor.push(11.3744782237956, flywheelPosition(101)) // Datapoint 101
    testFirstDerivative(movingRegressor, 8.331884385395341) // Datapoint: 91, Theoretical value: 9.04593930777978, Error: -7.8937%
    testSecondDerivative(movingRegressor, -8.903272568867514) // Datapoint: 91, Theoretical value: -10.4187941573561, Error: -14.546%
    movingRegressor.push(11.483282679547, flywheelPosition(102)) // Datapoint 102
    testFirstDerivative(movingRegressor, 6.61622782460298) // Datapoint: 92, Theoretical value: 7.79555417944151, Error: -15.1282%
    testSecondDerivative(movingRegressor, -7.486302210876235) // Datapoint: 92, Theoretical value: -9.67195172409882, Error: -22.5978%
    movingRegressor.push(11.5805774998457, flywheelPosition(103)) // Datapoint 103
    testFirstDerivative(movingRegressor, 4.869076014710615) // Datapoint: 93, Theoretical value: 6.43508819133308, Error: -24.3355%
    testSecondDerivative(movingRegressor, -5.9359346689767944) // Datapoint: 93, Theoretical value: -8.78755132536914, Error: -32.4506%
    movingRegressor.push(11.6689951260294, flywheelPosition(104)) // Datapoint 104
    testFirstDerivative(movingRegressor, 3.5569275784553227) // Datapoint: 94, Theoretical value: 4.91089140313715, Error: -27.5706%
    testSecondDerivative(movingRegressor, -4.700565625362568) // Datapoint: 94, Theoretical value: -7.67663317071005, Error: -38.7679%
    movingRegressor.push(11.7503195514143, flywheelPosition(105)) // Datapoint 105
    testFirstDerivative(movingRegressor, 2.243758158960663) // Datapoint: 95, Theoretical value: 3.09366772628014, Error: -27.4726%
    testSecondDerivative(movingRegressor, -3.42675388056405) // Datapoint: 95, Theoretical value: -6.09294778537956, Error: -43.7587%
    movingRegressor.push(11.8258222097987, flywheelPosition(106)) // Datapoint 1066
    testFirstDerivative(movingRegressor, 0.8740711772072286) // Datapoint: 96, Theoretical value: 0
    testSecondDerivative(movingRegressor, -4.351588341914081e-12) // Datapoint: 96, Theoretical value: 0
    movingRegressor.push(11.89644495883, flywheelPosition(107)) // Datapoint 107
    testFirstDerivative(movingRegressor, 2.2437581589600626) // Datapoint: 97, Theoretical value: 3.09366772628014, Error: -27.4726%
    testSecondDerivative(movingRegressor, 3.426753880564364) // Datapoint: 97, Theoretical value: 6.09294778537956, Error: -43.7587%
    movingRegressor.push(11.9629072339222, flywheelPosition(108)) // Datapoint 108
    testFirstDerivative(movingRegressor, 3.556927578455266) // Datapoint: 98, Theoretical value: 4.91089140313715, Error: -27.5706%
    testSecondDerivative(movingRegressor, 4.700565625361032) // Datapoint: 98, Theoretical value: 7.67663317071005, Error: -38.7679%
    movingRegressor.push(12.025772443942, flywheelPosition(109)) // Datapoint 109
    testFirstDerivative(movingRegressor, 4.869076014711403) // Datapoint: 99, Theoretical value: 6.43508819133308, Error: -24.3355%
    testSecondDerivative(movingRegressor, 5.935934668974918) // Datapoint: 99, Theoretical value: 8.78755132536914, Error: -32.4506%
    movingRegressor.push(12.0854910260623, flywheelPosition(110)) // Datapoint 110
    testFirstDerivative(movingRegressor, 6.6162278246037545) // Datapoint: 100, Theoretical value: 7.79555417944151, Error: -15.1282%
    testSecondDerivative(movingRegressor, 7.486302210874076) // Datapoint: 100, Theoretical value: 9.67195172409882, Error: -22.5978%
    movingRegressor.push(12.142429430331, flywheelPosition(111)) // Datapoint 111
    testFirstDerivative(movingRegressor, 8.331884385396606) // Datapoint: 101, Theoretical value: 9.04593930777979, Error: -7.8937%
    testSecondDerivative(movingRegressor, 8.903272568862867) // Datapoint: 101, Theoretical value: 10.4187941573561, Error: -14.546%
    movingRegressor.push(12.1968902544729, flywheelPosition(112)) // Datapoint 112
    testFirstDerivative(movingRegressor, 9.856823848221026) // Datapoint: 102, Theoretical value: 10.2150657644303, Error: -3.507%
    testSecondDerivative(movingRegressor, 10.131976480291454) // Datapoint: 102, Theoretical value: 11.0716208918642, Error: -8.487%
    movingRegressor.push(12.249126609801, flywheelPosition(113)) // Datapoint 113
    testFirstDerivative(movingRegressor, 11.111306514136189) // Datapoint: 103, Theoretical value: 11.3206759756907, Error: -1.8494%
    testSecondDerivative(movingRegressor, 11.101767823127892) // Datapoint: 103, Theoretical value: 11.6553898136565, Error: -4.7499%
    movingRegressor.push(12.2993526098859, flywheelPosition(114)) // Datapoint 114
    testFirstDerivative(movingRegressor, 12.272440313196213) // Datapoint: 104, Theoretical value: 12.3746709051205, Error: -0.8261%
    testSecondDerivative(movingRegressor, 11.94311963438321) // Datapoint: 104, Theoretical value: 12.1858955707591, Error: -1.9923%
    movingRegressor.push(12.3477511835835, flywheelPosition(115)) // Datapoint 115
    testFirstDerivative(movingRegressor, 13.343447664530913) // Datapoint: 105, Theoretical value: 13.3855228467043, Error: -0.3143%
    testSecondDerivative(movingRegressor, 12.593662168726677) // Datapoint: 105, Theoretical value: 12.6738421230679, Error: -0.6326%
    movingRegressor.push(12.3944799985075, flywheelPosition(116)) // Datapoint 116
    testFirstDerivative(movingRegressor, 14.287862620798563) // Datapoint: 106, Theoretical value: 14.3595335732101, Error: -0.4991%
    testSecondDerivative(movingRegressor, 12.86940065088016) // Datapoint: 106, Theoretical value: 13.1268580733747, Error: -1.9613%
    movingRegressor.push(12.4396760226548, flywheelPosition(117)) // Datapoint 117
    testFirstDerivative(movingRegressor, 15.24093106061295) // Datapoint: 107, Theoretical value: 15.3015510945379, Error: -0.3962%
    testSecondDerivative(movingRegressor, 13.326034952345008) // Datapoint: 107, Theoretical value: 13.5505945675625, Error: -1.6572%
    movingRegressor.push(12.4834590866135, flywheelPosition(118)) // Datapoint 118
    testFirstDerivative(movingRegressor, 16.165257979931653) // Datapoint: 108, Theoretical value: 16.2154061403809, Error: -0.3093%
    testSecondDerivative(movingRegressor, 13.763237670444628) // Datapoint: 108, Theoretical value: 13.9493682181155, Error: -1.3343%
    movingRegressor.push(12.5259347003697, flywheelPosition(119)) // Datapoint 119
    testFirstDerivative(movingRegressor, 17.061479737481193) // Datapoint: 109, Theoretical value: 17.1041922069488, Error: -0.2497%
    testSecondDerivative(movingRegressor, 14.168437758434994) // Datapoint: 109, Theoretical value: 14.3265594782343, Error: -1.1037%
    movingRegressor.push(12.567196306026, flywheelPosition(120)) // Datapoint 120
    testFirstDerivative(movingRegressor, 17.933422588954443) // Datapoint: 110, Theoretical value: 17.9704529528025, Error: -0.2061%
    testSecondDerivative(movingRegressor, 14.548790942109576) // Datapoint: 110, Theoretical value: 14.6848709709561, Error: -0.9267%
    movingRegressor.push(12.6073270979787, flywheelPosition(121)) // Datapoint 121
    testFirstDerivative(movingRegressor, 18.78368585371811) // Datapoint: 111, Theoretical value: 18.8163120184221, Error: -0.1734%
    testSecondDerivative(movingRegressor, 14.907455157934583) // Datapoint: 111, Theoretical value: 15.0265013965682, Error: -0.7922%
    movingRegressor.push(12.646401507436, flywheelPosition(122)) // Datapoint 122
    testFirstDerivative(movingRegressor, 19.614341957382663) // Datapoint: 112, Theoretical value: 19.6435656125486, Error: -0.1488%
    testSecondDerivative(movingRegressor, 15.247777333847711) // Datapoint: 112, Theoretical value: 15.3532663414201, Error: -0.6871%
    movingRegressor.push(12.6844864235927, flywheelPosition(123)) // Datapoint 123
    testFirstDerivative(movingRegressor, 20.427255162207416) // Datapoint: 113, Theoretical value: 20.4537501990589, Error: -0.1295%
    testSecondDerivative(movingRegressor, 15.572356144455988) // Datapoint: 113, Theoretical value: 15.6666844733883, Error: -0.6021%
    movingRegressor.push(12.7216422061192, flywheelPosition(124)) // Datapoint 124
    testFirstDerivative(movingRegressor, 21.223976516690783) // Datapoint: 114, Theoretical value: 21.2481930480027, Error: -0.114%
    testSecondDerivative(movingRegressor, 15.883041508982378) // Datapoint: 114, Theoretical value: 15.9680404738976, Error: -0.5323%
    movingRegressor.push(12.7579235307441, flywheelPosition(125)) // Datapoint 125
    testFirstDerivative(movingRegressor, 22.005733141868546) // Datapoint: 115, Theoretical value: 22.0280506974936, Error: -0.1013%
    testSecondDerivative(movingRegressor, 16.181331807940197) // Datapoint: 115, Theoretical value: 16.2584319160835, Error: -0.4742%
    movingRegressor.push(12.7933801002048, flywheelPosition(126)) // Datapoint 126
    testFirstDerivative(movingRegressor, 22.77362314936292) // Datapoint: 116, Theoretical value: 22.7943386998864, Error: -0.0909%
    testSecondDerivative(movingRegressor, 16.468465526506872) // Datapoint: 116, Theoretical value: 16.5388048056272, Error: -0.4253%
    movingRegressor.push(12.82805724574, flywheelPosition(127)) // Datapoint 127
    testFirstDerivative(movingRegressor, 23.528633993819795) // Datapoint: 117, Theoretical value: 23.5479549630465, Error: -0.082%
    testSecondDerivative(movingRegressor, 16.74548308494856) // Datapoint: 117, Theoretical value: 16.8099809505115, Error: -0.3837%
    movingRegressor.push(12.8619964389359, flywheelPosition(128)) // Datapoint 128
    testFirstDerivative(movingRegressor, 24.271609293007458) // Datapoint: 118, Theoretical value: 24.2896983042147, Error: -0.0745%
    testSecondDerivative(movingRegressor, 17.013270237242416) // Datapoint: 118, Theoretical value: 17.0726793342632, Error: -0.348%
    movingRegressor.push(12.8952357296491, flywheelPosition(129)) // Datapoint 129
    testFirstDerivative(movingRegressor, 25.003290399496194) // Datapoint: 119, Theoretical value: 25.020283370693, Error: -0.0679%
    testSecondDerivative(movingRegressor, 17.272589449536405) // Datapoint: 119, Theoretical value: 17.3275330168006, Error: -0.3171%
    movingRegressor.push(12.9278101225835, flywheelPosition(130)) // Datapoint 130
    testFirstDerivative(movingRegressor, 25.724341026842467) // Datapoint: 120, Theoretical value: 25.7403527653323, Error: -0.0622%
    testSecondDerivative(movingRegressor, 17.524103281554503) // Datapoint: 120, Theoretical value: 17.5751026507383, Error: -0.2902%
    movingRegressor.push(12.9597519026518, flywheelPosition(131)) // Datapoint 131
    testFirstDerivative(movingRegressor, 26.43535860745328) // Datapoint: 121, Theoretical value: 26.4504869947451, Error: -0.0572%
    testSecondDerivative(movingRegressor, 17.768392201497107) // Datapoint: 121, Theoretical value: 17.8158874024546, Error: -0.2666%
    movingRegressor.push(12.9910909173424, flywheelPosition(132)) // Datapoint 132
    testFirstDerivative(movingRegressor, 27.136883524535307) // Datapoint: 122, Theoretical value: 27.1512127023768, Error: -0.0528%
    testSecondDerivative(movingRegressor, 18.005968411072423) // Datapoint: 122, Theoretical value: 18.0503338591983, Error: -0.2458%
    movingRegressor.push(13.0218548227995, flywheelPosition(133)) // Datapoint 133
    testFirstDerivative(movingRegressor, 27.82940670283304) // Datapoint: 123, Theoretical value: 27.8430095365212, Error: -0.0489%
    testSecondDerivative(movingRegressor, 18.237286747585824) // Datapoint: 123, Theoretical value: 18.2788433561387, Error: -0.2273%
    movingRegressor.push(13.052069299129, flywheelPosition(134)) // Datapoint 134
    testFirstDerivative(movingRegressor, 28.51337591257132) // Datapoint: 124, Theoretical value: 28.5263159216238, Error: -0.0454%
    testSecondDerivative(movingRegressor, 18.46275340124445) // Datapoint: 124, Theoretical value: 18.5017780512978, Error: -0.2109%
  })

  // Test behaviour for 124 datapoints
  test('Alg_Integration_05: Test of correct algorithmic behaviourof TSQuadraticEstimator in movingRegressor object for function f(x) = (x + 2,01853237434599)^5 + 33,5103216382911 (noisefree)', () => {
    const flankLength = 11
    const movingRegressor = createMovingRegressor(flankLength)

    movingRegressor.push(0, flywheelPosition(0)) // Datapoint 0
    movingRegressor.push(0.0127765482722895, flywheelPosition(1)) // Datapoint 1
    movingRegressor.push(0.0258871873643309, flywheelPosition(2)) // Datapoint 2
    movingRegressor.push(0.0393522399171293, flywheelPosition(3)) // Datapoint 3
    movingRegressor.push(0.0531940190835751, flywheelPosition(4)) // Datapoint 4
    movingRegressor.push(0.067437102746416, flywheelPosition(5)) // Datapoint 5
    movingRegressor.push(0.0821086572565166, flywheelPosition(6)) // Datapoint 6
    movingRegressor.push(0.0972388219213607, flywheelPosition(7)) // Datapoint 7
    movingRegressor.push(0.112861168581494, flywheelPosition(8)) // Datapoint 8
    movingRegressor.push(0.129013254748914, flywheelPosition(9)) // Datapoint 9
    movingRegressor.push(0.14573729434739, flywheelPosition(10)) // Datapoint 10
    testFirstDerivative(movingRegressor, 82.83414815073291) // Datapoint: 0, Theoretical value: 83.0066489499545, Error: -0.2078%
    testSecondDerivative(movingRegressor, -154.84617912466734) // Datapoint: 0, Theoretical value: -164.489111009377, Error: -5.8624%
    movingRegressor.push(0.163080977673881, flywheelPosition(11)) // Datapoint 11
    testFirstDerivative(movingRegressor, 80.83430671887758) // Datapoint: 1, Theoretical value: 80.924915348848, Error: -0.112%
    testSecondDerivative(movingRegressor, -154.52127666692198) // Datapoint: 1, Theoretical value: -161.385377615499, Error: -4.2532%
    movingRegressor.push(0.181098482654215, flywheelPosition(12)) // Datapoint 12
    testFirstDerivative(movingRegressor, 78.77829854479525) // Datapoint: 2, Theoretical value: 78.8297052108031, Error: -0.0652%
    testSecondDerivative(movingRegressor, -153.16473454500255) // Datapoint: 2, Theoretical value: -158.241328111624, Error: -3.2081%
    movingRegressor.push(0.199851734088548, flywheelPosition(13)) // Datapoint 13
    testFirstDerivative(movingRegressor, 76.68917854978795) // Datapoint: 3, Theoretical value: 76.7204774755507, Error: -0.0408%
    testSecondDerivative(movingRegressor, -151.05377106974558) // Datapoint: 3, Theoretical value: -155.055067784803, Error: -2.5806%
    movingRegressor.push(0.219411988349432, flywheelPosition(14)) // Datapoint 14
    testFirstDerivative(movingRegressor, 74.57314796146238) // Datapoint: 4, Theoretical value: 74.5966498720006, Error: -0.0315%
    testSecondDerivative(movingRegressor, -148.77399328985166) // Datapoint: 4, Theoretical value: -151.824543946359, Error: -2.0093%
    movingRegressor.push(0.239861850988137, flywheelPosition(15)) // Datapoint 15
    testFirstDerivative(movingRegressor, 72.43104307362051) // Datapoint: 5, Theoretical value: 72.4575941879248, Error: -0.0366%
    testSecondDerivative(movingRegressor, -146.29110851513448) // Datapoint: 5, Theoretical value: -148.547526597246, Error: -1.519%
    movingRegressor.push(0.261297878827625, flywheelPosition(16)) // Datapoint 16
    testFirstDerivative(movingRegressor, 70.26499879303664) // Datapoint: 6, Theoretical value: 70.3026308003372, Error: -0.0535%
    testSecondDerivative(movingRegressor, -143.58937061930578) // Datapoint: 6, Theoretical value: -145.221585916134, Error: -1.1239%
    movingRegressor.push(0.283833984369796, flywheelPosition(17)) // Datapoint 17
    testFirstDerivative(movingRegressor, 68.07758327384173) // Datapoint: 7, Theoretical value: 68.1310223179495, Error: -0.0784%
    testSecondDerivative(movingRegressor, -140.67035054010245) // Datapoint: 7, Theoretical value: -141.84406590439, Error: -0.8275%
    movingRegressor.push(0.307605962104817, flywheelPosition(18)) // Datapoint 18
    testFirstDerivative(movingRegressor, 65.87145764731429) // Datapoint: 8, Theoretical value: 65.9419661500209, Error: -0.1069%
    testSecondDerivative(movingRegressor, -137.54570192933656) // Datapoint: 8, Theoretical value: -138.412053350131, Error: -0.6259%
    movingRegressor.push(0.332777616653774, flywheelPosition(19)) // Datapoint 19
    testFirstDerivative(movingRegressor, 63.64855418412446) // Datapoint: 9, Theoretical value: 63.7345857676683, Error: -0.135%
    testSecondDerivative(movingRegressor, -134.23327757538755) // Datapoint: 9, Theoretical value: -134.922341047831, Error: -0.5107%
    movingRegressor.push(0.359549232710504, flywheelPosition(20)) // Datapoint 20
    testFirstDerivative(movingRegressor, 61.41000388054384) // Datapoint: 10, Theoretical value: 61.5079203602521, Error: -0.1592%
    testSecondDerivative(movingRegressor, -130.74776846049085) // Datapoint: 10, Theoretical value: -131.371383910936, Error: -0.4747%
    movingRegressor.push(0.388169562514999, flywheelPosition(21)) // Datapoint 21
    testFirstDerivative(movingRegressor, 59.15707319102877) // Datapoint: 11, Theoretical value: 59.2609125050954, Error: -0.1752%
    testSecondDerivative(movingRegressor, -127.08642259786556) // Datapoint: 11, Theoretical value: -127.75524621423, Error: -0.5235%
    movingRegressor.push(0.418953264914326, flywheelPosition(22)) // Datapoint 22
    testFirstDerivative(movingRegressor, 56.88180606989459) // Datapoint: 12, Theoretical value: 56.9923933553014, Error: -0.194%
    testSecondDerivative(movingRegressor, -123.34941561726308) // Datapoint: 12, Theoretical value: -124.069537659016, Error: -0.5804%
    movingRegressor.push(0.452307108879146, flywheelPosition(23)) // Datapoint 23
    testFirstDerivative(movingRegressor, 54.582601533134564) // Datapoint: 13, Theoretical value: 54.7010646957755, Error: -0.2166%
    testSecondDerivative(movingRegressor, -119.53055207767893) // Datapoint: 13, Theoretical value: -120.309335206939, Error: -0.6473%
    movingRegressor.push(0.488770894429097, flywheelPosition(24)) // Datapoint 24
    testFirstDerivative(movingRegressor, 52.25778033833535) // Datapoint: 14, Theoretical value: 52.3854770038019, Error: -0.2438%
    testSecondDerivative(movingRegressor, -115.62262337592242) // Datapoint: 14, Theoretical value: -116.469086585965, Error: -0.7268%
    movingRegressor.push(0.52908442241122, flywheelPosition(25)) // Datapoint 25
    testFirstDerivative(movingRegressor, 49.905473188026015) // Datapoint: 15, Theoretical value: 50.0440023505143, Error: -0.2768%
    testSecondDerivative(movingRegressor, -111.61712925867924) // Datapoint: 15, Theoretical value: -112.542489895293, Error: -0.8222%
    movingRegressor.push(0.574303665896444, flywheelPosition(26)) // Datapoint 26
    testFirstDerivative(movingRegressor, 47.52311022188362) // Datapoint: 16, Theoretical value: 47.6748005513145, Error: -0.3182%
    testSecondDerivative(movingRegressor, -107.50388680863605) // Datapoint: 16, Theoretical value: -108.522341606437, Error: -0.9385%
    movingRegressor.push(0.626017879593542, flywheelPosition(27)) // Datapoint 27
    testFirstDerivative(movingRegressor, 45.10779333148005) // Datapoint: 17, Theoretical value: 45.2757763502753, Error: -0.371%
    testSecondDerivative(movingRegressor, -103.27042724609143) // Datapoint: 17, Theoretical value: -104.400342127248, Error: -1.0823%
    movingRegressor.push(0.686797656295626, flywheelPosition(28)) // Datapoint 28
    testFirstDerivative(movingRegressor, 42.656217001090866) // Datapoint: 18, Theoretical value: 42.8445244981284, Error: -0.4395%
    testSecondDerivative(movingRegressor, -98.89760722522843) // Datapoint: 18, Theoretical value: -100.166843393353, Error: -1.2671%
    movingRegressor.push(0.761258258676804, flywheelPosition(29)) // Datapoint 29
    testFirstDerivative(movingRegressor, 40.164445383379466) // Datapoint: 19, Theoretical value: 40.3782581761556, Error: -0.5295%
    testSecondDerivative(movingRegressor, -94.36804854289545) // Datapoint: 19, Theoretical value: -95.8105157156623, Error: -1.5055%
    movingRegressor.push(0.85918996538624, flywheelPosition(30)) // Datapoint 30
    testFirstDerivative(movingRegressor, 37.62591400313712) // Datapoint: 20, Theoretical value: 37.8737140208996, Error: -0.6543%
    testSecondDerivative(movingRegressor, -89.65680715011595) // Datapoint: 20, Theoretical value: -91.3178996709088, Error: -1.819%
    movingRegressor.push(1.00926618717299, flywheelPosition(31)) // Datapoint 31
    testFirstDerivative(movingRegressor, 35.034638378353414) // Datapoint: 21, Theoretical value: 35.3270234685551, Error: -0.8277%
    testSecondDerivative(movingRegressor, -84.72131538140094) // Datapoint: 21, Theoretical value: -86.6727901598317, Error: -2.2515%
    movingRegressor.push(2.01853237434599, flywheelPosition(32)) // Datapoint 32
    testFirstDerivative(movingRegressor, 32.554704256857185) // Datapoint: 22, Theoretical value: 32.7335342472893, Error: -0.5463%
    testSecondDerivative(movingRegressor, -81.72110692503432) // Datapoint: 22, Theoretical value: -81.8553682135038, Error: -0.164%
    movingRegressor.push(3.02779856151898, flywheelPosition(33)) // Datapoint 33
    testFirstDerivative(movingRegressor, 30.00081334885197) // Datapoint: 23, Theoretical value: 30.0875556300011, Error: -0.2883%
    testSecondDerivative(movingRegressor, -78.74799533116435) // Datapoint: 23, Theoretical value: -76.8409405553369, Error: 2.4818%
    movingRegressor.push(3.17787478330574, flywheelPosition(34)) // Datapoint 34
    testFirstDerivative(movingRegressor, 27.35089217200428) // Datapoint: 24, Theoretical value: 27.3819824840534, Error: -0.1135%
    testSecondDerivative(movingRegressor, -75.79217837836188) // Datapoint: 24, Theoretical value: -71.5980441226457, Error: 5.8579%
    movingRegressor.push(3.27580649001517, flywheelPosition(35)) // Datapoint 35
    testFirstDerivative(movingRegressor, 24.261558565351265) // Datapoint: 25, Theoretical value: 24.6077174058151, Error: -1.4067%
    testSecondDerivative(movingRegressor, -70.12075555794631) // Datapoint: 25, Theoretical value: -66.0854711273398, Error: 6.1062%
    movingRegressor.push(3.35026709239635, flywheelPosition(36)) // Datapoint 36
    testFirstDerivative(movingRegressor, 20.839561044443045) // Datapoint: 26, Theoretical value: 21.7527364967177, Error: -4.198%
    testSecondDerivative(movingRegressor, -63.11249257738829) // Datapoint: 26, Theoretical value: -60.2473455054648, Error: 4.7556%
    movingRegressor.push(3.41104686909844, flywheelPosition(37)) // Datapoint 37
    testFirstDerivative(movingRegressor, 16.55654915652279) // Datapoint: 27, Theoretical value: 18.8004784715502, Error: -11.9355%
    testSecondDerivative(movingRegressor, -53.837332652018624) // Datapoint: 27, Theoretical value: -54.0044029484732, Error: -0.3094%
    movingRegressor.push(3.46276108279553, flywheelPosition(38)) // Datapoint 38
    testFirstDerivative(movingRegressor, 12.074720481836774) // Datapoint: 28, Theoretical value: 15.7268191179949, Error: -23.2221%
    testSecondDerivative(movingRegressor, -44.54886993016548) // Datapoint: 28, Theoretical value: -47.2370928078489, Error: -5.6909%
    movingRegressor.push(3.50798032628076, flywheelPosition(39)) // Datapoint 39
    testFirstDerivative(movingRegressor, 8.012886623086782) // Datapoint: 29, Theoretical value: 12.4936663152318, Error: -35.8644%
    testSecondDerivative(movingRegressor, -35.753570917429) // Datapoint: 29, Theoretical value: -39.7484244987643, Error: -10.0503%
    movingRegressor.push(3.54829385426288, flywheelPosition(40)) // Datapoint 40
    testFirstDerivative(movingRegressor, 4.545091371669734) // Datapoint: 30, Theoretical value: 9.03268562508831, Error: -49.6817%
    testSecondDerivative(movingRegressor, -26.65309231071912) // Datapoint: 30, Theoretical value: -31.164858820935, Error: -14.4771%
    movingRegressor.push(3.58475763981283, flywheelPosition(41)) // Datapoint 41
    testFirstDerivative(movingRegressor, 3.426814788428654) // Datapoint: 31, Theoretical value: 5.18791555937216, Error: -33.9462%
    testSecondDerivative(movingRegressor, -17.795136426455066) // Datapoint: 31, Theoretical value: -20.5611388761721, Error: -13.4526%
    movingRegressor.push(3.61811148377765, flywheelPosition(42)) // Datapoint 42
    testFirstDerivative(movingRegressor, 2.9370468450692053) // Datapoint: 32, Theoretical value: 0
    testSecondDerivative(movingRegressor, -4.47100793336605e-14) // Datapoint: 32, Theoretical value: 0
    movingRegressor.push(3.64889518617698, flywheelPosition(43)) // Datapoint 43
    testFirstDerivative(movingRegressor, 3.4268147884281817) // Datapoint: 33, Theoretical value: 5.18791555937215, Error: -33.9462%
    testSecondDerivative(movingRegressor, 17.795136426456597) // Datapoint: 33, Theoretical value: 20.5611388761721, Error: -13.4526%
    movingRegressor.push(3.67751551598147, flywheelPosition(44)) // Datapoint 44
    testFirstDerivative(movingRegressor, 4.5450913716693435) // Datapoint: 34, Theoretical value: 9.03268562508831, Error: -49.6817%
    testSecondDerivative(movingRegressor, 26.65309231072167) // Datapoint: 34, Theoretical value: 31.164858820935, Error: -14.4771%
    movingRegressor.push(3.7042871320382, flywheelPosition(45)) // Datapoint 45
    testFirstDerivative(movingRegressor, 8.012886623085592) // Datapoint: 35, Theoretical value: 12.4936663152318, Error: -35.8644%
    testSecondDerivative(movingRegressor, 35.753570917438736) // Datapoint: 35, Theoretical value: 39.7484244987643, Error: -10.0503%
    movingRegressor.push(3.72945878658716, flywheelPosition(46)) // Datapoint 46
    testFirstDerivative(movingRegressor, 12.074720481837062) // Datapoint: 36, Theoretical value: 15.7268191179949, Error: -23.2221%
    testSecondDerivative(movingRegressor, 44.548869930174774) // Datapoint: 36, Theoretical value: 47.2370928078489, Error: -5.6909%
    movingRegressor.push(3.75323076432218, flywheelPosition(47)) // Datapoint 47
    testFirstDerivative(movingRegressor, 16.556549156523232) // Datapoint: 37, Theoretical value: 18.8004784715502, Error: -11.9355%
    testSecondDerivative(movingRegressor, 53.837332652031776) // Datapoint: 37, Theoretical value: 54.0044029484732, Error: -0.3094%
    movingRegressor.push(3.77576686986435, flywheelPosition(48)) // Datapoint 48
    testFirstDerivative(movingRegressor, 20.839561044444196) // Datapoint: 38, Theoretical value: 21.7527364967177, Error: -4.198%
    testSecondDerivative(movingRegressor, 63.112492577398605) // Datapoint: 38, Theoretical value: 60.2473455054648, Error: 4.7556%
    movingRegressor.push(3.79720289770384, flywheelPosition(49)) // Datapoint 49
    testFirstDerivative(movingRegressor, 24.261558565353653) // Datapoint: 39, Theoretical value: 24.6077174058151, Error: -1.4067%
    testSecondDerivative(movingRegressor, 70.12075555795316) // Datapoint: 39, Theoretical value: 66.0854711273397, Error: 6.1062%
    movingRegressor.push(3.81765276034255, flywheelPosition(50)) // Datapoint 50
    testFirstDerivative(movingRegressor, 27.350892172006184) // Datapoint: 40, Theoretical value: 27.3819824840534, Error: -0.1135%
    testSecondDerivative(movingRegressor, 75.79217837836936) // Datapoint: 40, Theoretical value: 71.5980441226458, Error: 5.8579%
    movingRegressor.push(3.83721301460343, flywheelPosition(51)) // Datapoint 51
    testFirstDerivative(movingRegressor, 30.000813348853853) // Datapoint: 41, Theoretical value: 30.0875556300011, Error: -0.2883%
    testSecondDerivative(movingRegressor, 78.7479953311694) // Datapoint: 41, Theoretical value: 76.8409405553369, Error: 2.4818%
    movingRegressor.push(3.85596626603776, flywheelPosition(52)) // Datapoint 52
    testFirstDerivative(movingRegressor, 32.554704256860305) // Datapoint: 42, Theoretical value: 32.7335342472893, Error: -0.5463%
    testSecondDerivative(movingRegressor, 81.7211069250296) // Datapoint: 42, Theoretical value: 81.8553682135038, Error: -0.164%
    movingRegressor.push(3.8739837710181, flywheelPosition(53)) // Datapoint 53
    testFirstDerivative(movingRegressor, 35.03463837835659) // Datapoint: 43, Theoretical value: 35.3270234685551, Error: -0.8277%
    testSecondDerivative(movingRegressor, 84.72131538139409) // Datapoint: 43, Theoretical value: 86.6727901598316, Error: -2.2515%
    movingRegressor.push(3.89132745434459, flywheelPosition(54)) // Datapoint 54
    testFirstDerivative(movingRegressor, 37.62591400313852) // Datapoint: 44, Theoretical value: 37.8737140208995, Error: -0.6543%
    testSecondDerivative(movingRegressor, 89.65680715011842) // Datapoint: 44, Theoretical value: 91.3178996709088, Error: -1.819%
    movingRegressor.push(3.90805149394306, flywheelPosition(55)) // Datapoint 55
    testFirstDerivative(movingRegressor, 40.16444538338078) // Datapoint: 45, Theoretical value: 40.3782581761556, Error: -0.5295%
    testSecondDerivative(movingRegressor, 94.36804854289478) // Datapoint: 45, Theoretical value: 95.8105157156622, Error: -1.5055%
    movingRegressor.push(3.92420358011048, flywheelPosition(56)) // Datapoint 56
    testFirstDerivative(movingRegressor, 42.65621700109159) // Datapoint: 46, Theoretical value: 42.8445244981284, Error: -0.4395%
    testSecondDerivative(movingRegressor, 98.8976072252162) // Datapoint: 46, Theoretical value: 100.166843393353, Error: -1.2671%
    movingRegressor.push(3.93982592677062, flywheelPosition(57)) // Datapoint 57
    testFirstDerivative(movingRegressor, 45.107793331479456) // Datapoint: 47, Theoretical value: 45.2757763502753, Error: -0.371%
    testSecondDerivative(movingRegressor, 103.27042724609468) // Datapoint: 47, Theoretical value: 104.400342127248, Error: -1.0823%
    movingRegressor.push(3.95495609143546, flywheelPosition(58)) // Datapoint 58
    testFirstDerivative(movingRegressor, 47.52311022188144) // Datapoint: 48, Theoretical value: 47.6748005513145, Error: -0.3182%
    testSecondDerivative(movingRegressor, 107.50388680865377) // Datapoint: 48, Theoretical value: 108.522341606437, Error: -0.9385%
    movingRegressor.push(3.96962764594556, flywheelPosition(59)) // Datapoint 59
    testFirstDerivative(movingRegressor, 49.90547318802567) // Datapoint: 49, Theoretical value: 50.0440023505143, Error: -0.2768%
    testSecondDerivative(movingRegressor, 111.6171292586839) // Datapoint: 49, Theoretical value: 112.542489895293, Error: -0.8222%
    movingRegressor.push(3.9838707296084, flywheelPosition(60)) // Datapoint 60
    testFirstDerivative(movingRegressor, 52.257780338336715) // Datapoint: 50, Theoretical value: 52.3854770038019, Error: -0.2438%
    testSecondDerivative(movingRegressor, 115.62262337591997) // Datapoint: 50, Theoretical value: 116.469086585965, Error: -0.7268%
    movingRegressor.push(3.99771250877485, flywheelPosition(61)) // Datapoint 61
    testFirstDerivative(movingRegressor, 54.582601533134664) // Datapoint: 51, Theoretical value: 54.7010646957755, Error: -0.2166%
    testSecondDerivative(movingRegressor, 119.53055207769025) // Datapoint: 51, Theoretical value: 120.309335206939, Error: -0.6473%
    movingRegressor.push(4.01117756132765, flywheelPosition(62)) // Datapoint 62
    testFirstDerivative(movingRegressor, 56.88180606989465) // Datapoint: 52, Theoretical value: 56.9923933553014, Error: -0.194%
    testSecondDerivative(movingRegressor, 123.34941561727602) // Datapoint: 52, Theoretical value: 124.069537659016, Error: -0.5804%
    movingRegressor.push(4.02428820041969, flywheelPosition(63)) // Datapoint 63
    testFirstDerivative(movingRegressor, 59.15707319103137) // Datapoint: 53, Theoretical value: 59.2609125050953, Error: -0.1752%
    testSecondDerivative(movingRegressor, 127.08642259787125) // Datapoint: 53, Theoretical value: 127.75524621423, Error: -0.5235%
    movingRegressor.push(4.02428820041969, flywheelPosition(64)) // Datapoint 64
    testFirstDerivative(movingRegressor, 61.4092644921854) // Datapoint: 54, Theoretical value: 61.5079203602521, Error: -0.1604%
    testSecondDerivative(movingRegressor, 130.75239206695665) // Datapoint: 54, Theoretical value: 131.371383910936, Error: -0.4712%
    movingRegressor.push(4.03706474869198, flywheelPosition(65)) // Datapoint 65
    testFirstDerivative(movingRegressor, 63.640121419942034) // Datapoint: 55, Theoretical value: 63.7345857676683, Error: -0.1482%
    testSecondDerivative(movingRegressor, 134.4267050080225) // Datapoint: 55, Theoretical value: 134.922341047831, Error: -0.3673%
    movingRegressor.push(4.05017538778402, flywheelPosition(66)) // Datapoint 66
    testFirstDerivative(movingRegressor, 65.8580068407444) // Datapoint: 56, Theoretical value: 65.9419661500209, Error: -0.1273%
    testSecondDerivative(movingRegressor, 138.16286801709333) // Datapoint: 56, Theoretical value: 138.412053350131, Error: -0.18%
    movingRegressor.push(4.06364044033682, flywheelPosition(67)) // Datapoint 67
    testFirstDerivative(movingRegressor, 68.16058815873384) // Datapoint: 57, Theoretical value: 68.1310223179495, Error: 0.0434%
    testSecondDerivative(movingRegressor, 145.8096042999086) // Datapoint: 57, Theoretical value: 141.84406590439, Error: 2.7957%
    movingRegressor.push(4.07748221950326, flywheelPosition(68)) // Datapoint 68
    testFirstDerivative(movingRegressor, 70.93683551451704) // Datapoint: 58, Theoretical value: 70.3026308003372, Error: 0.9021%
    testSecondDerivative(movingRegressor, 149.78213534495606) // Datapoint: 58, Theoretical value: 145.221585916134, Error: 3.1404%
    movingRegressor.push(4.0917253031661, flywheelPosition(69)) // Datapoint 69
    testFirstDerivative(movingRegressor, 74.92407845487435) // Datapoint: 59, Theoretical value: 72.4575941879248, Error: 3.404%
    testSecondDerivative(movingRegressor, 132.73044621752788) // Datapoint: 59, Theoretical value: 148.547526597246, Error: -10.6478%
    movingRegressor.push(4.1063968576762, flywheelPosition(70)) // Datapoint 70
    testFirstDerivative(movingRegressor, 78.8015924100813) // Datapoint: 60, Theoretical value: 74.5966498720006, Error: 5.6369%
    testSecondDerivative(movingRegressor, 106.63245642321523) // Datapoint: 60, Theoretical value: 151.824543946359, Error: -29.766%
    movingRegressor.push(4.12152702234105, flywheelPosition(71)) // Datapoint 71
    testFirstDerivative(movingRegressor, 81.58568213340521) // Datapoint: 61, Theoretical value: 76.7204774755507, Error: 6.3415%
    testSecondDerivative(movingRegressor, 79.59047582752277) // Datapoint: 61, Theoretical value: 155.055067784803, Error: -48.6695%
    movingRegressor.push(4.13714936900118, flywheelPosition(72)) // Datapoint 72
    testFirstDerivative(movingRegressor, 83.5340091576186) // Datapoint: 62, Theoretical value: 78.829705210803, Error: 5.9677%
    testSecondDerivative(movingRegressor, 49.1366463919624) // Datapoint: 62, Theoretical value: 158.241328111624, Error: -68.9483%
    movingRegressor.push(4.1533014551686, flywheelPosition(73)) // Datapoint 73
    testFirstDerivative(movingRegressor, 84.53400921513821) // Datapoint: 63, Theoretical value: 80.924915348848, Error: 4.4598%
    testSecondDerivative(movingRegressor, 15.44244849476114) // Datapoint: 63, Theoretical value: 161.385377615499, Error: -90.4313%
    movingRegressor.push(4.17002549476708, flywheelPosition(74)) // Datapoint 74
    testFirstDerivative(movingRegressor, 84.74488676672051) // Datapoint: 64, Theoretical value: 83.0066489499545, Error: 2.0941%
    testSecondDerivative(movingRegressor, -16.535417442823764) // Datapoint: 64, Theoretical value: -164.489111009377, Error: -89.9474%
    movingRegressor.push(4.18736917809357, flywheelPosition(75)) // Datapoint 75
    testFirstDerivative(movingRegressor, 84.16500085158938) // Datapoint: 65, Theoretical value: 80.924915348848, Error: 4.0038%
    testSecondDerivative(movingRegressor, -50.353884411702964) // Datapoint: 65, Theoretical value: -161.385377615499, Error: -68.799%
    movingRegressor.push(4.2053866830739, flywheelPosition(76)) // Datapoint 76
    testFirstDerivative(movingRegressor, 82.62451940476802) // Datapoint: 66, Theoretical value: 78.8297052108031, Error: 4.8139%
    testSecondDerivative(movingRegressor, -80.82060560143078) // Datapoint: 66, Theoretical value: -158.241328111624, Error: -48.9257%
    movingRegressor.push(4.22413993450824, flywheelPosition(77)) // Datapoint 77
    testFirstDerivative(movingRegressor, 80.24689536010004) // Datapoint: 67, Theoretical value: 76.7204774755507, Error: 4.5964%
    testSecondDerivative(movingRegressor, -107.66958122502962) // Datapoint: 67, Theoretical value: -155.055067784803, Error: -30.5604%
    movingRegressor.push(4.24370018876912, flywheelPosition(78)) // Datapoint 78
    testFirstDerivative(movingRegressor, 76.65302005089222) // Datapoint: 68, Theoretical value: 74.5966498720006, Error: 2.7567%
    testSecondDerivative(movingRegressor, -134.6433443717776) // Datapoint: 68, Theoretical value: -151.824543946359, Error: -11.3165%
    movingRegressor.push(4.26415005140783, flywheelPosition(79)) // Datapoint 79
    testFirstDerivative(movingRegressor, 72.8890979255932) // Datapoint: 69, Theoretical value: 72.4575941879248, Error: 0.5955%
    testSecondDerivative(movingRegressor, -151.9626953239174) // Datapoint: 69, Theoretical value: -148.547526597246, Error: 2.299%
    movingRegressor.push(4.28558607924731, flywheelPosition(80)) // Datapoint 80
    testFirstDerivative(movingRegressor, 70.31974248337076) // Datapoint: 70, Theoretical value: 70.3026308003372, Error: 0.0243%
    testSecondDerivative(movingRegressor, -148.25394679778054) // Datapoint: 70, Theoretical value: -145.221585916134, Error: 2.0881%
    movingRegressor.push(4.30812218478948, flywheelPosition(81)) // Datapoint 81
    testFirstDerivative(movingRegressor, 68.05413391282923) // Datapoint: 71, Theoretical value: 68.1310223179495, Error: -0.1129%
    testSecondDerivative(movingRegressor, -141.48712345453714) // Datapoint: 71, Theoretical value: -141.84406590439, Error: -0.2516%
    movingRegressor.push(4.33189416252451, flywheelPosition(82)) // Datapoint 82
    testFirstDerivative(movingRegressor, 65.85706172333767) // Datapoint: 72, Theoretical value: 65.9419661500209, Error: -0.1288%
    testSecondDerivative(movingRegressor, -137.82624862615242) // Datapoint: 72, Theoretical value: -138.412053350131, Error: -0.4232%
    movingRegressor.push(4.35706581707346, flywheelPosition(83)) // Datapoint 83
    testFirstDerivative(movingRegressor, 63.64766174694171) // Datapoint: 73, Theoretical value: 63.7345857676683, Error: -0.1364%
    testSecondDerivative(movingRegressor, -134.23506290344005) // Datapoint: 73, Theoretical value: -134.922341047831, Error: -0.5094%
    movingRegressor.push(4.38383743313019, flywheelPosition(84)) // Datapoint 84
    testFirstDerivative(movingRegressor, 61.41665794554365) // Datapoint: 74, Theoretical value: 61.5079203602521, Error: -0.1484%
    testSecondDerivative(movingRegressor, -130.65983476433297) // Datapoint: 74, Theoretical value: -131.371383910936, Error: -0.5416%
    movingRegressor.push(4.41245776293469, flywheelPosition(85)) // Datapoint 85
    testFirstDerivative(movingRegressor, 59.15707319102512) // Datapoint: 75, Theoretical value: 59.2609125050954, Error: -0.1752%
    testSecondDerivative(movingRegressor, -127.0864225978655) // Datapoint: 75, Theoretical value: -127.75524621423, Error: -0.5235%
    movingRegressor.push(4.44324146533401, flywheelPosition(86)) // Datapoint 86
    testFirstDerivative(movingRegressor, 56.88180606989374) // Datapoint: 76, Theoretical value: 56.9923933553014, Error: -0.194%
    testSecondDerivative(movingRegressor, -123.34941561723817) // Datapoint: 76, Theoretical value: -124.069537659016, Error: -0.5804%
    movingRegressor.push(4.47659530929884, flywheelPosition(87)) // Datapoint 87
    testFirstDerivative(movingRegressor, 54.58260153313432) // Datapoint: 77, Theoretical value: 54.7010646957755, Error: -0.2166%
    testSecondDerivative(movingRegressor, -119.53055207765779) // Datapoint: 77, Theoretical value: -120.309335206939, Error: -0.6473%
    movingRegressor.push(4.51305909484878, flywheelPosition(88)) // Datapoint 88
    testFirstDerivative(movingRegressor, 52.25778033833399) // Datapoint: 78, Theoretical value: 52.3854770038019, Error: -0.2438%
    testSecondDerivative(movingRegressor, -115.62262337591538) // Datapoint: 78, Theoretical value: -116.469086585965, Error: -0.7268%
    movingRegressor.push(4.55337262283091, flywheelPosition(89)) // Datapoint 89
    testFirstDerivative(movingRegressor, 49.90547318802436) // Datapoint: 79, Theoretical value: 50.0440023505143, Error: -0.2768%
    testSecondDerivative(movingRegressor, -111.61712925867104) // Datapoint: 79, Theoretical value: -112.542489895293, Error: -0.8222%
    movingRegressor.push(4.59859186631613, flywheelPosition(90)) // Datapoint 90
    testFirstDerivative(movingRegressor, 47.523110221884224) // Datapoint: 80, Theoretical value: 47.6748005513145, Error: -0.3182%
    testSecondDerivative(movingRegressor, -107.50388680862449) // Datapoint: 80, Theoretical value: -108.522341606437, Error: -0.9385%
    movingRegressor.push(4.65030608001323, flywheelPosition(91)) // Datapoint 91
    testFirstDerivative(movingRegressor, 45.107793331480536) // Datapoint: 81, Theoretical value: 45.2757763502753, Error: -0.371%
    testSecondDerivative(movingRegressor, -103.27042724608565) // Datapoint: 81, Theoretical value: -104.400342127248, Error: -1.0823%
    movingRegressor.push(4.71108585671531, flywheelPosition(92)) // Datapoint 92
    testFirstDerivative(movingRegressor, 42.65621700108852) // Datapoint: 82, Theoretical value: 42.8445244981284, Error: -0.4395%
    testSecondDerivative(movingRegressor, -98.8976072252145) // Datapoint: 82, Theoretical value: -100.166843393353, Error: -1.2671%
    movingRegressor.push(4.78554645909649, flywheelPosition(93)) // Datapoint 93
    testFirstDerivative(movingRegressor, 40.1644453833772) // Datapoint: 83, Theoretical value: 40.3782581761556, Error: -0.5295%
    testSecondDerivative(movingRegressor, -94.36804854287193) // Datapoint: 83, Theoretical value: -95.8105157156623, Error: -1.5055%
    movingRegressor.push(4.88347816580593, flywheelPosition(94)) // Datapoint 94
    testFirstDerivative(movingRegressor, 37.62591400313477) // Datapoint: 84, Theoretical value: 37.8737140208996, Error: -0.6543%
    testSecondDerivative(movingRegressor, -89.65680715009492) // Datapoint: 84, Theoretical value: -91.3178996709088, Error: -1.819%
    movingRegressor.push(5.03355438759268, flywheelPosition(95)) // Datapoint 95
    testFirstDerivative(movingRegressor, 35.03463837835085) // Datapoint: 85, Theoretical value: 35.3270234685551, Error: -0.8277%
    testSecondDerivative(movingRegressor, -84.72131538138117) // Datapoint: 85, Theoretical value: -86.6727901598317, Error: -2.2515%
    movingRegressor.push(6.04282057476568, flywheelPosition(96)) // Datapoint 96
    testFirstDerivative(movingRegressor, 32.55470425685576) // Datapoint: 86, Theoretical value: 32.7335342472893, Error: -0.5463%
    testSecondDerivative(movingRegressor, -81.72110692501245) // Datapoint: 86, Theoretical value: -81.8553682135038, Error: -0.164%
    movingRegressor.push(7.05208676193867, flywheelPosition(97)) // Datapoint 97
    testFirstDerivative(movingRegressor, 30.000813348851636) // Datapoint: 87, Theoretical value: 30.0875556300011, Error: -0.2883%
    testSecondDerivative(movingRegressor, -78.74799533113246) // Datapoint: 87, Theoretical value: -76.8409405553369, Error: 2.4818%
    movingRegressor.push(7.20216298372543, flywheelPosition(98)) // Datapoint 98
    testFirstDerivative(movingRegressor, 27.350892172007832) // Datapoint: 88, Theoretical value: 27.3819824840534, Error: -0.1135%
    testSecondDerivative(movingRegressor, -75.7921783783176) // Datapoint: 88, Theoretical value: -71.5980441226457, Error: 5.8579%
    movingRegressor.push(7.30009469043486, flywheelPosition(99)) // Datapoint 99
    testFirstDerivative(movingRegressor, 24.261558565354846) // Datapoint: 89, Theoretical value: 24.6077174058151, Error: -1.4067%
    testSecondDerivative(movingRegressor, -70.1207555579066) // Datapoint: 89, Theoretical value: -66.0854711273398, Error: 6.1062%
    movingRegressor.push(7.37455529281604, flywheelPosition(100)) // Datapoint 100
    testFirstDerivative(movingRegressor, 20.83956104444826) // Datapoint: 90, Theoretical value: 21.7527364967177, Error: -4.198%
    testSecondDerivative(movingRegressor, -63.112492577349094) // Datapoint: 90, Theoretical value: -60.2473455054648, Error: 4.7556%
    movingRegressor.push(7.43533506951812, flywheelPosition(101)) // Datapoint 101
    testFirstDerivative(movingRegressor, 16.55654915653065) // Datapoint: 91, Theoretical value: 18.8004784715502, Error: -11.9355%
    testSecondDerivative(movingRegressor, -53.837332651976865) // Datapoint: 91, Theoretical value: -54.0044029484732, Error: -0.3094%
    movingRegressor.push(7.48704928321522, flywheelPosition(102)) // Datapoint 102
    testFirstDerivative(movingRegressor, 12.074720481845162) // Datapoint: 92, Theoretical value: 15.7268191179949, Error: -23.2221%
    testSecondDerivative(movingRegressor, -44.548869930134266) // Datapoint: 92, Theoretical value: -47.2370928078489, Error: -5.6909%
    movingRegressor.push(7.53226852670045, flywheelPosition(103)) // Datapoint 103
    testFirstDerivative(movingRegressor, 8.012886623087724) // Datapoint: 93, Theoretical value: 12.4936663152318, Error: -35.8644%
    testSecondDerivative(movingRegressor, -35.75357091742446) // Datapoint: 93, Theoretical value: -39.7484244987643, Error: -10.0503%
    movingRegressor.push(7.57258205468257, flywheelPosition(104)) // Datapoint 104
    testFirstDerivative(movingRegressor, 4.5450913716693435) // Datapoint: 94, Theoretical value: 9.03268562508831, Error: -49.6817%
    testSecondDerivative(movingRegressor, -26.65309231072179) // Datapoint: 94, Theoretical value: -31.164858820935, Error: -14.4771%
    movingRegressor.push(7.60904584023252, flywheelPosition(105)) // Datapoint 105
    testFirstDerivative(movingRegressor, 3.426814788428061) // Datapoint: 95, Theoretical value: 5.18791555937216, Error: -33.9462%
    testSecondDerivative(movingRegressor, -17.795136426457294) // Datapoint: 95, Theoretical value: -20.5611388761721, Error: -13.4526%
    movingRegressor.push(7.64239968419734, flywheelPosition(106)) // Datapoint 106
    testFirstDerivative(movingRegressor, 2.9370468450691702) // Datapoint: 96, Theoretical value: 0
    testSecondDerivative(movingRegressor, -1.3008829370198072e-13) // Datapoint: 96, Theoretical value: 0
    movingRegressor.push(7.67318338659667, flywheelPosition(107)) // Datapoint 107
    testFirstDerivative(movingRegressor, 3.4268147884282882) // Datapoint: 97, Theoretical value: 5.18791555937215, Error: -33.9462%
    testSecondDerivative(movingRegressor, 17.795136426456157) // Datapoint: 97, Theoretical value: 20.5611388761721, Error: -13.4526%
    movingRegressor.push(7.70180371640116, flywheelPosition(108)) // Datapoint 108
    testFirstDerivative(movingRegressor, 4.545091371669372) // Datapoint: 98, Theoretical value: 9.03268562508831, Error: -49.6817%
    testSecondDerivative(movingRegressor, 26.653092310721394) // Datapoint: 98, Theoretical value: 31.164858820935, Error: -14.4771%
    movingRegressor.push(7.72857533245789, flywheelPosition(109)) // Datapoint 109
    testFirstDerivative(movingRegressor, 8.012886623085848) // Datapoint: 99, Theoretical value: 12.4936663152318, Error: -35.8644%
    testSecondDerivative(movingRegressor, 35.75357091743763) // Datapoint: 99, Theoretical value: 39.7484244987643, Error: -10.0503%
    movingRegressor.push(7.75374698700685, flywheelPosition(110)) // Datapoint 110
    testFirstDerivative(movingRegressor, 12.074720481837346) // Datapoint: 100, Theoretical value: 15.7268191179949, Error: -23.2221%
    testSecondDerivative(movingRegressor, 44.548869930172586) // Datapoint: 100, Theoretical value: 47.2370928078489, Error: -5.6909%
    movingRegressor.push(7.77751896474187, flywheelPosition(111)) // Datapoint 111
    testFirstDerivative(movingRegressor, 16.55654915652275) // Datapoint: 101, Theoretical value: 18.8004784715502, Error: -11.9355%
    testSecondDerivative(movingRegressor, 53.837332652029026) // Datapoint: 101, Theoretical value: 54.0044029484732, Error: -0.3094%
    movingRegressor.push(7.80005507028404, flywheelPosition(112)) // Datapoint 112
    testFirstDerivative(movingRegressor, 20.839561044444224) // Datapoint: 102, Theoretical value: 21.7527364967177, Error: -4.198%
    testSecondDerivative(movingRegressor, 63.11249257739589) // Datapoint: 102, Theoretical value: 60.2473455054648, Error: 4.7556%
    movingRegressor.push(7.82149109812353, flywheelPosition(113)) // Datapoint 113
    testFirstDerivative(movingRegressor, 24.261558565353255) // Datapoint: 103, Theoretical value: 24.6077174058151, Error: -1.4067%
    testSecondDerivative(movingRegressor, 70.12075555795096) // Datapoint: 103, Theoretical value: 66.0854711273397, Error: 6.1062%
    movingRegressor.push(7.84194096076223, flywheelPosition(114)) // Datapoint 114
    testFirstDerivative(movingRegressor, 27.3508921720055) // Datapoint: 104, Theoretical value: 27.3819824840534, Error: -0.1135%
    testSecondDerivative(movingRegressor, 75.79217837836653) // Datapoint: 104, Theoretical value: 71.5980441226458, Error: 5.8579%
    movingRegressor.push(7.86150121502312, flywheelPosition(115)) // Datapoint 115
    testFirstDerivative(movingRegressor, 30.000813348853285) // Datapoint: 105, Theoretical value: 30.0875556300011, Error: -0.2883%
    testSecondDerivative(movingRegressor, 78.74799533116726) // Datapoint: 105, Theoretical value: 76.8409405553369, Error: 2.4818%
    movingRegressor.push(7.88025446645745, flywheelPosition(116)) // Datapoint 116
    testFirstDerivative(movingRegressor, 32.554704256857804) // Datapoint: 106, Theoretical value: 32.7335342472893, Error: -0.5463%
    testSecondDerivative(movingRegressor, 81.7211069250391) // Datapoint: 106, Theoretical value: 81.8553682135038, Error: -0.164%
    movingRegressor.push(7.89827197143778, flywheelPosition(117)) // Datapoint 117
    testFirstDerivative(movingRegressor, 35.034638378354316) // Datapoint: 107, Theoretical value: 35.3270234685551, Error: -0.8277%
    testSecondDerivative(movingRegressor, 84.7213153814055) // Datapoint: 107, Theoretical value: 86.6727901598316, Error: -2.2515%
    movingRegressor.push(7.91561565476428, flywheelPosition(118)) // Datapoint 118
    testFirstDerivative(movingRegressor, 37.62591400313738) // Datapoint: 108, Theoretical value: 37.8737140208995, Error: -0.6543%
    testSecondDerivative(movingRegressor, 89.65680715011521) // Datapoint: 108, Theoretical value: 91.3178996709088, Error: -1.819%
    movingRegressor.push(7.93233969436275, flywheelPosition(119)) // Datapoint 119
    testFirstDerivative(movingRegressor, 40.16444538337839) // Datapoint: 109, Theoretical value: 40.3782581761556, Error: -0.5295%
    testSecondDerivative(movingRegressor, 94.36804854290295) // Datapoint: 109, Theoretical value: 95.8105157156622, Error: -1.5055%
    movingRegressor.push(7.94849178053017, flywheelPosition(120)) // Datapoint 120
    testFirstDerivative(movingRegressor, 42.6562170010892) // Datapoint: 110, Theoretical value: 42.8445244981284, Error: -0.4395%
    testSecondDerivative(movingRegressor, 98.89760722522645) // Datapoint: 110, Theoretical value: 100.166843393353, Error: -1.2671%
    movingRegressor.push(7.9641141271903, flywheelPosition(121)) // Datapoint 121
    testFirstDerivative(movingRegressor, 45.10779333147889) // Datapoint: 111, Theoretical value: 45.2757763502753, Error: -0.371%
    testSecondDerivative(movingRegressor, 103.27042724608259) // Datapoint: 111, Theoretical value: 104.400342127248, Error: -1.0823%
    movingRegressor.push(7.97924429185515, flywheelPosition(122)) // Datapoint 122
    testFirstDerivative(movingRegressor, 47.52311022188121) // Datapoint: 112, Theoretical value: 47.6748005513145, Error: -0.3182%
    testSecondDerivative(movingRegressor, 107.5038868086363) // Datapoint: 112, Theoretical value: 108.522341606437, Error: -0.9385%
    movingRegressor.push(7.99391584636525, flywheelPosition(123)) // Datapoint 123
    testFirstDerivative(movingRegressor, 49.90547318802339) // Datapoint: 113, Theoretical value: 50.0440023505143, Error: -0.2768%
    testSecondDerivative(movingRegressor, 111.6171292586918) // Datapoint: 113, Theoretical value: 112.542489895293, Error: -0.8222%
    movingRegressor.push(8.00815893002809, flywheelPosition(124)) // Datapoint 124
    testFirstDerivative(movingRegressor, 52.25778033833262) // Datapoint: 114, Theoretical value: 52.3854770038019, Error: -0.2438%
    testSecondDerivative(movingRegressor, 115.62262337593003) // Datapoint: 114, Theoretical value: 116.469086585965, Error: -0.7268%
    movingRegressor.push(8.02200070919454, flywheelPosition(125)) // Datapoint 125
    testFirstDerivative(movingRegressor, 54.58260153313279) // Datapoint: 115, Theoretical value: 54.7010646957755, Error: -0.2166%
    testSecondDerivative(movingRegressor, 119.53055207766805) // Datapoint: 115, Theoretical value: 120.309335206939, Error: -0.6473%
    movingRegressor.push(8.03546576174734, flywheelPosition(126)) // Datapoint 126
    testFirstDerivative(movingRegressor, 56.88180606989306) // Datapoint: 116, Theoretical value: 56.9923933553014, Error: -0.194%
    testSecondDerivative(movingRegressor, 123.34941561725897) // Datapoint: 116, Theoretical value: 124.069537659016, Error: -0.5804%
    movingRegressor.push(8.04857640083938, flywheelPosition(127)) // Datapoint 127
    testFirstDerivative(movingRegressor, 59.15707319102762) // Datapoint: 117, Theoretical value: 59.2609125050953, Error: -0.1752%
    testSecondDerivative(movingRegressor, 127.08642259784496) // Datapoint: 117, Theoretical value: 127.75524621423, Error: -0.5235%
    movingRegressor.push(8.06135294911167, flywheelPosition(128)) // Datapoint 128
    testFirstDerivative(movingRegressor, 61.41000388054488) // Datapoint: 118, Theoretical value: 61.5079203602521, Error: -0.1592%
    testSecondDerivative(movingRegressor, 130.7477684604497) // Datapoint: 118, Theoretical value: 131.371383910936, Error: -0.4747%
    movingRegressor.push(8.07381397226209, flywheelPosition(129)) // Datapoint 129
    testFirstDerivative(movingRegressor, 63.64197850554626) // Datapoint: 119, Theoretical value: 63.7345857676683, Error: -0.1453%
    testSecondDerivative(movingRegressor, 134.33883913477578) // Datapoint: 119, Theoretical value: 134.922341047831, Error: -0.4325%
    movingRegressor.push(8.08597647902856, flywheelPosition(130)) // Datapoint 130
    testFirstDerivative(movingRegressor, 65.85414584244745) // Datapoint: 120, Theoretical value: 65.9419661500209, Error: -0.1332%
    testSecondDerivative(movingRegressor, 137.86436162997316) // Datapoint: 120, Theoretical value: 138.412053350131, Error: -0.3957%
    movingRegressor.push(8.09785609325274, flywheelPosition(131)) // Datapoint 131
    testFirstDerivative(movingRegressor, 68.04754048555947) // Datapoint: 121, Theoretical value: 68.1310223179495, Error: -0.1225%
    testSecondDerivative(movingRegressor, 141.3285175619492) // Datapoint: 121, Theoretical value: 141.84406590439, Error: -0.3635%
    movingRegressor.push(8.10946720260155, flywheelPosition(132)) // Datapoint 132
    testFirstDerivative(movingRegressor, 70.22309927954097) // Datapoint: 122, Theoretical value: 70.3026308003372, Error: -0.1131%
    testSecondDerivative(movingRegressor, 144.73503205201501) // Datapoint: 122, Theoretical value: 145.221585916134, Error: -0.335%
    movingRegressor.push(8.1208230876678, flywheelPosition(133)) // Datapoint 133
    testFirstDerivative(movingRegressor, 72.3816746494283) // Datapoint: 123, Theoretical value: 72.4575941879248, Error: -0.1048%
    testSecondDerivative(movingRegressor, 148.08724402382407) // Datapoint: 123, Theoretical value: 148.547526597246, Error: -0.3099%
    movingRegressor.push(8.13193603449435, flywheelPosition(134)) // Datapoint 134
    testFirstDerivative(movingRegressor, 74.52404555335602) // Datapoint: 124, Theoretical value: 74.5966498720006, Error: -0.0973%
    testSecondDerivative(movingRegressor, 151.3881626086978) // Datapoint: 124, Theoretical value: 151.824543946359, Error: -0.2874%
  })
})

/**
 * The drives are sampled on the 201 points of CurveMetrics.test.ts and the recovery on its 441 points, followed by 11 more points,
 * as the regressor reports the datapoint at the start of its flank of 12. The noise is applied to the timing, like in TSQuadraticSeries.test.ts,
 * so both testers are fed the same data
 */
describe('Test of the Moving Regressor behaviour with clean data from known artificial curves, first derivative, flanklength 12, with inflectionpoints', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_01 'Basic Pyramid'
   */
  test('FirstDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, pyramid, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 174) // Theoretical value: 174, error: 0%
    testCurveAverage(curveMetrics, 54.34066129698423) // Theoretical value: 54.31160053895574, error: 0.054%
    testCurvePeak(curveMetrics, 107.32125725999744) // Theoretical value: 108.33518183950437, error: -0.94%
    testCurvePeakPosition(curveMetrics, 0.5202312138728323) // Theoretical value: 0.5202312138728323, error: 0%
    testCurve(curveMetrics, [0.5770246774570502, 1.774337534813224, 2.971650392169387, 4.168963249525513, 5.36627610688158, 6.5635889642376135, 7.760901821593611, 8.958214678949615, 10.155527536305627, 11.352840393661637, 12.550153251017683, 13.747466108373782, 14.94477896572988, 16.142091823085963, 17.339404680442, 18.536717537798015, 19.73403039515405, 20.931343252510104, 22.128656109866174, 23.32596896722231, 24.523281824578486, 25.720594681934692, 26.917907539290887, 28.115220396647075, 29.3125332540032, 30.509846111359245, 31.707158968715234, 32.90447182607122, 34.101784683427226, 35.29909754078327, 36.49641039813936, 37.6937232554955, 38.89103611285164, 40.088348970207775, 41.2856618275639, 42.48297468491998, 43.68028754227606, 44.87760039963213, 46.07491325698818, 47.272226114344214, 48.469538971700324, 49.66685182905642, 50.8641646864125, 52.06147754376856, 53.25879040112463, 54.45610325848069, 55.65341611583673, 56.850728973192766, 58.048041830548804, 59.245354687904864, 60.44266754526099, 61.639980402617105, 62.83729325997323, 64.03460611732936, 65.23191897468544, 66.42923183204155, 67.62654468939762, 68.82385754675369, 70.02117040410968, 71.21848326146575, 72.41579611882182, 73.61310897617788, 74.81042183353397, 76.00773469089008, 77.20504754824626, 78.4023604056024, 79.59967326295853, 80.79698612031466, 81.99429897767075, 83.19161183502685, 84.38892469238289, 85.58623754973887, 86.7835504070949, 87.9808632644509, 89.17817612180694, 90.375488979163, 91.57280183651915, 92.77011469387533, 93.96742755123145, 95.16474040858762, 96.36205326594374, 97.55936612330008, 98.78613293998306, 100.0634746104805, 101.42182357706581, 102.85654721709898, 104.26680870116112, 105.53544662418308, 106.53782323725213, 107.14538245018714, 107.32125725999744, 107.05264750586497, 106.35235360909138, 105.25724204629692, 103.89586881400842, 102.39287204609728, 100.86541327346742, 99.4143292675968, 98.04425255841193, 96.72475069813922, 95.4347027935425, 94.14465488894626, 92.85460698435, 91.56455907975374, 90.27451117515741, 88.98446327056118, 87.69441536596494, 86.40436746136882, 85.11431955677281, 83.82427165217675, 82.5342237475808, 81.24417584298487, 79.95412793838872, 78.66408003379271, 77.37403212919656, 76.08398422460021, 74.79393632000387, 73.5038884154074, 72.21384051081105, 70.92379260621473, 69.63374470161861, 68.34369679702232, 67.0536488924262, 65.76360098783005, 64.47355308323387, 63.18350517863769, 61.893457274041396, 60.60340936944516, 59.31336146484898, 58.02331356025286, 56.733265655656766, 55.44321775106076, 54.153169846464834, 52.863121941868854, 51.57307403727276, 50.28302613267661, 48.99297822808035, 47.70293032348411, 46.41288241888759, 45.1228345142913, 43.83278660969492, 42.54273870509874, 41.252690800502535, 39.962642895906356, 38.67259499131032, 37.38254708671414, 36.092499182118104, 34.80245127752201, 33.51240337292586, 32.22235546832974, 30.932307563733445, 29.642259659137153, 28.35221175454103, 27.062163849944795, 25.772115945348645, 24.48206804075241, 23.19202013615623, 21.90197223155988, 20.611924326963702, 19.32187642236744, 18.03182851777126, 16.74178061317491, 15.451732708578788, 14.161684803982695, 12.871636899386715, 11.581588994790565, 10.291541090194414, 9.00149318559815, 7.711445281002, 6.421397376405679, 5.131349471809386, 3.8413015672132076, 2.551253662617029, 1.2612057580208216])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_02 'Parabola'
   */
  test('FirstDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, parabola, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 182) // Theoretical value: 182, error: 0%
    testCurveAverage(curveMetrics, 51.587603741018306) // Theoretical value: 51.55427781937261, error: 0.065%
    testCurvePeak(curveMetrics, 77.33213656285163) // Theoretical value: 77.29859695091184, error: 0.043%
    testCurvePeakPosition(curveMetrics, 0.5027624309392266) // Theoretical value: 0.5027624309392266, error: 0%
    testCurve(curveMetrics, [0.8965098400011566, 2.581593526608213, 4.247732833721903, 5.893941609331023, 7.519475099933583, 9.124091372362672, 10.710056143371947, 12.277365968848354, 13.82601954431412, 15.356017388422126, 16.867359797602138, 18.360046893173475, 19.83407872729584, 21.289455324503635, 22.726176697340165, 24.144242852685974, 25.54365379454518, 26.924409525364673, 28.286510046702688, 29.629955359589104, 30.954745464724557, 32.260880362597995, 33.5483600535601, 34.81718453786779, 36.06735381571171, 37.29886788723623, 38.511726752551695, 39.70593041174472, 40.88147886488319, 42.03837211202184, 43.17661015320436, 44.296192988466146, 45.39712061783638, 46.47939304133873, 47.54301025899305, 48.58797227081702, 49.614279076824715, 50.62193067702729, 51.6109270714351, 52.581268260057655, 53.53295424290265, 54.465985019975825, 55.38036059128335, 56.27608095683028, 57.15314611662056, 58.011556070658614, 58.85131081894771, 59.672410361490904, 60.47485469829067, 61.25864382934883, 62.02377775466813, 62.77025647425088, 63.49807998809854, 64.20724829621258, 64.89776139859397, 65.56961929524394, 66.22282198616416, 66.85736947135554, 67.47326175081906, 68.07049882455536, 68.6490806925652, 69.20900735484926, 69.75027881140805, 70.2728950622429, 70.77685610735395, 71.26216194674141, 71.72881258040604, 72.1768080083477, 72.60614823056743, 73.01683324706552, 73.40886305784201, 73.78223766289736, 74.13695706223223, 74.47302125584685, 74.79043024374064, 75.08918402591418, 75.3692826023678, 75.63072597310072, 75.87351413811413, 76.09764709740865, 76.30312485098398, 76.48994739883928, 76.65811474097559, 76.80762687739332, 76.93848380809158, 77.05068553307075, 77.14423205233132, 77.21912336587293, 77.27535947369583, 77.31294037579978, 77.33186607218484, 77.33213656285163, 77.31375184779954, 77.2767119270283, 77.22101680053902, 77.14666646833122, 77.05366093040342, 76.94200018675653, 76.81168423739165, 76.6627130823079, 76.4950867215052, 76.30880515498309, 76.1038683827409, 75.88027640477968, 75.6380292210991, 75.37712683169875, 75.09756923657883, 74.79935643573913, 74.48248842917846, 74.14696521689794, 73.79278679889691, 73.41995317517446, 73.02846434573141, 72.61832031056676, 72.1895210696795, 71.74206662307063, 71.27595697073991, 70.79119211268569, 70.28777204890775, 69.76569677940601, 69.22496630418, 68.66558062322952, 68.08753973655301, 67.49084364414895, 66.87549234601956, 66.2414858421626, 65.588824132576, 64.91750721725974, 64.22753509621207, 63.51890776943192, 62.79162523691828, 62.04568749866931, 61.281094554683435, 60.49784640495827, 59.69594304949199, 58.87538448828208, 58.036170721327835, 57.17830174862513, 56.30177757016827, 55.4065981859562, 54.49276359598369, 53.56027380024483, 52.60912879873507, 51.639328591448134, 50.650873178374866, 49.643762559507024, 48.617996734835145, 47.57357570434789, 46.51049946803056, 45.42876802586568, 44.32838137783233, 43.20933952390945, 42.07164246406745, 40.91529019826797, 39.740282726471804, 38.54662004862456, 37.33430216465527, 36.103329074479035, 34.85370077798751, 33.585417275037344, 32.29847856543867, 30.99288464893786, 29.668635525185152, 28.32573119369883, 26.96417165378645, 25.583956904427936, 24.185086944086123, 22.767561770346532, 21.33138137926278, 19.87654576406817, 18.403054912447544, 16.910908800365917, 15.40010737685725, 13.870650523670008, 12.322537951712832, 10.75576914062043, 9.170345276997352, 7.566269902350484, 5.943540292623879, 4.30215504817437, 2.6421137504416947, 0.9634162856227704])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_03 'dromedaryLeft'
   */
  test('FirstDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryLeft, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 187) // Theoretical value: 187, error: 0%
    testCurveAverage(curveMetrics, 49.95979532073073) // Theoretical value: 49.91674021692051, error: 0.086%
    testCurvePeak(curveMetrics, 73.90557168420636) // Theoretical value: 73.85240674945928, error: 0.072%
    testCurvePeakPosition(curveMetrics, 0.3763440860215054) // Theoretical value: 0.3763440860215054, error: 0%
    testCurve(curveMetrics, [1.5607534059696757, 3.6218752063872426, 5.654746442626887, 7.657587420824385, 9.628835036482423, 11.567313742376761, 13.472644628314074, 15.348403376559217, 17.194588533370585, 19.011201427509945, 20.79824270855197, 22.555712642869583, 24.28361134723353, 25.981938877644087, 27.650695263212903, 29.289880520135142, 30.899494657944842, 32.47953768252731, 34.030009597665575, 35.55091040587624, 37.04224010888255, 38.50399870789709, 39.93618620379302, 41.33880259721038, 42.71184788862824, 44.0553220784111, 45.369225166839655, 46.65355715413297, 47.90831804046389, 49.13350782597097, 50.329126510766905, 51.49517409494288, 52.631650578573186, 53.73855596171974, 54.81589024443431, 55.86365342676079, 56.88184550873563, 57.8704664903898, 58.829516371750245, 59.758995152839915, 60.658902833677985, 61.5292394142822, 62.37000489466749, 63.18119927484605, 63.96282255483008, 64.71487473462913, 65.43735581425157, 66.13026579370643, 66.7936046730005, 67.42737245213874, 68.03156913112703, 68.6061947099707, 69.15124918867394, 69.66673256723999, 70.15264484567301, 70.60898602397599, 71.03575610215105, 71.4329550802016, 71.8005829581294, 72.1386397359364, 72.44712541362466, 72.72603999119497, 72.9753834686491, 73.19515584598824, 73.38535712321332, 73.54598730032458, 73.6770463773239, 73.77853435421193, 73.85045123098737, 73.89279700765208, 73.90557168420636, 73.88877526064893, 73.84240773698052, 73.76646911320091, 73.66095938930967, 73.52587856530617, 73.36122664119023, 73.16700361696078, 72.94320949261689, 72.68984426815858, 72.40690794358379, 72.09440051889149, 71.75232199407996, 71.380672369147, 70.97945164409137, 70.54865981890995, 70.0882968936006, 69.59836286816076, 69.07885774258733, 68.52978151687662, 67.95113419102466, 67.34291576502741, 66.70512623887974, 66.03776561257601, 65.34083388611027, 64.61433105947515, 63.85825713266303, 63.07261210566425, 62.25739597846864, 61.41260875106617, 60.53825042344319, 59.63432099558297, 58.70082046746943, 57.73774883908193, 56.74510611039673, 55.72289228138749, 54.671107352022275, 53.58975132226239, 52.47882419206445, 51.32995597464543, 50.14526649038561, 48.91260762979161, 47.59741313559326, 46.164140629787454, 44.616536485084595, 43.07192153003962, 41.68041083223004, 40.59252999286787, 39.89295523727093, 39.63358442526835, 39.83724551352344, 40.47102099689985, 41.48678645560928, 42.78144512545627, 44.18251833987054, 45.553556288951626, 46.77842762216454, 47.85287168469115, 48.822195392022735, 49.71725855797259, 50.53605674974539, 51.28810895261246, 51.98101895217588, 52.614786748812435, 53.189412342832014, 53.70489573448158, 54.161236923971366, 54.55843591147263, 54.89649269711468, 55.175407281011196, 55.395179663252335, 55.5558098439032, 55.657297823003205, 55.69964360058672, 55.682847176664325, 55.60690855123288, 55.471827724271, 55.27760469573862, 55.024239465576294, 54.71173203371108, 54.34008240003864, 53.90929056443774, 53.419356526755124, 52.870280286800494, 52.26206184433278, 51.59470119908386, 50.868198350711836, 50.082553298790515, 49.237766042800274, 48.33383658210664, 47.37076491591691, 46.348551043230856, 45.26719496277977, 44.12669667293687, 42.9270561715808, 41.668273455924634, 40.35034852221682, 38.9732813653479, 37.53707197819125, 36.041720350571495, 34.487226467593985, 32.873590306760605, 31.200811832858278, 29.468890988434964, 27.677827675064748, 25.827621713935287, 23.91827275654549, 21.949780065065227, 19.922141932121917, 17.8353542192408, 15.68940985807427, 13.484327760358326, 11.220155375059846, 8.8968524250879, 6.514400742313683, 4.0727945870095255, 1.5720328075890393])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_04 'dromedaryRight'
   */
  test('FirstDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryRight, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 186) // Theoretical value: 186, error: 0%
    testCurveAverage(curveMetrics, 50.300829692972556) // Theoretical value: 50.25793804487598, error: 0.085%
    testCurvePeak(curveMetrics, 71.81903311916795) // Theoretical value: 71.76586818655701, error: 0.074%
    testCurvePeakPosition(curveMetrics, 0.6270270270270271) // Theoretical value: 0.6270270270270271, error: 0%
    testCurve(curveMetrics, [2.4432849348863535, 5.037361073659188, 7.579552591477299, 10.065242601938493, 12.490874234334859, 14.853323739987458, 17.15024457829868, 19.380873158041556, 21.552348310808544, 23.664676151644287, 25.717859506526054, 27.711899544273837, 29.646796785179934, 31.52255148235546, 33.339163769004635, 35.09663372001392, 36.79496137986678, 38.43414677623948, 40.014189927042736, 41.53509084426215, 42.99684953615624, 44.39946600856243, 45.74294026569975, 47.027272310678086, 48.25246214582978, 49.41850977293247, 50.52541519336018, 51.5731784081883, 52.56179941826634, 53.49127822427455, 54.3616148267613, 55.172809226170706, 55.924861422867565, 56.61777141715063, 57.251539209267435, 57.82616479942259, 58.341648187785836, 58.797989374496304, 59.19518835967012, 59.533245143402326, 59.81215972576799, 60.03193210682793, 60.192562286628075, 60.29405026520005, 60.336396042564665, 60.31959961872996, 60.24366099369218, 60.10858016743727, 59.91435713993795, 59.66099191115402, 59.34848448103174, 58.97683484950265, 58.54604301648021, 58.056108981857996, 57.50703274550755, 56.89881430727246, 56.23145366696386, 55.504950824354324, 54.71930577916858, 53.87451853107244, 52.962985260801645, 51.975187067160746, 50.91312821327553, 49.74594703497222, 48.42832685759714, 46.96451275931116, 45.47067483158248, 44.08328112054341, 42.974848528108076, 42.24836908471416, 41.951981369447765, 42.11860774092496, 42.72542148576366, 43.72050763225368, 45.01926126192157, 46.47117439229085, 47.926089005093914, 49.2666411687903, 50.48910311888983, 51.629027262739655, 52.72098168488336, 53.777114858193556, 54.79530694052886, 55.78392792250331, 56.742977804149895, 57.67245658549588, 58.57236426656408, 59.44270084737545, 60.283466327947195, 61.094660708294654, 61.87628398843155, 62.628336168370545, 63.35081724812025, 64.04372722768998, 64.70706610708872, 65.34083388632259, 65.94503056539914, 66.51965614432363, 67.06471062309934, 67.58019400173202, 68.06610628022611, 68.5224474585844, 68.94921753680927, 69.34641651490533, 69.71404439287444, 70.0521011707182, 70.36058684844019, 70.63950142604043, 70.88884490351985, 71.10861728088143, 71.29881855812579, 71.4594487352536, 71.59050781226563, 71.69199578916215, 71.76391266594449, 71.80625844261279, 71.81903311916795, 71.80223669560978, 71.755869171937, 71.67993054814968, 71.57442082424802, 71.43934000023222, 71.27468807609992, 71.08046505185135, 70.85667092748531, 70.6033057029993, 70.32036937839476, 70.00786195366895, 69.66578342881921, 69.29413380384557, 68.89291307874237, 68.46212125350912, 68.0017583281445, 67.51182430264323, 66.99231917700178, 66.44324295121778, 65.86459562528512, 65.25637719919924, 64.61858767295568, 63.95122704654503, 63.254295319961344, 62.527792493197964, 61.77171856624514, 60.9860735390899, 60.1708574117245, 59.32607018413276, 58.45171185629749, 57.54778242820316, 56.61428189982968, 55.65121027115296, 54.65856754214218, 53.636353712765896, 52.584568782986565, 51.50321275275505, 50.39228562202209, 49.251787390717254, 48.08171805876313, 46.882077626064614, 45.65286609249682, 44.39408345791705, 43.10572972214342, 41.78780488494081, 40.44030894600556, 39.06324190495138, 37.65660376126539, 36.22039451425408, 34.75461416298265, 33.25926270613871, 31.73434014184886, 30.179846467374944, 28.595781678576998, 26.98214576898272, 25.338938728037647, 23.666160537684902, 21.96381116517449, 20.231890546832346, 18.470398548234186, 16.679334858899438, 14.858698721076962, 13.008488733774868, 11.128707754659786, 9.219365621441852, 7.280455299182961, 5.311972734044957, 3.3139167995513503, 1.2862871376182738])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_05 'Camel'
   */
  test('FirstDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, camel, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 191) // Theoretical value: 191, error: 0%
    testCurveAverage(curveMetrics, 49.19937255781045) // Theoretical value: 49.100925882880986, error: 0.20%
    testCurvePeak(curveMetrics, 79.70476357742615) // Theoretical value: 79.57060560829436, error: 0.17%
    testCurvePeakPosition(curveMetrics, 0.23684210526315788) // Theoretical value: 0.23684210526315788, error: 0%
    testCurve(curveMetrics, [2.7808564011364947, 6.1259765377173405, 9.411102378878306, 12.63077326410439, 15.779162632138188, 18.851776041429908, 21.84467000268686, 24.754873403067577, 27.581420847405752, 30.333340722975727, 33.010636781777606, 35.613310570040554, 38.14136276925252, 40.594793707805096, 42.97360355712431, 45.27779241293138, 47.507360331766, 49.662307348636496, 51.74263348610411, 53.74833875921436, 55.679423178302926, 57.535886750654825, 59.317729481522015, 61.02495137476865, 62.657552433288544, 64.21553265928313, 65.69889205445038, 67.1076306201187, 68.44174835733773, 69.70124526694562, 70.8861213496181, 71.99637660590503, 73.03201103625548, 73.99302464103921, 74.87941742056199, 75.69118937507776, 76.42834050479811, 77.09087080989885, 77.67878029052592, 78.19206894680123, 78.63073677882412, 78.99478378667509, 79.284209970418, 79.49901533010292, 79.63919986576474, 79.70476357742615, 79.69570646509847, 79.61202852877966, 79.4537297684563, 79.2208101841023, 78.91326977567915, 78.53110854313468, 78.07432648640028, 77.54292360539088, 76.93689990000198, 76.25625537010677, 75.50099001555179, 74.67110383615369, 73.76659683169174, 72.78746900189992, 71.73372034645797, 70.60535086497784, 69.40236055698847, 68.1247494219132, 66.77251745903976, 65.3456646674832, 63.844191046134355, 62.26809659358426, 60.61738130802631, 58.89204518711219, 57.092088227742096, 55.21751042575994, 53.268311775490275, 51.24449226901925, 49.146051895054256, 46.97299063704244, 44.72530846996793, 42.40300535465448, 40.006081227152436, 37.534535977806996, 34.988369407221484, 32.367581126390945, 29.672170310737016, 26.90213504974693, 24.05747070916007, 21.13816941831209, 18.123188100042626, 15.018446169149001, 11.792575383640724, 8.363346056467208, 4.674198384644512, 0.7921053461656697, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.33003578485875096, 4.1171171801588, 7.713816182022299, 11.050610060830195, 14.183835178221557, 17.195835045387696, 20.118074256260513, 22.94464463679168, 25.696576627266666, 28.37387807082183, 30.9765544338768, 33.504607984763226, 35.95803969279598, 38.33685001026572, 40.64103916679602, 42.870607287671504, 45.025554445465986, 47.105880684384886, 49.11158603252832, 51.042670508415625, 52.89913412463736, 54.68097688998711, 56.38819881075682, 58.02079989153887, 59.57878013575629, 61.0621395459943, 62.47087812423534, 63.80499587202847, 65.06449279058899, 66.24936888088253, 67.35962414368295, 68.39525857962064, 69.35627218921218, 70.24266497287317, 71.0544369309482, 71.7915880637238, 72.45411837143547, 73.04202785428356, 73.55531651242707, 73.99398434599271, 74.35803135508573, 74.64745753979912, 74.86226290019738, 75.00244743631526, 75.06801114819118, 75.05895403583536, 74.9752760992436, 74.81697733840524, 74.58405775328072, 74.27651734382357, 73.89435610996487, 73.43757405160854, 72.9061711686407, 72.30014746093819, 71.61950292833343, 70.86423757060273, 70.0343513875141, 69.12984437876474, 68.15071654398724, 67.0969678827463, 65.968598394499, 64.76560807858979, 63.487996934201476, 62.13576496030444, 60.70891215561264, 59.207438518494826, 57.6313440468395, 55.980628737870916, 54.2552925879275, 52.455335592056315, 50.58075774344354, 48.63155903252169, 46.60773944549862, 44.509298961947025, 42.33623755061416, 40.088555161837064, 37.7662517131688, 35.3693270603427, 32.897780934577895, 30.35161279607695, 27.730821462450706, 25.03540411729574, 22.265354167250734, 19.420666690171515, 16.501390822527355, 13.507545008288503, 10.43907822025949, 7.29598054108294, 4.078245823918451, 0.7858766405620372])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_06 'Alps'
   */
  test('FirstDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, alps, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 187) // Theoretical value: 187, error: 0%
    testCurveAverage(curveMetrics, 50.022997893089) // Theoretical value: 49.984083689549834, error: 0.078%
    testCurvePeak(curveMetrics, 87.2659341306339) // Theoretical value: 87.16761571865061, error: 0.11%
    testCurvePeakPosition(curveMetrics, 0.5053763440860215) // Theoretical value: 0.5053763440860215, error: 0%
    testCurve(curveMetrics, [0.15564375272793463, 2.320451969719935, 4.441810339947031, 6.515846612521692, 8.539581667266868, 10.510398165723716, 12.426345964993912, 14.286798612354328, 16.09771407728889, 17.859093531615716, 19.570941917601985, 21.233261412038406, 22.84605292154246, 24.40931685503759, 25.923053413911596, 27.387262705258237, 28.801944789809188, 30.167099703904526, 31.482727470293902, 32.7488281037768, 33.96540161430308, 35.13244800875523, 36.24996729201433, 37.31795946762071, 38.336424538189746, 39.30536250568671, 40.22477337161399, 41.09465713713372, 41.915013803156896, 42.68584337040562, 43.40714583945578, 44.07892121077262, 44.70116948473482, 45.273890661650725, 45.79708474177324, 46.27075172531213, 46.69489161243945, 47.06950440329502, 47.394590097996506, 47.67014869663835, 47.89618019929573, 48.07268460602863, 48.199661916881105, 48.27711213188467, 48.305035251058555, 48.27478284829236, 48.18317581934754, 48.02686805005571, 47.777051462902094, 47.395215203807346, 46.88512228572288, 46.355167882802284, 45.945158532915954, 45.79629450180619, 45.98981962231177, 46.5771438528328, 47.58308790438877, 48.97959122745113, 50.72056989663952, 52.716917406945306, 54.824056407163404, 56.90628389955028, 58.854504967796, 60.66460834995368, 62.37771314938357, 64.02213146365523, 65.59603441309469, 67.10822267212251, 68.56572476192062, 69.96854068278238, 71.31667043494893, 72.61011401861904, 73.84887143395783, 75.03294268110383, 76.16232776017252, 77.23702667126214, 78.25703941445575, 79.22236598982659, 80.13300639743507, 80.98896063733253, 81.79022870956544, 82.53681061417215, 83.22870635118667, 83.86591592063785, 84.44843932255151, 84.97627655694998, 85.44942762385024, 85.86789252327048, 86.23167125522346, 86.5407638197199, 86.79517021677123, 86.99489044638335, 87.13992450856196, 87.2302724033112, 87.2659341306339, 87.24690969053063, 87.17319908300087, 87.0448023080434, 86.86171936565356, 86.62395025582629, 86.33149497855638, 85.98435353383277, 85.58252592164551, 85.12601214198197, 84.61481219482593, 84.04892608016054, 83.42835379796566, 82.75309534821564, 82.02315073088221, 81.23851994593355, 80.39920299333232, 79.50519987303474, 78.55651058499201, 77.55313512914448, 76.49507350542444, 75.38232571375207, 74.21489175403457, 72.99277162616329, 71.71596533000519, 70.38447286540224, 68.99829423216866, 67.55742943007883, 66.06187845885455, 64.51164131815526, 62.90671800756036, 61.24008002721081, 59.50292665443885, 57.697086885538425, 55.794250143634855, 53.753306584095554, 51.57838822091841, 49.37855288043082, 47.28946177369704, 45.455682904682476, 43.96641357716746, 42.8677235782627, 42.187670646709634, 41.90143029317076, 41.95760472870103, 42.274901890424985, 42.71209935678705, 43.129418927576495, 43.418506570987084, 43.57558583996779, 43.63915840122318, 43.63803042763125, 43.575547744167395, 43.45488957487905, 43.284704309294895, 43.064991947347195, 42.79575248894888, 42.476985933980345, 42.108692282290825, 41.69087153370029, 41.22352368798758, 40.706648744870975, 40.14024670400707, 39.524317564978105, 38.85886132726779, 38.14387799023265, 37.37936755306157, 36.56533001473355, 35.70176537394633, 34.78867362900698, 33.82605477769462, 32.813908817065055, 31.752235743125027, 30.641035550349244, 29.480308230948793, 28.27005377365566, 27.01027216167182, 25.700963369144603, 24.342127354692963, 22.933764048999905, 21.475873329477736, 19.968454964820864, 18.41150848345262, 16.80503283530203, 15.149025493811905, 13.443480819086346, 11.688398797127888, 9.883824444720801, 8.02975318450774, 6.126151934179177, 4.1730149026344066, 2.170338199397804, 0.11812509167953067])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_07 'ArtificialStroke'
   */
  test('FirstDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, artificialStroke, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 176) // Theoretical value: 176, error: 0%
    testCurveAverage(curveMetrics, 53.74941805361215) // Theoretical value: 53.717078581905405, error: 0.060%
    testCurvePeak(curveMetrics, 90.96838558327184) // Theoretical value: 90.61841383116625, error: 0.39%
    testCurvePeakPosition(curveMetrics, 0.52) // Theoretical value: 0.5257142857142857, error: -1.09%
    testCurve(curveMetrics, [0.7461645583270737, 2.6989648519029483, 4.631397863112506, 6.5421801993838, 8.43018495703871, 10.294561982823577, 12.135036777940954, 13.954192287487007, 15.752026358545725, 17.5285395339091, 19.283732187052717, 21.017604471786512, 22.73015645344234, 24.421388162351903, 26.091299613847433, 27.739890816259873, 29.36716177439742, 30.973112491180046, 32.55774296845771, 34.12105320744474, 35.663043208964886, 37.18371297359206, 38.68306250173558, 40.161091793693494, 41.6178008496878, 43.053189669885626, 44.467258254415, 45.86000660337571, 47.23143471684536, 48.581542594887345, 49.910330237551676, 51.21779764487806, 52.503944816900926, 53.76877175364767, 55.01227845514124, 56.23446492140052, 57.435331152441464, 58.61487714827824, 59.77310290892271, 60.91000843438428, 62.02559372467128, 63.119858779791905, 64.19280359975272, 65.24442818455866, 66.2747325342154, 67.2837166487272, 68.27138052809734, 69.23772417232975, 70.18274758142775, 71.10645075539334, 72.00883369422928, 72.88989639793807, 73.74963886652085, 74.58806109997974, 75.40516309831688, 76.2009448615328, 76.97540638962909, 77.72854768260696, 78.4603687404666, 79.17086956320992, 79.86005015083815, 80.52791050335169, 81.17445062075147, 81.79967050303787, 82.40357015021124, 82.98614956227237, 83.54740873922233, 84.08734768106106, 84.60596638778867, 85.10326485940602, 85.57924309591277, 86.03390109731029, 86.46723886359887, 86.87925639477827, 87.26995369084912, 87.63933075181106, 87.98738757766426, 88.31412416840959, 88.61954052404717, 88.90363664457637, 89.1664125299984, 89.40786818031337, 89.62800359551994, 89.82681877561959, 90.0053913289372, 90.16312183789037, 90.308686236966, 90.45500333810743, 90.61377433323428, 90.7814928163519, 90.91639509990381, 90.96838558327184, 90.8857584948586, 90.61630422623352, 90.14777512095658, 89.47837771310932, 88.61851344256226, 87.58984292599295, 86.43899376373751, 85.22906192862477, 84.01301819996537, 82.8291584340175, 81.68203361933438, 80.55690574544974, 79.44452646670696, 78.33214718796444, 77.21976790922176, 76.10738863047924, 74.99500935173658, 73.88263007299405, 72.77025079425141, 71.65787151550899, 70.5454922367665, 69.43311295802422, 68.32073367928194, 67.20835440053966, 66.09597512179741, 64.98359584305504, 63.87121656431276, 62.75883728557025, 61.646458006827686, 60.534078728085206, 59.42169944934258, 58.30932017059996, 57.19694089185742, 56.08456161311486, 54.97218233437246, 53.85980305563001, 52.74742377688759, 51.63504449814505, 50.522665219402455, 49.41028594065989, 48.297906661917466, 47.185527383174986, 46.07314810443253, 44.960768825690224, 43.84838954694814, 42.73601026820603, 41.623630989463834, 40.51125171072175, 39.39887243197941, 38.28649315323696, 37.174113874494196, 36.06173459575146, 34.949355317008724, 33.83697603826579, 32.72459675952308, 31.612217480780373, 30.49983820203778, 29.38745892329524, 28.27507964455293, 27.162700365810593, 26.050321087068113, 24.937941808325775, 23.825562529583436, 22.71318325084124, 21.600803972098817, 20.488424693356393, 19.376045414614055, 18.263666135871745, 17.15128685712932, 16.038907578386926, 14.926528299644502, 13.81414902090205, 12.701769742159598, 11.58939046341726, 10.47701118467495, 9.364631905932498, 8.252252627190018, 7.139873348447651, 6.02749406970517, 4.915114790962491, 3.80273551221984, 2.690356233477104, 1.5779769547345097, 0.4655976759920577])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_08 'cleanSimulatorDrive'
   */
  test('FirstDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 182) // Theoretical value: 182, error: 0%
    testCurveAverage(curveMetrics, 51.587603741018306) // Theoretical value: 51.55427781937261, error: 0.065%
    testCurvePeak(curveMetrics, 77.33213656285163) // Theoretical value: 77.29859695091184, error: 0.043%
    testCurvePeakPosition(curveMetrics, 0.5027624309392266) // Theoretical value: 0.5027624309392266, error: 0%
    testCurve(curveMetrics, [0.8965098400011566, 2.581593526608213, 4.247732833721903, 5.893941609331023, 7.519475099933583, 9.124091372362672, 10.710056143371947, 12.277365968848354, 13.82601954431412, 15.356017388422126, 16.867359797602138, 18.360046893173475, 19.83407872729584, 21.289455324503635, 22.726176697340165, 24.144242852685974, 25.54365379454518, 26.924409525364673, 28.286510046702688, 29.629955359589104, 30.954745464724557, 32.260880362597995, 33.5483600535601, 34.81718453786779, 36.06735381571171, 37.29886788723623, 38.511726752551695, 39.70593041174472, 40.88147886488319, 42.03837211202184, 43.17661015320436, 44.296192988466146, 45.39712061783638, 46.47939304133873, 47.54301025899305, 48.58797227081702, 49.614279076824715, 50.62193067702729, 51.6109270714351, 52.581268260057655, 53.53295424290265, 54.465985019975825, 55.38036059128335, 56.27608095683028, 57.15314611662056, 58.011556070658614, 58.85131081894771, 59.672410361490904, 60.47485469829067, 61.25864382934883, 62.02377775466813, 62.77025647425088, 63.49807998809854, 64.20724829621258, 64.89776139859397, 65.56961929524394, 66.22282198616416, 66.85736947135554, 67.47326175081906, 68.07049882455536, 68.6490806925652, 69.20900735484926, 69.75027881140805, 70.2728950622429, 70.77685610735395, 71.26216194674141, 71.72881258040604, 72.1768080083477, 72.60614823056743, 73.01683324706552, 73.40886305784201, 73.78223766289736, 74.13695706223223, 74.47302125584685, 74.79043024374064, 75.08918402591418, 75.3692826023678, 75.63072597310072, 75.87351413811413, 76.09764709740865, 76.30312485098398, 76.48994739883928, 76.65811474097559, 76.80762687739332, 76.93848380809158, 77.05068553307075, 77.14423205233132, 77.21912336587293, 77.27535947369583, 77.31294037579978, 77.33186607218484, 77.33213656285163, 77.31375184779954, 77.2767119270283, 77.22101680053902, 77.14666646833122, 77.05366093040342, 76.94200018675653, 76.81168423739165, 76.6627130823079, 76.4950867215052, 76.30880515498309, 76.1038683827409, 75.88027640477968, 75.6380292210991, 75.37712683169875, 75.09756923657883, 74.79935643573913, 74.48248842917846, 74.14696521689794, 73.79278679889691, 73.41995317517446, 73.02846434573141, 72.61832031056676, 72.1895210696795, 71.74206662307063, 71.27595697073991, 70.79119211268569, 70.28777204890775, 69.76569677940601, 69.22496630418, 68.66558062322952, 68.08753973655301, 67.49084364414895, 66.87549234601956, 66.2414858421626, 65.588824132576, 64.91750721725974, 64.22753509621207, 63.51890776943192, 62.79162523691828, 62.04568749866931, 61.281094554683435, 60.49784640495827, 59.69594304949199, 58.87538448828208, 58.036170721327835, 57.17830174862513, 56.30177757016827, 55.4065981859562, 54.49276359598369, 53.56027380024483, 52.60912879873507, 51.639328591448134, 50.650873178374866, 49.643762559507024, 48.617996734835145, 47.57357570434789, 46.51049946803056, 45.42876802586568, 44.32838137783233, 43.20933952390945, 42.07164246406745, 40.91529019826797, 39.740282726471804, 38.54662004862456, 37.33430216465527, 36.103329074479035, 34.85370077798751, 33.585417275037344, 32.29847856543867, 30.99288464893786, 29.668635525185152, 28.32573119369883, 26.96417165378645, 25.583956904427936, 24.185086944086123, 22.767561770346532, 21.33138137926278, 19.87654576406817, 18.403054912447544, 16.910908800365917, 15.40010737685725, 13.870650523670008, 12.322537951712832, 10.75576914062043, 9.170345276997352, 7.566269902350484, 5.943540292623879, 4.30215504817437, 2.6421137504416947, 0.9634162856227704])
  })
})

describe('Test of the Moving Regressor behaviour with clean data from known artificial curves, second derivative, flanklength 12, with inflectionpoints', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_01 'Basic Pyramid'
   */
  test('SecondDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, pyramid, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 174) // Theoretical value: 174, error: 0%
    testCurveAverage(curveMetrics, 54.20854090148041) // Theoretical value: 54.31160053895574, error: -0.19%
    testCurvePeak(curveMetrics, 104.46186012116483) // Theoretical value: 108.33518183950437, error: -3.58%
    testCurvePeakPosition(curveMetrics, 0.5202312138728323) // Theoretical value: 0.5202312138728323, error: 0%
    testCurve(curveMetrics, [0.6133350266271731, 1.7743375348337287, 2.971650392201992, 4.168963249570769, 5.366276106939524, 6.563588964308477, 7.760901821676607, 8.9582146790463, 10.155527536416566, 11.352840393784202, 12.550153251151631, 13.747466108518095, 14.94477896588606, 16.142091823256706, 17.33940468062775, 18.536717537994953, 19.734030395363238, 20.931343252731327, 22.12865611009981, 23.325968967466547, 24.523281824831813, 25.720594682200094, 26.917907539568276, 28.115220396939517, 29.312533254309947, 30.509846111674527, 31.70715896903988, 32.90447182641061, 34.10178468377765, 35.299097541145876, 36.496410398516176, 37.69372325587705, 38.891036113243594, 40.08834897061532, 41.285661827977094, 42.482974685336416, 43.68028754269915, 44.877600400065205, 46.07491325743305, 47.27222611479832, 48.46953897217, 49.66685182953149, 50.8641646868926, 52.06147754426558, 53.25879040162783, 54.45610325898638, 55.65341611635693, 56.85072897372792, 58.048041831093194, 59.24535468845532, 60.44266754581608, 61.639980403177944, 62.83729326053521, 64.03460611790513, 65.23191897526753, 66.42923183262613, 67.6265446899937, 68.82385754735415, 70.02117040471451, 71.21848326207243, 72.41579611943513, 73.61310897680015, 74.81042183416376, 76.00773469153077, 77.20504754889414, 78.40236040624724, 79.59967326360852, 80.79698612097279, 81.99429897832773, 83.1916118356889, 84.38892469304946, 85.58623755040739, 86.78355040776209, 87.98086326512258, 89.17817612249236, 90.37548897985369, 91.57280183720846, 92.7701146945703, 93.96742755193043, 95.16474040927613, 96.36159609679046, 97.55516942608921, 98.73964523252977, 99.89577433629664, 100.98417903125012, 101.98169579669712, 102.8634377955931, 103.57692664187599, 104.09275287833873, 104.39169077937972, 104.46186012116483, 104.29953653535922, 103.9083891522528, 103.30025161861356, 102.4941215913773, 101.52280473449059, 100.43316140170404, 99.24997193204577, 97.99752471623025, 96.72055399957534, 95.43424562299707, 94.14465488825877, 92.85460698368766, 91.56455907911001, 90.2745111745237, 88.98446326994043, 87.69441536534667, 86.40436746074626, 85.11431955617002, 83.82427165159281, 82.53422374699677, 81.24417584241763, 79.95412793784443, 78.66408003326497, 77.37403212868614, 76.08398422409289, 74.79393631949716, 73.50388841492098, 72.21384051034599, 70.9237926057576, 69.63374470115683, 68.34369679655885, 67.05364889198141, 65.76360098739667, 64.47355308280945, 63.183505178229076, 61.89345727364666, 60.60340936905959, 59.313361464474504, 58.02331355988788, 56.7332656553019, 55.443217750727705, 54.15316984613639, 52.86312194153872, 51.57307403694885, 50.28302613237228, 48.99297822778191, 47.702930323173625, 46.41288241859346, 45.122834514021704, 43.832786609433846, 42.542738704840914, 41.252690800249376, 39.96264289564625, 38.67259499105745, 37.382547086482724, 36.092499181885096, 34.80245127728708, 33.5124033727026, 32.222355468137515, 30.932307563553174, 29.64225965897271, 28.352211754392258, 27.062163849823644, 25.772115945241552, 24.48206804063667, 23.192020136049262, 21.90197223148344, 20.611924326897306, 19.321876422288533, 18.03182851772955, 16.741780613136896, 15.451732708506706, 14.161684803928615, 12.871636899349227, 11.581588994711613, 10.2915410901373, 9.00149318557442, 7.711445280974812, 6.421397376389175, 5.1313494717979955, 3.8413015671905315, 2.551253662584815, 1.2612057579940332])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_02 'Parabola'
   */
  test('SecondDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, parabola, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 182) // Theoretical value: 182, error: 0%
    testCurveAverage(curveMetrics, 51.439655197656954) // Theoretical value: 51.55427781937261, error: -0.22%
    testCurvePeak(curveMetrics, 77.17409562914976) // Theoretical value: 77.29859695091184, error: -0.16%
    testCurvePeakPosition(curveMetrics, 0.5027624309392266) // Theoretical value: 0.5027624309392266, error: 0%
    testCurve(curveMetrics, [1.3379964055765903, 2.772444334470847, 4.261499596306949, 5.794880378110672, 7.3653424450763225, 8.969960627065396, 10.55592360334032, 12.12323137389938, 13.671883938739757, 15.201881297867843, 16.71322345127672, 18.205910398974922, 19.679942140952164, 21.135318677215224, 22.572040007765004, 23.99010613260052, 25.389517051717476, 26.770272765125195, 28.13237327281582, 29.475818574789393, 30.800608671054107, 32.1067435616028, 33.39422324643476, 34.66304772555147, 35.913216998962156, 37.14473106665898, 38.35758992863841, 39.55179358490594, 40.72734203545893, 41.88423528029775, 43.022473319429444, 44.142056152847566, 45.24298378054623, 46.32525620253999, 47.38887341881747, 48.433835429382334, 49.46014223423391, 50.46779383337621, 51.456790226797644, 52.42713141451092, 53.378817396518706, 54.311848172813434, 55.22622374338341, 56.121944108255484, 56.99900926741039, 57.857419220847945, 58.697173968591116, 59.518273510602775, 60.32071784690379, 61.10450697749905, 61.86964090238504, 62.61611962155772, 63.34394313500671, 64.05311144275194, 64.74362454479628, 65.41548244110427, 66.06868513171756, 66.7032326166186, 67.31912489579132, 67.91636196927789, 68.49494383703782, 69.05487049907745, 69.59614195542089, 70.11875820603821, 70.62271925095291, 71.10802509015002, 71.57467572363853, 72.0226711514232, 72.45201137347571, 72.86269638982279, 73.25472620046708, 73.62810080538436, 73.98282020459973, 74.31888439810022, 74.6362933858915, 74.93504716796605, 75.21514574431596, 75.4765891149767, 75.71937727990513, 75.94360179606161, 76.14914588550006, 76.33594825718762, 76.5041287893409, 76.65360541476939, 76.78377004186052, 76.8948849939121, 76.987410969536, 77.06185068274219, 77.11773584474628, 77.15500865035531, 77.17382565928017, 77.17409562914976, 77.15581163289873, 77.11907310199697, 77.06372605260393, 76.98982124857632, 76.89780997427536, 76.78724323700102, 76.65765390209859, 76.5087242887232, 76.34108530154353, 76.15482668095287, 75.94982581573379, 75.7261395465515, 75.48389236294406, 75.22298997361507, 74.94343237859339, 74.64521957782925, 74.32835157136813, 73.99282835919732, 73.63864994130367, 73.26581631768491, 72.87432748836729, 72.46418345335032, 72.03538421259813, 71.58792976613267, 71.12182011396928, 70.63705525608887, 70.13363519246877, 69.61155992317414, 69.07082944815289, 68.51144376740062, 67.93340288095388, 67.33670678879233, 66.72135549088917, 66.08734898729273, 65.43468727800074, 64.76337036296351, 64.07339824220568, 63.36477091577004, 62.637488383608634, 61.89155064571575, 61.12695770212235, 60.343709552812946, 59.54180619778322, 58.721247637047604, 57.88203387062486, 57.02416489845213, 56.14764072055889, 55.252461336981874, 54.33862674769043, 53.40613695265045, 52.45499195191083, 51.48519174548446, 50.496736333312825, 49.48962571542407, 48.46385989186074, 47.41943886256223, 46.35636262754217, 45.27463118681508, 44.174244540373486, 43.055202688205625, 41.91750563036067, 40.76115336676667, 39.58614589747356, 38.39248322247702, 37.18016534174944, 35.94919225531735, 34.69956396315189, 33.43128046531255, 32.14434176171685, 30.83874785242185, 29.514498737447887, 28.17159441673602, 26.810034890266802, 25.429820158158677, 24.030950220295775, 22.613425076723757, 21.177244727458053, 19.722409172463717, 18.248918411759373, 16.756772445319715, 15.245971273203873, 13.716514895391914, 12.168403311836405, 10.601636522563219, 9.016214527588524, 7.412137326898335, 5.7894049204784785, 4.148017308371654, 2.487974490566923, 0.8092764670317598])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_03 'dromedaryLeft'
   */
  test('SecondDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryLeft, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 188) // Theoretical value: 187, error: 0.53%
    testCurveAverage(curveMetrics, 49.5193471933875) // Theoretical value: 49.91674021692051, error: -0.80%
    testCurvePeak(curveMetrics, 73.65480761017854) // Theoretical value: 73.85240674945928, error: -0.27%
    testCurvePeakPosition(curveMetrics, 0.37967914438502676) // Theoretical value: 0.3763440860215054, error: 0.89%
    testCurve(curveMetrics, [0.9046721184114958, 2.465726520322527, 4.113633118638978, 5.836777163741193, 7.620640218930458, 9.452463354575848, 11.3230011865748, 13.228326267799655, 15.104080248944227, 16.950263130006338, 18.766874910986846, 20.55391559188954, 22.311385172712153, 24.039283653455403, 25.737611034122295, 27.40636731471023, 29.04555249522073, 30.655166575654366, 32.235209556017246, 33.785681436300706, 35.306582216508545, 36.79791189664578, 38.25967047670652, 39.69185795669617, 41.09447433660992, 42.46751961644873, 43.81099379621646, 45.12489687591544, 46.409228855539915, 47.66398973509517, 48.88917951457129, 50.084798193980966, 51.25084577332258, 52.387322252585896, 53.49422763177903, 54.57156191090887, 55.619325089965244, 56.63751716895013, 57.62613814786227, 58.585188026699946, 59.51466680547266, 60.41457448417245, 61.284911062799864, 62.12567654136561, 62.93687091984385, 63.71849419826922, 64.47054637661945, 65.19302745488612, 65.88593743309562, 66.54927631123098, 67.18304408929279, 67.7872407672866, 68.36186634520033, 68.9069208230538, 69.4224042008336, 69.90831647853113, 70.3646576561807, 70.79142773372936, 71.18862671121688, 71.55627491623791, 71.89448481199113, 72.20305514831256, 72.48195288083491, 72.73120989217632, 72.95040061355205, 73.13901876989067, 73.29787703156538, 73.42784699047886, 73.52861457162365, 73.59995312938035, 73.64202861858733, 73.65480761017854, 73.638004926784, 73.59193741346135, 73.51656721038297, 73.41178493535021, 73.27786875937088, 73.11503480132173, 72.92230575032212, 72.69900701540048, 72.44573058623165, 72.16283063442279, 71.85022161377321, 71.50799362457524, 71.13634400012896, 70.73512327562477, 70.30433145104023, 69.84396852636141, 69.35403450162609, 68.8345293768117, 68.28545315191414, 67.70680582692721, 67.09858740190373, 66.46079787679147, 65.79343725156775, 65.09650552630424, 64.37000270097283, 63.61392877553001, 62.828283750032526, 62.01306762446866, 61.168280398801485, 60.29392207307574, 59.389992647287265, 58.456492121392166, 57.49342049541243, 56.5007777693922, 55.4785639432887, 54.4267790170874, 53.345422990833264, 52.23449586449125, 51.09437130009923, 49.927154398406905, 48.74137791106265, 47.5545532427269, 46.41654379212281, 45.355928740536996, 44.401403763073326, 43.60342126975467, 42.9978078482944, 42.60704424986271, 42.440442240850025, 42.49940503933038, 42.776932216240354, 43.257401137467575, 43.914246865784826, 44.711208986025476, 45.587046542519666, 46.51015578146017, 47.45188404224303, 48.36831839085761, 49.23664895951412, 50.04740060468599, 50.79945278273053, 51.49266169033525, 52.1266326609064, 52.701185493734705, 53.21666824541003, 53.67230155402942, 54.06679169474058, 54.40115220379033, 54.677379282013824, 54.89583528981135, 55.05539070643514, 55.15616200474256, 55.198461572530796, 55.181677155049876, 55.10622422941573, 54.97224700666463, 54.77927211079294, 54.52786928822276, 54.21877568355185, 53.850497952061296, 53.42124667069749, 52.93129847509898, 52.38217093953388, 51.77385692140935, 51.10617415642662, 50.37954219417763, 49.593897168999995, 48.74910994367647, 47.84518051822201, 46.88210889259879, 45.85989506698078, 44.77853904114972, 43.638040815123624, 42.438400389047935, 41.179617762820065, 39.86169293653578, 38.48462591001921, 37.048416683350545, 35.55306525673058, 33.99857162987762, 32.38493580285993, 30.712157775815115, 28.980237548536522, 27.189175121259364, 25.338970493770674, 23.429623666097946, 21.46113463832872, 19.433503410516472, 17.346729982571023, 15.20081435447659, 12.995756526209398, 10.731556497895408, 8.408214269424105, 6.025729840795123, 3.584103212177983, 1.0833343833701525])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_04 'dromedaryRight'
   */
  test('SecondDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryRight, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 188) // Theoretical value: 186, error: 1.08%
    testCurveAverage(curveMetrics, 49.614569056301775) // Theoretical value: 50.25793804487598, error: -1.28%
    testCurvePeak(curveMetrics, 71.56826904727885) // Theoretical value: 71.76586818655701, error: -0.28%
    testCurvePeakPosition(curveMetrics, 0.6310160427807486) // Theoretical value: 0.6270270270270271, error: 0.64%
    testCurve(curveMetrics, [0.5869477524920866, 2.3129996026712734, 4.128214642513859, 6.041698239117042, 8.047978080296042, 10.131002542031073, 12.271489672106313, 14.452683581445596, 16.66163349305334, 18.892240673322966, 21.063705653469977, 23.176028433499, 25.22920901341128, 27.223247393211704, 29.1581435729013, 31.033897552483506, 32.850509331960865, 34.60797891133739, 36.30630629061317, 37.945491469790795, 39.52553444886937, 41.04643522785668, 42.508193806745055, 43.910810185539134, 45.25428436424374, 46.53861634285397, 47.7638061213735, 48.92985369979695, 50.036759078131404, 51.08452225637594, 52.07314323452513, 53.00262201258597, 53.872958590548606, 54.684152968419134, 55.436205146201694, 56.12941405355752, 56.76338502389462, 57.33793785655883, 57.853420608038036, 58.30905391649332, 58.70354405712031, 59.03790456604838, 59.31413164415381, 59.532587651821714, 59.6921430683888, 59.79291436660448, 59.83521393437931, 59.818429516859744, 59.74297659126406, 59.6089993685611, 59.41602447273654, 59.16462165020256, 58.85552804567761, 58.487250314338134, 58.057999033063005, 57.568050837704725, 57.01892330222708, 56.410609284312734, 55.74292651949367, 55.0162945573759, 54.23064953239246, 53.38586230727548, 52.48237561494852, 51.52130999904152, 50.512140603051115, 49.47147892560661, 48.45266332268445, 47.48470941589987, 46.598671092960565, 45.84933644675644, 45.276639108084346, 44.90710876162168, 44.75630338598407, 44.83113873656985, 45.13012014972867, 45.6438518782648, 46.34978881399902, 47.217150478260386, 48.18578325740019, 49.22826584851281, 50.31787371484319, 51.41091515481098, 52.485397009178996, 53.53278652625551, 54.550978605309034, 55.53959958424572, 56.49864946313742, 57.42812824197915, 58.32803592071318, 59.198372499366734, 60.03913797796316, 60.85033235650674, 61.63195563496562, 62.38400781332682, 63.10648889165197, 63.799398869893956, 64.4627377480411, 65.09650552613107, 65.70070220416166, 66.27532778209275, 66.82038225995267, 67.3358656377793, 67.82177791549647, 68.27811909314373, 68.70488917072788, 69.10208814821779, 69.46973635326978, 69.80794624902964, 70.11651658536404, 70.39541431790339, 70.64467132926384, 70.8638620506426, 71.05248020700712, 71.21133846867599, 71.34130842759123, 71.44207600874438, 71.51341456648113, 71.55549005570715, 71.56826904727885, 71.55146636391844, 71.50539885058444, 71.43002864749498, 71.32524637244951, 71.19133019647415, 71.028496238422, 70.83576718742727, 70.61246845248515, 70.35919202330622, 70.07629207151386, 69.76368305083201, 69.42145506159525, 69.04980543715415, 68.64858471263766, 68.21779288805125, 67.75742996337077, 67.26749593860755, 66.74799081378174, 66.19891458889101, 65.62026726390258, 65.01204883886565, 64.37425931371291, 63.70689868850007, 63.0099669632263, 62.28346413784123, 61.527390212427996, 60.741745186894086, 59.92652906125345, 59.08174183562618, 58.20738350988641, 57.303454084041014, 56.36995355814832, 55.406881932149226, 54.41423920610041, 53.39202537999498, 52.34024045378994, 51.25888442752017, 50.147957301133545, 49.00745907469922, 47.83738974821715, 46.63774932160035, 45.40853779494414, 44.149755168196435, 42.86140144137109, 41.54347661449309, 40.19598068756231, 38.818913660462975, 37.41227553334089, 35.97606630613997, 34.510285978861916, 33.01493455155617, 31.490012024131826, 29.93551839659446, 28.351453669029475, 26.737817841375517, 25.094610913694456, 23.421832885895675, 21.719483757977855, 19.987563530092714, 18.22607220208805, 16.435009773948632, 14.614376245818073, 12.764171617564859, 10.884395889260324, 8.975049060934918, 7.03613113244338, 5.067642103908716, 3.06958197530405, 1.0419507466476818])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_05 'Camel'
   */
  test('SecondDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, camel, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 195) // Theoretical value: 191, error: 2.09%
    testCurveAverage(curveMetrics, 47.743262536067895) // Theoretical value: 49.100925882880986, error: -2.77%
    testCurvePeak(curveMetrics, 79.07223815650143) // Theoretical value: 79.57060560829436, error: -0.63%
    testCurvePeakPosition(curveMetrics, 0.25257731958762886) // Theoretical value: 0.23684210526315788, error: 6.64%
    testCurve(curveMetrics, [0.06202502418316064, 0.311542031922011, 1.6784146421734822, 3.776112639223029, 5.961990390306775, 8.260935959938184, 10.684496742750872, 13.225761693320633, 15.864423042171653, 18.576077470736603, 21.339516469397083, 24.138357239448695, 26.964891391243036, 29.716804720244713, 32.39409722646261, 34.99676890990492, 37.52481977058194, 39.978249808495626, 42.35705902366165, 44.6612474160798, 46.89081498575406, 49.04576173269468, 51.12608765690292, 53.13179275838605, 55.06287703714577, 56.9193404931763, 58.70118312649065, 60.40840493709186, 62.04100592497132, 63.598986090136755, 65.08234543258348, 66.49108395231734, 67.82520164933726, 69.08469852363996, 70.26957457522474, 71.37982980408569, 72.41546421022791, 73.37647779365537, 74.26324771952045, 75.0752760295892, 75.81233536131325, 76.4749161595541, 77.06230417233353, 77.57251048306021, 78.00650837688545, 78.3667499365276, 78.65443710785141, 78.86785066382257, 79.00693505032307, 79.07223815650143, 79.06319560813503, 78.9800397162795, 78.82306131134824, 78.59162671811838, 78.2862527060298, 77.90825781755586, 77.45596133481048, 76.9270192519272, 76.32104041158517, 75.64032651603206, 74.8850602168568, 74.05484258109759, 73.15004998743794, 72.17092217924976, 71.11717354827091, 69.98880409451317, 68.7858138179686, 67.5082027186428, 66.15597079653611, 64.72911805163852, 63.22764448395926, 61.65155009350156, 60.00083488026207, 58.27549884423978, 56.47554198544573, 54.60096430385419, 52.65176579949279, 50.627946472352505, 48.52950632244775, 46.35644534976072, 44.10876355431716, 41.78646093610409, 39.3895374951192, 36.91799323138698, 34.3718281448969, 31.751042235649255, 29.05563550365971, 26.28560794894405, 23.440959571478615, 20.521690371274115, 17.528743260185145, 14.467717685593442, 11.360825941341352, 8.258507254755376, 5.283899869944536, 2.5128815593308733, 0.02434966428609981, 0, 0, 0, 0, 0, 0, 0, 0, 2.056639795045534, 4.7358291357521844, 7.614593012600621, 10.618945563038091, 13.633102259330194, 16.60139278640527, 19.50160485051648, 22.32813900369626, 25.08005233399871, 27.757344841573, 30.360016526308275, 32.88806738825429, 35.34149742744176, 37.72030664376503, 40.02449503742219, 42.25406260821746, 44.409009356269856, 46.489335281568565, 48.495040384054334, 50.42612466379894, 52.28258812079573, 54.06443075500208, 55.77165256648135, 57.40425355515884, 58.96223372109898, 60.44559306427561, 61.854331584682, 63.18844928236795, 64.44794615720947, 65.63282220939797, 66.74307743876393, 67.77871184534386, 68.73972542922701, 69.62649535550334, 70.43852366593126, 71.17558299800437, 71.83816379651152, 72.4255518095305, 72.93575812039806, 73.3697560144247, 73.72999757423528, 74.01768474563004, 74.23109830170172, 74.37018268827913, 74.43548579447315, 74.42644324609786, 74.34328735418151, 74.18630894920611, 73.95487435593449, 73.64950034378586, 73.27150545514395, 72.81920897229641, 72.29026688927323, 71.68428804864048, 71.00357415294664, 70.24830785348618, 69.41809021747363, 68.51329762363082, 67.53416981519531, 66.4804211839691, 65.35205172979325, 64.14906145289252, 62.87145035341474, 61.51921843085183, 60.09236568559006, 58.59089211757512, 57.01479772669165, 55.36408251314001, 53.63874647664636, 51.838789617309445, 49.96421193526356, 48.01501343040215, 45.99119410293687, 43.8927539524952, 41.719692979196154, 39.47201118318897, 37.149708564404605, 34.75278512292024, 32.28124085850441, 29.735075771379524, 27.114289861438376, 24.41888312883305, 21.648855573461454, 18.804207195176456, 15.884937994096626, 12.891047970400482, 9.822537123894236, 6.6794054547841775, 3.461652962844725, 0.16927964800192752])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_06 'Alps'
   */
  test('SecondDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, alps, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 187) // Theoretical value: 187, error: 0%
    testCurveAverage(curveMetrics, 49.869993835180544) // Theoretical value: 49.984083689549834, error: -0.23%
    testCurvePeak(curveMetrics, 86.80238362434595) // Theoretical value: 87.16761571865061, error: -0.42%
    testCurvePeakPosition(curveMetrics, 0.510752688172043) // Theoretical value: 0.5053763440860215, error: 1.06%
    testCurve(curveMetrics, [0.04629720778783752, 1.5610255655622374, 3.15765630503298, 4.831610834689547, 6.569481387192271, 8.355167332826156, 10.174678689857258, 12.01719660214462, 13.877622227673793, 15.688520758410485, 17.4498921943542, 19.16173653550678, 20.82405378187145, 22.436843933447836, 24.00010699024129, 25.5138429522462, 26.978051819467655, 28.392733591908527, 29.75788826956479, 31.07351585244182, 32.33961634053817, 33.556189733850175, 34.72323603238798, 35.84075523614743, 36.90874734512659, 37.927212359326596, 38.89615027874677, 39.815561103388326, 40.68544483325536, 41.5058014683429, 42.2766310086541, 42.99793345418147, 43.66970880493197, 44.29195706090659, 44.864928552961295, 45.388292777849955, 45.86189883122218, 46.28588577793488, 46.6596723136, 46.98224534773997, 47.254769978702214, 47.47887260694137, 47.65415904951265, 47.78018591762788, 47.85713858787093, 47.88507464493326, 47.86384157253181, 47.795754448233275, 47.695428888576245, 47.57907303958508, 47.46000042400872, 47.376114295213284, 47.381831639993784, 47.52423628305963, 47.828678413457226, 48.31931948284851, 49.00741431526984, 49.896864926701305, 50.983766122128415, 52.255471771764746, 53.68337283616968, 55.23689660316717, 56.88900809950191, 58.59260635133622, 60.29385115523822, 61.958034058401154, 63.57773217214332, 65.14419548540262, 66.65638372554686, 68.1138857985624, 69.5167017044208, 70.8648314431386, 72.15827501471088, 73.3970324191344, 74.5811036564517, 75.71048872658646, 76.78518762959024, 77.80520036546513, 78.77052693418466, 79.68116733577827, 80.53712157019466, 81.3383896374668, 82.08497153762042, 82.77686727061385, 83.41435324345078, 83.99706452547422, 84.52483449308687, 84.99791434757118, 85.41561497605282, 85.77676498142705, 86.08242485462135, 86.33453499296854, 86.53298476524417, 86.6770029227451, 86.76673782885128, 86.80238362434595, 86.78336532264836, 86.71012859603498, 86.58277563949262, 86.40092501332471, 86.16505436469605, 85.8758183807929, 85.53174011550253, 85.13113220207093, 84.674679999228, 84.1634665357091, 83.59746260760404, 82.97659880759113, 82.30125626972469, 81.57131165658069, 80.786680876243, 79.94736392875018, 79.05336081408825, 78.10467153224948, 77.10129608322438, 76.04323446705057, 74.93048668371105, 73.7630527331839, 72.54093261549258, 71.26412633062024, 69.93263387859469, 68.54645525938464, 67.10559047301389, 65.61003951946796, 64.05980239874721, 62.45487911086017, 60.79568074987264, 59.083247588633625, 57.32632963833513, 55.533287230808654, 53.73805986914605, 51.98688581834877, 50.33412017135187, 48.81117518211709, 47.44530069522803, 46.264224326642086, 45.28068645810954, 44.499069664888836, 43.91499859528195, 43.51613931886872, 43.280113996301246, 43.18319477620537, 43.17734657691313, 43.2122753862158, 43.242278550047935, 43.25126839559491, 43.22697251645636, 43.15603205547313, 43.03634136046249, 42.86736399159258, 42.64946868606497, 42.383202251341885, 42.06707155518008, 41.6997319648947, 41.28206050056367, 40.81474290667785, 40.297724436654676, 39.73106634615226, 39.115105292733, 38.44964908420956, 37.73466578082611, 36.97015538259599, 36.156117889642566, 35.292553301897904, 34.379461619337874, 33.41684284194701, 32.40469696978419, 31.343024002782915, 30.23182394103436, 29.07109678449827, 27.860842533038557, 26.60106118692762, 25.29175274598582, 23.93291721021584, 22.52455457964356, 21.066664854289975, 19.55924803413607, 18.002304119198474, 16.395833109520243, 14.739835004936555, 13.03430980554738, 11.279257511378265, 9.474678122579968, 7.620571638862218, 5.7169380603296, 3.7637773869706073, 1.7610896188544818])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_07 'ArtificialStroke'
   */
  test('SecondDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, artificialStroke, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 177) // Theoretical value: 176, error: 0.57%
    testCurveAverage(curveMetrics, 53.3134877343574) // Theoretical value: 53.717078581905405, error: -0.75%
    testCurvePeak(curveMetrics, 90.27289569487657) // Theoretical value: 90.61841383116625, error: -0.38%
    testCurvePeakPosition(curveMetrics, 0.5113636363636364) // Theoretical value: 0.5257142857142857, error: -2.73%
    testCurve(curveMetrics, [0.1540841556307675, 1.636622157055344, 3.2056804977350595, 4.85076470033835, 6.558525484358936, 8.317175474823005, 10.118412319391417, 11.958885602138455, 13.77803864978009, 15.575871462316837, 17.352384039747406, 19.10757638207479, 20.8414484892953, 22.55400036141257, 24.24523199842583, 25.91514340033418, 27.563734567138575, 29.191005498841772, 30.796956195442178, 32.381586656940435, 33.94489688333109, 35.48688687462399, 37.007556630814975, 38.506906151903046, 39.98493543789114, 41.441644488777364, 42.877033304559085, 44.29110188524504, 45.6838502308311, 47.055278341314704, 48.40538621669616, 49.7341738569788, 51.04164126216761, 52.327788432251204, 53.59261536723148, 54.83612206712272, 56.05830853190684, 57.259174761590614, 58.43872075618759, 59.59694651567511, 60.73385204005882, 61.849437329347154, 62.94370238354276, 64.01664720264138, 65.068271786633, 66.09857613553541, 67.1075602493325, 68.09522412802069, 69.0615677716347, 70.00659118013499, 70.93029435353087, 71.83267729183802, 72.71373999504793, 73.57348246316252, 74.41190469616866, 75.22900669407176, 76.02478845689383, 76.79924998459748, 77.55239127722184, 78.2842123347482, 78.99471315715421, 79.68389374448412, 80.3517540967055, 80.9982942138308, 81.62351409585712, 82.22741374277213, 82.80999315460298, 83.37125233133021, 83.91119127296217, 84.42980997950114, 84.92710845092334, 85.40308668724741, 85.85774468848587, 86.29108245461697, 86.70309998565344, 87.09379728158794, 87.46317434242575, 87.81123116816298, 88.13796775878981, 88.44338411432994, 88.72748023476413, 88.99029379630699, 89.23186397973775, 89.4520412515566, 89.6508664014081, 89.8278866144328, 89.98102523549869, 90.1104852767937, 90.21206625365642, 90.27202653342627, 90.27289569487657, 90.19884861830029, 90.03119907371935, 89.7613101146425, 89.38239567013552, 88.8912384585119, 88.28812693804173, 87.57694442671391, 86.76558248978635, 85.86183009601167, 84.87913608405775, 83.83867901494753, 82.76118084357388, 81.6617827676953, 80.55509033019472, 79.44432955677603, 78.3321471876259, 77.21976790888864, 76.10738863014295, 74.99500935139942, 73.88263007266637, 72.77025079393334, 71.65787151519937, 70.545492236469, 69.43311295773121, 68.32073367899068, 67.20835440025282, 66.09597512152061, 64.983595842787, 63.871216564057605, 62.75883728533699, 61.646458006604355, 60.534078727854116, 59.42169944911373, 58.30932017037889, 57.196940891647316, 56.08456161291161, 54.97218233418828, 53.85980305544309, 52.74742377668551, 51.63504449795446, 50.52266521921031, 49.41028594046274, 48.297906661733634, 47.185527383002594, 46.073148104256155, 44.96076882552254, 43.8483895467792, 42.73601026803271, 41.623630989306406, 40.511251710585455, 39.3988724318583, 38.28649315311111, 37.17411387438618, 36.06173459566115, 34.94935531690942, 33.83697603815433, 32.724596759422916, 31.612217480676655, 30.49983820193833, 29.387458923203422, 28.275079644439327, 27.162700365687726, 26.050321086971373, 24.937941808245427, 23.82556252950601, 22.713183250766356, 21.600803972023222, 20.488424693292025, 19.376045414553264, 18.26366613581023, 17.15128685707919, 16.038907578348407, 14.926528299598848, 13.814149020876652, 12.701769742131294, 11.589390463377887, 10.477011184634756, 9.364631905899014, 8.252252627173924, 7.139873348439607, 6.027494069694928, 4.915114790945593, 3.8027355121820223, 2.690356233440953, 1.5779769547147582, 0.46559767595946766])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_08 'cleanSimulatorDrive'
   */
  test('SecondDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 182) // Theoretical value: 182, error: 0%
    testCurveAverage(curveMetrics, 51.439655197656954) // Theoretical value: 51.55427781937261, error: -0.22%
    testCurvePeak(curveMetrics, 77.17409562914976) // Theoretical value: 77.29859695091184, error: -0.16%
    testCurvePeakPosition(curveMetrics, 0.5027624309392266) // Theoretical value: 0.5027624309392266, error: 0%
    testCurve(curveMetrics, [1.3379964055765903, 2.772444334470847, 4.261499596306949, 5.794880378110672, 7.3653424450763225, 8.969960627065396, 10.55592360334032, 12.12323137389938, 13.671883938739757, 15.201881297867843, 16.71322345127672, 18.205910398974922, 19.679942140952164, 21.135318677215224, 22.572040007765004, 23.99010613260052, 25.389517051717476, 26.770272765125195, 28.13237327281582, 29.475818574789393, 30.800608671054107, 32.1067435616028, 33.39422324643476, 34.66304772555147, 35.913216998962156, 37.14473106665898, 38.35758992863841, 39.55179358490594, 40.72734203545893, 41.88423528029775, 43.022473319429444, 44.142056152847566, 45.24298378054623, 46.32525620253999, 47.38887341881747, 48.433835429382334, 49.46014223423391, 50.46779383337621, 51.456790226797644, 52.42713141451092, 53.378817396518706, 54.311848172813434, 55.22622374338341, 56.121944108255484, 56.99900926741039, 57.857419220847945, 58.697173968591116, 59.518273510602775, 60.32071784690379, 61.10450697749905, 61.86964090238504, 62.61611962155772, 63.34394313500671, 64.05311144275194, 64.74362454479628, 65.41548244110427, 66.06868513171756, 66.7032326166186, 67.31912489579132, 67.91636196927789, 68.49494383703782, 69.05487049907745, 69.59614195542089, 70.11875820603821, 70.62271925095291, 71.10802509015002, 71.57467572363853, 72.0226711514232, 72.45201137347571, 72.86269638982279, 73.25472620046708, 73.62810080538436, 73.98282020459973, 74.31888439810022, 74.6362933858915, 74.93504716796605, 75.21514574431596, 75.4765891149767, 75.71937727990513, 75.94360179606161, 76.14914588550006, 76.33594825718762, 76.5041287893409, 76.65360541476939, 76.78377004186052, 76.8948849939121, 76.987410969536, 77.06185068274219, 77.11773584474628, 77.15500865035531, 77.17382565928017, 77.17409562914976, 77.15581163289873, 77.11907310199697, 77.06372605260393, 76.98982124857632, 76.89780997427536, 76.78724323700102, 76.65765390209859, 76.5087242887232, 76.34108530154353, 76.15482668095287, 75.94982581573379, 75.7261395465515, 75.48389236294406, 75.22298997361507, 74.94343237859339, 74.64521957782925, 74.32835157136813, 73.99282835919732, 73.63864994130367, 73.26581631768491, 72.87432748836729, 72.46418345335032, 72.03538421259813, 71.58792976613267, 71.12182011396928, 70.63705525608887, 70.13363519246877, 69.61155992317414, 69.07082944815289, 68.51144376740062, 67.93340288095388, 67.33670678879233, 66.72135549088917, 66.08734898729273, 65.43468727800074, 64.76337036296351, 64.07339824220568, 63.36477091577004, 62.637488383608634, 61.89155064571575, 61.12695770212235, 60.343709552812946, 59.54180619778322, 58.721247637047604, 57.88203387062486, 57.02416489845213, 56.14764072055889, 55.252461336981874, 54.33862674769043, 53.40613695265045, 52.45499195191083, 51.48519174548446, 50.496736333312825, 49.48962571542407, 48.46385989186074, 47.41943886256223, 46.35636262754217, 45.27463118681508, 44.174244540373486, 43.055202688205625, 41.91750563036067, 40.76115336676667, 39.58614589747356, 38.39248322247702, 37.18016534174944, 35.94919225531735, 34.69956396315189, 33.43128046531255, 32.14434176171685, 30.83874785242185, 29.514498737447887, 28.17159441673602, 26.810034890266802, 25.429820158158677, 24.030950220295775, 22.613425076723757, 21.177244727458053, 19.722409172463717, 18.248918411759373, 16.756772445319715, 15.245971273203873, 13.716514895391914, 12.168403311836405, 10.601636522563219, 9.016214527588524, 7.412137326898335, 5.7894049204784785, 4.148017308371654, 2.487974490566923, 0.8092764670317598])
  })
})

describe('Test of the Moving Regressor behaviour with clean data from known artificial curves, first derivative of the second integral, flanklength 12, with inflectionpoints', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_01 'Basic Pyramid'
   */
  test('Partial_FirstDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, pyramid, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.9678731573958) // Theoretical value: 114.96748951405847, error: 0.00033%
    testCurvePeak(curveMetrics, 131.92341794217992) // Theoretical value: 131.91492269472104, error: 0.0064%
    testCurvePeakPosition(curveMetrics, 0.92) // Theoretical value: 0.92, error: 0%
    testCurve(curveMetrics, [97.47885820468674, 97.4492977659565, 97.41907606604472, 97.39104729867526, 97.36604797791786, 97.34426220783787, 97.32600210455914, 97.31158859098932, 97.30136433536532, 97.29559332714751, 97.29450730838138, 97.29828159334569, 97.30697337356077, 97.32005066017199, 97.33751345317935, 97.3593617525828, 97.38559555838243, 97.41621487057817, 97.45121968916995, 97.49061001415788, 97.53438584554202, 97.58254718332233, 97.63509402749868, 97.69202637807112, 97.75334423503965, 97.81904759840437, 97.88913646816522, 97.96361084432218, 98.04247072687528, 98.12571611582445, 98.21334701116976, 98.30536341291125, 98.4017653210489, 98.50255273558258, 98.60772565651236, 98.71728408383822, 98.83122801756028, 98.94955745767854, 99.07227240419293, 99.1993728571034, 99.33085881640994, 99.46673028211285, 99.6069872542117, 99.75162973270658, 99.90065771759771, 100.05407120888498, 100.21187020656824, 100.37405471064767, 100.5406247211232, 100.71158023799481, 100.88692126126257, 101.06664779092658, 101.25075982698667, 101.43925736944297, 101.63214041829538, 101.82940897354374, 102.03106303518844, 102.23710260322916, 102.44752767766596, 102.66233825849892, 102.881534345728, 103.10511593935325, 103.3330830393746, 103.56543564579216, 103.8021737586059, 104.04329737781562, 104.28880650342143, 104.5387011354234, 104.79298127382148, 105.05164691861569, 105.31469806980593, 105.58213472739244, 105.85395689137513, 106.13016456175376, 106.4107577385287, 106.69573642169979, 106.98510061126703, 107.27885030723029, 107.5769855095896, 107.87950621834514, 108.18641243349674, 108.49770415504446, 108.81338138298838, 109.13344411732834, 109.45789235806421, 109.78672610519632, 110.11994535872493, 110.45755011864969, 110.79954038497044, 111.14591615768738, 111.49668664664705, 111.85189601211476, 112.2115555518965, 112.57591655980075, 112.94541776661394, 113.31994971641036, 113.6991995162426, 114.08314115140266, 114.47099589538854, 114.86162632563199, 115.25362926920675, 115.64546620570218, 116.03559805015787, 116.42262075997073, 116.80539227811957, 117.1831897968892, 117.55591780610123, 117.92320687798119, 118.28493045063718, 118.64171250597806, 118.9936958737123, 119.34089983745491, 119.68336941588595, 120.02111381885224, 120.35413304635419, 120.68242709839191, 121.00599597496529, 121.32483967607374, 121.63895820171744, 121.94835155189675, 122.25301972661171, 122.5529627258621, 122.84818054964815, 123.13867319796945, 123.42444067082585, 123.70548296821825, 123.98180009014658, 124.25339203661, 124.52025880760914, 124.78240040314364, 125.03981682321319, 125.29250806781849, 125.5404741369593, 125.78371503063529, 126.02223074884674, 126.25602129159375, 126.485086658876, 126.70942685069456, 126.92904186704888, 127.14393170793795, 127.35409637336261, 127.55953586332262, 127.7602501778183, 127.95623931684975, 128.14750328041623, 128.33404206851776, 128.5158556811553, 128.69294411832857, 128.8653073800367, 129.03294546628106, 129.1958583770612, 129.35404611237595, 129.50750867222644, 129.6562460566123, 129.80025826553387, 129.93954529899094, 130.07410715698322, 130.20394383951052, 130.3290553465741, 130.44944167817326, 130.56510283430683, 130.67603881497658, 130.7822496201826, 130.88373524992298, 130.98049570419934, 131.07253098301192, 131.15984108635945, 131.2424260142417, 131.32028576666025, 131.39342034361425, 131.46182974510305, 131.52551397112774, 131.58447302168838, 131.63870689678393, 131.68821559641552, 131.73299912058243, 131.77305746928425, 131.8083906425223, 131.83899864029544, 131.8648814626026, 131.886039109447, 131.90247158082764, 131.91417887674197, 131.92116099719271, 131.92341794217992, 131.92094971170079, 131.91375630575723, 131.9018377243506, 131.88519396747827, 131.86382503514162, 131.8377309273403, 131.8069116440739, 131.77136718534408, 131.73109755115087, 131.68610274149097, 131.6363827563677, 131.5819375957812, 131.52276725972808, 131.45887174821056, 131.39025106122966, 131.3169051987843])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_02 'Parabola'
   */
  test('Partial_FirstDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, parabola, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.96792063013241) // Theoretical value: 114.96748951405834, error: 0.00037%
    testCurvePeak(curveMetrics, 131.74392748780429) // Theoretical value: 131.73268862148728, error: 0.0085%
    testCurvePeakPosition(curveMetrics, 0.945) // Theoretical value: 0.945, error: 0%
    testCurve(curveMetrics, [97.46886537652765, 97.44533824948365, 97.42086883649306, 97.39965957330828, 97.38289198485006, 97.37079331667417, 97.36377184530696, 97.36223998825696, 97.36662807230539, 97.37725122610888, 97.39437777034411, 97.41817914071956, 97.44866580401349, 97.48499568280128, 97.5271004469691, 97.57491176640292, 97.62836131098885, 97.68738075061295, 97.75190175516109, 97.82185599451955, 97.89717513857437, 97.97779085721133, 98.0636348203167, 98.15463869777648, 98.25073415947674, 98.35185287530341, 98.45792651514266, 98.56888674888044, 98.68466524640277, 98.80519367759597, 98.93040371234571, 99.06022702053826, 99.19459527205966, 99.33344013679577, 99.47669328463276, 99.62428638545686, 99.77615110915383, 99.93221912560972, 100.09242210471079, 100.25669171634296, 100.42495963039215, 100.59715751674482, 100.77321704528653, 100.95306988590347, 101.13664770848169, 101.32388218290752, 101.51470497906664, 101.70904776684516, 101.9068422161291, 102.1080199968047, 102.31251277875768, 102.52025223187457, 102.73117002604093, 102.94519783114296, 103.16226731706705, 103.38231015369882, 103.60525801092426, 103.83104255862982, 104.05959546670115, 104.29084840502456, 104.52473304348577, 104.76118105197114, 105.00012410036668, 105.24149385855836, 105.48522199643219, 105.7312401838742, 105.97948009077064, 106.22987338700747, 106.48235174247046, 106.73684682704577, 106.99329031061968, 107.25161386307818, 107.51174915430701, 107.77362785419223, 108.03718163262047, 108.30234215947739, 108.56904110464882, 108.8372101380212, 109.10678092948012, 109.37768514891218, 109.64985446620307, 109.92322055123836, 110.19771507390524, 110.47326970408923, 110.74981611167559, 111.02728596655136, 111.30560909415601, 111.58471915548651, 111.86454860495836, 112.14502720758631, 112.42608764970828, 112.70767612086223, 112.98971512210521, 113.2721254000771, 113.55482974399611, 113.83776983126948, 114.12088026710146, 114.404089702778, 114.68733011073942, 114.97054136836671, 115.25365556777626, 115.53660138367381, 115.81931336719714, 116.10173262261739, 116.3837835077959, 116.6653863387848, 116.94646272231728, 117.22695909395983, 117.50680839375735, 117.78594027354863, 118.06428712408527, 118.34178273847942, 118.6183568870859, 118.8939412397904, 119.16846746647974, 119.44186723703913, 119.71407222135466, 119.9850140893132, 120.25462451080043, 120.52283515570177, 120.78957769390381, 121.05478379529308, 121.31838512975462, 121.58031336717498, 121.84050017744042, 122.0988772304366, 122.35537619604992, 122.60992874416567, 122.86246654467053, 123.11292126745082, 123.36122458239245, 123.60730815938098, 123.85110366830214, 124.09254277904319, 124.33155716148934, 124.56807848552685, 124.80203842104125, 125.03336863791968, 125.26200080604711, 125.48786659530965, 125.71089767559441, 125.93102571678688, 126.14818238877298, 126.36229936143823, 126.57330830466911, 126.78114088835227, 126.98572878237329, 127.187003656618, 127.38489718097222, 127.57934102532303, 127.77026685955526, 127.95760635355562, 128.1412911772108, 128.32125300040533, 128.4974234930263, 128.6697343249587, 128.83811716609006, 129.0025036863064, 129.16282555549242, 129.31901444353412, 129.47100202031936, 129.61871995573307, 129.7620999196599, 129.90107358198856, 130.03557261260428, 130.1655286813915, 130.2908734582373, 130.41153861302848, 130.5274558156506, 130.6385567359891, 130.74477304393085, 130.84603640936098, 130.94227850216635, 131.0334309922332, 131.11942554944557, 131.20019384369238, 131.27566754485875, 131.34577832282932, 131.41045784749105, 131.46963778873084, 131.52324981643338, 131.57122560048495, 131.61349681077277, 131.64999511718221, 131.68065218959802, 131.70539969790897, 131.7241693119974, 131.73689270175225, 131.7435015370598, 131.74392748780429, 131.73810222387235, 131.7259574151508, 131.70742473152427, 131.68243584287907, 131.65092241910298, 131.6128161300807, 131.56804864569835, 131.5165516358427, 131.45825677039812, 131.39309571925156, 131.3210001522895])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_03 'dromedaryLeft'
   */
  test('Partial_FirstDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryLeft, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 115.04690839939428) // Theoretical value: 115.04642546197536, error: 0.00042%
    testCurvePeak(curveMetrics, 131.59827798164594) // Theoretical value: 131.5812256760497, error: 0.013%
    testCurvePeakPosition(curveMetrics, 0.965) // Theoretical value: 0.965, error: 0%
    testCurve(curveMetrics, [97.4619167535643, 97.44255455470226, 97.4220511815001, 97.40554667433138, 97.3944680175009, 97.38907729163331, 97.38985530083326, 97.39728471885934, 97.41186501698185, 97.43395500050207, 97.463856466787, 97.50174771539723, 97.54761485211537, 97.60040663944383, 97.66001476463246, 97.72633091493094, 97.79924677758883, 97.878654039856, 97.96444438898213, 98.05650951221678, 98.15474109680983, 98.25903083001093, 98.36927039906973, 98.48535149123589, 98.6071657937593, 98.73460499388949, 98.86756077887625, 99.0059248359693, 99.14958885241813, 99.29844451547274, 99.45238351238277, 99.61129753039769, 99.77507825676743, 99.94361737874165, 100.11680658356995, 100.29453755850201, 100.47670199078782, 100.66319156767672, 100.85389797641858, 101.04871290426328, 101.24752803845992, 101.4502350662589, 101.6567256749097, 101.86689155166178, 102.08062438376507, 102.29781585846919, 102.51835766302379, 102.74214148467873, 102.96905901068352, 103.19900192828806, 103.43186192474175, 103.66753068729466, 103.90589990319612, 104.1468612596961, 104.39030644404433, 104.63612714349031, 104.88421504528395, 105.1344618366748, 105.38675920491244, 105.64099883724687, 105.89707242092751, 106.15487164320419, 106.41428819132663, 106.67521375254455, 106.93753960460104, 107.20115487156014, 107.46595437745322, 107.73183149253677, 107.99867532237491, 108.26638957348233, 108.5348718961729, 108.80399602844943, 109.07363341697722, 109.34368668261317, 109.6140514236149, 109.88461832354358, 110.15528072830799, 110.42593651597436, 110.69648232538654, 110.96681014117311, 111.23681268683985, 111.50638632054294, 111.7754323225065, 112.04381844672716, 112.31142046310251, 112.57813916670786, 112.84387649352558, 113.10852117269438, 113.37196724438425, 113.63410937072905, 113.8948360659104, 114.15403901717957, 114.41160991178543, 114.66744043697734, 114.92142228000587, 115.17344712812039, 115.4234066685698, 115.6711925886046, 115.91669657547499, 116.15981031642966, 116.40042549871862, 116.63843380959217, 116.87372693629914, 117.1061965660899, 117.33573438621397, 117.56223208392073, 117.7855813464603, 118.00567386108203, 118.22240131503608, 118.43565539557137, 118.64532778993836, 118.85131018538692, 119.05349426916584, 119.25177172852501, 119.44603425071526, 119.63616599543256, 119.82202268252993, 120.00344325587328, 120.1801540380151, 120.35136137079601, 120.51708430192498, 120.67762579827729, 120.83305349111383, 120.98408307372178, 121.13184817786534, 121.27789557013966, 121.42386101257904, 121.57136212348962, 121.72186539848167, 121.87644100562741, 122.03577659149923, 122.19971177761329, 122.36835169656862, 122.54157716823741, 122.71869916096585, 122.8992172375681, 123.08284375407331, 123.26934211206179, 123.45848074498242, 123.65004887330679, 123.84383371104826, 124.03961030613395, 124.23718141310187, 124.43635573345817, 124.63688938278281, 124.83851554586529, 125.04102125748784, 125.2442108130059, 125.44787284523622, 125.65178488474787, 125.85573937567106, 126.05953624914291, 126.26296127225794, 126.46579125237268, 126.66782268345257, 126.86885900619521, 127.06865203168773, 127.26694622987938, 127.46351788492105, 127.65819028439475, 127.85074208741804, 128.0409557460394, 128.2286212766725, 128.41352006828194, 128.59543289384789, 128.77414312787033, 128.94943414484965, 129.12108931928555, 129.28889202567746, 129.45262563852228, 129.61207353232217, 129.76701908157378, 129.91724566078085, 130.0625366444397, 130.20267540704873, 130.33744532310922, 130.4666297671218, 130.59001211358358, 130.70737573699387, 130.81850401185355, 130.92318031266055, 131.02118801391663, 131.11231049011954, 131.196331115767, 131.27303326536003, 131.34220031339922, 131.4036156343821, 131.4570626028066, 131.50232459317652, 131.53918497999018, 131.567427137743, 131.5868344409374, 131.5971902640716, 131.59827798164594, 131.5898809681624, 131.57178259811408, 131.54376624600542, 131.50561528633494, 131.45711309360078, 131.3980430422995, 131.32818850693934])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_04 'dromedaryRight'
   */
  test('Partial_FirstDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryRight, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.8890447060582) // Theoretical value: 114.88855356614154, error: 0.00043%
    testCurvePeak(curveMetrics, 131.66974555147684) // Theoretical value: 131.65610105847173, error: 0.010%
    testCurvePeakPosition(curveMetrics, 0.955) // Theoretical value: 0.955, error: 0%
    testCurve(curveMetrics, [97.45173343757078, 97.43867569616266, 97.42420824444707, 97.4148446047569, 97.41233483357985, 97.41696013783942, 97.42927023933777, 97.44980697725144, 97.47911708938763, 97.51756981065812, 97.56546291564835, 97.62292164865794, 97.68984274800738, 97.76482578184657, 97.84765412467502, 97.93811115099207, 98.03598023529716, 98.14104475208961, 98.25308807586873, 98.37189358113396, 98.49724464238467, 98.62892463412021, 98.76671693083999, 98.91040490704324, 99.0597719372295, 99.21460139589811, 99.3746766575483, 99.53978109667952, 99.70969808779114, 99.88421100538254, 100.06310322395309, 100.24615811800207, 100.4331590620288, 100.62388943053283, 100.81813259801334, 101.01567193896989, 101.21629082790162, 101.41977263930801, 101.62589472564592, 101.83444630738745, 102.04521459854757, 102.25797464705084, 102.47252920743666, 102.68868698121214, 102.90620408395512, 103.12481370045559, 103.34430286549983, 103.56447587443712, 103.78512136008466, 104.00601685301493, 104.22695479735687, 104.44773512424597, 104.66814360077879, 104.8879570343118, 105.10697191881113, 105.324991694971, 105.54176817388115, 105.7570458254919, 105.9706009339531, 106.18225678684652, 106.39179204328637, 106.59898915532584, 106.80363813937885, 107.00552038440438, 107.20441666338776, 107.40010143181829, 107.59233740355052, 107.78083303596932, 107.9652311520633, 108.1445753049968, 108.31879100676551, 108.4880436188514, 108.65226189937412, 108.81207488132502, 108.96855391551362, 109.1231677655339, 109.27753556171393, 109.43329284054289, 109.5919850619357, 109.75474575135188, 109.92239149226835, 110.0948168224675, 110.27228863867151, 110.45483437433303, 110.64186479208328, 110.83298720815611, 111.02804415436447, 111.226892208977, 111.42941553169108, 111.63550580975668, 111.84505473042255, 112.05795398093892, 112.27409524855611, 112.49337022052265, 112.71567058408914, 112.94088802650468, 113.16891423501912, 113.39964089688242, 113.6329596993441, 113.86876232965372, 114.1069404750619, 114.347385822817, 114.58999006016903, 114.83464487436868, 115.08124195266483, 115.329672982307, 115.57982965054514, 115.8316036446289, 116.0848866518089, 116.33956994982607, 116.59554266274687, 116.85269961460158, 117.11093417564706, 117.37013545144615, 117.630207148515, 117.89104691716761, 118.15252849540548, 118.41452332989488, 118.67693404149252, 118.93965622845553, 119.20258057434627, 119.46560042507153, 119.72861365869899, 119.99151691407306, 120.25420217582153, 120.51656216744925, 120.77849324711386, 121.03989669503899, 121.30064026522098, 121.56059972755838, 121.81967587712543, 122.07777064990424, 122.33477277503499, 122.59057629268659, 122.84507586499164, 123.09816000613534, 123.34972040336625, 123.59964874393285, 123.84783671508646, 124.09417600407673, 124.33855829815218, 124.58087528456377, 124.82101865056012, 125.05888008339195, 125.2943512703088, 125.52732389856004, 125.75768965539444, 125.98534022806285, 126.21016730381584, 126.43206256990197, 126.65091771356967, 126.86662442207091, 127.07907438265399, 127.2881592825697, 127.4937708090669, 127.69580064939605, 127.89414049080577, 128.08868202054637, 128.27931692586714, 128.4659368940187, 128.64843361225147, 128.82669876781338, 129.0006240479527, 129.17010113992225, 129.33502173097125, 129.49527750834864, 129.65076015930384, 129.80136137108633, 129.94697283094743, 130.08748622613527, 130.2227932438999, 130.35278557149246, 130.47735489616042, 130.59639290515432, 130.7097912857243, 130.8174417251195, 130.9192359105913, 131.01506552938628, 131.10482226875615, 131.1883978159507, 131.26568385821997, 131.33657208281224, 131.4009541769788, 131.45872182796788, 131.50976672302934, 131.55398054941355, 131.5912549943699, 131.6214817451487, 131.64455248899992, 131.66035891317023, 131.66879270491268, 131.66974555147684, 131.66310914010978, 131.64877515806361, 131.6266352925887, 131.59658123093104, 131.5585046603431, 131.51229726807372, 131.45785074137336, 131.3950567674923, 131.32380703367934])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_05 'Camel'
   */
  test('Partial_FirstDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, camel, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.96805572003002) // Theoretical value: 114.96748951405844, error: 0.00049%
    testCurvePeak(curveMetrics, 131.54538145147842) // Theoretical value: 131.52345475695174, error: 0.017%
    testCurvePeakPosition(curveMetrics, 0.97) // Theoretical value: 0.97, error: 0%
    testCurve(curveMetrics, [97.43888689341954, 97.43345970086524, 97.4262471485273, 97.42549639776203, 97.43342400609345, 97.45038664351665, 97.47708106774671, 97.51419418015504, 97.56241928318876, 97.62222492311528, 97.69398915653858, 97.77787178334522, 97.87374309582749, 97.97983075110012, 98.09586142870734, 98.22156180819319, 98.3566585691018, 98.50087839097732, 98.65394795336371, 98.81559393580521, 98.985543017846, 99.16352187902986, 99.34925719890117, 99.54247565700385, 99.74290393288202, 99.9502687060799, 100.16429665614135, 100.38471446261048, 100.61124880503147, 100.84362636294844, 101.08157381590527, 101.32481784344621, 101.57308512511541, 101.82610234045661, 102.08359616901417, 102.34529329033218, 102.61092038395456, 102.88020412942554, 103.15286360816512, 103.42863354968114, 103.70724410177766, 103.98841273618322, 104.27187854205037, 104.55741397298986, 104.8447180283109, 105.13345535787869, 105.42333729950303, 105.71412645481622, 106.00555877754503, 106.29735045170483, 106.58923425554737, 106.88096481511512, 107.17227092139893, 107.46286800917518, 107.75250072772371, 108.04092384807952, 108.32782984634972, 108.61289493563345, 108.89582323149635, 109.17639688803956, 109.45434277164344, 109.72938214359645, 110.00124728343323, 110.26966849694266, 110.53436670999145, 110.79506860212325, 111.05150085288281, 111.30339014181389, 111.5504631484607, 111.79244655236711, 112.02906703307754, 112.26005127013622, 112.48512594308691, 112.70401773147367, 112.91645331484116, 113.12215937273315, 113.32086258469384, 113.51228963026699, 113.69616718899734, 113.87222194042866, 114.0401805641048, 114.19976973957017, 114.35071614636911, 114.49274646404521, 114.62558737214285, 114.74896555020608, 114.8626076777793, 114.96624043440623, 115.05959049963128, 115.14238455299822, 115.21433027874954, 115.27505847079014, 115.32415995751057, 115.36081868197728, 115.38318162761418, 115.39126034531752, 115.38575772494286, 115.36677486455815, 115.33623355714485, 115.297162379333, 115.25357212212462, 115.20981894267592, 115.17025802383401, 115.13889813967575, 115.11876662156833, 115.11185646746412, 115.11818180388026, 115.13834564570023, 115.17233044282248, 115.2185500472367, 115.27605224154232, 115.34443144207759, 115.42331930116075, 115.51242350303366, 115.61147072724016, 115.7201876533243, 115.83830096082991, 115.96553732930238, 116.10162343828368, 116.24628596731927, 116.39925159595512, 116.56024700373045, 116.72899887019429, 116.9052338748874, 117.08867869735552, 117.27906001714405, 117.47610451379414, 117.6795388668516, 117.88908975586072, 118.10448386036477, 118.32544785990899, 118.55170843403445, 118.78299226229066, 119.01902602421681, 119.25953639935804, 119.50425006726036, 119.75289370746705, 120.00519399952165, 120.26087002484402, 120.51965651294256, 120.78128361162204, 121.0454687926102, 121.31195114506025, 121.58050312258183, 121.85082372448477, 122.12257760063474, 122.39547608883953, 122.66928179073429, 122.94373066004522, 123.2185388807859, 123.49343923120921, 123.76818633735894, 124.04250899022401, 124.31612262458165, 124.58877188971175, 124.86021155665155, 125.13013410150188, 125.39821573736687, 125.66416057981365, 125.92775078293707, 126.18871321312486, 126.44676913166008, 126.70165081807752, 126.95308857817035, 127.20080333780018, 127.44452177651729, 127.68397057386052, 127.91887640937446, 128.1489659626052, 128.3739659130951, 128.593602940394, 128.80760372403535, 129.0156949435716, 129.21760327854452, 129.41305540849638, 129.60177801297556, 129.78349777152226, 129.9579413636833, 130.1248354690018, 130.2839067670177, 130.4348819372854, 130.5774876593395, 130.7114506127277, 130.8364974769927, 130.9523549316791, 131.05874965633615, 131.1554083304999, 131.2420576337176, 131.31842424553594, 131.38423484549554, 131.43921611314363, 131.48309472802123, 131.51559736967337, 131.53645071764294, 131.54538145147842, 131.5421162507199, 131.5263817949124, 131.49790476360246, 131.45641183632745, 131.40162969263713, 131.33328501207973])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_06 'Alps'
   */
  test('Partial_FirstDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, alps, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.96797096376793) // Theoretical value: 114.9674895140584, error: 0.00042%
    testCurvePeak(curveMetrics, 131.6512761090547) // Theoretical value: 131.63759875231406, error: 0.010%
    testCurvePeakPosition(curveMetrics, 0.955) // Theoretical value: 0.955, error: 0%
    testCurve(curveMetrics, [97.45971353254818, 97.44191580011642, 97.42294170569654, 97.40822785906045, 97.39923453274314, 97.39619605705028, 97.39957081711434, 97.40981054150322, 97.427370924113, 97.45255950902613, 97.48562420076122, 97.52666877814559, 97.57560640735606, 97.63126768255619, 97.6934711963638, 97.7620355413967, 97.83677931027273, 97.91752109560964, 98.00407949002513, 98.09627308613717, 98.19392047656346, 98.29684025392177, 98.40485101083006, 98.51777133990583, 98.63541983376712, 98.75761508503163, 98.88417568631705, 99.01492023024133, 99.14966730942216, 99.28823551647744, 99.43044344402485, 99.57610968468231, 99.72505283106743, 99.87709147579807, 100.03204421149212, 100.18972963076727, 100.34996632624133, 100.51257289053214, 100.67736259028207, 100.84415901007866, 101.01278470082784, 101.18305335818589, 101.35480053798047, 101.52786055778991, 101.70202449977455, 101.87707113886728, 102.05283593408666, 102.22914476183604, 102.40581784129193, 102.58267442084984, 102.75953376690441, 102.93620514206867, 103.11230200315829, 103.28751651372322, 103.46175703111219, 103.63464108381093, 103.80568459361336, 103.97491104247347, 104.14310850941821, 104.31130652690763, 104.48089446252182, 104.65337376889778, 104.83025012720229, 105.01288725198447, 105.20219311684096, 105.39884987530536, 105.60339790419569, 105.81560553397372, 106.03470559323932, 106.26008192119767, 106.49161856395695, 106.72902195363386, 106.97207260596255, 107.22056193532335, 107.47428963773234, 107.73305540920495, 107.99665894575617, 108.26489994340206, 108.53757809815728, 108.8144931060384, 109.09544466306012, 109.3802324652379, 109.66865620858772, 109.96051558912413, 110.2556103028643, 110.55374004582195, 110.85470451401324, 111.15830340345404, 111.46433079764957, 111.77259168454222, 112.08288972489935, 112.39501787641736, 112.70879463834768, 113.0240391976979, 113.34052568092747, 113.65800597931057, 113.9762918316404, 114.295196348916, 114.61452345676003, 114.93406974443184, 115.25364359150902, 115.57305849250389, 115.89211663435724, 116.21061345047619, 116.52835816628712, 116.84517150056908, 117.16081908655767, 117.47506365543205, 117.7877094330126, 118.0985857537861, 118.40748713265063, 118.71421445906108, 119.01857339069954, 119.32036053405001, 119.61937389106758, 119.91541315776752, 120.20827803016584, 120.49776820427758, 120.78368337611882, 121.06582324170425, 121.34398749704923, 121.61797583817088, 121.88758796108293, 122.15262356180132, 122.41288233634145, 122.66816398071947, 122.91826819095047, 123.1629946630496, 123.40214309303315, 123.63551317691602, 123.86289632907942, 124.08407306525444, 124.2987489591423, 124.50678558377152, 124.70760478337884, 124.90057218601754, 125.08530574284433, 125.2622039448479, 125.43206706392756, 125.59582301110788, 125.75483358249267, 125.91060271423484, 126.06465212999524, 126.21839781839113, 126.37282881660374, 126.52867148488998, 126.6860014376883, 126.84454770366571, 127.0037018022912, 127.16332601657463, 127.3231760080802, 127.48289193872152, 127.64227532683489, 127.8011363519881, 127.95929984625936, 128.11660318543844, 128.27283038391164, 128.4277703030618, 128.58125211073465, 128.73311398941908, 128.88317022622684, 129.0312423194663, 129.17715410810177, 129.320719817056, 129.4617573955045, 129.60008543606864, 129.73552253136447, 129.86788727401336, 129.9969982566313, 130.12267407183353, 130.24473331224118, 130.3629945704684, 130.4772764391379, 130.58739751086352, 130.6931763782648, 130.79443163395862, 130.89098187056283, 130.9826456806977, 131.0692416569765, 131.15058839202166, 131.22650447844995, 131.29680850887638, 131.36131907591968, 131.4198547721993, 131.47223419033438, 131.51827592293876, 131.55779856263138, 131.59062070202972, 131.61656093375316, 131.635437850423, 131.64707004464987, 131.6512761090547, 131.64787463625416, 131.6366842188676, 131.61752344951375, 131.59021092080775, 131.5545652253697, 131.5104049558169, 131.45754870476378, 131.39581506483142, 131.32502262863952])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_07 'ArtificialStroke'
   */
  test('Partial_FirstDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, artificialStroke, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 116.5867320877169) // Theoretical value: 116.5863029221322, error: 0.00037%
    testCurvePeak(curveMetrics, 132.01876431380043) // Theoretical value: 132.01143905307254, error: 0.0055%
    testCurvePeakPosition(curveMetrics, 0.905) // Theoretical value: 0.905, error: 0%
    testCurve(curveMetrics, [97.46430060986579, 97.44344293216011, 97.42150469795148, 97.40330448126363, 97.39019722416894, 97.38244365439553, 97.38051210041559, 97.38487567198185, 97.39602806688796, 97.4143308926498, 97.44009208354827, 97.47350853599308, 97.51459252839601, 97.56237874343975, 97.61678908956557, 97.67774547521466, 97.74516980882815, 97.81898399884734, 97.89910995371328, 97.98546958186725, 98.07798479175057, 98.17657749180425, 98.28116959046957, 98.39168299618758, 98.50803961739972, 98.63016136254708, 98.75797014007075, 98.89138785841203, 99.03033642601201, 99.17473775131207, 99.32451374275315, 99.47958630877675, 99.63987735782386, 99.80530879833566, 99.97580253875333, 100.15128048751824, 100.33166455307142, 100.51687664385416, 100.70683866830754, 100.90147253487292, 101.10070015199113, 101.30444342810391, 101.51262427165209, 101.7251645910768, 101.94198629481954, 102.16301129132133, 102.38816148902326, 102.6173587963666, 102.85052512179257, 103.08758237374236, 103.32845246065703, 103.57305729097828, 103.82131877314666, 104.0731588156035, 104.32849932679045, 104.58726221514804, 104.84936938911807, 105.11474275714144, 105.3833042276591, 105.65497570911253, 105.92967910994292, 106.20733633859138, 106.48786930349924, 106.7711999131076, 107.05725007585767, 107.34594170019041, 107.63719669454744, 107.93093696736982, 108.22708442709849, 108.52556098217481, 108.82628854103999, 109.1291890121352, 109.43418430390194, 109.74119632478043, 110.050146983213, 110.36095818764036, 110.67355184650363, 110.98784986824415, 111.30377416130293, 111.62124663412139, 111.9401891951405, 112.2605237528015, 112.58217221554597, 112.9050564918146, 113.22909849004884, 113.55422011868929, 113.88034252717767, 114.20738659309418, 114.53527656604012, 114.86393455924949, 115.1932895896118, 115.52329971787378, 115.85385301797533, 116.18490365302371, 116.51651255021123, 116.8487450026956, 117.1814792750952, 117.51457212107, 117.84754910594876, 118.17983781026076, 118.51076326114341, 118.83960014673883, 119.16564631001559, 119.48828159503262, 119.80692600367945, 120.1212076057793, 120.4310830990089, 120.73661221052122, 121.03788868919841, 121.33506360645936, 121.62812123970689, 121.91707667280583, 122.20195372661757, 122.48275636795529, 122.7594845968183, 123.03213841320638, 123.30071781712014, 123.56522280855967, 123.82565338752495, 124.08200955401557, 124.33429130803185, 124.58249864957324, 124.82663157864027, 125.06669009523316, 125.30267419935129, 125.53458389099524, 125.76241917016473, 125.9861800368594, 126.20586649107983, 126.42147853282596, 126.6330161620974, 126.8404793788946, 127.04386818321703, 127.24318257506505, 127.43842255443899, 127.62958812133809, 127.8166792757627, 127.99969601771292, 128.17863834718852, 128.35350626418986, 128.52429976871673, 128.69101886076893, 128.85366354034673, 129.01223380745034, 129.16672966207867, 129.317151104233, 129.4634981339134, 129.605770751119, 129.74396895584988, 129.87809274810655, 130.00814212788876, 130.1341170951968, 130.25601765003034, 130.3738437923891, 130.48759552227338, 130.59727283968334, 130.7028757446183, 130.804404237079, 130.90185831706532, 130.9952379845772, 131.08454323961422, 131.16977408217727, 131.25093051226642, 131.32801252988108, 131.40102013502073, 131.46995332768597, 131.53481210787626, 131.59559647559243, 131.65230643083447, 131.7049419736014, 131.7535031038938, 131.79798982171224, 131.83840212705604, 131.8747400199256, 131.90700350032105, 131.93519256824163, 131.95930722368743, 131.97934746665925, 131.99531329715634, 132.00720471517866, 132.01502172072708, 132.01876431380043, 132.01843249439932, 132.01402626252465, 132.0055456181751, 131.99299056135067, 131.97636109205206, 131.955657210279, 131.93087891603125, 131.90202620930938, 131.86909909011317, 131.83209755844194, 131.7910216142964, 131.7458712576768, 131.6966464885825, 131.64334730701378, 131.58597371297066, 131.5245257064531, 131.45900328746055, 131.38940645599388, 131.31573521205277])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_08 'cleanSimulatorDrive'
   */
  test('Partial_FirstDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.96792063013241) // Theoretical value: 114.96748951405834, error: 0.00037%
    testCurvePeak(curveMetrics, 131.74392748780429) // Theoretical value: 131.73268862148728, error: 0.0085%
    testCurvePeakPosition(curveMetrics, 0.945) // Theoretical value: 0.945, error: 0%
    testCurve(curveMetrics, [97.46886537652765, 97.44533824948365, 97.42086883649306, 97.39965957330828, 97.38289198485006, 97.37079331667417, 97.36377184530696, 97.36223998825696, 97.36662807230539, 97.37725122610888, 97.39437777034411, 97.41817914071956, 97.44866580401349, 97.48499568280128, 97.5271004469691, 97.57491176640292, 97.62836131098885, 97.68738075061295, 97.75190175516109, 97.82185599451955, 97.89717513857437, 97.97779085721133, 98.0636348203167, 98.15463869777648, 98.25073415947674, 98.35185287530341, 98.45792651514266, 98.56888674888044, 98.68466524640277, 98.80519367759597, 98.93040371234571, 99.06022702053826, 99.19459527205966, 99.33344013679577, 99.47669328463276, 99.62428638545686, 99.77615110915383, 99.93221912560972, 100.09242210471079, 100.25669171634296, 100.42495963039215, 100.59715751674482, 100.77321704528653, 100.95306988590347, 101.13664770848169, 101.32388218290752, 101.51470497906664, 101.70904776684516, 101.9068422161291, 102.1080199968047, 102.31251277875768, 102.52025223187457, 102.73117002604093, 102.94519783114296, 103.16226731706705, 103.38231015369882, 103.60525801092426, 103.83104255862982, 104.05959546670115, 104.29084840502456, 104.52473304348577, 104.76118105197114, 105.00012410036668, 105.24149385855836, 105.48522199643219, 105.7312401838742, 105.97948009077064, 106.22987338700747, 106.48235174247046, 106.73684682704577, 106.99329031061968, 107.25161386307818, 107.51174915430701, 107.77362785419223, 108.03718163262047, 108.30234215947739, 108.56904110464882, 108.8372101380212, 109.10678092948012, 109.37768514891218, 109.64985446620307, 109.92322055123836, 110.19771507390524, 110.47326970408923, 110.74981611167559, 111.02728596655136, 111.30560909415601, 111.58471915548651, 111.86454860495836, 112.14502720758631, 112.42608764970828, 112.70767612086223, 112.98971512210521, 113.2721254000771, 113.55482974399611, 113.83776983126948, 114.12088026710146, 114.404089702778, 114.68733011073942, 114.97054136836671, 115.25365556777626, 115.53660138367381, 115.81931336719714, 116.10173262261739, 116.3837835077959, 116.6653863387848, 116.94646272231728, 117.22695909395983, 117.50680839375735, 117.78594027354863, 118.06428712408527, 118.34178273847942, 118.6183568870859, 118.8939412397904, 119.16846746647974, 119.44186723703913, 119.71407222135466, 119.9850140893132, 120.25462451080043, 120.52283515570177, 120.78957769390381, 121.05478379529308, 121.31838512975462, 121.58031336717498, 121.84050017744042, 122.0988772304366, 122.35537619604992, 122.60992874416567, 122.86246654467053, 123.11292126745082, 123.36122458239245, 123.60730815938098, 123.85110366830214, 124.09254277904319, 124.33155716148934, 124.56807848552685, 124.80203842104125, 125.03336863791968, 125.26200080604711, 125.48786659530965, 125.71089767559441, 125.93102571678688, 126.14818238877298, 126.36229936143823, 126.57330830466911, 126.78114088835227, 126.98572878237329, 127.187003656618, 127.38489718097222, 127.57934102532303, 127.77026685955526, 127.95760635355562, 128.1412911772108, 128.32125300040533, 128.4974234930263, 128.6697343249587, 128.83811716609006, 129.0025036863064, 129.16282555549242, 129.31901444353412, 129.47100202031936, 129.61871995573307, 129.7620999196599, 129.90107358198856, 130.03557261260428, 130.1655286813915, 130.2908734582373, 130.41153861302848, 130.5274558156506, 130.6385567359891, 130.74477304393085, 130.84603640936098, 130.94227850216635, 131.0334309922332, 131.11942554944557, 131.20019384369238, 131.27566754485875, 131.34577832282932, 131.41045784749105, 131.46963778873084, 131.52324981643338, 131.57122560048495, 131.61349681077277, 131.64999511718221, 131.68065218959802, 131.70539969790897, 131.7241693119974, 131.73689270175225, 131.7435015370598, 131.74392748780429, 131.73810222387235, 131.7259574151508, 131.70742473152427, 131.68243584287907, 131.65092241910298, 131.6128161300807, 131.56804864569835, 131.5165516358427, 131.45825677039812, 131.39309571925156, 131.3210001522895])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_09 'cleanSimulatorRecovery'
   */
  test('Partial_FirstDerivative_09: Correct movingRegressor behaviour with the cleanSimulatorRecovery', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 451, cleanSimulatorRecovery.duration / 440, cleanSimulatorRecovery, fuzzing.noNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 441) // Theoretical value: 441, error: 0%
    testCurveAverage(curveMetrics, 112.73531695165016) // Theoretical value: 112.73550534827139, error: -0.00017%
    testCurvePeak(curveMetrics, 131.3076292058205) // Theoretical value: 131.30840995132505, error: -0.00059%
    testCurvePeakPosition(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurve(curveMetrics, [131.3076292058205, 131.2045997314203, 131.10154601237338, 130.9985734456974, 130.895712641528, 130.7929701539818, 130.69035722359212, 130.5878853678288, 130.48556682950093, 130.38341095092014, 130.28142588845216, 130.179617639329, 130.0779879119375, 129.9765167427202, 129.87520376092, 129.77404859690145, 129.6730508822167, 129.57221024952784, 129.4715263326641, 129.37099876658516, 129.27062718737054, 129.1704112322537, 129.07035053956056, 128.97044474877444, 128.87069350045934, 128.77109643630772, 128.67165319911496, 128.57236343278376, 128.47322678231322, 128.37424289378117, 128.27541141438758, 128.17673199238465, 128.07820427712505, 127.97982791903473, 127.88160256961112, 127.78352788142074, 127.68560350810044, 127.58782910434586, 127.49020432589384, 127.39272882956709, 127.29540227320395, 127.19822431570417, 127.10119461700438, 127.0043128380829, 126.90757864094903, 126.81099168862761, 126.71455164519469, 126.61825817571594, 126.52211094631132, 126.42610962407943, 126.33025387714584, 126.23454337463885, 126.13897778669238, 126.04355678443684, 125.94828003998227, 125.85314722646095, 125.75815801796023, 125.66331208956606, 125.56860911734017, 125.47404877832645, 125.3796307505369, 125.28535471293905, 125.19122034549257, 125.09722732908563, 125.0033753456009, 124.9096640778412, 124.81609320957706, 124.72266242552207, 124.6293714113371, 124.53621985362096, 124.44320743989488, 124.3503338586438, 124.25759879924908, 124.16500195203562, 124.07254300824926, 123.98022166005144, 123.8880376005189, 123.79599052364632, 123.70408012433496, 123.61230609837645, 123.52066814249672, 123.42916595428684, 123.33779923225106, 123.2465676757818, 123.1554709851636, 123.064508861565, 122.97368100702487, 122.88298712448639, 122.79242691773729, 122.70200009147193, 122.61170635122039, 122.52154540340283, 122.43151695529603, 122.34162071502321, 122.25185639158994, 122.16222369482475, 122.07272233544036, 121.98335202496618, 121.89411247579079, 121.80500340114143, 121.71602451508645, 121.62717553252686, 121.53845616918257, 121.44986614163291, 121.36140516724981, 121.27307296424686, 121.1848692516514, 121.09679374931349, 121.00884617789389, 120.92102625885302, 120.83333371448308, 120.74576826785177, 120.65832964286338, 120.5710175641898, 120.48383175731523, 120.39677194851365, 120.30983786485271, 120.2230292341899, 120.1363457851479, 120.04978724716587, 119.96335335043044, 119.87704382592034, 119.79085840538198, 119.70479682134176, 119.61885880708826, 119.53304409666453, 119.44735242490158, 119.36178352735813, 119.27633714038663, 119.19101300106253, 119.1058108472274, 119.02073041746885, 118.93577145112607, 118.8509336882797, 118.76621686973645, 118.68162073707286, 118.59714503257, 118.51278949925742, 118.42855388089504, 118.34443792196754, 118.2604413676847, 118.1765639639836, 118.09280545752215, 118.009165595659, 117.92564412650016, 117.84224079882924, 117.75895536216493, 117.67578756672586, 117.5927371634254, 117.50980390390127, 117.42698754046603, 117.34428782615767, 117.26170451467954, 117.17923736045944, 117.09688611858468, 117.01465054485311, 116.93253039574405, 116.85052542840104, 116.7686354006806, 116.68686007108873, 116.60519919882204, 116.52365254374827, 116.44221986640598, 116.36090092799907, 116.27969549040655, 116.19860331616925, 116.11762416847299, 116.03675781119668, 115.95600400884555, 115.87536252659208, 115.79483313026356, 115.71441558633649, 115.63410966193074, 115.55391512482112, 115.47383174342218, 115.39385928677814, 115.31399752459946, 115.23424622720624, 115.15460516556644, 115.07507411127939, 114.99565283657907, 114.91634111432246, 114.8371387179851, 114.7580454216901, 114.67906100015021, 114.60018522873514, 114.52141788339516, 114.44275874072393, 114.36420757791763, 114.28576417277256, 114.20742830372232, 114.129199749774, 114.05107829057395, 113.97306370634163, 113.89515577791393, 113.81735428672089, 113.73965901479554, 113.66206974476134, 113.58458625982453, 113.5072083438082, 113.42993578109538, 113.35276835666969, 113.2757058561011, 113.19874806554068, 113.12189477171303, 113.04514576193169, 112.96850082408616, 112.89195974662624, 112.81552231860181, 112.73918832960277, 112.66295756980969, 112.58682982996179, 112.51080490136746, 112.43488257589728, 112.35906264597298, 112.28334490460111, 112.20772914531071, 112.1322151622217, 112.05680274997957, 111.98149170380418, 111.90628181945522, 111.83117289322622, 111.75616472198482, 111.68125710312793, 111.60644983460243, 111.53174271488409, 111.45713554299687, 111.38262811849998, 111.30822024149286, 111.23391171260317, 111.15970233298455, 111.08559190434414, 111.01158022888907, 110.9376671093663, 110.86385234904849, 110.79013575174068, 110.71651712174526, 110.64299626390678, 110.56957298358267, 110.49624708662927, 110.42301837944929, 110.34988666892895, 110.27685176248085, 110.20391346802171, 110.13107159398356, 110.0583259492965, 109.98567634339379, 109.91312258622501, 109.84066448821793, 109.76830186032828, 109.69603451398477, 109.62386226112669, 109.55178491418522, 109.47980228607459, 109.40791419022138, 109.33612044051047, 109.26442085135585, 109.19281523762066, 109.12130341467346, 109.04988519835953, 108.97856040500834, 108.9073288514314, 108.83619035490676, 108.76514473321396, 108.69419180457857, 108.62333138772213, 108.55256330182819, 108.4818873665522, 108.41130340202254, 108.34081122883596, 108.27041066805455, 108.20010154119355, 108.1298836702569, 108.05975687768212, 107.98972098638664, 107.91977581974393, 107.84992120156639, 107.78015695615025, 107.71048290822726, 107.64089888299242, 107.57140470607659, 107.50200020358803, 107.43268520205228, 107.36345952846114, 107.29432301024731, 107.22527547528938, 107.15631675190974, 107.0874466688631, 107.01866505535307, 106.94997174101421, 106.88136655593598, 106.81284933061774, 106.74441989601335, 106.67607808350638, 106.60782372489356, 106.53965665243186, 106.4715766987786, 106.40358369704563, 106.33567748074405, 106.26785788382642, 106.20012474066665, 106.13247788605538, 106.06491715521223, 105.99744238376131, 105.9300534077692, 105.8627500636889, 105.79553218841161, 105.72839961924049, 105.6613521938724, 105.59438975043645, 105.52751212746426, 105.46071916390133, 105.39401069908737, 105.32738657278604, 105.26084662514725, 105.19439069673999, 105.12801862853331, 105.06173026188013, 104.99552543856218, 104.92940400073762, 104.86336579096633, 104.79741065220409, 104.73153842781717, 104.66574896154077, 104.60004209751978, 104.53441768028785, 104.46887555475118, 104.40341556623198, 104.33803756042366, 104.27274138340738, 104.20752688165715, 104.14239390201169, 104.0773422917126, 104.01237189837582, 103.94748257000023, 103.88267415495338, 103.81794650199801, 103.75329946025548, 103.68873287923174, 103.6242466088066, 103.55984049924143, 103.49551440115022, 103.4312681655377, 103.36710164376224, 103.30301468755671, 103.2390071490342, 103.17507888064888, 103.11122973524294, 103.04745956601478, 102.98376822651352, 102.92015557066799, 102.85662145276234, 102.7931657274425, 102.72978824969618, 102.66648887489721, 102.60326745874755, 102.54012385732315, 102.47705792704998, 102.4140695246942, 102.3511585073944, 102.2883247326285, 102.22556805822137, 102.16288834235051, 102.10028544355265, 102.03775922068452, 101.97530953297313, 101.9129362399826, 101.85063920160596, 101.78841827810521, 101.72627333005873, 101.66420421840246, 101.60221080440083, 101.54029294966072, 101.47845051612524, 101.4166833660793, 101.35499136213826, 101.29337436723712, 101.23183224467827, 101.17036485806354, 101.1089720713395, 101.0476537487876, 100.98640975500223, 100.92523995492294, 100.86414421381005, 100.80312239724189, 100.74217437113133, 100.68130000172413, 100.62049915556321, 100.55977169953307, 100.49911750084178, 100.43853642699972, 100.3780283458568, 100.31759312556642, 100.25723063460802, 100.19694074176672, 100.1367233161624, 100.0765782272073, 100.01650534464356, 99.95650453852002, 99.89657567918819, 99.83671863733116, 99.77693328392017, 99.71721949024793, 99.65757712791192, 99.59800606881879, 99.53850618517635, 99.47907734950071, 99.41971943461527, 99.36043231363588, 99.30121585999957, 99.24206994742305, 99.1829944499396, 99.1239892418761, 99.0650541978593, 99.00618919281173, 98.9473941019574, 98.88866880082011, 98.83001316520505, 98.77142707122279, 98.712910395273, 98.65446301405147, 98.59608480454666, 98.53777564402895, 98.47953541007371, 98.42136398052574, 98.36326123354607, 98.30522704755262, 98.24726130127405, 98.18936387371085, 98.13153464415967, 98.07377349218594, 98.01608029764748, 97.9584549406938, 97.90089730173796, 97.8434072614875, 97.78598470092024, 97.72862950130218, 97.67134154417207, 97.61412071135288, 97.5569668849354, 97.49987994728636])
  })
})

describe('Test of the Moving Regressor behaviour with random noisy data from known artificial curves, first derivative, flanklength 12, with inflectionpoints', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_01 'Basic Pyramid'
   */
  test('Noisy_FirstDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, pyramid, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 174) // Theoretical value: 174, error: 0%
    testCurveAverage(curveMetrics, 54.33772273186689) // Theoretical value: 54.31160053895574, error: 0.048%
    testCurvePeak(curveMetrics, 107.18214320810998) // Theoretical value: 108.33518183950437, error: -1.06%
    testCurvePeakPosition(curveMetrics, 0.5202312138728323) // Theoretical value: 0.5202312138728323, error: 0%
    testCurve(curveMetrics, [0.5741423292905647, 1.7748124181302298, 2.9703273910079915, 4.165377821882277, 5.3687961411725755, 6.563451137009174, 7.763044869611068, 8.961326069075982, 10.155970296266737, 11.355857060870473, 12.548793648995531, 13.744527990401917, 14.943130897059104, 16.142907600215366, 17.341205983096998, 18.53837689208232, 19.735178341025268, 20.92871026881982, 22.12482177337135, 23.325958287310833, 24.518735635674044, 25.716515806052005, 26.91427231042696, 28.112473124092777, 29.310598673072125, 30.50777255091127, 31.707007966701394, 32.89954701820204, 34.099082176526345, 35.29654200994736, 36.49531462634664, 37.69263987341461, 38.893100218322736, 40.09133055609166, 41.28882665292245, 42.49085441949355, 43.69052090211819, 44.88523030399861, 46.07774802901571, 47.27568565142214, 48.46640031410456, 49.665219108195366, 50.86018474083835, 52.06492957668738, 53.25895318197876, 54.4610437248604, 55.65977594784071, 56.85827667924485, 58.050173566443306, 59.24091035162291, 60.431135031626084, 61.625190901849294, 62.81952858431595, 64.01752425312424, 65.21843707531318, 66.41699240929782, 67.6140082860829, 68.8175783836076, 70.01904776899002, 71.22211996779154, 72.41698080668081, 73.61664712704183, 74.81335614209789, 76.00633600523535, 77.20940373681822, 78.40267878894264, 79.59938651208917, 80.7985712128229, 81.99447259909397, 83.18660481471484, 84.38310087393312, 85.57296579357076, 86.7586511466261, 87.95107703097027, 89.1464749203396, 90.34488839653856, 91.54886884353807, 92.75794293747514, 93.97115100981522, 95.18655469249332, 96.40396150412163, 97.62825376901098, 98.85918158711142, 100.13635251098187, 101.47599214957886, 102.88102922616919, 104.25161849654758, 105.47093645514863, 106.41601413520993, 107.0030708420494, 107.18214320810998, 106.92953927722525, 106.25756632310977, 105.222101788147, 103.9005637617082, 102.42530064233743, 100.91867455784559, 99.4728607637391, 98.08698218403282, 96.75647345427686, 95.4422565508346, 94.14629668849585, 92.86127295611917, 91.57338562275103, 90.28259483291833, 88.99341015215484, 87.69413720362928, 86.39580688275885, 85.09810658613509, 83.80047428272462, 82.51230291479007, 81.21605053595965, 79.92851126353574, 78.64636638946365, 77.35780481055895, 76.07227750879218, 74.7868041518476, 73.50533716879741, 72.21865319470035, 70.93130366779008, 69.65169695532126, 68.36410773188223, 67.08175726895311, 65.79037326408667, 64.50113241310717, 63.20356380995145, 61.90671232055496, 60.60922881359255, 59.30894203521177, 58.010795069471925, 56.71194479088601, 55.41611674024381, 54.126197267656664, 52.835524221622876, 51.54810134233992, 50.261169993789366, 48.977872709020545, 47.69741705357151, 46.41490723280086, 45.133456966295455, 43.84694351647815, 42.56027557943665, 41.262263109546495, 39.971881211292214, 38.67415732404851, 37.37615514739835, 36.08705160778854, 34.793857763904384, 33.5037805301954, 32.2152361874991, 30.930294792261662, 29.640778026426943, 28.35271794042663, 27.066641284042248, 25.776570914079542, 24.487693404829685, 23.19519101660964, 21.904500194481045, 20.612249375842822, 19.316686188270467, 18.025970592972897, 16.740523289807697, 15.447992710803732, 14.163814929968822, 12.869314270721105, 11.585141749744878, 10.291578126248083, 9.001039229902489, 7.711038931518118, 6.424690357531404, 5.13336536614915, 3.840069237950189, 2.5533130366255534, 1.2641314323522295])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_02 'Parabola'
   */
  test('Noisy_FirstDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, parabola, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 182) // Theoretical value: 182, error: 0%
    testCurveAverage(curveMetrics, 51.58585290891269) // Theoretical value: 51.55427781937261, error: 0.061%
    testCurvePeak(curveMetrics, 77.31628471424008) // Theoretical value: 77.29859695091184, error: 0.023%
    testCurvePeakPosition(curveMetrics, 0.49171270718232046) // Theoretical value: 0.5027624309392266, error: -2.20%
    testCurve(curveMetrics, [0.8952308959770203, 2.5790580023993375, 4.248018695751746, 5.889771157330308, 7.520040281197177, 9.122096304344511, 10.704302520317722, 12.28005680184263, 13.827774915618123, 15.364361898664983, 16.878836404106032, 18.366737836371726, 19.840665991786842, 21.2893429912169, 22.72308351142856, 24.141511897391304, 25.543768705607587, 26.925497568905246, 28.287704991762972, 29.631175013709406, 30.95422548902395, 32.26158434846846, 33.552522518196504, 34.81406747952377, 36.062401469690315, 37.29430292584543, 38.509883289507236, 39.705865495418195, 40.882415227226694, 42.04182468841756, 43.17617380629008, 44.296117324437766, 45.392817061506804, 46.47185252138305, 47.532098137236815, 48.579434118026505, 49.607475686786344, 50.61803871553892, 51.613060477437614, 52.58560382267017, 53.535099983592495, 54.46614109579129, 55.382837224005954, 56.27291122307793, 57.15014508385624, 58.00819751060966, 58.85847794347873, 59.683046973217074, 60.49141004980284, 61.27665847941718, 62.04014170149885, 62.77564697441608, 63.491409678314895, 64.19109669821391, 64.87730040792438, 65.54272627667851, 66.19279274813903, 66.82912898984488, 67.45139639848952, 68.05465630516731, 68.64190919269925, 69.20785586524883, 69.75668336801249, 70.27925263931385, 70.78350533567911, 71.26858552278591, 71.73648601459438, 72.18634451047338, 72.61240711743537, 73.0225796216323, 73.41367980781256, 73.7827534889816, 74.13338141936279, 74.46496470374984, 74.77667415077738, 75.06694189910782, 75.33750409544132, 75.59170156904412, 75.83174241323275, 76.06016882233003, 76.27647828067211, 76.47950891713286, 76.66813118286991, 76.8372971540376, 76.98369160886735, 77.10574203257697, 77.19763199472149, 77.25894663758612, 77.29883119534055, 77.31628471424008, 77.3122164439987, 77.2951581477214, 77.27088851564523, 77.2406105091414, 77.19604461136755, 77.13461370633078, 77.0556343236874, 76.95514860536278, 76.83077476655959, 76.6824685866431, 76.51542774128221, 76.32777438664019, 76.11474423395731, 75.88435868187298, 75.64014816048224, 75.38069938790544, 75.10138956366288, 74.79851637150996, 74.47647258723757, 74.13145503833272, 73.77002097480786, 73.39508527452097, 73.00239543246064, 72.59726282477448, 72.16866782466724, 71.7246686687159, 71.26396619483772, 70.77844862138238, 70.27708878672223, 69.75605202611537, 69.22152813937119, 68.66681421169677, 68.09414177988684, 67.50847508752837, 66.89969055051053, 66.2721481158041, 65.61816884179639, 64.9449276875391, 64.24630580665362, 63.52698092502689, 62.79169103873886, 62.03668800919138, 61.26597267528973, 60.47626298185756, 59.668462671857114, 58.843708200753724, 58.003973280860365, 57.14940742501038, 56.27720310791669, 55.38922528477664, 54.48411314590902, 53.56026738667819, 52.61977368114472, 51.65678314278847, 50.67452223277269, 49.66288808945535, 48.63504660870774, 47.580598797948284, 46.507330311836, 45.42392455478799, 44.31931476695485, 43.19932550857277, 42.0627433539041, 40.91097327629919, 39.736827222934295, 38.54554568114662, 37.33669972188261, 36.10501761426957, 34.8549880353965, 33.582847111776346, 32.29643729724498, 30.990933803263744, 29.663069066583546, 28.320317675325157, 26.96467200056344, 25.582968922195732, 24.19138851054589, 22.768801552104577, 21.337881821764654, 19.87716352683435, 18.400379314918837, 16.906879771166928, 15.401895420639221, 13.872047352084962, 12.320341055038455, 10.756734849879308, 9.171776821717458, 7.562395639747649, 5.941735386942298, 4.297796228872983, 2.63918193860178, 0.9612363908381099])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_03 'dromedaryLeft'
   */
  test('Noisy_FirstDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryLeft, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 187) // Theoretical value: 187, error: 0%
    testCurveAverage(curveMetrics, 49.959757598111146) // Theoretical value: 49.91674021692051, error: 0.086%
    testCurvePeak(curveMetrics, 73.91222457419416) // Theoretical value: 73.85240674945928, error: 0.081%
    testCurvePeakPosition(curveMetrics, 0.3763440860215054) // Theoretical value: 0.3763440860215054, error: 0%
    testCurve(curveMetrics, [1.5620593536543996, 3.6219299681602806, 5.653069664530884, 7.659541071721019, 9.624812068788946, 11.568680322596952, 13.47055350214785, 15.341108242607422, 17.197590120350668, 19.013882075905883, 20.80946684530902, 22.5704406038732, 24.292295063710647, 25.99007505210649, 27.650998653506164, 29.286598095113042, 30.896865389417634, 32.48067384161715, 34.03075855530904, 35.55149455299656, 37.04425250110287, 38.50514366191331, 39.93810021690048, 41.34362291205804, 42.7071883811202, 44.048520550060665, 45.36256188554952, 46.65058293103136, 47.908063369068536, 49.13522186835041, 50.33338720632407, 51.49572569308967, 52.632971468241934, 53.73518442830371, 54.806846060964446, 55.8501006662395, 56.871038979069056, 57.86165082983632, 58.82448095586112, 59.76143953868782, 60.663056706389256, 61.5325530439526, 62.37397327094684, 63.1866865770757, 63.96226682998184, 64.71228245253891, 65.43484810541827, 66.13824986122746, 66.80898671390378, 67.4503789052754, 68.05668799238087, 68.62832994349665, 69.16085973840661, 69.66427248205022, 70.1406705870589, 70.58981637261691, 71.00886732026147, 71.40083220955424, 71.76980206042592, 72.11531279422333, 72.43244794835972, 72.72107316790752, 72.97781429278054, 73.20200608295376, 73.39387417844588, 73.55603074640959, 73.68745552133282, 73.79084169670783, 73.86171965186173, 73.9015619848237, 73.91222457419416, 73.89432920357964, 73.8408441169286, 73.76065959041046, 73.65210890999586, 73.51066772477171, 73.34032322192978, 73.1367784534533, 72.90415801008368, 72.6470061463662, 72.36773547604676, 72.06669942370596, 71.74306346967444, 71.3911275475223, 71.00539356740654, 70.58592485837892, 70.13778699998815, 69.64769843464576, 69.12166038484527, 68.5566133578528, 67.95435724809946, 67.3248517904677, 66.67489763023514, 66.00387211265053, 65.31317669045083, 64.59488019232462, 63.8491977012261, 63.071643500483276, 62.26919853291692, 61.432372449436485, 60.55884389877325, 59.65505846261705, 58.71489172049532, 57.746967019360525, 56.7480342251947, 55.723218632501855, 54.67675364949574, 53.5972107552946, 52.48158562703611, 51.3308455414668, 50.141157524494844, 48.902314971101305, 47.58391260902414, 46.14849478752606, 44.60889423569155, 43.06598111562086, 41.67631057234293, 40.59021916755612, 39.89177363935775, 39.62836140062761, 39.83088770886198, 40.46508382750906, 41.48773262645484, 42.78520100236959, 44.19121187552798, 45.56984934753929, 46.799924282175084, 47.881564993456266, 48.846245055074476, 49.73354461236874, 50.54522600733781, 51.289535095371846, 51.97761096668095, 52.60611821511044, 53.17576015428869, 53.684812174902746, 54.13357216822443, 54.526425967591706, 54.86659766472772, 55.153981642209686, 55.38155946879422, 55.550880559471395, 55.66087029374721, 55.714470569883254, 55.70861583489711, 55.638182836401086, 55.501854112315485, 55.30220030333819, 55.038756971171914, 54.7132448555483, 54.33432287867222, 53.89973835166106, 53.408865223040934, 52.86157375270629, 52.25605973170401, 51.593973740329105, 50.872613479769385, 50.09087192808627, 49.244519496260864, 48.338274603030555, 47.36980152674295, 46.34625854061923, 45.26431328758861, 44.11946316598036, 42.92156507918213, 41.668771557149256, 40.35030029620253, 38.98545547772437, 37.54375848295484, 36.053165745225954, 34.48992268406619, 32.870876962701175, 31.19780341379834, 29.471987734155846, 27.679514250095394, 25.82566351501623, 23.920484356878262, 21.948247193090424, 19.91379862616617, 17.8317764136753, 15.685374843513216, 13.483548894297542, 11.2185254798203, 8.891949929399345, 6.520285597080317, 4.074695619157183, 1.5704105342671255])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_04 'dromedaryRight'
   */
  test('Noisy_FirstDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryRight, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 186) // Theoretical value: 186, error: 0%
    testCurveAverage(curveMetrics, 50.30128594978221) // Theoretical value: 50.25793804487598, error: 0.086%
    testCurvePeak(curveMetrics, 71.80540083718004) // Theoretical value: 71.76586818655701, error: 0.055%
    testCurvePeakPosition(curveMetrics, 0.6270270270270271) // Theoretical value: 0.6270270270270271, error: 0%
    testCurve(curveMetrics, [2.443731912920221, 5.0369318908345875, 7.578464601629841, 10.06290044038078, 12.494199606047472, 14.84940972798937, 17.15277265232629, 19.37874715812219, 21.543918413935415, 23.66886415622005, 25.721913346850272, 27.728045531147615, 29.666217568011383, 31.534581055859274, 33.34895481594733, 35.09690297158731, 36.79409230935619, 38.43427859839201, 40.01690012475302, 41.53451206529795, 42.994995007857234, 44.401608608877595, 45.74669352831667, 47.03285695080482, 48.25854760275873, 49.415359344961004, 50.519687454372644, 51.567751384532215, 52.56328514669328, 53.49711628353613, 54.36761760016027, 55.17723205331909, 55.92692008482869, 56.62212950746856, 57.250207363471, 57.81797906351049, 58.32835886622078, 58.78761335768047, 59.18930067815248, 59.53042046552483, 59.81100093135295, 60.034506934858854, 60.197081033635406, 60.298393720520615, 60.33999227337703, 60.31681585590363, 60.23378720655914, 60.098175132333246, 59.909938362200336, 59.67137473961954, 59.368635438168454, 58.995378528672816, 58.55690318299706, 58.062117401320194, 57.50874715697657, 56.898234247361636, 56.22385754596805, 55.48877014637692, 54.69698563961891, 53.84938187660783, 52.942432582464285, 51.96677256470326, 50.90950220010569, 49.74223896664371, 48.428239736913426, 46.9746239971586, 45.48442001205252, 44.11246837789843, 43.01474979594047, 42.2906846033374, 41.99434652188403, 42.156728009874, 42.75596627002507, 43.740100860117636, 45.02357850452812, 46.46569650594853, 47.90993081269936, 49.24245455588169, 50.45858870101358, 51.59738383549503, 52.687268388301455, 53.745380452198276, 54.775598310032706, 55.779737739966365, 56.75292162554361, 57.69693145624166, 58.60547005442815, 59.481542380242814, 60.325370540103336, 61.127824109778096, 61.89686674162591, 62.630078288499035, 63.32901654264814, 64.01070981894651, 64.67165854654161, 65.31296725592793, 65.9289136669941, 66.51519194189106, 67.06851536287027, 67.59303040561679, 68.08663109763833, 68.54580781754828, 68.97195973659845, 69.36586461255916, 69.72451784772616, 70.06010643858698, 70.367651660652, 70.64617151141061, 70.89549767983323, 71.11090670640704, 71.29303932503828, 71.44577955913806, 71.5705327596595, 71.66953506170086, 71.742359709494, 71.78909761267697, 71.80540083718004, 71.79042707161648, 71.74623451245279, 71.66961100265658, 71.56289806485148, 71.42858559071252, 71.26827457773229, 71.07948670318243, 70.86534757709984, 70.62262063222033, 70.34781850015625, 70.04095870647367, 69.6985316876321, 69.32379667123728, 68.91302771578833, 68.47169317151085, 68.00122421490762, 67.50313183419159, 66.97872689023966, 66.42170522388106, 65.83662061376833, 65.22299217954922, 64.58341170696927, 63.91863695627086, 63.22765904673123, 62.509129106898285, 61.763381101621604, 60.988108779039905, 60.18443101093209, 59.34792480419421, 58.480331337883996, 57.57113876796191, 56.633157536277025, 55.6591205171589, 54.65425381329467, 53.627886344442715, 52.57224728268133, 51.48961627231847, 50.381005465101794, 49.24532145552348, 48.078074648274026, 46.881602147350804, 45.65653081291475, 44.3965067532626, 43.10728527579789, 41.785165973498664, 40.43744460504726, 39.05932205614539, 37.648631089325676, 36.213989649130355, 34.75504759344446, 33.25908515659893, 31.74314830983417, 30.183749956913857, 28.606168225447902, 26.985233358778146, 25.337384741270398, 23.662819643554542, 21.96692943764606, 20.23378460576572, 18.467812104126494, 16.681164460629248, 14.858798770869726, 13.002492192073248, 11.125040375603021, 9.213802845383498, 7.276308446572784, 5.308612913522893, 3.3089075140890145, 1.2890108774498117])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_05 'Camel'
   */
  test('Noisy_FirstDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, camel, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 191) // Theoretical value: 191, error: 0%
    testCurveAverage(curveMetrics, 49.20054655559711) // Theoretical value: 49.100925882880986, error: 0.20%
    testCurvePeak(curveMetrics, 79.71018570933929) // Theoretical value: 79.57060560829436, error: 0.18%
    testCurvePeakPosition(curveMetrics, 0.23684210526315788) // Theoretical value: 0.23684210526315788, error: 0%
    testCurve(curveMetrics, [2.7854148666671446, 6.12591151695031, 9.412598231887896, 12.631795235039762, 15.779005457459073, 18.8589329299732, 21.84174108441149, 24.75933393567752, 27.578919073785563, 30.32194825512844, 33.0153983852768, 35.62002102918268, 38.16356999105893, 40.621488517363275, 42.99212052740562, 45.29341139233223, 47.510632898818834, 49.663116868557, 51.74340304768535, 53.752499880296995, 55.678457266447346, 57.533163228139365, 59.319440791244176, 61.02865467619691, 62.66398977463366, 64.22249913490612, 65.6946308796951, 67.0998114354471, 68.43400036194683, 69.7023883544164, 70.89399543882794, 72.00475020629949, 73.03890532295799, 73.99698174130191, 74.88534667297029, 75.68936534126208, 76.41757374026466, 77.0731839131935, 77.6649753831109, 78.18297668199067, 78.62623727449916, 78.99283973745256, 79.28762709709814, 79.50533277666123, 79.64550673232871, 79.71018570933929, 79.69355415558559, 79.60057838745249, 79.44223880483385, 79.2170552385117, 78.92865598552177, 78.5591133846281, 78.10063616375466, 77.55899008169541, 76.94637773197876, 76.25947496040823, 75.50065010988676, 74.66102244634209, 73.74577817461365, 72.75749187909064, 71.69909913046212, 70.57837832573148, 69.39415995181724, 68.12643779837951, 66.77918432301574, 65.35374828461912, 63.8568794585306, 62.275010318373745, 60.62650794074061, 58.907861532341, 57.09951393273735, 55.22664658087302, 53.276124889132916, 51.24480467423507, 49.144000250838985, 46.97375859805575, 44.72039403662734, 42.40258270999951, 40.007473239033004, 37.52809915055437, 34.974217839223456, 32.349152120027554, 29.658473840139663, 26.892101679714955, 24.053928635694945, 21.143209387189984, 18.130750596654877, 15.025997711075092, 11.807867091376067, 8.371049719680514, 4.685751665133466, 0.7943153348692817, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.3221528796731832, 4.115396853289269, 7.709534005856824, 11.05648736420045, 14.183840728819348, 17.203381137544454, 20.130586861243444, 22.94748211511478, 25.701410794460685, 28.381145819955123, 30.97680939679219, 33.50470219395939, 35.949328195320675, 38.32785867376819, 40.63615593447696, 42.86309071715854, 45.025376346507244, 47.10744165466923, 49.10503751161778, 51.03944665109435, 52.89537974849634, 54.675881500078674, 56.38098629830705, 58.02516577322439, 59.59508995344035, 61.08612325758925, 62.5061634492689, 63.843735583169575, 65.10603969610443, 66.28412023409868, 67.38619367829367, 68.40814093711134, 69.35841655505553, 70.23815576086197, 71.04284326231057, 71.77245384020597, 72.42568123259873, 73.00364888982945, 73.5122595959985, 73.95387516299789, 74.3286127720547, 74.62802345902388, 74.85464383088156, 75.00611134112964, 75.08672449947542, 75.09284621510835, 75.01740175521097, 74.85766142485231, 74.61788402744278, 74.297068946904, 73.89817879524328, 73.43191872144514, 72.89555291922993, 72.28637353478916, 71.6058122307685, 70.85348765702462, 70.029490486555, 69.13252788100996, 68.15837932715255, 67.10274026627462, 65.9721215834605, 64.76243416683064, 63.484114616237065, 62.131639728697195, 60.70017149551035, 59.19985357848151, 57.62882565516662, 55.97717167975054, 54.266088467974896, 52.46152924237248, 50.59378906372535, 48.63425462264337, 46.60165885165259, 44.502011527442676, 42.33902182170732, 40.09022916686445, 37.763690572140035, 35.37097308171593, 32.89457239627296, 30.340247889188277, 27.726162430797103, 25.03142707354027, 22.268542239408703, 19.424647722061877, 16.500949645079118, 13.519140617938206, 10.444631996570024, 7.2971133651576565, 4.084936763461769, 0.7807996722922326])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_06 'Alps'
   */
  test('Noisy_FirstDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, alps, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 187) // Theoretical value: 187, error: 0%
    testCurveAverage(curveMetrics, 50.02313360483606) // Theoretical value: 49.984083689549834, error: 0.078%
    testCurvePeak(curveMetrics, 87.22235517355166) // Theoretical value: 87.16761571865061, error: 0.063%
    testCurvePeakPosition(curveMetrics, 0.5053763440860215) // Theoretical value: 0.5053763440860215, error: 0%
    testCurve(curveMetrics, [0.15734304424485046, 2.3212886209759684, 4.4411683648352405, 6.513700091386632, 8.542144801482017, 10.507323917470014, 12.428107047399639, 14.284906994813902, 16.09045919667534, 17.86204361718225, 19.572851138601326, 21.245085264288644, 22.860996621482343, 24.41839854881158, 25.930718601642337, 27.38727347056191, 28.801397479362556, 30.167515116734297, 31.484335531187334, 32.747886163664454, 33.96332619457599, 35.13372361954764, 36.2526617678948, 37.322093898012646, 38.34118062496576, 39.30258323949269, 40.22033904833634, 41.09118328183311, 41.91752359772613, 42.69128861577038, 43.412213180147525, 44.08236125434217, 44.702434724986766, 45.277491905579424, 45.79593632903406, 46.263968930899665, 46.68426401934347, 47.06110769896429, 47.3896182457508, 47.66814726329652, 47.89525318030845, 48.07438757558889, 48.2025000049455, 48.28116182568217, 48.30826484941332, 48.27720938565908, 48.18178636683824, 48.017097767716706, 47.76655320460628, 47.39045883625485, 46.886858240683026, 46.36014932744307, 45.951623126484186, 45.80476214836689, 45.999344976520945, 46.58749521107969, 47.590386247363824, 48.9830950858599, 50.71760874149653, 52.70180688711285, 54.80246131965524, 56.88092903786144, 58.836751294684994, 60.65002082436961, 62.37278678963086, 64.01950020870447, 65.60472948189516, 67.11993090239275, 68.5723034379485, 69.97849761275968, 71.32300945986624, 72.61593209001504, 73.85833222937391, 75.0405181384329, 76.16409171735758, 77.23418405394177, 78.24981007654384, 79.20539950566938, 80.10637923877275, 80.95285451872188, 81.74578348710492, 82.49163273077647, 83.20110606204179, 83.86084023564419, 84.46456510072628, 85.010309320682, 85.49718161293896, 85.92386415186034, 86.29403641658654, 86.59692255269593, 86.82954352545082, 86.99797686043172, 87.11176826380554, 87.18631167226872, 87.22235517355166, 87.21278481015061, 87.15357137947673, 87.03607540430899, 86.86511240557823, 86.63971136421463, 86.36082448858973, 86.01878521388308, 85.61139555331373, 85.14406162447128, 84.6239520412469, 84.05210897148828, 83.43153067918283, 82.7619945074225, 82.03452348729698, 81.24406764359166, 80.39721836288261, 79.4933180403777, 78.5388529626854, 77.53317320162977, 76.47484761799979, 75.37108416999536, 74.20433828610393, 72.98333039815074, 71.71180606825675, 70.37955030149786, 68.98985271432849, 67.54470819040216, 66.0539293477513, 64.507480211879, 62.90987244724289, 61.252131111016666, 59.51949370716963, 57.72243046494705, 55.816227671967084, 53.77504277924126, 51.5915554243669, 49.385225346439285, 47.286108520710854, 45.440554953140776, 43.94819278628077, 42.846931322073985, 42.16463191121848, 41.87513922728553, 41.93224038034834, 42.251853588720266, 42.69584411978849, 43.12124928400561, 43.42099239316219, 43.58654633494151, 43.656294017719155, 43.65783256066659, 43.597498511099914, 43.47584538184182, 43.30131166036456, 43.07322326268691, 42.79338221040303, 42.47148567257784, 42.10068927585466, 41.6828955163638, 41.21787326687783, 40.70319417075997, 40.140397030547774, 39.52825411487517, 38.86512497549285, 38.14874019382391, 37.38251344144135, 36.56373318202776, 35.699025861751466, 34.78590238989443, 33.81953888879781, 32.808755477764606, 31.752906905827615, 30.64123112351902, 29.490495015607735, 28.276939606187824, 27.02098149293144, 25.704805877132657, 24.343593385160005, 22.934850851024436, 21.480915133611916, 19.97321218240336, 18.412039766052658, 16.808406297260433, 15.150304580429406, 13.43730988076993, 11.684618737023754, 9.879262150285683, 8.024883358583338, 6.120809500032976, 4.167607246816544, 2.173372652812475, 0.11886090712215491])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_07 'ArtificialStroke'
   */
  test('Noisy_FirstDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, artificialStroke, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 176) // Theoretical value: 176, error: 0%
    testCurveAverage(curveMetrics, 53.747268595858145) // Theoretical value: 53.717078581905405, error: 0.056%
    testCurvePeak(curveMetrics, 90.92736997821656) // Theoretical value: 90.61841383116625, error: 0.34%
    testCurvePeakPosition(curveMetrics, 0.52) // Theoretical value: 0.5257142857142857, error: -1.09%
    testCurve(curveMetrics, [0.7463284684098763, 2.6981073651368455, 4.628916444846187, 6.54257467974454, 8.425538014727884, 10.294505707164324, 12.131885317686418, 13.946611126765369, 15.754440533839482, 17.530819068191605, 19.293461250451642, 21.03115074919325, 22.73825679824158, 24.429407866358797, 26.091028283241315, 27.7359623800362, 29.363569484648803, 30.97221020498239, 32.558289409164075, 34.12137026633344, 35.663165366200936, 37.18203624489395, 38.68297642349599, 40.16516806108649, 41.61378653099515, 43.047121314196886, 44.461589138536745, 45.85771577636089, 47.23129228925737, 48.58261926617322, 49.91444960149196, 51.2173205048335, 52.50357305481857, 53.76337657971746, 55.00334468292702, 56.22167494537151, 57.42525097739802, 58.60686665896656, 59.76842215081208, 60.91279119425421, 62.03098307625203, 63.12256722725203, 64.19285280684782, 65.24684715722029, 66.27051553592598, 67.27963475554192, 68.26714753124396, 69.2459430291259, 70.19520643822715, 71.12596148985142, 72.03016352874423, 72.90948807644229, 73.75661713999168, 74.58095850601606, 75.38663260410775, 76.1770109759282, 76.94394518076663, 77.69337719982732, 78.42749661635645, 79.14533719032195, 79.84162860341041, 80.5195423398415, 81.17266157019591, 81.80649225021207, 82.41030028772141, 82.99325734788115, 83.55438121373146, 84.0956366348349, 84.61682022681008, 85.11049232986704, 85.5861101604204, 86.03966055143744, 86.46809414969401, 86.87530160151796, 87.26061560130692, 87.62323821067864, 87.96155544056344, 88.27695672715606, 88.57377732570653, 88.85460371789023, 89.12261702246322, 89.37651578813743, 89.61545320708602, 89.83811228076802, 90.0402057503264, 90.21891477299313, 90.37897166569432, 90.53186954353387, 90.67811262054262, 90.82130677303044, 90.91854563042158, 90.92736997821656, 90.80449517737901, 90.52050648402421, 90.05597130392304, 89.4002446300399, 88.5613937131396, 87.56445123152909, 86.44588619104573, 85.2617094451033, 84.05910395875921, 82.87951487985195, 81.718005173616, 80.57969164429556, 79.45001191469527, 78.33341027966823, 77.22531627109814, 76.11474866121223, 75.00166786772928, 73.8900778534472, 72.77000770242893, 71.65082134977715, 70.53209386615717, 69.41336144046466, 68.3026906994526, 67.18503202143631, 66.07470489294587, 64.96906130507313, 63.85783957353124, 62.749207524505636, 61.64055835291626, 60.53537350850013, 59.4256770499461, 58.31536986329485, 57.21165758856796, 56.10113771458887, 54.995237940754066, 53.88167774336716, 52.77006287900801, 51.651439588728806, 50.53350591778445, 49.415065822581965, 48.294269064640446, 47.17535814030492, 46.05582553616685, 44.938704768600104, 43.82657989864654, 42.713730985633845, 41.60350885305351, 40.49355622191908, 39.38660348611771, 38.28197592425343, 37.17560670098126, 36.07029725594896, 34.96075567242147, 33.851260990120664, 32.73221062569604, 31.619792006819665, 30.501158632082593, 29.382289525451853, 28.27101629206524, 27.15608600869561, 26.04365702045959, 24.93238891547645, 23.824150006405745, 22.711933602133485, 21.601027205336948, 20.49189675599422, 19.37945071403948, 18.268162931508755, 17.153729965882064, 16.04095576817261, 14.926983036770224, 13.81003224771294, 12.697060833758599, 11.588704270070764, 10.474174325345444, 9.366658217351926, 8.250239680181636, 7.142825726891488, 6.027319544676345, 4.91443459393966, 3.80197190987613, 2.6927391106870573, 1.5793669935260084, 0.46425030781415444])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_08 'cleanSimulatorDrive'
   */
  test('Noisy_FirstDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 182) // Theoretical value: 182, error: 0%
    testCurveAverage(curveMetrics, 51.58585290891269) // Theoretical value: 51.55427781937261, error: 0.061%
    testCurvePeak(curveMetrics, 77.31628471424008) // Theoretical value: 77.29859695091184, error: 0.023%
    testCurvePeakPosition(curveMetrics, 0.49171270718232046) // Theoretical value: 0.5027624309392266, error: -2.20%
    testCurve(curveMetrics, [0.8952308959770203, 2.5790580023993375, 4.248018695751746, 5.889771157330308, 7.520040281197177, 9.122096304344511, 10.704302520317722, 12.28005680184263, 13.827774915618123, 15.364361898664983, 16.878836404106032, 18.366737836371726, 19.840665991786842, 21.2893429912169, 22.72308351142856, 24.141511897391304, 25.543768705607587, 26.925497568905246, 28.287704991762972, 29.631175013709406, 30.95422548902395, 32.26158434846846, 33.552522518196504, 34.81406747952377, 36.062401469690315, 37.29430292584543, 38.509883289507236, 39.705865495418195, 40.882415227226694, 42.04182468841756, 43.17617380629008, 44.296117324437766, 45.392817061506804, 46.47185252138305, 47.532098137236815, 48.579434118026505, 49.607475686786344, 50.61803871553892, 51.613060477437614, 52.58560382267017, 53.535099983592495, 54.46614109579129, 55.382837224005954, 56.27291122307793, 57.15014508385624, 58.00819751060966, 58.85847794347873, 59.683046973217074, 60.49141004980284, 61.27665847941718, 62.04014170149885, 62.77564697441608, 63.491409678314895, 64.19109669821391, 64.87730040792438, 65.54272627667851, 66.19279274813903, 66.82912898984488, 67.45139639848952, 68.05465630516731, 68.64190919269925, 69.20785586524883, 69.75668336801249, 70.27925263931385, 70.78350533567911, 71.26858552278591, 71.73648601459438, 72.18634451047338, 72.61240711743537, 73.0225796216323, 73.41367980781256, 73.7827534889816, 74.13338141936279, 74.46496470374984, 74.77667415077738, 75.06694189910782, 75.33750409544132, 75.59170156904412, 75.83174241323275, 76.06016882233003, 76.27647828067211, 76.47950891713286, 76.66813118286991, 76.8372971540376, 76.98369160886735, 77.10574203257697, 77.19763199472149, 77.25894663758612, 77.29883119534055, 77.31628471424008, 77.3122164439987, 77.2951581477214, 77.27088851564523, 77.2406105091414, 77.19604461136755, 77.13461370633078, 77.0556343236874, 76.95514860536278, 76.83077476655959, 76.6824685866431, 76.51542774128221, 76.32777438664019, 76.11474423395731, 75.88435868187298, 75.64014816048224, 75.38069938790544, 75.10138956366288, 74.79851637150996, 74.47647258723757, 74.13145503833272, 73.77002097480786, 73.39508527452097, 73.00239543246064, 72.59726282477448, 72.16866782466724, 71.7246686687159, 71.26396619483772, 70.77844862138238, 70.27708878672223, 69.75605202611537, 69.22152813937119, 68.66681421169677, 68.09414177988684, 67.50847508752837, 66.89969055051053, 66.2721481158041, 65.61816884179639, 64.9449276875391, 64.24630580665362, 63.52698092502689, 62.79169103873886, 62.03668800919138, 61.26597267528973, 60.47626298185756, 59.668462671857114, 58.843708200753724, 58.003973280860365, 57.14940742501038, 56.27720310791669, 55.38922528477664, 54.48411314590902, 53.56026738667819, 52.61977368114472, 51.65678314278847, 50.67452223277269, 49.66288808945535, 48.63504660870774, 47.580598797948284, 46.507330311836, 45.42392455478799, 44.31931476695485, 43.19932550857277, 42.0627433539041, 40.91097327629919, 39.736827222934295, 38.54554568114662, 37.33669972188261, 36.10501761426957, 34.8549880353965, 33.582847111776346, 32.29643729724498, 30.990933803263744, 29.663069066583546, 28.320317675325157, 26.96467200056344, 25.582968922195732, 24.19138851054589, 22.768801552104577, 21.337881821764654, 19.87716352683435, 18.400379314918837, 16.906879771166928, 15.401895420639221, 13.872047352084962, 12.320341055038455, 10.756734849879308, 9.171776821717458, 7.562395639747649, 5.941735386942298, 4.297796228872983, 2.63918193860178, 0.9612363908381099])
  })
})

describe('Test of the Moving Regressor behaviour with random noisy data from known artificial curves, second derivative, flanklength 12, with inflectionpoints', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_01 'Basic Pyramid'
   */
  test('Noisy_SecondDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, pyramid, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 184) // Theoretical value: 174, error: 5.75%
    testCurveAverage(curveMetrics, 51.464954338426985) // Theoretical value: 54.31160053895574, error: -5.24%
    testCurvePeak(curveMetrics, 104.0328801871579) // Theoretical value: 108.33518183950437, error: -3.97%
    testCurvePeakPosition(curveMetrics, 0.5519125683060109) // Theoretical value: 0.5202312138728323, error: 6.09%
    testCurve(curveMetrics, [8.561261818545736, 11.22676225343457, 2.4992859551675966, 0, 0, 0, 0, 0, 0, 0, 0.8600515751666198, 1.9955219580855672, 3.315841992238823, 4.575960778295411, 5.4777802732919225, 6.674618649330288, 7.981991908115051, 9.38039065636436, 10.796112486836815, 12.007706209212044, 13.272268349457997, 14.420920218784286, 15.2626007064298, 16.166822265091337, 17.1749385648306, 18.30861560833194, 19.818536999543678, 21.21295209003642, 22.562752320108498, 23.70240184373595, 24.965619351218145, 26.1551705554696, 27.233566048675666, 28.380039512922732, 29.746642925393704, 31.187582330147578, 32.629693382949306, 34.11836989889737, 35.206913954948455, 36.26920162398003, 37.3052025092586, 38.5300708796483, 39.43147126670222, 40.610736926438804, 41.74737854336564, 42.60490231473177, 43.42619037084231, 44.36866437606246, 45.499202714452274, 46.52052023396689, 47.886531322920675, 49.07305922163832, 50.34453744620362, 51.32859829602936, 52.59403500402797, 53.60328903931446, 54.65475567918097, 56.08714410208328, 57.488271327751136, 58.85250456699939, 60.014033025470454, 61.195866792492744, 62.46106104401128, 63.90278022686403, 65.28685810786607, 67.0177818455667, 68.57198752640902, 69.9447480938823, 71.29082581568498, 72.31721728468065, 73.39784337776625, 74.37382620957305, 75.52155684922532, 76.81706986693631, 77.85574223970549, 79.12587067982346, 80.28827075305011, 81.12666399289596, 82.0978965316036, 83.35320949123798, 84.65327536028391, 86.30715902004874, 87.9265604901734, 89.62739880776058, 91.21167237799988, 92.69381801197065, 94.25325983937942, 95.44886824560952, 96.63833844977894, 97.7231842976615, 98.41296745665326, 98.82967273643479, 99.18291386312384, 99.4273107412022, 99.96601149318985, 100.48548661938308, 101.21669364243154, 102.09182392809488, 103.02773614934091, 103.76108876387636, 104.02489657463684, 104.0328801871579, 103.91421935951173, 103.47783154383987, 102.89672325558121, 101.92628690600023, 100.53207265445387, 99.15232842717319, 97.49503771896588, 95.9278639937083, 94.09131320327448, 92.3726672668725, 91.15076266522141, 89.94030776981204, 88.61478079863113, 87.32774204470489, 86.01100694396428, 84.90343389173432, 83.7057390640715, 82.57492198318741, 81.55472353100777, 80.46337988350605, 79.57950887698284, 79.06591939014122, 78.18163647563019, 77.20610984475151, 76.1823356413801, 75.07511136181941, 73.59803626124342, 71.8382834444524, 70.16282867381247, 68.35456168819972, 66.6797819011311, 64.89627426896628, 63.16863740493354, 61.10643635237708, 59.30066442876655, 57.66009568313171, 56.245412221087, 55.12547958956015, 54.52308978789472, 54.08904766769986, 53.90247601674154, 53.6349176804915, 52.973497934612254, 52.20977138544742, 51.17624237743285, 49.934084896538174, 48.30301670003011, 46.84127121633312, 45.06602316024142, 43.07628507119787, 40.92172699532792, 39.07020834689816, 37.271675818058675, 35.79931294439555, 34.87662679618699, 34.001311563970084, 33.11045879770494, 32.11220397292021, 31.21674970893765, 29.783791987670863, 28.54591030914934, 27.253928041231354, 25.985271934364597, 24.721878119411087, 23.193728885742228, 21.65891184970818, 20.20092996177281, 18.92659675830323, 17.679670091584182, 16.875858420523393, 16.008186420292432, 15.1861325347726, 14.085927486951656, 12.863963452895712, 11.304549100367007, 9.601550179442063, 8.032975554309902, 6.748395171163641, 5.296580141082761, 3.827103332070759, 2.774142181375187, 1.415273086136677])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_02 'Parabola'
   */
  test('Noisy_SecondDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, parabola, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 189) // Theoretical value: 182, error: 3.85%
    testCurveAverage(curveMetrics, 49.75847082561851) // Theoretical value: 51.55427781937261, error: -3.48%
    testCurvePeak(curveMetrics, 78.9878954426639) // Theoretical value: 77.29859695091184, error: 2.19%
    testCurvePeakPosition(curveMetrics, 0.4734042553191489) // Theoretical value: 0.5027624309392266, error: -5.84%
    testCurve(curveMetrics, [10.48437521709589, 13.219235486358071, 4.697567999240943, 0, 0, 0, 0.3204772815337684, 2.0099681460006575, 3.240428901529876, 4.425305644574327, 6.046611140831363, 7.576044675983349, 9.297926622708172, 10.907305644127018, 12.189137356311068, 13.75412530393891, 15.408870476848003, 17.13792030630487, 18.853096570673753, 20.34935039779507, 21.869217930805423, 23.246740786268386, 24.31088841959313, 25.406989620663364, 26.58732661865335, 27.898874471837765, 29.562333270937188, 31.074233715111646, 32.53440012383694, 33.75134275874772, 35.0824156079852, 36.32050815665514, 37.43580721626047, 38.593398466022826, 39.94635578005822, 41.35157053396902, 42.745668267656214, 44.170927624224255, 45.196739502848736, 46.17122807021923, 47.115348646046215, 48.22838258195023, 49.00231835742208, 50.02717631538357, 50.99751516971569, 51.65912140050213, 52.24593172685192, 52.96097336414997, 53.8143604874027, 54.55492822885216, 55.576634397054065, 56.42707347381623, 57.30195270780165, 57.89208365534165, 58.72952795231478, 59.26839957728036, 59.88517853340054, 60.86713261747626, 61.82203685155732, 62.721342714355224, 63.43501975660895, 64.15555071980313, 64.92965260487783, 65.88344658497707, 66.79356563640115, 68.02254159620901, 69.02985107655985, 69.85015996197161, 70.52511626786695, 70.91557460828545, 71.31265231957208, 71.58687707729457, 71.99074290792248, 72.50661879896066, 72.78664650970502, 73.21678675176823, 73.52961151838113, 73.50108288611916, 73.62022422931841, 73.98389814973906, 74.3901673302662, 75.13413332667412, 75.85121981174872, 76.6083038958722, 77.25618745112415, 77.84674719303533, 78.46852429256627, 78.75640548209567, 78.9487483627162, 78.9878954426639, 78.61589430921586, 77.97554371135135, 77.26363644830263, 76.41314577743384, 75.95167546450672, 75.50817061784073, 75.3958928661424, 75.54311408320368, 75.99282165889787, 76.45063219920736, 76.69252413407284, 76.85576255289594, 77.0793355519843, 77.16989080780357, 77.29338675506062, 77.14544998370663, 76.68760761942438, 76.36698612770597, 75.78233669950862, 75.32992405692147, 74.56569112524433, 73.90579435459964, 73.6937940719015, 73.48877371944421, 73.12892653374456, 72.75280651814656, 72.32184883698129, 72.14158639925591, 71.81992640853615, 71.55398451636378, 71.44865233978483, 71.18146172953101, 71.15129672011976, 71.43612813529644, 71.37311589280897, 71.2525579658791, 71.05783651110993, 70.76181395554508, 70.0296871668613, 68.95681546771054, 67.95990177128283, 66.82887289537463, 65.75614376225195, 64.63685004550462, 63.53097805145984, 62.093229741707695, 60.899930644055836, 59.78947826867498, 58.90929748073752, 58.30070949996869, 58.18913214490216, 58.21861556083881, 58.46297519129819, 58.62463658163827, 58.39403724525939, 57.99581717025104, 57.330659507785995, 56.43221824756588, 55.15952354329377, 54.042103504523254, 52.57937299421669, 50.91212309702541, 49.06934240765694, 47.500706776669304, 45.98444436298126, 44.75042940082649, 44.0420763601051, 43.384061131066915, 42.67868803686102, 41.84698921105603, 41.066091549602234, 39.74591832511609, 38.60351950103584, 37.38034080265291, 36.17490833631366, 34.95825590646988, 33.45650801438576, 31.918329432565656, 30.451145819078963, 29.143874236750058, 27.84753309325192, 26.974683172782303, 26.0157529430147, 25.06993024945582, 23.83588125457009, 22.44615316316396, 20.694968133843993, 18.782590412263193, 16.986139364586688, 15.478812138232108, 13.773793387463558, 12.033639311838234, 10.694975513914786, 9.022238251043134, 7.247682317894139, 5.515059228080578, 3.9132280625317057, 2.27359633154082, 0.9097779335788989])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_03 'dromedaryLeft'
   */
  test('Noisy_SecondDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryLeft, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 193) // Theoretical value: 187, error: 3.21%
    testCurveAverage(curveMetrics, 48.47290666726306) // Theoretical value: 49.91674021692051, error: -2.89%
    testCurvePeak(curveMetrics, 74.78150484131295) // Theoretical value: 73.85240674945928, error: 1.26%
    testCurvePeakPosition(curveMetrics, 0.4479166666666667) // Theoretical value: 0.3763440860215054, error: 19.02%
    testCurve(curveMetrics, [11.78167319460132, 14.555600340835891, 6.178448550680889, 0, 0, 0.6052702961530855, 2.7272200066224457, 4.694050433439123, 6.197950071776909, 7.684355233741059, 9.617539781019603, 11.443745110172898, 13.468120466719265, 15.359630778113754, 16.924987564473188, 18.78142323889067, 20.702211988636382, 22.718063632902215, 24.677131305484043, 26.408631559312514, 28.13393519380934, 29.69810192249974, 30.946544624743158, 32.23986473335701, 33.59427478940871, 35.07468075555695, 36.89910386308543, 38.540471146252756, 40.129641036315675, 41.461671875147495, 42.885602941483995, 44.213219863004326, 45.41110978231248, 46.6421941186623, 48.046870223449154, 49.50101629779706, 50.93524244914729, 52.391766644539516, 53.43567899961858, 54.41744870630889, 55.35697326256135, 56.45255344733029, 57.201675922960916, 58.195084021765595, 59.12543308951502, 59.72890314190161, 60.24350160102834, 60.88594511280703, 61.64605571399683, 62.26844047598759, 63.16497980980073, 63.877620638432, 64.6172333209574, 65.04622816988298, 65.71782801385582, 66.0735586657012, 66.50799358967815, 67.2735885566009, 68.0201796838331, 68.7183829642873, 69.20254941896104, 69.72940849475313, 70.27494681250244, 70.96875994540832, 71.62299648891336, 72.58971855110616, 73.31048105537458, 73.81513078946028, 74.15691155440604, 74.2388992110221, 74.31484628924439, 74.23827470834316, 74.28220411391109, 74.4006433773094, 74.28967053262784, 74.35003904977111, 74.23300680451581, 73.81838590190885, 73.52286830911363, 73.48002747621369, 73.44974282811836, 73.7360981361992, 74.0108746216729, 74.30825267975264, 74.49470663992072, 74.61560126458905, 74.78150484131295, 74.57815429799412, 74.26710412406885, 73.73496236625235, 72.8136577472726, 71.60390818167171, 70.33598911509945, 68.911165725981, 67.80691892264622, 66.73471605545201, 66.01759713815002, 65.55307088999064, 65.33679140364586, 65.11841814491352, 64.68612525555646, 64.20822196359724, 63.760691614910556, 63.16530457300682, 62.562066948800116, 61.67950885789312, 60.490343010579714, 59.39987485735157, 58.045151221512306, 56.75775444576491, 55.19705830250255, 53.72853528326594, 52.73888168067019, 51.73351425909692, 50.590797448352205, 49.45439703599391, 48.25034634880397, 47.261846327141, 46.171838199661096, 45.211845674020935, 44.44699987499458, 43.69928776742801, 43.30891160065303, 43.42267980150575, 43.3651313764671, 43.53481803393901, 43.927765884561104, 44.38335691575825, 44.701046335711624, 44.930916846230474, 45.33127758784584, 45.67511688545944, 46.18729095119712, 46.690382052873396, 47.163817312353885, 47.27597001830748, 47.59792170515162, 47.913553634121946, 48.40083926044241, 49.17994976386422, 50.380792339543774, 51.67530877615418, 53.127879955024284, 54.54173690343797, 55.497550575631955, 56.214030967141994, 56.657234528636174, 56.855845098063114, 56.66089258425637, 56.54177985974037, 56.09129176615674, 55.40760623117786, 54.50392633460468, 53.83682183214604, 53.22801532533961, 52.76080208617694, 52.790910821947, 52.847436330254304, 52.798090718566904, 52.55663727769596, 52.30300491818761, 51.49026345990413, 50.75354548598739, 49.90763962644277, 49.05346309372389, 48.147278801071465, 46.91673074195272, 45.62905851704156, 44.36179862393714, 43.20400744307833, 42.05233416585448, 41.26769621838672, 40.364840815312654, 39.45291725710684, 38.2119263304097, 36.7739730958709, 34.91834690513621, 32.85140845993964, 30.86924512585048, 29.100663145254334, 27.11689315624806, 25.084654119562888, 23.399715860818798, 21.35651132916735, 19.153684677307854, 16.979545498190486, 14.912439237460559, 12.767218373188006, 10.846206649880873, 8.791313902472561, 7.053747864578475, 4.659064771225089, 2.0184651496490864])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_04 'dromedaryRight'
   */
  test('Noisy_SecondDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryRight, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 192) // Theoretical value: 186, error: 3.23%
    testCurveAverage(curveMetrics, 48.833668684077416) // Theoretical value: 50.25793804487598, error: -2.83%
    testCurvePeak(curveMetrics, 72.72128692723636) // Theoretical value: 71.76586818655701, error: 1.33%
    testCurvePeakPosition(curveMetrics, 0.6649214659685864) // Theoretical value: 0.6270270270270271, error: 6.04%
    testCurve(curveMetrics, [13.882708466496137, 16.673746275094807, 8.501183025988169, 0, 0.072952779280371, 3.8736580584213276, 6.33551333734698, 8.61431968910225, 10.44852817575626, 12.278207498724026, 14.521989483265425, 16.66204427577784, 19.00027559337405, 21.19377530570981, 23.045229685727094, 25.147080408741967, 27.286403407551383, 29.52138486994631, 31.61794810019975, 33.47465568174493, 35.29482572937098, 36.913623973303196, 38.18687056840747, 39.48578126824818, 40.81838690704652, 42.233187555906696, 43.966284099400696, 45.493368547839864, 46.93971706642515, 48.07079500790652, 49.30988464159917, 50.41346293923378, 51.33777284836803, 52.28755882134154, 53.37989618606163, 54.48315700308179, 55.514432186226315, 56.571667965531205, 57.18608316254387, 57.71194816161297, 58.17029707735175, 58.77373064136078, 58.973678562206985, 59.34541420729062, 59.63917472967302, 59.55172406422238, 59.32645224072686, 59.247483654818915, 59.282933462894455, 59.06424464547759, 59.09078084184344, 58.89911279096071, 58.73834673229942, 58.203137634384035, 57.88415364128036, 57.32442591216395, 56.7910828046656, 56.56773856461174, 56.34251134831503, 55.9956214888419, 55.4275477387796, 54.91497714414224, 54.400824308040086, 53.957266987874725, 53.46400586704781, 53.24811723572632, 52.79329035614979, 51.95712378879766, 51.00468950343541, 49.87649080373935, 48.770421654304236, 47.608951191430656, 46.761170355491146, 46.21341903921106, 45.67049296015913, 45.606292523135444, 45.57816070155902, 45.504435227609406, 45.75307660948735, 46.58166906659595, 47.57857815879622, 48.92735091437715, 50.3678412167219, 51.936348905519, 53.410738153706006, 54.788670029573275, 56.20756602222949, 57.22412996776738, 58.19576635044167, 59.016510747937225, 59.44993356649144, 59.58185583277463, 59.61722262817032, 59.5496327472656, 59.80277841066533, 60.057555579196816, 60.6510871959129, 61.4885908850695, 62.593240076940376, 63.73296853955259, 64.62263706640056, 65.4175359538777, 66.28141164958114, 66.99139004475619, 67.76355130431389, 68.290347724541, 68.5148892090079, 68.83287201205184, 68.85520125000123, 69.02218938637647, 68.85311407162227, 68.76704345503856, 69.06045793749014, 69.36672588785947, 69.45909639795109, 69.59722519323654, 69.65407887016127, 69.89802164698189, 70.04309428198239, 70.24148075661057, 70.57954000464676, 70.75424780832594, 71.16634710111443, 71.84536970684252, 72.18225481187613, 72.45409001592762, 72.66862596453782, 72.72128692723636, 72.349175336326, 71.6558093507893, 70.97202237696808, 70.17216790236674, 69.42418209996718, 68.63497629986894, 67.83291607170635, 66.71135239149315, 65.8194192484826, 64.98521995602178, 64.35613539290301, 63.996322667201156, 64.10815415474691, 64.33942504074649, 64.78260181255602, 65.12608617479773, 65.08225313469006, 64.83534049568242, 64.33236769355229, 63.59127641968218, 62.482390821420644, 61.49790830867184, 60.1647091107825, 58.61441152775554, 56.87869166966332, 55.414006638360455, 53.996465001465566, 52.8326762657662, 52.17447034936575, 51.5611968125853, 50.88250116778552, 50.073050841416915, 49.292922029721815, 47.975827107908096, 46.824149422965434, 45.59047862656752, 44.37433056246905, 43.112576479467265, 41.57660111942514, 39.966624780064194, 38.434036086378306, 37.04462486111555, 35.65979391619485, 34.67695688354833, 33.611737845975824, 32.54771623607974, 31.16844048871345, 29.612074008714075, 27.675023854141667, 25.587830038635662, 23.588199400502507, 21.876609695302644, 19.96211474304986, 18.005625610285442, 16.43501647611032, 14.535186619075048, 12.512359793838492, 10.532943013603367, 8.685933006941536, 6.785625141427064, 5.133329913996468, 3.4029284304890624, 2.0422913635463074, 0.017528015756568528])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_05 'Camel'
   */
  test('Noisy_SecondDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, camel, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 195) // Theoretical value: 191, error: 2.09%
    testCurveAverage(curveMetrics, 48.04783078785738) // Theoretical value: 49.100925882880986, error: -2.14%
    testCurvePeak(curveMetrics, 78.61108353266688) // Theoretical value: 79.57060560829436, error: -1.21%
    testCurvePeakPosition(curveMetrics, 0.2268041237113402) // Theoretical value: 0.23684210526315788, error: -4.24%
    testCurve(curveMetrics, [16.424768417011062, 19.26022080136184, 11.377337508816186, 2.770323537386728, 3.811583268238082, 8.067565955803298, 11.010669853651926, 13.796910841143099, 16.177406056107177, 18.578093547855918, 21.421659778736824, 24.112472191743834, 27.03098195659229, 29.80718375100849, 32.22183211309764, 34.887359179310245, 37.555915566492786, 40.30813899829762, 42.90612610503538, 45.2494922819042, 47.5216412326484, 49.59793413359835, 51.316295661148196, 53.05976910385542, 54.80904833693408, 56.62065366794824, 58.747622318193166, 60.650741114912904, 62.45730593362632, 63.93428658559347, 65.48007566912642, 66.86168871232529, 68.07877072815155, 69.29878922578926, 70.62837932148109, 71.98569795623612, 73.25292237522528, 74.52516216915033, 75.33264833645785, 76.0377779278278, 76.6606620353269, 77.401477730324, 77.73400832587605, 78.22036208420437, 78.61108353266688, 78.59906618446757, 78.43196320896119, 78.38842340353919, 78.46118608773035, 78.26199075800793, 78.3001673286274, 78.09958033460015, 77.91711006284338, 77.32500389152426, 76.94423711843042, 76.30536174000105, 75.68124926458574, 75.35922926687854, 75.03268774882417, 74.56389744970339, 73.85342683420444, 73.1953255032243, 72.52922461693151, 71.90345104683729, 71.2091728220133, 70.80775022379308, 70.13327571807946, 69.04316069849017, 67.81073255800248, 66.30215409297847, 64.59762774617958, 62.78816348485956, 61.01673408125475, 59.263920857867895, 57.14327283672365, 55.179411495679226, 53.02405845123858, 50.4683779880564, 47.98775367037709, 45.81518022415093, 43.55411356118206, 41.529786002737154, 39.67875307101141, 37.69454639513441, 35.70145833712114, 33.59063385778112, 31.56398029681993, 29.09304030639033, 26.28186912103295, 23.26510521868665, 19.732877796145175, 15.908374124492912, 12.071397534624053, 8.107802079383475, 4.476130268419514, 1.088793701205737, 0, 0, 0, 0, 0, 0, 0, 0, 0.3979022364386907, 2.756274409278299, 5.179756830622036, 8.090239802757658, 10.745952037105937, 13.532252167152349, 16.06405116704995, 18.596169553780587, 21.403528093472506, 24.14157385561957, 26.64484078866024, 29.081958900706766, 31.42955421149838, 33.99654446239118, 36.437289255868805, 38.766134584903575, 41.18933723100876, 43.50124341521596, 45.97922041146292, 48.68420734163872, 51.00259345549884, 53.34374016943424, 55.60471306680175, 57.52785702701695, 59.01417612814378, 60.10245968024593, 61.12261201424379, 61.9716954412364, 62.9119648908392, 63.73752850151715, 64.47773818039882, 64.84386786415791, 65.3925648406286, 65.89924523117885, 66.5471895015024, 67.5068506181059, 68.85779217266044, 70.28096949942186, 71.84600931343432, 73.37177592815044, 74.40888820250183, 75.20027015335342, 75.70386427603198, 75.94606093514909, 75.78922524535756, 75.7019508205632, 75.26195820117952, 74.57386841263647, 73.65575655687286, 72.95788783899255, 72.29544823634923, 71.76262784586612, 71.69050993696298, 71.63329173159059, 71.4468339706721, 71.05898639630301, 70.6419282988146, 69.66915568064553, 68.77155211213862, 67.77043275068762, 66.74957896610148, 65.61703106529515, 64.1822599643238, 62.63255276447108, 61.1244563490616, 59.67814182799906, 58.23330218903186, 57.137124577836616, 55.90881238475574, 54.63013244365181, 53.02518161491691, 51.19453789988442, 48.94153014666613, 46.48611316548074, 44.07792209691674, 41.90605438854753, 39.46122440998846, 36.95409776100859, 34.78706686852461, 32.23512588401348, 29.525382866164914, 26.802295244802625, 24.21136433642366, 21.505474872842015, 18.993609347112, 16.40659921846017, 14.03627174571854, 11.043625925413457, 7.761691265467323, 4.617415634443064, 0.8563181228900046])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_06 'Alps'
   */
  test('Noisy_SecondDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, alps, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 192) // Theoretical value: 187, error: 2.67%
    testCurveAverage(curveMetrics, 48.78575722812182) // Theoretical value: 49.984083689549834, error: -2.40%
    testCurvePeak(curveMetrics, 86.66445915600407) // Theoretical value: 87.16761571865061, error: -0.58%
    testCurvePeakPosition(curveMetrics, 0.5340314136125655) // Theoretical value: 0.5053763440860215, error: 5.67%
    testCurve(curveMetrics, [12.280739716782087, 15.057172745216992, 6.717915995335566, 0, 0, 1.293082644511358, 3.4443729323367633, 5.427760643659649, 6.939682390596469, 8.422457078991716, 10.326786663482448, 12.120120348215707, 14.100582476648828, 15.930029544195701, 17.426230850375028, 19.17626762856079, 20.98500818510946, 22.853777733338752, 24.639927597060385, 26.1815955845996, 27.70876110221974, 29.04797883787812, 30.036311307004823, 31.053102903806696, 32.111456973714056, 33.27072011653034, 34.75380199903826, 36.063847484636824, 37.29314806057946, 38.213014286646356, 39.27528665455462, 40.193982944665, 40.93207726095871, 41.71125997877839, 42.65519994488205, 43.6072208122552, 44.504214248547505, 45.436148442006505, 45.93383292618806, 46.34479484008791, 46.697424513470004, 47.22043682818994, 47.331209628227484, 47.632794133327394, 47.867574825996456, 47.73040741387092, 47.469735238046425, 47.361852540821175, 47.37039002060309, 47.13901624667657, 47.15843792028538, 46.98837280484571, 46.874119662838474, 46.48982186606682, 46.400147537261155, 46.15689727194204, 46.042974593628976, 46.465809487840396, 47.02940319743316, 47.64334270294578, 48.27678462339134, 49.18413988584129, 50.386694565815155, 51.9342738915512, 53.57208522966003, 55.652748026755376, 57.630721748191064, 59.50368754600156, 61.34241672371226, 62.824119263241336, 64.35277315143824, 65.73091360315792, 67.22434378832408, 68.79368951154493, 70.04767085956084, 71.44611791128989, 72.68044768922648, 73.55756656282034, 74.51494328659244, 75.68330245351186, 76.84245012902223, 78.33022106289715, 79.7201060403992, 81.1413158279007, 82.40331533116884, 83.53907590553995, 84.68557038199577, 85.42869369571123, 86.06518951471946, 86.51250775463026, 86.51853631732878, 86.20407600079879, 85.78462656988127, 85.2174636360319, 84.9893251990001, 84.73774138792966, 84.77500781412317, 85.05559153641902, 85.59584008583717, 86.10860368255369, 86.3591939849146, 86.50666176297968, 86.66445915600407, 86.65054323484294, 86.65392225365564, 86.33102819365297, 85.65350588019018, 85.07416663128612, 84.2080289815707, 83.40692558429761, 82.27436443883037, 81.23009643379676, 80.62458186511644, 79.98582430159536, 79.18149564041192, 78.34964993093395, 77.40343882184182, 76.63669182321307, 75.70548638757302, 74.78953602969597, 73.93938935732955, 72.92938921544622, 72.09209096177639, 71.58374015523286, 70.6607819542742, 69.62199023933576, 68.4384023469882, 67.09569247497099, 65.34130375657269, 63.26356515774233, 61.19884580015631, 58.985131099594, 56.848273015371795, 54.645495165180265, 52.475559480541875, 50.00054473624467, 47.87904731647105, 46.0313842782056, 44.60512223549228, 43.64262674949456, 43.332818063114885, 43.37122883236413, 43.78143498559683, 44.342410737407924, 44.67889166491905, 44.981894247240554, 45.11532280383118, 45.1094781861809, 44.811756254724656, 44.640428622449555, 44.185076714080864, 43.49610751527508, 42.599788869538784, 41.95094984512441, 41.37310960369388, 40.94945230399559, 41.03704704289537, 41.15251303870392, 41.18998607423391, 41.03579376173872, 40.89017854335169, 40.17807503087141, 39.541373092379615, 38.79290526339325, 38.07101086064791, 37.29684536088594, 36.185248345966365, 35.06017786955684, 33.950871772971176, 32.96639358961231, 31.976433536293186, 31.384916840158933, 30.668221575863484, 29.965141806293197, 28.95797885801491, 27.776891050944602, 26.17259101407173, 24.379824300441125, 22.69098357300136, 21.214514382965337, 19.539041924579536, 17.796213234544517, 16.423426271507626, 14.683709720192441, 12.81006368623188, 10.956454274283624, 9.203167669249753, 7.375362593692283, 5.7769178307512385, 4.08344612962036, 2.7412079326308567, 0.7177953506618364])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_07 'ArtificialStroke'
   */
  test('Noisy_SecondDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, artificialStroke, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 182) // Theoretical value: 176, error: 3.41%
    testCurveAverage(curveMetrics, 52.08275471580686) // Theoretical value: 53.717078581905405, error: -3.04%
    testCurvePeak(curveMetrics, 92.17576591630839) // Theoretical value: 90.61841383116625, error: 1.72%
    testCurvePeakPosition(curveMetrics, 0.49171270718232046) // Theoretical value: 0.5257142857142857, error: -6.47%
    testCurve(curveMetrics, [11.29463434236587, 14.056482954500815, 5.633037864247038, 0, 0, 0, 1.8929460218120728, 3.7845442803586744, 5.217691023821466, 6.631997503873442, 8.495946472370974, 10.2637196225198, 12.225247676260304, 14.065358629936386, 15.576856036098166, 17.386441691627297, 19.270901691961427, 21.251849771486306, 23.19872214244638, 24.922884849102164, 26.645589008425993, 28.21694676775294, 29.486583644257088, 30.802797131298277, 32.191528078305986, 33.71400484346858, 35.588578128061904, 37.289709391100864, 38.94492566576472, 40.36195412998226, 41.86756479228969, 43.280784580121384, 44.58606760272179, 45.92425202351089, 47.452254468291926, 49.046598770001076, 50.6272445202106, 52.23133411333577, 53.41376720407963, 54.552286425661286, 55.648663616452644, 56.90025265063363, 57.82359837464999, 59.0018528357801, 60.105936941078824, 60.90459577529003, 61.62291515438435, 62.45719461768484, 63.45165975014832, 64.32125059486134, 65.50270409569822, 66.49188751831247, 67.50556667945214, 68.22626142632731, 69.19769732657882, 69.86161268481685, 70.598617954163, 71.70402948579817, 72.77541252446117, 73.79513829734867, 74.61059237915819, 75.43697718567032, 76.30511778329216, 77.35199941215983, 78.35971695588228, 79.68892052308507, 80.78641242587055, 81.68735139941552, 82.4539708052915, 82.9203238922278, 83.39114134390073, 83.74132215819994, 84.21965610044474, 84.81885792595581, 85.17237036942325, 85.67631192579972, 86.0566235361656, 86.08671716717367, 86.26298382839046, 86.69076965361695, 87.15052006879648, 87.96073575475597, 88.74025290061081, 89.55228970027957, 90.25293056754812, 90.89102020750252, 91.55741130708398, 91.88583397369759, 92.11004751316554, 92.17576591630839, 91.8192158485664, 91.18486481761474, 90.46224752059501, 89.58952297619327, 89.08398071091605, 88.57785186978175, 88.35286110126664, 88.32176543801805, 88.50684873848232, 88.58069664183452, 88.35288296780674, 87.99305130111613, 87.5985302213072, 86.99524582318693, 86.34581592082591, 85.35577730114998, 84.00341138152265, 82.74130922061374, 81.22655917801859, 79.81534232045337, 78.13768209862292, 76.60182710075243, 75.56065052769448, 74.5220210480166, 73.36914239404119, 72.24274954832872, 71.09141491217721, 70.16526056339933, 69.1215643916572, 68.15942830530166, 67.32076776891034, 66.4136836547184, 65.71094259238615, 65.36971099615408, 64.67818633676546, 63.89525268298724, 63.07058712070765, 62.16160844964946, 60.86932702590406, 59.27779950292294, 57.7865283065104, 56.15199751211591, 54.64156881019882, 53.004944125901254, 51.438830796033386, 49.54363522718861, 47.90535862502906, 46.43119640859797, 45.191889643750066, 44.2394669613441, 43.81301255230398, 43.558121458305294, 43.54260420004596, 43.46420115184381, 42.985763821796006, 42.403337123101416, 41.53816560031192, 40.449558296035676, 38.99405474896914, 37.71334743201528, 36.10612693933444, 34.30776532776438, 32.33708738930498, 30.674033628991968, 29.072582563307424, 27.78847328887029, 27.05978794964713, 26.407315276191927, 25.70993095916527, 24.91392206119161, 24.19666584664658, 22.94116051733086, 21.87616435632086, 20.73690484915689, 19.639896212887205, 18.54939300899593, 17.16500343765726, 15.799134254458304, 14.503043258168558, 13.37149657669673, 12.298161710739764, 11.665279145449142, 10.968743084922618, 10.339311903814053, 9.419769140486803, 8.400653491982462, 7.026875984366285, 5.51945354818831, 4.15486611429981, 3.0604311105691298, 1.80044847785956, 0.5206788920930481])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_08 'cleanSimulatorDrive'
   */
  test('Noisy_SecondDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 189) // Theoretical value: 182, error: 3.85%
    testCurveAverage(curveMetrics, 49.75847082561851) // Theoretical value: 51.55427781937261, error: -3.48%
    testCurvePeak(curveMetrics, 78.9878954426639) // Theoretical value: 77.29859695091184, error: 2.19%
    testCurvePeakPosition(curveMetrics, 0.4734042553191489) // Theoretical value: 0.5027624309392266, error: -5.84%
    testCurve(curveMetrics, [10.48437521709589, 13.219235486358071, 4.697567999240943, 0, 0, 0, 0.3204772815337684, 2.0099681460006575, 3.240428901529876, 4.425305644574327, 6.046611140831363, 7.576044675983349, 9.297926622708172, 10.907305644127018, 12.189137356311068, 13.75412530393891, 15.408870476848003, 17.13792030630487, 18.853096570673753, 20.34935039779507, 21.869217930805423, 23.246740786268386, 24.31088841959313, 25.406989620663364, 26.58732661865335, 27.898874471837765, 29.562333270937188, 31.074233715111646, 32.53440012383694, 33.75134275874772, 35.0824156079852, 36.32050815665514, 37.43580721626047, 38.593398466022826, 39.94635578005822, 41.35157053396902, 42.745668267656214, 44.170927624224255, 45.196739502848736, 46.17122807021923, 47.115348646046215, 48.22838258195023, 49.00231835742208, 50.02717631538357, 50.99751516971569, 51.65912140050213, 52.24593172685192, 52.96097336414997, 53.8143604874027, 54.55492822885216, 55.576634397054065, 56.42707347381623, 57.30195270780165, 57.89208365534165, 58.72952795231478, 59.26839957728036, 59.88517853340054, 60.86713261747626, 61.82203685155732, 62.721342714355224, 63.43501975660895, 64.15555071980313, 64.92965260487783, 65.88344658497707, 66.79356563640115, 68.02254159620901, 69.02985107655985, 69.85015996197161, 70.52511626786695, 70.91557460828545, 71.31265231957208, 71.58687707729457, 71.99074290792248, 72.50661879896066, 72.78664650970502, 73.21678675176823, 73.52961151838113, 73.50108288611916, 73.62022422931841, 73.98389814973906, 74.3901673302662, 75.13413332667412, 75.85121981174872, 76.6083038958722, 77.25618745112415, 77.84674719303533, 78.46852429256627, 78.75640548209567, 78.9487483627162, 78.9878954426639, 78.61589430921586, 77.97554371135135, 77.26363644830263, 76.41314577743384, 75.95167546450672, 75.50817061784073, 75.3958928661424, 75.54311408320368, 75.99282165889787, 76.45063219920736, 76.69252413407284, 76.85576255289594, 77.0793355519843, 77.16989080780357, 77.29338675506062, 77.14544998370663, 76.68760761942438, 76.36698612770597, 75.78233669950862, 75.32992405692147, 74.56569112524433, 73.90579435459964, 73.6937940719015, 73.48877371944421, 73.12892653374456, 72.75280651814656, 72.32184883698129, 72.14158639925591, 71.81992640853615, 71.55398451636378, 71.44865233978483, 71.18146172953101, 71.15129672011976, 71.43612813529644, 71.37311589280897, 71.2525579658791, 71.05783651110993, 70.76181395554508, 70.0296871668613, 68.95681546771054, 67.95990177128283, 66.82887289537463, 65.75614376225195, 64.63685004550462, 63.53097805145984, 62.093229741707695, 60.899930644055836, 59.78947826867498, 58.90929748073752, 58.30070949996869, 58.18913214490216, 58.21861556083881, 58.46297519129819, 58.62463658163827, 58.39403724525939, 57.99581717025104, 57.330659507785995, 56.43221824756588, 55.15952354329377, 54.042103504523254, 52.57937299421669, 50.91212309702541, 49.06934240765694, 47.500706776669304, 45.98444436298126, 44.75042940082649, 44.0420763601051, 43.384061131066915, 42.67868803686102, 41.84698921105603, 41.066091549602234, 39.74591832511609, 38.60351950103584, 37.38034080265291, 36.17490833631366, 34.95825590646988, 33.45650801438576, 31.918329432565656, 30.451145819078963, 29.143874236750058, 27.84753309325192, 26.974683172782303, 26.0157529430147, 25.06993024945582, 23.83588125457009, 22.44615316316396, 20.694968133843993, 18.782590412263193, 16.986139364586688, 15.478812138232108, 13.773793387463558, 12.033639311838234, 10.694975513914786, 9.022238251043134, 7.247682317894139, 5.515059228080578, 3.9132280625317057, 2.27359633154082, 0.9097779335788989])
  })
})

describe('Test of the Moving Regressor behaviour with random noisy data from known artificial curves, first derivative of the second integral, flanklength 12, with inflectionpoints', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_01 'Basic Pyramid'
   */
  test('Noisy_Partial_FirstDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, pyramid, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.9675590039161) // Theoretical value: 114.96748951405847, error: 0.000060%
    testCurvePeak(curveMetrics, 131.91795031453495) // Theoretical value: 131.91492269472104, error: 0.0023%
    testCurvePeakPosition(curveMetrics, 0.91) // Theoretical value: 0.92, error: -1.09%
    testCurve(curveMetrics, [97.42781087357746, 97.45895492306387, 97.45593603028607, 97.37793113923405, 97.33574376984878, 97.33454661221843, 97.33328524668572, 97.33020705217993, 97.32173535619478, 97.30882900777591, 97.29916123772924, 97.2937966343755, 97.29808326889095, 97.31027131059996, 97.32900866757802, 97.35415313935201, 97.3878287131963, 97.42441602636173, 97.46608867954134, 97.50713318270354, 97.54734446143192, 97.58890717278811, 97.63592912579165, 97.69114485962204, 97.75270980230863, 97.82036229444388, 97.89175209694433, 97.9629998579774, 98.03939299950336, 98.12031306965397, 98.20467773316695, 98.29569943691928, 98.39018799286184, 98.4911467783769, 98.60014863099143, 98.71381596352047, 98.82929874193692, 98.94674209287811, 99.06848979523899, 99.1955444565078, 99.33020619380467, 99.46933795122656, 99.6150308064046, 99.76236214665951, 99.91402608038116, 100.07392423647651, 100.23447790712795, 100.3935494164512, 100.55081661299987, 100.71324552492149, 100.88174641184806, 101.06089215326921, 101.24566131811739, 101.43862714393997, 101.63575748164767, 101.83392143288904, 102.03716370932332, 102.24502267935705, 102.45370178172581, 102.66076203346894, 102.86861438126887, 103.0871217966108, 103.30885670861164, 103.54228989165698, 103.78335167567313, 104.02759749838958, 104.27482482733511, 104.53041768547362, 104.78977231606403, 105.0535671095415, 105.3177560001282, 105.58534532271885, 105.85618600441458, 106.13250621382957, 106.41485006086288, 106.69721912655257, 106.98655019061691, 107.27921940731358, 107.574296518542, 107.8724948603892, 108.17522585822319, 108.47917720352339, 108.7852099025576, 109.09943111821926, 109.4211320518545, 109.75293552659735, 110.09531020445735, 110.44539807391527, 110.80507465192719, 111.17240754958723, 111.54445376178097, 111.91472649612894, 112.2797495903013, 112.64018612701122, 112.99290659418318, 113.34923597732748, 113.7091065017178, 114.07367033240124, 114.44327948345452, 114.82661017174024, 115.22291364540061, 115.62669652978818, 116.03286864033049, 116.43711802851826, 116.82933992430796, 117.21287919455331, 117.58412476102174, 117.9468728437383, 118.30586178893122, 118.65488891156899, 119.00276897415861, 119.35086189959745, 119.69350795103946, 120.03101155329361, 120.36309417298486, 120.68695587178098, 120.99787751842004, 121.30322248586035, 121.60871439686336, 121.91165731158407, 122.21358127925322, 122.51375330760786, 122.81502291970651, 123.10805015417208, 123.3971363931079, 123.68356246801676, 123.96854901090035, 124.24771580651236, 124.52397939187911, 124.79827046856751, 125.07012782954453, 125.33582686861382, 125.591066486912, 125.83759599990097, 126.07276566323252, 126.29509271859689, 126.50993716220216, 126.71883747328833, 126.92189915202002, 127.11635121489073, 127.30803942166753, 127.50302408019695, 127.69376034880352, 127.88704039398078, 128.08322336068565, 128.28194216291553, 128.4806818672157, 128.681332750551, 128.87981396584172, 129.06283139968068, 129.2379472774839, 129.39791724236727, 129.5447193772751, 129.68106340261647, 129.80641217820528, 129.92824732290364, 130.04675348326907, 130.16731561449444, 130.291474134846, 130.4211289857396, 130.55054865854302, 130.67250432810602, 130.79018692930617, 130.8995666242053, 130.99947353979778, 131.08637746491067, 131.16952782369637, 131.24540585016456, 131.31081441136965, 131.37620442518238, 131.44399029011817, 131.5083279635588, 131.56886234290712, 131.62729963962715, 131.68099963381314, 131.7311500174315, 131.77902182371318, 131.81913345150457, 131.85795440198612, 131.88413351058333, 131.89982174467252, 131.91177046148218, 131.91795031453495, 131.9162197117344, 131.9133485159107, 131.90890451182776, 131.90168333939846, 131.89306478888028, 131.8814566003707, 131.8652060109199, 131.83602709091906, 131.8030860549849, 131.76896506944775, 131.73007144462667, 131.69090146096383, 131.64796548119142, 131.60363845216193, 131.55104808750505, 131.48959632658483, 131.41364707791084, 131.32665113798862])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_02 'Parabola'
   */
  test('Noisy_Partial_FirstDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, parabola, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.96770978825192) // Theoretical value: 114.96748951405834, error: 0.00019%
    testCurvePeak(curveMetrics, 131.7442279323199) // Theoretical value: 131.73268862148728, error: 0.0088%
    testCurvePeakPosition(curveMetrics, 0.945) // Theoretical value: 0.945, error: 0%
    testCurve(curveMetrics, [97.41721944388182, 97.45370979397154, 97.45698521980543, 97.38596958578297, 97.35288891184703, 97.3618959558624, 97.37229992365549, 97.38310498261089, 97.38941605103292, 97.39274067132048, 97.40080598474403, 97.41462568644411, 97.44019524651951, 97.47515243916312, 97.51896320901665, 97.56979999912386, 97.63076939845999, 97.69586386630479, 97.76690322218077, 97.83866715471653, 97.91069606166857, 97.98438492821606, 98.06463272801501, 98.15385270049866, 98.2499943049726, 98.35338835402388, 98.46093427631779, 98.56846824338501, 98.68193183985525, 98.80009527009918, 98.92172962482105, 99.05056287317355, 99.1831584830959, 99.3220969861889, 99.46911095383078, 99.6210683621761, 99.77468220238902, 99.92968535841828, 100.08852298397109, 100.25240112167897, 100.42332829604806, 100.59861278011473, 100.7797714608225, 100.9623752060243, 101.14856939058399, 101.34246133169401, 101.53681709037063, 101.72857714610265, 101.91787535894069, 102.11059354425001, 102.30822363491325, 102.51527816512842, 102.72698787676882, 102.94575486860586, 103.16698982475025, 103.38943600697293, 103.61343533110413, 103.84066798837958, 104.06732468528116, 104.28964051244245, 104.51123832313861, 104.74076487860681, 104.97345951290266, 105.21498658188496, 105.46312577463189, 105.71190730440459, 105.96294086752374, 106.22044070418733, 106.47935540568648, 106.73922117112082, 106.99754769007994, 107.25571976784735, 107.51488204779534, 107.77671986201226, 108.04260335711801, 108.30524318259924, 108.5720606754686, 108.83846090999442, 109.10512386735319, 109.37246336138044, 109.64105279244497, 109.90561231120105, 110.16978524656632, 110.43832843154834, 110.7111152514109, 110.99010631028779, 111.27732802510663, 111.56901570079776, 111.86752584100577, 112.17039516038403, 112.4732005600163, 112.77062080182677, 113.05873978248361, 113.33615626629998, 113.60104200105997, 113.86542786279087, 114.12852284232723, 114.39102297061626, 114.65590312837213, 114.93079461596555, 115.21895416542831, 115.51562326056062, 115.81633925150368, 116.11744067077595, 116.40945739749985, 116.69691254029335, 116.97542565767694, 117.25177817686469, 117.52876625652469, 117.79917345263178, 118.0725514500371, 118.34991228313145, 118.62785161895295, 118.90533899782758, 119.18113633086533, 119.45210762182819, 119.71260752355822, 119.96958134524284, 120.22916649502181, 120.48993328940847, 120.75248758681262, 121.01630876095882, 121.28490941241597, 121.54877824738769, 121.81339108797677, 122.07770061849816, 122.34298217439724, 122.60637818200745, 122.86890481001663, 123.1306858176788, 123.39282128773414, 123.65100292077565, 123.90112890835192, 124.14567435667627, 124.38115310189062, 124.60665827741396, 124.82666835042033, 125.0422970513731, 125.25400874130429, 125.45916367617485, 125.66462983393167, 125.87470632604266, 126.0826041995079, 126.29385106346228, 126.51006768512853, 126.73017371101176, 126.95169599933088, 127.17631255940269, 127.39944204923118, 127.60894434583265, 127.81153689196171, 127.99988415741818, 128.1773418062575, 128.34516012307296, 128.50296405568386, 128.65792081865982, 128.8103809823499, 128.96596754184873, 129.12567892445946, 129.29157637644025, 129.45677556566002, 129.61543512321657, 129.77021832010098, 129.9167108011109, 130.05432715368048, 130.17917116406386, 130.30017742966277, 130.41400335178133, 130.51747979142004, 130.6208067902778, 130.7263274283103, 130.82823646234675, 130.92609604832973, 131.0217477677959, 131.11218028283074, 131.19843594345164, 131.28211670385025, 131.35732087938015, 131.4301093392042, 131.48957364409307, 131.5374316505769, 131.5806240803759, 131.61691286490046, 131.64444157197894, 131.66973895604642, 131.6923123648016, 131.7105208569676, 131.72678067896038, 131.7389498831246, 131.7442279323199, 131.73517426561244, 131.72105056624156, 131.70458706620056, 131.68204249563183, 131.65657493411172, 131.62556563761996, 131.59132087389779, 131.54681911225904, 131.49098822972502, 131.4180234897239, 131.33227327927705])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_03 'dromedaryLeft'
   */
  test('Noisy_Partial_FirstDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryLeft, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 115.0467623138358) // Theoretical value: 115.04642546197536, error: 0.00029%
    testCurvePeak(curveMetrics, 131.59943113906112) // Theoretical value: 131.5812256760497, error: 0.014%
    testCurvePeakPosition(curveMetrics, 0.965) // Theoretical value: 0.965, error: 0%
    testCurve(curveMetrics, [97.41056380352208, 97.45086983672216, 97.4583195782859, 97.3922153604898, 97.36525770596633, 97.38196398650342, 97.40024071420534, 97.42052382941434, 97.43649716726138, 97.45058568781393, 97.47054099195383, 97.49827611095742, 97.53861547845061, 97.58974042419108, 97.6514581313118, 97.72070944855045, 97.80114460551053, 97.88751059320282, 97.97970835399356, 98.07365537025632, 98.16848331332064, 98.26557434372617, 98.36975460133006, 98.48424392236423, 98.60636121400597, 98.73629087821259, 98.8709255631423, 99.00576864968617, 99.14725039523043, 99.29369703999832, 99.44383078846853, 99.60170921189412, 99.7637510349042, 99.93242021570907, 100.1092547139388, 100.29128544551878, 100.47530417377354, 100.66056652226823, 100.84991066776897, 101.04428982832698, 101.24576679026465, 101.4515008528806, 101.66316276040365, 101.87596745577606, 102.09208145002854, 102.31594078016478, 102.54021906132134, 102.76116905904274, 102.97966740977837, 103.20141109634322, 103.42752716348508, 103.66261916276359, 103.90154571476631, 104.14753502647332, 104.39492408600564, 104.64296568387826, 104.89180299355952, 105.14397838218977, 105.39441246727569, 105.63888199726338, 105.88265542521933, 106.13306623114855, 106.38612215826774, 106.64776974035875, 106.9141064490106, 107.18062951290845, 107.44846369651933, 107.72218840461888, 107.99581701118242, 108.26956667144154, 108.53983476152735, 108.80785015473796, 109.07715953749549, 109.34665887986947, 109.61949587771278, 109.88774101429095, 110.15878056392074, 110.42708061357484, 110.69488312744241, 110.96186018880115, 111.2284804490907, 111.48948173842281, 111.74721081113731, 112.00763306895925, 112.27187065281888, 112.5404455644613, 112.81511445758369, 113.09225111239553, 113.37498089006849, 113.65945444632193, 113.94222586033467, 114.21735333433445, 114.48072447604935, 114.73144674496662, 114.96705603863833, 115.20009935879789, 115.43026473193633, 115.65683087066938, 115.88336630562273, 116.11845321905122, 116.3647657859562, 116.61668822604554, 116.86989936149895, 117.12126686703392, 117.36108448931807, 117.59309239358488, 117.81427994863566, 118.0305574521137, 118.24411869620644, 118.44926983666664, 118.65451891055545, 118.86083788718474, 119.06383760848956, 119.26198058876085, 119.45525096163672, 119.64123762561113, 119.81456572315932, 119.98267931414404, 120.14986216342537, 120.31440288310108, 120.47769684272137, 120.63802362675914, 120.8002295412867, 120.95610256755612, 121.10932891328626, 121.26066420746113, 121.41415662090209, 121.56947292800199, 121.72886752083676, 121.89440140827382, 122.06780615986172, 122.24428119953788, 122.42057830563012, 122.59659097216752, 122.77127586798349, 122.941893345605, 123.1126947729984, 123.28280179090419, 123.45270097259818, 123.623958557528, 123.79963921062124, 123.9841061103274, 124.17428444544348, 124.37082742612992, 124.57550759519205, 124.7885214618874, 125.00847231311207, 125.23507259581115, 125.4628504298479, 125.68141650357188, 125.89527902642799, 126.09966554951009, 126.29666992292923, 126.4874306947431, 126.67241168409222, 126.85623380616191, 127.04068684062221, 127.23046834256357, 127.42767430398135, 127.6324436354869, 127.83785613692018, 128.0397406057357, 128.23812349260683, 128.43062231892512, 128.61579386591097, 128.78940842181663, 128.96036696661045, 129.12539544259212, 129.28049887127736, 129.43591708731964, 129.59440323506723, 129.7496405933928, 129.90095487645326, 130.05021215989393, 130.19499693034615, 130.3354645480133, 130.4735198644454, 130.6024734229827, 130.7282740176853, 130.84027832514843, 130.93909182326902, 131.03171367680835, 131.11597361941054, 131.19045926287498, 131.2612403036654, 131.3271250699992, 131.38726481618852, 131.44420953154886, 131.49544692264325, 131.53792607044102, 131.56398639425163, 131.5825152971347, 131.59627828253824, 131.59943113906112, 131.59624938649372, 131.58403701845498, 131.56636334206576, 131.53498266122716, 131.4874481700411, 131.42041923832403, 131.33711388039964])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_04 'dromedaryRight'
   */
  test('Noisy_Partial_FirstDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryRight, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.88882991589719) // Theoretical value: 114.88855356614154, error: 0.00024%
    testCurvePeak(curveMetrics, 131.6651588835323) // Theoretical value: 131.65610105847173, error: 0.0069%
    testCurvePeakPosition(curveMetrics, 0.95) // Theoretical value: 0.955, error: -0.52%
    testCurve(curveMetrics, [97.3992229305801, 97.44660689872083, 97.46083194875433, 97.40236477815105, 97.3846431649674, 97.41253664851926, 97.4423345319887, 97.47555724050372, 97.50586991825269, 97.535907854418, 97.57281706712004, 97.61959912448621, 97.68050966174717, 97.7533137794519, 97.83834118249516, 97.93167682219934, 98.03699156120425, 98.14978592066866, 98.26792549708243, 98.38879037822154, 98.51066876062868, 98.63521233389716, 98.76707340979597, 98.9094399814011, 99.05932359572346, 99.21648499446705, 99.37812240690586, 99.53950477669754, 99.7070356966245, 99.8798093298254, 100.05442812135192, 100.23627814029832, 100.42177728865737, 100.61265699263224, 100.81059729637519, 101.01227228348864, 101.21522582499567, 101.41706320372201, 101.62169276623483, 101.82923372340713, 102.042169626655, 102.25824432680368, 102.47733582438656, 102.69647582684655, 102.91721769834618, 103.14318837804115, 103.36749026074139, 103.58471338023675, 103.79641826988805, 104.00922009089103, 104.22360946367955, 104.44355845442963, 104.6635701204285, 104.88825814533162, 105.11085550904261, 105.33059412247337, 105.54804666661047, 105.76479540121103, 105.97604790205547, 106.17631586522094, 106.3715391455684, 106.57112352199448, 106.76909958442215, 106.97325201896304, 107.1759794465976, 107.37656718243107, 107.57236255190921, 107.7708033565262, 107.96312558940264, 108.14852504754245, 108.32482912569486, 108.49309256858514, 108.65626293230781, 108.81572999781307, 108.9740539477834, 109.1272678315033, 109.28062852877028, 109.43477335269424, 109.58949198062794, 109.749777551931, 109.91371897710478, 110.0775162241401, 110.2454441483887, 110.4212288786183, 110.60476194958252, 110.79847901423491, 111.00280709762157, 111.21402916056523, 111.4346738589391, 111.66240999558255, 111.89298311500968, 112.12069097504886, 112.34273000870883, 112.55756765416736, 112.76342425512095, 112.97037736366894, 113.17813982430202, 113.38980382920137, 113.60522087595382, 113.83335926429437, 114.0752224083991, 114.32802107418689, 114.58623521022847, 114.848327484232, 115.10436551924687, 115.35827494081748, 115.6063027020488, 115.85475494037031, 116.10537628800914, 116.35197422462363, 116.60361377402799, 116.86083532647244, 117.12070234529027, 117.38257696888466, 117.64440097058119, 117.90322368538953, 118.15324556008683, 118.40089540519283, 118.65260672776652, 118.90758809572836, 119.16634739590853, 119.4278045597894, 119.69528601817805, 119.95999073417346, 120.22854344740153, 120.49716853395418, 120.7681999177501, 121.03779008881415, 121.30781110641169, 121.57935847799085, 121.85178451935934, 122.12148433081487, 122.38464276655148, 122.64304996174945, 122.89324897492388, 123.13574736767839, 123.37404801784783, 123.60871703563282, 123.8400572703683, 124.06596111704579, 124.29269565119375, 124.52501264308096, 124.75679697194434, 124.9916846986391, 125.23220300641682, 125.47706042778498, 125.72397466601757, 125.97466186895754, 126.22454012212182, 126.4614438763459, 126.69181474969992, 126.90832334805029, 127.11466931234821, 127.31182198016496, 127.49949956377677, 127.68443291636723, 127.86676510023474, 128.0526746902222, 128.2426628576677, 128.43895734329286, 128.63451842485293, 128.8238219792876, 129.0089110015701, 129.18543925936223, 129.35309794604632, 129.50844273712562, 129.65934978421274, 129.8031109137779, 129.93620561083864, 130.06913974320332, 130.20374834345918, 130.33446836789346, 130.4607805900971, 130.58423026101545, 130.70223786147307, 130.81538304500802, 130.9254672246502, 131.02692495980304, 131.12482186955305, 131.20966737339145, 131.28082455910857, 131.34658580447652, 131.4043864132832, 131.4526924443504, 131.49773421640367, 131.53907724312188, 131.57559331084144, 131.60961001964722, 131.63865191384633, 131.65956101510298, 131.6651588835323, 131.6647411611424, 131.66116802418816, 131.6501907741778, 131.63375836629734, 131.60985576819564, 131.58198246449146, 131.5421444530448, 131.4885486418571, 131.41720796147015, 131.3329863685928])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_05 'Camel'
   */
  test('Noisy_Partial_FirstDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, camel, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.96799042549017) // Theoretical value: 114.96748951405844, error: 0.00044%
    testCurvePeak(curveMetrics, 131.554335329274) // Theoretical value: 131.52345475695174, error: 0.023%
    testCurvePeakPosition(curveMetrics, 0.975) // Theoretical value: 0.97, error: 0.52%
    testCurve(curveMetrics, [97.3845646358342, 97.43989563132364, 97.46181936898567, 97.41282495917791, 97.40622742467345, 97.4469869149044, 97.49173975855014, 97.54102418726497, 97.58982870533953, 97.64109959373333, 97.70160195082276, 97.77448527240499, 97.86378289084196, 97.96752910072833, 98.08623111984109, 98.21553634820259, 98.35895422968782, 98.51126580872088, 98.67034314918136, 98.83316610106567, 98.9992804744817, 99.17027651105963, 99.34924693643133, 99.54133809914401, 99.74235180616984, 99.95190447692522, 100.16744648965714, 100.38426818577268, 100.60886813122818, 100.83933782020308, 101.07308844486505, 101.31488812874169, 101.5617536556797, 101.81495112545356, 102.07570159009035, 102.34139516347241, 102.60935120913567, 102.87681143166934, 103.14813651248161, 103.42304619658448, 103.70403974244691, 103.98834139801822, 104.27692064758088, 104.56562062555483, 104.85608008373524, 105.15236631147161, 105.44720720925761, 105.73466989870994, 106.01676596403826, 106.3005832299702, 106.58565557794495, 106.87666314951919, 107.16737126747086, 107.46338017944053, 107.7567158004502, 108.04717774545205, 108.33471330328611, 108.62125789070282, 108.90136295982091, 109.17011102156734, 109.43319993734778, 109.70028800305438, 109.96503637947447, 110.2359015650836, 110.50482418279987, 110.7706401203146, 111.03092148738003, 111.2930493972187, 111.54792573896822, 111.7959612457855, 112.0355505649389, 112.26481026841815, 112.48880611158208, 112.70810246024136, 112.92427156545108, 113.13114063266417, 113.32949481728232, 113.5193170553139, 113.6987633316605, 113.87086589701352, 114.03269974637439, 114.18174785521413, 114.32057954356729, 114.45150668990529, 114.5780173117087, 114.70236139072682, 114.82540643304961, 114.94264128325013, 115.05672943278141, 115.16510664105054, 115.26144021497205, 115.3398659560095, 115.39521758352473, 115.42577742276892, 115.42875313245476, 115.41836802121989, 115.38862251795567, 115.34828261685583, 115.29979281826726, 115.25351722571519, 115.21590055257603, 115.18721780831781, 115.16709661888672, 115.15354411537457, 115.142321959245, 115.14026228865646, 115.14490829920464, 115.16229725234672, 115.19167453376474, 115.23076155518913, 115.28546664446138, 115.3548395117611, 115.43520668832866, 115.53093355253226, 115.63425346614702, 115.7413714113672, 115.84815281556801, 115.96088700709603, 116.08477007440197, 116.21756765303125, 116.36546734133, 116.5239448760425, 116.69734733997144, 116.87617034513991, 117.0645133834478, 117.26100463804349, 117.46621823088756, 117.6782054650763, 117.89683879483279, 118.12239489830031, 118.35575022995164, 118.59524724903866, 118.83444616477999, 119.0738160453958, 119.31177118654112, 119.5465468481228, 119.78239538326734, 120.01836892955038, 120.25469763715583, 120.49368065061935, 120.73748067240983, 120.99092260508425, 121.25035626549796, 121.5168974057394, 121.79112950548952, 122.07413420703523, 122.363863688484, 122.66027760624401, 122.95837332224124, 123.24748603695785, 123.53238997729025, 123.80774503594093, 124.07606733078282, 124.33787585256042, 124.5939490517232, 124.84841627488353, 125.10296766167446, 125.36256112070056, 125.62904626635591, 125.90259634951393, 126.17616540145792, 126.44559363344521, 126.71082003068531, 126.9688679020282, 127.21904238148264, 127.45808080802671, 127.69300233895572, 127.9209702219126, 128.1383830627507, 128.35570717647784, 128.57491414175968, 128.7893514577172, 128.9991148225698, 129.20499272540894, 129.4049025903642, 129.5984933767333, 129.78824070156685, 129.96900473910597, 130.14416173122365, 130.30493929671613, 130.45037344725543, 130.5887506235332, 130.71589532158117, 130.83153353882324, 130.9414431601719, 131.0451875985375, 131.13950431139097, 131.2292215251173, 131.3114903908889, 131.38250280741534, 131.43586863027107, 131.47809773315407, 131.51427913900488, 131.53817757008207, 131.5519940263897, 131.554335329274, 131.54909012153732, 131.52902002489472, 131.48805254388768, 131.42535541484642, 131.34369989637617])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_06 'Alps'
   */
  test('Noisy_Partial_FirstDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, alps, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.96760539564653) // Theoretical value: 114.9674895140584, error: 0.00010%
    testCurvePeak(curveMetrics, 131.6461104663587) // Theoretical value: 131.63759875231406, error: 0.0065%
    testCurvePeakPosition(curveMetrics, 0.955) // Theoretical value: 0.955, error: 0%
    testCurve(curveMetrics, [97.40803717038186, 97.44996351054911, 97.45910081568937, 97.39495772850309, 97.37026064796079, 97.3894145012696, 97.41045658058833, 97.43358209059413, 97.45257042133379, 97.46978615779966, 97.49281482820916, 97.52332559793437, 97.56663514677116, 97.62037803671622, 97.68435450882238, 97.75608514008037, 97.83832212535437, 97.92602942452713, 98.01937168774053, 98.11363701091449, 98.20763483469807, 98.30329523225062, 98.40559637191302, 98.51677184587149, 98.63454421216757, 98.7591655340726, 98.88725267085339, 99.01435224033423, 99.14638759687901, 99.28359939753624, 99.42164569966988, 99.56609228905145, 99.71345632168784, 99.86549029296131, 100.02440870997297, 100.18615571674124, 100.34880991976449, 100.51006483264965, 100.673327772454, 100.83896740856731, 101.00960968811678, 101.1833185881791, 101.35925020665044, 101.53529902708975, 101.71286380653645, 101.89517040211766, 102.07581021206798, 102.2493161822591, 102.41723984109531, 102.58590253796518, 102.75635924272996, 102.93193840906625, 103.10761153009992, 103.28636199149946, 103.46263640876383, 103.63640419315503, 103.80841332230713, 103.9790483592162, 104.1469070843325, 104.30670566236923, 104.46536301585623, 104.63379059381799, 104.80598228726755, 104.99068764643776, 105.18449021700917, 105.38432327924733, 105.59059125840538, 105.8076980036266, 106.0314265126231, 106.26152861113648, 106.49438425216803, 106.73245738160237, 106.9751042254596, 107.22348674108031, 107.4786091274529, 107.73451025094629, 107.9982369277187, 108.26549290543224, 108.53546825201605, 108.80816911517546, 109.085125124675, 109.3621881730413, 109.64060949403228, 109.92623231028506, 110.2178135163348, 110.51782292017721, 110.82747332842953, 111.1434118358315, 111.46809908091055, 111.79888548571765, 112.13100854633495, 112.45852566770984, 112.77805221922111, 113.0887527960613, 113.38739412798965, 113.68616738556565, 113.98424920121795, 114.28238691335997, 114.58285718587474, 114.89450359187992, 115.21902813917531, 115.55196790750722, 115.88891887672341, 116.22611016491791, 116.5536225838263, 116.87637008317847, 117.1898053447897, 117.50003057254472, 117.80988291946127, 118.11260895594074, 118.41640292936657, 118.72296075378244, 119.02747226091937, 119.33000660938734, 119.62892700200847, 119.921271150859, 120.20152846915283, 120.47809715245415, 120.7552550137881, 121.03066670776474, 121.30567643675361, 121.57963030186195, 121.85495462344909, 122.12124793933405, 122.38425992208835, 122.64463364200996, 122.90369361350567, 123.15693965115898, 123.4058023883695, 123.65097563588837, 123.89301766199816, 124.12630886969356, 124.34816423114742, 124.55863266395889, 124.7550455705896, 124.93528036138079, 125.10606171344386, 125.2677135096488, 125.42194877783756, 125.56681143976743, 125.70946493092259, 125.85621251480623, 126.00359154869962, 126.15470286425445, 126.31359508132033, 126.48097266164656, 126.65505574468293, 126.83597297191963, 127.01914402279377, 127.19342443871024, 127.36329321063997, 127.52337696034053, 127.6760878754476, 127.8227881754029, 127.96357438924088, 128.10347226869007, 128.24447214109273, 128.39103241379263, 128.54507817379897, 128.70709989416457, 128.87004664964218, 129.02977875905228, 129.1865279832276, 129.33822227950668, 129.48254197307324, 129.6159707544943, 129.74740932881906, 129.8734181030749, 129.98997019075753, 130.10759024323403, 130.22857900230355, 130.3469517945294, 130.46186784850937, 130.5759373938625, 130.68611107652598, 130.79304359146593, 130.89775459825535, 130.99450796466598, 131.08961684065835, 131.1705867040846, 131.24059571979237, 131.3060389751716, 131.3644224175395, 131.4138688299406, 131.46067932213424, 131.50408687009207, 131.54277713411108, 131.57931837884112, 131.61107123464035, 131.6348407382725, 131.6435651339479, 131.6461104663587, 131.64572882614303, 131.63776700609782, 131.6239116166204, 131.60305076106226, 131.57786929976837, 131.5403579910456, 131.48818940040132, 131.41799570559672, 131.3342325472428])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_07 'ArtificialStroke'
   */
  test('Noisy_Partial_FirstDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, artificialStroke, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 116.58645851237081) // Theoretical value: 116.5863029221322, error: 0.00013%
    testCurvePeak(curveMetrics, 132.02794715041668) // Theoretical value: 132.01143905307254, error: 0.013%
    testCurvePeakPosition(curveMetrics, 0.9) // Theoretical value: 0.905, error: -0.55%
    testCurve(curveMetrics, [97.4131210850617, 97.4519990778545, 97.45783950536908, 97.38979828090356, 97.36059708884022, 97.37456460828321, 97.39011044252378, 97.40724095418135, 97.4198563827477, 97.4302460352802, 97.4462937872631, 97.46983956721162, 97.50560499387183, 97.55195043474298, 97.60840286374332, 97.67232724853278, 97.74721210192172, 97.82777160163157, 97.91439822011402, 98.00260051051917, 98.09181099847156, 98.18327056407931, 98.28182056529471, 98.39070198844804, 98.50730691237989, 98.63187830876485, 98.76132797301688, 98.89126842643438, 99.02807715364489, 99.16984501658058, 99.31605658104391, 99.47030072933725, 99.62887412818839, 99.7945251112761, 99.96841744131669, 100.14799869148106, 100.33001188493078, 100.51401289003321, 100.70296604908071, 100.89736610659583, 101.09959129053325, 101.30642505433275, 101.52000212707186, 101.73544388079948, 101.95492378129016, 102.18277679796968, 102.4111958754732, 102.6373778664158, 102.86136160209115, 103.08999525602496, 103.32384738757156, 103.56773216530688, 103.81693768369038, 104.07391788349594, 104.33330928261006, 104.59439795309221, 104.85774466790998, 105.12453986408177, 105.39095506972926, 105.65369453934451, 105.91586488388481, 106.1869489776226, 106.46112563887803, 106.74467082299266, 107.03529637525398, 107.32683870853641, 107.62069151921936, 107.92164642074337, 108.22426110929312, 108.52816741289834, 108.83056253520479, 109.13333136874245, 109.43728236754986, 109.74420964866357, 110.05560324844248, 110.36388466396714, 110.67645730884415, 110.98904873622888, 111.30205849284633, 111.61571042298549, 111.93110332508914, 112.24247845566342, 112.55359335303491, 112.86936484500225, 113.18968131684966, 113.51636737187954, 113.85142904586174, 114.19143039591319, 114.53837337600379, 114.88983170968277, 115.2414362043589, 115.58750605580214, 115.92449719817057, 116.2506994814143, 116.56417136824857, 116.87755283688642, 117.18999913586866, 117.50160570607189, 117.815309532324, 118.13944465032571, 118.47561886706367, 118.81773578168458, 119.16164706752446, 119.5027282138036, 119.83172116020663, 120.15192078240752, 120.45964032179654, 120.76088117521653, 121.05920822770925, 121.34846910393924, 121.63701680599186, 121.92657576138018, 122.2120377570032, 122.49297517281789, 122.76938247649804, 123.03782465738792, 123.29362239210998, 123.54449206823674, 123.79583870509646, 124.04554378895446, 124.29495222985162, 124.54303390423166, 124.79305026374827, 125.03557307857577, 125.27500039822428, 125.51256161935964, 125.74913054037759, 125.98074213155316, 126.20994203954032, 126.437827100345, 126.66409814563818, 126.88474442598596, 127.09551167511796, 127.29829440357489, 127.4904132474243, 127.66998611749455, 127.8423373233581, 128.0098564615266, 128.1716115461144, 128.32544929581195, 128.4774727034117, 128.63375681620857, 128.78651068320374, 128.9423074711601, 129.10182360646365, 129.26507622688194, 129.42875505593886, 129.59481836551822, 129.7587817940131, 129.90823203712742, 130.05017340473933, 130.17745179452842, 130.29261466136012, 130.3983615180679, 130.49321496949835, 130.58519037591876, 130.67479970438637, 130.76693052836725, 130.86383833304922, 130.96687728526996, 131.06967126931218, 131.16598807191608, 131.25898008883766, 131.34437125571375, 131.4208200716485, 131.4850106110245, 131.5460841580366, 131.6002280689643, 131.64437723548554, 131.6887601297704, 131.7367034381582, 131.78156207492526, 131.82302924425593, 131.8630591851128, 131.8995293242668, 131.9330443285727, 131.96491268425157, 131.9893756023214, 132.0138052139365, 132.02554514594755, 132.02794715041668, 132.02756412638809, 132.02211963251986, 132.00916544289535, 131.9957462501795, 131.98100422459234, 131.96482305801322, 131.9474646913548, 131.92800890223384, 131.9041083948779, 131.86801668925688, 131.82847648988664, 131.7884871609217, 131.74502496762508, 131.70167528280723, 131.6548226723164, 131.60753885814117, 131.55213170429502, 131.48924751426938, 131.41281162055216, 131.3258170136591])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_08 'cleanSimulatorDrive'
   */
  test('Noisy_Partial_FirstDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.96770978825192) // Theoretical value: 114.96748951405834, error: 0.00019%
    testCurvePeak(curveMetrics, 131.7442279323199) // Theoretical value: 131.73268862148728, error: 0.0088%
    testCurvePeakPosition(curveMetrics, 0.945) // Theoretical value: 0.945, error: 0%
    testCurve(curveMetrics, [97.41721944388182, 97.45370979397154, 97.45698521980543, 97.38596958578297, 97.35288891184703, 97.3618959558624, 97.37229992365549, 97.38310498261089, 97.38941605103292, 97.39274067132048, 97.40080598474403, 97.41462568644411, 97.44019524651951, 97.47515243916312, 97.51896320901665, 97.56979999912386, 97.63076939845999, 97.69586386630479, 97.76690322218077, 97.83866715471653, 97.91069606166857, 97.98438492821606, 98.06463272801501, 98.15385270049866, 98.2499943049726, 98.35338835402388, 98.46093427631779, 98.56846824338501, 98.68193183985525, 98.80009527009918, 98.92172962482105, 99.05056287317355, 99.1831584830959, 99.3220969861889, 99.46911095383078, 99.6210683621761, 99.77468220238902, 99.92968535841828, 100.08852298397109, 100.25240112167897, 100.42332829604806, 100.59861278011473, 100.7797714608225, 100.9623752060243, 101.14856939058399, 101.34246133169401, 101.53681709037063, 101.72857714610265, 101.91787535894069, 102.11059354425001, 102.30822363491325, 102.51527816512842, 102.72698787676882, 102.94575486860586, 103.16698982475025, 103.38943600697293, 103.61343533110413, 103.84066798837958, 104.06732468528116, 104.28964051244245, 104.51123832313861, 104.74076487860681, 104.97345951290266, 105.21498658188496, 105.46312577463189, 105.71190730440459, 105.96294086752374, 106.22044070418733, 106.47935540568648, 106.73922117112082, 106.99754769007994, 107.25571976784735, 107.51488204779534, 107.77671986201226, 108.04260335711801, 108.30524318259924, 108.5720606754686, 108.83846090999442, 109.10512386735319, 109.37246336138044, 109.64105279244497, 109.90561231120105, 110.16978524656632, 110.43832843154834, 110.7111152514109, 110.99010631028779, 111.27732802510663, 111.56901570079776, 111.86752584100577, 112.17039516038403, 112.4732005600163, 112.77062080182677, 113.05873978248361, 113.33615626629998, 113.60104200105997, 113.86542786279087, 114.12852284232723, 114.39102297061626, 114.65590312837213, 114.93079461596555, 115.21895416542831, 115.51562326056062, 115.81633925150368, 116.11744067077595, 116.40945739749985, 116.69691254029335, 116.97542565767694, 117.25177817686469, 117.52876625652469, 117.79917345263178, 118.0725514500371, 118.34991228313145, 118.62785161895295, 118.90533899782758, 119.18113633086533, 119.45210762182819, 119.71260752355822, 119.96958134524284, 120.22916649502181, 120.48993328940847, 120.75248758681262, 121.01630876095882, 121.28490941241597, 121.54877824738769, 121.81339108797677, 122.07770061849816, 122.34298217439724, 122.60637818200745, 122.86890481001663, 123.1306858176788, 123.39282128773414, 123.65100292077565, 123.90112890835192, 124.14567435667627, 124.38115310189062, 124.60665827741396, 124.82666835042033, 125.0422970513731, 125.25400874130429, 125.45916367617485, 125.66462983393167, 125.87470632604266, 126.0826041995079, 126.29385106346228, 126.51006768512853, 126.73017371101176, 126.95169599933088, 127.17631255940269, 127.39944204923118, 127.60894434583265, 127.81153689196171, 127.99988415741818, 128.1773418062575, 128.34516012307296, 128.50296405568386, 128.65792081865982, 128.8103809823499, 128.96596754184873, 129.12567892445946, 129.29157637644025, 129.45677556566002, 129.61543512321657, 129.77021832010098, 129.9167108011109, 130.05432715368048, 130.17917116406386, 130.30017742966277, 130.41400335178133, 130.51747979142004, 130.6208067902778, 130.7263274283103, 130.82823646234675, 130.92609604832973, 131.0217477677959, 131.11218028283074, 131.19843594345164, 131.28211670385025, 131.35732087938015, 131.4301093392042, 131.48957364409307, 131.5374316505769, 131.5806240803759, 131.61691286490046, 131.64444157197894, 131.66973895604642, 131.6923123648016, 131.7105208569676, 131.72678067896038, 131.7389498831246, 131.7442279323199, 131.73517426561244, 131.72105056624156, 131.70458706620056, 131.68204249563183, 131.65657493411172, 131.62556563761996, 131.59132087389779, 131.54681911225904, 131.49098822972502, 131.4180234897239, 131.33227327927705])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_09 'cleanSimulatorRecovery'
   */
  test('Noisy_Partial_FirstDerivative_09: Correct movingRegressor behaviour with the cleanSimulatorRecovery', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 451, cleanSimulatorRecovery.duration / 440, cleanSimulatorRecovery, fuzzing.randomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 441) // Theoretical value: 441, error: 0%
    testCurveAverage(curveMetrics, 112.7345773933376) // Theoretical value: 112.73550534827139, error: -0.00082%
    testCurvePeak(curveMetrics, 131.24193139431478) // Theoretical value: 131.30840995132505, error: -0.051%
    testCurvePeakPosition(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurve(curveMetrics, [131.24193139431478, 131.22006342338662, 131.152024073862, 130.98164522564855, 130.8537455620754, 130.77673906487576, 130.69556427937496, 130.60869645847, 130.50880279308691, 130.39735234548994, 130.2863343178457, 130.172909973509, 130.0672394968193, 129.9663067347052, 129.86571876581817, 129.7704758277894, 129.67687045278248, 129.58237948209552, 129.4900494955229, 129.3903797802887, 129.28392354681867, 129.17387584387012, 129.06700611773678, 128.96407745131842, 128.86452860646227, 128.76776391055418, 128.67063071337702, 128.56910031190824, 128.46460775641884, 128.362959129676, 128.26040886413222, 128.16076519258476, 128.06050852148564, 127.96129537943902, 127.87053952195227, 127.77811315266518, 127.68318038813031, 127.58432691100356, 127.4844955166072, 127.38569160949213, 127.28984672462471, 127.19683089206339, 127.1047492155041, 127.01268525457934, 126.92151624234276, 126.83343524449101, 126.74313243718815, 126.64437808291648, 126.5382257111763, 126.43019353847009, 126.32641155084609, 126.22872879966667, 126.13349717224757, 126.04160837569671, 125.95161816057438, 125.8581562351146, 125.76420606526925, 125.6717078050472, 125.57642932520247, 125.46969729431942, 125.35912994921004, 125.2553433075874, 125.15423488401895, 125.06176962443747, 124.97290882047618, 124.88399440954935, 124.79531120880573, 124.71137074945159, 124.62667436672521, 124.54005413226788, 124.45065015170702, 124.35538001441672, 124.26112036148798, 124.1690126525023, 124.07796256652291, 123.98426158522078, 123.89274167300037, 123.7971513146793, 123.70175008467973, 123.60711526935559, 123.51100391415096, 123.41005821873843, 123.30769538204117, 123.20751898404225, 123.11205297359757, 123.02294290294144, 122.94278959175567, 122.86543797989519, 122.79590717006842, 122.73016690576976, 122.6635367178436, 122.59064095501797, 122.50841530388583, 122.41214783448773, 122.30394590388391, 122.19311859410683, 122.08111150383644, 121.97036373306335, 121.86176938695714, 121.76381573086934, 121.68011663779411, 121.60451167925362, 121.53411185301391, 121.46495046564662, 121.38797280186606, 121.30564619720552, 121.21388855407018, 121.12237997363991, 121.03050284847231, 120.93432300850962, 120.84047040762157, 120.75243278250696, 120.66778421556423, 120.58294550208637, 120.49729139459558, 120.40843055261121, 120.3096637485356, 120.20895968066102, 120.11154181600453, 120.01699171889118, 119.92742936916623, 119.83792676079189, 119.75624041544461, 119.67369901623469, 119.59322776572972, 119.51394843288905, 119.4371112433182, 119.3605350122566, 119.28379097621782, 119.2088399943931, 119.13732547583963, 119.06298748997217, 118.98501966907212, 118.90154304760671, 118.81397365550771, 118.71934361385689, 118.62207154232456, 118.52271696633998, 118.42152520279107, 118.31807721372222, 118.21704399827661, 118.12274486093203, 118.03257191105735, 117.94665072044425, 117.86753745738068, 117.79468611631378, 117.72792142694365, 117.66689218579056, 117.60574728855599, 117.53688597873995, 117.46330583230493, 117.38128689810806, 117.29199727141048, 117.19941009827156, 117.10071071198796, 117.0021446232866, 116.90787793750319, 116.81864429686738, 116.7379205569012, 116.66473605173665, 116.5954102601355, 116.52466620778955, 116.4534900812195, 116.37998491714039, 116.30227004138925, 116.21705714857274, 116.13098320580076, 116.04289759772382, 115.9496005572249, 115.86046495604997, 115.77814534571476, 115.69734963502364, 115.61654687517964, 115.5409222213979, 115.46676546194963, 115.3930810306095, 115.31984214733998, 115.24376313301094, 115.17058244744015, 115.08996625153415, 115.00545968747628, 114.92333372187336, 114.83906474632411, 114.75305925486474, 114.66995240979783, 114.59019739923824, 114.51358555912273, 114.43794643041987, 114.36378568060252, 114.28858330455284, 114.2089182933547, 114.12832857323536, 114.05062211596405, 113.97378318283224, 113.89939647328777, 113.82700110679863, 113.7588602788582, 113.68717187405628, 113.61150605718609, 113.52792085164434, 113.43968435447637, 113.35059792192767, 113.25797078475223, 113.16867914801368, 113.0856473425829, 113.00791090784132, 112.94346215551168, 112.88104984031871, 112.82222836188296, 112.75846442374376, 112.68942237332071, 112.61585146611156, 112.54339893860481, 112.46411313682567, 112.38173557866511, 112.29733539030073, 112.21323614764853, 112.13250504915328, 112.05399263483964, 111.97609027233408, 111.89685478184263, 111.81954525898247, 111.74374626000524, 111.67083723468177, 111.60101049109994, 111.52521792471894, 111.44951136424041, 111.37555222915614, 111.30174017754264, 111.22930795374289, 111.15259001668484, 111.07809600320896, 111.00529364346929, 110.93418337374396, 110.86190594925868, 110.79193560295737, 110.7178565809635, 110.64310342843945, 110.56923288598055, 110.49811656638819, 110.4287114155876, 110.36209149643335, 110.29111989929275, 110.22005334394636, 110.15055148462585, 110.07616398346492, 109.99933296968315, 109.92166581287692, 109.83577937816554, 109.74530751642257, 109.65396612099825, 109.57217076203776, 109.49419550697236, 109.41946307089565, 109.35267930130635, 109.2914863883318, 109.2353049185229, 109.1847561019285, 109.13872088150933, 109.08871493222405, 109.03143695150821, 108.96496456998494, 108.89122350582869, 108.81134006788125, 108.72382853461603, 108.63328184490373, 108.54812231586655, 108.46728414439175, 108.39227094612414, 108.32417539006812, 108.26384799670258, 108.20605885702206, 108.14504806088019, 108.08039093961332, 108.01342101058115, 107.93976234625582, 107.8622608517499, 107.78852215565018, 107.7154923882647, 107.64299065676535, 107.57306924880729, 107.50420035279798, 107.43493633972165, 107.35942157411854, 107.28474368713512, 107.2102412832162, 107.13766303100962, 107.06638291142576, 107.00000180691305, 106.93306135415233, 106.86542475654039, 106.79979166313785, 106.7356177929288, 106.67525432338276, 106.61674550120792, 106.55415331571743, 106.49496865460281, 106.43510318286654, 106.37274318196162, 106.30668786696674, 106.23851495124651, 106.15704740144977, 106.0674617140573, 105.97904877379416, 105.89410862732089, 105.81627052583441, 105.74460133041966, 105.6829514312843, 105.6310433489243, 105.58358962700491, 105.5384157807153, 105.49096262816877, 105.43502770716532, 105.3703810253037, 105.29930191238462, 105.2224532017718, 105.14034631699612, 105.05618664095431, 104.97183128099138, 104.89298520483253, 104.82083856379442, 104.75748245498099, 104.69662226195578, 104.63954394654401, 104.57944622201076, 104.52219890187014, 104.46624853150402, 104.40715351414252, 104.34573235539884, 104.2815864475673, 104.22109138906777, 104.15792623866243, 104.09260848791979, 104.02654901768106, 103.95406428273213, 103.8781442496362, 103.80408838691343, 103.73194512241919, 103.66189890478842, 103.59146045659871, 103.53036365793118, 103.47338060127026, 103.42347674059901, 103.37652115617949, 103.32929114277545, 103.27564736935503, 103.2149605270576, 103.14694747658213, 103.07789792682294, 103.00776484096313, 102.93724524449613, 102.86461905029384, 102.79620969448044, 102.728590585643, 102.66058721527084, 102.59270549954343, 102.52228187611824, 102.45217834315213, 102.3804100812731, 102.31136253397186, 102.24658037141363, 102.18744758727635, 102.13432480752124, 102.08762851054911, 102.0410991528649, 101.99428853890737, 101.94176838286556, 101.8836225788497, 101.81925013663292, 101.75168052222841, 101.68161877457544, 101.61219291400948, 101.54271075376498, 101.47089880192128, 101.40352451109972, 101.33855480952643, 101.27641788626627, 101.21693741294064, 101.15493597211497, 101.09899080759917, 101.04357347504032, 100.99008442870374, 100.93405250091139, 100.87576463707809, 100.81313247865629, 100.74319690670784, 100.67822995101152, 100.61530724203082, 100.55403110858899, 100.49332184147318, 100.43299463781392, 100.37078649346643, 100.31029107166134, 100.24742893275887, 100.18504022309716, 100.12303156578349, 100.06132617024359, 100.0029254729235, 99.95242584189761, 99.90425291302562, 99.85203528134878, 99.796281758898, 99.73471777103745, 99.66721387400389, 99.59813339170957, 99.5314245404053, 99.46775509239842, 99.41129612571982, 99.35636314732912, 99.30640709304961, 99.25676593718589, 99.20178963726251, 99.1414850024273, 99.0770078387537, 99.01173296691897, 98.95000351293514, 98.88437108762619, 98.82095766775757, 98.75861255725586, 98.69893901880792, 98.64302014692063, 98.59105524906674, 98.5370151802528, 98.48526255252834, 98.43267458172721, 98.38206447309412, 98.33309626467118, 98.27837243181288, 98.21472985121595, 98.14758543160758, 98.07905317752368, 98.01012050963388, 97.94196618280799, 97.87808633665077, 97.81981557141965, 97.76471312657989, 97.7130125708061, 97.66494907386908, 97.61208375288282, 97.55356760871172, 97.49494684208949])
  })
})

describe('Test of the Moving Regressor behaviour with systematic noisy data from known artificial curves, first derivative, flanklength 12, with inflectionpoints', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_01 'Basic Pyramid'
   */
  test('Biased_FirstDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, pyramid, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 175) // Theoretical value: 174, error: 0.57%
    testCurveAverage(curveMetrics, 54.02202700135965) // Theoretical value: 54.31160053895574, error: -0.53%
    testCurvePeak(curveMetrics, 106.91744683014292) // Theoretical value: 108.33518183950437, error: -1.31%
    testCurvePeakPosition(curveMetrics, 0.5172413793103449) // Theoretical value: 0.5202312138728323, error: -0.57%
    testCurve(curveMetrics, [0.5418119553957013, 1.750393673948146, 2.978560375241967, 4.193516672154416, 5.385400493852092, 6.556541615848147, 7.736817827067405, 8.93810823086571, 10.164277254953392, 11.381912965252925, 12.578118007107186, 13.746405216429807, 14.91776792721543, 16.110317239480967, 17.33812985910229, 18.564321690901455, 19.771440916883417, 20.93856610234466, 22.101840934597845, 23.28199759157291, 24.51048593952338, 25.74660949029098, 26.966192281517035, 28.132809110707782, 29.286518314083516, 30.4566353706048, 31.685847721398424, 32.932096469967696, 34.16098356575097, 35.32720215910123, 36.47063906047395, 37.6305824000742, 38.85961181222814, 40.115881135002944, 41.35341174114323, 42.51954279027004, 43.65304495017624, 44.80367776766972, 46.032865471356175, 47.299346593929776, 48.54618781605877, 49.71259647095765, 50.836544392474465, 51.9775791690032, 53.20698164744282, 54.48345181741557, 55.73972855506664, 56.90644006909935, 58.02086541145563, 59.15256374553441, 60.3820488821932, 61.667971219912005, 62.93325064862242, 64.09996794981367, 65.20470018405305, 66.3269681866613, 67.55654315272331, 68.85255301498108, 70.12761317668415, 71.29428350911338, 72.3892150248132, 73.50228437777733, 74.73168812822634, 76.03724312774995, 77.32168638348512, 78.48813434279765, 79.57343319511708, 80.67711203814561, 81.90625763472377, 83.22207319333381, 84.51581313569554, 85.68198846285767, 86.75769314064019, 87.85163597835756, 89.08045189447826, 90.40608434869479, 91.70913106432242, 92.87507247023764, 93.94109735349832, 95.02537388980028, 96.25934686144899, 97.60055123402034, 98.94585054668791, 100.23560779784715, 101.55732924046467, 102.87729903614044, 104.21008096316511, 105.43359021501408, 106.38655589719232, 106.90618251230136, 106.91744683014292, 106.50839466672723, 105.8292804810705, 104.92250790416998, 103.78997687157757, 102.44750060982861, 101.01243537234058, 99.50162657352388, 98.06948704414813, 96.78054287497656, 95.55495038773842, 94.28577222136246, 92.88521458386751, 91.46355859931637, 90.14194052630393, 88.95875484995705, 87.78951570737544, 86.53541908077571, 85.14458547185896, 83.7333442535975, 82.41162148493407, 81.2187414162193, 80.03933077682615, 78.7850962707806, 77.40410998538547, 76.0033048683145, 74.68149645055408, 73.47885628756984, 72.28926900799252, 71.03488652940334, 69.66445880872487, 68.27393973094101, 66.95196118338501, 65.73910249165334, 64.53917139903157, 63.28453977326089, 61.92462171519958, 60.54454953795175, 59.22231274621021, 57.99887025059181, 56.78852203662993, 55.533639855941544, 54.18488707800873, 52.81520557979303, 51.49263126491644, 50.258514875238006, 49.03775227235704, 47.78258127805313, 46.44483156242029, 45.08586545420533, 43.76291276452761, 42.51829854338905, 41.287179512898206, 40.03174036789025, 38.704799886691944, 37.356641148533896, 36.03331044480453, 34.77815955477507, 33.53657363610711, 32.280690358965984, 30.96311061129336, 29.62587188373695, 28.30243121639964, 27.036387118912813, 25.78524636310516, 24.528499376250693, 23.222570023903728, 21.896271163815214, 20.57347550230952, 19.29446066394877, 18.034398298627792, 16.776825207545954, 15.484022413965448, 14.166836071944147, 12.844622000607217, 11.55283653173467, 10.2831019699874, 9.022177241945485, 7.737093253711521, 6.428923867470331, 5.109384816118393, 3.8131471266981976, 2.5434037402240506, 1.2860197554939532, 0.011442712664887722])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_02 'Parabola'
   */
  test('Biased_FirstDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, parabola, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 182) // Theoretical value: 182, error: 0%
    testCurveAverage(curveMetrics, 51.5887733257866) // Theoretical value: 51.55427781937261, error: 0.067%
    testCurvePeak(curveMetrics, 77.43335481573256) // Theoretical value: 77.29859695091184, error: 0.17%
    testCurvePeakPosition(curveMetrics, 0.5027624309392266) // Theoretical value: 0.5027624309392266, error: 0%
    testCurve(curveMetrics, [0.9308996716340765, 2.5947116716201375, 4.2186171400896, 5.838841061142999, 7.4794423408770285, 9.123962221937795, 10.736627808677834, 12.296194503769783, 13.814054847809535, 15.314979217213056, 16.834326732908412, 18.36374180320299, 19.867430996702474, 21.32745861720917, 22.73343429576839, 24.111292778415493, 25.505280386942367, 26.91899054565562, 28.319662084104394, 29.6784681666131, 30.971961240748286, 32.225739033534225, 33.495556966472364, 34.794694390856044, 36.08823495824457, 37.351820643819416, 38.53888957035123, 39.671487486919624, 40.81923003230682, 42.00447968230031, 43.19237100529058, 44.356369140762865, 45.43448486156942, 46.44744492999778, 47.47401175417637, 48.54868952576747, 49.629074242074275, 50.69248395267351, 51.6612398376426, 52.555512863188454, 53.46089558102816, 54.421317563609364, 55.39464578201019, 56.35658864389696, 57.215054664963745, 57.99137687053603, 58.776394657637184, 59.621796330579606, 60.489644643612536, 61.3463565202715, 62.09469992722439, 62.753696388171605, 63.41934970516158, 64.1494682124233, 64.91203192564525, 65.66267199073688, 66.3014662566766, 66.84412133532976, 67.39128165571032, 68.00610675765202, 68.66241087267696, 69.30650735888253, 69.83598312101421, 70.2630515124491, 70.69219013017516, 71.19177456432357, 71.74060427444513, 72.27723001550694, 72.69721985082106, 73.00939415341003, 73.32111601607382, 73.7056895497411, 74.1455422493905, 74.57483391722378, 74.88547705936455, 75.08376700159434, 75.27899067851091, 75.54867952543896, 75.87840906284474, 76.19962735383001, 76.40129663700553, 76.48697407611783, 76.56689789127265, 76.72193748459433, 76.94024376393293, 77.15253137916488, 77.24525097294112, 77.2192664677793, 77.1853220442016, 77.22549045762254, 77.33100650082967, 77.43335481573256, 77.41691701684394, 77.28016278506792, 77.13314919850893, 77.05827206777761, 77.04994181412795, 77.0411206500241, 76.91548942117305, 76.66901268126571, 76.41047693519205, 76.22050343553542, 76.09744716756225, 75.97642700491072, 75.74165826542443, 75.38646501442906, 75.01741933814658, 74.71221357646095, 74.47354973496451, 74.23926403588256, 73.89539528873769, 73.4324745920554, 72.95422958907248, 72.53385292200127, 72.17864491928066, 71.83011790818483, 71.37698939347688, 70.80666241447649, 70.22011987213732, 69.68437279197983, 69.2123931574498, 68.74876344988904, 68.18615136757299, 67.50855208747512, 66.81495445079983, 66.16377329612865, 65.57387212108733, 64.99421670154331, 64.32187965312609, 63.53801678984034, 62.738489174653736, 61.97175656465521, 61.26354935963586, 60.56690081523554, 59.784510847310216, 58.894398120587724, 57.9897872300446, 57.10737115578601, 56.28005311042344, 55.46555083534528, 54.57243995068319, 53.578695105306, 52.56926297055443, 51.57220758490783, 50.62498866959899, 49.69182020276938, 48.68785997174868, 47.59265332573483, 46.475436376959266, 45.363494688145636, 44.295543794459235, 43.24290281563398, 42.129082758387, 40.93280420061825, 39.709692871728265, 38.48750656943389, 37.29914090432686, 36.12648111433603, 34.90501528000081, 33.61226884494948, 32.2829297546549, 30.945772427905865, 29.63557385955042, 28.340344794424, 27.010505741494626, 25.619482678376613, 24.185499898293102, 22.734142648298985, 21.2988374956347, 19.880082969247155, 18.43987405409655, 16.948847511252097, 15.410826089121088, 13.843488947711535, 12.283978968065924, 10.73979115228542, 9.183575128912707, 7.586383923239225, 5.933975541170128, 4.248097188179827, 2.568323350165713, 0.9105938647318794])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_03 'dromedaryLeft'
   */
  test('Biased_FirstDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryLeft, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 187) // Theoretical value: 187, error: 0%
    testCurveAverage(curveMetrics, 49.96268435572213) // Theoretical value: 49.91674021692051, error: 0.092%
    testCurvePeak(curveMetrics, 73.98883649110643) // Theoretical value: 73.85240674945928, error: 0.18%
    testCurvePeakPosition(curveMetrics, 0.3709677419354839) // Theoretical value: 0.3763440860215054, error: -1.43%
    testCurve(curveMetrics, [1.5674554948747375, 3.6582987170333894, 5.671028347419924, 7.62848250981766, 9.571744239533981, 11.529207834579605, 13.481532247906962, 15.385545158898603, 17.219323243641217, 18.99571549539989, 20.748107026843478, 22.513213432474224, 24.28447407714885, 26.018864216927057, 27.693151265866152, 29.296018595419213, 30.8578736455372, 32.43487380566593, 34.023299141990066, 35.58914864534358, 37.102377957584075, 38.53032076397139, 39.90210647147304, 41.28576965197129, 42.69044714495036, 44.08550056369896, 45.4362399115406, 46.69162982043116, 47.8727182800645, 49.068288034302995, 50.29192947323283, 51.51551494104193, 52.704731995868414, 53.787111172674884, 54.783605020707675, 55.793240175646574, 56.83595794696385, 57.88575691705875, 58.908526456498755, 59.81695506902784, 60.62999001531608, 61.45379111250293, 62.317510695395974, 63.19028922477549, 64.045191591634, 64.78062388564227, 65.41221685468447, 66.05112988111472, 66.73393797444115, 67.4322723255091, 68.11965184788454, 68.6828933747882, 69.1344913864527, 69.58929471427992, 70.09030414867382, 70.6125397841206, 71.12934794065723, 71.51953127395997, 71.79181586386957, 72.06394603884637, 72.38250252677868, 72.72868440090191, 73.0721748325794, 73.28849110402922, 73.38231863518656, 73.47278183583234, 73.60867726829213, 73.77850340174919, 73.94652185958154, 73.98883649110643, 73.90572369185989, 73.81737880910673, 73.77076642459306, 73.76190872433791, 73.75364291546528, 73.62227309907654, 73.36364418596919, 73.09845378438246, 72.8694499300783, 72.68004630971126, 72.4937342569013, 72.18881562668247, 71.75631281708868, 71.31604098774207, 70.90468974482117, 70.53368771207275, 70.1682143886481, 69.6897096230368, 69.08532599906275, 68.47022439107866, 67.87623908474366, 67.32202208471158, 66.77615447615418, 66.12420299450125, 65.35030939815316, 64.55921613579397, 63.78282938607529, 63.04501140506258, 62.31796528974351, 61.492382948892256, 60.550947724078384, 59.58544953009782, 58.62783944101743, 57.70624297745616, 56.79740717309893, 55.79841113196383, 54.690077635016834, 53.548940783083125, 52.41273482462478, 51.2902160180127, 50.139542998788244, 48.89628673255896, 47.55017626512705, 46.14026361963337, 44.604834108902395, 43.140984725457486, 41.87827480343182, 40.852295340995404, 40.119283456599305, 39.806071985863326, 39.99037288932222, 40.629349020252775, 41.59566602239887, 42.77301805735075, 44.07779584095039, 45.451924085985155, 46.684874778659406, 47.80986588392368, 48.84029527144527, 49.733502723480015, 50.50858132159981, 51.23723190416787, 51.948418628833046, 52.62368840940228, 53.2405466110383, 53.741726203322905, 54.13920582827128, 54.50515884028939, 54.85104362573867, 55.17105791984578, 55.44221803938446, 55.59899917748004, 55.644771334597685, 55.65018965576343, 55.632890251876724, 55.59355744975669, 55.51436847041104, 55.32479608863992, 55.02153381158246, 54.666945757499285, 54.286229913231885, 53.88638945096443, 53.45211364206776, 52.917047883434535, 52.266739654931214, 51.55707200010454, 50.81265195147843, 50.051948070157664, 49.26229572664579, 48.38366132756789, 47.391778896675106, 46.327161080904546, 45.220868894258246, 44.091454863869274, 42.939510083314076, 41.71238128547108, 40.37956325514887, 38.96232138204479, 37.48778060998768, 35.99046542650984, 34.471594924888734, 32.897252992818665, 31.228565001617994, 29.464952633989355, 27.628426956581734, 25.762852734691762, 23.88551782522171, 21.966886699221902, 19.966929574488972, 17.857567096111268, 15.658241243896555, 13.423999295641124, 11.180503666969571, 8.901414104510366, 6.539015599743038, 4.058506222436051, 1.4877135422000265])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_04 'dromedaryRight'
   */
  test('Biased_FirstDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryRight, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 186) // Theoretical value: 186, error: 0%
    testCurveAverage(curveMetrics, 50.30090060196975) // Theoretical value: 50.25793804487598, error: 0.085%
    testCurvePeak(curveMetrics, 71.89437350994253) // Theoretical value: 71.76586818655701, error: 0.18%
    testCurvePeakPosition(curveMetrics, 0.6324324324324324) // Theoretical value: 0.6270270270270271, error: 0.86%
    testCurve(curveMetrics, [2.3805588854274387, 5.048983838141018, 7.628541886465616, 10.086461193347473, 12.458917187603982, 14.7951971411794, 17.117419700320248, 19.401606674811244, 21.59535125354114, 23.68149290799957, 25.685227783659887, 27.643657292142922, 29.59423761740099, 31.519527621137854, 33.37140721514934, 35.127657970792136, 36.78724183145849, 38.38410736964807, 39.96526398193705, 41.524611226550356, 43.02685989755889, 44.44609892845966, 45.756377822197976, 46.984722254382795, 48.1960712655223, 49.390158669134934, 50.54193841366076, 51.62370192590921, 52.587460241938295, 53.45695426467714, 54.30255004873984, 55.133177121885964, 55.931544799679536, 56.669483445803806, 57.28717058632769, 57.79811014534509, 58.28155789782221, 58.74831595702947, 59.191116071610594, 59.582911073632374, 59.855229373650715, 60.01383979401507, 60.13504976164731, 60.23856807520966, 60.32276521246738, 60.36514633241157, 60.29117611487844, 60.09946157149219, 59.86065081262524, 59.60159073089017, 59.32557719487204, 59.01610790505238, 58.59631177295515, 58.05681617577933, 57.46008096116156, 56.8383606878527, 56.2006463189655, 55.53584803170157, 54.770594136657316, 53.885565925309486, 52.916589240916466, 51.87608323355184, 50.768809256731885, 49.58406516775416, 48.30631625859796, 46.93782884556386, 45.53025452868801, 44.23115016979681, 43.2128860119233, 42.56482649807158, 42.271361531768406, 42.35071201801375, 42.86261087784952, 43.776529070901525, 44.98685894086246, 46.354027383427315, 47.75686320529852, 49.101714963606604, 50.368420813700595, 51.571980773849525, 52.741635871740705, 53.851053971993124, 54.84737085778982, 55.754593508991704, 56.673805839606665, 57.626421584916244, 58.586787296822486, 59.52254094849443, 60.34386878780383, 61.0679883544086, 61.801700447882226, 62.574494245822876, 63.35816062427583, 64.12591714691536, 64.77483739957366, 65.31832338397717, 65.86811050512102, 66.46000860850775, 67.06839966023902, 67.66770950175935, 68.14438341366389, 68.50841837026069, 68.87495537018488, 69.2848416372557, 69.71674340205223, 70.14446697927156, 70.44783908544825, 70.63330730486395, 70.81768574174302, 71.04499447634382, 71.30012608366205, 71.55357124595298, 71.68288759913099, 71.69062130822532, 71.69472663195917, 71.73929314127561, 71.81698844464243, 71.89437350994253, 71.84968561240822, 71.68114583338613, 71.50727591635695, 71.36923174521033, 71.26697910159879, 71.16735504491086, 70.94898302989556, 70.60571132463757, 70.25585616976265, 69.93546182262202, 69.65256193221165, 69.3744336909416, 68.98254127422945, 68.46669007281972, 67.9417486681804, 67.4389325026994, 66.97363787747933, 66.51576953091138, 65.95044927924246, 65.26411509186418, 64.56260799345353, 63.877217405790816, 63.22863419496818, 62.590108342843806, 61.8515314199508, 60.99705692786648, 60.120584982448364, 59.25390513913149, 58.422142805382066, 57.60242552720169, 56.68999610971454, 55.66795736991338, 54.615981188567076, 53.5697025490536, 52.554428148077506, 51.55167249564636, 50.46570257722195, 49.278446995059, 48.050733945015594, 46.82329633523739, 45.62113991553835, 44.431214662688035, 43.16971785757295, 41.81963995525402, 40.42161676787458, 39.011654481737594, 37.620479452438616, 36.241428825399225, 34.80948739599927, 33.296050848619416, 31.7284163278278, 30.134765146597488, 28.553056952255304, 26.98305455781815, 25.37726670499063, 23.704475296670296, 21.96842616643778, 20.19223490977231, 18.421836028972223, 16.66231767978843, 14.881007045079969, 13.043594927863467, 11.1325571013831, 9.173590552702706, 7.210928778468201, 5.263642642274988, 3.310361184605995, 1.3038724428083128])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_05 'Camel'
   */
  test('Biased_FirstDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, camel, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 191) // Theoretical value: 191, error: 0%
    testCurveAverage(curveMetrics, 49.18518621077125) // Theoretical value: 49.100925882880986, error: 0.17%
    testCurvePeak(curveMetrics, 79.75564978869674) // Theoretical value: 79.57060560829436, error: 0.23%
    testCurvePeakPosition(curveMetrics, 0.24210526315789474) // Theoretical value: 0.23684210526315788, error: 2.22%
    testCurve(curveMetrics, [2.6440320345390003, 6.036495034073075, 9.412612318627719, 12.683240370305558, 15.805272383096476, 18.81456462291753, 21.768584553142567, 24.710972132846795, 27.60351959931066, 30.385665204726198, 33.0363285445427, 35.57320501871032, 38.05147047841273, 40.52049054069598, 42.96115140519684, 45.31210939789394, 47.548057086038604, 49.65362274022307, 51.673566485880684, 53.68214418987806, 55.66076528531801, 57.574804086815604, 59.38525682301268, 61.04983017697419, 62.606775288591614, 64.14115361271253, 65.66018036975325, 67.12680824308738, 68.50707392959427, 69.73397629229326, 70.83673495173568, 71.9123918416361, 72.97219797959167, 73.99693161328983, 74.946784153386, 75.73974740420785, 76.39193462627065, 77.00869304541415, 77.6105190804171, 78.18501934761295, 78.69678038820211, 79.0524149313037, 79.2588103904197, 79.41916165448218, 79.56221199851022, 79.68433363388138, 79.75564978869674, 79.67406723801554, 79.43846479981512, 79.14483538348374, 78.83056992467795, 78.4990428246506, 78.12717884950587, 77.60946335468444, 76.93520176023549, 76.19115094146294, 75.41888149682069, 74.630511712708, 73.80886779856772, 72.85516336303839, 71.74847150358214, 70.5548936141235, 69.32442001452505, 68.07819054191796, 66.8044804369346, 65.41675013440214, 63.8760253934872, 62.238762889411134, 60.54770787084226, 58.83593727415939, 57.103881426063026, 55.27749699469567, 53.31317517969177, 51.23305942139882, 49.08102462812849, 46.90202361886472, 44.70608690872737, 42.44237824543305, 40.05177560914669, 37.53792154033053, 34.92544235693629, 32.28201938073212, 29.62746787072831, 26.921490009652388, 24.11092372646206, 21.15240556997395, 18.065449848684807, 14.931243110107914, 11.744218499071621, 8.386206141890511, 4.727429021278624, 0.8046307640208852, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.24850501237642675, 3.9930934852050086, 7.62003394432935, 11.03487064240818, 14.217672409062914, 17.210892814960346, 20.07433333788225, 22.867199753283217, 25.65248097598277, 28.39146745054319, 31.023374898006068, 33.52595302431945, 35.918647033046, 38.24990351121252, 40.56859310173169, 42.85655628865206, 45.05840658525554, 47.14493568225518, 49.10474978101789, 50.97880954272435, 52.83602127045867, 54.66113169137628, 56.422769043764845, 58.08353998089848, 59.60341195986351, 61.01489353114232, 62.40151929771935, 63.767589587440824, 65.08200050831498, 66.31279102097486, 67.39478057436698, 68.35336627499154, 69.28116712913484, 70.18805356343347, 71.05801954024834, 71.85510464537143, 72.50158973177895, 73.0107914289037, 73.48190986188223, 73.93049693576452, 74.34980123814154, 74.70831584065053, 74.91800956890198, 74.98338814942994, 74.99798609445514, 74.98846898488858, 74.95474792309578, 74.87179934671818, 74.6447492399612, 74.26907025541462, 73.830515708153, 73.3634137726638, 72.87428507691051, 72.34534377408873, 71.68287746338942, 70.87082599122638, 69.98015700433868, 69.05458598628786, 68.10952371491157, 67.1314006924836, 66.03346879563998, 64.78704136264383, 63.453202630282846, 62.068572721824154, 60.66378336706035, 59.23083327282285, 57.696609015345246, 56.02228684313957, 54.2403403748545, 52.39349293282345, 50.51911753390584, 48.62389832477891, 46.647511065315086, 44.54501383681924, 42.324773107049225, 40.0166922364715, 37.67968335027081, 35.32856866464732, 32.9184945994499, 30.401391885180374, 27.74908349184426, 24.989266208862773, 22.187908979373447, 19.374965208532558, 16.51624364698955, 13.546861317475646, 10.424887703312606, 7.194599473030166, 3.9336043907388785, 0.6768431672868473])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_06 'Alps'
   */
  test('Biased_FirstDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, alps, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 187) // Theoretical value: 187, error: 0%
    testCurveAverage(curveMetrics, 50.02638115815545) // Theoretical value: 49.984083689549834, error: 0.085%
    testCurvePeak(curveMetrics, 87.3710465152139) // Theoretical value: 87.16761571865061, error: 0.23%
    testCurvePeakPosition(curveMetrics, 0.5053763440860215) // Theoretical value: 0.5053763440860215, error: 0%
    testCurve(curveMetrics, [0.10637495163164523, 2.3329134935630513, 4.4809225301639195, 6.52881851139405, 8.504469264204165, 10.452134258657658, 12.391395988927925, 14.297417317924197, 16.12903788722413, 17.868517446967914, 19.539260403093326, 21.175877415830005, 22.803412894023808, 24.407554172961333, 25.947036028021685, 27.40914116305281, 28.79021926416195, 30.122965299944653, 31.44113959402411, 32.74000579667085, 33.98937526292907, 35.16743832118331, 36.25477883264442, 37.27893542678375, 38.28948016623573, 39.28196571915124, 40.238212913950946, 41.13527133259841, 41.935696427924015, 42.65980215704589, 43.36258672558889, 44.051788032510686, 44.710439037246395, 45.31777455564635, 45.82656875384815, 46.248886346564404, 46.6478520515132, 47.03083078047416, 47.392081465174954, 47.71053776737938, 47.93106231747692, 48.05832770616337, 48.15460658986244, 48.23359225100318, 48.29422159135595, 48.299833573081415, 48.19273313379446, 47.977520248994836, 47.69075801019541, 47.32167508151703, 46.84957533620759, 46.42691778418614, 46.110057605998925, 45.97456894684363, 46.147144342325205, 46.75843218620547, 47.814084129141904, 49.228457917051756, 50.879545630805595, 52.73440482100723, 54.76002049458262, 56.83912619295674, 58.79942700679238, 60.66917102591872, 62.39302739105852, 63.976786347972, 65.51519020953117, 67.062105832978, 68.59476442079142, 70.06376738963486, 71.38354387646102, 72.57620435378485, 73.76435545371592, 74.97347772022094, 76.18228981431227, 77.34011571867269, 78.3394163044878, 79.19571307453363, 80.04571128065072, 80.91929913837731, 81.80262292351233, 82.64524052832155, 83.32251205818275, 83.846297269568, 84.3606566034694, 84.89957640326686, 85.45480034389529, 85.97731299059035, 86.3321362407469, 86.52824372716222, 86.70781524738051, 86.91246959266634, 87.13688555208692, 87.33708175949288, 87.3710465152139, 87.2425110235629, 87.08983089266435, 86.95959934968525, 86.8534266980028, 86.72941348884308, 86.44252832392795, 85.99136460725711, 85.50643768000856, 85.03991707698555, 84.6003116453844, 84.14897317872627, 83.54080281622893, 82.76880125888674, 81.95360806266244, 81.15234592680046, 80.37747709965093, 79.59492417631819, 78.66588251466746, 77.57741585719279, 76.43516914244202, 75.29763203180755, 74.18414000472632, 73.06377688729697, 71.81397857164757, 70.41322715219201, 68.94920241625496, 67.47440160933056, 66.01860922087647, 64.55770183177415, 62.9894532276879, 61.27399884032758, 59.45174541406615, 57.56065501073704, 55.595040200445425, 53.55331621894456, 51.44221751103419, 49.3306441767283, 47.31920935183311, 45.54826219160549, 44.14748879030802, 43.144791156977476, 42.49537700164751, 42.1517972121123, 42.11565100905722, 42.336279028614925, 42.663017233094166, 42.993446674537054, 43.267823181945225, 43.45874704509312, 43.56045882613243, 43.58974937048024, 43.56656752809858, 43.48854124440412, 43.32282561797727, 43.06570707896672, 42.76369023811795, 42.43606492393815, 42.09180617636038, 41.7161498706388, 41.261036500571336, 40.71350933086785, 40.11433413132393, 39.48315486239909, 38.83468361454608, 38.16028653445136, 37.416284365665746, 36.582884185196974, 35.68565031306437, 34.748792821390765, 33.791441993855756, 32.81314780365949, 31.778596928881996, 30.661509483504148, 29.471154803596164, 28.22829675039239, 26.963318238057923, 25.68329887801613, 24.360125885931154, 22.96202956030021, 21.481785393478447, 19.93608679514921, 18.36153051052628, 16.773074653263507, 15.154757152395064, 13.47194882940687, 11.691840458151148, 9.841113312674906, 7.964423181051416, 6.081292532725627, 4.1713462649668145, 2.1917707782413345, 0.1101920646074177])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_07 'ArtificialStroke'
   */
  test('Biased_FirstDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, artificialStroke, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 176) // Theoretical value: 176, error: 0%
    testCurveAverage(curveMetrics, 53.74777521687993) // Theoretical value: 53.717078581905405, error: 0.057%
    testCurvePeak(curveMetrics, 90.91436267978364) // Theoretical value: 90.61841383116625, error: 0.33%
    testCurvePeakPosition(curveMetrics, 0.52) // Theoretical value: 0.5257142857142857, error: -1.09%
    testCurve(curveMetrics, [0.7563593278477523, 2.7367304072142886, 4.649378342230182, 6.514812690759376, 8.373650586913735, 10.253973881312877, 12.139145557358264, 13.988016409647555, 15.77799008659902, 17.51855920808549, 19.237175091503595, 20.978380127649796, 22.733987040618334, 24.462532435209454, 26.139151548976237, 27.75089587399397, 29.328904819359177, 30.92546366991465, 32.5474397485827, 34.156336189551816, 35.71813276975361, 37.204133503041845, 38.64030308670473, 40.09541246147427, 41.58788923014074, 43.0752203657721, 44.52950777815546, 45.89329980137602, 47.192085360278284, 48.50798599012598, 49.8705268827959, 51.23606885210166, 52.57544810317168, 53.814463766802604, 54.976468508348525, 56.153539634346, 57.38885722066404, 58.632363159882686, 59.85744127392945, 60.97092346799765, 61.997363540991856, 63.03574313342608, 64.14049422904868, 65.26173629296379, 66.37016047862842, 67.3574235170821, 68.24888948984146, 69.14957112056496, 70.12258657358794, 71.12412516001103, 72.11215321346555, 72.97382745189535, 73.73121388954908, 74.49547061105538, 75.3367550083892, 76.21806311470046, 77.08519118045464, 77.82169271146984, 78.44603405495096, 79.07490756805944, 79.7843296776143, 80.54414079157863, 81.28929007114124, 81.90066973201822, 82.39271730896871, 82.88650451145216, 83.4643094904865, 84.10128054358904, 84.7239435671678, 85.21014646514459, 85.57080039690675, 85.93049771923506, 86.37663042846481, 86.88893325507911, 87.38897991361459, 87.75034610361195, 87.98079016098562, 88.20736185979138, 88.52243818760019, 88.90902495264521, 89.2856908201336, 89.52258058999925, 89.62407105646002, 89.71885614613821, 89.90777026198086, 90.16709505504373, 90.44971299113988, 90.6247947799186, 90.70323098135373, 90.77489657472836, 90.84852526991615, 90.91436267978364, 90.88144891892142, 90.5888519448415, 89.99304359788948, 89.2013588356811, 88.33358679583866, 87.41771359558003, 86.43767860540558, 85.33192023872283, 84.0868410344081, 82.8345240363415, 81.63134546391584, 80.55282265728442, 79.53292967570228, 78.45012758890608, 77.2460276997896, 76.02399477659038, 74.88435359221018, 73.8605529124123, 72.84860283318977, 71.76717247817646, 70.57150954082971, 69.3584664826837, 68.2187438932115, 67.18659131356807, 66.16587575332963, 65.08432916427128, 63.89733366673036, 62.69328203842423, 61.5534625990509, 60.51279655687159, 59.48324689491815, 58.401512733267765, 57.22368025202894, 56.02844431573743, 54.888416157591195, 53.8386578923332, 52.80014021861325, 51.71819881166891, 50.54958996115897, 49.36346406339507, 48.22324283602555, 47.16444232545962, 46.116966501811305, 45.034825536477825, 43.87587724140269, 42.698714035613705, 41.558147177946466, 40.49000178829331, 39.433560153073245, 38.35116885275821, 37.20165571190836, 36.03385684016328, 34.892984832300414, 33.81614965342965, 32.75076284886305, 31.66809170571409, 30.527182042404604, 29.36861113598087, 28.227383758262874, 27.14109245246695, 26.067032475372912, 24.983723627575927, 23.85161005272232, 22.70235150808898, 21.561502792705255, 20.465393076975317, 19.38303598396294, 18.299157304690254, 17.17820253668461, 16.038169303497853, 14.89780037693248, 13.790621017166984, 12.701366452904551, 11.616002936013615, 10.50540516953157, 9.373057957329536, 8.234089478407128, 7.118356691592226, 6.02128365127669, 4.933354435352982, 3.8265014567255093, 2.697040071089134, 1.5562619085513347, 0.4326819398470718])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_08 'cleanSimulatorDrive'
   */
  test('Biased_FirstDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 182) // Theoretical value: 182, error: 0%
    testCurveAverage(curveMetrics, 51.5887733257866) // Theoretical value: 51.55427781937261, error: 0.067%
    testCurvePeak(curveMetrics, 77.43335481573256) // Theoretical value: 77.29859695091184, error: 0.17%
    testCurvePeakPosition(curveMetrics, 0.5027624309392266) // Theoretical value: 0.5027624309392266, error: 0%
    testCurve(curveMetrics, [0.9308996716340765, 2.5947116716201375, 4.2186171400896, 5.838841061142999, 7.4794423408770285, 9.123962221937795, 10.736627808677834, 12.296194503769783, 13.814054847809535, 15.314979217213056, 16.834326732908412, 18.36374180320299, 19.867430996702474, 21.32745861720917, 22.73343429576839, 24.111292778415493, 25.505280386942367, 26.91899054565562, 28.319662084104394, 29.6784681666131, 30.971961240748286, 32.225739033534225, 33.495556966472364, 34.794694390856044, 36.08823495824457, 37.351820643819416, 38.53888957035123, 39.671487486919624, 40.81923003230682, 42.00447968230031, 43.19237100529058, 44.356369140762865, 45.43448486156942, 46.44744492999778, 47.47401175417637, 48.54868952576747, 49.629074242074275, 50.69248395267351, 51.6612398376426, 52.555512863188454, 53.46089558102816, 54.421317563609364, 55.39464578201019, 56.35658864389696, 57.215054664963745, 57.99137687053603, 58.776394657637184, 59.621796330579606, 60.489644643612536, 61.3463565202715, 62.09469992722439, 62.753696388171605, 63.41934970516158, 64.1494682124233, 64.91203192564525, 65.66267199073688, 66.3014662566766, 66.84412133532976, 67.39128165571032, 68.00610675765202, 68.66241087267696, 69.30650735888253, 69.83598312101421, 70.2630515124491, 70.69219013017516, 71.19177456432357, 71.74060427444513, 72.27723001550694, 72.69721985082106, 73.00939415341003, 73.32111601607382, 73.7056895497411, 74.1455422493905, 74.57483391722378, 74.88547705936455, 75.08376700159434, 75.27899067851091, 75.54867952543896, 75.87840906284474, 76.19962735383001, 76.40129663700553, 76.48697407611783, 76.56689789127265, 76.72193748459433, 76.94024376393293, 77.15253137916488, 77.24525097294112, 77.2192664677793, 77.1853220442016, 77.22549045762254, 77.33100650082967, 77.43335481573256, 77.41691701684394, 77.28016278506792, 77.13314919850893, 77.05827206777761, 77.04994181412795, 77.0411206500241, 76.91548942117305, 76.66901268126571, 76.41047693519205, 76.22050343553542, 76.09744716756225, 75.97642700491072, 75.74165826542443, 75.38646501442906, 75.01741933814658, 74.71221357646095, 74.47354973496451, 74.23926403588256, 73.89539528873769, 73.4324745920554, 72.95422958907248, 72.53385292200127, 72.17864491928066, 71.83011790818483, 71.37698939347688, 70.80666241447649, 70.22011987213732, 69.68437279197983, 69.2123931574498, 68.74876344988904, 68.18615136757299, 67.50855208747512, 66.81495445079983, 66.16377329612865, 65.57387212108733, 64.99421670154331, 64.32187965312609, 63.53801678984034, 62.738489174653736, 61.97175656465521, 61.26354935963586, 60.56690081523554, 59.784510847310216, 58.894398120587724, 57.9897872300446, 57.10737115578601, 56.28005311042344, 55.46555083534528, 54.57243995068319, 53.578695105306, 52.56926297055443, 51.57220758490783, 50.62498866959899, 49.69182020276938, 48.68785997174868, 47.59265332573483, 46.475436376959266, 45.363494688145636, 44.295543794459235, 43.24290281563398, 42.129082758387, 40.93280420061825, 39.709692871728265, 38.48750656943389, 37.29914090432686, 36.12648111433603, 34.90501528000081, 33.61226884494948, 32.2829297546549, 30.945772427905865, 29.63557385955042, 28.340344794424, 27.010505741494626, 25.619482678376613, 24.185499898293102, 22.734142648298985, 21.2988374956347, 19.880082969247155, 18.43987405409655, 16.948847511252097, 15.410826089121088, 13.843488947711535, 12.283978968065924, 10.73979115228542, 9.183575128912707, 7.586383923239225, 5.933975541170128, 4.248097188179827, 2.568323350165713, 0.9105938647318794])
  })
})

describe('Test of the Moving Regressor behaviour with systematic noisy data from known artificial curves, second derivative, flanklength 12, with inflectionpoints', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_01 'Basic Pyramid'
   */
  test('Biased_SecondDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, pyramid, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 184) // Theoretical value: 174, error: 5.75%
    testCurveAverage(curveMetrics, 53.23369455227439) // Theoretical value: 54.31160053895574, error: -1.98%
    testCurvePeak(curveMetrics, 105.33948439362801) // Theoretical value: 108.33518183950437, error: -2.77%
    testCurvePeakPosition(curveMetrics, 0.5300546448087432) // Theoretical value: 0.5202312138728323, error: 1.89%
    testCurve(curveMetrics, [81.96793201261247, 98.14311063766583, 51.74509481137397, 0, 0, 0, 0, 0, 0, 0, 0, 2.1140684104118397, 4.466964690377502, 6.201512927533834, 6.794980789233075, 6.886652283894047, 7.50266724993564, 9.278273137719088, 11.6388387418589, 13.36631296295757, 13.950228087441486, 14.038676948287753, 14.661257690265074, 16.447146889297784, 18.81199841039661, 20.534056644095248, 21.107504465591628, 21.190922012767235, 21.81912299760861, 23.616195687647814, 25.987194850187574, 27.70474393526389, 28.26680990097418, 28.343387451066235, 28.976263124154535, 30.78541948118456, 33.16442802649787, 34.87837487377346, 35.42814440183184, 35.49607305051644, 36.13267765177655, 37.95481795335835, 40.343698000776875, 42.054949695114466, 42.591508136191706, 42.648978974591344, 43.28836707930723, 45.12439149169617, 47.52500475020169, 49.23446811722767, 49.756900925268624, 49.80210531014852, 50.4433313982861, 52.294140100898375, 54.708348271326436, 56.41693011736565, 56.924322767659945, 56.95545205685712, 57.59757059830021, 59.4640637745338, 61.89372857010028, 63.60692936686143, 64.09918564787338, 64.11518164943578, 64.75788822278764, 66.64144429408165, 69.08868305477911, 70.80734758209343, 71.28330219231265, 71.28189365453244, 71.92239097495671, 73.82290872561045, 76.28852744678444, 78.0086918159122, 78.46729447343257, 78.44659994219785, 79.08328612878212, 81.00161310504161, 83.48749480172643, 85.21010181084984, 85.6505587725787, 85.60894125919161, 86.242393787797, 88.17952952391055, 90.68767135879848, 92.40839877301421, 92.82896431457358, 92.76386162836967, 93.39335112883926, 95.34968400297777, 97.88115997778745, 99.59090945639636, 99.84372833926167, 99.69154546273444, 100.2356257655202, 101.90744659125829, 104.07793116531022, 105.33948439362801, 105.03759466619539, 104.0301599160095, 103.64155914812648, 104.14473259065035, 105.14728580361876, 105.14245774796106, 103.67123686130782, 101.38147431490391, 99.78181977690964, 99.33460558952126, 99.51171502858232, 98.77949764090833, 96.69104973706652, 94.0562976946757, 92.18384584748746, 91.68496352924201, 91.79782598116448, 91.0755928347096, 88.97578327598266, 86.3169844867557, 84.42404432852234, 83.93231914402398, 84.06757694940728, 83.36585001782737, 81.26526775678583, 78.58593696206613, 76.67283374670112, 76.18298022044637, 76.3385298217265, 75.65616384433432, 73.55559054854751, 70.85743002996671, 68.92488711407957, 68.434323560844, 68.60815034669054, 67.94416645614129, 65.844607047316, 63.12958028072914, 61.17860569923152, 60.68634916552803, 60.876438524522854, 60.22985785405122, 58.13231725325135, 55.40238771113882, 53.43398948289317, 52.939057028871005, 53.14339436901228, 52.5132380504323, 50.418721167215566, 47.675852323691394, 45.69103847589624, 45.192447146997765, 45.40901787155829, 44.79430704922362, 42.703818791358955, 39.94997411913006, 37.94975268834704, 37.44651952938091, 37.673309027555405, 37.073064837116604, 34.987610123414925, 32.22475309744936, 30.21013212157078, 29.701274177212536, 29.93626783667485, 29.34951141312527, 27.27009516321617, 24.50018925860943, 22.472176775958822, 21.956711090617624, 22.197894299139538, 21.62364677802298, 19.551273911041623, 16.776282602718627, 14.735886672230176, 14.212830277366487, 14.458188359949586, 13.895470881635926, 11.831146360424947, 9.05303310246309, 7.001261684796482, 6.46963160766996, 6.7171500556842325, 6.164983883170903, 4.109712614372374, 1.3304407382042949])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_02 'Parabola'
   */
  test('Biased_SecondDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, parabola, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 189) // Theoretical value: 182, error: 3.85%
    testCurveAverage(curveMetrics, 51.29495461927481) // Theoretical value: 51.55427781937261, error: -0.50%
    testCurvePeak(curveMetrics, 99.98126161727589) // Theoretical value: 77.29859695091184, error: 29.34%
    testCurvePeakPosition(curveMetrics, 0.005319148936170213) // Theoretical value: 0.5027624309392266, error: -98.94%
    testCurve(curveMetrics, [83.8078300601014, 99.98126161727589, 53.83666591477081, 0, 0, 0, 0, 0, 0, 0, 2.601849667527283, 7.649736607452113, 10.419145027173938, 12.547874676606398, 13.490843437767102, 13.935494146870651, 14.912213546318819, 17.005987087995102, 19.669314158718997, 21.6841452951912, 22.47419859777544, 22.79957098271759, 23.673495547645235, 25.668389590266415, 28.22573422704393, 30.12485205700598, 30.791082624985336, 30.99499596951986, 31.75453794732448, 33.649309502009984, 36.10137734561557, 37.88516141234739, 38.42789520880112, 38.50789042295961, 39.15081984582862, 40.946101180443534, 43.295716044340104, 44.967058902388565, 45.38761808632386, 45.34350273636314, 45.87705361727652, 47.57290722924857, 49.82178587600187, 51.3822251919087, 51.680548104251784, 51.51073558913646, 51.933307131274944, 53.529711279741036, 55.67939621334318, 57.1185274958601, 57.292525801566406, 56.993661602467974, 57.30208654516867, 58.7977008968076, 60.84890088311615, 62.162777904190406, 62.2122330272441, 61.783368308913026, 61.97712013516496, 63.37320465420814, 65.32900412211097, 66.53131264183484, 66.45679439904465, 65.8974622929303, 65.9760159552803, 67.27325052941386, 69.13567903400326, 70.23348371393078, 70.03534342074236, 69.34467060119923, 69.30678057687487, 70.50477182874737, 72.27460520701395, 73.26903453148105, 72.9477098894586, 72.12499257469094, 71.96950175068649, 73.06777168600637, 74.74561081983651, 75.63770850479027, 75.1937236000416, 74.23842754846618, 73.96426722161947, 74.96225323510278, 76.54852405195457, 77.33924905098681, 76.78397207155021, 75.69761730905448, 75.30557786196002, 76.19980939581635, 77.69508459616927, 78.38897350633647, 77.7357073938379, 76.51849815930157, 76.00873396803648, 76.7982271479731, 78.20074503645127, 78.79949463892196, 78.04543472542441, 76.69976713831295, 76.07205674665954, 76.7592613682971, 78.06876748674931, 78.56776817275, 77.70113256269447, 76.22831736624832, 75.48121043632648, 76.06443555030204, 77.28019827363273, 77.67586459920639, 76.68968158792049, 75.08828915219615, 74.22089718785571, 74.69892648919898, 75.81913280856175, 76.11209174863876, 75.00737284379767, 73.27778569155238, 72.28954660578485, 72.66134191088254, 73.68544193599148, 73.87623503250266, 72.65407876192911, 70.7968499357975, 69.6872900765748, 69.951728270679, 70.87899650052508, 70.96807986231376, 69.6296717834898, 67.64552480722642, 66.41425894538352, 66.57013201985946, 67.39966738376245, 67.3874116838464, 65.93402439122016, 63.82385312941403, 62.47058443192689, 62.51659961375604, 63.247325591743476, 63.134016053686544, 61.567008997262676, 59.331878028617304, 57.84735134879611, 57.780491591599066, 58.4096157548671, 58.19417551674107, 56.514098635506755, 54.154782845797, 52.53652057819017, 52.36561030111276, 52.89413332585621, 52.57935784390563, 50.790414497013984, 48.31079125683891, 46.56790307294665, 46.29931679728185, 46.72669057127839, 46.313149295560855, 44.41696723709073, 41.81746313312757, 39.95040089708015, 39.57279693429976, 39.895846065898176, 39.38253668923013, 37.379653779194534, 34.66102515856725, 32.66855217870605, 32.17303360796141, 32.390918916273286, 31.778106001920964, 29.670725562448684, 26.836099793542026, 24.718646371179176, 24.103612066983118, 24.215220839661328, 23.502651236193326, 21.292552008964435, 18.343590170792854, 16.101217534416552, 15.354502764515871, 15.354776303492352, 14.540439869230852, 12.228179593375112, 9.165864962604775, 6.79836776892329, 5.91381728991731, 5.800131213384198, 4.884021900750614, 2.468527433394629])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_03 'dromedaryLeft'
   */
  test('Biased_SecondDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryLeft, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 194) // Theoretical value: 187, error: 3.74%
    testCurveAverage(curveMetrics, 49.67010908484113) // Theoretical value: 49.91674021692051, error: -0.49%
    testCurvePeak(curveMetrics, 101.26662593042776) // Theoretical value: 73.85240674945928, error: 37.12%
    testCurvePeakPosition(curveMetrics, 0.0051813471502590676) // Theoretical value: 0.3763440860215054, error: -98.62%
    testCurve(curveMetrics, [85.08153172343516, 101.26662593042776, 55.27132443730243, 0, 0, 0, 0, 0, 0, 0, 6.078193728210654, 11.433507525111866, 14.508634239408797, 16.922402477776107, 18.165651612405767, 18.884330913529034, 20.14279709574184, 22.48731922290635, 25.39409437960174, 27.63093232824509, 28.64160075268522, 29.17141703539188, 30.261357926832886, 32.44062664611532, 35.173128966230855, 37.23507759533721, 38.0159154036912, 38.35557418092703, 39.27716529509717, 41.295275372893904, 43.86087208877797, 45.746143799879036, 46.33852302924936, 46.48563320119182, 47.22115134778579, 49.07500588281223, 51.472922761965506, 53.17995995419079, 53.58255501082818, 53.534379054007765, 54.075918131098824, 55.76507123039519, 57.99772251219682, 59.517186855707415, 59.72998506038128, 59.48512354981929, 59.84286147646279, 61.36573107403382, 63.43434261849042, 64.7569352489099, 64.77977582444834, 64.33706692481066, 64.51377287455998, 65.8706214793081, 67.7780452534081, 68.91898366563652, 68.75330122697963, 68.11303475447146, 68.10870665641204, 69.30083378048363, 71.05018896649682, 72.02369675602684, 71.67040372729129, 70.83189312938609, 70.64492063227404, 71.67079785439068, 73.26249145326638, 74.06991447740356, 73.54573800102916, 72.51127103130258, 72.14274808160431, 72.99647267893211, 74.42831712160265, 75.07921740338207, 74.41728496552383, 73.18914470958222, 72.6416108879544, 73.3248113544031, 74.60062196215335, 75.09667310138586, 74.28374230469178, 72.86432153982712, 72.13490084265925, 72.64843592848497, 73.76441674814728, 74.09187924484112, 73.09680670081538, 71.48856898911349, 70.57528834760994, 70.91654230168517, 71.86859634723119, 72.02667653355222, 70.84935329221548, 69.04999215665252, 67.95190403141154, 68.1192856543175, 68.90665366194061, 68.89626453191005, 67.53837624586872, 65.54865908895941, 64.26238586111111, 64.25370369059611, 64.87491044997093, 64.69646683738326, 63.159582258508436, 60.98041630025514, 59.49193213127407, 59.31438214800914, 59.76819614230007, 59.42273550444089, 57.7094833924482, 55.34153298823528, 53.65252491130638, 53.31874613880787, 53.605089519171386, 53.09571845816435, 51.21038781200685, 48.70635750979867, 46.916319247156636, 46.60946644159504, 46.979247643163994, 46.62277775868724, 45.15140546806938, 43.19517086677286, 42.093351408472756, 42.788454229205364, 44.28079217393519, 45.134671043975956, 44.836040636545285, 44.06003947647686, 44.097662265647706, 45.772092719661664, 48.149803438606504, 49.72718765008759, 49.73967092430293, 49.18917039200966, 49.33143084207951, 50.820591458874034, 52.97782017889426, 54.2487401926956, 53.90443416512134, 52.983960455305066, 52.76992594418501, 53.89790890961651, 55.70684291325472, 56.620077454688456, 55.96641327081446, 54.67227365035217, 54.10633922412501, 54.87944665864834, 56.35011613455871, 56.93957003289513, 56.020043825973396, 54.36859852482126, 53.45655518802654, 53.88716281456122, 55.02364837924576, 55.29061564591203, 54.06241483759721, 52.05862438037713, 50.77764105421177, 50.85953913392038, 51.64683052037373, 51.568475423493005, 49.992031378386365, 47.62572516990031, 45.95822470217519, 45.72214809674344, 46.157133136207264, 45.733789970348965, 43.811568815594086, 41.09151886258151, 39.05091760332037, 38.48577081603676, 38.56963873239863, 37.80221307357219, 35.51115905120673, 32.435231893783616, 30.03267439239868, 29.068778967442306, 28.796154871029753, 27.68100555633872, 25.002487324019626, 21.565596808901144, 18.837607831380033, 17.479555789433494, 16.853489472523613, 15.402193312528006, 12.37106069324215, 8.581943987957569, 5.510157753945345, 3.7785572292780314, 2.792089870185686, 1.0012863382033519])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_04 'dromedaryRight'
   */
  test('Biased_SecondDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryRight, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 191) // Theoretical value: 186, error: 2.69%
    testCurveAverage(curveMetrics, 50.44088201444821) // Theoretical value: 50.25793804487598, error: 0.36%
    testCurvePeak(curveMetrics, 103.18592142963321) // Theoretical value: 71.76586818655701, error: 43.78%
    testCurvePeakPosition(curveMetrics, 0.005263157894736842) // Theoretical value: 0.6270270270270271, error: -99.16%
    testCurve(curveMetrics, [86.98573644201102, 103.18592142963321, 57.39984897191051, 0, 0, 0, 0, 0, 0, 2.5532420911028466, 10.874046701119639, 16.57298183227109, 19.98067896938071, 22.704664585875, 24.211801472199152, 25.170908280148325, 26.687330134276692, 29.207838466151024, 32.27156763640202, 34.64530063842406, 35.71236982579875, 36.2993731504839, 37.48052483633238, 39.65738374335616, 42.36685419872889, 44.39556993112023, 45.02517889261341, 45.239023305127525, 46.048693646574236, 47.88443084346051, 50.247448109617274, 51.91810808218439, 52.18124018391029, 52.01604071526807, 52.431286421698765, 53.920561745908, 55.93686909049613, 57.21379707175603, 57.109586961396595, 56.563480796261516, 56.60372459829665, 57.73893999329389, 59.41033211411521, 60.30992091076173, 59.87908135177166, 58.95662739131356, 58.643250626619825, 59.42162063677049, 60.74927203757381, 61.325589221904856, 60.631399526798866, 59.3495865854795, 58.69010872302626, 59.120136900418046, 60.11385877120583, 60.37163990273446, 59.38607028193512, 57.75072477384, 56.730815002491205, 56.807532177166706, 57.45733457682175, 57.36603965973957, 56.02735317011906, 54.02767232986136, 52.62132782811657, 52.38044701423732, 52.69871871286615, 52.26987734263732, 50.59165861516447, 48.40283344916668, 46.844084539367266, 46.76401551409876, 47.31984026328702, 47.26985165961966, 46.30210677608057, 44.937287503354035, 44.37391863390054, 45.47201048434426, 47.27703592012039, 48.48271510665567, 48.67272738007769, 48.337899424265196, 48.73863563775532, 50.52793326737059, 52.935273752308674, 54.58611868851704, 54.840971036564454, 54.58536298868937, 54.97384793945192, 56.632247240373864, 58.8952820289447, 60.3702180301374, 60.43451025304231, 59.98114997587879, 60.18838812605531, 61.67913994284518, 63.778056101539384, 65.05998471721476, 64.93561731391506, 64.2856700181069, 64.31300659577221, 65.63920968358948, 67.57915491171629, 68.69261924479154, 68.38043625347215, 67.53308117810978, 67.37883571431755, 68.53958525296694, 70.3212078183665, 71.267714901572, 70.77525427771933, 69.73108817654354, 69.39479963354057, 70.3828690530509, 72.00591234994452, 72.7859887533812, 72.13285707877094, 70.89114707127972, 70.37310041349075, 71.18807894396315, 72.65060953412457, 73.27478785347103, 72.47937399109323, 71.0480112617433, 70.35151994306396, 71.00087625914608, 72.30579559708549, 72.77402557877056, 71.81833681505915, 70.19900243328767, 69.31999772008099, 69.7981730708349, 70.94183495095838, 71.24030160016265, 70.10217305592995, 68.29196275517025, 67.22888160571586, 67.53373307296042, 68.51257762765478, 68.641869966716, 67.32258667700953, 65.32213291571868, 64.07409791496323, 64.20396688408353, 65.01709555585938, 64.97805887023493, 63.479375551902685, 61.28958081068849, 59.845800037717446, 59.79707178727747, 60.44159633808469, 60.2335215966238, 58.55633405806169, 56.17785994002584, 54.53151595764181, 54.32288462604284, 54.80125022261998, 54.42884555921872, 52.57915579474694, 50.01541659449612, 48.17625412324239, 47.81057353622267, 48.11951250913982, 47.582190858590614, 45.56050778513149, 42.8125984820858, 40.78250966616988, 40.23766289333644, 40.37700992618247, 39.675519496610555, 37.48441420721674, 34.555679927520444, 32.33398493245444, 31.59793955598626, 31.56576228589844, 30.699002587652185, 28.33259394942587, 25.221740403788704, 22.806525780539317, 21.862407543220797, 21.65186911882716, 20.617969169943787, 18.063456085106868, 14.770539954479059, 12.187683260216568, 11.041776376405881, 10.655027622561066, 9.4595156363167, 6.730815485213211, 3.2627539117906577, 0.5196443027978837])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_05 'Camel'
   */
  test('Biased_SecondDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, camel, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 195) // Theoretical value: 191, error: 2.09%
    testCurveAverage(curveMetrics, 49.237017807924225) // Theoretical value: 49.100925882880986, error: 0.28%
    testCurvePeak(curveMetrics, 105.64996537980838) // Theoretical value: 79.57060560829436, error: 32.78%
    testCurvePeakPosition(curveMetrics, 0.005154639175257732) // Theoretical value: 0.23684210526315788, error: -97.82%
    testCurve(curveMetrics, [89.381382551354, 105.64996537980838, 60.145066815842746, 0, 0, 0, 0, 0, 0, 8.881111555534773, 17.764399657681842, 24.06858090760498, 28.07287752735347, 31.3262562938901, 33.37801406362979, 34.872768395287984, 36.83958493450046, 39.87748755617887, 43.44550207568555, 46.27266193546651, 47.82983558624105, 48.869623121269335, 50.462757156762926, 53.08056578583044, 56.21713867031924, 58.637966256452984, 59.651078518848344, 60.2276088400016, 61.44479648150162, 63.632350521361076, 66.33069381731652, 68.31187295573777, 68.80642261515635, 68.90783983802181, 69.65321263242582, 71.40670094706864, 73.66880757662224, 75.14987169857768, 75.17566504908385, 74.78932830749625, 75.02492640263745, 76.33585102834705, 78.16145396378958, 79.16546062583923, 78.78705272221967, 77.92529294479654, 77.69827773491477, 78.56344578597935, 79.95819212366888, 80.56121191402889, 79.85271665531249, 78.53571549050015, 77.86972430305417, 78.28816710162118, 79.26013739775244, 79.45331930184038, 78.36687124139135, 76.6021554260123, 75.47858789493128, 75.45711196561875, 75.99203672469514, 75.74184850346904, 74.20643386759279, 71.98124123786775, 70.36975321575376, 69.94812550217671, 70.04502243834801, 69.35974954588008, 67.33938714040458, 64.65652375552247, 62.55917991538558, 61.70129971213963, 61.35438497485153, 60.229465100158365, 57.71429238946028, 54.5747349405971, 52.03731246312773, 50.6857749233171, 49.8980861990999, 48.3701119991748, 45.41791377931029, 41.83839598791738, 38.868213181129235, 37.04301748968247, 35.830379249114344, 33.9150899393944, 30.540933299078652, 26.522147398695644, 23.066343438859874, 20.769065677164733, 19.100709517678347, 16.766048212594836, 13.115521412534568, 8.914885121118237, 5.362229407590537, 3.4105937056528086, 2.280406302504577, 0.552652584981218, 0, 0, 0, 0, 0, 0, 1.1864419576986736, 2.111393185765722, 3.8310660616067183, 7.471958382626798, 11.869966955866303, 15.510702831508887, 17.751628853202057, 19.354833474292178, 21.534682910044538, 24.957662180464663, 29.033831610786546, 32.285307138886225, 34.08198259030934, 35.23770996128557, 37.05020908604151, 40.051707708633714, 43.68871685750399, 46.50295105936815, 47.74833082420086, 48.437009254569844, 49.8406397923097, 52.409328703217895, 55.60150042196499, 57.98287032157384, 58.68511133525412, 58.902190806238906, 59.83355781718098, 61.97050239449062, 64.72529943498463, 66.6414941276777, 66.87966312633529, 66.61600273646977, 67.04618207926289, 68.74393173153561, 71.0609205903089, 72.48219907057614, 72.25874158643884, 71.51596528916487, 71.47514651444288, 72.72325545586017, 74.60162940518063, 75.56617627074944, 74.96888684474855, 73.7580388366104, 73.27659186835477, 74.07892248972297, 75.53267632330915, 76.09637871669408, 75.17221372932576, 73.5085700504119, 72.58777266871311, 72.94859131982066, 73.97810893306924, 74.1261155498563, 72.79665528212107, 70.68627713545098, 69.29538090372834, 69.22693018106872, 69.81344194151984, 69.51909311982661, 67.74337119875035, 65.1748844343199, 63.29603903985704, 62.826908639001985, 62.97400741571745, 62.244996780273226, 59.99691555590058, 56.97424241977994, 54.61983063228962, 53.69731104246505, 53.39910226771441, 52.230580873233805, 49.489165330700516, 46.011012647449945, 43.23129954534877, 41.81358180037461, 41.07330627092065, 39.47887624520643, 36.28967869111081, 32.36142962271257, 29.145484259393264, 27.24954414867835, 26.067893572087797, 24.077023686124697, 20.46404971025223, 16.106736210366, 12.40155233633163, 10.038207745365503, 8.416146626295546, 6.035126872636034, 2.0043408301379015])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_06 'Alps'
   */
  test('Biased_SecondDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, alps, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 191) // Theoretical value: 187, error: 2.14%
    testCurveAverage(curveMetrics, 50.5167977506972) // Theoretical value: 49.984083689549834, error: 1.07%
    testCurvePeak(curveMetrics, 101.7174102380498) // Theoretical value: 87.16761571865061, error: 16.69%
    testCurvePeakPosition(curveMetrics, 0.005263157894736842) // Theoretical value: 0.5053763440860215, error: -98.96%
    testCurve(curveMetrics, [85.53104927984542, 101.7174102380498, 55.75782230780269, 0, 0, 0, 0, 0, 0, 0, 6.795329451846049, 12.118922622718454, 15.152072387407689, 17.521151398172673, 18.64660245381069, 19.257638494960748, 20.4296896603306, 22.62035775700572, 25.361143102855802, 27.439352950170683, 28.195945936192086, 28.496607077239386, 29.361597027701652, 31.265406689926273, 33.71120369765049, 35.49785091592722, 35.92512072185922, 35.91213926154877, 36.452875577437595, 38.068544880366105, 40.222615247503285, 41.69794084764335, 41.81972275851552, 41.49186546674585, 41.72277905017586, 43.04801715461541, 44.91215968754315, 46.059399863348695, 45.876303530283046, 45.2328529664928, 45.1634664200619, 46.1883500927744, 47.763420610555016, 48.600111676700735, 48.141452434325586, 47.18261168064916, 46.8168009343925, 47.54227171496215, 48.82895296253954, 49.388997389735685, 48.70359984586156, 47.4567228912121, 46.81045758078477, 47.35642562515861, 48.47438746641653, 48.966312562235345, 48.613723925017396, 47.62482753088226, 47.29815722682989, 48.57957312642668, 50.54811955236151, 51.90538996261791, 52.519004971124616, 52.57623020566758, 53.292515655752084, 55.55916634733098, 58.45066431789849, 60.585858934624596, 61.46708017138541, 61.91704993471731, 62.99544379031669, 65.23726580131463, 68.03416162622955, 70.07976130819605, 70.64160639593203, 70.76450770186638, 71.5615028203348, 73.49171891652965, 75.97513991983091, 77.66035300563284, 77.87465243931337, 77.63563154615672, 78.06056705835204, 79.67220203999794, 81.8411386730366, 83.16360610574435, 83.03386886328867, 82.43639587730178, 82.51015667803632, 83.80751140983517, 85.67086739820176, 86.67597295309999, 86.23491756185476, 85.28771224404824, 85.03212058298121, 86.0093017400561, 87.56461495373551, 88.27872665869947, 87.59263682532786, 86.30009063528068, 85.72017020697767, 86.3749972451457, 87.62887076700588, 88.04830099702266, 87.09187821802064, 85.45720646645175, 84.54598324829381, 84.87561150371562, 85.8207438341272, 85.9199347444567, 84.63138024843757, 82.66068829295388, 81.41477872639405, 81.41902053495255, 82.04777012552364, 81.82753684867329, 80.20864378421273, 77.89422391056875, 76.28501906495308, 75.98656676701646, 76.29539267672222, 75.75817997789478, 73.81326920202916, 71.16095107626896, 69.1886647196581, 68.59962120172032, 68.5935879872588, 67.74492476283251, 65.44640331649906, 62.45674470292055, 60.13650954892984, 59.20868889209333, 58.93956347233036, 57.79941769203014, 55.241152449349165, 52.17750986575251, 49.89390538152845, 49.22602875873475, 49.35462231186885, 48.76962394425549, 46.87459258491635, 44.6528659037802, 43.35531560385435, 43.747168687657634, 44.925195678053946, 45.389766798434884, 44.41497974708521, 42.90822748133107, 42.22061407045996, 42.9760122555527, 44.45276080404968, 45.057791818041416, 44.13726019673789, 42.49273351992905, 41.58508054518237, 42.057670703531144, 43.25903733210482, 43.59469793438094, 42.42496516704425, 40.487384783315505, 39.27467756814467, 39.45129692257319, 40.360952004031375, 40.416517376267436, 38.963614156658956, 36.72550643377268, 35.18959747138959, 35.09862396421626, 35.715621031923746, 35.48296857646329, 33.742029685056714, 31.20667294656594, 29.357746483874656, 28.999362580779938, 29.318431857435883, 28.796460775735994, 26.767176218132512, 23.935152699526082, 21.77805917940264, 21.098702091342755, 21.11857966580427, 20.307198798241462, 17.97053236267048, 14.842126523694839, 12.394668887838273, 11.37867845627002, 11.099644400494132, 10.000820812746895, 7.346307542146396, 3.921671221259141, 1.2054148524466384])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_07 'ArtificialStroke'
   */
  test('Biased_SecondDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, artificialStroke, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 183) // Theoretical value: 176, error: 3.98%
    testCurveAverage(curveMetrics, 53.34871413655285) // Theoretical value: 53.717078581905405, error: -0.69%
    testCurvePeak(curveMetrics, 100.81384824071608) // Theoretical value: 90.61841383116625, error: 11.25%
    testCurvePeakPosition(curveMetrics, 0.005494505494505495) // Theoretical value: 0.5257142857142857, error: -98.95%
    testCurve(curveMetrics, [84.63209090020038, 100.81384824071608, 54.7705035608257, 0, 0, 0, 0, 0, 0, 0, 4.990773229021732, 10.275911485044706, 13.284102590592328, 15.636507157314202, 16.8340597299915, 17.51165421905284, 18.721276909939743, 21.043361864296692, 23.932939799846025, 26.15613357809715, 27.17965540226516, 27.719727028523494, 28.810215310190266, 31.01661592830971, 33.781778047799136, 35.87699081308041, 36.725246513642894, 37.126137620666235, 38.097439050621034, 40.19184768955261, 42.83916407879524, 44.805248075538834, 45.51237521686577, 45.771684114357875, 46.621624935793115, 48.60426380418221, 51.13590239157863, 52.97379406100288, 53.540335606186325, 53.65592235191738, 54.37369599734341, 56.24316029492635, 58.65965134780896, 60.36986489002741, 60.79480756243778, 60.7642818316119, 61.34235688946757, 63.09819440827393, 65.4013268506767, 66.9784660824061, 67.26132181727306, 67.08296721332643, 67.52645956621514, 69.16803097291604, 71.35945849063815, 72.79406244458963, 72.93404165553524, 72.60608313289802, 72.91752483348151, 74.4446685646468, 76.52649999555378, 77.82750417815497, 77.8254268927358, 77.34776592664178, 77.52723662926236, 78.94161658068589, 80.91718289679321, 82.09768278305538, 81.95387052635847, 81.32546424346472, 81.37154181356958, 82.67276278896985, 84.54305089011127, 85.60584451551075, 85.3209725751067, 84.541202838799, 84.45276088554438, 85.64047238962154, 87.40633945243019, 88.35324166864028, 87.92786052733044, 86.99602477786219, 86.7717218163159, 87.84514542514815, 89.5069353268673, 90.34060283830429, 89.78656873125493, 88.70451145215388, 88.34532253939328, 89.30458325056742, 90.86345621912292, 91.59005423910607, 90.93298475960434, 89.667597369601, 89.14545139688731, 89.84355366373786, 91.13674182852769, 91.59243070256267, 90.65014230026554, 88.92928849889624, 87.90286710644102, 88.01996853526782, 88.74367569664047, 88.58477416341982, 87.00971450004833, 84.70154008586987, 83.09960507476823, 82.795614180695, 83.13692275177242, 82.6139914507677, 80.70012620153044, 78.20730426347389, 76.47555305146172, 76.14766419873757, 76.47002884586313, 75.95976664909017, 74.04027236032093, 71.5281976799888, 69.7789597249545, 69.45337846383188, 69.79387400321912, 69.3007364393198, 67.38098767205368, 64.85220663109367, 63.08645123503556, 62.76594072816824, 63.12338934407836, 62.64695654448132, 60.72807682761351, 58.18435924417285, 56.40284401003901, 56.084894125526255, 56.45736183845934, 55.99642169509254, 54.07878368312888, 51.52124482687743, 49.72420921525413, 49.40443581815313, 49.79018548764764, 49.34389394953073, 47.4283641532341, 44.858697083564806, 43.04701029879045, 42.72456580816032, 43.121860285291774, 42.68937330297362, 40.77681823770854, 38.19671601430766, 36.37124726476481, 36.045284099978126, 36.452386229895296, 36.0328597500038, 34.12414593561924, 31.53530161917265, 29.696920113536887, 29.366590693783944, 29.78176332168456, 29.374353291155085, 27.470347247115413, 24.87445389818185, 23.02402884539345, 22.6884855896836, 23.10999156080019, 22.713853926906236, 20.81542217234909, 18.21417285136508, 16.35257346061663, 16.010968787793733, 16.437070947413105, 16.05136165772583, 14.159370731268124, 11.554458420508588, 9.682553877828889, 9.334040280264677, 9.763001553804957, 9.386876550280379, 7.50219294498552, 4.895310592403217, 3.013970104358136, 2.6577000970858426, 3.0877833946817024, 2.720398610751152, 0.8438887912615912])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_08 'cleanSimulatorDrive'
   */
  test('Biased_SecondDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 189) // Theoretical value: 182, error: 3.85%
    testCurveAverage(curveMetrics, 51.29495461927481) // Theoretical value: 51.55427781937261, error: -0.50%
    testCurvePeak(curveMetrics, 99.98126161727589) // Theoretical value: 77.29859695091184, error: 29.34%
    testCurvePeakPosition(curveMetrics, 0.005319148936170213) // Theoretical value: 0.5027624309392266, error: -98.94%
    testCurve(curveMetrics, [83.8078300601014, 99.98126161727589, 53.83666591477081, 0, 0, 0, 0, 0, 0, 0, 2.601849667527283, 7.649736607452113, 10.419145027173938, 12.547874676606398, 13.490843437767102, 13.935494146870651, 14.912213546318819, 17.005987087995102, 19.669314158718997, 21.6841452951912, 22.47419859777544, 22.79957098271759, 23.673495547645235, 25.668389590266415, 28.22573422704393, 30.12485205700598, 30.791082624985336, 30.99499596951986, 31.75453794732448, 33.649309502009984, 36.10137734561557, 37.88516141234739, 38.42789520880112, 38.50789042295961, 39.15081984582862, 40.946101180443534, 43.295716044340104, 44.967058902388565, 45.38761808632386, 45.34350273636314, 45.87705361727652, 47.57290722924857, 49.82178587600187, 51.3822251919087, 51.680548104251784, 51.51073558913646, 51.933307131274944, 53.529711279741036, 55.67939621334318, 57.1185274958601, 57.292525801566406, 56.993661602467974, 57.30208654516867, 58.7977008968076, 60.84890088311615, 62.162777904190406, 62.2122330272441, 61.783368308913026, 61.97712013516496, 63.37320465420814, 65.32900412211097, 66.53131264183484, 66.45679439904465, 65.8974622929303, 65.9760159552803, 67.27325052941386, 69.13567903400326, 70.23348371393078, 70.03534342074236, 69.34467060119923, 69.30678057687487, 70.50477182874737, 72.27460520701395, 73.26903453148105, 72.9477098894586, 72.12499257469094, 71.96950175068649, 73.06777168600637, 74.74561081983651, 75.63770850479027, 75.1937236000416, 74.23842754846618, 73.96426722161947, 74.96225323510278, 76.54852405195457, 77.33924905098681, 76.78397207155021, 75.69761730905448, 75.30557786196002, 76.19980939581635, 77.69508459616927, 78.38897350633647, 77.7357073938379, 76.51849815930157, 76.00873396803648, 76.7982271479731, 78.20074503645127, 78.79949463892196, 78.04543472542441, 76.69976713831295, 76.07205674665954, 76.7592613682971, 78.06876748674931, 78.56776817275, 77.70113256269447, 76.22831736624832, 75.48121043632648, 76.06443555030204, 77.28019827363273, 77.67586459920639, 76.68968158792049, 75.08828915219615, 74.22089718785571, 74.69892648919898, 75.81913280856175, 76.11209174863876, 75.00737284379767, 73.27778569155238, 72.28954660578485, 72.66134191088254, 73.68544193599148, 73.87623503250266, 72.65407876192911, 70.7968499357975, 69.6872900765748, 69.951728270679, 70.87899650052508, 70.96807986231376, 69.6296717834898, 67.64552480722642, 66.41425894538352, 66.57013201985946, 67.39966738376245, 67.3874116838464, 65.93402439122016, 63.82385312941403, 62.47058443192689, 62.51659961375604, 63.247325591743476, 63.134016053686544, 61.567008997262676, 59.331878028617304, 57.84735134879611, 57.780491591599066, 58.4096157548671, 58.19417551674107, 56.514098635506755, 54.154782845797, 52.53652057819017, 52.36561030111276, 52.89413332585621, 52.57935784390563, 50.790414497013984, 48.31079125683891, 46.56790307294665, 46.29931679728185, 46.72669057127839, 46.313149295560855, 44.41696723709073, 41.81746313312757, 39.95040089708015, 39.57279693429976, 39.895846065898176, 39.38253668923013, 37.379653779194534, 34.66102515856725, 32.66855217870605, 32.17303360796141, 32.390918916273286, 31.778106001920964, 29.670725562448684, 26.836099793542026, 24.718646371179176, 24.103612066983118, 24.215220839661328, 23.502651236193326, 21.292552008964435, 18.343590170792854, 16.101217534416552, 15.354502764515871, 15.354776303492352, 14.540439869230852, 12.228179593375112, 9.165864962604775, 6.79836776892329, 5.91381728991731, 5.800131213384198, 4.884021900750614, 2.468527433394629])
  })
})

describe('Test of the Moving Regressor behaviour with systematic noisy data from known artificial curves, first derivative of the second integral, flanklength 12, with inflectionpoints', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_01 'Basic Pyramid'
   */
  test('Biased_Partial_FirstDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, pyramid, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.98200470514111) // Theoretical value: 114.96748951405847, error: 0.013%
    testCurvePeak(curveMetrics, 132.09916935733776) // Theoretical value: 131.91492269472104, error: 0.14%
    testCurvePeakPosition(curveMetrics, 0.915) // Theoretical value: 0.92, error: -0.54%
    testCurve(curveMetrics, [97.85163521657809, 98.15226667305858, 98.40389449490769, 98.15586828296142, 97.64258460552936, 97.15904801221244, 96.9556449418729, 97.06650285044682, 97.2019445583022, 97.27384199298189, 97.24583723486514, 97.17175962985824, 97.18294843751437, 97.32844091924805, 97.46640408755658, 97.4898489091053, 97.3908603553369, 97.28911113992547, 97.32730777384705, 97.49956900137363, 97.66405423068184, 97.71308056637282, 97.63984049069947, 97.56417180220627, 97.62933151786112, 97.82858036015136, 98.01979535415877, 98.09440593582478, 98.046705196066, 97.99690421298263, 98.08902932443337, 98.31547091173886, 98.53362308869372, 98.63382050870428, 98.61142853034842, 98.58727869704278, 98.70636815761536, 98.96020498679374, 99.20550009213355, 99.33128633232137, 99.33400032324991, 99.33529078360094, 99.48135005182192, 99.76279120567564, 100.0354409945432, 100.18680121116839, 100.21443594544787, 100.24095081064527, 100.41397959287396, 100.7232283561097, 101.02343932246598, 101.20036718655189, 101.25271582437938, 101.30424360490082, 101.50424658473906, 101.84151122895287, 102.1694944024179, 102.37201471409527, 102.44887138131247, 102.52520082858999, 102.75218217110937, 103.11757315589698, 103.4735401390819, 103.70167375388486, 103.80284781767264, 103.90378885187795, 104.15777804153235, 104.55153016149282, 104.9357146946945, 105.18948651981279, 105.31481544300742, 105.44016615952059, 105.72116747236996, 106.14339568472184, 106.55599929783811, 106.83540479553864, 106.98468884407711, 107.13422900703989, 107.44223704949427, 107.89314271278859, 108.33436633941727, 108.63940259801535, 108.81244580807558, 108.98595871536065, 109.32097281996715, 109.8008765012026, 110.27092417529694, 110.60158369240162, 110.79816732111803, 110.99541612573537, 111.35741908068786, 111.86667388921711, 112.36838866669245, 112.72481084510099, 112.94489694014248, 113.16904178264673, 113.56058380849834, 114.10017078455436, 114.62932176646572, 115.01061653358983, 115.24857240315615, 115.48828308753131, 115.88988010985204, 116.43600879725537, 116.96641964105284, 117.33580715169876, 117.5513802433503, 117.7659734231478, 118.14000364979628, 118.6573287738519, 119.15765701516548, 119.49750697979078, 119.6794011424818, 119.86254482293924, 120.20625001562166, 120.69742043882468, 121.17226071958162, 121.48447897044665, 121.6358307745661, 121.78779479324211, 122.10241014455109, 122.56728035496621, 123.01655748780203, 123.3011932054091, 123.42223919013597, 123.54316785563307, 123.82870114085833, 124.26705020965309, 124.69054472544039, 124.94760015896942, 125.03856689231267, 125.12865226053893, 125.38510268344689, 125.7967058008883, 126.19419275526033, 126.42366703906843, 126.48478026566964, 126.54424800795854, 126.77161477231425, 127.15624712867304, 127.52750157726706, 127.72935936589437, 127.76083873957222, 127.78990873405864, 127.98818610511333, 128.34561936954518, 128.69041456732387, 128.86465131080735, 128.8667237249517, 128.865624546351, 129.03481613853833, 129.36483091559631, 129.68294781941674, 129.82959747644392, 129.80248892884782, 129.7714466827847, 129.91155227690692, 130.21392441079414, 130.5051387454111, 130.62420447915642, 130.56814075733968, 130.50738113785985, 130.61839993768703, 130.89290459600397, 131.1569913741512, 131.2484723189429, 131.16367921042652, 131.07342791157518, 131.15535912087412, 131.40177147122475, 131.63850570563974, 131.70240099580334, 131.58909041299992, 131.4695706151802, 131.52241107676298, 131.7405043290872, 131.94965965638906, 131.98596771922922, 131.8443581279085, 131.69579495237804, 131.71954407566767, 131.90909434024329, 132.09044733091648, 132.09916935733776, 131.92949982850394, 131.7521192594543, 131.74677691366867, 131.90756031787845, 132.06088713229602, 132.04202351004432, 131.84452656403454, 131.63857655190643, 131.6041408496155, 131.735929767254, 131.86099109739217, 131.81453361751366, 131.58942677831814, 131.3552016423115, 131.29166032332878, 131.3942141249811, 131.49075624005226])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_02 'Parabola'
   */
  test('Biased_Partial_FirstDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, parabola, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.9822256039023) // Theoretical value: 114.96748951405834, error: 0.013%
    testCurvePeak(curveMetrics, 131.9203435174725) // Theoretical value: 131.73268862148728, error: 0.14%
    testCurvePeakPosition(curveMetrics, 0.945) // Theoretical value: 0.945, error: 0%
    testCurve(curveMetrics, [97.84240620338468, 98.1498515733105, 98.40610311497461, 98.16450647004167, 97.6598233846896, 97.1852484416843, 96.99300876131606, 97.11751304818345, 97.26635917300445, 97.35430907611818, 97.34526046422245, 97.290616520805, 97.32400674779257, 97.49462328513489, 97.6557669877376, 97.70444296457401, 97.63328080294119, 97.55919791596075, 97.62764420418956, 97.832375867145, 98.02726968948936, 98.10785298081107, 98.06773430172997, 98.02537663709742, 98.12618713875833, 98.36261377215929, 98.58967433602389, 98.69977295127953, 98.68819453632395, 98.67483784477727, 98.80547797009666, 99.07131351657013, 99.3283083276656, 99.4654796705505, 99.47971792809125, 99.49260969626887, 99.65051530211888, 99.94345416069882, 100.22811771767334, 100.38994253476976, 100.42751436866942, 100.46397238172682, 100.64662392271413, 100.96437560370079, 101.27444487313952, 101.4585428415678, 101.51681570709063, 101.57418128599717, 101.77906281694263, 102.11957052356333, 102.45275991469555, 102.65674269238022, 102.73306008330671, 102.80863514555628, 103.0331590966522, 103.3941342697891, 103.74807197456224, 103.9694830855323, 104.06120661270793, 104.15231772415078, 104.39392528845552, 104.77320607731863, 105.14554239672972, 105.38196921107676, 105.48652595621344, 105.59056298824682, 105.84673403731642, 106.24204771968277, 106.63044539245541, 106.87950197322583, 106.99435096369, 107.10873776627041, 107.37693667529618, 107.78587485708505, 108.18797384813118, 108.44727121979615, 108.5698887461999, 108.6920679418609, 108.96977562289405, 109.389914644808, 109.80334040149036, 110.0704945165748, 110.19838130692776, 110.32582009570804, 110.61053983055211, 111.03943603225858, 111.46158676999084, 111.73422033575216, 111.8649183378301, 111.99522530708344, 112.28449429665699, 112.71965659861667, 113.1479265495414, 113.42374087153866, 113.55485403088929, 113.68562110229566, 113.97703270816548, 114.41600344691759, 114.84767048007114, 115.12431993505932, 115.25348063153388, 115.3824002059994, 115.67347054392725, 116.11373376067903, 116.54614553777898, 116.82132202959221, 116.94615306867334, 117.0708243228267, 117.35908733081712, 117.79809391899016, 118.22864933041006, 118.49993619956848, 118.618026593077, 118.73601241419873, 119.0189165356438, 119.45413197563222, 119.88036017232008, 120.1453616461525, 120.2543163134531, 120.36319795337167, 120.63821785837416, 121.06708808301269, 121.48649866256406, 121.74281886466068, 121.84026217253503, 121.93764074469335, 122.20225099897704, 122.622202393543, 123.03228118136539, 123.27752339286174, 123.36109846132459, 123.44459433953895, 123.6962689627348, 124.10470813541839, 124.50290273275134, 124.73466707725775, 124.80203382017767, 124.86928517481908, 125.10549684532603, 125.49981060485526, 125.8835776508883, 126.0994606952734, 126.14849407379383, 126.19715861429853, 126.41536531765493, 126.7928921549972, 127.15964376585706, 127.35717849745106, 127.38557382708521, 127.41307889458753, 127.6107111310591, 127.96878019993346, 128.31593523331424, 128.49276045872855, 128.49846732074442, 128.5024117198574, 128.67699947514208, 129.01300004482394, 129.33801142516842, 129.49181450015945, 129.47267539474268, 129.45059445062904, 129.5996732023641, 129.91094699167533, 130.2112086393036, 130.3395964520167, 130.29338091951138, 130.2428278778252, 130.363844642782, 130.64767707527128, 130.9205420649752, 131.0211297335474, 130.94558143364753, 130.86428543538008, 130.9547314059819, 131.20839419548312, 131.45119975314137, 131.52158913775912, 131.4145347460567, 131.30044653679107, 131.3577777072558, 131.5785076106764, 131.7885417516795, 131.82629297578217, 131.68557096012884, 131.53648107365427, 131.55811031689615, 131.7430817284586, 131.91766797159144, 131.9203435174725, 131.7433851323333, 131.55727761352142, 131.5406738620437, 131.6871218475132, 131.82378044302283, 131.78904662670618, 131.57369824332147, 131.34853682745526, 131.29121398756678, 131.39635218081605, 131.49243070004684])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_03 'dromedaryLeft'
   */
  test('Biased_Partial_FirstDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryLeft, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 115.06102504477498) // Theoretical value: 115.04642546197536, error: 0.013%
    testCurvePeak(curveMetrics, 131.76140217859572) // Theoretical value: 131.5812256760497, error: 0.14%
    testCurvePeakPosition(curveMetrics, 0.97) // Theoretical value: 0.965, error: 0.52%
    testCurve(curveMetrics, [97.83589957338057, 98.14789671301703, 98.40786742083611, 98.17069179396762, 97.67247231342805, 97.20404086056601, 97.01940659831827, 97.15294618345864, 97.3115682150679, 97.4104782342078, 97.41497052607878, 97.37364010716605, 97.42237830288572, 97.61017153369511, 97.78801141390198, 97.85436933836313, 97.80396967754196, 97.74942100663614, 97.83943216447818, 98.06728929128735, 98.28473753413797, 98.3882105589558, 98.3733089022382, 98.35528628890599, 98.48231026238923, 98.74631516144161, 98.99970836118284, 99.13632871582021, 99.15258646112409, 99.1667499061722, 99.32673461676887, 99.6229829308457, 99.90957705789576, 100.0755535299818, 100.1191589594684, 100.16134684499656, 100.35028052895127, 100.67499195415225, 100.99105898684016, 101.18254542113478, 101.24941881162559, 101.31541614807445, 101.52922905968856, 101.87886408587329, 102.2206480849852, 102.43381602108992, 102.5200622483244, 102.60567349802568, 102.84027097982559, 103.21120846944895, 103.57488795461234, 103.80585762433672, 103.90743623622883, 104.00850209762336, 104.25981200554317, 104.64840650098772, 105.03015849084754, 105.27508963337675, 105.38800136459389, 105.50045899909546, 105.76445029277525, 106.16707984080081, 106.56311648057935, 106.8182240600574, 106.93853171017274, 107.05838832036744, 107.3310663780889, 107.74383854061405, 108.15004232612296, 108.41155732659136, 108.53538095348921, 108.65886385885776, 108.93640376981742, 109.3552769286178, 109.76725850243427, 110.0315465294394, 110.15512372856873, 110.27846898852258, 110.55700401194724, 110.97819760070357, 111.39193766417876, 111.65534101186118, 111.77498824544696, 111.89458340498764, 112.1702684182005, 112.58967778057028, 113.00064893533853, 113.2594606292657, 113.37137104692333, 113.4833622355351, 113.7521579292811, 114.16576335914237, 114.57001643641814, 114.82038344997333, 114.92074425737503, 115.0212814137766, 115.27918241336566, 115.6829465741832, 116.07651694497753, 116.31463757519339, 116.39972244661132, 116.48498799445548, 116.72798666376067, 117.11783586114979, 117.49677099406489, 117.71883504310125, 117.7851672329713, 117.85114167576396, 118.07520903089534, 118.44702010258874, 118.80732798447087, 119.00952153759137, 119.05342822517107, 119.0960673775515, 119.29723346724491, 119.64690693602964, 119.98465019583867, 120.16240369101037, 120.1792416438406, 120.192156538321, 120.36476981017088, 120.68712396616893, 120.99527814040862, 121.1448223122568, 121.13432417978396, 121.1195060788621, 121.27244879517039, 121.58310435074995, 121.88856605845673, 122.04080011651817, 122.03921191712396, 122.03948355557355, 122.21497153259199, 122.55390599367595, 122.8868649467781, 123.06461887473787, 123.08708972486349, 123.10770423465684, 123.30360721186526, 123.66224950431884, 124.01506328346098, 124.20729042983658, 124.24110264241828, 124.27329323546536, 124.48042242138109, 124.85023825339306, 125.21422923486611, 125.41334977138507, 125.45068576477178, 125.48665940737409, 125.69711627271028, 126.0703278205512, 126.43718096176534, 126.63577156242931, 126.66924221582387, 126.7018431742151, 126.90810196110151, 127.27703577743075, 127.63817896679159, 127.82914850571711, 127.85172089610398, 127.87329959283389, 128.06746685357712, 128.42389587780826, 128.77059704241356, 128.94627007674612, 128.95058628102137, 128.95266240005017, 129.1267374531878, 129.46249770772434, 129.78683937765607, 129.93964691888021, 129.91846684264425, 129.89337979143258, 130.03941154840902, 130.3465029086815, 130.6412496564878, 130.76371138475528, 130.70952353444744, 130.64932125653698, 130.7592535423496, 131.02933926616183, 131.2866982868593, 131.3709381683378, 131.27535962496364, 131.17229525924594, 131.23788834366536, 131.46265152148894, 131.67512382436766, 131.71362193954712, 131.56958839341098, 131.41690223355138, 131.43027446107968, 131.6014907248247, 131.76140217859572, 131.74651294422776, 131.54621260404275, 131.33652848960617, 131.28929982338386, 131.3981866730907, 131.4973282450726])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_04 'dromedaryRight'
   */
  test('Biased_Partial_FirstDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryRight, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.90324348647066) // Theoretical value: 114.88855356614154, error: 0.013%
    testCurvePeak(curveMetrics, 131.83577539953507) // Theoretical value: 131.65610105847173, error: 0.14%
    testCurvePeakPosition(curveMetrics, 0.945) // Theoretical value: 0.955, error: -1.05%
    testCurve(curveMetrics, [97.82639369153888, 98.14531649600987, 98.41092801764627, 98.18047912550729, 97.69152617475204, 97.23251211088902, 97.05920193326979, 97.20603403536906, 97.37895065253839, 97.49363146411164, 97.51689973927115, 97.49438301778385, 97.56427853035923, 97.77482031841645, 97.97573837541864, 98.06523361484001, 98.04061523068486, 98.0108079966375, 98.1274746480188, 98.38269240569674, 98.62786436328862, 98.75783049490111, 98.77030037788244, 98.77934878068672, 98.93448818857496, 99.22635430795532, 99.5082306658004, 99.67074189021218, 99.7123214302836, 99.75177061679099, 99.93723222374638, 100.25784704383365, 100.57037740658026, 100.75774628454576, 100.82051587894327, 100.88207375737107, 101.08961770704452, 101.43161418858072, 101.76697069481948, 101.97141417775549, 102.0477039023153, 102.12320651407688, 102.34451656355843, 102.70004282944728, 103.04965383641459, 103.26358278577234, 103.34587303489448, 103.42761252352109, 103.65495923603314, 104.01655426414949, 104.37167168803242, 104.58754115367141, 104.66833332625346, 104.74890160800179, 104.97459429811371, 105.33470098390167, 105.6871804645935, 105.89796728257988, 105.97011764314809, 106.04226934338772, 106.25864319452799, 106.60900580845912, 106.94972846163967, 107.14776960929171, 107.20406945160974, 107.25917631253446, 107.45775268651825, 107.79033352548961, 108.11193823921138, 108.28738884448936, 108.31828626042712, 108.34382730107734, 108.51462774016287, 108.82090033719895, 109.11458454136762, 109.26752953262607, 109.27898883368252, 109.28958586313614, 109.45507790618038, 109.76592301586224, 110.07288459395038, 110.2422474872748, 110.27541971320846, 110.30926250798925, 110.50324255150215, 110.84518453085816, 111.17954824891754, 111.3750866673324, 111.43199749939826, 111.48779813250611, 111.70485872035763, 112.07039599910827, 112.42851699096073, 112.643800950603, 112.71817088832023, 112.79154182696543, 113.02730890177835, 113.41216491083264, 113.79017981507752, 114.02131713211216, 114.10907928850902, 114.19591594723768, 114.44635529926, 114.84712037943851, 115.24125652285728, 115.4844621467776, 115.58165193543988, 115.67793720545788, 115.93906809620083, 116.35186682496958, 116.75820056017841, 117.0097001457718, 117.1124037020634, 117.21431807897847, 117.48220329681872, 117.90314928566147, 118.31748814426805, 118.5735785103852, 118.67792773698918, 118.78157771659177, 119.05235240802537, 119.47737254426272, 119.895373276192, 120.15231050270637, 120.25457342459674, 120.35636135337043, 120.62615990766741, 121.05147308367799, 121.46903198980245, 121.7232622457824, 121.81975503728344, 121.91593094799438, 122.18089190974453, 122.6023530266593, 123.01511938913409, 123.26280752985963, 123.34971559422218, 123.43642193719701, 123.6924918092906, 124.10607410116688, 124.51010914685617, 124.7474554024155, 124.820983203196, 124.89438725632469, 125.13756175497824, 125.53921300234626, 125.9305265401257, 126.15372372876234, 126.21031527834919, 126.26660755952443, 126.49285978554241, 126.87846094975812, 127.25303784589244, 127.45820679675035, 127.49420175368262, 127.52914615215107, 127.73443103439055, 128.09986402870857, 128.45376006077055, 128.63719047758752, 128.649178484695, 128.6590332690854, 128.83947317442684, 129.18067668961467, 129.5099147612036, 129.66784628005965, 129.65227806180775, 129.63287871638394, 129.7844462559893, 130.0972575957685, 130.397779470078, 130.52646523635758, 130.47968529161375, 130.42735373628355, 130.54607876645062, 130.8262879289628, 131.09411375271435, 131.18969877645054, 131.10811255555763, 131.01935737006949, 131.10113304396285, 131.34441159499414, 131.57558353138657, 131.63415597801344, 131.51355390472762, 131.38471854534316, 131.4254351398337, 131.62746226140973, 131.81796965301572, 131.83577539953507, 131.67264406684532, 131.5005001608084, 131.49626339220953, 131.65284192875396, 131.7988728543301, 131.7721512619972, 131.5624663717341, 131.34347217002315, 131.29029235920413, 131.3971043907033, 131.4944551228301])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_05 'Camel'
   */
  test('Biased_Partial_FirstDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, camel, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.98160050262265) // Theoretical value: 114.96748951405844, error: 0.012%
    testCurvePeak(curveMetrics, 131.7149340369208) // Theoretical value: 131.52345475695174, error: 0.15%
    testCurvePeakPosition(curveMetrics, 0.97) // Theoretical value: 0.97, error: 0%
    testCurve(curveMetrics, [97.81336766971425, 98.14000743621456, 98.4126060680384, 98.19049500222333, 97.71132548209275, 97.2642034479482, 97.10559540578319, 97.2698705241066, 97.46170867669292, 97.59775522179206, 97.64540244343685, 97.64892394907851, 97.74859296201238, 97.99120986753292, 98.22556454271013, 98.34925589616769, 98.36269232418145, 98.370466292287, 98.52888856285573, 98.82833482724972, 99.11714086116581, 99.29162646553945, 99.35258269947954, 99.40922553073989, 99.61632911299522, 99.96284908709492, 100.29826554850665, 100.5143270349905, 100.61281531082028, 100.70834302844713, 100.95416381844899, 101.33769901033882, 101.71101561736785, 101.95893642594993, 102.08437242691271, 102.20828589292947, 102.48254735917259, 102.89379944893673, 103.29650763686335, 103.56640794942525, 103.70858001238295, 103.85024732221677, 104.14228387516198, 104.57078060480737, 104.99169899138505, 105.2738608808547, 105.42334766724075, 105.57311502371701, 105.87313090165746, 106.30977808021173, 106.73806431675719, 107.0230365146191, 107.17086620429396, 107.31926561036764, 107.6174863854144, 108.05255340659262, 108.47763100479094, 108.75646921771389, 108.89359699789986, 109.0313612660196, 109.31819290361852, 109.74129273369593, 110.15185761323221, 110.41492601936841, 110.53221682363717, 110.6486533550262, 110.91372084094337, 111.31472259395348, 111.70195975267559, 111.93960965851204, 112.0275559468959, 112.11316916329238, 112.34633806438052, 112.71492746821514, 113.06884000739447, 113.27126579812239, 113.31995580898713, 113.36409933258989, 113.55500186494336, 113.88027404826607, 114.1917832145737, 114.34921198470329, 114.34957439926211, 114.34333380135485, 114.48169201391643, 114.75317710681011, 115.01261283766044, 115.11577631034619, 115.05865074748101, 114.99329407495676, 115.06960189358887, 115.27655430332084, 115.47133200294161, 115.5067604510134, 115.3795951884927, 115.23641187074101, 115.23563223517066, 115.37088900024933, 115.48696192681037, 115.45320020935567, 115.26716298983473, 115.06959305776175, 115.03270944445849, 115.15283854286463, 115.2750270458449, 115.26697830094697, 115.12640237834148, 114.98811033277715, 115.02441727269957, 115.23015547452565, 115.42702252923779, 115.49501079272461, 115.43125283435901, 115.36000831990364, 115.46322701988515, 115.73270914935638, 115.99049173571714, 116.116003061347, 116.10686017985591, 116.09179378236753, 116.25067717967644, 116.5734430253688, 116.88410428327524, 117.0576752272085, 117.09245756423762, 117.12328576355486, 117.32762169363167, 117.6936694254597, 118.0478941924894, 118.25961770856168, 118.32810944481356, 118.39422225959994, 118.6337369430087, 119.03329047514848, 119.42322379526581, 119.66337911377724, 119.75551506271688, 119.84639174386058, 120.11059198252872, 120.53400938932748, 120.94968181770082, 121.20838978070697, 121.3145615516599, 121.42004583135117, 121.69862395266586, 122.13613755382312, 122.56605320282827, 122.83381541651525, 122.94465337542395, 123.0551256290961, 123.33831538105844, 123.78055483262636, 124.21457933926217, 124.48210275861908, 124.5883297707611, 124.69462443258584, 124.97287645933908, 125.41007616933246, 125.83692613626675, 126.09514079766853, 126.18783371648516, 126.28012905149737, 126.54352549885638, 126.96524465703507, 127.37415926874309, 127.61338088123586, 127.68316591905685, 127.75102595766901, 127.989301221338, 128.38540066458702, 128.76733752630003, 128.9779300409814, 129.01558899076832, 129.04934278308437, 129.25240453726954, 129.61250991856912, 129.9576981073163, 130.1299357731301, 130.1250474520188, 130.11428850083325, 130.27175406461436, 130.58548160555964, 130.8846087117074, 131.00891167487157, 130.9527169393418, 130.88856655603342, 130.99024704074947, 131.24660767502948, 131.48997583550494, 131.55643843986044, 131.4391456265969, 131.31270746056117, 131.3486588686841, 131.5372996828379, 131.7149340369208, 131.7145072316212, 131.5275655926318, 131.32961752097057, 131.2897539479988, 131.39945583068695, 131.500904987114])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_06 'Alps'
   */
  test('Biased_Partial_FirstDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, alps, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.98204990310477) // Theoretical value: 114.9674895140584, error: 0.013%
    testCurvePeak(curveMetrics, 131.8110529039904) // Theoretical value: 131.63759875231406, error: 0.13%
    testCurvePeakPosition(curveMetrics, 0.945) // Theoretical value: 0.955, error: -1.05%
    testCurve(curveMetrics, [97.83387257086872, 98.14748908271366, 98.4089665786027, 98.17349301068738, 97.6773599103486, 97.21122812910984, 97.02917329299245, 97.16543248132294, 97.32701130099909, 97.42893576958511, 97.43632136914431, 97.39823230702498, 97.4501414396278, 97.64062343758125, 97.82195376132923, 97.89055397049447, 97.84135877234773, 97.78842950927523, 97.8792572956376, 98.10662026860427, 98.32471277075868, 98.42686338048546, 98.40873750235812, 98.38801080315214, 98.51078320360585, 98.768325753172, 99.017689308423, 99.1468654253642, 99.15310539729478, 99.15757518149903, 99.30542287106809, 99.58669420804797, 99.86138151178626, 100.0111037700755, 100.03528276945775, 100.05805961851736, 100.22409057425979, 100.52295096533598, 100.8164629279164, 100.98026273636336, 101.01594533323576, 101.05036868886468, 101.22775424776738, 101.53782790436495, 101.84306847413265, 102.0146233600843, 102.05520699659493, 102.09472425539263, 102.2770010560351, 102.59201965420212, 102.90173469890298, 103.07446471836369, 103.11362304917364, 103.15041853490679, 103.3303681333867, 103.6422307817586, 103.94270264599305, 104.10890876809889, 104.1415833820534, 104.16987107304914, 104.3466942112703, 104.66350374187529, 104.97310790422317, 105.15332441362646, 105.20628237592301, 105.26131795613085, 105.47332167101241, 105.83014470879112, 106.1778778248294, 106.399048060467, 106.4932187523084, 106.58602633209989, 106.83730019446708, 107.2340645990486, 107.62007179259312, 107.87378004448891, 107.99739652632485, 108.11978020371484, 108.40150183323652, 108.82845211490934, 109.24597766916693, 109.5249388663326, 109.66960191024509, 109.81380629763044, 110.11824767692119, 110.56812208217602, 111.00981340016111, 111.30671642240678, 111.46513800470441, 111.62352070781849, 111.94307962161679, 112.40912972920259, 112.86731101980888, 113.17512200198101, 113.34045111832195, 113.5059630219423, 113.83350086852826, 114.30845175830595, 114.77493582589337, 115.08698466335215, 115.25237984625772, 115.41816771315197, 115.74658078464316, 116.22342413144521, 116.69085978647583, 117.00037275214021, 117.15901616103818, 117.31830895638333, 117.64049257255868, 118.1115957696413, 118.57138039269758, 118.87147324072936, 119.01632523302074, 119.16207698613925, 119.47054163653874, 119.92850242161308, 120.37344407833591, 120.65705380148603, 120.78163773657568, 120.90613530174454, 121.19351471159582, 121.63083734012714, 122.0537044339207, 122.31372142702158, 122.41104422807604, 122.50697797962461, 122.76583160271866, 123.1750468928651, 123.56924522725286, 123.79874463298056, 123.8623236095537, 123.9222225408846, 124.14402500663337, 124.51746180057177, 124.87491523357032, 125.06376762361097, 125.08365227467009, 125.0957912684156, 125.27346387265085, 125.60550579303796, 125.92690638339056, 126.08168289129031, 126.07072796522968, 126.0578630080546, 126.21807187410097, 126.54219858992184, 126.86186626910086, 127.01636692230339, 127.00707442554422, 126.99696857115106, 127.16225642120318, 127.49265244172422, 127.81776071875817, 127.97359721323454, 127.96190683420727, 127.9487557417777, 128.11030808181334, 128.43675773420495, 128.756919389479, 128.90613118472328, 128.88513201901293, 128.86274682968227, 129.01396248918783, 129.32983609247876, 129.6378961566415, 129.77407589520632, 129.73770244212412, 129.69892224033794, 129.83306813230053, 130.13136582089265, 130.42044072132143, 130.53736699295027, 130.47961070869022, 130.41810472178477, 130.52866709019753, 130.80269882556198, 131.06626128180238, 131.15756773192982, 131.07232112041441, 130.98120960929342, 131.06139908784536, 131.30427983255436, 131.53608571927919, 131.59540328767758, 131.47590774454548, 131.3489093186973, 131.39195252793883, 131.59667006508735, 131.7902089045087, 131.8110529039904, 131.65075503148995, 131.4818488172086, 131.48095322432584, 131.6405495551002, 131.7895085673735, 131.7655415223138, 131.55794629949517, 131.34121993411438, 131.28974794485202, 131.3972790978124, 131.4952061309637])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_07 'ArtificialStroke'
   */
  test('Biased_Partial_FirstDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, artificialStroke, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 116.60108016462091) // Theoretical value: 116.5863029221322, error: 0.013%
    testCurvePeak(curveMetrics, 132.1951390602989) // Theoretical value: 132.01143905307254, error: 0.14%
    testCurvePeakPosition(curveMetrics, 0.91) // Theoretical value: 0.905, error: 0.55%
    testCurve(curveMetrics, [97.83812194102578, 98.14848596989853, 98.40710813747444, 98.16833364887685, 97.66788665746903, 97.19722547352741, 97.00993163052875, 97.14040725860298, 97.29571162189315, 97.39098574559422, 97.39121470036707, 97.34558554205911, 97.38952379214095, 97.57220769114765, 97.74481321163438, 97.80602686306402, 97.74997499400595, 97.68999617701641, 97.77424714607261, 97.99630122029174, 98.20778197323054, 98.30573945718743, 98.28536784261387, 98.26183647867883, 98.3832857606721, 98.64197211413678, 98.88970289118566, 99.0215285108638, 99.03360859962912, 99.04332074374238, 99.19903588363822, 99.49159382387525, 99.77377206519398, 99.93671659153587, 99.97816820365671, 100.01804027423245, 100.20514827652791, 100.5289696068832, 100.84305588614181, 101.0344072576922, 101.10237438854064, 101.16934931421265, 101.38496729819337, 101.73741815987621, 102.08079783394032, 102.29781369676188, 102.38933956393437, 102.4803288954389, 102.72152944897908, 103.10008303770925, 103.47010310384097, 103.71000394769072, 103.82220225279042, 103.93412426965767, 104.19796160719542, 104.60014032149559, 104.99411047834076, 105.2541010150598, 105.38403606937065, 105.51382152841916, 105.79734319301068, 106.22053980233231, 106.63574131498474, 106.91303307778945, 107.05770322981981, 107.20234700884274, 107.50265976163801, 107.9443915536491, 108.37814747054443, 108.67000741984796, 108.82648887604165, 108.98304038098851, 109.29726625983075, 109.75477956872182, 110.20439722946149, 110.5081002560878, 110.67353227865762, 110.83907197474666, 111.16433345613103, 111.63487589122941, 112.0976460569135, 112.4104696102102, 112.58200375865552, 112.75363332532709, 113.08703462273672, 113.56774503462337, 114.04072362974641, 114.35995200340707, 114.53478122964675, 114.7096936697507, 115.04843677280354, 115.53646229366468, 116.01645244432119, 116.34007414296309, 116.51569784922212, 116.69328551634445, 117.03586890160975, 117.52839104539225, 118.01097641961016, 118.3350640320418, 118.50662492972342, 118.67891639907398, 119.01451702335532, 119.49947037575954, 119.97086141586658, 120.27898410973236, 120.42813967439972, 120.5770541638768, 120.88850780593172, 121.34918638222504, 121.79545984605831, 122.07849826135518, 122.1998914893988, 122.32186482014575, 122.6076813735313, 123.04573907691224, 123.46999326372904, 123.72920408079639, 123.82432258997954, 123.91953871822801, 124.18024456327072, 124.59551182290096, 124.9976148301636, 125.23301586543295, 125.30206372964592, 125.37066102671025, 125.6062683093502, 125.99856776953644, 126.37834464394098, 126.58994024887537, 126.63313040425282, 126.67528748126463, 126.88581382603675, 127.25496708579696, 127.6122351710982, 127.8000136342801, 127.81754020569065, 127.8333758651558, 128.01882023192823, 128.364634203648, 128.69920132235018, 128.86317758189958, 128.85523620824569, 128.8449469154763, 129.0053112175343, 129.3275950817914, 129.63927044052377, 129.77946190240306, 129.74624727518045, 129.7100276410717, 129.8453111918224, 130.14387108070167, 130.43246067800877, 130.54886659579122, 130.4905734064962, 130.42861804194385, 130.53882015479292, 130.81346220037923, 131.07877203480595, 131.17139166206377, 131.08821460219337, 131.00071811809337, 131.0858381064453, 131.33636844082463, 131.5782045109165, 131.6470371012204, 131.53917086227227, 131.42632786952024, 131.48636504677773, 131.71258980203737, 131.9307498825546, 131.97579324950058, 131.84343116980446, 131.70543510730025, 131.74038792583968, 131.9421127866431, 132.13639231729104, 132.1576442856293, 132.0009801352782, 131.8380252704753, 131.8478933377429, 132.02492535076308, 132.1951390602989, 132.19259951177006, 132.01182911317002, 131.82411161982068, 131.808896098509, 131.96104333436082, 132.10700828775208, 132.08067654007397, 131.8759824478335, 131.66369473268492, 131.62339283146088, 131.75045963962066, 131.87198062887825, 131.8218553795966, 131.59342443443757, 131.3567603417784, 131.29137127183432, 131.39316433953002, 131.4900485851146])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_08 'cleanSimulatorDrive'
   */
  test('Biased_Partial_FirstDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.9822256039023) // Theoretical value: 114.96748951405834, error: 0.013%
    testCurvePeak(curveMetrics, 131.9203435174725) // Theoretical value: 131.73268862148728, error: 0.14%
    testCurvePeakPosition(curveMetrics, 0.945) // Theoretical value: 0.945, error: 0%
    testCurve(curveMetrics, [97.84240620338468, 98.1498515733105, 98.40610311497461, 98.16450647004167, 97.6598233846896, 97.1852484416843, 96.99300876131606, 97.11751304818345, 97.26635917300445, 97.35430907611818, 97.34526046422245, 97.290616520805, 97.32400674779257, 97.49462328513489, 97.6557669877376, 97.70444296457401, 97.63328080294119, 97.55919791596075, 97.62764420418956, 97.832375867145, 98.02726968948936, 98.10785298081107, 98.06773430172997, 98.02537663709742, 98.12618713875833, 98.36261377215929, 98.58967433602389, 98.69977295127953, 98.68819453632395, 98.67483784477727, 98.80547797009666, 99.07131351657013, 99.3283083276656, 99.4654796705505, 99.47971792809125, 99.49260969626887, 99.65051530211888, 99.94345416069882, 100.22811771767334, 100.38994253476976, 100.42751436866942, 100.46397238172682, 100.64662392271413, 100.96437560370079, 101.27444487313952, 101.4585428415678, 101.51681570709063, 101.57418128599717, 101.77906281694263, 102.11957052356333, 102.45275991469555, 102.65674269238022, 102.73306008330671, 102.80863514555628, 103.0331590966522, 103.3941342697891, 103.74807197456224, 103.9694830855323, 104.06120661270793, 104.15231772415078, 104.39392528845552, 104.77320607731863, 105.14554239672972, 105.38196921107676, 105.48652595621344, 105.59056298824682, 105.84673403731642, 106.24204771968277, 106.63044539245541, 106.87950197322583, 106.99435096369, 107.10873776627041, 107.37693667529618, 107.78587485708505, 108.18797384813118, 108.44727121979615, 108.5698887461999, 108.6920679418609, 108.96977562289405, 109.389914644808, 109.80334040149036, 110.0704945165748, 110.19838130692776, 110.32582009570804, 110.61053983055211, 111.03943603225858, 111.46158676999084, 111.73422033575216, 111.8649183378301, 111.99522530708344, 112.28449429665699, 112.71965659861667, 113.1479265495414, 113.42374087153866, 113.55485403088929, 113.68562110229566, 113.97703270816548, 114.41600344691759, 114.84767048007114, 115.12431993505932, 115.25348063153388, 115.3824002059994, 115.67347054392725, 116.11373376067903, 116.54614553777898, 116.82132202959221, 116.94615306867334, 117.0708243228267, 117.35908733081712, 117.79809391899016, 118.22864933041006, 118.49993619956848, 118.618026593077, 118.73601241419873, 119.0189165356438, 119.45413197563222, 119.88036017232008, 120.1453616461525, 120.2543163134531, 120.36319795337167, 120.63821785837416, 121.06708808301269, 121.48649866256406, 121.74281886466068, 121.84026217253503, 121.93764074469335, 122.20225099897704, 122.622202393543, 123.03228118136539, 123.27752339286174, 123.36109846132459, 123.44459433953895, 123.6962689627348, 124.10470813541839, 124.50290273275134, 124.73466707725775, 124.80203382017767, 124.86928517481908, 125.10549684532603, 125.49981060485526, 125.8835776508883, 126.0994606952734, 126.14849407379383, 126.19715861429853, 126.41536531765493, 126.7928921549972, 127.15964376585706, 127.35717849745106, 127.38557382708521, 127.41307889458753, 127.6107111310591, 127.96878019993346, 128.31593523331424, 128.49276045872855, 128.49846732074442, 128.5024117198574, 128.67699947514208, 129.01300004482394, 129.33801142516842, 129.49181450015945, 129.47267539474268, 129.45059445062904, 129.5996732023641, 129.91094699167533, 130.2112086393036, 130.3395964520167, 130.29338091951138, 130.2428278778252, 130.363844642782, 130.64767707527128, 130.9205420649752, 131.0211297335474, 130.94558143364753, 130.86428543538008, 130.9547314059819, 131.20839419548312, 131.45119975314137, 131.52158913775912, 131.4145347460567, 131.30044653679107, 131.3577777072558, 131.5785076106764, 131.7885417516795, 131.82629297578217, 131.68557096012884, 131.53648107365427, 131.55811031689615, 131.7430817284586, 131.91766797159144, 131.9203435174725, 131.7433851323333, 131.55727761352142, 131.5406738620437, 131.6871218475132, 131.82378044302283, 131.78904662670618, 131.57369824332147, 131.34853682745526, 131.29121398756678, 131.39635218081605, 131.49243070004684])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_09 'cleanSimulatorRecovery'
   */
  test('Biased_Partial_FirstDerivative_09: Correct movingRegressor behaviour with the cleanSimulatorRecovery', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 451, cleanSimulatorRecovery.duration / 440, cleanSimulatorRecovery, fuzzing.systematicNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 441) // Theoretical value: 441, error: 0%
    testCurveAverage(curveMetrics, 112.74497183692144) // Theoretical value: 112.73550534827139, error: 0.0084%
    testCurvePeak(curveMetrics, 132.42736049858067) // Theoretical value: 131.30840995132505, error: 0.85%
    testCurvePeakPosition(curveMetrics, 0.004545454545454545) // Theoretical value: 0
    testCurve(curveMetrics, [131.8073227445444, 132.14579063573487, 132.42736049858067, 132.03005740388642, 131.27045636453443, 130.54877711399453, 130.19495585628104, 130.25700023327582, 130.3543131549773, 130.35828066021966, 130.21797967082998, 130.01303588335617, 129.9104875698746, 129.97893180704173, 130.04705327882226, 129.95055195598744, 129.6806378413149, 129.4060835939245, 129.30483119082356, 129.37341269807294, 129.4416869405405, 129.34609031915213, 129.07789372628295, 128.80508367368822, 128.70477820029714, 128.77350913828496, 128.841930411415, 128.7472259100261, 128.48072668330096, 128.20964037374628, 128.1102686925587, 128.17914338606587, 128.24770607339303, 128.15388134276847, 127.8890596636308, 127.61967698724919, 127.52122620228161, 127.59023911326659, 127.65893773414946, 127.56598065156875, 127.3028170312931, 127.0351182127488, 126.9375756640141, 127.00672138801778, 127.07555059410835, 126.98344925819472, 126.72192453082423, 126.4558901221493, 126.35924338028971, 126.4285166429562, 126.49747121475947, 126.40621394046067, 126.14630925594129, 125.88192012957555, 125.78615699063631, 125.8555526443543, 125.92462748786278, 125.83420280155639, 125.57589961902654, 125.31313696100861, 125.21824544135649, 125.28775846196478, 125.35694860543819, 125.26734524017623, 125.01062532144311, 124.74947062480196, 124.65543895617424, 124.72506443979071, 124.79436503059995, 124.7055719214811, 124.45041732467371, 124.19085238298496, 124.09766900768686, 124.16740216762688, 124.23680846918059, 124.1488147488384, 123.89520782219041, 123.63721472328072, 123.54486828948377, 123.61470445324397, 123.68421184204486, 123.59700683627099, 123.34493021210277, 123.08849133193831, 122.99697068913436, 123.06690529550193, 123.13650925824281, 123.05008248170728, 122.79951907053075, 122.54461706724824, 122.4539112618033, 122.52393985801922, 122.59363598878701, 122.50797714089212, 122.25891012567247, 122.00552793375313, 121.91562620458268, 121.98574444358559, 122.0555284411531, 121.97062740197782, 121.72304023254912, 121.47116105716083, 121.38205283152294, 121.4522564693014, 121.52212413446199, 121.43797096082193, 121.19184734842419, 120.94145465987762, 120.85312954927227, 120.92341444225241, 120.99336167527291, 120.90994659688381, 120.66527050884909, 120.41634803721489, 120.32879583338777, 120.39915793592401, 120.46918073404436, 120.38649414978329, 120.14324980435981, 119.89578153421321, 119.8089922052759, 119.87942756720807, 119.94952202220013, 119.86755449645746, 119.6257263577306, 119.37969652300652, 119.29366020962986, 119.36416497388264, 119.43432726972183, 119.35306952885887, 119.11264230183917, 118.86803538085033, 118.78274239259272, 118.8533127928932, 118.92353920345015, 118.84298213233768, 118.60394075813682, 118.3607414686777, 118.2761822803697, 118.34681463897623, 118.41710152578338, 118.33723616442896, 118.09956581555929, 117.8577591101455, 117.77392435839228, 117.84461508391506, 117.91495889402869, 117.83577643430164, 117.59946251011058, 117.35903357134384, 117.27591405110732, 117.34665963639017, 117.41705690025367, 117.33854868266982, 117.10357680484667, 116.86451104086427, 116.78209770212776, 116.85289472217033, 116.92334205158971, 116.84549956220592, 116.61185557043437, 116.37413861049382, 116.29242255501724, 116.36326766497521, 116.43376175113046, 116.35657661849007, 116.12424656618349, 115.88786425634314, 115.80683673450096, 115.87772666772915, 115.94826427921475, 115.87172827138596, 115.64069842152061, 115.405636820413, 115.32528922809416, 115.39622079423681, 115.46679877520651, 115.39090379689304, 115.1611606179615, 114.92740599268517, 114.84772986829705, 114.91869995145315, 114.98931521977025, 114.91405330948267, 114.68558347152228, 114.45312229362312, 114.37410931514864, 114.44511487206694, 114.51576441752546, 114.44112774483868, 114.21391811555797, 113.98273705709228, 113.90437903922283, 113.97541709753857, 114.04609798014131, 113.97207884300313, 113.74611648400987, 113.51620241372463, 113.43849130507124, 113.50955896162648, 113.58026830987795, 113.50685913199396, 113.28213129509413, 113.0534712746715, 112.97639915503592, 113.0474935742003, 113.11822858348238, 113.04542191176088, 112.82191603535473, 112.59449731575953, 112.51805639347661, 112.5891748055439, 112.65993273651392, 112.58772123857672, 112.36542494414378, 112.13923496205723, 112.06341757140252, 112.13455727102499, 112.2053354480449, 112.1337119097891, 111.91261299842961, 111.6876393727391, 111.61243797138594, 111.68359631602698, 111.75439212567407, 111.68334944890263, 111.46343589799082, 111.23966642640482, 111.16507359297246, 111.23624800144374, 111.30705889102188, 111.23659009113041, 111.0178500510196, 110.79527270671547, 110.72128113833321, 110.79246908932609, 110.86329256542214, 110.79339076912535, 110.57581255993333, 110.35441548830381, 110.2810179982747, 110.35221702895413, 110.42305065606762, 110.35370909920708, 110.13728120768735, 109.9170527231678, 109.84424223865955, 109.91544994329715, 109.98629134244902, 109.91750336782721, 109.70221444429143, 109.4831430272357, 109.41091258704054, 109.4821266156692, 109.5529734630965, 109.48473251837564, 109.27057137369462, 109.05264566733513, 108.9809884196717, 109.05220647677892, 109.12305650264501, 109.05535613829288, 108.8423117409751, 108.62552054845955, 108.55442974884535, 108.62564959212027, 108.69650057923653, 108.62933444651603, 108.41739591982186, 108.20172820128931, 108.13119721043373, 108.20241664950692, 108.27326643213344, 108.20662828115152, 107.99578490030984, 107.78122977006437, 107.711252051843, 107.78246894710519, 107.85331540974722, 107.78719908752767, 107.57744027698129, 107.36398700070056, 107.29455612015136, 107.36576838156341, 107.43660945779611, 107.3710089064188, 107.16232423714395, 106.9499622291593, 106.88107185053278, 106.95227743648303, 107.02311110784518, 106.95802036261617, 106.7503995495087, 106.539118370159, 106.47076225502565, 106.54195917123036, 106.61278346609949, 106.54819665376647, 106.34162955307013, 106.13141890608225, 106.06359091146105, 106.13477720986043, 106.20559020238294, 106.1415015393888, 105.9359781461831, 105.7268278761389, 105.65952195268555, 105.73069573038931, 105.80149553943667, 105.73789933021669, 105.5334097759702, 105.32530986581575, 105.25852005604523, 105.32967945431488, 105.40046424245162, 105.33735487777216, 105.1338894279358, 104.9268299965403, 104.86055043309536, 104.93169363631887, 105.00246160882234, 104.93983356414121, 104.73738261579523, 104.53135391557177, 104.46557881951917, 104.53670405423927, 104.60745345811065, 104.54530129199885, 104.34385537155958, 104.13884778613111, 104.07357146530819, 104.1446769992711, 104.21540612229765, 104.1537244748747, 103.95327423583592, 103.74927827774977, 103.68449512514195, 103.75557926635535, 103.8262864361959, 103.765070027611, 103.56560624834691, 103.36261255684562, 103.29831704900285, 103.36937814483386, 103.44006172810052, 103.37930535705105, 103.18081893865893, 102.97881827749102, 102.91500497297613, 102.98604140926534, 103.05669981065357, 102.99639835292086, 102.79888031710078, 102.59786357237189, 102.53452711024275, 102.60553731043206, 102.67616897187736, 102.61631737891412, 102.41975886592013, 102.21971704401146, 102.1568521423497, 102.22783456665306, 102.29843796647353, 102.23903126400877, 102.04342353060656, 101.84434775611199, 101.78194921056034, 101.85290235512637, 101.92347600722104, 101.86450929390288, 101.66984371139853, 101.4717252251145, 101.40978790746388, 101.48071030358224, 101.55125275664395, 101.49272120270452, 101.29898925500584, 101.10181941197304, 101.04033826878566, 101.11122848210914, 101.18173831883135, 101.1236371647916, 100.93083044649792, 100.73460071406205, 100.67357076529518, 100.74442739505832, 100.81490323139528, 100.75722778678897, 100.56533800134167, 100.37003995727554, 100.30945629497388, 100.38027797327327, 100.45071845769345, 100.3934640998208, 100.20248305767434, 100.00810838832368, 99.94796617531055, 100.01875156635884, 100.08915537912364, 100.03231755183636, 99.84223716867206, 99.64877766714608, 99.58907213575532, 99.65981993517565, 99.7301857876494, 99.67376000015705, 99.48457229514004, 99.29201985954174, 99.23274631037766, 99.30345524452211, 99.37378187846875, 99.31776370416861, 99.12946079822596, 98.93780742990306, 98.87896123061583, 98.94963005587441, 99.01991624280636, 98.96430131814624, 98.77687543229348, 98.58611323414732, 98.52768981825352, 98.59831732040388, 98.6685618609177, 98.61334588427313, 98.4267893379666, 98.23691051277883, 98.17890537848467, 98.24949037205157, 98.31969209518765, 98.26487082577822, 98.07917603530768, 97.89017288410348, 97.83258159317572, 97.90312292079538, 97.97328068343535, 97.91884994023926, 97.73400941714027, 97.5458743375888, 97.48869251422794, 97.55918904603698, 97.62930173227392])
  })
})

describe('Test of the Moving Regressor behaviour with random and systematic noisy data from known artificial curves, first derivative, flanklength 12, with inflectionpoints', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_01 'Basic Pyramid'
   */
  test('RandomAndSystematic_FirstDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, pyramid, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 175) // Theoretical value: 174, error: 0.57%
    testCurveAverage(curveMetrics, 54.02077885531338) // Theoretical value: 54.31160053895574, error: -0.54%
    testCurvePeak(curveMetrics, 106.86269919995829) // Theoretical value: 108.33518183950437, error: -1.36%
    testCurvePeakPosition(curveMetrics, 0.5172413793103449) // Theoretical value: 0.5202312138728323, error: -0.57%
    testCurve(curveMetrics, [0.5402747761825513, 1.7515449475012304, 2.976376909767076, 4.189568446455397, 5.387581016179507, 6.557076151657251, 7.738855394190143, 8.941515221161964, 10.16420423939457, 11.38735970637877, 12.578859212036017, 13.74638901215398, 14.915478239150671, 16.10970389800955, 17.33564723159305, 18.560535514761337, 19.763573032858716, 20.926293872669184, 22.08686248209795, 23.273929102367834, 24.5003979508787, 25.739403594997313, 26.962051997825274, 28.13489078294537, 29.292538283023042, 30.464728922865064, 31.694995696472752, 32.93400132266129, 34.16283282331474, 35.32944394757004, 36.480280793670396, 37.644461809197345, 38.87724135887564, 40.132088485321944, 41.36353732506153, 42.53212148263121, 43.672420685470804, 44.81949292686967, 46.03721098652651, 47.29093698968671, 48.5164821818029, 49.67618116240904, 50.80109115538671, 51.95510411163038, 53.187479674050216, 54.47233282572033, 55.73501106692358, 56.91461331826478, 58.0400320063888, 59.18072232200901, 60.40461796809551, 61.68205954746705, 62.92228590034896, 64.0788676538399, 65.18500753784807, 66.30427857860424, 67.53436035225796, 68.82249123236691, 70.09131831569596, 71.27064613228745, 72.36358617107223, 73.48662774085756, 74.71705675192275, 76.00360378477292, 77.28323998634337, 78.45163288829824, 79.54848971529019, 80.66549467518996, 81.91329934863614, 83.22060264311412, 84.51120606112706, 85.68960790846779, 86.76004800155282, 87.85635230646969, 89.08898686191009, 90.40254956112507, 91.69707210945835, 92.8695831236802, 93.94996907859317, 95.04852363100028, 96.30863744860258, 97.65911693182683, 99.01803018696432, 100.32234955644896, 101.63182524185683, 102.93250468724375, 104.24600607573171, 105.43523441811551, 106.35449613048209, 106.84562727385996, 106.86269919995829, 106.45722710826713, 105.78583413585616, 104.88390428615203, 103.75636975448882, 102.4336240828394, 101.00649925196707, 99.50426705574564, 98.07905105123223, 96.78325191698028, 95.56818558268071, 94.31007701425173, 92.9289340327255, 91.52012690168672, 90.19353175101182, 88.9952686754994, 87.79303268061321, 86.51724241014716, 85.1166154573819, 83.68744553015233, 82.36244801977026, 81.14782766343495, 79.9765018998182, 78.74112255345418, 77.3728754100791, 75.99263455936199, 74.68735334981008, 73.49441653000059, 72.30441917904403, 71.04641515482473, 69.69000151892527, 68.29503472879884, 66.97848598455494, 65.76103157033901, 64.56316785345678, 63.30690929838153, 61.94444263402758, 60.56411024002523, 59.23542054260369, 58.00344099058947, 56.77328246372289, 55.51014616069372, 54.164588138695194, 52.79749520535515, 51.47913020774885, 50.24448192544955, 49.028402997091575, 47.78167272239165, 46.44899822949904, 45.09597176233595, 43.774177931886925, 42.525895473475316, 41.277631327228306, 40.01850662952893, 38.68582328776455, 37.33971512302216, 36.02459742264429, 34.769328407558504, 33.53300831675861, 32.2826902472103, 30.975383827934337, 29.641295591431003, 28.317321109356556, 27.048544746842566, 25.7923784128798, 24.53226891914028, 23.22303001696514, 21.89483992529628, 20.56908734147089, 19.282395141985006, 18.02476714384477, 16.771535712590463, 15.477570264425225, 14.169934528980662, 12.844568467190868, 11.560122631318421, 10.287425621748696, 9.025046460248063, 7.740481857053709, 6.433077941864781, 5.111356936525141, 3.811314056301768, 2.5446769234400506, 1.2882137983775976, 0.0098208457861233])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_02 'Parabola'
   */
  test('RandomAndSystematic_FirstDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, parabola, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 182) // Theoretical value: 182, error: 0%
    testCurveAverage(curveMetrics, 51.58747783474116) // Theoretical value: 51.55427781937261, error: 0.064%
    testCurvePeak(curveMetrics, 77.41202482047343) // Theoretical value: 77.29859695091184, error: 0.15%
    testCurvePeakPosition(curveMetrics, 0.5027624309392266) // Theoretical value: 0.5027624309392266, error: 0%
    testCurve(curveMetrics, [0.933456134788841, 2.5937575971615363, 4.218547082111689, 5.833884116086196, 7.479127947665718, 9.121330414430881, 10.729330351350738, 12.297597455418689, 13.811483130654302, 15.317033440535292, 16.83823868299777, 18.363918288479173, 19.87305705736307, 21.325888432805158, 22.72825896093974, 24.105244612197325, 25.500253589493354, 26.915169246073575, 28.311488374582254, 29.668527883497518, 30.958750170319718, 32.213494062129946, 33.49010669348889, 34.78770331695671, 36.08617286259592, 37.35004441879949, 38.53798443151862, 39.672198983742234, 40.81942910714492, 42.007343455117685, 43.191781016061206, 44.35664607010334, 45.43723156199786, 46.45768963373545, 47.486815271073866, 48.5653650437039, 49.65087842483978, 50.711299020257876, 51.67935532775887, 52.57662845933598, 53.47392967104629, 54.4206993059046, 55.38662083681538, 56.32262525643718, 57.17659018678581, 57.952451045614126, 58.745433184455635, 59.594099567133036, 60.47567185990718, 61.343988082418306, 62.10704553763717, 62.77395524569254, 63.43688011919904, 64.16390042764547, 64.9181741351889, 65.64586461846534, 66.27931019614287, 66.81933737518169, 67.36292953424335, 67.97404039282505, 68.63258039380963, 69.27481131572583, 69.81947033532268, 70.2516911797976, 70.67777841131223, 71.17946565419234, 71.71982142621012, 72.254787081144, 72.67607675383272, 72.99938026381895, 73.3214466164386, 73.71588373760312, 74.15169295297359, 74.57638085939436, 74.89647500336059, 75.09565006126587, 75.28553222032247, 75.55237309284998, 75.8797429863299, 76.19838437092407, 76.40131165647875, 76.4996788258411, 76.59527128004278, 76.76637296955003, 76.99401084534426, 77.206553725404, 77.29175949143169, 77.25689338240488, 77.21186285732827, 77.23325322493034, 77.32886733616614, 77.41202482047343, 77.38413771542113, 77.2556531763367, 77.112906186299, 77.04736500154804, 77.05419161224299, 77.0435612336882, 76.91183402718251, 76.66775523256999, 76.42414552884755, 76.23354967347133, 76.10077240164178, 75.9759381226372, 75.74870998630763, 75.40320713632099, 75.04267885606751, 74.73962513166931, 74.49824551914628, 74.24500832950929, 73.88286380301595, 73.40939143231557, 72.92086673796562, 72.49098205297491, 72.12535411494983, 71.77710678199176, 71.32851379934291, 70.76527533484123, 70.20393380067733, 69.68163832132367, 69.213937875198, 68.75430979941618, 68.19347764726854, 67.52958429602181, 66.8300681334662, 66.1823551928454, 65.60320260569986, 65.02149328583909, 64.34403753406914, 63.55581069635758, 62.758915791356245, 61.98461130735001, 61.25943512192522, 60.55094652057214, 59.76390801817227, 58.88006837395649, 57.96774104557163, 57.090206656899966, 56.27220795764251, 55.45816125104122, 54.57095483005611, 53.582452770529784, 52.57296916465006, 51.57717107395973, 50.62597871973213, 49.680404438664596, 48.676386344453874, 47.57882780083648, 46.45642687996269, 45.35637045734745, 44.29007278089341, 43.241069838076356, 42.136152651406405, 40.952682270760164, 39.7307019493546, 38.50917668838906, 37.32052320555846, 36.14177252472223, 34.91814673934954, 33.62155311699871, 32.28673732633686, 30.944738898771703, 29.62452443905147, 28.327237501347525, 27.00246648602507, 25.60978684686185, 24.181982283869615, 22.726503811424436, 21.29912439552183, 19.87651974646343, 18.43772955341575, 16.94879584145997, 15.41248935276866, 13.84220495209479, 12.27932333183628, 10.739532195547554, 9.18480375842364, 7.5825175892182415, 5.93165569045874, 4.243239899952357, 2.5659622274975504, 0.9102635477900662])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_03 'dromedaryLeft'
   */
  test('RandomAndSystematic_FirstDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryLeft, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 187) // Theoretical value: 187, error: 0%
    testCurveAverage(curveMetrics, 49.96095214071042) // Theoretical value: 49.91674021692051, error: 0.089%
    testCurvePeak(curveMetrics, 73.97791984529083) // Theoretical value: 73.85240674945928, error: 0.17%
    testCurvePeakPosition(curveMetrics, 0.3709677419354839) // Theoretical value: 0.3763440860215054, error: -1.43%
    testCurve(curveMetrics, [1.5727648598696913, 3.6616290188409994, 5.670173898721144, 7.628188667568548, 9.563455706447682, 11.525916580084646, 13.4742528675197, 15.373042287914075, 17.217241592832945, 18.988421670281298, 20.745934029278462, 22.515301366112382, 24.28378397741159, 26.024814852017872, 27.691746558441807, 29.290920664401284, 30.853292927359497, 32.4344322233815, 34.021420901229, 35.58408522994238, 37.09061261118286, 38.51125502838938, 39.88175041821405, 41.272441441066746, 42.675328714034215, 44.0768612664325, 45.43041060285623, 46.689411033374256, 47.87757167945451, 49.075735586737565, 50.299144741249044, 51.51642636141668, 52.70376558975498, 53.788380628033586, 54.790475250625846, 55.79999436532523, 56.84690668789672, 57.900635232486074, 58.92350165377604, 59.83680792846472, 60.65733395912349, 61.47199572154284, 62.32106606373962, 63.19118528672645, 64.02569004182156, 64.75851557786113, 65.39300763801411, 66.02865406251738, 66.71474683779783, 67.42548894059969, 68.12121319570036, 68.69543152986137, 69.15651734972232, 69.60465911203976, 70.10374261294723, 70.62563655237014, 71.11835583758055, 71.50001919618931, 71.77091306066087, 72.03539433420865, 72.34779006505252, 72.70363448801568, 73.04166371821776, 73.26569165848531, 73.36392982332279, 73.44718230217403, 73.58768580032029, 73.75849540287913, 73.92888493400395, 73.97791984529083, 73.90629821497605, 73.82560716084087, 73.77951529941197, 73.77289586428469, 73.75649485095572, 73.62757517363224, 73.3693356216581, 73.08700500565587, 72.85327370534637, 72.67093623742501, 72.48816345996647, 72.18623261465927, 71.7660826732524, 71.33236093189424, 70.93064575223217, 70.57733344251673, 70.21821978238141, 69.73702719017945, 69.12657185733443, 68.48715012719552, 67.87758027484462, 67.32377751119779, 66.76894727800033, 66.10683194530856, 65.33722805258991, 64.5417934100332, 63.76640126500325, 63.05432694132617, 62.335423031357394, 61.51475148756971, 60.56451759863026, 59.5993496535597, 58.63477129348732, 57.7116968318271, 56.79598287381093, 55.79787610174836, 54.701230571794426, 53.555115577391646, 52.41416744873558, 51.302533165236866, 50.14164767351599, 48.892448763351155, 47.536414937016104, 46.11611482647086, 44.57742010171492, 43.10618153867949, 41.84145237632994, 40.82500387250781, 40.09739964525745, 39.79027056561851, 39.97979052922622, 40.62444558568138, 41.592201567936044, 42.77305906524543, 44.08436730747523, 45.4621421851609, 46.69805563726368, 47.82694979339924, 48.855177839504606, 49.75239740278128, 50.52811826164377, 51.2531239220642, 51.958021209657176, 52.625691310935906, 53.23439531950642, 53.73915021370316, 54.137897666731625, 54.49503711010288, 54.83637198349716, 55.15674305303507, 55.4279723540053, 55.59298129324474, 55.64632235041387, 55.64889194829205, 55.62755514165232, 55.57776477419781, 55.49344427531466, 55.31092488818241, 55.0095973484094, 54.651947713736654, 54.27100581640687, 53.87424140167823, 53.44343069989871, 52.91839933212496, 52.27981801745723, 51.576837525479604, 50.835865689745546, 50.072933714016756, 49.277921965596335, 48.39514245249279, 47.398711925105715, 46.33073020356963, 45.213515515287185, 44.07682218431418, 42.91772216551058, 41.69220564614335, 40.35733828856894, 38.95167610756988, 37.47341251014814, 35.98679074520595, 34.47025381450197, 32.90023978676726, 31.235734618872243, 29.478889193578368, 27.637720526427188, 25.766807845767232, 23.889784020156924, 21.96432978531874, 19.956488614459374, 17.847785715037787, 15.645196811295193, 13.415607507703214, 11.175029154835897, 8.896262685031502, 6.543005297274817, 4.061981986473313, 1.4898087620989031])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_04 'dromedaryRight'
   */
  test('RandomAndSystematic_FirstDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryRight, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 186) // Theoretical value: 186, error: 0%
    testCurveAverage(curveMetrics, 50.29890522754121) // Theoretical value: 50.25793804487598, error: 0.082%
    testCurvePeak(curveMetrics, 71.83567070632361) // Theoretical value: 71.76586818655701, error: 0.097%
    testCurvePeakPosition(curveMetrics, 0.6324324324324324) // Theoretical value: 0.6270270270270271, error: 0.86%
    testCurve(curveMetrics, [2.382819765997903, 5.052130625945228, 7.627690992030097, 10.08229700261029, 12.452985913862706, 14.777296260922391, 17.106838560895497, 19.387646031421813, 21.577734604121588, 23.680874271921695, 25.68313611302902, 27.647687371603, 29.602473937537276, 31.525521486576864, 33.38245095474107, 35.13064958971979, 36.783279922718705, 38.37831173060137, 39.96368258030656, 41.5245353963356, 43.02385003388156, 44.43957520642754, 45.745109703461054, 46.970807449421535, 48.18444465098739, 49.37628998407017, 50.532347208999184, 51.61649623877385, 52.58469321952794, 53.456661505166906, 54.30656237219365, 55.1421809653776, 55.936590386594474, 56.677802658942824, 57.301738089218674, 57.81830158338738, 58.29983990704569, 58.766595660403986, 59.21127767959985, 59.60981006900021, 59.88989899912163, 60.0440711294947, 60.15006959872106, 60.238721997505536, 60.30883459459919, 60.3364041647264, 60.254464750705495, 60.05666582840735, 59.81645787433392, 59.561397737094346, 59.3005926964656, 59.01532954057781, 58.619902146743755, 58.09277876491404, 57.4940222055789, 56.86726832580972, 56.22065877246156, 55.53721300715996, 54.759645113258244, 53.865041385659595, 52.88963668052875, 51.84617931913823, 50.73718988656755, 49.557202868948934, 48.29120889677546, 46.92858372324403, 45.51527992101967, 44.212868871123135, 43.19748678852082, 42.544248744299495, 42.25007562955302, 42.334595457160646, 42.84689857725146, 43.75795438844053, 44.966708943392334, 46.34093515996371, 47.755506744257, 49.1005573771439, 50.359896478718746, 51.56553362777488, 52.73547943677821, 53.845711127080946, 54.84395511245084, 55.76155156808227, 56.685919005665056, 57.64428951792007, 58.621639377065286, 59.56363936329851, 60.38611505293446, 61.09940688012544, 61.81659510944233, 62.57368872123989, 63.347320554738424, 64.10694063341634, 64.7482966974165, 65.29953267197483, 65.84594878516177, 66.44120300915434, 67.07170248498267, 67.67240774910046, 68.15122440106413, 68.51111488665524, 68.88303240364276, 69.2862858257892, 69.71805823250408, 70.14676260655638, 70.4582373811771, 70.65724059322018, 70.84307970174065, 71.07334542380133, 71.33194698498039, 71.5699196515777, 71.68287983943661, 71.67463679437381, 71.6613866281818, 71.68899758571872, 71.76060134920526, 71.83567070632361, 71.79760478260815, 71.642030720115, 71.48775774984323, 71.36462204740229, 71.27153350528837, 71.18003341828359, 70.96346395164932, 70.63270831917943, 70.26965515809707, 69.9504493076655, 69.68051038137241, 69.40162260997249, 69.00869880838381, 68.4893177402104, 67.95924026030852, 67.44734169466312, 66.96760172056621, 66.4989027088662, 65.92890142239389, 65.24594505644171, 64.53129136561496, 63.850553474024295, 63.21928339799415, 62.58238298460296, 61.852293158545166, 61.00110228717065, 60.124946110253845, 59.25603059192596, 58.419941318635864, 57.584796579614874, 56.67390615959795, 55.64842275222938, 54.59081035857341, 53.55673553644709, 52.54827151039515, 51.54865184439657, 50.470946304668644, 49.29882870817312, 48.08050377719326, 46.852279998065995, 45.65044656965958, 44.452216018381336, 43.188090120038595, 41.83178001546406, 40.42652936136224, 39.00910671679418, 37.60649699816659, 36.2249364808317, 34.79738814111752, 33.28489769398959, 31.72637514432813, 30.128853176421387, 28.55497982552407, 26.985112863009135, 25.381450757424773, 23.7086435910158, 21.974297727918497, 20.19445366650814, 18.416915929890934, 16.661001031405135, 14.880666781194407, 13.036934116840087, 11.126516839015892, 9.16466199193593, 7.204026884105815, 5.261238898410454, 3.3062623435328646, 1.307404800423626])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_05 'Camel'
   */
  test('RandomAndSystematic_FirstDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, camel, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 191) // Theoretical value: 191, error: 0%
    testCurveAverage(curveMetrics, 49.1841404943797) // Theoretical value: 49.100925882880986, error: 0.17%
    testCurvePeak(curveMetrics, 79.72357581490239) // Theoretical value: 79.57060560829436, error: 0.19%
    testCurvePeakPosition(curveMetrics, 0.24210526315789474) // Theoretical value: 0.23684210526315788, error: 2.22%
    testCurve(curveMetrics, [2.6491009882717034, 6.038924514868386, 9.418507744530858, 12.688356232435321, 15.806768986287992, 18.816522882825936, 21.7538541519263, 24.70439726973237, 27.59272894780708, 30.37108343171102, 33.03852524496727, 35.57184139604683, 38.05663765832166, 40.53179500199431, 42.97188431977528, 45.33539706719476, 47.56084822705983, 49.66103644383498, 51.67639880210985, 53.686348609980826, 55.66643679710762, 57.57328678099775, 59.374208551277114, 61.02571734569122, 62.57688183494195, 64.11669200264144, 65.63172789229867, 67.1118015318149, 68.49978829437094, 69.73615496064005, 70.84196057195507, 71.92207391230772, 72.98673757591516, 74.00400370845836, 74.95869177201868, 75.75770236335225, 76.41726948977401, 77.0353160222857, 77.63719550863341, 78.21686006033327, 78.73758806009715, 79.1055812978884, 79.30670946751005, 79.44680310719264, 79.5686514008745, 79.6705378312636, 79.72357581490239, 79.6321386154465, 79.38841529385655, 79.09390750883732, 78.78204375965691, 78.46991262515871, 78.12500674081912, 77.6361706308006, 76.9797400603372, 76.23275640715345, 75.45309701075897, 74.65355505664976, 73.81104093891267, 72.84351901857079, 71.72513228741508, 70.52510931284695, 69.28567485569941, 68.0419270064952, 66.77723459990024, 65.3933870393351, 63.86643404267551, 62.22680083621755, 60.532465308381816, 58.826793111462706, 57.088741445135184, 55.27838949960858, 53.32604965431091, 51.23946440814004, 49.08246045801195, 46.913973691015116, 44.72185370059802, 42.46052558670493, 40.07700020389254, 37.55328180355957, 34.928651020608214, 32.27769136637616, 29.618085011613545, 26.909311299345347, 24.100487495551477, 21.145783278132058, 18.0578428902146, 14.927301847386161, 11.756826207147867, 8.390613839191758, 4.736406203805075, 0.8061883463362847, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.24127526499358964, 3.990658665104263, 7.609455989262415, 11.032130533330701, 14.205378158757128, 17.209748324891905, 20.08157369954779, 22.871208191992764, 25.660052980388002, 28.40312185989552, 31.030397756089997, 33.5346147942214, 35.91833872273489, 38.24537282667686, 40.55862058452823, 42.83397197927874, 45.04252898656057, 47.12632668331668, 49.07943363097726, 50.96318218903272, 52.82251988504777, 54.655520675477504, 56.4172864263804, 58.078654002364345, 59.59916116806127, 61.01359821048996, 62.403079146056044, 63.77087763010985, 65.10088630139208, 66.33444566999691, 67.42719194997538, 68.39070362598784, 69.31314392286272, 70.21562657363721, 71.07515496637171, 71.86071329361445, 72.50418442402751, 73.01105995511018, 73.46529383509632, 73.90801788124746, 74.32973438617105, 74.68925721121032, 74.90806658512402, 74.9794254430189, 74.99148043289905, 74.97680445529986, 74.9322148505106, 74.84737489397268, 74.62406096645427, 74.24929919000073, 73.80765244157962, 73.34275236799103, 72.8617918459837, 72.33852574625172, 71.6845320096205, 70.88641915245152, 70.00796732833894, 69.08910255528133, 68.14775935781677, 67.16562681056774, 66.06338423956089, 64.81362741528119, 63.470300550990316, 62.072170481104166, 60.65119661036982, 59.207044531113354, 57.66887409760619, 55.985345147034934, 54.21246444638422, 52.36050120426211, 50.501366990398935, 48.612520163607144, 46.64569568469142, 44.55101759965794, 42.33595028498547, 40.02619126843615, 37.68197259283505, 35.33104500549308, 32.91924386627056, 30.389507149260908, 27.7358754941377, 24.971400797842648, 22.17353720727317, 19.366620630402622, 16.50509382645373, 13.546515422598986, 10.423372148140857, 7.193921890304523, 3.941097472955448, 0.6695176093355713])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_06 'Alps'
   */
  test('RandomAndSystematic_FirstDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, alps, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 187) // Theoretical value: 187, error: 0%
    testCurveAverage(curveMetrics, 50.02348313497548) // Theoretical value: 49.984083689549834, error: 0.079%
    testCurvePeak(curveMetrics, 87.33820450938427) // Theoretical value: 87.16761571865061, error: 0.20%
    testCurvePeakPosition(curveMetrics, 0.5053763440860215) // Theoretical value: 0.5053763440860215, error: 0%
    testCurve(curveMetrics, [0.10822855611711546, 2.335333682462929, 4.482137791667542, 6.5297308998892, 8.507244010485218, 10.445980926610519, 12.389645447156946, 14.294966848665702, 16.12256797374178, 17.871386491817987, 19.541417839493526, 21.179944206677106, 22.811174457509587, 24.412392216602385, 25.95588616128984, 27.410352913246108, 28.787753823780715, 30.11869800150749, 31.438648488460128, 32.73904258646597, 33.98457714260328, 35.159896643059064, 36.24953178175364, 37.27324724211455, 38.284831409891744, 39.274607540076296, 40.23246235236104, 41.12883682891343, 41.92967667494365, 42.655942938056896, 43.36178032819929, 44.05434233259258, 44.70962656666984, 45.31921420257463, 45.83672290055915, 46.2652930023612, 46.66191742061581, 47.044189457282286, 47.40643675037651, 47.72799312991171, 47.95156095063278, 48.076591790151106, 48.161514598679055, 48.230062641629544, 48.28053016776201, 48.2753818950905, 48.172229712946645, 47.95274753859836, 47.66654980970562, 47.30565371238525, 46.831296317272425, 46.413903262462725, 46.10667649942127, 45.97459671177059, 46.141971846845536, 46.74985999233443, 47.80512522229541, 49.208687365035004, 50.863998130128216, 52.72096966915186, 54.74994899293819, 56.83685529033139, 58.79724160540381, 60.657572889040736, 62.383501131916205, 63.96555115642259, 65.50701084085594, 67.05571674114552, 68.57861810232359, 70.0463651510977, 71.35878587870809, 72.56315941951473, 73.76450756786605, 74.97650222214133, 76.18489901749922, 77.34079773356562, 78.33539681528207, 79.18956838818839, 80.03611869223963, 80.90652168012457, 81.78528197471458, 82.62476928464281, 83.29674713686939, 83.8312783411466, 84.36061820686876, 84.90946411944712, 85.48542464184305, 86.01488878084442, 86.36911568870336, 86.55388807150703, 86.72483805706804, 86.90985253520329, 87.12205035633549, 87.30876093120591, 87.33820450938427, 87.21825492961338, 87.07313861082622, 86.94136159494384, 86.8570394235939, 86.73737288774221, 86.45500060201047, 85.9957541868214, 85.52081678032918, 85.04381822278833, 84.59986888468981, 84.13914530450683, 83.53561249159907, 82.78522200270392, 81.97027390037044, 81.15923526508116, 80.38091439279742, 79.58316053973844, 78.64952030155183, 77.55576020443316, 76.40185322178158, 75.25179264643344, 74.1278831547339, 73.00514967815349, 71.76462183983676, 70.37577961611296, 68.93015888070303, 67.4638841442561, 66.01435046088284, 64.55728742545506, 62.994157461144994, 61.29621584552362, 59.47750603374834, 57.59785320519478, 55.63426217543736, 53.59331796484457, 51.474997430193866, 49.35485508646852, 47.33848133278289, 45.55983884523718, 44.14754842263315, 43.136391284408006, 42.482720533847925, 42.14283830781315, 42.10794844736277, 42.327864318427345, 42.65273087289312, 42.980898541503535, 43.25945265715619, 43.451842018414176, 43.55364166722728, 43.58465776123821, 43.55365964171013, 43.47085223793492, 43.31261496299811, 43.05673013133199, 42.7521049788372, 42.42448442291281, 42.07879672079359, 41.704735892381734, 41.25738017688265, 40.719979459777235, 40.12622724833865, 39.498787187189706, 38.84934370472732, 38.1723381368966, 37.42552863891328, 36.587386631618244, 35.68727236768237, 34.74486108278799, 33.78259841774545, 32.80061406554094, 31.768514255476475, 30.647167020107446, 29.4649267543505, 28.218787988768895, 26.962641375521656, 25.681736057900793, 24.360731879055237, 22.966106577974926, 21.49435866976637, 19.948185721333232, 18.371806179140833, 16.784428442131173, 15.162626505981109, 13.471934623768504, 11.692395733197259, 9.837002509035585, 7.960805629262325, 6.076639620110086, 4.164441320335413, 2.191540496549578, 0.11083121040269361])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_07 'ArtificialStroke'
   */
  test('RandomAndSystematic_FirstDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, artificialStroke, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 176) // Theoretical value: 176, error: 0%
    testCurveAverage(curveMetrics, 53.746581505332074) // Theoretical value: 53.717078581905405, error: 0.055%
    testCurvePeak(curveMetrics, 90.89935542921057) // Theoretical value: 90.61841383116625, error: 0.31%
    testCurvePeakPosition(curveMetrics, 0.52) // Theoretical value: 0.5257142857142857, error: -1.09%
    testCurve(curveMetrics, [0.7610664460484386, 2.7390784760856004, 4.648979059647118, 6.51560019560063, 8.367884495472024, 10.253167631095332, 12.136082505758559, 13.979684780881671, 15.778835438426032, 17.51506712209139, 19.239641980572387, 20.982575095101332, 22.733185202133875, 24.467521323356983, 26.136538035266035, 27.74498457609623, 29.322549762381666, 30.920105143861072, 32.54395732526818, 34.148601173412004, 35.70884438524657, 37.19082863261075, 38.62877840439724, 40.091546943440406, 41.58100049116229, 43.073314489630235, 44.52731365457698, 45.89067728027604, 47.19104002706492, 48.5063677739455, 49.8708606626259, 51.2345928538854, 52.57562150374219, 53.8177678154213, 54.988981115491, 56.169831637688034, 57.41033668145156, 58.65942725042402, 59.88012176893777, 60.99207870221851, 62.02127216038639, 63.05013880544043, 64.13784939729271, 65.25048805415572, 66.32816240881026, 67.31063145459609, 68.2013189787032, 69.11235460395638, 70.089904246027, 71.10734304172705, 72.10967024067122, 72.98867015875236, 73.75531080545767, 74.51705871380882, 75.35497083327658, 76.22570750598172, 77.0653317367154, 77.79518493873067, 78.41567308268571, 79.04100273891164, 79.7466885214385, 80.50881724474198, 81.25222723914057, 81.88166227180673, 82.37961500107158, 82.87033125374876, 83.45077938837287, 84.0767558051204, 84.69683560095885, 85.18445249799743, 85.55767969282245, 85.929928661062, 86.38866007640902, 86.896800836242, 87.391485828659, 87.76438495548435, 87.99555506548467, 88.216349291863, 88.52810664960731, 88.91106558837808, 89.28459334588081, 89.52254442306733, 89.63866165002959, 89.75227857553688, 89.95673304558758, 90.22836145603085, 90.50259939499279, 90.67555930013204, 90.74779347976326, 90.79039141355045, 90.8464284289557, 90.89935542921057, 90.85408119946203, 90.54541944420504, 89.96169644677633, 89.18289288999206, 88.32420211158961, 87.41745457843578, 86.4260176764092, 85.32674271900753, 84.09345092796787, 82.83700160941025, 81.64269324871333, 80.56156401199401, 79.54672059775731, 78.47037680594356, 77.283024487945, 76.07161323882765, 74.92753325669962, 73.89082794452845, 72.85129424975943, 71.75166068269081, 70.54810268754895, 69.3198965104007, 68.17739018529912, 67.12712921208569, 66.11348898925243, 65.04765965563703, 63.871144246515485, 62.68401151591482, 61.55793122724202, 60.52551897861352, 59.49603724897156, 58.41118854536629, 57.24485703067083, 56.045457596960546, 54.90998465963625, 53.85655248257311, 52.82009279414936, 51.73676835601347, 50.5657454675096, 49.37917056211677, 48.233563564595585, 47.16792645312103, 46.10466820688865, 45.01577429792482, 43.85949960715223, 42.68388514595483, 41.5465125849492, 40.47810445414609, 39.425812488626406, 38.349987252917316, 37.204115886013824, 36.04136072328765, 34.90158680664328, 33.821853550203514, 32.7427009539372, 31.657469822419102, 30.512901722737723, 29.355513176551312, 28.22067088404725, 27.134121377154997, 26.06398695751352, 24.98504954876725, 23.86084395089088, 22.713658351634507, 21.572684577864834, 20.47428102737004, 19.388473744961146, 18.302499791603935, 17.17834156854866, 16.03708130495724, 14.894971993040883, 13.78137994726302, 12.693491923206949, 11.612266396559875, 10.499769305500024, 9.374505202364134, 8.232596803670418, 7.122441007899653, 6.022820569130232, 4.9338569352264585, 3.8267824026308688, 2.699278133755371, 1.5578075289709545, 0.4310877632221377])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_08 'cleanSimulatorDrive'
   */
  test('RandomAndSystematic_FirstDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfFirstXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 182) // Theoretical value: 182, error: 0%
    testCurveAverage(curveMetrics, 51.58747783474116) // Theoretical value: 51.55427781937261, error: 0.064%
    testCurvePeak(curveMetrics, 77.41202482047343) // Theoretical value: 77.29859695091184, error: 0.15%
    testCurvePeakPosition(curveMetrics, 0.5027624309392266) // Theoretical value: 0.5027624309392266, error: 0%
    testCurve(curveMetrics, [0.933456134788841, 2.5937575971615363, 4.218547082111689, 5.833884116086196, 7.479127947665718, 9.121330414430881, 10.729330351350738, 12.297597455418689, 13.811483130654302, 15.317033440535292, 16.83823868299777, 18.363918288479173, 19.87305705736307, 21.325888432805158, 22.72825896093974, 24.105244612197325, 25.500253589493354, 26.915169246073575, 28.311488374582254, 29.668527883497518, 30.958750170319718, 32.213494062129946, 33.49010669348889, 34.78770331695671, 36.08617286259592, 37.35004441879949, 38.53798443151862, 39.672198983742234, 40.81942910714492, 42.007343455117685, 43.191781016061206, 44.35664607010334, 45.43723156199786, 46.45768963373545, 47.486815271073866, 48.5653650437039, 49.65087842483978, 50.711299020257876, 51.67935532775887, 52.57662845933598, 53.47392967104629, 54.4206993059046, 55.38662083681538, 56.32262525643718, 57.17659018678581, 57.952451045614126, 58.745433184455635, 59.594099567133036, 60.47567185990718, 61.343988082418306, 62.10704553763717, 62.77395524569254, 63.43688011919904, 64.16390042764547, 64.9181741351889, 65.64586461846534, 66.27931019614287, 66.81933737518169, 67.36292953424335, 67.97404039282505, 68.63258039380963, 69.27481131572583, 69.81947033532268, 70.2516911797976, 70.67777841131223, 71.17946565419234, 71.71982142621012, 72.254787081144, 72.67607675383272, 72.99938026381895, 73.3214466164386, 73.71588373760312, 74.15169295297359, 74.57638085939436, 74.89647500336059, 75.09565006126587, 75.28553222032247, 75.55237309284998, 75.8797429863299, 76.19838437092407, 76.40131165647875, 76.4996788258411, 76.59527128004278, 76.76637296955003, 76.99401084534426, 77.206553725404, 77.29175949143169, 77.25689338240488, 77.21186285732827, 77.23325322493034, 77.32886733616614, 77.41202482047343, 77.38413771542113, 77.2556531763367, 77.112906186299, 77.04736500154804, 77.05419161224299, 77.0435612336882, 76.91183402718251, 76.66775523256999, 76.42414552884755, 76.23354967347133, 76.10077240164178, 75.9759381226372, 75.74870998630763, 75.40320713632099, 75.04267885606751, 74.73962513166931, 74.49824551914628, 74.24500832950929, 73.88286380301595, 73.40939143231557, 72.92086673796562, 72.49098205297491, 72.12535411494983, 71.77710678199176, 71.32851379934291, 70.76527533484123, 70.20393380067733, 69.68163832132367, 69.213937875198, 68.75430979941618, 68.19347764726854, 67.52958429602181, 66.8300681334662, 66.1823551928454, 65.60320260569986, 65.02149328583909, 64.34403753406914, 63.55581069635758, 62.758915791356245, 61.98461130735001, 61.25943512192522, 60.55094652057214, 59.76390801817227, 58.88006837395649, 57.96774104557163, 57.090206656899966, 56.27220795764251, 55.45816125104122, 54.57095483005611, 53.582452770529784, 52.57296916465006, 51.57717107395973, 50.62597871973213, 49.680404438664596, 48.676386344453874, 47.57882780083648, 46.45642687996269, 45.35637045734745, 44.29007278089341, 43.241069838076356, 42.136152651406405, 40.952682270760164, 39.7307019493546, 38.50917668838906, 37.32052320555846, 36.14177252472223, 34.91814673934954, 33.62155311699871, 32.28673732633686, 30.944738898771703, 29.62452443905147, 28.327237501347525, 27.00246648602507, 25.60978684686185, 24.181982283869615, 22.726503811424436, 21.29912439552183, 19.87651974646343, 18.43772955341575, 16.94879584145997, 15.41248935276866, 13.84220495209479, 12.27932333183628, 10.739532195547554, 9.18480375842364, 7.5825175892182415, 5.93165569045874, 4.243239899952357, 2.5659622274975504, 0.9102635477900662])
  })
})

describe('Test of the Moving Regressor behaviour with random and systematic noisy data from known artificial curves, second derivative, flanklength 12, with inflectionpoints', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_01 'Basic Pyramid'
   */
  test('RandomAndSystematic_SecondDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, pyramid, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 183) // Theoretical value: 174, error: 5.17%
    testCurveAverage(curveMetrics, 54.93217296788474) // Theoretical value: 54.31160053895574, error: 1.14%
    testCurvePeak(curveMetrics, 111.16981119013484) // Theoretical value: 108.33518183950437, error: 2.62%
    testCurvePeakPosition(curveMetrics, 0.005494505494505495) // Theoretical value: 0.5202312138728323, error: -98.94%
    testCurve(curveMetrics, [91.97988911820592, 111.16981119013484, 55.839593408234606, 0, 0, 0, 0, 0, 0, 0, 0.06390730074762681, 3.856544518615088, 6.32058149282899, 8.846439431886255, 9.008396283711535, 9.389398464091158, 10.19383564524575, 12.099072276324446, 14.414379446209312, 15.321617903838382, 15.441652637518775, 14.889802420760974, 15.046631850801413, 16.66177983348136, 18.66795323737923, 19.833976355573977, 21.586698366880743, 22.543615854768916, 23.765078333645054, 25.867432850271552, 28.6134006856082, 30.594265684553072, 31.502392358728894, 31.740159556042133, 32.131101303426036, 33.848732382222764, 35.97079401383107, 37.68682118359327, 37.26353512558863, 36.61528947193867, 36.49949667351819, 37.71548598609349, 39.20160065951924, 40.203177720405606, 40.09610903842859, 39.48588406657246, 39.16977282160149, 40.51919701382185, 42.77966595566943, 44.773940208887545, 46.75228815192092, 48.12587017404042, 50.12492588722621, 52.77121231514775, 55.73594378636821, 57.906055455445895, 58.22630932841865, 58.49170985073705, 59.29887421944569, 60.82398375132017, 62.558144415420884, 63.43666137813462, 64.02503950744507, 64.02419017822525, 64.85162532229151, 67.6960079402588, 70.67855704246355, 73.57585382119807, 75.853331944043, 76.31227961281847, 77.84405742557264, 80.21629936144154, 83.11685896596042, 85.80249442443863, 86.07715965832155, 86.52320996739931, 87.70388758094619, 89.25218827215068, 91.42806462221291, 92.28872042751932, 91.64201692724619, 91.65682698061954, 91.96656035028728, 93.62206495105667, 95.6793646986411, 96.36459180963949, 96.81217396590662, 96.6562340494824, 96.95996541943289, 98.72422702948067, 100.56800392616034, 101.253260672985, 101.31439840907737, 99.86345445772815, 99.73977124733223, 100.41642413755642, 102.3739969912072, 103.73534475674768, 103.73232146007581, 103.09395790599505, 102.86201855923456, 103.46029452734764, 105.09443861808651, 105.74249698340569, 104.70193228150461, 103.27374350236833, 101.23853471718171, 101.10009841170492, 100.60045774646716, 100.30367951885087, 97.41240794677306, 94.14420023593301, 92.24509233561734, 91.19969551721441, 90.44546346491452, 89.17891942044525, 86.78915426176823, 84.66685877481228, 83.45670868073299, 83.35494290693167, 84.47981268366694, 84.19507061988894, 83.46838966266141, 82.25168022797521, 81.12673278292414, 81.50046192544328, 82.06024761919892, 81.50325089618482, 79.14102902239728, 75.9630199603675, 73.34100578283066, 71.94141637998595, 71.27139483860795, 69.62937004170183, 66.84945272851863, 63.32942199232532, 60.719293223462266, 59.59587070383907, 59.11557438080773, 58.012440479000205, 56.19353209357234, 53.66495289544374, 52.66489646143201, 52.42732600747191, 52.49024153053697, 52.490384903758525, 50.42719090084794, 47.804077677496906, 45.56804480386622, 44.80153815986113, 45.23276834051554, 45.38451775454156, 43.37761679925702, 41.334171189904644, 39.76140998334363, 39.93442808717386, 41.007353449172484, 40.56001159433094, 39.0337898065349, 36.437509886562765, 34.310578561805194, 32.52092479081761, 31.55525561555358, 29.343994095873033, 27.155020591963854, 24.481957260936557, 22.031063863342766, 21.77345584514879, 22.745560046624426, 22.53292113661829, 20.903908075775693, 18.542200298948206, 16.30411100444533, 15.841623756179645, 15.673448086013252, 14.703960116789942, 11.454826448113215, 7.504702792290491, 4.442589410103896, 3.3318003034072525, 3.0112466296316134, 2.5331431511738067, 1.611849486449685])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_02 'Parabola'
   */
  test('RandomAndSystematic_SecondDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, parabola, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 194) // Theoretical value: 182, error: 6.59%
    testCurveAverage(curveMetrics, 51.54245402116095) // Theoretical value: 51.55427781937261, error: -0.023%
    testCurvePeak(curveMetrics, 113.08531981350677) // Theoretical value: 77.29859695091184, error: 46.30%
    testCurvePeakPosition(curveMetrics, 0.0051813471502590676) // Theoretical value: 0.5027624309392266, error: -98.97%
    testCurve(curveMetrics, [93.86879679648699, 113.08531981350677, 57.95804092400737, 0, 0, 0, 0, 0, 0, 0, 5.400589814575543, 9.718096694904531, 12.535711302974113, 15.447083464297998, 15.982594165589761, 16.681403302015383, 17.810968662731355, 19.971995321063762, 22.56468803912705, 23.75414353502174, 24.11983047334897, 23.769622535041922, 24.140520649384662, 25.910142231051747, 28.1333363277646, 29.463544845492024, 31.33841605388388, 32.41597415502064, 33.76854718745539, 35.961166606132515, 38.78094294070179, 40.81981942613498, 41.736664738389734, 41.96845859361872, 42.36837562982063, 44.10242561757306, 46.19840187750582, 47.862677687218195, 47.333162779021244, 46.56915310912152, 46.3238253484833, 47.40055854078823, 48.75320589875155, 49.53927158826477, 49.21017182926371, 48.352840842761374, 47.8033422054427, 48.910395046860685, 50.90479511947277, 52.611363795144776, 54.316065666849504, 55.39142185659262, 57.08036710622502, 59.39383510063313, 62.02755597522617, 63.83888266775682, 63.71747755025372, 63.51414004894421, 63.890317734564036, 64.95397732482044, 66.2435713210114, 66.61980718322702, 66.58492330237357, 66.00604300551039, 66.32072333759078, 68.65284536982332, 71.00573188635087, 73.35462791714647, 75.02710388212449, 74.89918355875751, 75.70799777244424, 77.33915280540849, 79.50793435450738, 81.44611142340408, 81.01784501412526, 80.74844066706743, 81.05970294134534, 81.7188747837789, 83.17093302525889, 83.24259863179091, 81.74648972889968, 80.79813833403192, 80.26458245202399, 81.08058181708984, 82.12139808734976, 81.89106042916754, 81.31682381614286, 80.15684259334755, 79.55693787139636, 80.21013256396634, 80.88608658865425, 80.56805261033352, 79.591870392696, 77.19506830407474, 76.06415896995021, 75.79176502933059, 77.0340392166358, 77.6819773485562, 77.2612346141905, 76.26024610060496, 75.76135015532888, 76.52480547508183, 78.47693818185586, 79.51285081483998, 79.3040718284401, 78.61636286704146, 77.36823251562434, 78.26330113677216, 78.73595383419091, 79.46393876280574, 77.65370959995394, 75.33231797051958, 74.43094111770245, 74.5000845308843, 74.75648127539532, 74.40386764220825, 72.94069994018344, 71.7915169690343, 71.55436825847305, 72.3153240350925, 74.41232873188073, 75.04215071045371, 75.08626310732606, 74.73104593648127, 74.42937344616537, 75.4195056342759, 76.75190109487758, 76.99756291133181, 75.34555093011213, 72.88852760159449, 70.94881526435249, 70.22250550482877, 70.1635717612431, 69.25722197953368, 67.17193841477156, 64.26643259964928, 62.19628523676943, 61.68850227297674, 61.68912289736375, 61.1341196806959, 59.827773406939535, 57.83898231941264, 57.314697455866344, 57.53085536264281, 58.039437203871614, 58.37008442510915, 56.68913165917102, 54.46559596391777, 52.620211303197486, 52.13741472822675, 52.89073716682039, 53.283082053996004, 51.512296341173396, 49.721518247399246, 48.40811641742016, 48.79248791041159, 50.071995652547876, 49.82110834479346, 48.453562089214884, 46.03816315314419, 44.09407106568634, 42.45461348009529, 41.592420840518656, 39.48144569920074, 37.34654172201665, 34.718224960309, 32.32102617435376, 32.05642404200998, 33.009885406220526, 32.73792992848419, 31.033840649084045, 28.59605129584008, 26.28234012325785, 25.68959145381504, 25.417436578590685, 24.309313433582744, 20.877802384497635, 16.764795424790773, 13.541249550200932, 12.228850188841976, 11.665575902015819, 10.912284422745213, 9.712243788048122, 7.2518513969698875, 5.693467169536995, 5.704986049159762, 5.636843308402733, 5.004909213053227, 4.220873863282902, 2.472922060963261, 1.790617871085197, 0.8546982152222824, 0.9430428221705024, 0.8147501892066464])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_03 'dromedaryLeft'
   */
  test('RandomAndSystematic_SecondDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryLeft, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 195) // Theoretical value: 187, error: 4.28%
    testCurveAverage(curveMetrics, 51.118316807353914) // Theoretical value: 49.91674021692051, error: 2.41%
    testCurvePeak(curveMetrics, 114.40088331600296) // Theoretical value: 73.85240674945928, error: 54.90%
    testCurvePeakPosition(curveMetrics, 0.005154639175257732) // Theoretical value: 0.3763440860215054, error: -98.63%
    testCurve(curveMetrics, [95.17760036752173, 114.40088331600296, 59.438629838271055, 0, 0, 0, 0, 0, 0, 0.7870515871389885, 9.187823519442487, 13.895274839624928, 16.97647131991017, 20.184240154838182, 20.983231054138095, 21.942878512983885, 23.329046177166475, 25.690153633888638, 28.48111008880202, 29.90054144206712, 30.474646995149655, 30.302982271476736, 30.858999462241165, 32.76640284521878, 35.183293857790574, 36.673461733771084, 38.68087953064534, 39.89311697761768, 41.391981156058115, 43.706321638142825, 46.632948425487896, 48.76291985624487, 49.74333375827929, 50.032056326640266, 50.49461098365304, 52.30862464467216, 54.45266442387896, 56.13851130592816, 55.59681983542929, 54.81923102214872, 54.55401664521793, 55.611114625036635, 56.94741360761055, 57.673460591667244, 57.27142642405922, 56.330028449234035, 55.711107614447464, 56.74163965321278, 58.66385730393243, 60.28301821941305, 61.891351716280724, 62.856455304537896, 64.43376890498833, 66.61212773474644, 69.12120353015662, 70.77906408453157, 70.47371169484401, 70.05489657868817, 70.24098733559822, 71.0980522340722, 72.17260732576794, 72.30123887774036, 71.9649054751034, 71.09958608997982, 71.17201925895472, 73.2606851475157, 75.35442839291426, 77.44948115086002, 78.84162658191705, 78.43312380282642, 78.90552909445368, 80.19560481287442, 81.98467722006117, 83.56484436204332, 82.79006606541896, 82.15215195312985, 82.02317349670635, 82.24558518967342, 83.29612836911909, 82.95908674393795, 81.0040454887064, 79.55797135008281, 78.59285477833858, 78.9443990653306, 79.50479253314182, 78.7754019196031, 77.63361821856914, 75.94339921976245, 74.81602137361286, 74.90411672190179, 74.96699159037027, 74.11534566560913, 72.54977234695961, 69.67175933458658, 67.99376638703589, 67.18409454909958, 67.8646843884539, 67.90385566533521, 66.8597512431229, 65.12191927187895, 63.96928676277153, 64.07450222264694, 65.38303393369, 65.65376075311264, 64.70162340296719, 63.21109500568891, 61.196693539163796, 61.21254242387522, 60.96977865190669, 60.985519752025716, 58.396006652966626, 55.36307853105571, 53.64697780948131, 52.77127448594372, 52.17675390356781, 51.08733457411568, 48.857484661255995, 46.88451397318175, 45.79051482235373, 45.86056111661752, 47.37891400129196, 47.5226775511957, 47.317853964866394, 46.76322270859923, 46.554222146295125, 47.93124087547577, 49.91435078876685, 50.998284107779874, 50.42049871699177, 49.21091593606456, 48.62713146308417, 49.43825735930737, 50.73621652054933, 51.476543342617425, 51.0683326986634, 49.83661576892598, 49.06716527196916, 50.080921943282235, 51.30167649028846, 51.995866550281775, 52.15810553038587, 51.53576659403822, 52.081426528553315, 53.515571303051935, 55.35198950172409, 56.680961627969886, 56.15068582270652, 54.9273866660573, 54.22048584201019, 54.64623645474261, 56.412258033254744, 57.67830700434724, 56.66618652299151, 55.65162166249421, 55.28431596250536, 56.38827256214101, 58.28894395177493, 58.805652026281834, 57.989315906201035, 56.25148448295621, 54.978180033617164, 53.92375043668779, 53.52591852259164, 51.89493634057106, 50.120749006114856, 47.84173201624735, 45.79053315112275, 45.75888504788716, 46.951088103414904, 46.82449690348216, 45.23757212059464, 42.915706406777794, 40.67471635755452, 40.07445410722201, 39.81320759636419, 38.66634341585047, 35.075811400023824, 30.840519002498034, 27.48318149282165, 25.946968686016934, 25.108786803218916, 24.02064272387311, 22.454376490984096, 19.584814639867215, 17.651043678560242, 17.20063322310722, 16.618143612358168, 15.391625928595435, 14.059762678326313, 11.654382278324004, 10.37990876062309, 8.656275159815358, 7.95840594058478, 7.028995407666078, 2.734455112720235])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_04 'dromedaryRight'
   */
  test('RandomAndSystematic_SecondDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryRight, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 194) // Theoretical value: 186, error: 4.30%
    testCurveAverage(curveMetrics, 51.35557792196277) // Theoretical value: 50.25793804487598, error: 2.18%
    testCurvePeak(curveMetrics, 116.30593027788302) // Theoretical value: 71.76586818655701, error: 62.06%
    testCurvePeakPosition(curveMetrics, 0.0051813471502590676) // Theoretical value: 0.6270270270270271, error: -99.17%
    testCurve(curveMetrics, [97.06219171170022, 116.30593027788302, 61.587318650734076, 0, 0, 0, 0, 0, 0, 5.4215738234173045, 14.195111870257847, 19.337717224911195, 22.743639889112373, 26.268900063996664, 27.299307194916477, 28.526534177307262, 30.13791812380775, 32.617204374312145, 35.50932201831857, 37.04249232036095, 37.67317360712706, 37.50951768345682, 38.098452146588514, 40.00338027044893, 42.417590076956316, 43.83933418216898, 45.720917230129515, 46.802913103066864, 48.15187250713549, 50.25519289712059, 52.97185992779726, 54.90050250067022, 55.59488029389072, 55.56437992825817, 55.68695551115082, 57.14410270974563, 58.913335255903725, 60.24472064718206, 59.3036352605656, 58.054907610517034, 57.300551937636996, 57.8256461311584, 58.65359459853141, 58.71597356193057, 57.682786023783855, 56.168596339255394, 54.918945448531574, 55.258466855362876, 56.53170365390139, 57.422411981104176, 58.25099955954138, 58.458844740632024, 59.194929192313495, 60.42160760189469, 61.90778778936189, 62.67559560921615, 61.4198250583608, 59.92879146509188, 59.005693007630995, 58.73647888347432, 58.5938285470447, 57.59002667242549, 56.011279822846944, 53.878581002743275, 52.74062388561455, 53.565061826912654, 54.49000049179631, 55.31374312108785, 55.4913022159416, 53.96747606392647, 53.33635606270627, 53.65699560429576, 54.69812867368135, 55.64584897760996, 54.62332937346228, 53.70599768532034, 53.55732023893657, 54.10336532896162, 55.44018685264976, 55.66478594836572, 54.63830924280129, 54.2256381607267, 54.3598467198007, 55.927327453481034, 57.86886562272754, 58.48334761344167, 58.77490539550734, 58.45942441843208, 58.564152963118694, 59.99520944251838, 61.54236715847872, 61.97939551711797, 61.763690248943604, 60.018227234713414, 59.55968969588755, 59.99363772637764, 61.890946243108196, 63.318523495368446, 63.67533710702062, 63.4837986092219, 63.70900096846183, 65.10991980059428, 67.6958614392746, 69.50806859520078, 69.95449457157413, 70.00454377689815, 69.41354864535994, 70.90229071272488, 71.93549272505528, 73.20859778697736, 71.9287784740197, 70.12199525986291, 69.75438358883048, 70.40022397394114, 71.16813552636458, 71.27009824223838, 70.25259581081924, 69.57689761901382, 69.81660611131285, 71.02667263641956, 73.58768926790488, 74.65282399682293, 75.09201406514283, 75.15105736115699, 75.27334725195222, 76.56472901967605, 78.267258526904, 78.88940205753026, 77.60694398256277, 75.50028194195669, 73.9072487917114, 73.52216183577038, 73.7398157422455, 73.18579545849525, 71.44721405534582, 68.8909193077641, 67.06473178885459, 66.84852691371299, 67.06400661744352, 66.73985189089265, 65.65921540161756, 63.905938166049204, 63.57328434526854, 63.98509304850413, 64.68199284000866, 65.14722937919313, 63.62409806186994, 61.581611592439614, 59.9276220724395, 59.55952959463079, 60.435633040919086, 60.92312886410127, 59.23734197836459, 57.53663956228679, 56.348465940106855, 56.7935798631938, 58.1262721806555, 57.92006016911244, 56.58601454878814, 54.21178195952078, 52.32178327299733, 50.70759912140275, 49.84797606402403, 47.73222401513517, 45.570064881170296, 42.909032926222736, 40.488069321210716, 40.15965076165258, 41.03452309957063, 40.66180441314999, 38.84617105099879, 36.318105864476, 33.906696510649574, 33.174686382648794, 32.77029679870576, 31.51645982179069, 27.904455119170056, 23.633199551893973, 20.23544201737122, 18.72780585144819, 17.950126635094403, 16.962882364817627, 15.542351517193284, 12.830036113511532, 11.039919977682699, 10.804906410440378, 10.46188688601146, 9.525311940866645, 8.494237255359264, 6.436027043398138, 5.47383084793599, 4.186528341252052, 3.8958422332305767, 3.4107307256833583])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_05 'Camel'
   */
  test('RandomAndSystematic_SecondDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, camel, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 196) // Theoretical value: 191, error: 2.62%
    testCurveAverage(curveMetrics, 50.83456425383553) // Theoretical value: 49.100925882880986, error: 3.53%
    testCurvePeak(curveMetrics, 118.59929648745242) // Theoretical value: 79.57060560829436, error: 49.05%
    testCurvePeakPosition(curveMetrics, 0.005128205128205128) // Theoretical value: 0.23684210526315788, error: -97.83%
    testCurve(curveMetrics, [99.31573499359784, 118.59929648745242, 64.19918977686814, 0, 0, 0, 0, 0, 0.798424120794183, 11.796086709771233, 21.15647914845448, 27.0174374986028, 30.999656985185105, 35.104429840788946, 36.676839495280625, 38.4416606013084, 40.586352827058086, 43.51898817569678, 46.84967890701301, 48.89646888525164, 50.01302956383797, 50.28390884836631, 51.35222842149733, 53.64163977914427, 56.51635692851215, 58.34005169419151, 60.565253393424605, 62.03304947560109, 63.77895382627656, 66.24236789470578, 69.28356967728789, 71.49648072986541, 72.43948172056827, 72.65335601697174, 73.04275289613923, 74.79781404942379, 76.80518714756647, 78.3065222381219, 77.4893989879637, 76.38007579111469, 75.75126668649231, 76.41761676710554, 77.38489303764139, 77.54486693787874, 76.56150342834552, 75.08916496057915, 73.89937959829705, 74.31616692737882, 75.65560081760609, 76.59574408157988, 77.4352441702167, 77.63637791941154, 78.40297647298785, 79.63538014563893, 81.10542891013128, 81.83377729998121, 80.43172750164746, 78.81049217008031, 77.78273212818593, 77.3917206253661, 77.08772343011759, 75.90289015933386, 74.09581936906254, 71.72204673496087, 70.39002418807192, 71.04625041622216, 71.81570658512646, 72.40940118002291, 72.38909753207793, 70.44986738936481, 69.28271488841884, 68.81979140673737, 68.78716330207764, 68.72531332621948, 66.17388919187836, 63.69806863012528, 61.59467029804092, 59.76861508583442, 58.626001311902066, 56.31492810544849, 52.22163757058069, 48.52193001376721, 45.482613454532725, 43.66386599741992, 41.924106487446124, 38.71550608651644, 35.03002408746882, 30.93728104017823, 27.3219120135679, 24.6949307890778, 22.15864389901497, 18.65893799126413, 14.392128532934812, 9.378205414673232, 5.226053401011613, 2.279203587298003, 1.4012402011720169, 0.10013458639779127, 0, 0, 0, 0, 0, 2.1636844339436876, 4.445057033913786, 6.019660148362549, 7.29692972140171, 11.079479286668699, 14.559499833750708, 18.356116577949525, 19.743287997157466, 20.109515679022742, 22.068542514507165, 25.216396591866506, 28.378711313917975, 30.72711362559171, 31.92687811917148, 33.37565396015332, 35.905333425054465, 39.26603423541294, 44.16516340161603, 47.38037372908222, 49.92365547297966, 52.0111530956851, 54.13754071704198, 57.21427290359583, 60.91167155716697, 63.54520676834495, 63.997043670146724, 63.752642941602105, 64.01268836061129, 65.39842211302668, 67.0479100284753, 68.26971475202762, 68.15646032171813, 67.27399301760359, 66.83453685124708, 68.05524399172836, 69.40850873040498, 70.2767061051343, 70.59304147298447, 70.17020491630495, 70.82995719771442, 72.37139679551366, 74.27120600302987, 75.63038068969855, 75.10585552666466, 73.94478334110258, 73.30313872827513, 73.770484277872, 75.51775366212385, 76.75854050916658, 75.7125346653059, 74.67319778246662, 74.31873045218647, 75.36188545208235, 77.14888144557864, 77.55508745102519, 76.6489843108074, 74.80416387614672, 73.44454849098547, 72.2556795599259, 71.70391658347812, 69.8938005685002, 67.92110509182447, 65.43282421811833, 63.197733305185814, 62.91312164032547, 63.81148443570511, 63.36217320374411, 61.43315760466731, 58.82711765021494, 56.296858512640114, 55.32278084896033, 54.67671635768438, 53.14511571298805, 49.11788727481052, 44.4939690344362, 40.70016148235477, 38.708961624890804, 37.338475381871, 35.72517663330808, 33.595898739148275, 30.16809492105236, 27.709046406363754, 26.73969916686317, 25.59228027729145, 23.798694769846023, 21.868322972948565, 18.782454349868456, 16.92035957150706, 14.51180434507037, 13.147002677889867, 11.547701563363963, 6.5826059602848375, 1.6782494248915936])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_06 'Alps'
   */
  test('RandomAndSystematic_SecondDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, alps, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 195) // Theoretical value: 187, error: 4.28%
    testCurveAverage(curveMetrics, 51.072276497869524) // Theoretical value: 49.984083689549834, error: 2.18%
    testCurvePeak(curveMetrics, 114.85381035340023) // Theoretical value: 87.16761571865061, error: 31.76%
    testCurvePeakPosition(curveMetrics, 0.005154639175257732) // Theoretical value: 0.5053763440860215, error: -98.98%
    testCurve(curveMetrics, [95.63004478204938, 114.85381035340023, 59.93033631660614, 0, 0, 0, 0, 0, 0, 1.4659431881697886, 9.848845221947244, 14.503021946386278, 17.54151888167344, 20.695524795977935, 21.396572137752315, 22.255171794859507, 23.535955595942273, 25.748568078834396, 28.372753073589266, 29.593964952226944, 29.931618061259982, 29.50790651133325, 29.830312237432857, 31.531858190760175, 33.639797563932134, 34.80776269367274, 36.46347225325476, 37.31213631506188, 38.41250897335526, 40.291069131967916, 42.80617251539879, 44.55936412626012, 45.10136279670631, 44.92309153715122, 44.883483579419085, 46.16401304432842, 47.8058220181275, 49.03244695139438, 48.014985572923266, 46.68006146304657, 45.84786504157948, 46.2850845530249, 47.026080543627536, 47.02720403070764, 45.96228092923891, 44.42019033745447, 43.13708259608079, 43.42534858188411, 44.65822199707758, 45.518852976677714, 46.341844846726374, 46.56404501996763, 47.28762804427684, 48.64333387919494, 50.31288587831044, 51.338176778618156, 50.53188393103221, 49.720002960947824, 49.50465972700641, 50.28056194050862, 51.41596749942923, 51.91811059260074, 52.4523159770919, 52.44787025524455, 53.46599812148365, 56.665862340886285, 60.01528680990148, 63.351699891514855, 66.12993539938236, 67.00262834468927, 68.97858830868786, 71.71773847951783, 74.97943412316799, 77.94872851700994, 78.36164238570238, 78.94843949205084, 80.237861411957, 81.81782262183738, 83.9987590188039, 84.83831270007244, 84.01339030055988, 83.8092538620161, 83.89280451977586, 85.28789287988413, 86.94564173479762, 87.27235992349944, 87.22550059694319, 86.62791380159284, 86.44902096020337, 87.50335610671091, 88.61794867513035, 88.6678673602153, 87.98351978742686, 85.82260206942267, 84.94300548264007, 84.87743644351967, 86.25051750833724, 87.02391784845383, 86.67264879344889, 85.74344675152993, 85.30464927785059, 86.0619215513902, 87.96010222672425, 88.9016503276589, 88.522127434721, 87.67804373209908, 86.24559106173486, 86.88495947349712, 87.07814647332766, 87.50378389216434, 85.33603602421516, 82.67975009296434, 81.39955060618352, 80.93184276253707, 80.69103822260244, 79.87131811727586, 77.83284618766228, 76.08687078927201, 75.21939642638017, 75.30314423545269, 76.70259931734958, 76.624968757256, 75.9651411083493, 74.7750775487829, 73.62970330410565, 73.82898874115564, 74.25227648490501, 73.54732924134366, 70.86806030043886, 67.332519736359, 64.30122461741213, 62.45218885810371, 61.33517350204599, 59.18438568962141, 55.92462005131738, 52.003021325678255, 49.03731252074653, 47.836206958069496, 47.16160123296048, 46.10621672458853, 44.85662712507322, 43.02745536418107, 42.57614357992351, 43.28769396644041, 44.37047637264978, 45.46168397751167, 44.80112518869212, 43.438407863826505, 42.42278909889333, 42.78845861550965, 44.547251182580624, 45.825931116612225, 44.834859735396144, 43.835682885854716, 43.46040215953748, 44.60212789720428, 46.583609070115024, 47.17082436862276, 46.41193790687421, 44.74197011416161, 43.52330878664862, 42.55294853012473, 42.25073542215613, 40.7304718297162, 39.078563430081886, 36.950140934522345, 35.01537288233389, 35.14269251703205, 36.510379485632996, 36.58651152414409, 35.21323627101801, 33.06601678179592, 31.003233216934866, 30.632626164565416, 30.589366713456748, 29.6744168035991, 26.348230459412196, 22.329917789062563, 19.24054357303697, 17.985924194540882, 17.449807151941563, 16.68371234728786, 15.441264937836541, 12.914715743556826, 11.294939439801732, 11.163790668003323, 10.949574384110678, 10.109693311264303, 9.124593314088914, 7.106291581728783, 6.175787727746344, 4.874692149135721, 4.5545835877362375, 4.030246704702606, 0.1611852525483393])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_07 'ArtificialStroke'
   */
  test('RandomAndSystematic_SecondDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, artificialStroke, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 179) // Theoretical value: 176, error: 1.70%
    testCurveAverage(curveMetrics, 56.23713145886121) // Theoretical value: 53.717078581905405, error: 4.69%
    testCurvePeak(curveMetrics, 113.93977551739786) // Theoretical value: 90.61841383116625, error: 25.74%
    testCurvePeakPosition(curveMetrics, 0.0056179775280898875) // Theoretical value: 0.5257142857142857, error: -98.93%
    testCurve(curveMetrics, [94.71835801403275, 113.93977551739786, 58.9219258826895, 0, 0, 0, 0, 0, 0, 0, 8.033225823391579, 12.65556971573638, 15.681214137099657, 18.828037945184107, 19.589888022035808, 20.510321252788554, 21.85888315982127, 24.20940310676599, 26.995188556279494, 28.40985188712751, 28.99510235450285, 28.846446738087543, 29.4186968093827, 31.346681689700777, 33.79089463104609, 35.32651691801207, 37.39371306203496, 38.66480827334198, 40.23341315100974, 42.63436082478409, 45.64531203699013, 47.85475730356806, 48.939125542458115, 49.34217339179587, 49.907081893053764, 51.84437547202566, 54.117704587675966, 55.923101673000275, 55.52164439156843, 54.90026003229241, 54.7956752287218, 56.02868080840427, 57.53153938740116, 58.47384468517191, 58.27424574414005, 57.54867731052725, 57.15563191638753, 58.412953621874074, 60.56394761483787, 62.417155048377666, 64.25155808106683, 65.45664667896159, 67.30474277214898, 69.76692816492618, 72.54498395289123, 74.47231733992794, 74.45412822500131, 74.35639465018602, 74.85038251365933, 76.03295428849304, 77.42789825586264, 77.89237004416674, 77.94431157206589, 77.45108782445524, 77.85195744324004, 80.3085390897079, 82.79620538664315, 85.25554670863836, 86.99736916544308, 86.93524897268121, 87.86049294922776, 89.62642075243419, 91.91026446700141, 93.95609667784615, 93.57795701978858, 93.36366209602598, 93.76981699403824, 94.52536881676836, 96.05302835015902, 96.17028107839705, 94.69880305172265, 93.78012057013514, 93.28276325732286, 94.16828868270309, 95.27387930402627, 95.05653301236227, 94.485366526026, 93.33665666514258, 92.75180792176849, 93.45084070139633, 94.16624972600074, 93.85680191451216, 92.8445762357829, 90.39822936562554, 89.24723285622609, 88.92881722125321, 90.07982131203177, 90.57188681106321, 89.84593101960978, 88.42247406705594, 87.51472460823952, 87.76975119156303, 89.16097829857462, 89.4827660993915, 88.40729277165052, 86.85832543019865, 84.73408523124448, 84.6757163247635, 84.29527483339419, 84.16461172597026, 81.41753582048925, 78.25677245550716, 76.49123599262772, 75.64109127858653, 75.07685040146019, 73.98134552944424, 71.76619179640758, 69.8101737380886, 68.78110951100186, 68.87563031401447, 70.26265423940988, 70.20240027121712, 69.65823661765987, 68.62029925741429, 67.65317497256048, 68.17385324805086, 68.94285704898893, 68.61991708859469, 66.41297024825624, 63.38036463632892, 60.90663221467113, 59.664655512107146, 59.18440160338525, 57.77634541139114, 55.188381175658016, 51.81440595099765, 49.3414773932781, 48.3945711462455, 48.081737141210304, 47.179478129993335, 45.55411699774779, 43.207080437439124, 42.37225691928316, 42.32010653088976, 42.580949558511044, 42.74600012047479, 40.873686712587805, 38.40973542913721, 36.33454099096526, 35.72011943688807, 36.34894053521779, 36.66341922837552, 34.819950689260615, 32.94871081949495, 31.538108290378645, 31.89095850423929, 33.15783004436802, 32.912206874529126, 31.55680884034842, 29.14664240148996, 27.181205011780346, 25.569891291521657, 24.769363992563765, 22.738852624451688, 20.717626568042558, 18.23547312889234, 15.945850906769993, 15.862241557050146, 17.03043573080418, 17.008313230463237, 15.573094113919407, 13.398720358935998, 11.321751667011906, 11.046012078017405, 11.048342706134298, 10.257894551365398, 7.1707360950055605, 3.3643908257134187, 0.47168295989397696])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Basic_Theoretical_08 'cleanSimulatorDrive'
   */
  test('RandomAndSystematic_SecondDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 194) // Theoretical value: 182, error: 6.59%
    testCurveAverage(curveMetrics, 51.54245402116095) // Theoretical value: 51.55427781937261, error: -0.023%
    testCurvePeak(curveMetrics, 113.08531981350677) // Theoretical value: 77.29859695091184, error: 46.30%
    testCurvePeakPosition(curveMetrics, 0.0051813471502590676) // Theoretical value: 0.5027624309392266, error: -98.97%
    testCurve(curveMetrics, [93.86879679648699, 113.08531981350677, 57.95804092400737, 0, 0, 0, 0, 0, 0, 0, 5.400589814575543, 9.718096694904531, 12.535711302974113, 15.447083464297998, 15.982594165589761, 16.681403302015383, 17.810968662731355, 19.971995321063762, 22.56468803912705, 23.75414353502174, 24.11983047334897, 23.769622535041922, 24.140520649384662, 25.910142231051747, 28.1333363277646, 29.463544845492024, 31.33841605388388, 32.41597415502064, 33.76854718745539, 35.961166606132515, 38.78094294070179, 40.81981942613498, 41.736664738389734, 41.96845859361872, 42.36837562982063, 44.10242561757306, 46.19840187750582, 47.862677687218195, 47.333162779021244, 46.56915310912152, 46.3238253484833, 47.40055854078823, 48.75320589875155, 49.53927158826477, 49.21017182926371, 48.352840842761374, 47.8033422054427, 48.910395046860685, 50.90479511947277, 52.611363795144776, 54.316065666849504, 55.39142185659262, 57.08036710622502, 59.39383510063313, 62.02755597522617, 63.83888266775682, 63.71747755025372, 63.51414004894421, 63.890317734564036, 64.95397732482044, 66.2435713210114, 66.61980718322702, 66.58492330237357, 66.00604300551039, 66.32072333759078, 68.65284536982332, 71.00573188635087, 73.35462791714647, 75.02710388212449, 74.89918355875751, 75.70799777244424, 77.33915280540849, 79.50793435450738, 81.44611142340408, 81.01784501412526, 80.74844066706743, 81.05970294134534, 81.7188747837789, 83.17093302525889, 83.24259863179091, 81.74648972889968, 80.79813833403192, 80.26458245202399, 81.08058181708984, 82.12139808734976, 81.89106042916754, 81.31682381614286, 80.15684259334755, 79.55693787139636, 80.21013256396634, 80.88608658865425, 80.56805261033352, 79.591870392696, 77.19506830407474, 76.06415896995021, 75.79176502933059, 77.0340392166358, 77.6819773485562, 77.2612346141905, 76.26024610060496, 75.76135015532888, 76.52480547508183, 78.47693818185586, 79.51285081483998, 79.3040718284401, 78.61636286704146, 77.36823251562434, 78.26330113677216, 78.73595383419091, 79.46393876280574, 77.65370959995394, 75.33231797051958, 74.43094111770245, 74.5000845308843, 74.75648127539532, 74.40386764220825, 72.94069994018344, 71.7915169690343, 71.55436825847305, 72.3153240350925, 74.41232873188073, 75.04215071045371, 75.08626310732606, 74.73104593648127, 74.42937344616537, 75.4195056342759, 76.75190109487758, 76.99756291133181, 75.34555093011213, 72.88852760159449, 70.94881526435249, 70.22250550482877, 70.1635717612431, 69.25722197953368, 67.17193841477156, 64.26643259964928, 62.19628523676943, 61.68850227297674, 61.68912289736375, 61.1341196806959, 59.827773406939535, 57.83898231941264, 57.314697455866344, 57.53085536264281, 58.039437203871614, 58.37008442510915, 56.68913165917102, 54.46559596391777, 52.620211303197486, 52.13741472822675, 52.89073716682039, 53.283082053996004, 51.512296341173396, 49.721518247399246, 48.40811641742016, 48.79248791041159, 50.071995652547876, 49.82110834479346, 48.453562089214884, 46.03816315314419, 44.09407106568634, 42.45461348009529, 41.592420840518656, 39.48144569920074, 37.34654172201665, 34.718224960309, 32.32102617435376, 32.05642404200998, 33.009885406220526, 32.73792992848419, 31.033840649084045, 28.59605129584008, 26.28234012325785, 25.68959145381504, 25.417436578590685, 24.309313433582744, 20.877802384497635, 16.764795424790773, 13.541249550200932, 12.228850188841976, 11.665575902015819, 10.912284422745213, 9.712243788048122, 7.2518513969698875, 5.693467169536995, 5.704986049159762, 5.636843308402733, 5.004909213053227, 4.220873863282902, 2.472922060963261, 1.790617871085197, 0.8546982152222824, 0.9430428221705024, 0.8147501892066464])
  })
})

describe('Test of the Moving Regressor behaviour with random and systematic noisy data from known artificial curves, first derivative of the second integral, flanklength 12, with inflectionpoints', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_01 'Basic Pyramid'
   */
  test('RandomAndSystematic_Partial_FirstDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, pyramid, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.9809897076254) // Theoretical value: 114.96748951405847, error: 0.012%
    testCurvePeak(curveMetrics, 132.04908842148387) // Theoretical value: 131.91492269472104, error: 0.10%
    testCurvePeakPosition(curveMetrics, 0.915) // Theoretical value: 0.92, error: -0.54%
    testCurve(curveMetrics, [97.8690690879474, 98.2033476559488, 98.45157793876074, 98.13668220958127, 97.59733362481944, 97.14912276232872, 96.97871262871784, 97.07561953960322, 97.21383566246709, 97.28545236488966, 97.24969795439864, 97.16709832455923, 97.16583800175052, 97.29046795801301, 97.42493065716569, 97.46000771197457, 97.37863003548028, 97.3031910819809, 97.3593935914821, 97.52520646798843, 97.68383802017667, 97.73002699202078, 97.64903080076309, 97.58027784918383, 97.63358705605339, 97.80415030953185, 97.97815900533439, 98.04141471674941, 98.0027562711291, 97.96718281714769, 98.06568075886688, 98.29469823220684, 98.51324384319405, 98.63107954359788, 98.62271538625134, 98.61640176855587, 98.73489613685875, 98.97863570320449, 99.20887443680914, 99.33148558099262, 99.35189740141458, 99.37124567336073, 99.52633350575769, 99.80405938770278, 100.06278761296814, 100.2167536734322, 100.25665473601616, 100.27814672816602, 100.42934116395368, 100.69586348237536, 100.95890081099405, 101.11695384938757, 101.17557182390618, 101.24762699521605, 101.46709292083645, 101.81567022562082, 102.15939330511286, 102.38796822811, 102.49705838460174, 102.58350692347604, 102.80005801424821, 103.138167451417, 103.4429668276231, 103.65116967825652, 103.75292372687302, 103.85596338606378, 104.12126510501383, 104.50034590630881, 104.88363102981509, 105.15698356319284, 105.29448819960902, 105.43204478302493, 105.71597846284345, 106.12213009410218, 106.51395821489284, 106.80008234551259, 106.96894017126323, 107.13777667619453, 107.4695279571472, 107.9109525439478, 108.33800052600394, 108.65540180382521, 108.8255363489275, 108.99853277007077, 109.32922862191424, 109.79317126339328, 110.24503469271214, 110.58261218683504, 110.79731494628093, 111.0195244471812, 111.41350664870245, 111.93198732119924, 112.42722467592203, 112.79534275996355, 112.99908905783344, 113.21489938234186, 113.58081454727025, 114.09583238482065, 114.58509399503845, 114.95672038648517, 115.20830031169953, 115.46597204287798, 115.8866098904619, 116.43508477224384, 116.9454429962546, 117.33604111388723, 117.5694252805626, 117.79360535588242, 118.16825070323853, 118.65630753392739, 119.14763551256104, 119.50201893668287, 119.70352817761304, 119.90789093096225, 120.25715500674596, 120.72536563378962, 121.15999290143026, 121.44762371648184, 121.59136376840851, 121.73024954158016, 122.03574637806642, 122.47062563687902, 122.9201978621007, 123.2268830897194, 123.37449614810781, 123.52822965263832, 123.84276604404509, 124.28332951683376, 124.7046761154943, 124.96565217214449, 125.0787245719309, 125.1883018338973, 125.4461884112959, 125.84624241948248, 126.23229577389107, 126.46421050410532, 126.52867524432256, 126.58307974780844, 126.80124367689186, 127.15058996732658, 127.48381983220837, 127.67452514603421, 127.70367471133991, 127.74846022201802, 127.95587821240004, 128.30434292368034, 128.65766996145388, 128.85635119800668, 128.8835991542139, 128.89769025002775, 129.0667403091793, 129.35846172980877, 129.6474015850759, 129.7788385912024, 129.741497245635, 129.72540104158924, 129.875423137312, 130.17139537547646, 130.47525468348448, 130.62069443294922, 130.60167025063106, 130.5780983195722, 130.69392039213722, 130.9385367136494, 131.1700014536354, 131.2378088671763, 131.1490383365403, 131.05960374649055, 131.11539678061683, 131.34503286654376, 131.57806278099807, 131.66324621303656, 131.58926745572512, 131.52065728504184, 131.58905261188264, 131.79950063998058, 131.99091203891945, 132.01927598901415, 131.898598337701, 131.73955920241727, 131.72883468622757, 131.8908229381765, 132.0386037410851, 132.04908842148387, 131.90237147865608, 131.74015158058089, 131.7426873164052, 131.8898980562685, 132.02090954777975, 132.00223358635424, 131.82417578628602, 131.63830074306324, 131.59219763928428, 131.70910286229238, 131.8359831051783, 131.82141145185574, 131.6471464059535, 131.44767732149288, 131.40314857221574, 131.48655313020328, 131.5428537178112])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_02 'Parabola'
   */
  test('RandomAndSystematic_Partial_FirstDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, parabola, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.98080744646259) // Theoretical value: 114.96748951405834, error: 0.012%
    testCurvePeak(curveMetrics, 131.88205063245624) // Theoretical value: 131.73268862148728, error: 0.11%
    testCurvePeakPosition(curveMetrics, 0.945) // Theoretical value: 0.945, error: 0%
    testCurve(curveMetrics, [97.85883819946237, 98.19961163339836, 98.45364133133037, 98.14470837496621, 97.6134393851786, 97.17323860478494, 97.01382085242845, 97.12439733524667, 97.27766231449411, 97.36470392246049, 97.34699632593235, 97.28479890122146, 97.30604957864635, 97.45532733644335, 97.61541944686721, 97.67591455828773, 97.62248288215824, 97.57387236639471, 97.66007605648284, 97.85793236482806, 98.04853556274229, 98.12552874765977, 98.07666691987956, 98.04087008701354, 98.13062665418298, 98.3381106485756, 98.54824430238303, 98.64695587275713, 98.64444653341344, 98.64533872870908, 98.78228830099572, 99.05023182689685, 99.30735580286797, 99.46238346011442, 99.49052439482703, 99.52161293592569, 99.67917740852427, 99.96203515265923, 100.23097117385568, 100.38993125663522, 100.44578176796811, 100.50078561122984, 100.69239028557777, 101.00742252129048, 101.30215307029344, 101.48953410776761, 101.56007524782171, 101.61178251910741, 101.79459516070007, 102.09257143570322, 102.38536579889241, 102.57008033904661, 102.65347549685642, 102.75023002155181, 102.99339301876425, 103.36727358258551, 103.73549862119953, 103.98480515543943, 104.10884619563268, 104.20969719111643, 104.44117763150018, 104.79380596295212, 105.11252909470831, 105.32912095809156, 105.43495105966909, 105.54047651753311, 105.80860349016896, 106.18948060088047, 106.57396025578385, 106.84336113059268, 106.97269731685711, 107.10021662518903, 107.37215601935503, 107.7663367574165, 108.14464718716914, 108.40958362991067, 108.55340905397017, 108.69417421564624, 108.99627739030755, 109.40509523257673, 109.80112499481113, 110.08232607913058, 110.2098440069341, 110.33730265447838, 110.62169867614557, 111.03537852670291, 111.43527909550204, 111.71214432252972, 111.86233839945807, 112.01999297224613, 112.3424171954039, 112.78385572388392, 113.20469007426757, 113.49278129696341, 113.60837244772725, 113.72977668830087, 113.99968889611168, 114.41360514245387, 114.80150368308466, 115.06660598471068, 115.20997951271148, 115.36097297268722, 115.67359817669887, 116.11470262290715, 116.52451651533958, 116.82064565583418, 116.96350967346395, 117.0983767402257, 117.38958442165278, 117.80152253507296, 118.2170797690223, 118.50377541540306, 118.64278089305945, 118.78238520694228, 119.07118236518563, 119.48445552817704, 119.86295327638729, 120.10404862718539, 120.20602019748796, 120.30240154077461, 120.57121255063004, 120.97212044124532, 121.38854030047004, 121.66891981937289, 121.79361174874037, 121.92360233523995, 122.21708578284779, 122.6404505909245, 123.04367040500529, 123.29353571399446, 123.39954043883986, 123.5027511387108, 123.75728662238032, 124.15322427084041, 124.53826494713917, 124.7733091370274, 124.8453119600379, 124.90847048702177, 125.13638863633966, 125.49589839356047, 125.83841939024975, 126.04329922110546, 126.09142364104102, 126.15514877487131, 126.38406621164833, 126.75165313570045, 127.12496484067749, 127.34778285302615, 127.40320749701891, 127.44556948105159, 127.64437094385366, 127.96399415849932, 128.2804791619302, 128.44167819648845, 128.43809611679995, 128.45604585519467, 128.64099064818026, 128.97029632936153, 129.30715324294275, 129.4874384441404, 129.50553918153233, 129.52044444405047, 129.6744711185299, 129.95605446489992, 130.22375072319227, 130.32874686731398, 130.2792039090124, 130.22924904431403, 130.32444419604604, 130.59161010002688, 130.8613943925767, 130.98300868627177, 130.94614241814688, 130.91561214663085, 131.020642115674, 131.2658277767806, 131.4923077411997, 131.554752909407, 131.46793475125475, 131.34323492803736, 131.36594052604067, 131.55984546788991, 131.73794401337543, 131.7775924840689, 131.65856130948015, 131.52516061294668, 131.55367221814882, 131.72481712424025, 131.87895582604835, 131.88205063245624, 131.7230640024677, 131.55772411997705, 131.5290239588317, 131.661235996598, 131.8022398441119, 131.79733291620386, 131.6321552419963, 131.44138927683184, 131.40097483794463, 131.48671240791666, 131.54445481484555])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_03 'dromedaryLeft'
   */
  test('RandomAndSystematic_Partial_FirstDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryLeft, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 115.0596075565304) // Theoretical value: 115.04642546197536, error: 0.011%
    testCurvePeak(curveMetrics, 131.75584924160486) // Theoretical value: 131.5812256760497, error: 0.13%
    testCurvePeakPosition(curveMetrics, 0.975) // Theoretical value: 0.965, error: 1.04%
    testCurve(curveMetrics, [97.85170107030541, 98.19719192313562, 98.4547112822416, 98.15027081560348, 97.62482961637392, 97.19009912159969, 97.03781189715035, 97.15789665846677, 97.32165247464772, 97.41945298390904, 97.4144321658498, 97.36655360133896, 97.40383494321944, 97.57092254285304, 97.74880612929185, 97.82786824414922, 97.79474177198728, 97.76536004715692, 97.87262307024479, 98.09366212028566, 98.30743459976551, 98.40679873211083, 98.38155084208331, 98.37007476095081, 98.48690912931181, 98.72186222106058, 98.95879889566095, 99.08412051049514, 99.10893006975361, 99.13737973032683, 99.30370976860564, 99.60174112458547, 99.8886044627171, 100.072584901865, 100.12980089165964, 100.19078451893331, 100.3796487074587, 100.69408000727871, 100.99420709712169, 101.18292678187237, 101.26818693679195, 101.35286973869339, 101.57560068282606, 101.92256671763127, 102.24832342801555, 102.46500775624236, 102.56380144315393, 102.64358228434475, 102.85561956287818, 103.18337978675662, 103.50502387218718, 103.71667888103076, 103.82604490020825, 103.94922997578692, 104.21902083102391, 104.62094509796813, 105.01615800113808, 105.29023058501753, 105.43591811319483, 105.55839513144393, 105.81232726162473, 106.1877700306606, 106.52883717445954, 106.76454442685008, 106.8867172777804, 107.00841303195145, 107.29270919125297, 107.6905452604639, 108.09048763973954, 108.37295008949641, 108.51242666590778, 108.64985164396954, 108.93257901699178, 109.33713436274765, 109.72455227919001, 109.99424793898676, 110.13998813991654, 110.28180996314323, 110.58370483530415, 110.99246624559007, 111.38824061549894, 111.66631246796312, 111.7865839296463, 111.9060861651903, 112.18327648156742, 112.58788005736497, 112.9774592944984, 113.2384746014994, 113.37067734837669, 113.50911991922138, 113.81028263060071, 114.22864681434224, 114.62732014398915, 114.88801781547379, 114.97194392889088, 115.0603973536454, 115.29698419940466, 115.67692071875932, 116.0307029109113, 116.25709607507832, 116.35727432146305, 116.46295516872448, 116.72743301258002, 117.11884001876109, 117.48032688138343, 117.72109395334178, 117.80326249389394, 117.877987803866, 118.10455656569815, 118.44990014138178, 118.79968774682195, 119.01605312171705, 119.0796827289098, 119.14300945195092, 119.34863330574865, 119.6769394670635, 119.97159322692158, 120.12435204915171, 120.13308744068551, 120.13387024388757, 120.29638902224792, 120.58919598909323, 120.89871912134208, 121.07122921819553, 121.08392936593671, 121.10544427075551, 121.28429686988977, 121.59620050871672, 121.89900461113446, 122.05434672177131, 122.0740131151119, 122.09525338659728, 122.27436079112522, 122.59920651242439, 122.9217933584297, 123.10247299659835, 123.13019384392604, 123.15026295873666, 123.33864945522541, 123.66405633827827, 123.97258412783154, 124.1503306456196, 124.18515389245125, 124.23249779816314, 124.4509309145477, 124.81063483565379, 125.1758353770885, 125.39930728524314, 125.46702078132381, 125.52036093514087, 125.73458229256266, 126.07116446317642, 126.40141584526694, 126.58209147829865, 126.60982785641683, 126.65637904655593, 126.87170691440262, 127.23413104159773, 127.60250599484284, 127.82083485658917, 127.88181441924525, 127.94132381988805, 128.14130182097924, 128.46937570936464, 128.78140586103564, 128.9337474984029, 128.93699484666524, 128.9395150099518, 129.08910204346125, 129.40839490522094, 129.72966814348408, 129.90259449618657, 129.91963644794546, 129.94437525053593, 130.1047888757366, 130.40263667246825, 130.68208497597448, 130.79649296079262, 130.76312671837826, 130.69228074845455, 130.76742288192762, 131.01157896193533, 131.23761607216989, 131.32333153018192, 131.24902106294783, 131.1618268462392, 131.23337103094337, 131.4447908497814, 131.6378350124039, 131.67710070655315, 131.55049411075288, 131.4199160244285, 131.42137008070404, 131.57905038870757, 131.7436455286716, 131.75584924160486, 131.60572798694338, 131.42977994869074, 131.39681748790676, 131.48752755537183, 131.54809043959318])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_04 'dromedaryRight'
   */
  test('RandomAndSystematic_Partial_FirstDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, dromedaryRight, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.90197662965674) // Theoretical value: 114.88855356614154, error: 0.012%
    testCurvePeak(curveMetrics, 131.79818566394624) // Theoretical value: 131.65610105847173, error: 0.11%
    testCurvePeakPosition(curveMetrics, 0.945) // Theoretical value: 0.955, error: -1.05%
    testCurve(curveMetrics, [97.84280223371579, 98.19486186628322, 98.45735857431234, 98.1605342658831, 97.64371156919368, 97.21736592792323, 97.07564835808867, 97.20906179937006, 97.38752048997955, 97.50056075414759, 97.51309875780956, 97.48547116672323, 97.54473663648815, 97.73533921693448, 97.93649182439094, 98.04047456021227, 98.03304664894806, 98.02813127582262, 98.1615877794203, 98.41063980242755, 98.65215257364673, 98.77795731430281, 98.77894613606784, 98.79358814051663, 98.93872153278281, 99.20205973989746, 99.46701363141962, 99.61859004309875, 99.66900969083926, 99.72329344344266, 99.91522759978089, 100.2373956514311, 100.54859344072472, 100.75458900856229, 100.83137637118737, 100.9107375126822, 101.11816487673504, 101.44968409838016, 101.76630814463354, 101.96894828763706, 102.06550089544083, 102.16106266056931, 102.39111011995533, 102.74502442535568, 103.07666961223697, 103.29370809764998, 103.38928353533534, 103.46415998896936, 103.66804180034511, 103.98573551154178, 104.29719252003477, 104.49394625597844, 104.586122752937, 104.6913019369629, 104.93705593872278, 105.31176212790196, 105.67797661667173, 105.9163506676306, 106.02195748600744, 106.10067445141756, 106.30637211737812, 106.629609753968, 106.91998573882074, 107.0996943878588, 107.15848142681303, 107.21382714338614, 107.42150666125634, 107.73831039820179, 108.05346040431064, 108.24625027240845, 108.29338040750774, 108.33010157085386, 108.50587514467205, 108.79979350544775, 109.07734948441882, 109.23915409752962, 109.2710058612116, 109.29902864641986, 109.48625870890731, 109.78691166028746, 110.07732922122653, 110.25679823069603, 110.28799400364593, 110.3200791209866, 110.51016065507352, 110.83638234922019, 111.15236216943784, 111.35385003638514, 111.42900931883324, 111.510736860824, 111.7606417461962, 112.13594951450465, 112.48965556915554, 112.71616877180384, 112.77409133133318, 112.83751636382507, 113.04889908428603, 113.40835970417938, 113.74278544781903, 113.96192463067288, 114.06355102716076, 114.1721148062843, 114.44367133067507, 114.84763658024318, 115.21920252260915, 115.48303551388983, 115.59845487093853, 115.70566292041832, 115.96907557036272, 116.35527103289166, 116.7450825123114, 117.0130797440166, 117.13716532584039, 117.26123593504583, 117.53561762679757, 117.93519671196303, 118.3005382333408, 118.5319001105387, 118.6287555127123, 118.72092539120567, 118.98549206090988, 119.38303000028043, 119.79695680849113, 120.07988433761957, 120.20948865385938, 120.34416666613356, 120.64280022312917, 121.07153928765285, 121.48048437161975, 121.73848451286207, 121.85686297563659, 121.97318570907595, 122.24101381239569, 122.6494430548334, 123.04825817115872, 123.30069020414658, 123.39279312294039, 123.47650087311519, 123.72474280381725, 124.10383151486413, 124.46536437336951, 124.69136918332364, 124.76481663168909, 124.85328109393039, 125.10755031812785, 125.49845967848786, 125.8951517864453, 126.14349105180662, 126.22782730396699, 126.29882517321529, 126.52658217900051, 126.8735711667771, 127.2171930394326, 127.4064472823965, 127.43405933253973, 127.48289359817038, 127.69846527241961, 128.0569362762042, 128.42250555159416, 128.6322845278247, 128.6814740507688, 128.72830021632234, 128.91362225976667, 129.22499938855458, 129.52219628049983, 129.65698901052906, 129.63823123056687, 129.61942095467654, 129.74522659163787, 130.04145088258934, 130.33958872224943, 130.4887184217975, 130.48002102283897, 130.47847285681127, 130.61126598115712, 130.88239725889986, 131.1353757388925, 131.22310561630186, 131.16143758599083, 131.0621038252914, 131.10910235945113, 131.32603229989235, 131.5257371559446, 131.5858892240445, 131.48643966149143, 131.3735380627784, 131.42059271238236, 131.6090230339308, 131.77971701229967, 131.79818566394624, 131.65283511949153, 131.50210211261071, 131.48646711288873, 131.62918020129771, 131.77956192524852, 131.78106069542207, 131.6218001075762, 131.4368637370982, 131.39934618587492, 131.48729673038306, 131.54574661701048])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_05 'Camel'
   */
  test('RandomAndSystematic_Partial_FirstDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, camel, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.98106640030714) // Theoretical value: 114.96748951405844, error: 0.012%
    testCurvePeak(curveMetrics, 131.72634558789574) // Theoretical value: 131.52345475695174, error: 0.15%
    testCurvePeakPosition(curveMetrics, 0.975) // Theoretical value: 0.97, error: 0.52%
    testCurve(curveMetrics, [97.83284639654671, 98.19253818680701, 98.46074803075706, 98.17231222472013, 97.66589628100782, 97.249329262747, 97.12003684483284, 97.27053040461932, 97.46797914736962, 97.60114761516665, 97.63775321861962, 97.63759868384629, 97.72799460216181, 97.95188656173619, 98.1856819093435, 98.32532058317318, 98.35633181617942, 98.38797942825184, 98.56135520264252, 98.85477282135115, 99.14085349144793, 99.30969353970906, 99.35826847508251, 99.42236259593317, 99.62150544131921, 99.9397172492338, 100.25777913864259, 100.46349377926562, 100.56944469272624, 100.67980646405424, 100.9321222821021, 101.31684604241063, 101.68970699593493, 101.95631207988009, 102.09479827059148, 102.23849268782557, 102.5131752837066, 102.91318121187557, 103.29723117401909, 103.56497685221505, 103.72688592630054, 103.88854496819437, 104.18944627902282, 104.6160248673484, 105.01880315397385, 105.30407233414219, 105.46747564922629, 105.61071134476758, 105.88665390222434, 106.27837322105078, 106.66169605435566, 106.92698760730325, 107.08642843744732, 107.26036991407771, 107.57914352318925, 108.02862774443489, 108.46894220191278, 108.77605505310497, 108.94732791919074, 109.09235862969365, 109.36836024369437, 109.76271530257193, 110.1222395158323, 110.366426872013, 110.48599475185638, 110.60272867420379, 110.87575724353363, 111.26013245332157, 111.64099845224305, 111.89595769224931, 112.00160434684288, 112.10068800456946, 112.34378204727365, 112.69737087556028, 113.03471697367725, 113.2412742854308, 113.31045703217208, 113.37142082348024, 113.58192825079273, 113.89361433343663, 114.18906804484541, 114.35967083688175, 114.36082647420518, 114.35425752086913, 114.50085634552767, 114.7592691535564, 115.00636951983265, 115.10674330070536, 115.06520283277308, 115.02562798425275, 115.13251245788192, 115.34594181692837, 115.53952019990538, 115.57871117824018, 115.4314326895377, 115.27303312597239, 115.25092025275279, 115.36005496797459, 115.44761854520793, 115.39116729180512, 115.21377520065779, 115.04371479689986, 115.03388059289867, 115.1569650109887, 115.26881395635124, 115.27118566951765, 115.14552453295859, 115.02056599752679, 115.05869960598002, 115.24012002308626, 115.43496787685275, 115.51319280977106, 115.46329051268353, 115.41600003220462, 115.52260151029571, 115.76695050997512, 115.97904318584366, 116.07440178808535, 116.05307651527527, 116.02920781605854, 116.17843608655548, 116.47498053485927, 116.79129548140057, 116.9903715184164, 117.04721048503654, 117.11061411929423, 117.33920174597327, 117.70548124554404, 118.05832596444054, 118.27335087985382, 118.35949160439046, 118.44816216325748, 118.68922423886852, 119.07659971831373, 119.45690850554098, 119.70045527137731, 119.79734064383953, 119.88808134150948, 120.14448237064536, 120.53496296875369, 120.9079430596862, 121.15322594718852, 121.26072545976997, 121.381960504174, 121.67129595602316, 122.09840149903425, 122.52961981956796, 122.82068088029371, 122.96085025137026, 123.0885358494472, 123.37511126477267, 123.78006543420443, 124.17871793371555, 124.42829088099799, 124.52930952632401, 124.64977859708418, 124.93608326679862, 125.36641010980533, 125.80162102686069, 126.08679116844985, 126.21694082619129, 126.3472706000978, 126.61591109176999, 127.00846421663093, 127.3848790919712, 127.6013628280303, 127.66953847114898, 127.73806736213783, 127.9515913259049, 128.33137053579264, 128.71144257515436, 128.94094829352156, 129.01544359526378, 129.0993954453853, 129.3162602181947, 129.66618406388255, 129.99892254929858, 130.16358863016765, 130.17980934585816, 130.15878428272822, 130.28209325232046, 130.57083750777124, 130.84003746522157, 130.9647853460137, 130.9275927124723, 130.87901280210036, 130.98550480571896, 131.2274187009081, 131.45334951674204, 131.52234200895106, 131.42149997559608, 131.31755658173947, 131.34304270716254, 131.51909892658566, 131.7015655894595, 131.72634558789574, 131.58624418501412, 131.4200346079009, 131.3914662799978, 131.48320175950664, 131.54705911095985])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_06 'Alps'
   */
  test('RandomAndSystematic_Partial_FirstDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, alps, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.98085896496443) // Theoretical value: 114.9674895140584, error: 0.012%
    testCurvePeak(curveMetrics, 131.77471299741757) // Theoretical value: 131.63759875231406, error: 0.10%
    testCurvePeakPosition(curveMetrics, 0.975) // Theoretical value: 0.955, error: 2.09%
    testCurve(curveMetrics, [97.84962233493808, 98.19674410626675, 98.45571834299224, 98.15306340716941, 97.6296676194844, 97.19740389892287, 97.04789602158883, 97.17068419888402, 97.33738244031183, 97.43831016322916, 97.43636234640522, 97.39230596950429, 97.43214853980885, 97.60186442558997, 97.78237501438504, 97.86355608982012, 97.83187187430912, 97.8041057118769, 97.91241630209193, 98.133614293461, 98.3472369395783, 98.44607733767914, 98.41813539792335, 98.40293117948464, 98.51492440338396, 98.74414755666525, 98.9758378566118, 99.09391438555006, 99.10974581702857, 99.12912061526592, 99.28342269210147, 99.56661780950499, 99.83941862429884, 100.00767582618926, 100.04610118069225, 100.08547362977063, 100.25156843107034, 100.54056820350256, 100.81533682941732, 100.9775657809503, 101.033552218178, 101.08808586895074, 101.27414534407481, 101.58293888700683, 101.87040536226203, 102.04503326851672, 102.09837520439228, 102.13066060638823, 102.28978868746717, 102.56151484939144, 102.82834058441597, 102.9824522561727, 103.03285958029598, 103.09294686183614, 103.29088347650469, 103.61783394490091, 103.93479034750072, 104.12695250049966, 104.19291953574616, 104.2305439274507, 104.39747512029699, 104.68639103223595, 104.9415675274849, 105.10152968574079, 105.1560905552503, 105.21320437909445, 105.4354784214124, 105.77698407027847, 106.1263715656817, 106.36650525793323, 106.47205999472388, 106.57765868489489, 106.83244209296367, 107.21268050282924, 107.57782510429686, 107.838588674849, 107.98173069396398, 108.12416040167152, 108.42954471684467, 108.84605672455014, 109.24865287316689, 109.54070823917645, 109.68226785282465, 109.82508402872608, 110.12648625802741, 110.56004779104234, 110.9816085746, 111.28433800178763, 111.4610707246993, 111.64662291759264, 111.99999910520508, 112.4729840022395, 112.92479505269452, 113.24428225173627, 113.39366771380617, 113.549942839836, 113.85492418323891, 114.3048538464277, 114.72859584757117, 115.02954723230752, 115.20927565066013, 115.39691501310253, 115.74630695321193, 116.22405379929549, 116.66979509377062, 117.00030860085344, 117.17731850265011, 117.34644114951631, 117.6712473256539, 118.11496036986148, 118.56183239261823, 118.87580987913591, 119.04097863050248, 119.20843710133448, 119.52215424564, 119.95751996581777, 120.35865512948467, 120.61774522424953, 120.73545800711648, 120.84651763227689, 121.12655320167532, 121.53515773864076, 121.95765790002808, 122.23989545469102, 122.36329360134496, 122.4922489201904, 122.77943381188052, 123.19225213287373, 123.58605373858992, 123.82025988481126, 123.90567562497965, 123.98413998286365, 124.2059610249261, 124.56800565362377, 124.91448068244557, 125.10598414620623, 125.12773298234349, 125.13451695667125, 125.30350817086206, 125.60100285516558, 125.87981223204285, 126.02056924183154, 126.01052567881581, 126.01242073706771, 126.18088438322543, 126.49929909556585, 126.82441579692005, 127.00632707962647, 127.02448073941797, 127.03121238706322, 127.20030738169498, 127.49436334484804, 127.78212490325951, 127.9200024817996, 127.90221693397112, 127.90285136396072, 128.07390309840247, 128.39415768050176, 128.7210402336001, 128.8978870411806, 128.91594993975957, 128.93152678993545, 129.0889155079247, 129.37703188387098, 129.64912113620665, 129.76125445152266, 129.72421588636834, 129.68579536218044, 129.79548848958976, 130.0773137413584, 130.36217937380803, 130.50011978298832, 130.48158470352996, 130.46966246282142, 130.5955277991263, 130.86112712270645, 131.1074728232812, 131.19012632441274, 131.1259222361759, 131.0240367877378, 131.06970821294792, 131.2860150776266, 131.48550153427138, 131.54677924256276, 131.4493149297185, 131.33779178067135, 131.3874867375323, 131.578819789318, 131.75180460333635, 131.77329706466284, 131.6310082861248, 131.4837096865591, 131.4716362915696, 131.61746104482953, 131.77092781260254, 131.77471299741757, 131.6177694062451, 131.43504674718676, 131.39860303907554, 131.48743321772795, 131.54632343082045])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_07 'ArtificialStroke'
   */
  test('RandomAndSystematic_Partial_FirstDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, artificialStroke, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 116.59975024567692) // Theoretical value: 116.5863029221322, error: 0.012%
    testCurvePeak(curveMetrics, 132.19093287786762) // Theoretical value: 132.01143905307254, error: 0.14%
    testCurvePeakPosition(curveMetrics, 0.885) // Theoretical value: 0.905, error: -2.21%
    testCurve(curveMetrics, [97.85409926331461, 98.19793479651413, 98.454210666957, 98.14812662891823, 97.62060920831023, 97.18379207994583, 97.02890473497774, 97.14579942512852, 97.30604854773198, 97.40022490482926, 97.39110297520803, 97.33848908735987, 97.37095578849652, 97.53275763498486, 97.70539971091678, 97.77912135700134, 97.74038124861931, 97.70563111255025, 97.8072136581533, 98.02227198403622, 98.2301521223139, 98.32393072046955, 98.29337076856794, 98.27669739069839, 98.38804371128815, 98.61751032922955, 98.84896509234702, 98.96952136124078, 98.9897389977259, 99.01354779103399, 99.1755667250762, 99.46986979506164, 99.75288681974233, 99.93367835774833, 99.98897891270555, 100.04819903622221, 100.23536016815846, 100.54852902883928, 100.84733562151776, 101.03576247474696, 101.12138033232381, 101.206588236388, 101.43132041593306, 101.78045362820873, 102.1086798751405, 102.32868729891582, 102.43297724637257, 102.51855871349048, 102.73740308837966, 103.07295895775817, 103.40244689642606, 103.62302659168724, 103.74195240660289, 103.8753630844034, 104.15844344660663, 104.57327191368118, 104.98174520357405, 105.26983233492041, 105.43252619064012, 105.572822786197, 105.84600266218217, 106.24192522185724, 106.60279047938542, 106.85998076996118, 107.00565331276073, 107.15205859359213, 107.46430738948875, 107.89082890423377, 108.32061126295783, 108.63306695780906, 108.80386864104054, 108.97413608998775, 109.2920843841185, 109.7336329081995, 110.15905578534843, 110.46864958240957, 110.65571502525067, 110.84076039322875, 111.19096649147315, 111.64946470378639, 112.0950130265959, 112.42243015889889, 112.59353146803132, 112.76538273370679, 113.09861516671478, 113.5633289378805, 114.01356491433324, 114.33756652910391, 114.53246552330958, 114.73576618892366, 115.10866775470328, 115.60252118027407, 116.07484605130351, 116.41026615266813, 116.56984417996489, 116.73645926956648, 117.05642814162618, 117.52375086999044, 117.96429432480119, 118.27777714116584, 118.46425336219016, 118.65780406031766, 119.01502268573566, 119.5011014963903, 119.95294881207215, 120.28114035116567, 120.44752888077741, 120.60483153834109, 120.91812674486326, 121.35010569735066, 121.7859394076371, 122.08378829562835, 122.22539616438999, 122.36821763133996, 122.65922905016713, 123.07516894718599, 123.45584842982167, 123.6897693472431, 123.7772893135386, 123.8586096093571, 124.11175249841705, 124.49769549149806, 124.89952554487203, 125.15789481849278, 125.2541226717453, 125.35540400155355, 125.62037563172677, 126.01610956920533, 126.39170861568208, 126.60733788783494, 126.67311165780377, 126.73439330465942, 126.94732850945911, 127.30479463916706, 127.65022218841965, 127.84077820225666, 127.86218949901996, 127.87287118742772, 128.04940085201972, 128.3599826553264, 128.654268292659, 128.80698893776878, 128.7971429947357, 128.80251550113746, 128.97294272022503, 129.28618900361957, 129.60557913234263, 129.771190556678, 129.76392338310842, 129.7430383477789, 129.87874279242476, 130.13911823558306, 130.39642977589756, 130.49730097278157, 130.42897133484928, 130.38158575048328, 130.50249322707, 130.77090242185423, 131.04794604030735, 131.16744051419116, 131.1219444611105, 131.07157852437652, 131.16193556941434, 131.38330280723943, 131.59112893910404, 131.635626180956, 131.52457698649744, 131.41229535451328, 131.44662525939637, 131.65615080190526, 131.86980019899315, 131.93617170576496, 131.84395121432743, 131.75654529045465, 131.8079487089688, 132.0026897912111, 132.1781148036322, 132.19093287786762, 132.05605599123405, 131.8825468522049, 131.85807650784614, 132.0071214019047, 132.14249687329308, 132.14142284608872, 131.98441151464036, 131.81129181197548, 131.804758549054, 131.94370693948323, 132.06675640030704, 132.04116264524646, 131.8568059239213, 131.66411217780674, 131.61266829122604, 131.72452626126446, 131.84653911915723, 131.828726906811, 131.65151737138197, 131.44941529378386, 131.40350566010946, 131.4861491114739, 131.54163830854512])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_08 'cleanSimulatorDrive'
   */
  test('RandomAndSystematic_Partial_FirstDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 211, 63 / 86 / 200, cleanSimulatorDrive, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 201) // Theoretical value: 201, error: 0%
    testCurveAverage(curveMetrics, 114.98080744646259) // Theoretical value: 114.96748951405834, error: 0.012%
    testCurvePeak(curveMetrics, 131.88205063245624) // Theoretical value: 131.73268862148728, error: 0.11%
    testCurvePeakPosition(curveMetrics, 0.945) // Theoretical value: 0.945, error: 0%
    testCurve(curveMetrics, [97.85883819946237, 98.19961163339836, 98.45364133133037, 98.14470837496621, 97.6134393851786, 97.17323860478494, 97.01382085242845, 97.12439733524667, 97.27766231449411, 97.36470392246049, 97.34699632593235, 97.28479890122146, 97.30604957864635, 97.45532733644335, 97.61541944686721, 97.67591455828773, 97.62248288215824, 97.57387236639471, 97.66007605648284, 97.85793236482806, 98.04853556274229, 98.12552874765977, 98.07666691987956, 98.04087008701354, 98.13062665418298, 98.3381106485756, 98.54824430238303, 98.64695587275713, 98.64444653341344, 98.64533872870908, 98.78228830099572, 99.05023182689685, 99.30735580286797, 99.46238346011442, 99.49052439482703, 99.52161293592569, 99.67917740852427, 99.96203515265923, 100.23097117385568, 100.38993125663522, 100.44578176796811, 100.50078561122984, 100.69239028557777, 101.00742252129048, 101.30215307029344, 101.48953410776761, 101.56007524782171, 101.61178251910741, 101.79459516070007, 102.09257143570322, 102.38536579889241, 102.57008033904661, 102.65347549685642, 102.75023002155181, 102.99339301876425, 103.36727358258551, 103.73549862119953, 103.98480515543943, 104.10884619563268, 104.20969719111643, 104.44117763150018, 104.79380596295212, 105.11252909470831, 105.32912095809156, 105.43495105966909, 105.54047651753311, 105.80860349016896, 106.18948060088047, 106.57396025578385, 106.84336113059268, 106.97269731685711, 107.10021662518903, 107.37215601935503, 107.7663367574165, 108.14464718716914, 108.40958362991067, 108.55340905397017, 108.69417421564624, 108.99627739030755, 109.40509523257673, 109.80112499481113, 110.08232607913058, 110.2098440069341, 110.33730265447838, 110.62169867614557, 111.03537852670291, 111.43527909550204, 111.71214432252972, 111.86233839945807, 112.01999297224613, 112.3424171954039, 112.78385572388392, 113.20469007426757, 113.49278129696341, 113.60837244772725, 113.72977668830087, 113.99968889611168, 114.41360514245387, 114.80150368308466, 115.06660598471068, 115.20997951271148, 115.36097297268722, 115.67359817669887, 116.11470262290715, 116.52451651533958, 116.82064565583418, 116.96350967346395, 117.0983767402257, 117.38958442165278, 117.80152253507296, 118.2170797690223, 118.50377541540306, 118.64278089305945, 118.78238520694228, 119.07118236518563, 119.48445552817704, 119.86295327638729, 120.10404862718539, 120.20602019748796, 120.30240154077461, 120.57121255063004, 120.97212044124532, 121.38854030047004, 121.66891981937289, 121.79361174874037, 121.92360233523995, 122.21708578284779, 122.6404505909245, 123.04367040500529, 123.29353571399446, 123.39954043883986, 123.5027511387108, 123.75728662238032, 124.15322427084041, 124.53826494713917, 124.7733091370274, 124.8453119600379, 124.90847048702177, 125.13638863633966, 125.49589839356047, 125.83841939024975, 126.04329922110546, 126.09142364104102, 126.15514877487131, 126.38406621164833, 126.75165313570045, 127.12496484067749, 127.34778285302615, 127.40320749701891, 127.44556948105159, 127.64437094385366, 127.96399415849932, 128.2804791619302, 128.44167819648845, 128.43809611679995, 128.45604585519467, 128.64099064818026, 128.97029632936153, 129.30715324294275, 129.4874384441404, 129.50553918153233, 129.52044444405047, 129.6744711185299, 129.95605446489992, 130.22375072319227, 130.32874686731398, 130.2792039090124, 130.22924904431403, 130.32444419604604, 130.59161010002688, 130.8613943925767, 130.98300868627177, 130.94614241814688, 130.91561214663085, 131.020642115674, 131.2658277767806, 131.4923077411997, 131.554752909407, 131.46793475125475, 131.34323492803736, 131.36594052604067, 131.55984546788991, 131.73794401337543, 131.7775924840689, 131.65856130948015, 131.52516061294668, 131.55367221814882, 131.72481712424025, 131.87895582604835, 131.88205063245624, 131.7230640024677, 131.55772411997705, 131.5290239588317, 131.661235996598, 131.8022398441119, 131.79733291620386, 131.6321552419963, 131.44138927683184, 131.40097483794463, 131.48671240791666, 131.54445481484555])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, FirstIntegral_Theoretical_09 'cleanSimulatorRecovery'
   */
  test('RandomAndSystematic_Partial_FirstDerivative_09: Correct movingRegressor behaviour with the cleanSimulatorRecovery', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfSecondXIntegralOfCurve(movingRegressor, 0, 451, cleanSimulatorRecovery.duration / 440, cleanSimulatorRecovery, fuzzing.systematicPlusRandomNoise, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 441) // Theoretical value: 441, error: 0%
    testCurveAverage(curveMetrics, 112.74323784996248) // Theoretical value: 112.73550534827139, error: 0.0069%
    testCurvePeak(curveMetrics, 132.491104089067) // Theoretical value: 131.30840995132505, error: 0.90%
    testCurvePeakPosition(curveMetrics, 0.004545454545454545) // Theoretical value: 0
    testCurve(curveMetrics, [131.8340880243982, 132.21973366843156, 132.491104089067, 132.00637434535017, 131.21120845795133, 130.53705600411539, 130.22882112400765, 130.27192412979494, 130.36799773550212, 130.37469366957677, 130.22869706998793, 130.0084409158315, 129.8921119956523, 129.93753339526808, 129.99145104419935, 129.91233780768047, 129.66608866125623, 129.42493551976216, 129.34797686884883, 129.4110759378978, 129.46506201315302, 129.3721215159388, 129.09683408888375, 128.82918588273992, 128.71339326435927, 128.74754072653002, 128.79018683990066, 128.6821739698789, 128.42854868344278, 128.1748574949233, 128.08245317759207, 128.15676965611502, 128.22164358380275, 128.15156912412485, 127.90733990275717, 127.65354187562933, 127.55491356938799, 127.61565889774822, 127.66136071992996, 127.56744431467408, 127.32927169273457, 127.08626670050768, 126.99853878719853, 127.0669979676042, 127.11474399446628, 127.02457057775182, 126.7772530492762, 126.49817457340725, 126.37322870225171, 126.3915416424656, 126.4120409281457, 126.29793881050082, 126.05131060720475, 125.81397273830963, 125.74153035085529, 125.83024847610585, 125.9167277774871, 125.85964842508133, 125.64039534595071, 125.38211199296055, 125.27207738590764, 125.31149827768749, 125.3177673896206, 125.20463975121547, 124.94983947334423, 124.68892605492215, 124.60964240806587, 124.66678085515836, 124.73282883121512, 124.66781064798025, 124.4342598553346, 124.18564680812594, 124.09737212924722, 124.15442048692412, 124.19669894653957, 124.11488950154632, 123.88569664573296, 123.64349841474781, 123.57600758371802, 123.63870814032983, 123.68690675667337, 123.61400409523205, 123.36386624166609, 123.10458886706999, 123.01166059628598, 123.06557886343278, 123.11264551222672, 123.02780179759945, 122.79895340469997, 122.5710505247926, 122.51401593748281, 122.59687010222676, 122.66108508799678, 122.58687004160542, 122.32077582372361, 122.05261953811141, 121.93819572918298, 121.98474350032461, 122.00825975576075, 121.9090815208259, 121.67612183322514, 121.44477932502804, 121.37704254704106, 121.45499057244353, 121.50297857539081, 121.44041612917135, 121.2101919822347, 120.9704270639637, 120.88469849547059, 120.9318747602223, 120.98753729494203, 120.92133540169594, 120.69633742042076, 120.4657557042186, 120.38242868187655, 120.43341369112544, 120.45577755774941, 120.34777307222473, 120.0964704806838, 119.83446604169353, 119.74165959708327, 119.78591669739576, 119.85635371350482, 119.8008105756924, 119.5835400934156, 119.36680111792394, 119.30805615481016, 119.3835301301746, 119.44846252686658, 119.36915611196207, 119.1504247122057, 118.92166236784581, 118.84032972560657, 118.89987057018959, 118.96048146742183, 118.88270246128285, 118.64893532543374, 118.40123416961909, 118.30873672418424, 118.34924088949187, 118.37681178813203, 118.28265706898611, 118.0451597138933, 117.81685338648151, 117.74386760211638, 117.80849128537255, 117.88124395263195, 117.82597348301682, 117.61654175112768, 117.39134440031272, 117.3113374975909, 117.35283799561311, 117.3882040320414, 117.29268302365868, 117.05008956676673, 116.82254734473895, 116.74991805550054, 116.81778450003554, 116.8937296688475, 116.8402315570479, 116.642202195896, 116.4371683398513, 116.36142579132508, 116.41001554647713, 116.44663992462084, 116.34426140313366, 116.11120548962587, 115.87473475730584, 115.77193064805968, 115.82973402078514, 115.89540207313276, 115.83673216057694, 115.64349519554395, 115.4513621369725, 115.38895384398168, 115.4567661458344, 115.50781500835176, 115.42203019868727, 115.21305179761288, 114.97028155946808, 114.86042244164214, 114.90579298682724, 114.94231701438073, 114.86570862956356, 114.66056555232869, 114.43914810143478, 114.37068097494397, 114.43298588091835, 114.48299930339996, 114.41095574807335, 114.2020194670776, 113.98687881895425, 113.90039267789776, 113.9567633254473, 114.02446151058608, 113.9795725927318, 113.79885742676908, 113.59835911792217, 113.53674875763942, 113.5916989552524, 113.62414301489207, 113.521340208191, 113.28442827336578, 113.04806248248056, 112.95781279703012, 113.00012040296797, 113.06879277933557, 113.00420196860415, 112.80824418503812, 112.59384750500388, 112.51445163313585, 112.5663556112653, 112.63936219262985, 112.55972727471558, 112.34672417966087, 112.13661796614858, 112.07901344280103, 112.16376650209351, 112.24663994959113, 112.18425301623465, 111.97208299795535, 111.74965444402862, 111.65654147248644, 111.70275270405338, 111.75963484389719, 111.66049897385645, 111.43038980339166, 111.20464198258863, 111.1222880032843, 111.18851224716641, 111.24032021336329, 111.17744839591666, 110.97832865218184, 110.77516731738541, 110.69877525766327, 110.7515256129327, 110.80377782492893, 110.72083091040783, 110.51257409103573, 110.31385197410737, 110.25157838268562, 110.32638300076012, 110.39023865013722, 110.35906444440327, 110.18092269710247, 109.9834895435033, 109.91489452439109, 109.97028680793936, 110.00701993159687, 109.91738182509772, 109.69188971339116, 109.47524067688347, 109.39913799318995, 109.44735466297229, 109.51121712586607, 109.47031845042746, 109.28523168417898, 109.09309241415767, 109.02878903260265, 109.1036663087997, 109.15770588206894, 109.08517190248779, 108.87130359526816, 108.65089779437352, 108.56432449404046, 108.60744294787271, 108.6606041948624, 108.5861292851482, 108.38372015449077, 108.18598618593612, 108.13253864482198, 108.22196262427666, 108.28090317200702, 108.23104843800496, 108.04289757648843, 107.82704345419424, 107.73901668765924, 107.78227428044457, 107.82323679376466, 107.73612235766413, 107.52587875310853, 107.31621451343197, 107.26205328045647, 107.34186430825062, 107.40682968763983, 107.37115194286625, 107.1899531932819, 106.9994657795203, 106.93546544178214, 106.99247907894988, 107.03926543083139, 106.95642201772151, 106.75641086761033, 106.5540993973399, 106.4940428342973, 106.55662392068027, 106.62405773935525, 106.58107274927704, 106.38725274453304, 106.18594138167988, 106.11418144311885, 106.15503018947592, 106.19367767500412, 106.09856545519757, 105.88271624594242, 105.67514170630628, 105.59736300671446, 105.64846604068912, 105.71713831572617, 105.6660674043829, 105.49029898473916, 105.3132156392706, 105.25817390639163, 105.3329924989209, 105.4147339056372, 105.36474782083619, 105.18129861727834, 104.9983996625642, 104.93368031212306, 104.98690257398705, 105.03967646101009, 104.96050493122124, 104.76660135458752, 104.57099002038215, 104.47786577668158, 104.52482735082198, 104.57371441914655, 104.50840915706611, 104.32164352594914, 104.13696156250258, 104.07623460158136, 104.1293130489824, 104.1878198117199, 104.12553331107102, 103.95175848826004, 103.75965039901052, 103.6733394017586, 103.71339000508566, 103.75379847104291, 103.67340935247752, 103.48862936370449, 103.30944989638245, 103.2642692386855, 103.34804298292364, 103.42746434864908, 103.38969806677088, 103.230591461847, 103.04427706514618, 102.98319308989475, 103.03859536686133, 103.09099473138569, 103.0214253364598, 102.82742316589632, 102.62068902485375, 102.54531554969395, 102.60553526390254, 102.65050489744206, 102.58208626344211, 102.39034349764167, 102.19658518724488, 102.1365362459947, 102.19968520063004, 102.25536686381437, 102.20230074801705, 102.02903547155643, 101.85467018085811, 101.80114800366478, 101.87072219874986, 101.92735468135291, 101.88030214131555, 101.69749821625015, 101.51087695304128, 101.44091916428529, 101.48913241407743, 101.53056662731095, 101.46258610184397, 101.29312806016553, 101.11092573779115, 101.03933853238901, 101.09604484037828, 101.14670179749537, 101.089598131174, 100.9147249911756, 100.732636638964, 100.67910546710588, 100.74331876264736, 100.81538501065113, 100.77556515187833, 100.62066939369414, 100.4339135296913, 100.36591882192866, 100.41208704343666, 100.45828058119957, 100.37281628474969, 100.18349736335502, 99.98430822036096, 99.91077275346757, 99.96839518305039, 100.04410546385519, 100.00346495351627, 99.84259517228071, 99.66913684589828, 99.60777481860937, 99.66902078149248, 99.7329170235239, 99.66446146749624, 99.47826295603795, 99.30285567811697, 99.23615832657892, 99.3071720323364, 99.3786451674755, 99.31635320388082, 99.14706845643786, 98.96363909211401, 98.88901249926865, 98.958846357576, 99.00741335872972, 98.93905794627345, 98.7552063871367, 98.57052837458659, 98.49252187381782, 98.56395160578882, 98.628359064423, 98.57671951632524, 98.41410038826736, 98.25697552183925, 98.21636734981195, 98.29345841105304, 98.33850638546926, 98.27760972975055, 98.09754428154002, 97.90386018096213, 97.80895661841312, 97.84438937082513, 97.90145328594281, 97.84280835369458, 97.67434143290671, 97.52220153036941, 97.48044719367606, 97.55154950234001, 97.62240405511203])
  })
})

/**
 * The impulses of a chain of three strokes with the 6 impulses per revolution of the Theoretical_Model, as the Flywheel receives them.
 * Only the estimates for the impulses of the third drive are recorded, as these are the impulses of the Impulse tests in CurveMetrics.test.ts.
 * The cleanSimulatorRecovery tests record the recovery before the third drive, as the impulses after the final recovery never reach the start of the flank
 */
describe('Test of the Moving Regressor behaviour with clean equispaced data (y-axis) from the impulses of a stroke chain, second derivative, flanklength 12', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_01 'Basic Pyramid acceleration'
   */
  test('Equispaced_SecondDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.noNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 70) // Theoretical value: 70, error: 0%
    testCurveAverage(curveMetrics, 53.49951779515222) // Theoretical value: 54.120747544999226, error: -1.15%
    testCurvePeak(curveMetrics, 98.72052634889943) // Theoretical value: 107.7679295288802, error: -8.40%
    testCurvePeakPosition(curveMetrics, 0.463768115942029) // Theoretical value: 0.463768115942029, error: 0%
    testCurve(curveMetrics, [2.6878405060213897, 5.729559306349681, 8.965722315455537, 12.3343993035543, 15.778611834103344, 19.244948711607584, 22.720314909223987, 26.193624642746435, 29.658334134024447, 33.11221818944787, 36.55419251578151, 39.98315706352281, 43.39805429865739, 46.797871624559946, 50.18164343986239, 53.5484528305143, 56.89743289845974, 60.22776773519205, 63.53869305124354, 66.82949647711321, 70.09951755383142, 73.34814743345095, 76.57426557684744, 79.77206871463979, 82.92834620565057, 86.0114054155976, 88.91491223481884, 91.58252648015984, 93.96278555668974, 95.93609654977827, 97.41703598151021, 98.35413658652509, 98.72052634889943, 98.50879341789059, 97.72941987526758, 96.4120209101614, 94.6040688521385, 92.37520576022946, 89.85549572137326, 87.10747877699019, 84.18499978473756, 81.19599848192465, 78.19613235679293, 75.20550029208441, 72.22918570089344, 69.26759536053831, 66.31992462087929, 63.38539526244281, 60.463259778948654, 57.55279887910914, 54.653319194296316, 51.76415117057328, 48.884647122717844, 46.01417943335134, 43.15213888127226, 40.29793308524263, 37.450985049960224, 34.610731803117005, 31.776623114490153, 28.94812028706925, 26.124695011605393, 23.30583379911347, 20.491049957028522, 17.679843914045218, 14.8716192568288, 12.06590844895385, 9.262294283199337, 6.461197501353514, 3.6667350038734403, 0.8868590843199736])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_02 'Parabola acceleration'
   */
  test('Equispaced_SecondDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.noNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.13258827696181) // Theoretical value: 51.50207425225561, error: -2.66%
    testCurvePeak(curveMetrics, 76.51680920018345) // Theoretical value: 77.28766178403413, error: -1.00%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [0.8817524849709443, 4.209492646984014, 7.862320234014418, 11.763605295471997, 15.818147454986583, 19.923838845349454, 23.987512809951333, 27.93500561417722, 31.741018702442542, 35.38361220094811, 38.86123918626052, 42.172869723365146, 45.31934590036659, 48.30177782986508, 51.12150541370107, 53.78007465054444, 56.27921425437704, 58.62081284168765, 60.806896904188015, 62.83960974295737, 64.72119149829217, 66.45461939873101, 68.04164911300418, 69.48436520731863, 70.78486137131077, 71.94675722804392, 72.97162528514944, 73.8580761336957, 74.61007382876943, 75.23350210221376, 75.73322985171335, 76.1091708021553, 76.36373343837737, 76.49890170485541, 76.51680920018345, 76.42025285073407, 76.21134775633483, 75.89075623769988, 75.4611648022913, 74.92730083816377, 74.28821614681496, 73.54217123514785, 72.68951626118938, 71.73528065688491, 70.68120189326196, 69.52869780381995, 68.27994746175287, 66.93568004303063, 65.49710728119108, 63.96536862995367, 62.34153157490105, 60.62659195458035, 58.82147427211011, 56.92703198090716, 54.944047729409725, 52.87323354977786, 50.715230977251046, 48.47061108763384, 46.13987443950529, 43.723450908772286, 41.221699405226786, 38.63490745684306, 35.96329064947009, 33.206991909945074, 30.366080618377968, 27.44055153441518, 24.43032352311509, 21.335238061968163, 18.155077269189015, 14.890797023552762, 11.545334250843803, 8.135019616065003, 4.676487718139084, 1.2344261844809588])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_03 'dromedaryLeft acceleration'
   */
  test('Equispaced_SecondDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.noNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.40060125363836) // Theoretical value: 49.84393337387397, error: -2.90%
    testCurvePeak(curveMetrics, 72.5016980080361) // Theoretical value: 73.8347843312229, error: -1.81%
    testCurvePeakPosition(curveMetrics, 0.3466666666666667) // Theoretical value: 0.32432432432432434, error: 6.89%
    testCurve(curveMetrics, [2.959502465537241, 6.856576157562052, 11.121736778314109, 15.658688959582816, 20.346534754251476, 25.063185224774287, 29.68796577253816, 34.11989649015875, 38.326497071255595, 42.2782429496267, 45.97514561148264, 49.41657651187346, 52.6048489137726, 55.54368615703453, 58.23485082705104, 60.68119984237128, 62.885980374343, 64.85430304807633, 66.58835748174104, 68.08581876412866, 69.35379110812076, 70.40181032559823, 71.23855110695278, 71.8626154038471, 72.2788048730388, 72.49054845208926, 72.5016980080361, 72.31687070926473, 71.93942845736814, 71.371105755472, 70.6165198789142, 69.6833904312971, 68.56969193972388, 67.27294256687165, 65.79334458496093, 64.14078711549504, 62.31879425749367, 60.34261660992832, 58.23429585548945, 56.10823403336499, 54.041082455000485, 52.09262951754564, 50.36494167890116, 48.9564375886478, 47.925568518352996, 47.29211520651667, 47.05612441291409, 47.20152516851483, 47.69047863738946, 48.454799408693326, 49.41916186311583, 50.43805498994293, 51.427657914624234, 52.318039696030766, 53.01009468790146, 53.43059428647162, 53.54964379676989, 53.3662277970926, 52.88356894174324, 52.10196079201975, 51.024938823684536, 49.66067335411969, 48.01063654961802, 46.067410523646885, 43.82709998261607, 41.29840517690007, 38.48719691322424, 35.39358095314775, 32.019973770063736, 28.369852413956274, 24.44623201933527, 20.27080545662686, 15.879956112360185, 11.355388805579828, 6.809629428224799, 2.377772006419385])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_04 'dromedaryRight acceleration'
   */
  test('Equispaced_SecondDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.noNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.52234323759203) // Theoretical value: 49.9324676067311, error: -2.82%
    testCurvePeak(curveMetrics, 70.62240525735028) // Theoretical value: 71.76142805053536, error: -1.59%
    testCurvePeakPosition(curveMetrics, 0.5866666666666667) // Theoretical value: 0.581081081081081, error: 0.96%
    testCurve(curveMetrics, [2.851221809478749, 7.065374037640689, 11.703409092155168, 16.659538975133344, 21.791569337830538, 26.929556604680318, 31.89162058687973, 36.5367932874238, 40.76350497040559, 44.51285033393555, 47.75868091511742, 50.50725668134095, 52.776943944537315, 54.57999498267838, 55.913099207706544, 56.78570950229403, 57.203946369117055, 57.18092954476135, 56.74282688693316, 55.96696861416535, 54.96312571614536, 53.83327845751835, 52.69249051872563, 51.67052418375808, 50.87758543427932, 50.39275207228094, 50.28010649450845, 50.56801615801693, 51.26478061967553, 52.356841993878916, 53.80072189889924, 55.50061701718321, 57.343905900540555, 59.24771759149127, 61.13314802198852, 62.90675467532317, 64.50800486549856, 65.91911490238141, 67.13532168300706, 68.1617774676247, 69.00698563227009, 69.674430123981, 70.16407259141944, 70.4793526475718, 70.62240525735028, 70.59595362186786, 70.40337033113424, 70.04665749587474, 69.52769361425652, 68.84970467493955, 68.01800490459992, 67.02998762429785, 65.88265602712329, 64.5791145287288, 63.12516222044853, 61.52229013044102, 59.77233441864831, 57.87798959706087, 55.83987886485218, 53.65931484408223, 51.33749002279254, 48.87547468642593, 46.27421482204808, 43.534529941318254, 40.657110775267725, 37.642516789251815, 34.491173469040106, 31.203369326153396, 27.77925257032051, 24.218914506150085, 20.52415146659913, 16.699680613279465, 12.768225116506779, 8.7561523782714, 4.7471105768100195, 0.8329784888712608])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_05 'Camel acceleration'
   */
  test('Equispaced_SecondDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.noNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 78) // Theoretical value: 77, error: 1.30%
    testCurveAverage(curveMetrics, 46.8853355966301) // Theoretical value: 48.77198966975029, error: -3.87%
    testCurvePeak(curveMetrics, 75.96453108524207) // Theoretical value: 79.53987275969335, error: -4.50%
    testCurvePeakPosition(curveMetrics, 0.22077922077922077) // Theoretical value: 0.21052631578947367, error: 4.87%
    testCurve(curveMetrics, [6.066406209866804, 11.32942655401748, 17.14251873088461, 23.37649930824423, 29.855152245952223, 36.36714852052795, 42.690855151304696, 48.624236762220484, 54.042428891766235, 58.87308157984529, 63.07716177030827, 66.65720793752222, 69.63499694640866, 72.03573891380344, 73.85824737759826, 75.11351165805146, 75.81201308076514, 75.96453108524207, 75.58528608815324, 74.68536201067761, 73.26836017599068, 71.34792830874318, 68.94232692767139, 66.05391994645082, 62.673597734561994, 58.798213201437974, 54.45088931747717, 49.64401768943284, 44.40309550246459, 38.79440645282474, 33.09656810366159, 27.54640003302261, 22.307926633009973, 17.64081726252832, 13.89972675696672, 11.264219352403055, 9.844960747494833, 9.695942123460847, 10.81806031068663, 13.157480074126434, 16.602671404306353, 20.980535372205516, 25.927122288572, 31.179980420200977, 36.576131203579344, 41.88443837953436, 46.83069670855828, 51.34589126039156, 55.414039788990415, 59.031505517011304, 62.194438788922, 64.90230516241115, 67.1718840398086, 69.02039005722823, 70.44953303527795, 71.46110859446746, 72.06324548117233, 72.25916615931702, 72.05697328187478, 71.46396841630862, 70.48139723902474, 69.11595647489999, 67.3783214538867, 65.27445416289088, 62.79513374639096, 59.9356166310207, 56.70761114930138, 53.12016676821636, 49.17445967905234, 44.875030347338736, 40.22677660938222, 35.23285464479466, 29.92970460746054, 24.361370596012176, 18.649864365110822, 12.946361254113558, 7.406830603035635, 2.187573367499853])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_06 'Alps acceleration'
   */
  test('Equispaced_SecondDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.noNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.510785594187475) // Theoretical value: 49.924977130234495, error: -2.83%
    testCurvePeak(curveMetrics, 84.8820137361046) // Theoretical value: 87.16166291612296, error: -2.62%
    testCurvePeakPosition(curveMetrics, 0.4666666666666667) // Theoretical value: 0.4594594594594595, error: 1.57%
    testCurve(curveMetrics, [0.12014850574819508, 3.5967995249723006, 7.435298683690445, 11.550708913275765, 15.826926542227923, 20.123676907579785, 24.293635618722227, 28.203267462205027, 31.766251895202398, 34.93312499644372, 37.67541977211374, 40.006621695171475, 41.9542033542074, 43.54994372555543, 44.855455005629224, 45.98301548334988, 47.065419911941135, 48.24177170063891, 49.60492574963663, 51.21697275725597, 53.11262927838668, 55.31050704209271, 57.80976881610443, 60.56727728220951, 63.517447630496235, 66.58815502833804, 69.6841364939548, 72.6752184355296, 75.43767355301523, 77.86654260874522, 79.93249511314667, 81.63678022157555, 82.98068621460094, 83.96479784691634, 84.59620681284457, 84.8820137361046, 84.82935377281711, 84.44645894926207, 83.73716516267322, 82.70821099235766, 81.36640160865637, 79.72327308253027, 77.77461119431234, 75.5177531221657, 72.96440961780439, 70.15410350727215, 67.12841830238163, 63.98858229199084, 60.837861023610344, 57.79193737524956, 54.931013899738666, 52.316260137605745, 49.99335050524612, 47.992027860594554, 46.30783682573325, 44.923708267198954, 43.809063126515625, 42.8973396643231, 42.11701948622709, 41.35113137417737, 40.50453822215594, 39.48939170159343, 38.267348905877654, 36.81834999383372, 35.13028990857659, 33.19554976736278, 31.023961503588964, 28.616966194632003, 25.974389723830853, 23.099123512407726, 19.99269094439083, 16.656875765399636, 13.115370038319437, 9.397576187236325, 5.585024341913823, 1.7790429770547465])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_07 'ArtificialStroke acceleration'
   */
  test('Equispaced_SecondDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.noNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 72) // Theoretical value: 71, error: 1.41%
    testCurveAverage(curveMetrics, 52.0585668305767) // Theoretical value: 53.423596358207, error: -2.56%
    testCurvePeak(curveMetrics, 88.49960468653367) // Theoretical value: 90.6120080005848, error: -2.33%
    testCurvePeakPosition(curveMetrics, 0.43661971830985913) // Theoretical value: 0.4714285714285714, error: -7.38%
    testCurve(curveMetrics, [1.7029608917821788, 5.401588282978016, 9.49119751105974, 13.891258323839894, 18.497345409721014, 23.19544988135155, 27.87528045874994, 32.43506895772512, 36.83997209265591, 41.06157264744351, 45.09394848145602, 48.93564462171319, 52.5876270417205, 56.051337507154, 59.32851579729143, 62.421167089433936, 65.33152987514362, 68.06204479357967, 70.61532469850272, 72.99412620974785, 75.20132293683454, 77.24030290664352, 79.11404847162764, 80.82518070907099, 82.37633453535022, 83.77098488833843, 85.00750147339036, 86.07723646281178, 86.98210896527691, 87.71269671552575, 88.2319129238954, 88.49960468653367, 88.4789059183793, 88.15470018752774, 87.51552856761693, 86.56331121043392, 85.30719905564706, 83.762992467248, 81.95708995427923, 79.92525424082315, 77.69471590027646, 75.30492892737793, 72.8157317339911, 70.2775955342306, 67.72739205079888, 65.17621083011858, 62.63391795895892, 60.10156023919165, 57.57934252225235, 55.066728526184264, 52.563195653045845, 50.06823838506128, 47.58136699411122, 45.10210634299162, 42.62999476782139, 40.164583034209656, 37.70543335993505, 35.252118496152605, 32.80422086248857, 30.361331730463103, 27.923050449786388, 25.48898371236232, 23.058744851892193, 20.63195317355985, 18.208253685846117, 15.787280234265825, 13.368609169047858, 10.951863659126868, 8.53674120710958, 6.122887789564346, 3.7100466792311177, 1.3005054897657904])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_08 'cleanSimulatorDrive acceleration'
   */
  test('Equispaced_SecondDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.noNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 50.13258827696181) // Theoretical value: 51.50207425225561, error: -2.66%
    testCurvePeak(curveMetrics, 76.51680920018345) // Theoretical value: 77.28766178403413, error: -1.00%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [0.8817524849709443, 4.209492646984014, 7.862320234014418, 11.763605295471997, 15.818147454986583, 19.923838845349454, 23.987512809951333, 27.93500561417722, 31.741018702442542, 35.38361220094811, 38.86123918626052, 42.172869723365146, 45.31934590036659, 48.30177782986508, 51.12150541370107, 53.78007465054444, 56.27921425437704, 58.62081284168765, 60.806896904188015, 62.83960974295737, 64.72119149829217, 66.45461939873101, 68.04164911300418, 69.48436520731863, 70.78486137131077, 71.94675722804392, 72.97162528514944, 73.8580761336957, 74.61007382876943, 75.23350210221376, 75.73322985171335, 76.1091708021553, 76.36373343837737, 76.49890170485541, 76.51680920018345, 76.42025285073407, 76.21134775633483, 75.89075623769988, 75.4611648022913, 74.92730083816377, 74.28821614681496, 73.54217123514785, 72.68951626118938, 71.73528065688491, 70.68120189326196, 69.52869780381995, 68.27994746175287, 66.93568004303063, 65.49710728119108, 63.96536862995367, 62.34153157490105, 60.62659195458035, 58.82147427211011, 56.92703198090716, 54.944047729409725, 52.87323354977786, 50.715230977251046, 48.47061108763384, 46.13987443950529, 43.723450908772286, 41.221699405226786, 38.63490745684306, 35.96329064947009, 33.206991909945074, 30.366080618377968, 27.44055153441518, 24.43032352311509, 21.335238061968163, 18.155077269189015, 14.890797023552762, 11.545334250843803, 8.135019616065003, 4.676487718139084, 1.2344261844809588])
  })

  /**
   * Clean data from the impulse stream of BasicCurves.ts, as CurveMetrics.test.ts has no tests at the impulses of a recovery
   */
  test('Equispaced_SecondDerivative_09: Correct movingRegressor behaviour with the cleanSimulatorRecovery', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.noNoise), 2 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurveAverage(curveMetrics, undefined) // Theoretical value: undefined, error: 0%
    testCurvePeak(curveMetrics, undefined) // Theoretical value: undefined, error: 0%
    testCurvePeakPosition(curveMetrics, undefined) // Theoretical value: undefined, error: 0%
    testCurve(curveMetrics, [])
  })
})

describe('Test of the Moving Regressor behaviour with clean equispaced data (y-axis) from the impulses of a stroke chain, first derivative of the second integral, flanklength 12', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_09 'Basic Pyramid velocity'
   */
  test('Partial_Equispaced_FirstDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.noNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.52703864044356) // Theoretical value: 116.5297625875102, error: -0.0023%
    testCurvePeak(curveMetrics, 131.95314397815358) // Theoretical value: 131.9138794662544, error: 0.030%
    testCurvePeakPosition(curveMetrics, 0.9113924050632911) // Theoretical value: 0.9113924050632911, error: 0%
    testCurve(curveMetrics, [97.39146486262683, 97.31496842134459, 97.26877629820723, 97.25845492941934, 97.28745914745612, 97.35713918936163, 97.46761333835906, 97.61749138311406, 97.80488099114851, 98.02975350687998, 98.2916303326906, 98.58986442297211, 98.92395317077194, 99.29341399703347, 99.69771816244088, 100.13629715122562, 100.60854591737507, 101.11382622510394, 101.65147004576926, 102.22078297501753, 102.8210476361649, 103.45152703847384, 104.11146786195809, 104.80010364365404, 105.51665784366003, 106.26037648833005, 107.03069652783734, 107.82694249051758, 108.64909953278936, 109.5002660987293, 110.37882321367306, 111.28171744829604, 112.2078853744265, 113.15279255792325, 114.10939804754878, 115.06867470401824, 116.02106009864349, 116.95741923991261, 117.8696480648722, 118.75132631044517, 119.5980684441763, 120.4102974560567, 121.18672053879425, 121.92675956177766, 122.63437344541535, 123.31189253629725, 123.96016576888633, 124.5800032662703, 125.1720097693796, 125.73669492351456, 126.27453463502616, 126.7859734081701, 127.27142616222477, 127.73127988002352, 128.1658951043724, 128.5756072967029, 128.960728070588, 129.3215463113451, 129.6583291914419, 129.97132309042007, 130.26075442700488, 130.52683041006827, 130.769739714481, 130.98965308701023, 131.18672364525105, 131.36108684032723, 131.51286275010432, 131.64215989970933, 131.74906468565075, 131.8336460766808, 131.89592187428576, 131.93577390149872, 131.95314397815358, 131.94818393948853, 131.91985280279954, 131.86731332728647, 131.7908161123363, 131.6910176372498, 131.5703292112193, 131.4321533638041])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_10 'Parabola velocity'
   */
  test('Partial_Equispaced_FirstDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.noNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.3509813776365) // Theoretical value: 116.35273976235646, error: -0.0015%
    testCurvePeak(curveMetrics, 131.77830066879469) // Theoretical value: 131.73077482640673, error: 0.036%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.39131316111774, 97.33843260793887, 97.32878708900752, 97.36922682064977, 97.46319969930708, 97.6108904504798, 97.81042893942124, 98.05761967268644, 98.34824552876063, 98.68020003796201, 99.05064755884337, 99.45728709917168, 99.89781013752045, 100.37001464790615, 100.87172199869161, 101.40078466643939, 101.95509368765647, 102.53258502141051, 103.13124486614475, 103.74911398759616, 104.3842911247504, 105.03493554744335, 105.69923371602971, 106.37549828361705, 107.0620973995189, 107.75746026119498, 108.45999690704338, 109.16829973751555, 109.88119104308572, 110.5971850812889, 111.31480173118575, 112.03270474852195, 112.74984391820226, 113.4651269270397, 114.17744335950272, 114.88590004855484, 115.58952172294585, 116.28739561642146, 116.97856517578145, 117.6622237210463, 118.33770388908124, 119.00410338280278, 119.66044822417581, 120.30590118754475, 120.93996430320482, 121.56194908303519, 122.17120765971953, 122.7671305794475, 123.34907422621882, 123.91643929482512, 124.46864228884414, 125.00511386260382, 125.52529721078605, 126.02864650209966, 126.51462535305666, 126.98270533776088, 127.43236452923782, 127.86308606782478, 128.2743567517578, 128.66566564500977, 129.0365026972503, 129.3863573704772, 129.7147172667531, 130.0210667512337, 130.30488556423555, 130.56564741600636, 130.80281855729856, 131.01585631850224, 131.2042076095949, 131.36730650789758, 131.5045187993983, 131.6151252425286, 131.69821138373533, 131.75332650678604, 131.77830066879469, 131.7712002701666, 131.73178257435836, 131.66029106928858, 131.55959027693262, 131.43400823124205])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_11 'dromedaryLeft velocity'
   */
  test('Partial_Equispaced_FirstDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.noNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.21926047179042) // Theoretical value: 116.2211317670387, error: -0.0016%
    testCurvePeak(curveMetrics, 131.62757254308602) // Theoretical value: 131.57781622570928, error: 0.038%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.39738654545043, 97.35547507463562, 97.36488599445957, 97.43383126761255, 97.56633828127559, 97.76217828214328, 98.01906558241903, 98.33111819242279, 98.69196876890828, 99.09843383790238, 99.54630954389822, 100.03224653232473, 100.55283089524966, 101.1048462900589, 101.68509244271132, 102.29056681868036, 102.91832329044036, 103.56549478698247, 104.22921054367981, 104.90690518653611, 105.59637504999904, 106.29488637993387, 106.99972494414106, 107.70843310433537, 108.41914692960535, 109.12980464179026, 109.83838270645657, 110.543234757373, 111.24255548390533, 111.93464926837157, 112.61780619890504, 113.29053583732411, 113.95159338332252, 114.59929173264356, 115.23191637197823, 115.84790117888684, 116.44636882101958, 117.02593300732133, 117.58503566479908, 118.12277904247782, 118.63354582988285, 119.11596751192076, 119.57080173171897, 119.99815235426337, 120.40015815776837, 120.78150713490703, 121.14972806251905, 121.51297071415422, 121.87906348106367, 122.25515141087499, 122.64695989636567, 123.05764901484139, 123.48473511160955, 123.92634066022117, 124.38122351565636, 124.84485744774946, 125.31193760490868, 125.77941048868661, 126.24482124422144, 126.70566388098183, 127.1593983177479, 127.60377144029167, 128.03671515790018, 128.45604192255058, 128.85897440840324, 129.24302523714147, 129.60633916938, 129.94705201346406, 130.26302808675257, 130.55225125130042, 130.81264567492076, 131.04200959047222, 131.23787723006146, 131.39790626790278, 131.51867920070862, 131.59610159453052, 131.62757254308602, 131.6126030660742, 131.55348768347108, 131.45584997037534])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_12 'dromedaryRight velocity'
   */
  test('Partial_Equispaced_FirstDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.noNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.17566687138847) // Theoretical value: 116.175936813199, error: -0.00023%
    testCurvePeak(curveMetrics, 131.7051272696723) // Theoretical value: 131.6560112556578, error: 0.037%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9493670886075949, error: 0%
    testCurve(curveMetrics, [97.39023567021961, 97.38559712578811, 97.4467344929392, 97.58148921714472, 97.79166202984715, 98.07421738255731, 98.42213557484476, 98.82615232183866, 99.27770184945618, 99.7699359691652, 100.29729352579528, 100.85321456640514, 101.43103770595502, 102.02521473962526, 102.63114714515518, 103.24385203310004, 103.85842281443746, 104.47055473279613, 105.07572665322641, 105.66733130203994, 106.23836062486276, 106.78521496910452, 107.30645111599637, 107.79989219637179, 108.26652764889809, 108.71190985019996, 109.14547781673525, 109.57651783735633, 110.01453383409188, 110.46829178420558, 110.94427537105554, 111.44483236654872, 111.9696010153803, 112.51817889047453, 113.08834889798305, 113.675532737592, 114.275580731986, 114.886298890587, 115.50587198878003, 116.13219060434392, 116.76316026767188, 117.39707755348411, 118.0324371000757, 118.66765908136472, 119.30118683764357, 119.93173864551153, 120.5578954077256, 121.17828661233756, 121.79160894062636, 122.39663656131154, 122.9923212923689, 123.57723938938659, 124.14996525709262, 124.70940075435828, 125.25469315139117, 125.7847569993504, 126.29858095066879, 126.79520682646415, 127.2736192831212, 127.73285907090059, 128.17198276219892, 128.59006004236028, 128.98617100677967, 129.3594034575756, 129.70885019175253, 130.03360627162203, 130.33276626674714, 130.6054214556278, 130.85065697366534, 131.06754507511346, 131.2550656018389, 131.41211614754982, 131.53730405232636, 131.6297441198927, 131.6864400806093, 131.7051272696723, 131.68521982831064, 131.62731939317942, 131.535031344702, 131.4136423618076])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_13 'Camel velocity'
   */
  test('Partial_Equispaced_FirstDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.noNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 115.95048208870404) // Theoretical value: 115.95126256624819, error: -0.00067%
    testCurvePeak(curveMetrics, 131.56850442243123) // Theoretical value: 131.523677276151, error: 0.034%
    testCurvePeakPosition(curveMetrics, 0.9746835443037974) // Theoretical value: 0.9746835443037974, error: 0%
    testCurve(curveMetrics, [97.39040524066256, 97.40856507842506, 97.50851229669621, 97.70069820900477, 97.98794308540795, 98.36682124079698, 98.82932494528359, 99.36253866058553, 99.95534571114013, 100.59902700216969, 101.28624341401348, 102.00904810701815, 102.75932247775103, 103.5294884830152, 104.31385509395835, 105.10649760110402, 105.90138761251751, 106.69371825173732, 107.47832275392443, 108.25039667293788, 109.00492072521587, 109.73776881525657, 110.44518514597473, 111.12293010525264, 111.76595157365767, 112.36981824163752, 112.93185120455706, 113.44816145479706, 113.91460431159396, 114.32802225779662, 114.67342048668607, 114.94470170664522, 115.14300886703798, 115.2690248184239, 115.32437534127943, 115.32213400288848, 115.28255600413024, 115.22928956866127, 115.18701831724013, 115.17941901423414, 115.22680997443965, 115.3426082005592, 115.52780634940287, 115.78154823190798, 116.10477279826856, 116.4895850874536, 116.92074548556747, 117.39345575220341, 117.90238149983463, 118.44276811317712, 119.01066655713032, 119.60187090397108, 120.21157641061683, 120.8350991256583, 121.4688410763909, 122.10920752835699, 122.75244509404615, 123.39514370023494, 124.03416966964579, 124.66632497710827, 125.28825790667423, 125.89709435396344, 126.4901219076815, 127.0646929540435, 127.61727324236489, 128.1446863608473, 128.64459489704115, 129.11476994878626, 129.5525946276233, 129.95563740436046, 130.32128484770857, 130.64695880247967, 130.92942423281076, 131.166195526918, 131.35217194569432, 131.48228933103914, 131.55453828986913, 131.56850442243123, 131.5278749353709, 131.4401507215234])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_14 'Alps velocity'
   */
  test('Partial_Equispaced_FirstDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.noNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.31753336457442) // Theoretical value: 116.31901112356518, error: -0.0013%
    testCurvePeak(curveMetrics, 131.68054744396957) // Theoretical value: 131.63400356610939, error: 0.035%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9620253164556962, error: -1.32%
    testCurve(curveMetrics, [97.3966085448155, 97.36681881619228, 97.39105086501093, 97.47636476541514, 97.62489152502917, 97.83455136548815, 98.10036542250305, 98.41404651444682, 98.76847368865458, 99.15823422793522, 99.57848572168794, 100.02337904458707, 100.4869925732894, 100.96427412266769, 101.44980430152714, 101.93719486198916, 102.42095842111962, 102.89874224994992, 103.372250555861, 103.84671446684285, 104.32973626587983, 104.83012823030663, 105.35672043373575, 105.91611486496572, 106.51314321645583, 107.15093322325788, 107.82875380100091, 108.54157266703419, 109.28280126743266, 110.04538075782432, 110.82448317889657, 111.61531389623951, 112.4139674288599, 113.21699747831428, 114.02100779952855, 114.82287198457789, 115.619788195978, 116.40889287648929, 117.18730710744558, 117.95252385806077, 118.7020384030252, 119.4338131747736, 120.14502826650596, 120.83272424178313, 121.49479734988654, 122.12898799609155, 122.73313293051069, 123.30268127044712, 123.83504341272936, 124.32831553178283, 124.78427621335766, 125.20691046001804, 125.60154463527408, 125.97445387050857, 126.33282422994927, 126.68311161777046, 127.03084401441629, 127.37913990032763, 127.72931854104408, 128.07956543596677, 128.42705182530642, 128.76808968647026, 129.10015517334423, 129.42089553610415, 129.72805293622653, 130.01932020438701, 130.29336560185217, 130.5484097858499, 130.7826733902555, 130.99448581961755, 131.18197827788828, 131.34335179492555, 131.47635861931693, 131.57923409929734, 131.6484601896036, 131.68054744396957, 131.67410051359332, 131.62859926865463, 131.54678618249443, 131.43356073332544])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_15 'ArtificialStroke velocity'
   */
  test('Partial_Equispaced_FirstDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.noNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 118.08106503450911) // Theoretical value: 118.08210601480499, error: -0.00088%
    testCurvePeak(curveMetrics, 132.04377080469675) // Theoretical value: 132.00975548138237, error: 0.026%
    testCurvePeakPosition(curveMetrics, 0.9012345679012346) // Theoretical value: 0.9012345679012346, error: 0%
    testCurve(curveMetrics, [97.40824573064754, 97.35358201933883, 97.34594940047145, 97.39384337025272, 97.50225163307061, 97.67230773023357, 97.90256260998373, 98.18878627131778, 98.52525239591975, 98.90947745883821, 99.33814265319549, 99.8083961288923, 100.31749211543598, 100.86282279038835, 101.4418204447087, 102.05196018566994, 102.69076954971382, 103.35583657300168, 104.04481639483674, 104.75543648871349, 105.48550062912693, 106.23289171045406, 106.99555135947173, 107.77152765884625, 108.55896669471599, 109.35610493416777, 110.16121038085043, 110.97285686269674, 111.78992951156602, 112.6106162030411, 113.43345182181429, 114.25811647886519, 115.08358747196996, 115.90826952886152, 116.72900715677997, 117.54226880335762, 118.34378965207463, 119.12929685246354, 119.89476940978295, 120.63693759128591, 121.35342808597193, 122.04196554663633, 122.70172272755929, 123.33375059103389, 123.93967096265914, 124.52080895795916, 125.0775323261986, 125.6104914266046, 126.12014433059068, 126.60689228860628, 127.07107841907163, 127.51302428507148, 127.9330312040002, 128.33138124076993, 128.7083381160083, 129.06414803624975, 129.39904045273485, 129.71322875439643, 130.00691090015462, 130.2802699950204, 130.5334748140693, 130.7666802778287, 130.9800278822722, 131.17364608624234, 131.34765065881027, 131.50214409832094, 131.63721768241476, 131.75295357225556, 131.84941985038895, 131.9266698054087, 131.98474821972007, 132.023684550909, 132.04338701431152, 132.04377080469675, 132.02488890691043, 131.98611625170057, 131.9269077106869, 131.84688559144706, 131.74632065984255, 131.62677628356766, 131.49093666632746, 131.34176413749196])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_16 'cleanSimulatorDrive velocity'
   */
  test('Partial_Equispaced_FirstDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.noNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.3509813776365) // Theoretical value: 116.35273976235646, error: -0.0015%
    testCurvePeak(curveMetrics, 131.77830066879469) // Theoretical value: 131.73077482640673, error: 0.036%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.39131316111774, 97.33843260793887, 97.32878708900752, 97.36922682064977, 97.46319969930708, 97.6108904504798, 97.81042893942124, 98.05761967268644, 98.34824552876063, 98.68020003796201, 99.05064755884337, 99.45728709917168, 99.89781013752045, 100.37001464790615, 100.87172199869161, 101.40078466643939, 101.95509368765647, 102.53258502141051, 103.13124486614475, 103.74911398759616, 104.3842911247504, 105.03493554744335, 105.69923371602971, 106.37549828361705, 107.0620973995189, 107.75746026119498, 108.45999690704338, 109.16829973751555, 109.88119104308572, 110.5971850812889, 111.31480173118575, 112.03270474852195, 112.74984391820226, 113.4651269270397, 114.17744335950272, 114.88590004855484, 115.58952172294585, 116.28739561642146, 116.97856517578145, 117.6622237210463, 118.33770388908124, 119.00410338280278, 119.66044822417581, 120.30590118754475, 120.93996430320482, 121.56194908303519, 122.17120765971953, 122.7671305794475, 123.34907422621882, 123.91643929482512, 124.46864228884414, 125.00511386260382, 125.52529721078605, 126.02864650209966, 126.51462535305666, 126.98270533776088, 127.43236452923782, 127.86308606782478, 128.2743567517578, 128.66566564500977, 129.0365026972503, 129.3863573704772, 129.7147172667531, 130.0210667512337, 130.30488556423555, 130.56564741600636, 130.80281855729856, 131.01585631850224, 131.2042076095949, 131.36730650789758, 131.5045187993983, 131.6151252425286, 131.69821138373533, 131.75332650678604, 131.77830066879469, 131.7712002701666, 131.73178257435836, 131.66029106928858, 131.55959027693262, 131.43400823124205])
  })

  /**
   * Clean data from the impulse stream of BasicCurves.ts, as CurveMetrics.test.ts has no tests at the impulses of a recovery
   */
  test('Partial_Equispaced_FirstDerivative_09: Correct movingRegressor behaviour with the cleanSimulatorRecovery', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.noNoise), 2 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 237) // Theoretical value: 237, error: 0%
    testCurveAverage(curveMetrics, 113.52141814695518) // Theoretical value: 113.5225495386313, error: -0.0010%
    testCurvePeak(curveMetrics, 131.2001355586333) // Theoretical value: 131.16432426900144, error: 0.027%
    testCurvePeakPosition(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurve(curveMetrics, [131.2001355586333, 131.03442145295134, 130.86259870724558, 130.68894989197565, 130.51669506033045, 130.34728454970798, 130.18091152379404, 130.01652908845716, 129.85310652760165, 129.6900305804162, 129.52726992812327, 129.36476572324, 129.20246546204407, 129.04036882178835, 128.87847554701008, 128.7167853825617, 128.555298073629, 128.39401336570364, 128.23293100461143, 128.07205073648896, 127.911372307785, 127.75089546527613, 127.59061995605242, 127.4305455275299, 127.2706719274229, 127.11099890378031, 126.95152620495618, 126.79225357962564, 126.6331807767791, 126.47430754571789, 126.31563363606622, 126.15715879775341, 125.998882781018, 125.84080533642789, 125.68292621485745, 125.52524516749128, 125.3677619458161, 125.21047630165239, 125.05338798711514, 124.89649675464112, 124.73980235696557, 124.58330454714444, 124.42700307854241, 124.27089770482645, 124.11498817997335, 123.95927425828397, 123.80375569434464, 123.64843224306748, 123.49330365966311, 123.33836969965006, 123.18363011886092, 123.02908467342232, 122.87473311976989, 122.7205752146584, 122.56661071513366, 122.41283937854614, 122.25926096255499, 122.10587522513111, 121.95268192453217, 121.79968081933113, 121.64687166840623, 121.49425423092572, 121.34182826637063, 121.18959353451493, 121.03754979544613, 120.885696809543, 120.73403433748501, 120.58256214025857, 120.43127997914263, 120.28018761572429, 120.12928481187852, 119.9785713297876, 119.82804693193144, 119.67771138108579, 119.52756444032399, 119.37760587301072, 119.22783544282244, 119.07825291372001, 118.92885804996276, 118.77965061610978, 118.63063037700691, 118.48179709780649, 118.33315054394649, 118.18469048116296, 118.03641667548744, 117.88832889324378, 117.74042690104483, 117.5927104657964, 117.44517935470904, 117.29783333527116, 117.15067217526705, 117.00369564277119, 116.85690350615334, 116.71029553407531, 116.56387149547884, 116.41763115960515, 116.27157429598539, 116.12570067443384, 115.98001006505329, 115.83450223823824, 115.68917696467827, 115.54403401533055, 115.39907316145977, 115.25429417461156, 115.10969682661187, 114.96528088958016, 114.821046135918, 114.67699233831686, 114.533119269749, 114.3894267034715, 114.24591441302844, 114.10258217224678, 113.95942975523774, 113.81645693638984, 113.67366349039015, 113.53104919219214, 113.38861381703947, 113.2463571404566, 113.10427893825135, 112.9623789865058, 112.82065706159004, 112.67911294015127, 112.5377463991239, 112.39655721571589, 112.25554516740996, 112.11471003197423, 111.97405158746136, 111.83356961218558, 111.69326388476136, 111.55313418406114, 111.41318028924742, 111.27340197974883, 111.13379903528084, 110.99437123583358, 110.85511836166933, 110.71604019333384, 110.57713651162805, 110.43840709765273, 110.29985173277208, 110.16147019862056, 110.02326227711626, 109.8852277504446, 109.74736640106445, 109.60967801170725, 109.47216236537744, 109.33481924535982, 109.19764843519333, 109.06064971871025, 108.92382287999084, 108.78716770340851, 108.6506839735927, 108.5143714754471, 108.37822999414622, 108.24225931513551, 108.10645922412264, 107.97082950709394, 107.83536995029236, 107.70008034024369, 107.56496046373155, 107.43001010780615, 107.29522905979172, 107.16061710727512, 107.0261740381053, 106.89189964040686, 106.75779370256978, 106.62385601323247, 106.49008636132312, 106.35648453601821, 106.22305032676134, 106.08978352326525, 105.95668391550849, 105.82375129372012, 105.6909854484057, 105.55838617032697, 105.42595325050385, 105.2936864802354, 105.16158565106736, 105.02965055480037, 104.89788098352452, 104.76627672956067, 104.63483758550466, 104.50356334421393, 104.3724537988041, 104.24150874264402, 104.11072796936641, 103.98011127286539, 103.84965844728926, 103.71936928705169, 103.58924358681101, 103.4592811414934, 103.32948174628916, 103.19984519662705, 103.0703712882026, 102.94105981696924, 102.81191057913617, 102.68292337116729, 102.55409798977358, 102.42543423193278, 102.29693189487222, 102.16859077607782, 102.04041067328005, 101.91239138447187, 101.7845327079042, 101.65683444205943, 101.52929638569857, 101.40191833782038, 101.27470009767791, 101.14764146478078, 101.02074223888123, 100.8940022199919, 100.76742120837281, 100.64099900453509, 100.51473540923757, 100.38863022349062, 100.26268324855565, 100.13689428593977, 100.01126313740973, 99.88578960496243, 99.76047349086011, 99.63531459760561, 99.5103127279455, 99.38546768488689, 99.26077927166925, 99.13624729179337, 99.01187154899374, 98.88765184725436, 98.7635724512018, 98.63963141397771, 98.51571693497782, 98.39104992041594, 98.26433191215926, 98.13351930536221, 97.99827612911825, 97.85955023502056, 97.7221684325742, 97.59238981928695, 97.47902494354244])
  })
})

describe('Test of the Moving Regressor behaviour with random noisy equispaced data (y-axis) from the impulses of a stroke chain, second derivative, flanklength 12', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_01 'Basic Pyramid acceleration'
   */
  test('Noisy_Equispaced_SecondDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.randomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 70) // Theoretical value: 70, error: 0%
    testCurveAverage(curveMetrics, 53.475293217426135) // Theoretical value: 54.120747544999226, error: -1.19%
    testCurvePeak(curveMetrics, 98.59168734339723) // Theoretical value: 107.7679295288802, error: -8.51%
    testCurvePeakPosition(curveMetrics, 0.463768115942029) // Theoretical value: 0.463768115942029, error: 0%
    testCurve(curveMetrics, [2.048485575527974, 5.166948058751889, 8.517589164310149, 12.000433446119802, 15.423031098230316, 18.80697484706125, 22.10655480914398, 25.532723402185198, 29.138883921914356, 32.851775864255536, 36.545594384422564, 40.105321978766455, 43.40814661635801, 46.63647371403038, 49.80026181055809, 52.98578021960827, 56.28630132186838, 59.75982733143745, 63.402936425369205, 66.93938538778615, 70.3392180604783, 73.63686472878, 76.78763986093398, 79.86167697251108, 82.84557147003727, 85.79251740533314, 88.74755191986105, 91.55762970792331, 94.03685553003385, 96.05446551740809, 97.4746981600286, 98.30858847101265, 98.59168734339723, 98.32772512086751, 97.62262340002118, 96.39813488646718, 94.77400639394034, 92.71424097577763, 90.1606646987657, 87.21804609775849, 84.13050480347385, 81.00102226731008, 78.04681058930284, 75.40179682144165, 72.79511637897942, 70.26035033399174, 67.65987559731231, 65.08034544506762, 62.310549409407884, 59.30835090802469, 56.149242649825304, 52.99014679249907, 49.76800223795693, 46.48225281625817, 43.092827222267786, 39.64164875356323, 36.468692116433196, 33.46211139295945, 30.54672549779111, 27.628673980474325, 24.8109639729434, 22.12668574456195, 19.59517573543653, 17.07046407934824, 14.525450997021668, 12.010435974547333, 9.498585546297917, 6.981130868797352, 4.297784391394462, 1.4149657960990394])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_02 'Parabola acceleration'
   */
  test('Noisy_Equispaced_SecondDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.randomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 49.91047979701297) // Theoretical value: 51.50207425225561, error: -3.09%
    testCurvePeak(curveMetrics, 76.12835249450885) // Theoretical value: 77.28766178403413, error: -1.50%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [0.640307078024509, 3.6289687919625715, 7.2149159975704364, 11.160520206435395, 15.287753117923305, 19.489105124108576, 23.529184691492787, 27.3813803354157, 30.981798791254416, 34.572407175811335, 38.16787649603104, 41.747071317310905, 45.13566504646996, 48.207158038347416, 50.89224039039239, 53.36401234381178, 55.63087824254852, 57.8046043280332, 59.972062367978616, 62.169862929490336, 64.35441847458564, 66.3061090690962, 68.01147326310713, 69.48944822068793, 70.70027769787758, 71.73503813100385, 72.59988141884466, 73.36296356327588, 74.15430750967712, 74.89664256308009, 75.46705870545935, 75.83262839190918, 76.04811933141734, 76.12417870721198, 76.12835249450885, 76.03358851937989, 75.91473466897968, 75.69785326327758, 75.42700708911374, 75.04868279487106, 74.39148515560659, 73.45289822448333, 72.42201675818409, 71.3676460810386, 70.30338490663796, 69.4022645344759, 68.46943946204458, 67.5036145414504, 66.45466111846771, 65.32370180175435, 63.840470579415715, 62.038501893015045, 60.00805008228006, 57.87757310593499, 55.59621079039035, 53.132140469843684, 50.512088573560284, 47.73500801688641, 45.067442452789514, 42.49016400064286, 39.885254453469464, 37.20290019008248, 34.55810667978984, 31.955830679846617, 29.381838925906216, 26.723643219708688, 23.97773598400246, 21.19576186248561, 18.33108334483601, 15.349545586761888, 12.077873867473397, 8.545831466716374, 4.996861444102338, 1.4939380370983204])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_03 'dromedaryLeft acceleration'
   */
  test('Noisy_Equispaced_SecondDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.randomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.05329450159468) // Theoretical value: 49.84393337387397, error: -3.59%
    testCurvePeak(curveMetrics, 72.24463782918491) // Theoretical value: 73.8347843312229, error: -2.15%
    testCurvePeakPosition(curveMetrics, 0.3333333333333333) // Theoretical value: 0.32432432432432434, error: 2.78%
    testCurve(curveMetrics, [2.7413895434852975, 6.285386936980386, 10.458463747516559, 15.020096473904722, 19.76788759626489, 24.55488229580854, 29.153561464418587, 33.47820073320248, 37.46879084082467, 41.366882719688626, 45.166003375764895, 48.86564258034775, 52.29760572315087, 55.30588787842962, 57.84102326592923, 60.085708124993296, 62.066231686787965, 63.89789145658146, 65.64711174612579, 67.34066743012856, 68.91140681853213, 70.18320774216627, 71.19027229071663, 71.8623282693382, 72.17967405796412, 72.24463782918491, 72.07432154782755, 71.73569656964415, 71.34109355880874, 70.82906122807525, 70.16158149579203, 69.28044739890267, 68.19594813249546, 66.87421813311215, 65.35541375971347, 63.70423924285805, 62.03517958925801, 60.234300477250414, 58.35280286899732, 56.43176446124708, 54.38276264530476, 52.241418791273546, 50.25347843500423, 48.57912336811063, 47.37416099515391, 46.83870718596857, 46.80372600979734, 47.277103568481664, 48.15547746172113, 49.28088484510746, 50.41891866943223, 51.33648852985571, 52.09513305722959, 52.781325107632874, 53.23934512525656, 53.39011346242927, 53.17892292750253, 52.530484909339364, 51.738992607275975, 50.759929751211125, 49.49573366100563, 48.02216098247633, 46.33730599454146, 44.579740855246904, 42.638199446719824, 40.39950682560348, 37.85126136465424, 35.058648497599265, 32.02961222148483, 28.7115969782358, 24.86313386457994, 20.571850398946612, 16.05409847107566, 11.45448833190315, 6.9198766613926095, 2.4197590204227697])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_04 'dromedaryRight acceleration'
   */
  test('Noisy_Equispaced_SecondDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.randomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.24955290134638) // Theoretical value: 49.9324676067311, error: -3.37%
    testCurvePeak(curveMetrics, 70.20973845652945) // Theoretical value: 71.76142805053536, error: -2.16%
    testCurvePeakPosition(curveMetrics, 0.5866666666666667) // Theoretical value: 0.581081081081081, error: 0.96%
    testCurve(curveMetrics, [3.0631176207596957, 6.730145621993826, 11.005131656924046, 15.839229714891436, 20.937582394000668, 26.08983010386656, 31.11166103799894, 35.77957605802871, 39.91610095409623, 43.52083605684397, 46.74558940373909, 49.62997984940715, 52.16516397383078, 54.246729084473, 55.667451111563885, 56.37626633304663, 56.56830537545496, 56.31198561325631, 55.780957690795184, 55.0764865280886, 54.27177402983099, 53.47517144286318, 52.60126180450044, 51.81162426062576, 51.13959335218145, 50.63882066392001, 50.4598989973573, 50.64424590098686, 51.252245897978916, 52.32287861842053, 53.76249993411183, 55.40562249730724, 57.18361825034654, 58.978159494415976, 60.77505076653124, 62.48925400264587, 64.0841110223868, 65.57812873799544, 66.91458672371138, 68.12161688447145, 69.15207544364877, 69.82247843272899, 70.09173057722886, 70.20863393458147, 70.20973845652945, 70.1375424491195, 70.13363509591214, 70.04997079170509, 69.86467560116593, 69.54707855166893, 69.08302360886462, 68.25074137654966, 67.02919151282312, 65.53023191867777, 63.88176905763134, 62.02098711956145, 59.91691878854437, 57.59774409152386, 55.05718717931498, 52.54242575210444, 50.06747245299695, 47.49001395863563, 44.79094646548549, 42.05907193495193, 39.323716574801416, 36.55703085891726, 33.66680542706917, 30.62722795738936, 27.504401736320368, 24.267656001604728, 20.869348852877913, 17.12125705492256, 13.081085174761988, 8.987752866770908, 4.945322454815217, 1.0068415244709303])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_05 'Camel acceleration'
   */
  test('Noisy_Equispaced_SecondDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.randomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 78) // Theoretical value: 77, error: 1.30%
    testCurveAverage(curveMetrics, 46.43955279571301) // Theoretical value: 48.77198966975029, error: -4.78%
    testCurvePeak(curveMetrics, 75.04482095286765) // Theoretical value: 79.53987275969335, error: -5.65%
    testCurvePeakPosition(curveMetrics, 0.2077922077922078) // Theoretical value: 0.21052631578947367, error: -1.30%
    testCurve(curveMetrics, [6.446928641734267, 11.11766591993526, 16.536910211312996, 22.641696587722315, 29.08859822885717, 35.61555264167875, 41.98278790422059, 47.919667454706456, 53.21813614014501, 57.820286355000945, 61.94846205179344, 65.62777055504145, 68.87596671829942, 71.60914492397032, 73.53938803489233, 74.60377508037871, 75.04482095286765, 74.93513501972447, 74.41045218922456, 73.52396854852567, 72.26786145275763, 70.68736896360625, 68.60665280396323, 66.06825635500228, 62.85256249304828, 58.87989319618087, 54.350801890251354, 49.32571353714804, 43.93641746593578, 38.40107550567564, 32.80053209123214, 27.296469963506954, 22.053712578571997, 17.312853919409637, 13.361926682305068, 10.448606303204246, 8.942158018436528, 9.018263566954547, 10.506144173105211, 13.218527749974259, 16.817458199700983, 21.04193270187635, 25.699571421203633, 30.640351119448056, 35.7611100472674, 40.87961660552422, 45.97519045092825, 50.766771921546614, 55.19668327662025, 59.167118611037594, 62.57193242612029, 65.44302050132883, 67.74903937768697, 69.48666515041252, 70.77148357423924, 71.63578359732706, 72.03610759505536, 71.92367469509655, 71.28764033512952, 70.3922170388635, 69.18276851410748, 67.59092667132106, 65.73166617513633, 63.600178818051134, 61.24908604725263, 58.636925037047455, 55.648318305770246, 52.32326110650079, 48.66712098152586, 44.78256900163082, 40.50432109264574, 35.629480489581766, 30.237504398915764, 24.59665329116186, 18.82523228524321, 13.141406909677077, 7.580540469686009, 2.270876953643405])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_06 'Alps acceleration'
   */
  test('Noisy_Equispaced_SecondDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.randomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.36322615797359) // Theoretical value: 49.924977130234495, error: -3.13%
    testCurvePeak(curveMetrics, 84.35063537637794) // Theoretical value: 87.16166291612296, error: -3.23%
    testCurvePeakPosition(curveMetrics, 0.4666666666666667) // Theoretical value: 0.4594594594594595, error: 1.57%
    testCurve(curveMetrics, [0.41321029395451314, 3.366013914888448, 6.853225565875868, 10.844250355202467, 15.081335698828912, 19.378146257591585, 23.596946595093826, 27.4953645075506, 30.980987260420658, 34.003826939009826, 36.736328655772375, 39.201590524563926, 41.435644216801315, 43.335268324756676, 44.80987305504854, 45.9262401215113, 46.97232345576933, 48.006090372376896, 49.212101035247564, 50.7857840099972, 52.80372729359523, 55.28665067107616, 57.98743890506265, 60.841546102233124, 63.77435845642142, 66.69852642393278, 69.58744518416023, 72.3207946289888, 74.86865894032711, 77.31011636735826, 79.4927829119966, 81.28224103592441, 82.6123294873378, 83.5045197572138, 84.0767229541103, 84.35063537637794, 84.31060951405266, 84.02406528848644, 83.43751334043539, 82.57065723768535, 81.38169275388402, 79.7356327722076, 77.65785456004018, 75.24840259895872, 72.62057380531395, 69.92958408882605, 67.29709676550577, 64.58189526732158, 61.94154340718126, 59.41462256422725, 56.9871859451597, 54.633525014275556, 52.22058225782596, 49.900821430352295, 47.855017891039296, 46.08362720834132, 44.48966358811286, 42.96180773322336, 41.45011194025803, 40.24514447066012, 39.123608263386416, 37.91074955298711, 36.58916794669958, 35.11864275256602, 33.62804178399576, 32.022443249470236, 30.16652055759048, 28.026750428295053, 25.683893564739808, 23.119763411651135, 20.339963931421316, 17.057759782901886, 13.410457429156795, 9.584922304973615, 5.7217825228770245, 1.8884434235289371])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_07 'ArtificialStroke acceleration'
   */
  test('Noisy_Equispaced_SecondDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.randomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 72) // Theoretical value: 71, error: 1.41%
    testCurveAverage(curveMetrics, 51.91166875330359) // Theoretical value: 53.423596358207, error: -2.83%
    testCurvePeak(curveMetrics, 87.98719680956714) // Theoretical value: 90.6120080005848, error: -2.90%
    testCurvePeakPosition(curveMetrics, 0.43661971830985913) // Theoretical value: 0.4714285714285714, error: -7.38%
    testCurve(curveMetrics, [1.1162902745240912, 4.924214833818558, 9.112865547599302, 13.555655864923105, 18.08176702144108, 22.611796840402608, 27.053514635571684, 31.56860892447838, 36.10792828657337, 40.60954125961908, 44.945130241603266, 48.89260509814957, 52.434444402371085, 55.69112487267649, 58.73083285203245, 61.65058316411784, 64.54176371007165, 67.44322900804612, 70.32806839040015, 72.9167349683089, 75.20625849082371, 77.26113658431922, 79.00697057939182, 80.57712351128164, 81.94661480024837, 83.20349768141817, 84.46590667470112, 85.65152569612918, 86.63407296580388, 87.34757275719052, 87.78326545725615, 87.98719680956714, 87.95174463797872, 87.61744688761598, 87.09191406641156, 86.27756885377094, 85.19938431222907, 83.83549963850234, 82.04243836660523, 79.86828067379162, 77.50716841809832, 75.06420138139438, 72.67172860450633, 70.50136423536823, 68.31148383472515, 66.18624884865676, 64.00784507212255, 61.843854039868425, 59.46794055213917, 56.84501758041265, 54.07004767826191, 51.27864142800688, 48.4352357331585, 45.525235615670624, 42.517562649330166, 39.42940454330533, 36.638051716533525, 34.015612355681334, 31.49344335587373, 28.96512711828217, 26.55153506866018, 24.282566357845845, 22.15058833641381, 20.024678785477228, 17.887548240319028, 15.775351621195261, 13.6654521759929, 11.540001274739524, 9.241370592786055, 6.708424502832347, 4.14926678326457, 1.6160320951704394])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_08 'cleanSimulatorDrive acceleration'
   */
  test('Noisy_Equispaced_SecondDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.randomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 49.91047979701297) // Theoretical value: 51.50207425225561, error: -3.09%
    testCurvePeak(curveMetrics, 76.12835249450885) // Theoretical value: 77.28766178403413, error: -1.50%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [0.640307078024509, 3.6289687919625715, 7.2149159975704364, 11.160520206435395, 15.287753117923305, 19.489105124108576, 23.529184691492787, 27.3813803354157, 30.981798791254416, 34.572407175811335, 38.16787649603104, 41.747071317310905, 45.13566504646996, 48.207158038347416, 50.89224039039239, 53.36401234381178, 55.63087824254852, 57.8046043280332, 59.972062367978616, 62.169862929490336, 64.35441847458564, 66.3061090690962, 68.01147326310713, 69.48944822068793, 70.70027769787758, 71.73503813100385, 72.59988141884466, 73.36296356327588, 74.15430750967712, 74.89664256308009, 75.46705870545935, 75.83262839190918, 76.04811933141734, 76.12417870721198, 76.12835249450885, 76.03358851937989, 75.91473466897968, 75.69785326327758, 75.42700708911374, 75.04868279487106, 74.39148515560659, 73.45289822448333, 72.42201675818409, 71.3676460810386, 70.30338490663796, 69.4022645344759, 68.46943946204458, 67.5036145414504, 66.45466111846771, 65.32370180175435, 63.840470579415715, 62.038501893015045, 60.00805008228006, 57.87757310593499, 55.59621079039035, 53.132140469843684, 50.512088573560284, 47.73500801688641, 45.067442452789514, 42.49016400064286, 39.885254453469464, 37.20290019008248, 34.55810667978984, 31.955830679846617, 29.381838925906216, 26.723643219708688, 23.97773598400246, 21.19576186248561, 18.33108334483601, 15.349545586761888, 12.077873867473397, 8.545831466716374, 4.996861444102338, 1.4939380370983204])
  })

  /**
   * Clean data from the impulse stream of BasicCurves.ts, as CurveMetrics.test.ts has no tests at the impulses of a recovery
   */
  test('Noisy_Equispaced_SecondDerivative_09: Correct movingRegressor behaviour with the cleanSimulatorRecovery', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.randomNoise), 2 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurveAverage(curveMetrics, undefined) // Theoretical value: undefined, error: 0%
    testCurvePeak(curveMetrics, undefined) // Theoretical value: undefined, error: 0%
    testCurvePeakPosition(curveMetrics, undefined) // Theoretical value: undefined, error: 0%
    testCurve(curveMetrics, [])
  })
})

describe('Test of the Moving Regressor behaviour with random noisy equispaced data (y-axis) from the impulses of a stroke chain, first derivative of the second integral, flanklength 12', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_09 'Basic Pyramid velocity'
   */
  test('Noisy_Partial_Equispaced_FirstDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.randomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.54280853761114) // Theoretical value: 116.5297625875102, error: 0.011%
    testCurvePeak(curveMetrics, 131.9550763966827) // Theoretical value: 131.9138794662544, error: 0.031%
    testCurvePeakPosition(curveMetrics, 0.9240506329113924) // Theoretical value: 0.9113924050632911, error: 1.39%
    testCurve(curveMetrics, [97.48482984513696, 97.40895141764483, 97.35657532870076, 97.32453729902052, 97.33027897617029, 97.3757681595561, 97.47029760719236, 97.61227741581737, 97.79849547200453, 98.02851396827097, 98.29412239654711, 98.59468406338735, 98.93395927105004, 99.30240444783425, 99.70077061322772, 100.12615360463735, 100.5883970443906, 101.09478266615577, 101.63862162735882, 102.21746805987596, 102.82338547453327, 103.45317205414455, 104.1036855268423, 104.77688013729363, 105.48270469956418, 106.22593995077591, 107.00282260564927, 107.82099779181931, 108.66533039554054, 109.53001108000251, 110.41667314701829, 111.3167879405762, 112.22627471888154, 113.14661035226266, 114.08473941511966, 115.03492992131612, 115.99023212079123, 116.93628737380038, 117.86295845436007, 118.762178812647, 119.61759119845476, 120.4310752460392, 121.20554139692638, 121.93861895310147, 122.63087469505149, 123.29324157842359, 123.92511658607611, 124.53899563647678, 125.1330523244331, 125.70640166410118, 126.2557786046545, 126.78831897695147, 127.30254187676758, 127.7958696739392, 128.26312170432345, 128.69826753988258, 129.0975003748046, 129.45914544514588, 129.7816105373669, 130.07034539855985, 130.32868390440998, 130.56770432794963, 130.78504234594072, 130.98853494248516, 131.17725514392782, 131.35070981414736, 131.50342801790518, 131.63461047763087, 131.74086976142297, 131.82616842085375, 131.88808652712086, 131.92671142086976, 131.94971454529343, 131.9550763966827, 131.94096605900484, 131.90430331377001, 131.84129530995662, 131.7464592617706, 131.62039303532617, 131.4711693140228])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_10 'Parabola velocity'
   */
  test('Noisy_Partial_Equispaced_FirstDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.randomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.36626082905943) // Theoretical value: 116.35273976235646, error: 0.012%
    testCurvePeak(curveMetrics, 131.8069719400434) // Theoretical value: 131.73077482640673, error: 0.058%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9367088607594937, error: 1.35%
    testCurve(curveMetrics, [97.48507620896709, 97.43465190210247, 97.42069922115697, 97.43928990635527, 97.50875570245533, 97.63083375852077, 97.81493863080817, 98.05421184529683, 98.34329325200649, 98.6774512591619, 99.05057459550875, 99.45930909843082, 99.90474324678061, 100.37842708850951, 100.87905176858118, 101.3956987783481, 101.93869702473972, 102.51628710807205, 103.12001139819716, 103.74373235545823, 104.3828604337204, 105.03272256898788, 105.6892516706651, 106.35224501722752, 107.02838563995647, 107.72497043437971, 108.43897997878707, 109.1643851806254, 109.89611970102101, 110.62390125357456, 111.3475559773218, 112.06088199558087, 112.76295406318536, 113.45589294491833, 114.15148383042754, 114.84921285803387, 115.55422588908243, 116.26490620637378, 116.97359814902597, 117.67213558974504, 118.35456805742751, 119.02274606850608, 119.67750375659716, 120.31605239340223, 120.93811062798437, 121.54736668127458, 122.14170123686165, 122.72811038907076, 123.3096004885802, 123.88487387911192, 124.44762934222882, 125.00370139018196, 125.55130925499236, 126.08817379596002, 126.60787259709116, 127.10227438272887, 127.56635005128908, 127.9998901044363, 128.3987872949852, 128.76505906291436, 129.1040709989255, 129.42592128675815, 129.72782847558045, 130.01891677844336, 130.29477674637118, 130.55511022771037, 130.7949787352076, 131.00942118467808, 131.1965070438135, 131.3591079043211, 131.4960293631563, 131.60761593944596, 131.69762696313825, 131.76271789022115, 131.80012291182248, 131.8069719400434, 131.7795262572621, 131.7126302423829, 131.60686974652208, 131.47003130123076])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_11 'dromedaryLeft velocity'
   */
  test('Noisy_Partial_Equispaced_FirstDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.randomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.23580178155635) // Theoretical value: 116.2211317670387, error: 0.013%
    testCurvePeak(curveMetrics, 131.67064351451035) // Theoretical value: 131.57781622570928, error: 0.071%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.4940518369132, 97.45605921941396, 97.46152791981524, 97.50856496142943, 97.6149345999017, 97.78360567644621, 98.02317276760463, 98.32729472747803, 98.68574977081181, 99.09530750718187, 99.5462165570134, 100.03510066211953, 100.56051043772118, 101.11527241977467, 101.69431264604805, 102.28817218989207, 102.90345942079563, 103.54860348360734, 104.21527342492152, 104.89750235533603, 105.59000795328882, 106.29029904017108, 106.9888743439235, 107.68396916788782, 108.38557230256362, 109.09989138704884, 109.82265421441434, 110.54742450502448, 111.26567837000522, 111.96929047813836, 112.65714111885671, 113.32041617323227, 113.96109291943185, 114.58569202764352, 115.20085139900232, 115.80612718730305, 116.40722550087634, 116.99980687737843, 117.57668216832951, 118.1295239912717, 118.64825700823513, 119.13426443281003, 119.5906964909563, 120.01280723175739, 120.40552153329935, 120.7798093285599, 121.13946766432178, 121.49783129999281, 121.8633449990487, 122.23911488458651, 122.63537000264722, 123.05609013104288, 123.50571340232483, 123.97910689411975, 124.46792559204692, 124.95871995809955, 125.44351540244026, 125.9190773148116, 126.37721821321304, 126.81493804798322, 127.23456713401913, 127.64407972058973, 128.04752053233324, 128.44949507767183, 128.84631039070098, 129.23272482373642, 129.60001390428596, 129.94186786242832, 130.25571406169098, 130.54197574804581, 130.80166676352778, 131.03263796672132, 131.23502689241604, 131.40583655887414, 131.54008960815645, 131.6296305703129, 131.67064351451035, 131.65968185077887, 131.59560191227112, 131.48735408912233])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_12 'dromedaryRight velocity'
   */
  test('Noisy_Partial_Equispaced_FirstDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.randomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.19170649312825) // Theoretical value: 116.175936813199, error: 0.014%
    testCurvePeak(curveMetrics, 131.73787027931664) // Theoretical value: 131.6560112556578, error: 0.062%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9493670886075949, error: 0%
    testCurve(curveMetrics, [97.49016809692591, 97.48909956486796, 97.54341471660786, 97.65522492854407, 97.84075601164379, 98.09739519228097, 98.42786099803146, 98.82690138863194, 99.27375185539825, 99.76571943409851, 100.29294065203976, 100.85232536680837, 101.43594028252585, 102.0326687390882, 102.63584583164743, 103.24015327218467, 103.85033715187075, 104.462718049834, 105.06750541207066, 105.65835532893095, 106.22793666442794, 106.76812444736186, 107.27940590372106, 107.76046004532589, 108.22119469634015, 108.67059815186406, 109.1183938218607, 109.57489216540438, 110.03966219082764, 110.5103254005329, 110.98944020423033, 111.48358605947249, 111.99280400893804, 112.51855480113011, 113.07043272330685, 113.6444860152792, 114.24420453425489, 114.86454445302672, 115.49917352434306, 116.14220591523468, 116.78269868472097, 117.41991030776654, 118.05492326099221, 118.68529086999496, 119.30721973184802, 119.92603524024139, 120.5371240208334, 121.14649325147172, 121.7581297080053, 122.36765190229181, 122.97016021254149, 123.57336658723307, 124.17233385813495, 124.76454414984494, 125.34391554606873, 125.90043919479695, 126.42875390953577, 126.92915989224315, 127.39628411661755, 127.83142878805302, 128.2397515791792, 128.62987173446191, 128.99940019256996, 129.3586523197004, 129.70051335056095, 130.02430456710934, 130.32581400027595, 130.59975247152155, 130.84306834647765, 131.0587607283488, 131.2452571542716, 131.4039304671271, 131.53565892211068, 131.6374163528306, 131.70521157236539, 131.73787027931664, 131.73007838922453, 131.67722547428204, 131.5802206482199, 131.44838966615646])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_13 'Camel velocity'
   */
  test('Noisy_Partial_Equispaced_FirstDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.randomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 115.96716287925372) // Theoretical value: 115.95126256624819, error: 0.014%
    testCurvePeak(curveMetrics, 131.6197322513798) // Theoretical value: 131.523677276151, error: 0.073%
    testCurvePeakPosition(curveMetrics, 0.9746835443037974) // Theoretical value: 0.9746835443037974, error: 0%
    testCurve(curveMetrics, [97.48547748393216, 97.51178041773301, 97.60802227118755, 97.77693395409433, 98.03781060212029, 98.39016521496129, 98.83737162902318, 99.36716392855249, 99.95636376139555, 100.59951713380644, 101.28528018375107, 102.00887512194441, 102.76293507575394, 103.53742556739269, 104.31958243500884, 105.10298105483133, 105.89149784567542, 106.68453412364624, 107.47169654272506, 108.24498375506744, 108.99911490373518, 109.72517447627183, 110.41834653452713, 111.07624975423528, 111.70933729479026, 112.32159691576715, 112.90473798718341, 113.45281596021141, 113.94818300197207, 114.37399000993088, 114.7215300090414, 114.98430396322603, 115.16480399548428, 115.26349199157553, 115.29917388801239, 115.28318278489493, 115.24568807798602, 115.20626473343894, 115.17868409371086, 115.18606933082548, 115.24721157004299, 115.36430736862495, 115.54655715088384, 115.79633136119611, 116.11258802779349, 116.48965999964182, 116.9147843943964, 117.38697613504672, 117.89395254165487, 118.42910811864732, 118.99161115925386, 119.5888068427372, 120.22287227696785, 120.87936467828177, 121.54728728602811, 122.21818031938449, 122.88127111552683, 123.5338081105686, 124.1653078400497, 124.77509644696806, 125.36293566456521, 125.93861762768529, 126.50305703495968, 127.06017537246777, 127.60742126350988, 128.13661973607617, 128.64166322698964, 129.11166614871973, 129.54555565348687, 129.94305185370843, 130.30493569002905, 130.63178667347975, 130.92303909615927, 131.1725986781202, 131.37392510746685, 131.51538168826724, 131.59981760253117, 131.6197322513798, 131.5757594706511, 131.4770699469263])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_14 'Alps velocity'
   */
  test('Noisy_Partial_Equispaced_FirstDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.randomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.33373303297992) // Theoretical value: 116.31901112356518, error: 0.013%
    testCurvePeak(curveMetrics, 131.7173150527464) // Theoretical value: 131.63400356610939, error: 0.063%
    testCurvePeakPosition(curveMetrics, 0.9620253164556962) // Theoretical value: 0.9620253164556962, error: 0%
    testCurve(curveMetrics, [97.49476520652662, 97.46849530048169, 97.48713713058103, 97.55179080979639, 97.67712664041429, 97.86204501451894, 98.10993137031265, 98.4157463147849, 98.76536554593594, 99.15364316306696, 99.5743716832065, 100.02126216550457, 100.48909209467146, 100.9675413364389, 101.44816634728346, 101.92289498847663, 102.39665263192086, 102.87637044767746, 103.35907051396373, 103.84431811292359, 104.33304355360349, 104.83009716489715, 105.3500354249278, 105.90058532512711, 106.49199035053448, 107.13135405513208, 107.81652549650573, 108.5450060440129, 109.3020430894361, 110.07473893761914, 110.86163267078337, 111.6481929663804, 112.43087760181788, 113.20903192922913, 113.99436038264719, 114.78629765916128, 115.58568185821593, 116.38575361085202, 117.17927154113602, 117.96139484944581, 118.71900659246603, 119.451763210992, 120.16051198239256, 120.84124246999863, 121.4920515829051, 122.10940844456104, 122.69358263794021, 123.25366851128251, 123.78518821257364, 124.28507987903254, 124.75432277902837, 125.19951190766977, 125.62899186631074, 126.04142564630621, 126.43809652035736, 126.8198317044795, 127.18448168607313, 127.53206893208502, 127.86690172247327, 128.190336467439, 128.5025528748083, 128.80881237801805, 129.1120515047476, 129.4140200886448, 129.71490806372648, 130.00808913771834, 130.28567213664797, 130.54212352756343, 130.7748904444726, 130.98442274639964, 131.17247612343658, 131.33605557041983, 131.47527994123595, 131.58758898439083, 131.66820338828424, 131.71305162282385, 131.7173150527464, 131.6759642065639, 131.58881685193495, 131.4651739074897])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_15 'ArtificialStroke velocity'
   */
  test('Noisy_Partial_Equispaced_FirstDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.randomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 118.09260515421552) // Theoretical value: 118.08210601480499, error: 0.0089%
    testCurvePeak(curveMetrics, 132.08517514981187) // Theoretical value: 132.00975548138237, error: 0.057%
    testCurvePeakPosition(curveMetrics, 0.9012345679012346) // Theoretical value: 0.9012345679012346, error: 0%
    testCurve(curveMetrics, [97.49994570588382, 97.42859174921622, 97.40050316664586, 97.42327518971545, 97.51286617469906, 97.6719251220905, 97.89684494691858, 98.18375265003817, 98.52302107274903, 98.90851026890931, 99.34301731423295, 99.81504665296978, 100.32291232050159, 100.85624547253866, 101.42267997222979, 102.03273357892095, 102.67798461463087, 103.35093194492362, 104.04500874755325, 104.75496553290168, 105.47765616117289, 106.2123832323091, 106.96499079565297, 107.74121818401329, 108.53902763509723, 109.35400128825813, 110.17793976722112, 111.00069710564787, 111.82430156136286, 112.63950369314864, 113.44664370318105, 114.24822902142216, 115.0565863523774, 115.87164028221412, 116.69449589039266, 117.51828602569321, 118.33427314120365, 119.13475503474433, 119.90684567047992, 120.65136453993614, 121.36593809916621, 122.04705008491862, 122.69561937970309, 123.31462580014733, 123.90355252126079, 124.47811128302556, 125.03670844048668, 125.57933734286559, 126.10088409679054, 126.60952118666142, 127.1033438716156, 127.57908491958125, 128.0327966743933, 128.45689969027887, 128.8477507309346, 129.20376543108867, 129.52367913861693, 129.8130194711663, 130.0751520567176, 130.32071251207302, 130.54756103950947, 130.76449806272453, 130.96968191692253, 131.16265449872205, 131.33875128189672, 131.49429042703093, 131.62855827573156, 131.74449406192412, 131.84151239830928, 131.91806452833097, 131.98322557007134, 132.0339386815052, 132.06959464656506, 132.08517514981187, 132.07719620137547, 132.04126466786573, 131.97541933746163, 131.88233592130263, 131.7603731374787, 131.61124791105405, 131.44282112986602, 131.26780978492124])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_16 'cleanSimulatorDrive velocity'
   */
  test('Noisy_Partial_Equispaced_FirstDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.randomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.36626082905943) // Theoretical value: 116.35273976235646, error: 0.012%
    testCurvePeak(curveMetrics, 131.8069719400434) // Theoretical value: 131.73077482640673, error: 0.058%
    testCurvePeakPosition(curveMetrics, 0.9493670886075949) // Theoretical value: 0.9367088607594937, error: 1.35%
    testCurve(curveMetrics, [97.48507620896709, 97.43465190210247, 97.42069922115697, 97.43928990635527, 97.50875570245533, 97.63083375852077, 97.81493863080817, 98.05421184529683, 98.34329325200649, 98.6774512591619, 99.05057459550875, 99.45930909843082, 99.90474324678061, 100.37842708850951, 100.87905176858118, 101.3956987783481, 101.93869702473972, 102.51628710807205, 103.12001139819716, 103.74373235545823, 104.3828604337204, 105.03272256898788, 105.6892516706651, 106.35224501722752, 107.02838563995647, 107.72497043437971, 108.43897997878707, 109.1643851806254, 109.89611970102101, 110.62390125357456, 111.3475559773218, 112.06088199558087, 112.76295406318536, 113.45589294491833, 114.15148383042754, 114.84921285803387, 115.55422588908243, 116.26490620637378, 116.97359814902597, 117.67213558974504, 118.35456805742751, 119.02274606850608, 119.67750375659716, 120.31605239340223, 120.93811062798437, 121.54736668127458, 122.14170123686165, 122.72811038907076, 123.3096004885802, 123.88487387911192, 124.44762934222882, 125.00370139018196, 125.55130925499236, 126.08817379596002, 126.60787259709116, 127.10227438272887, 127.56635005128908, 127.9998901044363, 128.3987872949852, 128.76505906291436, 129.1040709989255, 129.42592128675815, 129.72782847558045, 130.01891677844336, 130.29477674637118, 130.55511022771037, 130.7949787352076, 131.00942118467808, 131.1965070438135, 131.3591079043211, 131.4960293631563, 131.60761593944596, 131.69762696313825, 131.76271789022115, 131.80012291182248, 131.8069719400434, 131.7795262572621, 131.7126302423829, 131.60686974652208, 131.47003130123076])
  })

  /**
   * Clean data from the impulse stream of BasicCurves.ts, as CurveMetrics.test.ts has no tests at the impulses of a recovery
   */
  test('Noisy_Partial_Equispaced_FirstDerivative_09: Correct movingRegressor behaviour with the cleanSimulatorRecovery', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.randomNoise), 2 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 237) // Theoretical value: 237, error: 0%
    testCurveAverage(curveMetrics, 113.51828854677898) // Theoretical value: 113.5225495386313, error: -0.0038%
    testCurvePeak(curveMetrics, 131.40964373281787) // Theoretical value: 131.16432426900144, error: 0.19%
    testCurvePeakPosition(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurve(curveMetrics, [131.40964373281787, 131.25991005241883, 131.0859340306012, 130.88815285570206, 130.67456863965202, 130.45397014087743, 130.22642458999363, 130.00172894858042, 129.7851583250587, 129.57864878900403, 129.3899279693601, 129.22150560799875, 129.07153412177928, 128.9346230513139, 128.80642081924532, 128.67831303132272, 128.54604966551653, 128.40485870110228, 128.2481798548459, 128.08159382994407, 127.90513631186784, 127.72302685641111, 127.54449024168716, 127.3740216376431, 127.20978068042317, 127.05739923777956, 126.91094424988819, 126.76961268154166, 126.62878105222185, 126.48254621547851, 126.33102559367114, 126.17373998939615, 126.0030034101073, 125.82581465698638, 125.64929225939764, 125.47405071526399, 125.2979035485696, 125.1317558425736, 124.97114773778988, 124.81755911054522, 124.67029031705925, 124.52722388295724, 124.3901101250087, 124.25113167719624, 124.10534651969819, 123.95595654288907, 123.80103433378407, 123.64042116897966, 123.47540685895325, 123.30940441431356, 123.1450277218267, 122.9845874960512, 122.83126704934467, 122.68232732194807, 122.53476828922007, 122.38266546328073, 122.22818071169716, 122.07326454084688, 121.92122963403938, 121.77743776758344, 121.64429790274563, 121.51963730780072, 121.39503620098786, 121.26722370306845, 121.13122312714351, 120.98352502900053, 120.81909961297019, 120.63763022127873, 120.44791270788978, 120.25465664309226, 120.07088125940511, 119.9031655771843, 119.75138172300487, 119.61348398290204, 119.48410870609793, 119.36094547764493, 119.24313221355037, 119.12492546366857, 118.99844378167222, 118.861226933619, 118.71565163564046, 118.56556240210017, 118.41071552576737, 118.25555711388397, 118.0979008986264, 117.93898359116042, 117.77970300461055, 117.62297790175597, 117.47050913513984, 117.31740346117734, 117.16055011663401, 117.00263927481113, 116.84576910711598, 116.68897483376975, 116.53008275368207, 116.37226866091844, 116.21613148776323, 116.06450163769495, 115.91594781309598, 115.77414775843899, 115.63461396141439, 115.49538843155867, 115.35458255951772, 115.21520418734627, 115.0784486668296, 114.94603010898861, 114.81731361694938, 114.69226024097858, 114.57143763887774, 114.44985544962206, 114.32362563463901, 114.1948019352297, 114.05397488936453, 113.89832010400065, 113.72194526863505, 113.53510950214718, 113.34101396498224, 113.144236843062, 112.95318958610193, 112.77196054835878, 112.6048009048754, 112.45542710289466, 112.32848688129623, 112.22074794162316, 112.13014946535796, 112.04534620814769, 111.95692107484334, 111.86184729261014, 111.74848509040817, 111.61692376374458, 111.4702322653765, 111.31195538629986, 111.1494424363981, 110.98883056536627, 110.83691391182676, 110.69808545318621, 110.57332130209963, 110.45483800793366, 110.34039713850987, 110.22285849347496, 110.09491021392301, 109.96262740540891, 109.82595715434441, 109.6870494691241, 109.54773050722302, 109.40625569321966, 109.26695833567298, 109.12479437939366, 108.97875128588342, 108.83036860610484, 108.68143976031516, 108.53143267619674, 108.38417440422661, 108.24046614914366, 108.098785546686, 107.9565013362948, 107.81578597132972, 107.6775698420413, 107.54334820377873, 107.410703441255, 107.28257699789461, 107.16163483199698, 107.04613553996079, 106.93525666860471, 106.82637670942603, 106.70997177134032, 106.57964754937498, 106.43229279176136, 106.26856833175519, 106.0983809217523, 105.92460496132765, 105.75900226740929, 105.60497796167623, 105.47137562596376, 105.35532576779896, 105.25605938289954, 105.16445530900928, 105.0735237324027, 104.97599669814946, 104.86876415675836, 104.74685125697387, 104.61153491992243, 104.46409992128727, 104.30651838749499, 104.14666523538112, 103.9909899539832, 103.83844082791738, 103.69371883849496, 103.5517639573881, 103.41476997478865, 103.2834198943962, 103.15681364160781, 103.03081091516546, 102.90617820693298, 102.78453882829675, 102.66448790003763, 102.54771092780156, 102.43160155605041, 102.31175336448644, 102.18474675551762, 102.04781259626905, 101.90194352116102, 101.74830444563783, 101.59246850051073, 101.43756788199319, 101.2896502969509, 101.15245182503472, 101.03290132446719, 100.92922777024468, 100.83560385668221, 100.74703151325885, 100.65629257890987, 100.55920342398012, 100.45205269288564, 100.33650935640256, 100.21421289310122, 100.08896500359423, 99.961034129447, 99.82905141063068, 99.69494069619395, 99.55724972466267, 99.41286301560804, 99.26114947346869, 99.10320371176886, 98.94429896028085, 98.79076054684519, 98.6446050671539, 98.51571980847294, 98.40246604150803, 98.30145116232845, 98.20662159626977, 98.11673383245916, 98.01961706549741, 97.91102297096366, 97.790848339404, 97.67271994733848, 97.56537484604759])
  })
})

describe('Test of the Moving Regressor behaviour with systematic noisy equispaced data (y-axis) from the impulses of a stroke chain, second derivative, flanklength 12', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_01 'Basic Pyramid acceleration'
   */
  test('Biased_Equispaced_SecondDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.systematicNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 71) // Theoretical value: 70, error: 1.43%
    testCurveAverage(curveMetrics, 52.62542859270044) // Theoretical value: 54.120747544999226, error: -2.76%
    testCurvePeak(curveMetrics, 98.80762820697541) // Theoretical value: 107.7679295288802, error: -8.31%
    testCurvePeakPosition(curveMetrics, 0.4857142857142857) // Theoretical value: 0.463768115942029, error: 4.73%
    testCurve(curveMetrics, [0.30490608390252605, 2.527522318005158, 5.665985061878335, 9.276153043934332, 12.691488420973243, 15.857644824219134, 18.981971966159914, 22.207346779893832, 25.89766191044276, 29.72562561359017, 33.28564331920708, 36.36127305091819, 39.43603468398226, 42.72433293501044, 46.40390370804323, 50.167241627021674, 53.62502622512215, 56.535258134827274, 59.444912670584834, 62.674276039672094, 66.28793657888934, 69.96662753139108, 73.24541383882918, 75.97835601112278, 78.75167530366615, 81.89226964200341, 85.37675417755204, 88.80346124094858, 91.502392318272, 93.18124305933999, 94.75907279814363, 96.54533774541824, 97.83306368042294, 98.7256757606805, 98.80762820697541, 97.43844233555295, 95.68665386042815, 94.18743371688925, 92.34903352207819, 90.35691880177427, 87.87349011548572, 84.52640062987204, 80.93609883319871, 77.8480639645204, 75.35162657670578, 72.94483105812591, 69.9992646981219, 66.60014565040868, 63.056457025087035, 59.973273489484704, 57.520452755096144, 55.24009127066197, 52.4626405700967, 49.17844331832976, 45.671342578597965, 42.59804683637053, 40.14913261292908, 37.949232673154775, 35.29762553618247, 32.08138066048324, 28.596101215465755, 25.515081857893076, 23.05836453568075, 20.907372546690134, 18.345576709096285, 15.185234706683973, 11.713821057004964, 8.613848364611696, 6.147931847917544, 4.020753681074336, 1.5737041589324658])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_02 'Parabola acceleration'
   */
  test('Biased_Equispaced_SecondDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.systematicNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 49.997837931613844) // Theoretical value: 51.50207425225561, error: -2.92%
    testCurvePeak(curveMetrics, 76.82888966436252) // Theoretical value: 77.28766178403413, error: -0.59%
    testCurvePeakPosition(curveMetrics, 0.4794520547945205) // Theoretical value: 0.4583333333333333, error: 4.61%
    testCurve(curveMetrics, [1.701509981056776, 4.635088626991445, 7.6559388719460655, 11.630902035684901, 16.040822270812363, 20.19034297456792, 23.766529615679538, 27.355297349765163, 31.034453485451955, 34.896505593502575, 38.74262808863501, 42.119876383989585, 44.689805839910726, 47.312730687235096, 50.234186110755644, 53.25032689312113, 56.177693618437736, 58.60863662616657, 60.28817911091797, 61.97546721867175, 63.97494544295754, 66.1798898137879, 68.2364043995849, 69.75910271780381, 70.57121937928487, 71.23918256179735, 72.28065652148541, 73.57383714511545, 74.85277770647797, 75.53465235380203, 75.54851820700155, 75.37916526045557, 75.67826157562294, 76.2012438581107, 76.77174242311843, 76.82888966436252, 76.12468429421877, 75.30779649615886, 74.8395136414631, 74.71489405687146, 74.61867634186918, 74.11039073106696, 72.77231212425457, 71.28228623867867, 70.06571291091147, 69.34941322933136, 68.71107373928811, 67.57782516707601, 65.72001231820188, 63.58265499331547, 61.80695914216114, 60.432221181754464, 59.24281739873852, 57.51283328861883, 55.133086783617735, 52.425991054468504, 50.07860921303063, 48.159122219396465, 46.47159890318385, 44.28182286978233, 41.39285442181454, 38.16251327279207, 35.29486952365103, 32.89702780192286, 30.714039598649098, 28.08065116600046, 24.67332086744127, 20.919498266341378, 17.50674238795643, 14.519761184040982, 11.82575990993112, 8.744670201815497, 5.0037525529269455, 0.8648270326132902])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_03 'dromedaryLeft acceleration'
   */
  test('Biased_Equispaced_SecondDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.systematicNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 77) // Theoretical value: 75, error: 2.67%
    testCurveAverage(curveMetrics, 47.58350745850659) // Theoretical value: 49.84393337387397, error: -4.54%
    testCurvePeak(curveMetrics, 72.11425307723177) // Theoretical value: 73.8347843312229, error: -2.33%
    testCurvePeakPosition(curveMetrics, 0.3157894736842105) // Theoretical value: 0.32432432432432434, error: -2.63%
    testCurve(curveMetrics, [0.2568028429791945, 3.769419513741495, 7.261415555927375, 10.8901780581784, 15.494298634059264, 20.512111746077316, 25.24374828739299, 29.34790368079542, 33.40042279950337, 37.44136127262428, 41.68066228997291, 45.75522318275473, 49.25165946737438, 51.81929049841274, 54.38479863752556, 57.24924604239941, 60.13607963360172, 62.80650997803554, 64.87141446618715, 66.08057636607795, 67.19398253892592, 68.64109974720027, 70.10862355350885, 71.40715811984788, 72.11425307723177, 72.01343774510865, 71.7423939027523, 71.75410903256433, 71.88781734795134, 72.02051963158857, 71.64889796277605, 70.47355023995604, 69.09197230798151, 67.92807416011999, 66.94747123699884, 66.00243831892236, 64.58471878375912, 62.39543472013171, 59.87010213586347, 57.711533877270675, 56.02200676410024, 54.5694276856934, 52.76239357570142, 50.814627838563304, 48.88615758897115, 47.59578503826277, 47.53131738252632, 47.88871738762422, 47.98452188377052, 48.02523523906918, 48.12226002861786, 48.776252348861924, 50.1850898985477, 51.74457589721622, 52.71981058830216, 52.76099324963402, 52.563073282310285, 52.58313802495037, 52.64909124719264, 52.80616625535151, 52.3789194717214, 50.861278806258966, 48.903018258728075, 47.10487678773466, 45.40309134423741, 43.831150194132675, 41.78392294638174, 38.64710466195173, 34.920875157298035, 31.33395111740238, 27.757448317563682, 24.440087729347184, 20.77921324411392, 16.128127737686533, 10.90257122365259, 6.19277357882659, 2.380311128621733])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_04 'dromedaryRight acceleration'
   */
  test('Biased_Equispaced_SecondDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.systematicNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.38131197004026) // Theoretical value: 49.9324676067311, error: -3.11%
    testCurvePeak(curveMetrics, 70.49868876955075) // Theoretical value: 71.76142805053536, error: -1.76%
    testCurvePeakPosition(curveMetrics, 0.56) // Theoretical value: 0.581081081081081, error: -3.63%
    testCurve(curveMetrics, [3.755999569951225, 7.962656019133286, 12.16815462340746, 16.43372369971149, 21.608157249590835, 26.961821629636415, 31.852751115230255, 35.867484682083145, 39.730704753849984, 43.52570989478513, 47.180609855343015, 50.39410530121566, 52.774928464182885, 53.90119551514422, 54.86968977502998, 56.02995221191615, 56.689050120098884, 57.08043231173939, 56.91887247622753, 55.83395983845517, 54.39073500012923, 53.312970603991914, 52.577089890158035, 52.027874121402704, 51.36093159738742, 50.70089643293607, 50.13696499637316, 50.152968966005616, 51.322832810158125, 52.8679745345737, 54.21667005689318, 55.46523208120832, 56.81506924561704, 58.46603921274753, 60.76490729899117, 63.09345593186987, 64.801515133675, 65.67192014063079, 66.32895270939319, 67.41417162723351, 68.66336888991192, 69.8919310475342, 70.49868876955075, 70.27373884175255, 69.8473397662381, 69.7964722027576, 69.98481740333797, 70.23272427316408, 69.98078020879669, 68.82764596503512, 67.45919686891494, 66.3421610315568, 65.57986190928501, 64.90277772283261, 63.72239447042258, 61.7049668512441, 59.32729767170843, 57.25908951577416, 55.53734968954409, 53.99228708271575, 51.90351830013358, 49.043716580930514, 45.802699034999065, 42.9061659456134, 40.33705204109954, 37.970795671947286, 35.15007760209726, 31.473393713165088, 27.402549284355548, 23.609234014111564, 20.116076903730285, 16.922751922552308, 13.363960213681214, 9.086718313807452, 4.3767326687299795, 0.2602458319197608])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_05 'Camel acceleration'
   */
  test('Biased_Equispaced_SecondDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.systematicNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 78) // Theoretical value: 77, error: 1.30%
    testCurveAverage(curveMetrics, 46.623985873296434) // Theoretical value: 48.77198966975029, error: -4.40%
    testCurvePeak(curveMetrics, 75.82193795786878) // Theoretical value: 79.53987275969335, error: -4.67%
    testCurvePeakPosition(curveMetrics, 0.22077922077922077) // Theoretical value: 0.21052631578947367, error: 4.87%
    testCurve(curveMetrics, [7.1096769406919, 12.253590490796022, 17.54364117529632, 23.04884218493559, 29.530220522971828, 36.125982515760526, 42.29250006970413, 47.53244897745181, 52.60254393165692, 57.580684740668175, 62.389129581450845, 66.40113827195566, 69.46918765253095, 71.19506033916765, 72.67839712144192, 74.23941043915761, 75.21842488524639, 75.82193795786878, 75.74917701002904, 74.41975394734851, 72.54551879981287, 70.78429535790215, 68.24491976250395, 65.77710628376155, 62.88196612273246, 58.7157828949366, 53.860901218791085, 49.01161787930247, 43.848519421482635, 38.70525764457833, 33.33953144679647, 27.75387871819457, 22.200329399918505, 17.303483040399495, 14.374327911275566, 12.241785279736053, 10.609200321589674, 10.666831650154204, 11.385685993055889, 12.986511949702509, 17.03049696399226, 21.804499488526098, 26.44583936034212, 31.23072278631406, 35.99115471153674, 40.886819332925825, 46.14864926758864, 51.19793558639356, 55.366821551709165, 58.121158744838425, 60.71630662602929, 63.705576101379975, 66.41421615967836, 68.85328140932086, 70.43127694943558, 70.77406462190997, 70.84934526998802, 71.16316921036744, 71.2759253843563, 71.29751122821747, 70.66502668380276, 68.81042152137971, 66.52260913890024, 64.36822925748011, 62.02669878437827, 59.782381904560715, 57.107599577813126, 53.177007443828934, 48.590616775871865, 44.1973412785329, 39.510671794694645, 35.09879674228746, 30.401797915897124, 24.612494444368615, 18.2726559752319, 12.481241084864816, 7.706791028656261, 3.194546156964846])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_06 'Alps acceleration'
   */
  test('Biased_Equispaced_SecondDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.systematicNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.39805228879134) // Theoretical value: 49.924977130234495, error: -3.06%
    testCurvePeak(curveMetrics, 85.12769387997314) // Theoretical value: 87.16166291612296, error: -2.33%
    testCurvePeakPosition(curveMetrics, 0.48) // Theoretical value: 0.4594594594594595, error: 4.47%
    testCurve(curveMetrics, [0.8566111144811931, 4.323449229145587, 7.734194214691091, 11.214112775835314, 15.533666891705446, 20.13973127556793, 24.315170796373067, 27.586620349834625, 30.812486219790543, 34.009458471007925, 37.11263423242426, 39.874205388479425, 41.95714933350383, 43.17691355067934, 44.109040732744276, 45.49577479564549, 47.00328152486567, 48.65150027331655, 50.119216023858755, 51.58869361988741, 53.0299773807244, 54.84650044013329, 57.57871599740877, 60.713080130508914, 63.6624404751866, 66.13230815702383, 68.78960618468895, 71.56237598693106, 74.73555666760585, 77.68053302947177, 79.86885778742074, 80.91426247785121, 81.8370855993938, 83.11648652855071, 84.20961560747931, 85.01611213656192, 85.12769387997314, 84.23112412406184, 82.9959811059289, 82.04218275101731, 80.95689618037436, 79.86585843007136, 78.27251031080823, 75.6224206148948, 72.548512559392, 69.75066556795754, 67.21251939254107, 64.63289730284643, 61.793014360987144, 58.403171741017985, 54.96826875127171, 52.23782003591525, 50.513176904268526, 49.128966970811604, 47.35797171742054, 45.46146067854, 43.671702667421364, 42.42338315416586, 41.957334464896874, 41.85116377488255, 41.04680666802184, 39.56745772450618, 37.69892700094057, 35.98681856277411, 34.56047426627101, 33.30715325829148, 31.572292090054344, 28.809223321443497, 25.505666592981804, 22.37873850164782, 19.39937940238482, 16.69283302000845, 13.592224374506051, 9.599560581331897, 5.08632420101228, 1.1139715397194532])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_07 'ArtificialStroke acceleration'
   */
  test('Biased_Equispaced_SecondDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.systematicNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 72) // Theoretical value: 71, error: 1.41%
    testCurveAverage(curveMetrics, 51.88323863865877) // Theoretical value: 53.423596358207, error: -2.88%
    testCurvePeak(curveMetrics, 88.3896405860769) // Theoretical value: 90.6120080005848, error: -2.45%
    testCurvePeakPosition(curveMetrics, 0.4507042253521127) // Theoretical value: 0.4714285714285714, error: -4.40%
    testCurve(curveMetrics, [1.714212880591889, 5.552304280030097, 9.974195003941341, 14.459890578714031, 18.75399001473308, 23.030549024511725, 27.317529064376025, 32.072807502780954, 36.83470915876839, 41.12095523644035, 44.67352606934311, 48.107840888159494, 51.71489727996391, 55.4736271173635, 59.144948692128885, 62.289933365755815, 64.5763102929516, 66.92052650731272, 69.65910075687638, 72.51058383305988, 75.19243625620841, 77.2856225366712, 78.63181659596307, 79.96232668795415, 81.62609340753416, 83.52347989208509, 85.26824902568198, 86.37206149400774, 86.71723429684113, 86.87620911352118, 87.3706475208216, 87.89349220885387, 88.3896405860769, 88.2685161901287, 87.13809633096861, 85.65443689270286, 84.45728338658891, 83.27126515901185, 82.06023420817557, 80.31712356342932, 77.69391999767588, 74.80035141138227, 72.29295096200617, 70.22335944344431, 68.25583548625333, 65.81601186448785, 62.83441739499896, 59.691618252207576, 56.99786562786437, 54.90906535537627, 53.02717051783937, 50.68352935246063, 47.771820637295505, 44.65686497357182, 41.97714716208501, 39.90639413008359, 38.09665082983109, 35.862678486164455, 33.02071502356124, 29.92511349191245, 27.25020207705969, 25.187893239307765, 23.424368498512006, 21.262205712867367, 18.477008037107044, 15.391873744662425, 12.699556822209285, 10.627100549090928, 8.887294920778253, 6.774702916618683, 4.035190741922379, 0.953601421763232])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_08 'cleanSimulatorDrive acceleration'
   */
  test('Biased_Equispaced_SecondDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 49.997837931613844) // Theoretical value: 51.50207425225561, error: -2.92%
    testCurvePeak(curveMetrics, 76.82888966436252) // Theoretical value: 77.28766178403413, error: -0.59%
    testCurvePeakPosition(curveMetrics, 0.4794520547945205) // Theoretical value: 0.4583333333333333, error: 4.61%
    testCurve(curveMetrics, [1.701509981056776, 4.635088626991445, 7.6559388719460655, 11.630902035684901, 16.040822270812363, 20.19034297456792, 23.766529615679538, 27.355297349765163, 31.034453485451955, 34.896505593502575, 38.74262808863501, 42.119876383989585, 44.689805839910726, 47.312730687235096, 50.234186110755644, 53.25032689312113, 56.177693618437736, 58.60863662616657, 60.28817911091797, 61.97546721867175, 63.97494544295754, 66.1798898137879, 68.2364043995849, 69.75910271780381, 70.57121937928487, 71.23918256179735, 72.28065652148541, 73.57383714511545, 74.85277770647797, 75.53465235380203, 75.54851820700155, 75.37916526045557, 75.67826157562294, 76.2012438581107, 76.77174242311843, 76.82888966436252, 76.12468429421877, 75.30779649615886, 74.8395136414631, 74.71489405687146, 74.61867634186918, 74.11039073106696, 72.77231212425457, 71.28228623867867, 70.06571291091147, 69.34941322933136, 68.71107373928811, 67.57782516707601, 65.72001231820188, 63.58265499331547, 61.80695914216114, 60.432221181754464, 59.24281739873852, 57.51283328861883, 55.133086783617735, 52.425991054468504, 50.07860921303063, 48.159122219396465, 46.47159890318385, 44.28182286978233, 41.39285442181454, 38.16251327279207, 35.29486952365103, 32.89702780192286, 30.714039598649098, 28.08065116600046, 24.67332086744127, 20.919498266341378, 17.50674238795643, 14.519761184040982, 11.82575990993112, 8.744670201815497, 5.0037525529269455, 0.8648270326132902])
  })

  /**
   * Clean data from the impulse stream of BasicCurves.ts, as CurveMetrics.test.ts has no tests at the impulses of a recovery
   */
  test('Biased_Equispaced_SecondDerivative_09: Correct movingRegressor behaviour with the cleanSimulatorRecovery', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicNoise), 2 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurveAverage(curveMetrics, undefined) // Theoretical value: undefined, error: 0%
    testCurvePeak(curveMetrics, undefined) // Theoretical value: undefined, error: 0%
    testCurvePeakPosition(curveMetrics, undefined) // Theoretical value: undefined, error: 0%
    testCurve(curveMetrics, [])
  })
})

describe('Test of the Moving Regressor behaviour with systematic noisy equispaced data (y-axis) from the impulses of a stroke chain, first derivative of the second integral, flanklength 12', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_09 'Basic Pyramid velocity'
   */
  test('Biased_Partial_Equispaced_FirstDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.systematicNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.52831499929243) // Theoretical value: 116.5297625875102, error: -0.0012%
    testCurvePeak(curveMetrics, 132.11388245980638) // Theoretical value: 131.9138794662544, error: 0.15%
    testCurvePeakPosition(curveMetrics, 0.9240506329113924) // Theoretical value: 0.9113924050632911, error: 1.39%
    testCurve(curveMetrics, [97.40533496959083, 97.44027761525659, 97.39576875313365, 97.27420062402149, 97.16996702958576, 97.2457529433525, 97.48532378781321, 97.72734149573324, 97.90745784524569, 98.03596694397558, 98.16650249836277, 98.4712765703828, 98.94157648745394, 99.40568700166048, 99.79671165420095, 100.13731646610879, 100.47722982034321, 100.99515339544797, 101.67327604879387, 102.3435412520621, 102.92564379731454, 103.45024052154434, 103.97566966997579, 104.68148493888049, 105.54397910891453, 106.39547783912201, 107.14087774465952, 107.82001767500742, 108.50312767035894, 109.37130778552262, 110.400206782841, 111.43202611917218, 112.32712134505528, 113.12956023797892, 113.95165498410415, 114.93304598970178, 116.03241656286582, 117.10216888351385, 117.98754602906956, 118.72168102268847, 119.42972602651116, 120.26498562717234, 121.20053012186793, 122.094893071397, 122.78150090534473, 123.29367884312228, 123.80199522535588, 124.4425102599941, 125.18452415758196, 125.9073262433634, 126.42917037943937, 126.77184066972848, 127.10876325919105, 127.58390280360572, 128.17433213542176, 128.7476185528824, 129.12096034471773, 129.31141970337683, 129.49371158436128, 129.81703969481404, 130.26624577915646, 130.69902950851235, 130.93442971046335, 130.98322242106786, 131.02181315797483, 131.20178852307058, 131.51464840091933, 131.81287208255466, 131.91639353187142, 131.82998566046626, 131.73144472206212, 131.7729530863836, 131.94984843595546, 132.11388245980638, 132.0874118419024, 131.8621208855527, 131.6143446715733, 131.51397263052866, 131.55952808700283, 131.59791682650285])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_10 'Parabola velocity'
   */
  test('Biased_Partial_Equispaced_FirstDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.systematicNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.3527446693995) // Theoretical value: 116.35273976235646, error: 0.0000042%
    testCurvePeak(curveMetrics, 131.9480146130886) // Theoretical value: 131.73077482640673, error: 0.16%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.41197619390516, 97.46741505572336, 97.45700062408397, 97.38735777731071, 97.34661561169494, 97.49946921725893, 97.82938723005338, 98.16690068243243, 98.45179409924758, 98.6887145352452, 98.92902714001931, 99.34134019373877, 99.91893437578611, 100.49201468398951, 100.97454503639108, 101.39674393555731, 101.81555659529761, 102.40341297062605, 103.1436813621529, 103.87888658441182, 104.49415585117026, 105.02367620820519, 105.55080706430601, 106.2454086613667, 107.08087256084889, 107.9070981822191, 108.5884728647211, 109.16202083023683, 109.73188771488577, 110.46619862915668, 111.33786518650015, 112.19374355227671, 112.88835807641169, 113.45122587239905, 114.01492111120035, 114.74310322871543, 115.60380671445569, 116.44808920044272, 117.11854113304389, 117.64626023763344, 118.17200592379209, 118.85621483894431, 119.6723928008937, 120.47008277798699, 121.08571965862876, 121.54235364670376, 122.00008095914211, 122.61417205214877, 123.35781312974586, 124.08451770023777, 124.61978761230523, 124.99010624772171, 125.35883935728589, 125.87764232951434, 126.52486179349262, 127.15520111135203, 127.590519964853, 127.85185312713435, 128.10734614526177, 128.50988827217287, 129.04224785381024, 129.55721148445082, 129.8750291837091, 130.00955373699733, 130.13949547928826, 130.40770268865555, 130.80609332578712, 131.18761619973066, 131.37007418023768, 131.3606686671555, 131.34359613095455, 131.45752315846028, 131.69910731398312, 131.92274924446198, 131.9480146130886, 131.7661406691672, 131.55658346904403, 131.48472825701623, 131.54714499328884, 131.5996066682342])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_11 'dromedaryLeft velocity'
   */
  test('Biased_Partial_Equispaced_FirstDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.systematicNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.2209641342155) // Theoretical value: 116.2211317670387, error: -0.00014%
    testCurvePeak(curveMetrics, 131.68187622698264) // Theoretical value: 131.57781622570928, error: 0.079%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9620253164556962, error: -2.63%
    testCurve(curveMetrics, [97.42190698784594, 97.48915728376974, 97.4963091609819, 97.45274402951854, 97.4502499924335, 97.65120506612514, 98.03804121280724, 98.44095287419754, 98.79512332908678, 99.10169957148136, 99.42261261151998, 99.9156477319383, 100.57363919835774, 101.2312412557863, 101.78885369711497, 102.28198168217028, 102.77060837398602, 103.42966350234934, 104.23728532659663, 105.03801877473182, 105.71052912950245, 106.2842306099696, 106.85476251574852, 107.58274572188071, 108.44185875305396, 109.28796268197607, 109.97143153451464, 110.53158404538556, 111.0867582757611, 111.79638143501046, 112.63004551391651, 113.44255680748438, 114.08381919223916, 114.57800890931736, 115.07316500363413, 115.70663458187306, 116.45814368035235, 117.18616369012369, 117.72821384829547, 118.10708326628395, 118.47037102962588, 118.9661523660427, 119.57473386166396, 120.149747487632, 120.5391678930514, 120.77001762394582, 120.98829898539304, 121.3674384572243, 121.89652615677608, 122.43380365537604, 122.81610203375783, 123.06300652540784, 123.33001039136207, 123.78100244135902, 124.4003370373465, 125.01853705587854, 125.46832608761798, 125.77374507245167, 126.07725143598282, 126.5472806261397, 127.1706097419762, 127.77346026045751, 128.19202709628502, 128.4375259255542, 128.68627950503685, 129.07908660676878, 129.60807156867477, 130.11634654943532, 130.41991016638394, 130.53909208844814, 130.65951055734305, 130.89510226448323, 131.2429468816546, 131.56631107369924, 131.68187622698264, 131.58309799656226, 131.44741210446898, 131.43262154902715, 131.5325180270866, 131.61244746375183])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_12 'dromedaryRight velocity'
   */
  test('Biased_Partial_Equispaced_FirstDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.systematicNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.17832828639071) // Theoretical value: 116.175936813199, error: 0.0021%
    testCurvePeak(curveMetrics, 131.8552077038866) // Theoretical value: 131.6560112556578, error: 0.15%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9493670886075949, error: -1.33%
    testCurve(curveMetrics, [97.42028760532395, 97.5267666964059, 97.58427847653603, 97.60778231299813, 97.68215087912264, 97.96149955249888, 98.43803571800436, 98.94659152544025, 99.38253819587362, 99.76605428828793, 100.1625189059016, 100.72766872684605, 101.44317943582791, 102.15220451336575, 102.73612098248964, 103.23420438759001, 103.72403560887193, 104.3475972722714, 105.08931444687158, 105.80604407284017, 106.35767855973427, 106.76670504076145, 107.14846850332697, 107.65845331675683, 108.2765911733149, 108.85660440591073, 109.27557287251557, 109.57392850783259, 109.8784400010216, 110.34821859728743, 110.96799289273014, 111.60488890165368, 112.11266137545664, 112.51445526961726, 112.93264176430029, 113.53602537701067, 114.29287504532067, 115.04430716027304, 115.64500451512578, 116.12501935339941, 116.60434988614122, 117.255345936379, 118.0529513550228, 118.83704289003839, 119.44821005257319, 119.92086657153033, 120.38926837620124, 121.02569481686623, 121.80037579075423, 122.55951715383992, 123.13747973869914, 123.55649901065686, 123.97778092155266, 124.55372190392183, 125.26626850099206, 125.95648425907234, 126.45416193598362, 126.78136363235706, 127.1061352644661, 127.57842541301983, 128.17906809775275, 128.76201361179648, 129.145583421379, 129.34624987759565, 129.54442713554565, 129.8785490770967, 130.33719536405158, 130.7767941749963, 131.01335675747146, 131.05881110936986, 131.097962549985, 131.2599777116696, 131.53904110946038, 131.79949972934, 131.8552077038866, 131.69818411727985, 131.5097393505078, 131.45165930667744, 131.51953852137817, 131.57605453722965])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_13 'Camel velocity'
   */
  test('Biased_Partial_Equispaced_FirstDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.systematicNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 115.95466826883799) // Theoretical value: 115.95126256624819, error: 0.0029%
    testCurvePeak(curveMetrics, 131.59577319694534) // Theoretical value: 131.523677276151, error: 0.055%
    testCurvePeakPosition(curveMetrics, 1) // Theoretical value: 0.9746835443037974, error: 2.60%
    testCurve(curveMetrics, [97.44581536109115, 97.58080099261375, 97.67718658371183, 97.75329664877562, 97.90236346760534, 98.26908772399685, 98.85287302714013, 99.47982027284252, 100.05172328967683, 100.58603826237186, 101.14842684098522, 101.88108946768415, 102.77102190646593, 103.65918814236653, 104.41777368810153, 105.09068926701678, 105.76195643566268, 106.57090735897884, 107.49380967713478, 108.39466493808453, 109.12363424517775, 109.71310499415847, 110.30999707250464, 111.00491196127871, 111.78157067692439, 112.52631537751262, 113.0670001174089, 113.43384281468798, 113.79195326314277, 114.21373078816364, 114.67266949014811, 115.07905840585254, 115.27248780115383, 115.25196899814395, 115.18160796794817, 115.18780069552004, 115.27862452066708, 115.3543376061713, 115.31629311828667, 115.18821333081388, 115.10301882722086, 115.22701212458344, 115.55001090130058, 115.93484446872426, 116.24588638431078, 116.49770943046383, 116.77178188388598, 117.24945296950779, 117.92053191511451, 118.5911561866971, 119.14094652395835, 119.60271006761292, 120.054198360599, 120.68705401518594, 121.48418841821729, 122.27272076839336, 122.89304608616084, 123.3824460353913, 123.86812275438996, 124.51353073914743, 125.30067674890881, 126.06443828122713, 126.63682152567515, 127.04152782306181, 127.45027029108411, 127.99058011923137, 128.6483905449723, 129.2822993919571, 129.70368969238922, 129.93435066325932, 130.17204246119252, 130.50744398990304, 130.9311858045413, 131.33192635263947, 131.51010160502992, 131.46615797380875, 131.37819160980214, 131.39403312842782, 131.505534844144, 131.59577319694534])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_14 'Alps velocity'
   */
  test('Biased_Partial_Equispaced_FirstDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.systematicNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.31916550540723) // Theoretical value: 116.31901112356518, error: 0.00013%
    testCurvePeak(curveMetrics, 131.81412449710268) // Theoretical value: 131.63400356610939, error: 0.14%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9620253164556962, error: -2.63%
    testCurve(curveMetrics, [97.42351910743064, 97.50623748909705, 97.52853459636408, 97.50160857885693, 97.51491819558214, 97.7242309279091, 98.11906619689152, 98.53486249832328, 98.87769408930563, 99.15961487863314, 99.44831764865859, 99.89686751214629, 100.4959235853272, 101.0775146652133, 101.55049034203995, 101.92229278435178, 102.27353972960651, 102.76545516788099, 103.3874403328885, 103.978304070006, 104.44744910575565, 104.83335179413024, 105.22933464527966, 105.80492996912136, 106.55167276286124, 107.3080926908878, 107.96278206883568, 108.53323646153984, 109.12531738100745, 109.90086238976824, 110.83332179512286, 111.75384392791909, 112.52995087327815, 113.20086497833643, 113.86499031021333, 114.68757996460499, 115.63973540762879, 116.57002391452761, 117.32123651355198, 117.92985468512018, 118.53808058792822, 119.28881281334702, 120.15590462983312, 120.99382192520625, 121.63694803876376, 122.1054540238203, 122.56203721887624, 123.15308068303534, 123.83587853395784, 124.48794086023463, 124.93118057627697, 125.19125130764888, 125.43566132767461, 125.8246013188101, 126.34255066012469, 126.86200192749573, 127.20045879655962, 127.38023075465748, 127.56962979971038, 127.93239173451093, 128.4371245361092, 128.93958785130695, 129.25988393007657, 129.4061565262332, 129.55454571135093, 129.85255412008212, 130.29585357588027, 130.72074621565852, 130.94658559444164, 130.98594024300758, 131.02387287623998, 131.18891888533017, 131.4784878936088, 131.7472072848582, 131.81412449710268, 131.67111098492956, 131.4946463417568, 131.4487357066199, 131.52963436235365, 131.59474174115883])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_15 'ArtificialStroke velocity'
   */
  test('Biased_Partial_Equispaced_FirstDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.systematicNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 118.07936694245164) // Theoretical value: 118.08210601480499, error: -0.0023%
    testCurvePeak(curveMetrics, 132.2108151157438) // Theoretical value: 132.00975548138237, error: 0.15%
    testCurvePeakPosition(curveMetrics, 0.8888888888888888) // Theoretical value: 0.9012345679012346, error: -1.37%
    testCurve(curveMetrics, [97.5274975761859, 97.36462226742016, 97.23210692704387, 97.28895014789623, 97.53377355752522, 97.79178002906121, 98.00936206475056, 98.1984060296504, 98.4024326767944, 98.79395432159919, 99.3576319048305, 99.92820765371124, 100.42229434075398, 100.86452115676462, 101.31209729196246, 101.93245934637588, 102.71318891627357, 103.48590676142567, 104.14906844053093, 104.74449429810403, 105.33424345110507, 106.09814952037914, 107.00869534259357, 107.91041747246163, 108.6740956016281, 109.34274516649361, 110.00813100199002, 110.84283140144373, 111.81588446640205, 112.77516112104342, 113.5725757245192, 114.25052160554947, 114.93254378333495, 115.7779597027918, 116.75254188263398, 117.70548996688217, 118.47924652334575, 119.10412672372138, 119.72249024640473, 120.48438387665226, 121.36188740413832, 122.20179890382406, 122.84408661258124, 123.31534285871874, 123.77799718701084, 124.37724236004266, 125.08978850062317, 125.78079029707186, 126.27450263171522, 126.59404892046632, 126.90748926025663, 127.36355139067058, 127.9417121390693, 128.50234226425823, 128.86718043471646, 129.05365801213114, 129.23294701280787, 129.556913103907, 130.0112230762497, 130.45064098255207, 130.69558677992802, 130.75823063477566, 130.8129920818896, 131.01253982090134, 131.34821346031327, 131.6715336345229, 131.80217359773226, 131.74681337654283, 131.68273980382236, 131.7623239971121, 131.98216391217753, 132.19162619904546, 132.2108151157438, 132.04037415702442, 131.8547442847624, 131.81653208929418, 131.9201440784255, 132.01338599152467, 131.91569037512951, 131.6272305342117, 131.32168080759817, 131.17042090570865])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_16 'cleanSimulatorDrive velocity'
   */
  test('Biased_Partial_Equispaced_FirstDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.3527446693995) // Theoretical value: 116.35273976235646, error: 0.0000042%
    testCurvePeak(curveMetrics, 131.9480146130886) // Theoretical value: 131.73077482640673, error: 0.16%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.41197619390516, 97.46741505572336, 97.45700062408397, 97.38735777731071, 97.34661561169494, 97.49946921725893, 97.82938723005338, 98.16690068243243, 98.45179409924758, 98.6887145352452, 98.92902714001931, 99.34134019373877, 99.91893437578611, 100.49201468398951, 100.97454503639108, 101.39674393555731, 101.81555659529761, 102.40341297062605, 103.1436813621529, 103.87888658441182, 104.49415585117026, 105.02367620820519, 105.55080706430601, 106.2454086613667, 107.08087256084889, 107.9070981822191, 108.5884728647211, 109.16202083023683, 109.73188771488577, 110.46619862915668, 111.33786518650015, 112.19374355227671, 112.88835807641169, 113.45122587239905, 114.01492111120035, 114.74310322871543, 115.60380671445569, 116.44808920044272, 117.11854113304389, 117.64626023763344, 118.17200592379209, 118.85621483894431, 119.6723928008937, 120.47008277798699, 121.08571965862876, 121.54235364670376, 122.00008095914211, 122.61417205214877, 123.35781312974586, 124.08451770023777, 124.61978761230523, 124.99010624772171, 125.35883935728589, 125.87764232951434, 126.52486179349262, 127.15520111135203, 127.590519964853, 127.85185312713435, 128.10734614526177, 128.50988827217287, 129.04224785381024, 129.55721148445082, 129.8750291837091, 130.00955373699733, 130.13949547928826, 130.40770268865555, 130.80609332578712, 131.18761619973066, 131.37007418023768, 131.3606686671555, 131.34359613095455, 131.45752315846028, 131.69910731398312, 131.92274924446198, 131.9480146130886, 131.7661406691672, 131.55658346904403, 131.48472825701623, 131.54714499328884, 131.5996066682342])
  })

  /**
   * Clean data from the impulse stream of BasicCurves.ts, as CurveMetrics.test.ts has no tests at the impulses of a recovery
   */
  test('Biased_Partial_Equispaced_FirstDerivative_09: Correct movingRegressor behaviour with the cleanSimulatorRecovery', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicNoise), 2 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 237) // Theoretical value: 237, error: 0%
    testCurveAverage(curveMetrics, 113.52072700765964) // Theoretical value: 113.5225495386313, error: -0.0016%
    testCurvePeak(curveMetrics, 131.2031779729038) // Theoretical value: 131.16432426900144, error: 0.030%
    testCurvePeakPosition(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurve(curveMetrics, [131.2031779729038, 130.87140834057914, 130.69739611293278, 130.684558338721, 130.68769133773526, 130.525688898588, 130.18671554322495, 129.84623140160198, 129.6791381543889, 129.68676893406533, 129.69722815861144, 129.5392297036749, 129.20777105461872, 128.87204739259437, 128.7061264049173, 128.71362111029492, 128.7239807869836, 128.56716816956884, 128.2381967840517, 127.90499239019562, 127.74031647252978, 127.74775493768936, 127.75803687543514, 127.60240097887957, 127.2758981924928, 126.94519416223346, 126.78175397157675, 126.78913661854115, 126.79934140069092, 126.64487339488552, 126.32082068327551, 125.99259825390008, 125.83038451736768, 125.83771176499837, 125.84783997053067, 125.6945310916339, 125.37291006945645, 125.04715061904837, 124.88615413333511, 124.89342639734602, 124.90347860088929, 124.75132015081807, 124.43211257069217, 124.10879761707449, 123.94900924794054, 123.95622694093122, 123.96620371280508, 123.81518705875055, 123.49837481022178, 123.17748600990514, 123.01889669165028, 123.0260602231198, 123.03596212936266, 122.88607870329388, 122.57164381181038, 122.25316295895637, 122.09576369390949, 122.10287347028422, 122.1127010726864, 121.9639423708679, 121.65186699675691, 121.33577602214392, 121.17955788015529, 121.18661430481563, 121.19636816095473, 121.04872574346487, 120.73899218092538, 120.42527315092299, 120.27022726885173, 120.27723074214683, 120.28691140541231, 120.14037689565828, 119.83296757174841, 119.5216026872982, 119.36772026851324, 119.37467118779121, 119.38427920742387, 119.23884429167569, 118.93374176532762, 118.62471336093876, 118.47198567481931, 118.47888443444306, 118.48842035555705, 118.3440767824663, 118.0412637434822, 117.73455428622204, 117.58297266766428, 117.58981965904307, 117.59928402266999, 117.45602360281207, 117.1554828708984, 116.85107495940416, 116.7006308083211, 116.70742641991879, 116.71681976302048, 116.5746343684147, 116.27634889218886, 115.97422525567448, 115.82491003651948, 115.83165465389408, 115.84097750941146, 115.69985907308136, 115.40381192912406, 115.10395542640678, 114.95576066768169, 114.96245467349085, 114.97170757036135, 114.8316480858549, 114.5378224777324, 114.24021609625369, 114.09313339003003, 114.09977716406283, 114.10896062725493, 113.96995214820603, 113.6783314055292, 113.38295826039499, 113.23697926184019, 113.24357318103664, 113.25268773158153, 113.11472237125288, 112.8252899487259, 112.53213328174454, 112.3872497086413, 112.39379414711003, 112.40284030212614, 112.26591023295906, 111.9786497094404, 111.68769288817418, 111.54389652045772, 111.55039184950363, 111.55937012223244, 111.42346757541134, 111.13836265298737, 110.84958916980919, 110.7068718490978, 110.7133184372364, 110.72222933706462, 110.58734660206648, 110.30438110511739, 110.01777457627034, 109.87612820540092, 109.88252641838476, 109.8913704508797, 109.75749987504611, 109.47665774934084, 109.1922019140168, 109.05161845659104, 109.05796865742687, 109.0667463243595, 108.93388031245271, 108.65514562422376, 108.37282434363019, 108.23329582355082, 108.23959837252119, 108.24831017189835, 108.11644118567739, 107.83979812073017, 107.55959537718363, 107.42111387820802, 107.4273691328917, 107.43601555898358, 107.3051361167749, 107.03056897958196, 106.75246887559503, 106.61502654088417, 106.6212348561771, 106.62981639954288, 106.49991907581378, 106.2274122886252, 105.95139904600214, 105.81498807767301, 105.82114980580837, 105.8296669533298, 105.70074437827013, 105.43028248023472, 105.1563404391834, 105.02095309786978, 105.02706858843729, 105.03552182333831, 104.90756668244086, 104.63913432872226, 104.3672479469582, 104.23287655137068, 104.2389461513372, 104.24733595321972, 104.12034098686348, 103.85392294777449, 103.58407679964364, 103.45071372613074, 103.45673777985897, 103.46506462472244, 103.33902262776613, 103.07460378790404, 102.8067825635084, 102.6744202456296, 102.68039909489798, 102.6886634551724, 102.56356727653684, 102.30113263392204, 102.03532113824508, 101.90395206633436, 101.90988605035706, 101.91808839492573, 101.79393093719976, 101.53346560243104, 101.26964875448324, 101.13926547523153, 101.14515493067623, 101.15329572490448, 101.03006994392913, 100.77155913933103, 100.50972197128714, 100.38031708731121, 100.38616234832097, 100.3942420540825, 100.27194095856396, 100.01537001735691, 99.75549767371379, 99.62706384314345, 99.63286524135286, 99.64088431705517, 99.51950096815817, 99.26485533361806, 99.00693307034412, 98.8794630063992, 98.88522087095443, 98.8931605323269, 98.77273566780929, 98.51989188281517, 98.25927509988794, 98.1335299695754, 98.13210565408824, 98.10100900717258, 97.96815570555074, 97.72160339558557, 97.46742296159368, 97.3619173190985])
  })
})

describe('Test of the Moving Regressor behaviour with random and systematic noisy equispaced data (y-axis) from the impulses of a stroke chain, second derivative, flanklength 12', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_01 'Basic Pyramid acceleration'
   */
  test('RandomAndSystematic_Equispaced_SecondDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.systematicPlusRandomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 70) // Theoretical value: 70, error: 0%
    testCurveAverage(curveMetrics, 52.994284242674226) // Theoretical value: 54.120747544999226, error: -2.08%
    testCurvePeak(curveMetrics, 97.74170890471459) // Theoretical value: 107.7679295288802, error: -9.30%
    testCurvePeakPosition(curveMetrics, 0.463768115942029) // Theoretical value: 0.463768115942029, error: 0%
    testCurve(curveMetrics, [1.856517940115981, 5.059438751332774, 8.652078552400155, 12.159282084647739, 15.093393604971375, 18.192910777043203, 21.475307116456122, 24.946026116501198, 28.73163906049666, 32.17901917178902, 35.16036039381623, 38.1472708187567, 41.33168097302141, 44.924866661841364, 48.612050396147154, 51.9520826675208, 55.15783814054462, 58.24920531056001, 61.69204062270369, 65.84941439113238, 69.89363913929142, 73.45739437788562, 76.17795517248881, 79.07683179172588, 82.22123056554719, 85.47799690519545, 88.76686915863877, 91.47596403488335, 93.19281911414075, 94.64432607959519, 96.30161889732264, 97.20257180004386, 97.74170890471459, 97.72387860634309, 96.32123308369593, 94.63814765289737, 92.95823714402094, 91.2064817061802, 89.17296548470999, 86.5610359282627, 83.02502187662047, 79.57559745261598, 76.65157976844523, 74.74651895723589, 73.13186263816029, 70.87151227759047, 68.15333798666715, 64.91324743082997, 62.426793829573576, 59.65635842892138, 57.13223497926944, 54.13494167744161, 50.516484558609996, 46.345281692707, 42.74186210378791, 39.51866997713506, 36.75467230894834, 34.05108197337104, 30.937299973891538, 27.679530135065615, 24.5572337682315, 22.4915219286076, 20.453436303689735, 18.08683919176082, 15.03045229021992, 11.997098313032273, 8.91025459999631, 6.250277996288306, 3.9780503057074297, 1.2455131633915548])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_02 'Parabola acceleration'
   */
  test('RandomAndSystematic_Equispaced_SecondDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.systematicPlusRandomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 49.480469076867664) // Theoretical value: 51.50207425225561, error: -3.93%
    testCurvePeak(curveMetrics, 75.74767912739267) // Theoretical value: 77.28766178403413, error: -1.99%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [1.4615267201082431, 4.000215470222381, 7.017614549385192, 11.00900765383523, 15.37857319281405, 19.620191457413693, 23.06255029737556, 26.55382948139994, 30.227994975893917, 33.92958636869549, 37.7982616975777, 41.07746065098833, 43.66164951841177, 46.29808217819827, 49.04965744356324, 51.957425963156474, 54.837048567751374, 57.131761015120404, 59.042673757078326, 60.79113207352373, 62.94194207074041, 65.3581176131761, 67.74622909715681, 69.61939170638972, 70.49677117781741, 71.12143627202533, 72.1548831670391, 73.29127559787263, 74.39099663901547, 75.10646803302461, 75.15803766879094, 75.09860440016948, 75.27464295700733, 75.52273498926795, 75.74767912739267, 75.65556614057309, 74.98024408364294, 74.26298028041134, 73.60417603455618, 73.44522294663433, 73.29924092129056, 72.51266897661415, 71.07662647726636, 69.59512557577446, 68.56814138733371, 68.49709761317663, 68.54199056728446, 68.00457480240526, 66.7634451067196, 64.97505476543066, 63.87309618342047, 62.29618240697063, 60.879409447941775, 58.98763344646492, 56.19227335596194, 52.79856436841228, 49.99310856251891, 47.34382518300222, 45.17563975290943, 42.98205287894235, 40.17992625800616, 37.253348154323525, 34.31884774757926, 32.21583932060099, 30.09318894194459, 27.662911118189058, 24.343678946520107, 21.061161550107244, 17.66360133785192, 14.518136687869633, 11.702240456241954, 8.4183757498272, 4.502816897433743, 0.3812437066542732])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_03 'dromedaryLeft acceleration'
   */
  test('RandomAndSystematic_Equispaced_SecondDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.systematicPlusRandomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 77) // Theoretical value: 75, error: 2.67%
    testCurveAverage(curveMetrics, 47.13842143881815) // Theoretical value: 49.84393337387397, error: -5.43%
    testCurvePeak(curveMetrics, 72.04860809876176) // Theoretical value: 73.8347843312229, error: -2.42%
    testCurvePeakPosition(curveMetrics, 0.32894736842105265) // Theoretical value: 0.32432432432432434, error: 1.43%
    testCurve(curveMetrics, [0.5278460595376963, 3.6872741348447136, 6.764367939391635, 10.390995448205565, 14.982342724664315, 19.967447128285784, 24.76531241649024, 28.715447495834436, 32.670632178468345, 36.74987642539098, 40.81994828992454, 44.867937191781444, 48.26766439304673, 50.82278925540849, 53.408340588160186, 56.00728626881702, 58.69690949573667, 61.278970550658045, 63.21852561465859, 64.63183812635108, 65.83362383240947, 67.46750923862041, 69.16076987458504, 70.86600325609373, 72.04322836056326, 72.04860809876176, 71.77974774844127, 71.801421142117, 71.85620019636444, 71.89530864488961, 71.38855207541798, 70.26294732503057, 68.89353059990962, 67.6662354269215, 66.43777166797356, 65.06233388377994, 63.46727665663239, 61.197590678142184, 58.930215997962975, 56.70941844134845, 55.07857137388526, 53.413129443017624, 51.557648257981974, 49.48998761336485, 47.596737825961974, 46.17371974932865, 46.754255416810366, 47.743490212836804, 48.24914729236661, 49.06904653661167, 49.32608501175296, 50.54177818666043, 51.73957429141278, 53.25897791649702, 54.08095362394517, 53.937293853717065, 53.209116913138175, 53.09972591378459, 52.41613495001148, 52.12385214323069, 51.753060824201704, 50.15788402841269, 48.40600188412984, 46.45920232880524, 44.89508314365444, 43.24286189974175, 41.256547617465074, 37.95207996541095, 34.69100242814875, 31.113096699643837, 27.576275116324553, 24.123785066819668, 20.221215407519352, 15.372195953501151, 10.286068608523657, 5.588518036423773, 1.6943003823337666])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_04 'dromedaryRight acceleration'
   */
  test('RandomAndSystematic_Equispaced_SecondDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.systematicPlusRandomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 75) // Theoretical value: 75, error: 0%
    testCurveAverage(curveMetrics, 48.488810452437846) // Theoretical value: 49.9324676067311, error: -2.89%
    testCurvePeak(curveMetrics, 70.33872127820405) // Theoretical value: 71.76142805053536, error: -1.98%
    testCurvePeakPosition(curveMetrics, 0.6486486486486487) // Theoretical value: 0.581081081081081, error: 11.63%
    testCurve(curveMetrics, [4.110066411851759, 7.934623959404544, 11.658786607924654, 15.87540139861547, 20.994348654846966, 26.34646959197612, 31.30447494657355, 35.181216599390545, 39.03484836153782, 42.78131600477503, 46.3706576473955, 49.56509742811703, 51.85220337992753, 53.02179462794997, 54.08533250425165, 55.08859653972901, 55.489338958675035, 55.72774991206154, 55.24506509906863, 54.158579613220496, 52.95231840924413, 52.09542409227476, 51.655612872467486, 51.45378330474693, 51.11278044214437, 50.3901410289858, 49.89444396469202, 49.94371922590609, 51.07431866280906, 52.568244377503085, 54.01266177677309, 55.26616687156467, 56.38000762093918, 57.918985503396655, 59.88320503575164, 61.958479681180535, 63.60580640696587, 64.62412348167847, 65.3246694124352, 66.20374974499323, 67.50323259965337, 68.62094133314615, 69.12744052411418, 68.92171019346186, 68.57073717615434, 68.52363787972604, 69.24996009050868, 70.08266843423374, 70.33872127820405, 69.76426246338116, 68.65442140289156, 68.21646608931822, 67.17756521220865, 66.27030357137409, 64.82462509388088, 62.418660719604375, 59.42028777142643, 57.00794415152269, 54.599803829750364, 52.64318027238646, 50.61170699746311, 47.856189677134815, 44.92940044391581, 41.89394555211152, 39.61397907892909, 37.26939564328162, 34.61420736411209, 30.948456442776287, 27.391766626758976, 23.625379666834096, 20.03222825696386, 16.679399144096593, 12.908159977417606, 8.421319759748616, 3.784069050601731])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_05 'Camel acceleration'
   */
  test('RandomAndSystematic_Equispaced_SecondDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.systematicPlusRandomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 78) // Theoretical value: 77, error: 1.30%
    testCurveAverage(curveMetrics, 46.13889889226309) // Theoretical value: 48.77198966975029, error: -5.40%
    testCurvePeak(curveMetrics, 74.25356495438513) // Theoretical value: 79.53987275969335, error: -6.65%
    testCurvePeakPosition(curveMetrics, 0.22077922077922077) // Theoretical value: 0.21052631578947367, error: 4.87%
    testCurve(curveMetrics, [7.5401403623992, 12.272935081449754, 17.056094700143092, 22.455464242320257, 28.820787085121925, 35.30957708959937, 41.513297813218784, 46.60223522567494, 51.604999150608585, 56.576319471748405, 61.248329766555926, 65.26471052800771, 68.25484497376365, 70.05885915395282, 71.63782596602282, 73.07910237471712, 73.81018129088505, 74.25356495438513, 73.78209796422219, 72.49604835509872, 70.76218591554532, 69.21240762797923, 67.12644974093897, 65.03073047916293, 62.3671085127444, 58.462510686293655, 53.62822414782797, 48.6408874347032, 43.59795159664863, 38.43370302539195, 32.92371275959357, 27.084395066144783, 21.43866817249395, 16.35341604104621, 13.117869011110322, 10.886159220027054, 9.248399020299892, 9.109033605358597, 10.003190363252099, 11.840118316062735, 15.885348889434828, 20.601927370448905, 25.28382415465304, 30.236674479646027, 34.931944004731484, 39.83118041240608, 45.61745817726143, 51.15956253135058, 55.906783577956716, 59.41270035391914, 62.361007552874824, 65.87529581945529, 68.4300356682016, 70.77740382467792, 72.26452514715595, 72.24234020705005, 71.6851212610701, 71.65424691767973, 70.96091399609867, 70.58609530256496, 70.04042079570176, 68.20492214867005, 66.0841673669289, 63.635372580446735, 61.493911776171096, 59.32974852501191, 56.70498521659384, 52.6143586039434, 48.45256300781408, 44.15946025143504, 39.694388216501785, 35.126071830787915, 30.20725662415723, 24.158745259253077, 17.996121941579798, 12.287184775748814, 7.359716797943015, 2.675791936674664])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_06 'Alps acceleration'
   */
  test('RandomAndSystematic_Equispaced_SecondDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.systematicPlusRandomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 76) // Theoretical value: 75, error: 1.33%
    testCurveAverage(curveMetrics, 48.05596407084502) // Theoretical value: 49.924977130234495, error: -3.74%
    testCurvePeak(curveMetrics, 83.7663613611404) // Theoretical value: 87.16166291612296, error: -3.90%
    testCurvePeakPosition(curveMetrics, 0.48) // Theoretical value: 0.4594594594594595, error: 4.47%
    testCurve(curveMetrics, [1.0349749525597214, 4.1594922197921775, 7.1582696016410505, 10.60039609961169, 14.955252857590683, 19.627805602389348, 23.8960265059947, 27.116601075641203, 30.312604525419047, 33.522504503951915, 36.52895885842992, 39.34825031630404, 41.29846761654184, 42.40404276804552, 43.51808719443047, 44.69396084346572, 46.05003936533859, 47.5469546957846, 48.9061643932648, 50.48959682627086, 52.05573793548225, 54.121871678048166, 57.225270761130226, 60.661967808398565, 63.9394639832749, 66.43500718600352, 68.83433840093626, 71.61742715196776, 74.52398902674152, 77.28261434446749, 79.41159840688474, 80.50745093271804, 81.42113512963957, 82.57128245388606, 83.20530972924765, 83.70692059160854, 83.7663613611404, 82.86616513887141, 81.84370373890552, 80.82913834870729, 79.81846058920098, 78.67612720547909, 76.95081344609812, 74.11498076680792, 70.9877688276832, 68.42183069355526, 66.53845188734931, 64.91702317003457, 62.5808890118613, 59.94920785899541, 56.69407737714694, 54.40825418880791, 52.489525845966625, 50.94019294990635, 48.976396299306295, 46.95804638632994, 44.67319034805755, 42.939401660689775, 41.726949735797, 40.86991718003865, 40.1246260347119, 38.654385669095404, 37.08688457509662, 35.37877507756218, 34.12130684970381, 32.80259511092975, 31.1739340570082, 28.297941461459406, 25.419717349182303, 22.309246883127653, 19.31804470930378, 16.545873393442946, 13.230163915344006, 9.038649299261555, 4.58597635258868, 0.5384382867636953])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_07 'ArtificialStroke acceleration'
   */
  test('RandomAndSystematic_Equispaced_SecondDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.systematicPlusRandomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 72) // Theoretical value: 71, error: 1.41%
    testCurveAverage(curveMetrics, 51.43793345211023) // Theoretical value: 53.423596358207, error: -3.72%
    testCurvePeak(curveMetrics, 87.30012332427907) // Theoretical value: 90.6120080005848, error: -3.66%
    testCurvePeakPosition(curveMetrics, 0.4507042253521127) // Theoretical value: 0.4714285714285714, error: -4.40%
    testCurve(curveMetrics, [1.02916286837595, 4.878082626519522, 9.20239336087498, 13.666474516466907, 17.6802635381237, 21.94683911384876, 26.32847640384539, 30.812162570959718, 35.54626939203642, 39.73939038645331, 43.27689511973766, 46.73491946487417, 50.28343147752336, 54.0697312457326, 57.67120595119636, 60.713241157318805, 63.305494899525584, 65.7417824181146, 68.60056602872959, 71.81391594935428, 74.7855839034089, 77.20816204766136, 78.57597715413107, 79.8215808745046, 81.40482182014578, 83.02097173318833, 84.6539925498519, 85.7776867915699, 86.18635219039435, 86.44176753749653, 86.88548198726491, 87.1522061279835, 87.30012332427907, 87.09399577280129, 85.89406860662577, 84.65409761336463, 83.3541682664968, 82.28283661146465, 81.02928782185688, 79.15289178852508, 76.34992998180034, 73.51946568313804, 71.20853534233046, 69.79500129180417, 68.633784168574, 66.80388350575849, 64.51852086603462, 61.63565227701893, 59.54174652034354, 57.135091429297525, 55.01514142419084, 52.401311462267806, 49.16761049711235, 45.34289779439165, 42.135416224756476, 39.26828659878951, 36.87156349420046, 34.549146998543264, 31.79074820397351, 29.00458515936776, 26.299605939203815, 24.680341318291678, 23.04796470813746, 21.150332901811016, 18.477341277451814, 15.81241495197855, 13.111585938015166, 10.888871784767007, 9.003027052517211, 6.628432858321025, 3.641937689748723, 0.384280195371983])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_08 'cleanSimulatorDrive acceleration'
   */
  test('RandomAndSystematic_Equispaced_SecondDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicPlusRandomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 74) // Theoretical value: 73, error: 1.37%
    testCurveAverage(curveMetrics, 49.480469076867664) // Theoretical value: 51.50207425225561, error: -3.93%
    testCurvePeak(curveMetrics, 75.74767912739267) // Theoretical value: 77.28766178403413, error: -1.99%
    testCurvePeakPosition(curveMetrics, 0.4657534246575342) // Theoretical value: 0.4583333333333333, error: 1.62%
    testCurve(curveMetrics, [1.4615267201082431, 4.000215470222381, 7.017614549385192, 11.00900765383523, 15.37857319281405, 19.620191457413693, 23.06255029737556, 26.55382948139994, 30.227994975893917, 33.92958636869549, 37.7982616975777, 41.07746065098833, 43.66164951841177, 46.29808217819827, 49.04965744356324, 51.957425963156474, 54.837048567751374, 57.131761015120404, 59.042673757078326, 60.79113207352373, 62.94194207074041, 65.3581176131761, 67.74622909715681, 69.61939170638972, 70.49677117781741, 71.12143627202533, 72.1548831670391, 73.29127559787263, 74.39099663901547, 75.10646803302461, 75.15803766879094, 75.09860440016948, 75.27464295700733, 75.52273498926795, 75.74767912739267, 75.65556614057309, 74.98024408364294, 74.26298028041134, 73.60417603455618, 73.44522294663433, 73.29924092129056, 72.51266897661415, 71.07662647726636, 69.59512557577446, 68.56814138733371, 68.49709761317663, 68.54199056728446, 68.00457480240526, 66.7634451067196, 64.97505476543066, 63.87309618342047, 62.29618240697063, 60.879409447941775, 58.98763344646492, 56.19227335596194, 52.79856436841228, 49.99310856251891, 47.34382518300222, 45.17563975290943, 42.98205287894235, 40.17992625800616, 37.253348154323525, 34.31884774757926, 32.21583932060099, 30.09318894194459, 27.662911118189058, 24.343678946520107, 21.061161550107244, 17.66360133785192, 14.518136687869633, 11.702240456241954, 8.4183757498272, 4.502816897433743, 0.3812437066542732])
  })

  /**
   * Clean data from the impulse stream of BasicCurves.ts, as CurveMetrics.test.ts has no tests at the impulses of a recovery
   */
  test('RandomAndSystematic_Equispaced_SecondDerivative_09: Correct movingRegressor behaviour with the cleanSimulatorRecovery', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateSecondDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicPlusRandomNoise), 2 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurveAverage(curveMetrics, undefined) // Theoretical value: undefined, error: 0%
    testCurvePeak(curveMetrics, undefined) // Theoretical value: undefined, error: 0%
    testCurvePeakPosition(curveMetrics, undefined) // Theoretical value: undefined, error: 0%
    testCurve(curveMetrics, [])
  })
})

describe('Test of the Moving Regressor behaviour with random and systematic noisy equispaced data (y-axis) from the impulses of a stroke chain, first derivative of the second integral, flanklength 12', () => {
  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_09 'Basic Pyramid velocity'
   */
  test('RandomAndSystematic_Partial_Equispaced_FirstDerivative_01: Correct movingRegressor behaviour with the pyramid', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(pyramid, 3), 6, fuzzing.systematicPlusRandomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.54417147019504) // Theoretical value: 116.5297625875102, error: 0.012%
    testCurvePeak(curveMetrics, 132.11032038757722) // Theoretical value: 131.9138794662544, error: 0.15%
    testCurvePeakPosition(curveMetrics, 0.9240506329113924) // Theoretical value: 0.9113924050632911, error: 1.39%
    testCurve(curveMetrics, [97.49361761596717, 97.51026826091793, 97.45864579770101, 97.32405703338256, 97.2147855743131, 97.28008461488375, 97.5032122052812, 97.74798259894786, 97.9249440044162, 98.04997008939924, 98.19678092702378, 98.50268452545558, 98.96606219893394, 99.41955404091152, 99.82219986012399, 100.15485615288821, 100.4847241664445, 100.98999466651725, 101.65734655899894, 102.32019339744534, 102.88847685953158, 103.3990877071194, 103.92812162155468, 104.61693161412813, 105.47784309424543, 106.35473658309365, 107.12368384885826, 107.80986245848055, 108.52045289199464, 109.40280672229221, 110.43503559487056, 111.44916409228529, 112.33553078321074, 113.12856510052643, 113.95158688970685, 114.92720588765758, 116.02143266896098, 117.1081548317884, 117.99668002451904, 118.73805731413893, 119.45521058491522, 120.28694100066332, 121.21111440642824, 122.08577206880625, 122.76098633866275, 123.26366687380334, 123.75932685316627, 124.38459038824413, 125.11708488674128, 125.85385364557845, 126.38805955413517, 126.7500167549045, 127.14657610152892, 127.66461337431303, 128.28339836874966, 128.8836748606796, 129.27728624944723, 129.4738991674873, 129.6489296979032, 129.92601381509766, 130.31122200903238, 130.7047502546895, 130.91150924767484, 130.93525889583458, 131.00575974722238, 131.2007142128566, 131.505982394668, 131.81019156020346, 131.92469770169006, 131.85049794291524, 131.77757216819592, 131.80498067768318, 131.9557267677787, 132.11032038757722, 132.08810083209858, 131.87864217742992, 131.66668775452567, 131.581089406051, 131.6147480091042, 131.63886959819993])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_10 'Parabola velocity'
   */
  test('RandomAndSystematic_Partial_Equispaced_FirstDerivative_02: Correct movingRegressor behaviour with the parabola', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(parabola, 3), 6, fuzzing.systematicPlusRandomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.36840355769316) // Theoretical value: 116.35273976235646, error: 0.013%
    testCurvePeak(curveMetrics, 131.9430706350241) // Theoretical value: 131.73077482640673, error: 0.16%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.50120981484459, 97.54323891318397, 97.5266675590309, 97.44346823680404, 97.39753401886938, 97.54093628330264, 97.85483029442699, 98.19835052824224, 98.47088430502993, 98.69960841152371, 98.94663179890176, 99.3621678801413, 99.93449986519386, 100.49955385550084, 100.98833663394419, 101.40386102617202, 101.81629320430284, 102.39380103415857, 103.1263069534603, 103.85430601316727, 104.46099752774364, 104.9795470700256, 105.51554706150887, 106.19471689514558, 107.02558633594674, 107.86058637720765, 108.5630952091326, 109.15152072742723, 109.74724909758646, 110.49298189479009, 111.36717868530707, 112.2085917514164, 112.88950188099591, 113.44906255608817, 114.0285382734969, 114.745558053433, 115.58975113385429, 116.43794966686107, 117.12615675519476, 117.67013266719891, 118.20786845446042, 118.88978709688593, 119.69935542209765, 120.47369503397783, 121.06639837736003, 121.5136987168587, 121.96242688401122, 122.55894113059571, 123.28880414668606, 124.01880341208027, 124.57538926729706, 124.97008114511095, 125.39818225711707, 125.95793861992485, 126.63802104097198, 127.28727860067227, 127.74041455770765, 128.00947411256186, 128.25505116384136, 128.61370961452343, 129.08381572166644, 129.55669926823154, 129.85340890199336, 129.96673759411263, 130.12716410967195, 130.41055804135038, 130.80231351894093, 131.18750378418412, 131.3775987183281, 131.3778273106463, 131.38357532449032, 131.4821116461076, 131.69518408253606, 131.91065984766854, 131.9430706350241, 131.7781950169663, 131.6072775521642, 131.55171734213846, 131.60371129879488, 131.64109959513405])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_11 'dromedaryLeft velocity'
   */
  test('RandomAndSystematic_Partial_Equispaced_FirstDerivative_03: Correct movingRegressor behaviour with the dromedaryLeft', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(dromedaryLeft, 3), 6, fuzzing.systematicPlusRandomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.23656299403649) // Theoretical value: 116.2211317670387, error: 0.013%
    testCurvePeak(curveMetrics, 131.6801848728628) // Theoretical value: 131.57781622570928, error: 0.078%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9620253164556962, error: -2.63%
    testCurve(curveMetrics, [97.50705174771133, 97.5610694962599, 97.56538003360859, 97.50994487426374, 97.50286053613667, 97.69674647609494, 98.06770932634092, 98.475919818515, 98.8167063846, 99.11747199605412, 99.44258199204836, 99.93502123845127, 100.58802887981125, 101.23516442722274, 101.80265848656177, 102.29440184904172, 102.78233990885838, 103.43138429037015, 104.22814955340544, 105.01805026851832, 105.67705809917965, 106.23615517857979, 106.8124812190012, 107.52337949373663, 108.37643460378973, 109.2335134245671, 109.9413178722001, 110.52936059657884, 111.11289501771228, 111.82924885713311, 112.66707960140417, 113.46429732836981, 114.0892530697734, 114.57223074324173, 115.08111267104869, 115.70451249031737, 116.43136770783218, 117.17146977845852, 117.72633998341257, 118.12343297895461, 118.4946683917754, 118.99121251986674, 119.59447668696697, 120.14489555300003, 120.51688071446483, 120.74311745811406, 120.95171810842714, 121.32000242035531, 121.8396704579468, 122.37784375577985, 122.77408093474446, 123.04038931970831, 123.35489407408488, 123.8467928861595, 124.49307709479365, 125.12282483083186, 125.59279745652447, 125.91927531970413, 126.21424343314328, 126.6520259535639, 127.22389444048946, 127.78424045003658, 128.18437956835368, 128.41857724579268, 128.69454917628445, 129.0990867244331, 129.61732326848878, 130.12379421734042, 130.42865212175866, 130.55237896717284, 130.68756127929265, 130.91582877709908, 131.23922538973963, 131.5580261326845, 131.6801848728628, 131.60066038779058, 131.5006771407305, 131.50026682983176, 131.59070668159117, 131.65855618202738])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_12 'dromedaryRight velocity'
   */
  test('RandomAndSystematic_Partial_Equispaced_FirstDerivative_04: Correct movingRegressor behaviour with the dromedaryRight', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(dromedaryRight, 3), 6, fuzzing.systematicPlusRandomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.1941128339856) // Theoretical value: 116.175936813199, error: 0.016%
    testCurvePeak(curveMetrics, 131.84671161684162) // Theoretical value: 131.6560112556578, error: 0.14%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9493670886075949, error: -1.33%
    testCurve(curveMetrics, [97.51466707868295, 97.60779605224714, 97.66259948337613, 97.67458908470037, 97.74008853916335, 98.00830872010128, 98.46350136364089, 98.9617454892009, 99.39118674699631, 99.77016014553215, 100.17312681168897, 100.73843218217246, 101.45132865394828, 102.15013427430762, 102.74429617560077, 103.23817389500078, 103.73334143887593, 104.35236437200695, 105.09002740608906, 105.80190136125617, 106.33468477765524, 106.73285007874267, 107.10857350892337, 107.60414455058884, 108.21664984883114, 108.80979139549532, 109.24531393251124, 109.56089234705411, 109.89716187099287, 110.37898774443715, 111.00972492751146, 111.63995394698208, 112.12677261180028, 112.51750912461625, 112.93715796284118, 113.52822937544141, 114.2755473618434, 115.03183361405007, 115.6404748815022, 116.14009507689747, 116.63234201174475, 117.27708384096638, 118.0661113010375, 118.83208770292327, 119.4288243513962, 119.89348138018818, 120.35532385758324, 120.97559929998175, 121.74031508620862, 122.50231232936596, 123.10043237457455, 123.54414974025656, 124.02051341017204, 124.63494314871224, 125.37270775822782, 126.07970709826714, 126.59609611594698, 126.93554999526145, 127.24917203093156, 127.67836930350245, 128.21924573233457, 128.75856267853067, 129.12187893751798, 129.30545738566, 129.53458378556607, 129.8843571819031, 130.3368686791646, 130.78203719407182, 131.0228125796717, 131.07602128743812, 131.1337072906731, 131.28043318581706, 131.5320997659091, 131.7840342073029, 131.84671161684162, 131.71009722280004, 131.56034088238835, 131.51979517365825, 131.57866900525005, 131.6220725757938])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_13 'Camel velocity'
   */
  test('RandomAndSystematic_Partial_Equispaced_FirstDerivative_05: Correct movingRegressor behaviour with the Camel', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(camel, 3), 6, fuzzing.systematicPlusRandomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 115.97247777225448) // Theoretical value: 115.95126256624819, error: 0.018%
    testCurvePeak(curveMetrics, 131.6487908427943) // Theoretical value: 131.523677276151, error: 0.095%
    testCurvePeakPosition(curveMetrics, 1) // Theoretical value: 0.9746835443037974, error: 2.60%
    testCurve(curveMetrics, [97.54748882399166, 97.6699847205805, 97.76413410458912, 97.83098662317036, 97.9697005140846, 98.32708957835663, 98.88783354709645, 99.50469873642464, 100.07021938756537, 100.5976841082882, 101.16419466335878, 101.89488847175915, 102.78087749116577, 103.65760736441013, 104.42485737378638, 105.09320199364646, 105.76988978312318, 106.57569643428212, 107.49722469346955, 108.38921982121133, 109.10821722101656, 109.68581712610182, 110.26511578192947, 110.94329954851406, 111.71902774797502, 112.45607879110747, 113.02201949178635, 113.42092529117463, 113.80354942688558, 114.23978810009876, 114.7277038144222, 115.13175117557773, 115.30269647713297, 115.26697619257999, 115.18198776542049, 115.1654222463271, 115.25420131176233, 115.32677585223165, 115.30549345213656, 115.19820813227781, 115.12229110526938, 115.24842361054682, 115.58439169893137, 115.95600672327504, 116.24450699360335, 116.47782651601526, 116.7307842504058, 117.18481240248371, 117.85492423043064, 118.52990438220849, 119.1062832430107, 119.57929991497105, 120.08362457593233, 120.76108505877585, 121.5951865243656, 122.39293655857949, 123.03612204926355, 123.53569913917545, 124.00699550512428, 124.61580050838091, 125.35290454985437, 126.07325311851963, 126.62797183658296, 127.02213432541703, 127.45512693332051, 128.000718700584, 128.6544723533142, 129.293692521333, 129.72400602873137, 129.9537335297939, 130.19470851024042, 130.52029710784586, 130.92200949548845, 131.31780819473454, 131.50412989292198, 131.48552766486705, 131.43178623368053, 131.45892645031265, 131.56678531845458, 131.6487908427943])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_14 'Alps velocity'
   */
  test('RandomAndSystematic_Partial_Equispaced_FirstDerivative_06: Correct movingRegressor behaviour with the Alps', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(alps, 3), 6, fuzzing.systematicPlusRandomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.33480201144866) // Theoretical value: 116.31901112356518, error: 0.014%
    testCurvePeak(curveMetrics, 131.81180728876637) // Theoretical value: 131.63400356610939, error: 0.14%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9620253164556962, error: -2.63%
    testCurve(curveMetrics, [97.51426425168972, 97.58017968412838, 97.59631497263355, 97.5576224054989, 97.5608425050703, 97.75669500171861, 98.13354288057305, 98.54664558290499, 98.87899602020258, 99.16024478190127, 99.45437747343249, 99.91043327070778, 100.51096250741003, 101.0877070023445, 101.56055336485389, 101.93537187919713, 102.27901844556828, 102.76077107974015, 103.37283518855571, 103.95727417321979, 104.41443598704376, 104.79319468132661, 105.18272713372295, 105.75169513085672, 106.49844482798977, 107.2755559592274, 107.94672712049044, 108.5376890983415, 109.15792452076516, 109.94650713473993, 110.87744889166379, 111.7809842188642, 112.53865019650789, 113.19755483557287, 113.86501608049798, 114.68403287810088, 115.62295958100685, 116.5649537700807, 117.32580328807865, 117.94558787282949, 118.56421040892383, 119.31203469866819, 120.16637367943281, 120.98658185144507, 121.61705966862962, 122.0751294391996, 122.52329063259896, 123.0920685326031, 123.76819833236937, 124.42666555824866, 124.89068344999089, 125.17367392283455, 125.47347735951473, 125.90216413236362, 126.44739661788822, 126.98430035370347, 127.34448312272116, 127.52563344387801, 127.71478930493359, 128.03204399221121, 128.48328582087697, 128.94521006358593, 129.2509767537178, 129.3843332952178, 129.56076405654673, 129.87126049282074, 130.30277624339982, 130.72372852555927, 130.95143189523006, 130.9981251326915, 131.0567898704726, 131.21367831012597, 131.4769116664072, 131.73974533427852, 131.81180728876637, 131.68496072465143, 131.54600090949276, 131.51615874940015, 131.5861129196689, 131.63729868176668])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_15 'ArtificialStroke velocity'
   */
  test('RandomAndSystematic_Partial_Equispaced_FirstDerivative_07: Correct movingRegressor behaviour with the ArtificialStroke', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(artificialStroke, 3), 6, fuzzing.systematicPlusRandomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 82) // Theoretical value: 82, error: 0%
    testCurveAverage(curveMetrics, 118.09365897188997) // Theoretical value: 118.08210601480499, error: 0.0098%
    testCurvePeak(curveMetrics, 132.2222334382549) // Theoretical value: 132.00975548138237, error: 0.16%
    testCurvePeakPosition(curveMetrics, 0.8888888888888888) // Theoretical value: 0.9012345679012346, error: -1.37%
    testCurve(curveMetrics, [97.59972584905982, 97.42793227173236, 97.29603116858607, 97.3386072859116, 97.55856950678593, 97.81868833190399, 98.03200679031673, 98.21249210531083, 98.42718175763221, 98.81697065958284, 99.37522273026235, 99.93589323993021, 100.43695480523508, 100.8710938959124, 101.30910279027381, 101.92203652948268, 102.69291395262974, 103.46155246681332, 104.117403245942, 104.69988855112007, 105.30327851832226, 106.0534924565086, 106.96086657174203, 107.87433276805405, 108.66224951980996, 109.33960860974241, 110.02686151270268, 110.8722460984095, 111.84633429651933, 112.78815468025437, 113.57265236706428, 114.24342053147768, 114.93650928636191, 115.77648229759973, 116.734305993377, 117.70030285331927, 118.48505786317344, 119.12159208485934, 119.7484545561905, 120.50661406245933, 121.37302351063283, 122.19569501204387, 122.82057051452375, 123.28157214726389, 123.73439162891202, 124.3208615986128, 125.02125238420024, 125.72549995047467, 126.23372956682397, 126.57385865131533, 126.94545984154217, 127.44477002927789, 128.05413163666094, 128.64105978380235, 129.02507986485608, 129.21623721551342, 129.38764756714502, 129.6671768115307, 130.05928863313838, 130.45750440245044, 130.67545002029848, 130.71231394039967, 130.7943902935914, 131.00842593842356, 131.339036890931, 131.66703699450701, 131.81124546398001, 131.76895449301293, 131.7307466182437, 131.80068245499527, 131.9960081987322, 132.19913809379335, 132.2222334382549, 132.06405037485183, 131.9066807592068, 131.8787782754657, 131.9673992638376, 132.04580284107914, 131.9201543404597, 131.63444191316302, 131.317848792312, 131.13732068234395])
  })

  /**
   * Clean data to be found at CurveMetrics.test.ts, Impulse_Theoretical_16 'cleanSimulatorDrive velocity'
   */
  test('RandomAndSystematic_Partial_Equispaced_FirstDerivative_08: Correct movingRegressor behaviour with the cleanSimulatorDrive', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicPlusRandomNoise), 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 3 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 80) // Theoretical value: 80, error: 0%
    testCurveAverage(curveMetrics, 116.36840355769316) // Theoretical value: 116.35273976235646, error: 0.013%
    testCurvePeak(curveMetrics, 131.9430706350241) // Theoretical value: 131.73077482640673, error: 0.16%
    testCurvePeakPosition(curveMetrics, 0.9367088607594937) // Theoretical value: 0.9367088607594937, error: 0%
    testCurve(curveMetrics, [97.50120981484459, 97.54323891318397, 97.5266675590309, 97.44346823680404, 97.39753401886938, 97.54093628330264, 97.85483029442699, 98.19835052824224, 98.47088430502993, 98.69960841152371, 98.94663179890176, 99.3621678801413, 99.93449986519386, 100.49955385550084, 100.98833663394419, 101.40386102617202, 101.81629320430284, 102.39380103415857, 103.1263069534603, 103.85430601316727, 104.46099752774364, 104.9795470700256, 105.51554706150887, 106.19471689514558, 107.02558633594674, 107.86058637720765, 108.5630952091326, 109.15152072742723, 109.74724909758646, 110.49298189479009, 111.36717868530707, 112.2085917514164, 112.88950188099591, 113.44906255608817, 114.0285382734969, 114.745558053433, 115.58975113385429, 116.43794966686107, 117.12615675519476, 117.67013266719891, 118.20786845446042, 118.88978709688593, 119.69935542209765, 120.47369503397783, 121.06639837736003, 121.5136987168587, 121.96242688401122, 122.55894113059571, 123.28880414668606, 124.01880341208027, 124.57538926729706, 124.97008114511095, 125.39818225711707, 125.95793861992485, 126.63802104097198, 127.28727860067227, 127.74041455770765, 128.00947411256186, 128.25505116384136, 128.61370961452343, 129.08381572166644, 129.55669926823154, 129.85340890199336, 129.96673759411263, 130.12716410967195, 130.41055804135038, 130.80231351894093, 131.18750378418412, 131.3775987183281, 131.3778273106463, 131.38357532449032, 131.4821116461076, 131.69518408253606, 131.91065984766854, 131.9430706350241, 131.7781950169663, 131.6072775521642, 131.55171734213846, 131.60371129879488, 131.64109959513405])
  })

  /**
   * Clean data from the impulse stream of BasicCurves.ts, as CurveMetrics.test.ts has no tests at the impulses of a recovery
   */
  test('RandomAndSystematic_Partial_Equispaced_FirstDerivative_09: Correct movingRegressor behaviour with the cleanSimulatorRecovery', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const curve = createCurveMetrics(0.000000001)

    simulateFirstDerivativeOfImpulseStream(movingRegressor, createImpulseStream(createStrokeChain(cleanSimulatorDrive, 3), 6, fuzzing.systematicPlusRandomNoise), 2 * cleanSimulatorRecovery.duration + 2 * 63 / 86, 3 * cleanSimulatorRecovery.duration + 2 * 63 / 86, curve)

    const curveMetrics = curve.completeCurveAndMetrics()
    testCurveLength(curveMetrics, 237) // Theoretical value: 237, error: 0%
    testCurveAverage(curveMetrics, 113.51809934511209) // Theoretical value: 113.5225495386313, error: -0.0039%
    testCurvePeak(curveMetrics, 131.41125240899606) // Theoretical value: 131.16432426900144, error: 0.19%
    testCurvePeakPosition(curveMetrics, 0) // Theoretical value: 0, error: 0%
    testCurve(curveMetrics, [131.41125240899606, 131.10887619901513, 130.93363182954886, 130.8950717218913, 130.83104014851608, 130.61626697863164, 130.23066003479013, 129.84056088603788, 129.617092239874, 129.57774113750037, 129.55726533570214, 129.39954484913264, 129.0855813755369, 128.77763338563216, 128.64386248221763, 128.66604830560007, 128.6672369884225, 128.52466698198455, 128.2179599008319, 127.89247770664446, 127.72372248934259, 127.71196754765816, 127.70805386523692, 127.55612453615657, 127.24415286000347, 126.94115371607911, 126.7913308085354, 126.79525910502065, 126.7854907373683, 126.62520668201785, 126.31200033058991, 125.98974830254336, 125.81018841815889, 125.79339601514958, 125.78578209570342, 125.63312668564525, 125.33044961015868, 125.02628920404146, 124.8754396404634, 124.87812077243682, 124.87085186775141, 124.70755880315907, 124.41092898776216, 124.10082583210381, 123.92798714770791, 123.92123212271925, 123.91313169736081, 123.76088900968884, 123.46190873224283, 123.15290092086647, 122.99501071489958, 122.98812285105019, 122.98191877839044, 122.82836538202194, 122.53518713317902, 122.22968878048529, 122.07617923108256, 122.07905820136052, 122.08800562258588, 121.95567764283716, 121.67832907629595, 121.3983775209989, 121.26226692509016, 121.27385066388086, 121.26733451042887, 121.11597342452359, 120.80576167035441, 120.47274062110615, 120.29176689880674, 120.24474223430465, 120.21916789884317, 120.04791350786957, 119.74733172378905, 119.45358461164611, 119.3158458389982, 119.32843559160598, 119.3664601945436, 119.25539063933017, 118.99217836245126, 118.71914620654209, 118.58758378891544, 118.60018803285473, 118.60423683180275, 118.45029840838068, 118.14169443493954, 117.81911647653513, 117.64195873836655, 117.62004003669617, 117.61807576038451, 117.45954328633009, 117.14624603886071, 116.83457175301851, 116.67015759518834, 116.66717524477923, 116.65153387090596, 116.49858483013931, 116.19802556368131, 115.89532373758709, 115.73802726695013, 115.74569693093277, 115.75828194984746, 115.62865122527718, 115.35407481762012, 115.07952648942121, 114.95747124181341, 114.98277058415464, 114.99232104219227, 114.87323409591575, 114.60504234444191, 114.32378851474391, 114.18226675380178, 114.19027362976864, 114.17687694195259, 114.02490603630832, 113.71169577304254, 113.38451406506135, 113.20550577454067, 113.1636742375843, 113.11918410890216, 112.94698598167807, 112.63538845346282, 112.3334050171244, 112.18624413247039, 112.21573960464168, 112.25382211761944, 112.17036633531877, 111.93718740782003, 111.69178728284068, 111.57768563267969, 111.60853103713451, 111.61624079353689, 111.47097499771307, 111.17524285618791, 110.87322818495495, 110.71387884214514, 110.7139581382321, 110.72404619168972, 110.60505928563691, 110.34826352468419, 110.07218816694784, 109.94152931843273, 109.95721123170189, 109.96641416400233, 109.83269586948961, 109.55287473164923, 109.26841269003674, 109.1307599594737, 109.1346369032093, 109.1248883588432, 108.98349374219806, 108.70861114311772, 108.41737682947853, 108.26055451445013, 108.25011458880728, 108.2355197785828, 108.09865392681826, 107.81823411407652, 107.53934825464519, 107.40402416470876, 107.41118515761633, 107.42318876653685, 107.3105073662488, 107.05988922282434, 106.80908846090448, 106.68746362094127, 106.68967342735483, 106.66862459241517, 106.52136092875584, 106.22969771085606, 105.92928754449996, 105.76493514136074, 105.7321399326108, 105.71623471336761, 105.59752642438383, 105.35314782689281, 105.13456837074379, 105.04204123627379, 105.07786601962272, 105.11036662137948, 105.01221567166817, 104.7786729570542, 104.5205934510946, 104.37886797215222, 104.34712391797306, 104.30784078558926, 104.14190537497065, 103.85713226372421, 103.58168459128895, 103.41948126257839, 103.39339941734877, 103.37765906419818, 103.25232331264445, 103.00618489926947, 102.76183247364114, 102.63988386795927, 102.64121549199858, 102.65861541842258, 102.54555992246765, 102.31321267044173, 102.0642572119674, 101.92264850883159, 101.89908706324529, 101.86858330464877, 101.71285924135903, 101.43425725996346, 101.16561406933235, 101.0316741776426, 101.03149262324575, 101.05754976775253, 100.9617623985131, 100.75813297437523, 100.53840556737923, 100.43922380455047, 100.45780843519441, 100.47071986465927, 100.34945060388364, 100.09454131076808, 99.83575178122263, 99.70085323690512, 99.6867529900243, 99.66974617630193, 99.52780561999367, 99.25708521059887, 98.97220376179743, 98.81299395459403, 98.78958843175788, 98.77333479944762, 98.64493963015504, 98.41048894004963, 98.18316481787824, 98.09277216568401, 98.124078478792, 98.12998116556508, 98.02499831773787, 97.81072957495601, 97.56652792249804, 97.46226333484444])
  })
})

describe('Test of invalid input to the Moving Regressor object', () => {
  // Like the quadratic regressor, the regressor ignores a datapoint with an invalid x or y, but keeps one with an invalid or negative weight, which
  // the quadratic regressor counts as 0.01
  test('Input_01: Invalid datapoints are ignored and don\'t shift the flank, an invalid or negative weight counts as 0.01 and a missing weight as 1', () => {
    const flankLength = 4
    const movingRegressor = createMovingRegressor(flankLength)
    movingRegressor.push(0, 1)
    movingRegressor.push(NaN, 2)
    movingRegressor.push(1, 3.5, 1)
    movingRegressor.push(2, NaN)
    movingRegressor.push(undefined as unknown as number, 4)
    movingRegressor.push(2, 9, NaN)
    movingRegressor.push(3, 15, -2)
    movingRegressor.push(4, undefined as unknown as number)
    movingRegressor.push(4, 24, undefined)
    movingRegressor.push(5, 37)
    testGetX(movingRegressor, 0, 2)
    const validRegressor = createMovingRegressor(flankLength)
    validRegressor.push(0, 1, 1)
    validRegressor.push(1, 3.5, 1)
    validRegressor.push(2, 9, 0.01)
    validRegressor.push(3, 15, 0.01)
    validRegressor.push(4, 24, 1)
    validRegressor.push(5, 37, 1)
    testSameResults(movingRegressor, validRegressor, flankLength)
  })
})

describe('Test of the coefficients and projections of the Moving Regressor object', () => {
  // Every flank of datapoints on y = 2x^2 + 4x + 1 gives exactly a = 2, b = 4 and c = 1, so every weighted average gives them as well, whatever the
  // weights: the coefficients are powers of 2 (or 1), so the weighted sums scale exactly
  test('Coefficients_01: Flank of 4 datapoints on y = 2x^2 + 4x + 1, at every position and just beyond the flank', () => {
    const flankLength = 4
    const movingRegressor = createMovingRegressor(flankLength)
    movingRegressor.push(0, 1)
    movingRegressor.push(1, 7)
    movingRegressor.push(2, 17)
    testCoefficientA(movingRegressor, 0, undefined)
    testFirstDerivativeAtPosition(movingRegressor, 0, undefined)
    testXProjection(movingRegressor, 0, 2.5, undefined)
    testYProjection(movingRegressor, 0, 7, undefined)
    movingRegressor.push(3, 31)
    movingRegressor.push(4, 49)
    movingRegressor.push(5, 71)
    movingRegressor.push(6, 97)
    let position = 0
    while (position < flankLength) {
      const xValue = position + 3
      testGetX(movingRegressor, position, xValue)
      testGetY(movingRegressor, position, (2 * xValue * xValue) + (4 * xValue) + 1)
      testCoefficientA(movingRegressor, position, 2)
      testCoefficientB(movingRegressor, position, 4)
      testCoefficientC(movingRegressor, position, 1)
      testFirstDerivativeAtPosition(movingRegressor, position, (4 * xValue) + 4)
      testSecondDerivativeAtPosition(movingRegressor, position, 4)
      testXProjection(movingRegressor, position, 2.5, 23.5)
      position++
    }
    testGetX(movingRegressor, flankLength, undefined)
    testGetY(movingRegressor, flankLength, undefined)
    testCoefficientA(movingRegressor, flankLength, undefined)
    testCoefficientB(movingRegressor, flankLength, undefined)
    testCoefficientC(movingRegressor, flankLength, undefined)
    testFirstDerivativeAtPosition(movingRegressor, flankLength, undefined)
    testSecondDerivativeAtPosition(movingRegressor, flankLength, undefined)
    testXProjection(movingRegressor, flankLength, 2.5, undefined)
    testYProjection(movingRegressor, flankLength, 7, undefined)
  })

  // On y = 2x^2 + 4x + 1, y = 7 has the roots 1 and -3, y = -1 only the vertex at x = -1, and y = -2 none. On y = 4x + 2, a = 0 and y = 10 lies at x = 2.
  // The horizontal line y = 5 reaches no other y and every x at y = 5, so it has no projection
  test('ProjectY_01: Projection of y values on a parabola, on a straight line and on a horizontal line', () => {
    const flankLength = 4
    const parabolaRegressor = createMovingRegressor(flankLength)
    parabolaRegressor.push(0, 1)
    parabolaRegressor.push(1, 7)
    parabolaRegressor.push(2, 17)
    parabolaRegressor.push(3, 31)
    parabolaRegressor.push(4, 49)
    testYProjection(parabolaRegressor, 0, 7, [1, -3])
    testYProjection(parabolaRegressor, 0, -1, [-1])
    testYProjection(parabolaRegressor, 0, -2, [])
    const lineRegressor = createMovingRegressor(flankLength)
    lineRegressor.push(0, 2)
    lineRegressor.push(1, 6)
    lineRegressor.push(2, 10)
    lineRegressor.push(3, 14)
    lineRegressor.push(4, 18)
    testCoefficientA(lineRegressor, 0, 0)
    testYProjection(lineRegressor, 0, 10, [2])
    const horizontalRegressor = createMovingRegressor(flankLength)
    horizontalRegressor.push(0, 5)
    horizontalRegressor.push(1, 5)
    horizontalRegressor.push(2, 5)
    horizontalRegressor.push(3, 5)
    testCoefficientA(horizontalRegressor, 0, 0)
    testCoefficientB(horizontalRegressor, 0, 0)
    testCoefficientC(horizontalRegressor, 0, 5)
    testYProjection(horizontalRegressor, 0, 5, undefined)
    testYProjection(horizontalRegressor, 0, 9, undefined)
  })

  test('Position_01: Flank of 4 datapoints on y = 2x^2 + 4x + 1, asked for positions that don\'t exist', () => {
    const flankLength = 4
    const movingRegressor = createMovingRegressor(flankLength)
    movingRegressor.push(0, 1)
    movingRegressor.push(1, 7)
    movingRegressor.push(2, 17)
    movingRegressor.push(3, 31)
    const positions = [-1, 1.5, NaN]
    let index = 0
    while (index < positions.length) {
      const position = positions[index]
      testGetX(movingRegressor, position, undefined)
      testGetY(movingRegressor, position, undefined)
      testCoefficientA(movingRegressor, position, undefined)
      testCoefficientB(movingRegressor, position, undefined)
      testCoefficientC(movingRegressor, position, undefined)
      testFirstDerivativeAtPosition(movingRegressor, position, undefined)
      testSecondDerivativeAtPosition(movingRegressor, position, undefined)
      testXProjection(movingRegressor, position, 2.5, undefined)
      testYProjection(movingRegressor, position, 7, undefined)
      index++
    }
  })
})

describe('Test of the weights in the Moving Regressor object', () => {
  // The datapoint (3, 40) is far off y = 2x^2 + 4x + 1. Without weight, it doesn't change the fit of any flank, and its own slot still gets the exact
  // coefficients, so every result stays exactly the same. With weight 1, it changes the fits
  test('Weights_01: A datapoint without weight leaves every result unchanged, whatever its distance to the curve', () => {
    const flankLength = 4
    const cleanRegressor = createMovingRegressor(flankLength)
    const weightlessRegressor = createMovingRegressor(flankLength)
    const weightedRegressor = createMovingRegressor(flankLength)
    let xValue = 0
    while (xValue < 8) {
      const yValue = (2 * xValue * xValue) + (4 * xValue) + 1
      cleanRegressor.push(xValue, yValue, 1)
      weightlessRegressor.push(xValue, (xValue === 3 ? 40 : yValue), (xValue === 3 ? 0 : 1))
      weightedRegressor.push(xValue, (xValue === 3 ? 40 : yValue), 1)
      if (xValue >= flankLength - 1) {
        testSameResults(weightlessRegressor, cleanRegressor, flankLength)
      }
      xValue++
    }
    assert.notStrictEqual(weightedRegressor.firstDerivative(0), cleanRegressor.firstDerivative(0), `Expected a datapoint off the curve with weight 1 to change the first derivative, encountered ${weightedRegressor.firstDerivative(0)}`)
  })
})

describe('Test of the Moving Regressor object in edge cases', () => {
  test('Edge_01: Correct movingRegressor behaviour when confronted with a horizontal line (stuck in position)', () => {
    const flankLength = 4
    const movingRegressor = createMovingRegressor(flankLength)

    movingRegressor.push(0, flywheelPosition(0)) // Datapoint 0
    movingRegressor.push(0.234341433963188, flywheelPosition(1)) // Datapoint 1
    movingRegressor.push(0.430803114057485, flywheelPosition(2)) // Datapoint 2
    movingRegressor.push(0.603370302455080, flywheelPosition(3)) // Datapoint 3
    testFirstDerivative(movingRegressor, 3.9999999999999933)
    testSecondDerivative(movingRegressor, 4.000000000000056)

    // Inject a straight upgoing line
    movingRegressor.push(0.759089282098323, flywheelPosition(3)) // Datapoint 4
    testFirstDerivative(movingRegressor, 5.67736401874917)
    testSecondDerivative(movingRegressor, -0.3367467564806999)
    movingRegressor.push(0.902102488824273, flywheelPosition(3)) // Datapoint 5
    testFirstDerivative(movingRegressor, 5.750205442296083)
    testSecondDerivative(movingRegressor, -6.177021728410831)
    movingRegressor.push(1.035090330572530, flywheelPosition(3)) // Datapoint 6
    testFirstDerivative(movingRegressor, 3.0556957107792035)
    testSecondDerivative(movingRegressor, -9.19126007548722)
    movingRegressor.push(1.159905421352540, flywheelPosition(3)) // Datapoint 7
    testFirstDerivative(movingRegressor, 0.11875688248565286)
    testSecondDerivative(movingRegressor, -8.334940270244308)
    movingRegressor.push(1.27789161392424, flywheelPosition(3)) // Datapoint 8
    testFirstDerivative(movingRegressor, -0.4872930901198491)
    testSecondDerivative(movingRegressor, -3.645879116969074)
    movingRegressor.push(1.39006045538281, flywheelPosition(3)) // Datapoint 9
    testFirstDerivative(movingRegressor, +0)
    testSecondDerivative(movingRegressor, +0)
    movingRegressor.push(1.4971959786895, flywheelPosition(3)) // Datapoint 10
    testFirstDerivative(movingRegressor, +0)
    testSecondDerivative(movingRegressor, +0)
    movingRegressor.push(1.59992048562668, flywheelPosition(3)) // Datapoint 11
    testFirstDerivative(movingRegressor, +0)
    testSecondDerivative(movingRegressor, +0)
    movingRegressor.push(1.69873772478535, flywheelPosition(3)) // Datapoint 12
    testFirstDerivative(movingRegressor, +0)
    testSecondDerivative(movingRegressor, +0)

    // Start moving again
    movingRegressor.push(1.79406229042552, flywheelPosition(4)) // Datapoint 13
    testFirstDerivative(movingRegressor, -0.9206670711912146)
    testSecondDerivative(movingRegressor, 9.938602784952929)
    movingRegressor.push(1.88624026345282, flywheelPosition(5)) // Datapoint 14
    testFirstDerivative(movingRegressor, -0.023817429933217227)
    testSecondDerivative(movingRegressor, 26.792914269318615)
    movingRegressor.push(1.97556408668583, flywheelPosition(6)) // Datapoint 15
    testFirstDerivative(movingRegressor, 5.459531782665877)
    testSecondDerivative(movingRegressor, 34.31896841728658)
    movingRegressor.push(2.06228352860619, flywheelPosition(7)) // Datapoint 16
    testFirstDerivative(movingRegressor, 11.076112467588253)
    testSecondDerivative(movingRegressor, 30.034609241425812)
    movingRegressor.push(2.14661392375536, flywheelPosition(8)) // Datapoint 17
    testFirstDerivative(movingRegressor, 12.458485022732932)
    testSecondDerivative(movingRegressor, 14.725540172527298)
    movingRegressor.push(2.22874247359082, flywheelPosition(9)) // Datapoint 18
    testFirstDerivative(movingRegressor, 11.902256346743432)
    testSecondDerivative(movingRegressor, 3.999999999999445)
    movingRegressor.push(2.30883313818749, flywheelPosition(10)) // Datapoint 19
    testFirstDerivative(movingRegressor, 12.249134114424578)
    testSecondDerivative(movingRegressor, 4.000000000000124)
    movingRegressor.push(2.38703048583357, flywheelPosition(11)) // Datapoint 20
    testFirstDerivative(movingRegressor, 12.586455695021534)
    testSecondDerivative(movingRegressor, 3.9999999999994946)
    movingRegressor.push(2.46346275966182, flywheelPosition(12)) // Datapoint 21
    testFirstDerivative(movingRegressor, 12.91496989436348)
    testSecondDerivative(movingRegressor, 4.000000000000156)
    movingRegressor.push(2.53824434757728, flywheelPosition(13)) // Datapoint 22
    testFirstDerivative(movingRegressor, 13.235332552749831)
    testSecondDerivative(movingRegressor, 3.9999999999998215)
  })

  test('Edge_02: Correct movingRegressor behaviour when confronted with a vertical line (stuck in time)', () => {
    const flankLength = 4
    const movingRegressor = createMovingRegressor(flankLength)

    movingRegressor.push(0, flywheelPosition(0)) // Datapoint 0
    movingRegressor.push(0.234341433963188, flywheelPosition(1)) // Datapoint 1
    movingRegressor.push(0.430803114057485, flywheelPosition(2)) // Datapoint 2
    movingRegressor.push(0.603370302455080, flywheelPosition(3)) // Datapoint 3
    testFirstDerivative(movingRegressor, 3.9999999999999933)
    testSecondDerivative(movingRegressor, 4.000000000000056)

    // Inject a straight upgoing line
    movingRegressor.push(0.603370302455080, flywheelPosition(3)) // Datapoint 4
    testFirstDerivative(movingRegressor, 4.937365735852762)
    testSecondDerivative(movingRegressor, 4.000000000000029)
    movingRegressor.push(0.603370302455080, flywheelPosition(4)) // Datapoint 5
    testFirstDerivative(movingRegressor, 5.723212456229955)
    testSecondDerivative(movingRegressor, 4.000000000000008)
    movingRegressor.push(0.603370302455080, flywheelPosition(5)) // Datapoint 6
    testFirstDerivative(movingRegressor, 6.413481209820327)
    testSecondDerivative(movingRegressor, 3.999999999999984)
    movingRegressor.push(0.603370302455080, flywheelPosition(6)) // Datapoint 7
    testFirstDerivative(movingRegressor, 6.41348120982032)
    testSecondDerivative(movingRegressor, 3.9999999999999445)
    movingRegressor.push(0.603370302455080, flywheelPosition(7)) // Datapoint 8
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.603370302455080, flywheelPosition(8)) // Datapoint 9
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.603370302455080, flywheelPosition(9)) // Datapoint 10
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)

    // And recovery again
    movingRegressor.push(0.759089282098323, flywheelPosition(10)) // Datapoint 4
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.902102488824273, flywheelPosition(11)) // Datapoint 5
    testFirstDerivative(movingRegressor, 11.528677190013418)
    testSecondDerivative(movingRegressor, -18.51153198736937)
    movingRegressor.push(1.035090330572530, flywheelPosition(12)) // Datapoint 6
    testFirstDerivative(movingRegressor, 8.57020640910368)
    testSecondDerivative(movingRegressor, -5.4915597563871765)
    movingRegressor.push(1.159905421352540, flywheelPosition(13)) // Datapoint 7
    testFirstDerivative(movingRegressor, 7.6229241088191575)
    testSecondDerivative(movingRegressor, -4.202976408325306)
    movingRegressor.push(1.27789161392424, flywheelPosition(14)) // Datapoint 8
    testFirstDerivative(movingRegressor, 7.319472390865196)
    testSecondDerivative(movingRegressor, -0.04071163840696355)
    movingRegressor.push(1.39006045538281, flywheelPosition(15)) // Datapoint 9
    testFirstDerivative(movingRegressor, 8.140361322290142)
    testSecondDerivative(movingRegressor, 4.000000000000342)
    movingRegressor.push(1.4971959786895, flywheelPosition(16)) // Datapoint 10
    testFirstDerivative(movingRegressor, 8.6396216854104)
    testSecondDerivative(movingRegressor, 3.9999999999996607)
    movingRegressor.push(1.59992048562668, flywheelPosition(17)) // Datapoint 11
    testFirstDerivative(movingRegressor, 9.111566455696927)
    testSecondDerivative(movingRegressor, 3.9999999999997233)
    movingRegressor.push(1.69873772478535, flywheelPosition(18)) // Datapoint 12
    testFirstDerivative(movingRegressor, 9.56024182153107)
    testSecondDerivative(movingRegressor, 3.9999999999997535)
  })

  test('Edge_03: Correct movingRegressor behaviour when confronted with being stuck in time and position', () => {
    const flankLength = 4
    const movingRegressor = createMovingRegressor(flankLength)

    movingRegressor.push(0, flywheelPosition(0)) // Datapoint 0
    movingRegressor.push(0.234341433963188, flywheelPosition(1)) // Datapoint 1
    movingRegressor.push(0.430803114057485, flywheelPosition(2)) // Datapoint 2
    movingRegressor.push(0.603370302455080, flywheelPosition(3)) // Datapoint 3
    testFirstDerivative(movingRegressor, 3.9999999999999933)
    testSecondDerivative(movingRegressor, 4.000000000000056)

    // Inject a repeating time and position
    movingRegressor.push(0.603370302455080, flywheelPosition(3)) // Datapoint 4
    testFirstDerivative(movingRegressor, 4.937365735852762)
    testSecondDerivative(movingRegressor, 4.000000000000029)
    movingRegressor.push(0.603370302455080, flywheelPosition(3)) // Datapoint 5
    testFirstDerivative(movingRegressor, 5.723212456229955)
    testSecondDerivative(movingRegressor, 4.000000000000008)
    movingRegressor.push(0.603370302455080, flywheelPosition(3)) // Datapoint 6
    testFirstDerivative(movingRegressor, 6.413481209820327)
    testSecondDerivative(movingRegressor, 3.999999999999984)
    movingRegressor.push(0.603370302455080, flywheelPosition(3)) // Datapoint 7
    testFirstDerivative(movingRegressor, 6.41348120982032)
    testSecondDerivative(movingRegressor, 3.9999999999999445)
    movingRegressor.push(0.603370302455080, flywheelPosition(3)) // Datapoint 8
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.603370302455080, flywheelPosition(3)) // Datapoint 9
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.603370302455080, flywheelPosition(3)) // Datapoint 10
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)

    // And recovery again
    movingRegressor.push(0.759089282098323, flywheelPosition(4)) // Datapoint 4
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.902102488824273, flywheelPosition(5)) // Datapoint 5
    testFirstDerivative(movingRegressor, 6.413481209820328)
    testSecondDerivative(movingRegressor, 3.9999999999999076)
    movingRegressor.push(1.035090330572530, flywheelPosition(6)) // Datapoint 6
    testFirstDerivative(movingRegressor, 6.41348120982041)
    testSecondDerivative(movingRegressor, 3.9999999999993614)
    movingRegressor.push(1.159905421352540, flywheelPosition(7)) // Datapoint 7
    testFirstDerivative(movingRegressor, 7.036357128393231)
    testSecondDerivative(movingRegressor, 3.9999999999997433)
    movingRegressor.push(1.27789161392424, flywheelPosition(8)) // Datapoint 8
    testFirstDerivative(movingRegressor, 7.608409955296947)
    testSecondDerivative(movingRegressor, 4.000000000000299)
    movingRegressor.push(1.39006045538281, flywheelPosition(9)) // Datapoint 9
    testFirstDerivative(movingRegressor, 8.140361322290136)
    testSecondDerivative(movingRegressor, 4.0000000000003455)
    movingRegressor.push(1.4971959786895, flywheelPosition(10)) // Datapoint 10
    testFirstDerivative(movingRegressor, 8.6396216854104)
    testSecondDerivative(movingRegressor, 3.9999999999996865)
    movingRegressor.push(1.59992048562668, flywheelPosition(11)) // Datapoint 11
    testFirstDerivative(movingRegressor, 9.111566455696943)
    testSecondDerivative(movingRegressor, 3.999999999999709)
  })
})

describe('Test of the Moving Regressor object after a reset', () => {
  test('Correct movingRegressor behaviour after a reset', () => {
    const flankLength = 4
    const movingRegressor = createMovingRegressor(flankLength)

    movingRegressor.push(0, flywheelPosition(0)) // Datapoint 0
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.234341433963188, flywheelPosition(1)) // Datapoint 1
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.430803114057485, flywheelPosition(2)) // Datapoint 2
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.603370302455080, flywheelPosition(3)) // Datapoint 3
    testFirstDerivative(movingRegressor, 3.9999999999999933)
    testSecondDerivative(movingRegressor, 4.000000000000056)

    movingRegressor.reset()

    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0, flywheelPosition(0)) // Datapoint 0
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.234341433963188, flywheelPosition(1)) // Datapoint 1
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.430803114057485, flywheelPosition(2)) // Datapoint 2
    testFirstDerivative(movingRegressor, undefined)
    testSecondDerivative(movingRegressor, undefined)
    movingRegressor.push(0.603370302455080, flywheelPosition(3)) // Datapoint 3
    testFirstDerivative(movingRegressor, 3.9999999999999933)
    testSecondDerivative(movingRegressor, 4.000000000000056)
  })

  // After the reset, the flank is only full again after 4 new datapoints, so a slot or a fit left from before the reset would show up in the results
  test('Reset of a full flank with weights, against a fresh regressor with the datapoints pushed after the reset', () => {
    const flankLength = 4
    const movingRegressor = createMovingRegressor(flankLength)
    movingRegressor.push(0, 1, 1)
    movingRegressor.push(1, 3.5, 2)
    movingRegressor.push(2, 9, 0.5)
    movingRegressor.push(3, 15, 1)
    movingRegressor.push(4, 24, 2)
    movingRegressor.push(5, 37, 1)
    assert.isDefined(movingRegressor.firstDerivative(0), 'Expected a first derivative before the reset')
    movingRegressor.reset()
    testGetX(movingRegressor, 0, undefined)
    movingRegressor.push(10, 2, 2)
    movingRegressor.push(11, 5, 1)
    movingRegressor.push(12, 7, 0.5)
    testFirstDerivativeAtPosition(movingRegressor, 0, undefined)
    testCoefficientA(movingRegressor, 0, undefined)
    movingRegressor.push(13, 12, 1)
    movingRegressor.push(14, 16, 2)
    const freshRegressor = createMovingRegressor(flankLength)
    freshRegressor.push(10, 2, 2)
    freshRegressor.push(11, 5, 1)
    freshRegressor.push(12, 7, 0.5)
    freshRegressor.push(13, 12, 1)
    freshRegressor.push(14, 16, 2)
    testSameResults(movingRegressor, freshRegressor, flankLength)
  })
})

/**
 * These compare the regressor after every push with a reference that recalculates everything from the datapoints in the flank (see
 * referencePush): a fresh TSQuadraticSeries fits the flank, every datapoint in it gets the coefficients with the weight goodness of fit * local
 * goodness of fit * Gaussian weight, and each datapoint's results are the weighted averages of what it collected while it was in the flank.
 * The reference uses the same operations in the same order, so every result can be compared exactly. The sequences are seeded, so a failure
 * reproduces
 */
describe('Test behaviour of the Moving Regressor object against a reference that recalculates each flank', () => {
  // A flank of 3 datapoints holds a single triple, so a datapoint without weight leaves the flank without a fit until it is pushed out
  test('Reference_01: Flank of 3 datapoints over 300 datapoints around y = 0.5x^2 + x, with weights including 0', () => {
    const flankLength = 3
    const movingRegressor = createMovingRegressor(flankLength)
    const points: ReferencePoint[] = []
    const slots: ReferenceSlot[] = []
    const random = createSeededRandom(1)
    const weights = [0, 0.5, 1, 2]
    let x = 0
    let step = 0
    while (step < 300) {
      x += 0.05 + (random.next() * 0.1)
      const point = { x, y: (0.5 * x * x) + x + ((random.next() - 0.5) * 0.05), weight: weights[Math.floor(random.next() * weights.length)] }
      movingRegressor.push(point.x, point.y, point.weight)
      referencePush(points, slots, point, flankLength)
      testAgainstReference(movingRegressor, points, slots, flankLength, step)
      step++
    }
  }, 60000) // Timeout in ms

  // The flank of 12 datapoints is the one the Flywheel uses, on impulses at every π/3 radians with a varying time between them
  test('Reference_02: Flank of 12 datapoints over 300 impulses of an accelerating and decelerating flywheel, with weights', () => {
    const flankLength = 12
    const movingRegressor = createMovingRegressor(flankLength)
    const points: ReferencePoint[] = []
    const slots: ReferenceSlot[] = []
    const random = createSeededRandom(2)
    const weights = [0.5, 1, 2]
    let time = 0
    let step = 0
    while (step < 300) {
      time += 0.02 + (0.005 * Math.sin(step / 10)) + ((random.next() - 0.5) * 0.001)
      const point = { x: time, y: (step * Math.PI) / 3, weight: weights[Math.floor(random.next() * weights.length)] }
      movingRegressor.push(point.x, point.y, point.weight)
      referencePush(points, slots, point, flankLength)
      testAgainstReference(movingRegressor, points, slots, flankLength, step)
      step++
    }
  }, 60000) // Timeout in ms

  test('Reference_03: Flank of 7 datapoints over 300 datapoints around y = 0.5x^2 + x, with weights including 0 and a reset halfway', () => {
    const flankLength = 7
    const movingRegressor = createMovingRegressor(flankLength)
    const points: ReferencePoint[] = []
    const slots: ReferenceSlot[] = []
    const random = createSeededRandom(3)
    const weights = [0, 0.5, 1, 2]
    let x = 0
    let step = 0
    while (step < 300) {
      if (step === 150) {
        movingRegressor.reset()
        points.length = 0
        slots.length = 0
      }
      x += 0.05 + (random.next() * 0.1)
      const point = { x, y: (0.5 * x * x) + x + ((random.next() - 0.5) * 0.05), weight: weights[Math.floor(random.next() * weights.length)] }
      movingRegressor.push(point.x, point.y, point.weight)
      referencePush(points, slots, point, flankLength)
      testAgainstReference(movingRegressor, points, slots, flankLength, step)
      step++
    }
  }, 60000) // Timeout in ms
})

function simulateFirstDerivativeOfFirstXIntegralOfCurve (regressor: MovingRegressor, start: Readonly<number>, end: Readonly<number>, stepsize: Readonly<number>, primaryCurve: Readonly<curveSimulator>, noiseFunction: Readonly<fuzzingFunction>, curve: CurveMetrics) {
  let i = start
  let prevResult = primaryCurve.projectX((i - 1) * stepsize).firstIntegral
  while (i <= end) {
    const xPos = i * stepsize
    const result = primaryCurve.projectX(xPos).firstIntegral
    if (result.y !== null && !isNaN(result.y)) {
      const noisyResult = noiseFunction.X(i, prevResult, result)
      regressor.push(noisyResult.x, noisyResult.y)
      prevResult = noisyResult
      curve.push(regressor.firstDerivative(0))
    }
    i++
  }
}

function simulateFirstDerivativeOfSecondXIntegralOfCurve (regressor: MovingRegressor, start: Readonly<number>, end: Readonly<number>, stepsize: Readonly<number>, primaryCurve: Readonly<curveSimulator>, noiseFunction: Readonly<fuzzingFunction>, curve: CurveMetrics) {
  let i = start
  let prevResult = primaryCurve.projectX((i - 1) * stepsize).secondIntegral
  while (i <= end) {
    const xPos = i * stepsize
    const result = primaryCurve.projectX(xPos).secondIntegral
    if (result.y !== null && !isNaN(result.y)) {
      const noisyResult = noiseFunction.X(i, prevResult, result)
      regressor.push(noisyResult.x, noisyResult.y)
      prevResult = noisyResult
      curve.push(regressor.firstDerivative(0))
    }
    i++
  }
}

function simulateSecondDerivativeOfSecondXIntegralOfCurve (regressor: MovingRegressor, start: Readonly<number>, end: Readonly<number>, stepsize: Readonly<number>, primaryCurve: Readonly<curveSimulator>, noiseFunction: Readonly<fuzzingFunction>, curve: CurveMetrics) {
  let i = start
  let prevResult = primaryCurve.projectX((i - 1) * stepsize).secondIntegral
  while (i <= end) {
    const xPos = i * stepsize
    const result = primaryCurve.projectX(xPos).secondIntegral
    if (result.y !== null && !isNaN(result.y)) {
      const noisyResult = noiseFunction.X(i, prevResult, result)
      regressor.push(noisyResult.x, noisyResult.y)
      prevResult = noisyResult
      curve.push(regressor.secondDerivative(0))
    }
    i++
  }
}

function simulateFirstDerivativeOfImpulseStream (regressor: MovingRegressor, stream: Readonly<impulseStream>, phaseStart: Readonly<number>, phaseEnd: Readonly<number>, curve: CurveMetrics) {
  let time = 0
  let i = 0
  while (i < stream.currentDt.length) {
    // The time is rebuilt from currentDt like the Flywheel does, so the timing noise enters the fit
    time += stream.currentDt[i]
    regressor.push(time, stream.angularPosition[i])
    // The regressor reports the datapoint at the start of the flank of 12, which is 11 impulses behind the last one pushed
    if (i >= 11 && stream.time[i - 11] > phaseStart && stream.time[i - 11] <= phaseEnd) {
      curve.push(regressor.firstDerivative(0))
    }
    i++
  }
}

function simulateSecondDerivativeOfImpulseStream (regressor: MovingRegressor, stream: Readonly<impulseStream>, phaseStart: Readonly<number>, phaseEnd: Readonly<number>, curve: CurveMetrics) {
  let time = 0
  let i = 0
  while (i < stream.currentDt.length) {
    // The time is rebuilt from currentDt like the Flywheel does, so the timing noise enters the fit
    time += stream.currentDt[i]
    regressor.push(time, stream.angularPosition[i])
    // The regressor reports the datapoint at the start of the flank of 12, which is 11 impulses behind the last one pushed
    if (i >= 11 && stream.time[i - 11] > phaseStart && stream.time[i - 11] <= phaseEnd) {
      curve.push(regressor.secondDerivative(0))
    }
    i++
  }
}

interface ReferencePoint {
  readonly x: number
  readonly y: number
  readonly weight: number
}

interface ReferenceSlot {
  readonly coefficientsA: number[]
  readonly coefficientsB: number[]
  readonly coefficientsC: number[]
  readonly weights: number[]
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
 * @description Adds the datapoint to the flank and its slot, fits the whole flank again with a fresh TSQuadraticSeries, and gives every
 * datapoint in the flank the coefficients with the weight goodness of fit * local goodness of fit * Gaussian weight. The Gaussian weight is
 * calculated here from its definition in Gaussian.ts, over the flank from its first to its last x
 */
function referencePush (points: ReferencePoint[], slots: ReferenceSlot[], point: Readonly<ReferencePoint>, flankLength: number): void {
  points.push(point)
  slots.push({ coefficientsA: [], coefficientsB: [], coefficientsC: [], weights: [] })
  if (points.length > flankLength) {
    points.shift()
    slots.shift()
  }
  const fit = createTSQuadraticSeries(flankLength)
  let index = 0
  while (index < points.length) {
    fit.push(points[index].x, points[index].y, points[index].weight)
    index++
  }
  if (!fit.reliable()) { return }
  const coefficientA = fit.coefficientA() as number
  const coefficientB = fit.coefficientB() as number
  const coefficientC = fit.coefficientC() as number
  const goodnessOfFit = fit.goodnessOfFit() as number
  const halfLength = (points[points.length - 1].x - points[0].x) / 2
  const middle = halfLength + points[0].x
  index = 0
  while (index < points.length) {
    const gaussianWeight = Math.exp(-0.5 * Math.pow(Math.abs((middle - points[index].x) / halfLength), 2))
    slots[index].coefficientsA.push(coefficientA)
    slots[index].coefficientsB.push(coefficientB)
    slots[index].coefficientsC.push(coefficientC)
    slots[index].weights.push(goodnessOfFit * (fit.localGoodnessOfFit(index) as number) * gaussianWeight)
    index++
  }
}

/**
 * @description The weighted average as WeighedSeries.ts calculates it, undefined when it isn't reliable
 */
function referenceWeightedAverage (values: Readonly<number[]>, weights: Readonly<number[]>): number | undefined {
  let weightedSum = 0
  let weightSum = 0
  let index = 0
  while (index < values.length) {
    weightedSum += values[index] * weights[index]
    weightSum += weights[index]
    index++
  }
  if (!(values.length > 0 && weightSum > 0)) { return undefined }
  return weightedSum / weightSum
}

/**
 * @description Compares projectX just beside the datapoint and projectY at its y with the reference coefficients, which are undefined when the
 * flank isn't full or the position doesn't exist
 */
function testProjectionsAgainstReference (regressor: Readonly<MovingRegressor>, position: number, coefficients: Readonly<Array<number | undefined>>, point: Readonly<ReferencePoint | undefined>, step: number): void {
  const xValue = (point !== undefined ? point.x + 0.001 : 1)
  const yValue = (point !== undefined ? point.y : 1)
  const isDefined = coefficients[0] !== undefined && coefficients[1] !== undefined && coefficients[2] !== undefined
  const a = coefficients[0] as number
  const b = coefficients[1] as number
  const c = coefficients[2] as number
  const projection = (isDefined ? (a * Math.pow(xValue, 2)) + (b * xValue) + c : undefined)
  const roots = (isDefined ? referenceRoots(a, b, c, yValue) : undefined)
  assert.strictEqual(regressor.projectX(position, xValue), projection, `Step ${step}: projectX(${position}, ${xValue}) should be ${projection}, encountered ${regressor.projectX(position, xValue)}`)
  assert.deepStrictEqual(regressor.projectY(position, yValue), roots, `Step ${step}: projectY(${position}, ${yValue}) should be [${roots}], encountered [${regressor.projectY(position, yValue)}]`)
}

/**
 * @description The x values where a x^2 + b x + c = y, by the quadratic formula, and by y = b x + c when a = 0. A horizontal line has none
 */
function referenceRoots (a: number, b: number, c: number, y: number): number[] | undefined {
  if (a === 0 && b === 0) { return undefined }
  if (a === 0) { return [(y - c) / b] }
  const discriminant = Math.pow(b, 2) - (4 * a * (c - y))
  if (discriminant > 0) { return [(-b + Math.sqrt(discriminant)) / (2 * a), (-b - Math.sqrt(discriminant)) / (2 * a)] }
  if (discriminant === 0) { return [-b / (2 * a)] }
  return []
}

/**
 * @description Compares every position of the regressor, and the position just beyond the flank, with the reference. The coefficients,
 * derivatives and projections only exist when the flank is full. projectY is compared at the datapoint's own y, where the roots follow from the
 * quadratic formula
 */
function testAgainstReference (regressor: Readonly<MovingRegressor>, points: Readonly<ReferencePoint[]>, slots: Readonly<ReferenceSlot[]>, flankLength: number, step: number): void {
  const isFull = points.length === flankLength
  let position = 0
  while (position <= points.length) {
    const isInFlank = position < points.length
    const expectedX = (isInFlank ? points[position].x : undefined)
    const expectedY = (isInFlank ? points[position].y : undefined)
    const coefficientA = (isFull && isInFlank ? referenceWeightedAverage(slots[position].coefficientsA, slots[position].weights) : undefined)
    const coefficientB = (isFull && isInFlank ? referenceWeightedAverage(slots[position].coefficientsB, slots[position].weights) : undefined)
    const coefficientC = (isFull && isInFlank ? referenceWeightedAverage(slots[position].coefficientsC, slots[position].weights) : undefined)
    const firstDerivative = (coefficientA !== undefined && coefficientB !== undefined ? (coefficientA * 2 * (expectedX as number)) + coefficientB : undefined)
    const secondDerivative = (coefficientA !== undefined ? coefficientA * 2 : undefined)
    assert.strictEqual(regressor.X.get(position), expectedX, `Step ${step}: X.get(${position}) should be ${expectedX}, encountered ${regressor.X.get(position)}`)
    assert.strictEqual(regressor.Y.get(position), expectedY, `Step ${step}: Y.get(${position}) should be ${expectedY}, encountered ${regressor.Y.get(position)}`)
    assert.strictEqual(regressor.coefficientA(position), coefficientA, `Step ${step}: coefficientA(${position}) should be ${coefficientA}, encountered ${regressor.coefficientA(position)}`)
    assert.strictEqual(regressor.coefficientB(position), coefficientB, `Step ${step}: coefficientB(${position}) should be ${coefficientB}, encountered ${regressor.coefficientB(position)}`)
    assert.strictEqual(regressor.coefficientC(position), coefficientC, `Step ${step}: coefficientC(${position}) should be ${coefficientC}, encountered ${regressor.coefficientC(position)}`)
    assert.strictEqual(regressor.firstDerivative(position), firstDerivative, `Step ${step}: firstDerivative(${position}) should be ${firstDerivative}, encountered ${regressor.firstDerivative(position)}`)
    assert.strictEqual(regressor.secondDerivative(position), secondDerivative, `Step ${step}: secondDerivative(${position}) should be ${secondDerivative}, encountered ${regressor.secondDerivative(position)}`)
    testProjectionsAgainstReference(regressor, position, [coefficientA, coefficientB, coefficientC], points[position], step)
    position++
  }
}

/**
 * @description Compares the results at every position of the regressor, and at the position just beyond the flank, with another regressor
 */
function testSameResults (regressor: Readonly<MovingRegressor>, expectedRegressor: Readonly<MovingRegressor>, flankLength: Readonly<number>) {
  let position = 0
  while (position <= flankLength) {
    testGetX(regressor, position, expectedRegressor.X.get(position))
    testCoefficientA(regressor, position, expectedRegressor.coefficientA(position))
    testCoefficientB(regressor, position, expectedRegressor.coefficientB(position))
    testCoefficientC(regressor, position, expectedRegressor.coefficientC(position))
    testFirstDerivativeAtPosition(regressor, position, expectedRegressor.firstDerivative(position))
    testSecondDerivativeAtPosition(regressor, position, expectedRegressor.secondDerivative(position))
    testXProjection(regressor, position, 2.5, expectedRegressor.projectX(position, 2.5))
    testYProjection(regressor, position, 20, expectedRegressor.projectY(position, 20))
    position++
  }
}

function testGetX (regressor: Readonly<MovingRegressor>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(regressor.X.get(position), expectedValue, `Expected X.get(${position}) to be ${expectedValue}, encountered ${regressor.X.get(position)}`)
}

function testGetY (regressor: Readonly<MovingRegressor>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(regressor.Y.get(position), expectedValue, `Expected Y.get(${position}) to be ${expectedValue}, encountered ${regressor.Y.get(position)}`)
}

function testCoefficientA (regressor: Readonly<MovingRegressor>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(regressor.coefficientA(position), expectedValue, `Expected coefficientA(${position}) to be ${expectedValue}, encountered ${regressor.coefficientA(position)}`)
}

function testCoefficientB (regressor: Readonly<MovingRegressor>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(regressor.coefficientB(position), expectedValue, `Expected coefficientB(${position}) to be ${expectedValue}, encountered ${regressor.coefficientB(position)}`)
}

function testCoefficientC (regressor: Readonly<MovingRegressor>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(regressor.coefficientC(position), expectedValue, `Expected coefficientC(${position}) to be ${expectedValue}, encountered ${regressor.coefficientC(position)}`)
}

function testFirstDerivativeAtPosition (regressor: Readonly<MovingRegressor>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(regressor.firstDerivative(position), expectedValue, `Expected firstDerivative(${position}) to be ${expectedValue}, encountered ${regressor.firstDerivative(position)}`)
}

function testSecondDerivativeAtPosition (regressor: Readonly<MovingRegressor>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(regressor.secondDerivative(position), expectedValue, `Expected secondDerivative(${position}) to be ${expectedValue}, encountered ${regressor.secondDerivative(position)}`)
}

function testXProjection (regressor: Readonly<MovingRegressor>, position: Readonly<number>, xValue: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(regressor.projectX(position, xValue), expectedValue, `Expected projectX(${position}, ${xValue}) to be ${expectedValue}, encountered ${regressor.projectX(position, xValue)}`)
}

function testYProjection (regressor: Readonly<MovingRegressor>, position: Readonly<number>, yValue: Readonly<number>, expectedValue: Readonly<number[] | undefined>) {
  assert.deepStrictEqual(regressor.projectY(position, yValue), expectedValue, `Expected projectY(${position}, ${yValue}) to be [${expectedValue}], encountered [${regressor.projectY(position, yValue)}]`)
}

function testFirstDerivative (regressor: Readonly<MovingRegressor>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(regressor.firstDerivative(0), expectedValue, `First derivative should be ${expectedValue} Radians/sec at ${regressor.X.get(0)} sec, is ${regressor.firstDerivative(0)}`)
}

function testSecondDerivative (regressor: Readonly<MovingRegressor>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(regressor.secondDerivative(0), expectedValue, `Second derivative should be ${expectedValue} Radians/sec^2 at ${regressor.X.get(0)} sec, is ${regressor.secondDerivative(0)}`)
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
