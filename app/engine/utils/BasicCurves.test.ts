'use strict'
/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file This file contains tests the collection of artificial curves that are used for testing purposses, the impulse streams built from them and the
 * noise functions that disturb those streams
 *
 * Test coverage:
 *  - Statement coverage: 93.2%
 *  - Branch coverge: 90.55%
 *  - Function coverage: 100%
 *  - Line coverage: 94.86%
 */
import { describe, test, expect } from 'vitest'
import { alps, artificialStroke, camel, cleanSimulatorDrive, cleanSimulatorDwell, cleanSimulatorRecovery, createImpulseStream, createStrokeChain, dromedaryLeft, dromedaryRight, fuzzing, parabola, pyramid } from './BasicCurves.ts'
import type { curveChain, curveFunctionResult, curveSimulator } from './BasicCurves.ts'

interface chainPhase {
  readonly curve: curveSimulator
  readonly duration: number
  readonly grid: number[]
}

const driveDuration = 63 / 86
// 400 steps put a grid point on every piece boundary of the drive curves
const driveSteps = 400
const recoveryDuration = cleanSimulatorRecovery.duration
const recoverySteps = 440
const dwellSteps = 3000
const driveCurveNames = ['parabola', 'pyramid', 'camel', 'dromedaryLeft', 'dromedaryRight', 'alps', 'artificialStroke', 'cleanSimulatorDrive']
const driveCurves = [parabola, pyramid, camel, dromedaryLeft, dromedaryRight, alps, artificialStroke, cleanSimulatorDrive]
// Step sizes for the central differences along a chain. At the kinks of the plain curve the central differences are off by chainDelta / 4
// (first derivative) or chainPositionDelta / 6 (second derivative) times the change in slope, which sets the tolerances of the chain tests
const chainJoinDelta = 1e-10
const chainDelta = 1e-7
const chainPositionDelta = 5e-5
const driveGrid = uniformGrid(driveDuration, driveSteps)
const recoveryGrid = uniformGrid(recoveryDuration, recoverySteps)
const dwellGrid = uniformGrid(cleanSimulatorDwell.duration, dwellSteps)
const recoveryPhase: chainPhase = { curve: cleanSimulatorRecovery, duration: recoveryDuration, grid: recoveryGrid }
const dwellPhase: chainPhase = { curve: cleanSimulatorDwell, duration: cleanSimulatorDwell.duration, grid: dwellGrid }

/**
 * @description Roundtrip test of the parabola function
 */
describe('parabola – round-trip tests', () => {
  test('parabola_01: parabola firstIntegral round-trip', () => {
    const curve = parabola
    for (let step = 0; step <= driveSteps; step++) {
      checkFirstIntegral('parabola', curve, driveDuration * step / driveSteps)
    }
  })

  test('parabola_02: parabola secondIntegral round-trip', () => {
    const curve = parabola
    for (let step = 0; step <= driveSteps; step++) {
      checkSecondIntegral('parabola', curve, driveDuration * step / driveSteps)
    }
  })
})

/**
 * @description Roundtrip test of the pyramid function
 */
describe('pyramid – round-trip tests', () => {
  test('pyramid_01: pyramid firstIntegral round-trip', () => {
    const curve = pyramid
    for (let step = 0; step <= driveSteps; step++) {
      checkFirstIntegral('pyramid', curve, driveDuration * step / driveSteps)
    }
  })

  test('pyramid_02: pyramid secondIntegral round-trip', () => {
    const curve = pyramid
    for (let step = 0; step <= driveSteps; step++) {
      checkSecondIntegral('pyramid', curve, driveDuration * step / driveSteps)
    }
  })
})

/**
 * @description Roundtrip test of the camel function
 */
describe('camel – round-trip tests', () => {
  test('camel_01: camel firstIntegral round-trip', () => {
    const curve = camel
    for (let step = 0; step <= driveSteps; step++) {
      checkFirstIntegral('camel', curve, driveDuration * step / driveSteps)
    }
  })

  test('camel_02: camel secondIntegral round-trip', () => {
    const curve = camel
    for (let step = 0; step <= driveSteps; step++) {
      checkSecondIntegral('camel', curve, driveDuration * step / driveSteps)
    }
  })
})

/**
 * @description Roundtrip test of the dromedaryLeft function
 */
describe('dromedaryLeft – round-trip tests', () => {
  test('dromedaryLeft_01: dromedaryLeft firstIntegral round-trip', () => {
    const curve = dromedaryLeft
    for (let step = 0; step <= driveSteps; step++) {
      checkFirstIntegral('dromedaryLeft', curve, driveDuration * step / driveSteps)
    }
  })

  test('dromedaryLeft_02: dromedaryLeft secondIntegral round-trip', () => {
    const curve = dromedaryLeft
    for (let step = 0; step <= driveSteps; step++) {
      checkSecondIntegral('dromedaryLeft', curve, driveDuration * step / driveSteps)
    }
  })
})

/**
 * @description Roundtrip test of the dromedaryRight function
 */
describe('dromedaryRight – round-trip tests', () => {
  test('dromedaryRight_01: dromedaryRight firstIntegral round-trip', () => {
    const curve = dromedaryRight
    for (let step = 0; step <= driveSteps; step++) {
      checkFirstIntegral('dromedaryRight', curve, driveDuration * step / driveSteps)
    }
  })

  test('dromedaryRight_02: dromedaryRight secondIntegral round-trip', () => {
    const curve = dromedaryRight
    for (let step = 0; step <= driveSteps; step++) {
      checkSecondIntegral('dromedaryRight', curve, driveDuration * step / driveSteps)
    }
  })
})

/**
 * @description Roundtrip test of the alps function
 */
describe('alps – round-trip tests', () => {
  test('alps_01: alps firstIntegral round-trip', () => {
    const curve = alps
    for (let step = 0; step <= driveSteps; step++) {
      checkFirstIntegral('alps', curve, driveDuration * step / driveSteps)
    }
  })

  test('alps_02: alps secondIntegral', () => {
    const curve = alps
    for (let step = 0; step <= driveSteps; step++) {
      checkSecondIntegral('alps', curve, driveDuration * step / driveSteps)
    }
  })
})

/**
 * @description Roundtrip test of the artificialStroke function
 */
describe('artificialStroke – round-trip tests', () => {
  test('artificialStroke_01: artificialStroke firstIntegral round-trip', () => {
    const curve = artificialStroke
    for (let step = 0; step <= driveSteps; step++) {
      checkFirstIntegral('artificialStroke', curve, driveDuration * step / driveSteps)
    }
  })

  test('artificialStroke_02: artificialStroke secondIntegral round-trip', () => {
    const curve = artificialStroke
    for (let step = 0; step <= driveSteps; step++) {
      checkSecondIntegral('artificialStroke', curve, driveDuration * step / driveSteps)
    }
  })
})

/**
 * @description Roundtrip test of the cleanSimulator function
 */
describe('cleanSimulatorDrive – round-trip tests', () => {
  test('cleanSimulatorDrive_01: cleanSimulatorDrive firstIntegral round-trip', () => {
    const curve = cleanSimulatorDrive
    for (let step = 0; step <= driveSteps; step++) {
      checkFirstIntegral('cleanSimulatorDrive', curve, driveDuration * step / driveSteps)
    }
  })

  test('cleanSimulatorDrive_02: cleanSimulatorDrive secondIntegral', () => {
    const curve = cleanSimulatorDrive
    for (let step = 0; step <= driveSteps; step++) {
      checkSecondIntegral('cleanSimulatorDrive', curve, driveDuration * step / driveSteps)
    }
  })
})

/**
 * @description The recovery is a spin-down under air drag alone
 */
describe('cleanSimulatorRecovery – spin-down under air drag', () => {
  test('cleanSimulatorRecovery_01: cleanSimulatorRecovery firstIntegral round-trip', () => {
    const curve = cleanSimulatorRecovery
    for (let step = 0; step <= recoverySteps; step++) {
      checkFirstIntegral('cleanSimulatorRecovery', curve, recoveryDuration * step / recoverySteps)
    }
  })

  test('cleanSimulatorRecovery_02: cleanSimulatorRecovery secondIntegral', () => {
    const curve = cleanSimulatorRecovery
    for (let step = 0; step <= recoverySteps; step++) {
      checkSecondIntegral('cleanSimulatorRecovery', curve, recoveryDuration * step / recoverySteps)
    }
  })

  test('cleanSimulatorRecovery_joins: velocity and acceleration are continuous at both joins with the drive curves', () => {
    const driveStart = cleanSimulatorDrive.projectX(0)
    const driveEnd = cleanSimulatorDrive.projectX(driveDuration)
    const recoveryStart = cleanSimulatorRecovery.projectX(0)
    const recoveryEnd = cleanSimulatorRecovery.projectX(recoveryDuration)
    expect(recoveryStart.plain.y).toBeCloseTo(driveEnd.plain.y, 9)
    expect(recoveryStart.firstIntegral.y).toBeCloseTo(driveEnd.firstIntegral.y, 9)
    expect(recoveryStart.secondIntegral.y).toBeCloseTo(0, 9)
    expect(recoveryEnd.plain.y).toBeCloseTo(driveStart.plain.y, 9)
    expect(recoveryEnd.firstIntegral.y).toBeCloseTo(driveStart.firstIntegral.y, 9)
  })

  test('cleanSimulatorRecovery_dragLaw: without a force on the handle, only air drag decelerates the flywheel', () => {
    for (let index = 0; index < recoveryGrid.length; index++) {
      const point = cleanSimulatorRecovery.projectX(recoveryGrid[index])
      expect(handleTorque(point), `handle torque at ${recoveryGrid[index]}`).toBeCloseTo(0, 12)
    }
  })

  test('cleanSimulatorRecovery_firstIntegral: the first integral is the antiderivative of the plain curve', () => {
    // Simpson's rule is not exact for the spin-down, but on this grid its error is far below the tolerance
    for (let step = 0; step < recoverySteps; step++) {
      const start = cleanSimulatorRecovery.projectX(recoveryDuration * step / recoverySteps)
      const middle = cleanSimulatorRecovery.projectX(recoveryDuration * (step + 0.5) / recoverySteps)
      const end = cleanSimulatorRecovery.projectX(recoveryDuration * (step + 1) / recoverySteps)
      const plainArea = (end.plain.x - start.plain.x) * (start.plain.y + 4 * middle.plain.y + end.plain.y) / 6
      expect(end.firstIntegral.y - start.firstIntegral.y, `firstIntegral at ${start.plain.x}`).toBeCloseTo(plainArea, 9)
    }
  })

  test('cleanSimulatorRecovery_secondIntegral: the second integral is the antiderivative of the first integral', () => {
    for (let step = 0; step < recoverySteps; step++) {
      const start = cleanSimulatorRecovery.projectX(recoveryDuration * step / recoverySteps)
      const middle = cleanSimulatorRecovery.projectX(recoveryDuration * (step + 0.5) / recoverySteps)
      const end = cleanSimulatorRecovery.projectX(recoveryDuration * (step + 1) / recoverySteps)
      const firstIntegralArea = (end.firstIntegral.x - start.firstIntegral.x) * (start.firstIntegral.y + 4 * middle.firstIntegral.y + end.firstIntegral.y) / 6
      expect(end.secondIntegral.y - start.secondIntegral.y, `secondIntegral at ${start.secondIntegral.x}`).toBeCloseTo(firstIntegralArea, 9)
    }
  })

  test('cleanSimulatorRecovery_derivatives: the derivatives match the plain curve', () => {
    const delta = 1e-6
    for (let step = 0; step < recoverySteps; step++) {
      const x = recoveryDuration * (step + 0.5) / recoverySteps
      const before = cleanSimulatorRecovery.projectX(x - delta)
      const current = cleanSimulatorRecovery.projectX(x)
      const after = cleanSimulatorRecovery.projectX(x + delta)
      expect((after.plain.y - before.plain.y) / (2 * delta), `plain at ${x}`).toBeCloseTo(current.firstDerivative.y, 3)
      expect((after.firstDerivative.y - before.firstDerivative.y) / (2 * delta), `firstDerivative at ${x}`).toBeCloseTo(current.secondDerivative.y, 3)
    }
  })
})

/**
 * @description The dwell is the recovery after the last drive, where the flywheel keeps spinning down under air drag, as no catch follows
 */
describe('cleanSimulatorDwell – spin-down after the last drive', () => {
  test('cleanSimulatorDwell_recovery: equal to cleanSimulatorRecovery for the duration of a recovery', () => {
    for (let index = 0; index < recoveryGrid.length; index++) {
      const dwell = cleanSimulatorDwell.projectX(recoveryGrid[index])
      const recovery = cleanSimulatorRecovery.projectX(recoveryGrid[index])
      expect(dwell.plain.y, `plain at ${recoveryGrid[index]}`).toBe(recovery.plain.y)
      expect(dwell.firstIntegral.y, `firstIntegral at ${recoveryGrid[index]}`).toBe(recovery.firstIntegral.y)
      expect(dwell.secondIntegral.y, `secondIntegral at ${recoveryGrid[index]}`).toBe(recovery.secondIntegral.y)
    }
  })

  test('cleanSimulatorDwell_dragLaw: only air drag decelerates the flywheel, so it keeps slowing down without coming to a stop', () => {
    for (let index = 0; index < dwellGrid.length; index++) {
      const point = cleanSimulatorDwell.projectX(dwellGrid[index])
      expect(handleTorque(point), `handle torque at ${dwellGrid[index]}`).toBeCloseTo(0, 12)
      expect(point.firstIntegral.y, `firstIntegral at ${dwellGrid[index]}`).toBeGreaterThan(0)
    }
  })

  test('cleanSimulatorDwell_firstIntegral: the first integral is the antiderivative of the plain curve, and keeps decreasing', () => {
    // Simpson's rule is not exact for the spin-down, but on this grid its error is far below the tolerance
    for (let index = 0; index < dwellGrid.length - 1; index++) {
      const start = cleanSimulatorDwell.projectX(dwellGrid[index])
      const middle = cleanSimulatorDwell.projectX((dwellGrid[index] + dwellGrid[index + 1]) / 2)
      const end = cleanSimulatorDwell.projectX(dwellGrid[index + 1])
      const plainArea = (end.plain.x - start.plain.x) * (start.plain.y + 4 * middle.plain.y + end.plain.y) / 6
      expect(end.firstIntegral.y - start.firstIntegral.y, `firstIntegral at ${start.plain.x}`).toBeCloseTo(plainArea, 9)
      expect(end.firstIntegral.y, `firstIntegral decreases at ${start.plain.x}`).toBeLessThan(start.firstIntegral.y)
    }
  })

  test('cleanSimulatorDwell_secondIntegral: the second integral is the antiderivative of the first integral', () => {
    for (let index = 0; index < dwellGrid.length - 1; index++) {
      const start = cleanSimulatorDwell.projectX(dwellGrid[index])
      const middle = cleanSimulatorDwell.projectX((dwellGrid[index] + dwellGrid[index + 1]) / 2)
      const end = cleanSimulatorDwell.projectX(dwellGrid[index + 1])
      const firstIntegralArea = (end.firstIntegral.x - start.firstIntegral.x) * (start.firstIntegral.y + 4 * middle.firstIntegral.y + end.firstIntegral.y) / 6
      expect(end.secondIntegral.y - start.secondIntegral.y, `secondIntegral at ${start.secondIntegral.x}`).toBeCloseTo(firstIntegralArea, 9)
    }
  })

  test('cleanSimulatorDwell_derivatives: the derivatives match the plain curve', () => {
    const delta = 1e-6
    for (let index = 0; index < dwellGrid.length - 1; index++) {
      const x = (dwellGrid[index] + dwellGrid[index + 1]) / 2
      const before = cleanSimulatorDwell.projectX(x - delta)
      const current = cleanSimulatorDwell.projectX(x)
      const after = cleanSimulatorDwell.projectX(x + delta)
      expect((after.plain.y - before.plain.y) / (2 * delta), `plain at ${x}`).toBeCloseTo(current.firstDerivative.y, 3)
      expect((after.firstDerivative.y - before.firstDerivative.y) / (2 * delta), `firstDerivative at ${x}`).toBeCloseTo(current.secondDerivative.y, 3)
    }
  })

  test('cleanSimulatorDwell_roundTrip: solveY inverts both integrals', () => {
    for (let index = 0; index < dwellGrid.length; index++) {
      const point = cleanSimulatorDwell.projectX(dwellGrid[index])
      expect(cleanSimulatorDwell.solveY(point.firstIntegral.y)?.firstIntegral.x, `firstIntegral round-trip at ${dwellGrid[index]}`).toBeCloseTo(dwellGrid[index], 6)
      expect(cleanSimulatorDwell.solveY(point.secondIntegral.y)?.secondIntegral.x, `secondIntegral round-trip at ${dwellGrid[index]}`).toBeCloseTo(dwellGrid[index], 6)
    }
    const end = cleanSimulatorDwell.projectX(cleanSimulatorDwell.duration)
    expect(cleanSimulatorDwell.solveY(end.secondIntegral.y + 1)?.secondIntegral.x).toBeNull()
  })
})

/**
 * @description createImpulseStream asks a curve for the moment it reaches the position of each impulse. solvePosition answers only that, without the
 * search for the velocity of solveY, which on a chain asks every phase in turn
 */
describe('position solver – solvePosition', () => {
  const curves: curveSimulator[] = driveCurves.concat([cleanSimulatorRecovery, cleanSimulatorDwell])
  const curveNames = driveCurveNames.concat(['cleanSimulatorRecovery', 'cleanSimulatorDwell'])
  const durations = [driveDuration, driveDuration, driveDuration, driveDuration, driveDuration, driveDuration, driveDuration, driveDuration, recoveryDuration, cleanSimulatorDwell.duration]
  const grids = [driveGrid, driveGrid, driveGrid, driveGrid, driveGrid, driveGrid, driveGrid, driveGrid, recoveryGrid, dwellGrid]

  test('solvePosition_roundTrip: solvePosition gives the time solveY gives for the secondIntegral, for every curve', () => {
    for (let index = 0; index < curves.length; index++) {
      for (let step = 0; step < grids[index].length; step++) {
        const position = curves[index].projectX(grids[index][step]).secondIntegral.y
        const time = curves[index].solvePosition(position)
        expect(time, `${curveNames[index]}: solvePosition at ${grids[index][step]}`).toBe(curves[index].solveY(position)?.secondIntegral.x)
        expect(Math.abs((time as number) - grids[index][step]), `${curveNames[index]}: round-trip at ${grids[index][step]}`).toBeLessThanOrEqual(1e-6)
      }
    }
  })

  test('solvePosition_end: the end of every curve is found, a position beyond it has no time', () => {
    for (let index = 0; index < curves.length; index++) {
      const endPosition = curves[index].projectX(durations[index]).secondIntegral.y
      expect(curves[index].solvePosition(endPosition), `${curveNames[index]}: end`).toBeCloseTo(durations[index], 12)
      expect(curves[index].solvePosition(endPosition + 1), `${curveNames[index]}: beyond the end`).toBeNull()
    }
    // A drive accepts the rounding errors of its end within solve(), the spin-downs within a margin on the time, up to which they return the end
    for (let index = 0; index < driveCurves.length; index++) {
      const endPosition = driveCurves[index].projectX(driveDuration).secondIntegral.y
      expect(driveCurves[index].solvePosition(endPosition + 5e-13), `${driveCurveNames[index]}: rounding error at the end`).toBe(driveDuration)
      expect(driveCurves[index].solvePosition(endPosition + 1e-10), `${driveCurveNames[index]}: just beyond the end`).toBeNull()
    }
    expect(cleanSimulatorRecovery.solvePosition(cleanSimulatorRecovery.projectX(recoveryDuration).secondIntegral.y + 1e-10), 'cleanSimulatorRecovery: just beyond the end').toBe(recoveryDuration)
    expect(cleanSimulatorDwell.solvePosition(cleanSimulatorDwell.projectX(cleanSimulatorDwell.duration).secondIntegral.y + 1e-10), 'cleanSimulatorDwell: just beyond the end').toBe(cleanSimulatorDwell.duration)
  })

  test('solvePosition_invalid: a position of 0 is reached at the start, undefined, NaN and negative values have no solution, however small', () => {
    const chain = createStrokeChain(camel, 2)
    const allCurves: curveSimulator[] = curves.concat([chain])
    const allNames = curveNames.concat(['chain of the camel'])
    // -1e-13 lies within the tolerance with which solve() accepts a root at the start of the domain
    const invalidValues = [undefined as unknown as number, NaN, -1, -1e-13]
    for (let index = 0; index < allCurves.length; index++) {
      expect(allCurves[index].solvePosition(0), `${allNames[index]}: solvePosition of 0`).toBe(0)
      for (let value = 0; value < invalidValues.length; value++) {
        expect(allCurves[index].solvePosition(invalidValues[value]), `${allNames[index]}: solvePosition of ${invalidValues[value]}`).toBeNull()
        expect(allCurves[index].solveY(invalidValues[value]), `${allNames[index]}: solveY of ${invalidValues[value]}`).toBeUndefined()
      }
    }
  })

  test('projectX_invalid: projectX of undefined gives NaN at every level', () => {
    const chain = createStrokeChain(camel, 2)
    const allCurves: curveSimulator[] = curves.concat([chain])
    const allNames = curveNames.concat(['chain of the camel'])
    for (let index = 0; index < allCurves.length; index++) {
      const point = allCurves[index].projectX(undefined as unknown as number)
      expect(point.secondDerivative.y, `${allNames[index]}: secondDerivative`).toBeNaN()
      expect(point.firstDerivative.y, `${allNames[index]}: firstDerivative`).toBeNaN()
      expect(point.plain.y, `${allNames[index]}: plain`).toBeNaN()
      expect(point.firstIntegral.y, `${allNames[index]}: firstIntegral`).toBeNaN()
      expect(point.secondIntegral.y, `${allNames[index]}: secondIntegral`).toBeNaN()
    }
  })
})

/**
 * @description The regressor tests compare the derivatives of the regressed integrals with the plain curve, so the analytical integrals must be its exact
 * antiderivatives, also across the piece boundaries. Chaining with cleanSimulatorRecovery requires every drive to start and end like cleanSimulatorDrive
 */
describe('drive curves – chaining properties', () => {
  test('drive_boundaries: start and end conditions match cleanSimulatorDrive', () => {
    const referenceStart = cleanSimulatorDrive.projectX(0)
    const referenceEnd = cleanSimulatorDrive.projectX(driveDuration)
    for (let index = 0; index < driveCurves.length; index++) {
      const start = driveCurves[index].projectX(0)
      const end = driveCurves[index].projectX(driveDuration)
      expect(start.plain.y, driveCurveNames[index]).toBeCloseTo(referenceStart.plain.y, 9)
      expect(start.firstIntegral.y, driveCurveNames[index]).toBeCloseTo(referenceStart.firstIntegral.y, 9)
      expect(start.secondIntegral.y, driveCurveNames[index]).toBeCloseTo(referenceStart.secondIntegral.y, 9)
      expect(end.plain.y, driveCurveNames[index]).toBeCloseTo(referenceEnd.plain.y, 9)
      expect(end.firstIntegral.y, driveCurveNames[index]).toBeCloseTo(referenceEnd.firstIntegral.y, 9)
    }
  })

  test('drive_handleForce: the handle torque is zero at the catch and at the finish, so the drives join the recovery without a step in force', () => {
    for (let index = 0; index < driveCurves.length; index++) {
      expect(driveCurves[index].projectX(0).firstIntegral.y, driveCurveNames[index]).toBeCloseTo(97.5, 9)
      expect(driveCurves[index].projectX(driveDuration).firstIntegral.y, driveCurveNames[index]).toBeCloseTo(971157 / 7396, 9)
      expect(handleTorque(driveCurves[index].projectX(0)), `${driveCurveNames[index]} at the catch`).toBeCloseTo(0, 9)
      expect(handleTorque(driveCurves[index].projectX(driveDuration)), `${driveCurveNames[index]} at the finish`).toBeCloseTo(0, 9)
    }
  })

  test('drive_firstIntegral: the first integral is the antiderivative of the plain curve, also across piece boundaries', () => {
    // All piece boundaries lie on this grid, so Simpson's rule is exact for the quadratic plain on every interval,
    // and a jump or misplaced boundary anywhere in an interval breaks the equality
    for (let index = 0; index < driveCurves.length; index++) {
      for (let step = 0; step < driveSteps; step++) {
        const start = driveCurves[index].projectX(driveDuration * step / driveSteps)
        const middle = driveCurves[index].projectX(driveDuration * (step + 0.5) / driveSteps)
        const end = driveCurves[index].projectX(driveDuration * (step + 1) / driveSteps)
        const plainArea = (end.plain.x - start.plain.x) * (start.plain.y + 4 * middle.plain.y + end.plain.y) / 6
        expect(end.firstIntegral.y - start.firstIntegral.y, `${driveCurveNames[index]} firstIntegral at ${start.plain.x}`).toBeCloseTo(plainArea, 9)
      }
    }
  })

  test('drive_secondIntegral: the second integral is the antiderivative of the first integral, also across piece boundaries', () => {
    // All piece boundaries lie on this grid, so Simpson's rule is exact for the cubic first integral on every interval,
    // and a jump or misplaced boundary anywhere in an interval breaks the equality
    for (let index = 0; index < driveCurves.length; index++) {
      for (let step = 0; step < driveSteps; step++) {
        const start = driveCurves[index].projectX(driveDuration * step / driveSteps)
        const middle = driveCurves[index].projectX(driveDuration * (step + 0.5) / driveSteps)
        const end = driveCurves[index].projectX(driveDuration * (step + 1) / driveSteps)
        const firstIntegralArea = (end.firstIntegral.x - start.firstIntegral.x) * (start.firstIntegral.y + 4 * middle.firstIntegral.y + end.firstIntegral.y) / 6
        expect(end.secondIntegral.y - start.secondIntegral.y, `${driveCurveNames[index]} secondIntegral at ${start.secondIntegral.x}`).toBeCloseTo(firstIntegralArea, 9)
      }
    }
  })

  test('drive_derivatives: the derivatives match the plain curve within each piece', () => {
    // Halfway between the grid points, as the first derivative jumps at the piece boundaries
    const delta = 1e-6
    for (let index = 0; index < driveCurves.length; index++) {
      for (let step = 0; step < driveSteps; step++) {
        const x = driveDuration * (step + 0.5) / driveSteps
        const before = driveCurves[index].projectX(x - delta)
        const current = driveCurves[index].projectX(x)
        const after = driveCurves[index].projectX(x + delta)
        expect((after.plain.y - before.plain.y) / (2 * delta), `${driveCurveNames[index]} plain at ${x}`).toBeCloseTo(current.firstDerivative.y, 3)
        expect((after.firstDerivative.y - before.firstDerivative.y) / (2 * delta), `${driveCurveNames[index]} firstDerivative at ${x}`).toBeCloseTo(current.secondDerivative.y, 3)
      }
    }
  })
})

/**
 * @description The regressor tests are fed chains of drives and recoveries, so every level they derive from (second integral, first integral and plain)
 * must be continuous at the joins, and the derivatives of the integrals must match the lower levels along the whole chain, including at the joins.
 * The expected phase layout is rebuilt here independently of createStrokeChain, so a chain that is laid out differently fails these tests
 */
describe('chains – createStrokeChain, recovery-(drive-recovery)^n', () => {
  const chainPrefixes = ['chain', 'chain6', 'chainToDwell', 'chain6ToDwell']
  const strokeCounts = [1, 6, 1, 6]
  const finalPhases = [recoveryPhase, recoveryPhase, dwellPhase, dwellPhase]
  const finalRecoveries: curveChain[] = [cleanSimulatorRecovery, cleanSimulatorRecovery, cleanSimulatorDwell, cleanSimulatorDwell]

  test('chain_duration: a chain lasts one recovery plus n times a drive and a recovery, the last one being the final recovery', () => {
    for (let configuration = 0; configuration < chainPrefixes.length; configuration++) {
      const phases = strokeChainPhases(camel, strokeCounts[configuration], finalPhases[configuration])
      let expectedDuration = 0
      for (let phase = 0; phase < phases.length; phase++) {
        expectedDuration += phases[phase].duration
      }
      expect(createStrokeChain(camel, strokeCounts[configuration], finalRecoveries[configuration]).duration, chainPrefixes[configuration]).toBeCloseTo(expectedDuration, 12)
    }
  })

  test('chain_end: solvePosition finds the end of the chain, and no time for a position beyond it', () => {
    for (let configuration = 0; configuration < chainPrefixes.length; configuration++) {
      const chain = createStrokeChain(camel, strokeCounts[configuration], finalRecoveries[configuration])
      const endPosition = chain.projectX(chain.duration).secondIntegral.y
      expect(chain.solvePosition(endPosition), `${chainPrefixes[configuration]}: end`).toBeCloseTo(chain.duration, 9)
      expect(chain.solvePosition(endPosition + 1), `${chainPrefixes[configuration]}: beyond the end`).toBeNull()
      expect(chain.solveY(endPosition + 1)?.secondIntegral.x, `${chainPrefixes[configuration]}: solveY beyond the end`).toBeNull()
    }
  })

  test('chain_bisection: on a chain of 50 strokes (101 phases) every join belongs to the phase that ends there, and every position is found in its phase', () => {
    const phases = strokeChainPhases(camel, 50, recoveryPhase)
    const chain = createStrokeChain(camel, 50)
    const joins = chainJoins(phases)
    for (let index = 0; index < joins.length; index++) {
      // The first derivative of the plain curve jumps at a join, so it shows which phase the chain picked
      const phaseEnd = phases[index].curve.projectX(phases[index].duration)
      expect(chain.projectX(joins[index]).firstDerivative.y, `firstDerivative at join ${index + 1}`).toBeCloseTo(phaseEnd.firstDerivative.y, 6)
      expect(chain.solvePosition(chain.projectX(joins[index]).secondIntegral.y), `solvePosition at join ${index + 1}`).toBeCloseTo(joins[index], 9)
      const halfway = joins[index] - (phases[index].duration / 2)
      expect(chain.solvePosition(chain.projectX(halfway).secondIntegral.y), `solvePosition halfway phase ${index + 1}`).toBeCloseTo(halfway, 9)
    }
  })

  for (let configuration = 0; configuration < chainPrefixes.length; configuration++) {
    for (let index = 0; index < driveCurves.length; index++) {
      const chain = createStrokeChain(driveCurves[index], strokeCounts[configuration], finalRecoveries[configuration])
      const phases = strokeChainPhases(driveCurves[index], strokeCounts[configuration], finalPhases[configuration])
      const name = `${chainPrefixes[configuration]}_${driveCurveNames[index]}`

      test(`${name}_plain: plain is continuous at all joins`, () => {
        checkChainPlain(name, chain, phases)
      })

      test(`${name}_firstIntegral: firstIntegral is continuous at all joins, and its first derivative matches plain along the whole chain`, () => {
        checkChainFirstIntegral(name, chain, phases)
      })

      test(`${name}_secondIntegral: secondIntegral is continuous at all joins, and its first and second derivative match firstIntegral and plain along the whole chain`, () => {
        checkChainSecondIntegral(name, chain, phases)
      })

      test(`${name}_roundTrip: solveY inverts the secondIntegral, and returns the earliest occurrence of a firstIntegral value`, () => {
        checkChainRoundTrip(name, chain, phases)
      })
    }
  }
})

/**
 * @description All testers are fed the impulses of a chain, so these must be the impulses a flywheel sensor would produce: equal steps in angular position,
 * at the times the chain reaches them, with the truth of the chain at each impulse and the noise only on the measured timing
 */
describe('impulse streams – createImpulseStream', () => {
  const impulsesPerRevolution = 6
  const angleBetweenImpulses = 2 * Math.PI / impulsesPerRevolution
  const chain = createStrokeChain(camel, 6, cleanSimulatorDwell)

  test('impulseStream_clean: impulses at equal angular steps, carrying the truth of the chain', () => {
    const stream = createImpulseStream(chain, impulsesPerRevolution, fuzzing.noNoise)
    const endPosition = chain.projectX(chain.duration).secondIntegral.y
    expect(stream.angularPosition[stream.angularPosition.length - 1]).toBeLessThanOrEqual(endPosition)
    expect(stream.angularPosition[stream.angularPosition.length - 1] + angleBetweenImpulses).toBeGreaterThan(endPosition)
    let elapsedTime = 0
    for (let index = 0; index < stream.currentDt.length; index++) {
      const truth = chain.projectX(stream.time[index])
      elapsedTime += stream.currentDt[index]
      expect(stream.currentDt[index], `currentDt at impulse ${index}`).toBe(stream.cleanCurrentDt[index])
      expect(stream.currentDt[index], `currentDt at impulse ${index}`).toBeGreaterThan(0)
      expect(stream.angularPosition[index], `position at impulse ${index}`).toBeCloseTo((index + 1) * angleBetweenImpulses, 9)
      expect(truth.secondIntegral.y, `chain position at impulse ${index}`).toBeCloseTo(stream.angularPosition[index], 9)
      expect(elapsedTime, `elapsed time at impulse ${index}`).toBeCloseTo(stream.time[index], 9)
      expect(stream.angularVelocity[index], `velocity at impulse ${index}`).toBe(truth.firstIntegral.y)
      expect(stream.angularAcceleration[index], `acceleration at impulse ${index}`).toBe(truth.plain.y)
    }
  })

  test('impulseStream_noise: the noise only changes currentDt, following the numbering of the fuzzing functions', () => {
    const clean = createImpulseStream(chain, impulsesPerRevolution, fuzzing.noNoise)
    const noisy = createImpulseStream(chain, impulsesPerRevolution, fuzzing.systematicPlusRandomNoise)
    expect(noisy.currentDt.length).toBe(clean.currentDt.length)
    for (let index = 0; index < noisy.currentDt.length; index++) {
      expect(noisy.cleanCurrentDt[index], `clean currentDt at impulse ${index}`).toBe(clean.cleanCurrentDt[index])
      expect(noisy.currentDt[index], `currentDt at impulse ${index}`).toBe(fuzzing.systematicPlusRandomNoise.currentDt(index, clean.cleanCurrentDt[index]))
      expect(noisy.time[index], `time at impulse ${index}`).toBe(clean.time[index])
      expect(noisy.angularVelocity[index], `velocity at impulse ${index}`).toBe(clean.angularVelocity[index])
    }
  })

  test('impulseStream_timing: with systematic noise, the time rebuilt from the noisy currentDt only deviates from the truth as far as the speed changes', () => {
    const noisy = createImpulseStream(chain, impulsesPerRevolution, fuzzing.systematicNoise)
    // The deviations add up to zero over a rotation, but each weighs the currentDt of its own impulse. When currentDt grows steadily within a rotation,
    // the shortened intervals at its end are the longer ones, so the rotation loses 2.5% of the growth of currentDt over it. Summed over the rotations,
    // that is 2.5% of the growth since the start; 10 µs covers currentDt not growing exactly linearly. A deviation beyond that would be drift
    let rebuiltTime = 0
    let index = 0
    while (index < noisy.currentDt.length) {
      rebuiltTime += noisy.currentDt[index]
      if ((index + 1) % impulsesPerRevolution === 0) {
        const allowedDeviation = (0.025 * Math.abs(noisy.cleanCurrentDt[index] - noisy.cleanCurrentDt[0])) + 0.00001
        expect(Math.abs(rebuiltTime - noisy.time[index]), `deviation of the rebuilt time after rotation ${(index + 1) / impulsesPerRevolution}`).toBeLessThanOrEqual(allowedDeviation)
      }
      index++
    }
  })

  test('impulseStream_spinDown: a spin-down on its own gives its impulses, as TSLinearSeries.test.ts feeds them', () => {
    const spinDowns: curveChain[] = [cleanSimulatorRecovery, cleanSimulatorDwell]
    const spinDownNames = ['cleanSimulatorRecovery', 'cleanSimulatorDwell']
    for (let curve = 0; curve < spinDowns.length; curve++) {
      const stream = createImpulseStream(spinDowns[curve], impulsesPerRevolution, fuzzing.noNoise)
      const endPosition = spinDowns[curve].projectX(spinDowns[curve].duration).secondIntegral.y
      expect(stream.angularPosition[stream.angularPosition.length - 1], `${spinDownNames[curve]}: last impulse`).toBeLessThanOrEqual(endPosition)
      expect(stream.angularPosition[stream.angularPosition.length - 1] + angleBetweenImpulses, `${spinDownNames[curve]}: impulse after the last`).toBeGreaterThan(endPosition)
      let elapsedTime = 0
      let index = 0
      while (index < stream.currentDt.length) {
        const truth = spinDowns[curve].projectX(stream.time[index])
        elapsedTime += stream.currentDt[index]
        expect(stream.angularPosition[index], `${spinDownNames[curve]}: position at impulse ${index}`).toBeCloseTo((index + 1) * angleBetweenImpulses, 9)
        expect(truth.secondIntegral.y, `${spinDownNames[curve]}: curve position at impulse ${index}`).toBeCloseTo(stream.angularPosition[index], 9)
        expect(elapsedTime, `${spinDownNames[curve]}: elapsed time at impulse ${index}`).toBeCloseTo(stream.time[index], 9)
        expect(stream.angularVelocity[index], `${spinDownNames[curve]}: velocity at impulse ${index}`).toBe(truth.firstIntegral.y)
        expect(stream.angularAcceleration[index], `${spinDownNames[curve]}: acceleration at impulse ${index}`).toBe(truth.plain.y)
        index++
      }
    }
  })

  test('impulseStream_longChain: on a chain of 200 strokes, as the Totals tests use, every impulse lies at its position', () => {
    const longChain = createStrokeChain(cleanSimulatorDrive, 200)
    const stream = createImpulseStream(longChain, impulsesPerRevolution, fuzzing.noNoise)
    const endPosition = longChain.projectX(longChain.duration).secondIntegral.y
    expect(stream.angularPosition[stream.angularPosition.length - 1]).toBeLessThanOrEqual(endPosition)
    expect(stream.angularPosition[stream.angularPosition.length - 1] + angleBetweenImpulses).toBeGreaterThan(endPosition)
    let index = 0
    while (index < stream.currentDt.length) {
      expect(longChain.projectX(stream.time[index]).secondIntegral.y, `chain position at impulse ${index}`).toBeCloseTo(stream.angularPosition[index], 9)
      expect(stream.currentDt[index], `currentDt at impulse ${index}`).toBeGreaterThan(0)
      index++
    }
  })
})

/**
 * @description The noise stands for errors in the measured timing of single impulses. The testers compare times with the truth, so the noise must not add
 * or remove time over a rotation or over its set of random values. A regression that sees the same random noise twice, or a magnet whose random noise
 * doesn't average out, would turn the random noise into a systematic one, so the random noise must not repeat within a buffer of the engine
 */
describe('fuzzing – noise on the timing of single impulses', () => {
  const currentDt = 0.01
  const randomSetLength = 499
  const magnets = 6

  test('fuzzing_noNoise: every value passes unchanged', () => {
    const previous = { x: 1, y: 2 }
    const input = { x: 1.01, y: 2.03 }
    let index = 0
    while (index < magnets * randomSetLength) {
      expect(fuzzing.noNoise.currentDt(index, currentDt), `currentDt at datapoint ${index}`).toBe(currentDt)
      expect(fuzzing.noNoise.X(index, previous, input), `X at datapoint ${index}`).toEqual(input)
      expect(fuzzing.noNoise.Y(index, previous, input), `Y at datapoint ${index}`).toEqual(input)
      index++
    }
  })

  test('fuzzing_systematicNoise_01: the deviations of the six magnets add up to zero, and repeat every rotation', () => {
    let factorSum = 0
    let magnet = 0
    while (magnet < magnets) {
      factorSum += fuzzing.systematicNoise.currentDt(magnet, 1)
      magnet++
    }
    expect(factorSum, 'sum of the six factors').toBeCloseTo(magnets, 12)
    let index = 0
    while (index < magnets * randomSetLength) {
      expect(fuzzing.systematicNoise.currentDt(index, currentDt), `currentDt at datapoint ${index}`).toBe(fuzzing.systematicNoise.currentDt(index % magnets, currentDt))
      index++
    }
  })

  test('fuzzing_systematicNoise_02: at a constant speed every rotation keeps its duration, and within a rotation the time is at most 5% of an impulse off', () => {
    // The first three magnets lengthen their intervals by 1.25 + 2.5 + 1.25 = 5% of an impulse before the next three take it back
    let noisyTime = 0
    let index = 0
    while (index < magnets * randomSetLength) {
      noisyTime += fuzzing.systematicNoise.currentDt(index, currentDt)
      expect(Math.abs(noisyTime - ((index + 1) * currentDt)), `deviation after datapoint ${index}`).toBeLessThanOrEqual((0.05 * currentDt) + 1e-12)
      if ((index + 1) % magnets === 0) {
        expect(noisyTime, `time after rotation ${(index + 1) / magnets}`).toBeCloseTo((index + 1) * currentDt, 10)
      }
      index++
    }
  })

  test('fuzzing_systematicNoise_03: a datapoint number that isn\'t a whole number of zero or more has no magnet, so its noise is not a number', () => {
    const invalidDatapoints = [-1, 2.5, NaN]
    let index = 0
    while (index < invalidDatapoints.length) {
      expect(fuzzing.systematicNoise.currentDt(invalidDatapoints[index], currentDt), `currentDt at datapoint ${invalidDatapoints[index]}`).toBeNaN()
      index++
    }
  })

  test('fuzzing_randomNoise_01: every factor lies between 0.9975 and 1.0025', () => {
    let index = 0
    while (index < randomSetLength) {
      const factor = fuzzing.randomNoise.currentDt(index, 1)
      expect(factor, `factor at datapoint ${index}`).toBeGreaterThanOrEqual(0.9975)
      expect(factor, `factor at datapoint ${index}`).toBeLessThanOrEqual(1.0025)
      index++
    }
  })

  test('fuzzing_randomNoise_02: averaged over its set the factor is 1, so the noise adds no time', () => {
    // 5 ppm keeps the bias far below the time effects the testers look at, such as the 310 ppm the cyclic error filter loses with systematic noise
    let factorSum = 0
    let index = 0
    while (index < randomSetLength) {
      factorSum += fuzzing.randomNoise.currentDt(index, 1)
      index++
    }
    expect(factorSum / randomSetLength, 'average factor').toBeCloseTo(1, 5)
  })

  test('fuzzing_randomNoise_03: the noise only repeats after 499 impulses, and for a single magnet after 2994', () => {
    let factorSum = 0
    let repeatedFactors = 0
    let index = 0
    while (index < randomSetLength) {
      const factor = fuzzing.randomNoise.currentDt(index, 1)
      factorSum += factor
      expect(fuzzing.randomNoise.currentDt(index + randomSetLength, 1), `factor at datapoint ${index + randomSetLength}`).toBe(factor)
      let other = index + 1
      while (other < randomSetLength) {
        if (fuzzing.randomNoise.currentDt(other, 1) === factor) { repeatedFactors++ }
        other++
      }
      index++
    }
    expect(repeatedFactors, 'factors occurring more than once within the set').toBe(0)
    // As 499 and 6 have no common divisor, the impulses of one magnet meet each value of the set exactly once in 499 rotations, so every magnet
    // gets the same average noise
    let magnet = 0
    while (magnet < magnets) {
      let magnetFactorSum = 0
      let rotation = 0
      while (rotation < randomSetLength) {
        magnetFactorSum += fuzzing.randomNoise.currentDt(magnet + (magnets * rotation), 1)
        rotation++
      }
      expect(magnetFactorSum / randomSetLength, `average factor of magnet ${magnet}`).toBeCloseTo(factorSum / randomSetLength, 12)
      magnet++
    }
  })

  test('fuzzing_coordinates: on coordinates, the noise only changes the step from the predecessor, and only in its own coordinate', () => {
    const variants = [fuzzing.randomNoise, fuzzing.systematicNoise, fuzzing.systematicPlusRandomNoise]
    const variantNames = ['randomNoise', 'systematicNoise', 'systematicPlusRandomNoise']
    let variant = 0
    while (variant < variants.length) {
      let index = 1
      while (index < magnets * randomSetLength) {
        const previous = { x: (index - 1) * currentDt, y: 2 * (index - 1) * currentDt }
        const input = { x: index * currentDt, y: 2 * index * currentDt }
        const noisyX = variants[variant].X(index, previous, input)
        const noisyY = variants[variant].Y(index, previous, input)
        expect(noisyX.x, `${variantNames[variant]}.X, x at datapoint ${index}`).toBeCloseTo(previous.x + variants[variant].currentDt(index, currentDt), 12)
        expect(noisyX.y, `${variantNames[variant]}.X, y at datapoint ${index}`).toBe(input.y)
        expect(noisyY.y, `${variantNames[variant]}.Y, y at datapoint ${index}`).toBeCloseTo(previous.y + variants[variant].currentDt(index, 2 * currentDt), 12)
        expect(noisyY.x, `${variantNames[variant]}.Y, x at datapoint ${index}`).toBe(input.x)
        index++
      }
      variant++
    }
  })
})

/**
 * @description The velocity dips just after the catch and peaks just before the finish, so a velocity can occur twice in a drive.
 * solveY returns the earliest occurrence, so the round trip is checked on the velocity at the returned x, and on that x not being later than the original
 */
function checkFirstIntegral (name: string, curve: curveSimulator, x: number): void {
  const velocity = curve.projectX(x).firstIntegral.y
  const returnedX = curve.solveY(velocity)?.firstIntegral.x as number
  expect(Number.isFinite(returnedX), `${name}: solveY finds no time for the firstIntegral ${velocity} at ${x}`).toBe(true)
  expect(returnedX, `${name}: solveY returns a later time for the firstIntegral ${velocity} at ${x}`).toBeLessThanOrEqual(x + 1e-9)
  expect(Math.abs(curve.projectX(returnedX).firstIntegral.y - velocity), `${name}: firstIntegral at the time solveY returns (${returnedX}) for ${x}`).toBeLessThanOrEqual(1e-6)
}

function checkSecondIntegral (name: string, curve: curveSimulator, x: number): void {
  const position = curve.projectX(x).secondIntegral.y
  const returnedX = curve.solveY(position)?.secondIntegral.x as number
  expect(Number.isFinite(returnedX), `${name}: solveY finds no time for the secondIntegral ${position} at ${x}`).toBe(true)
  expect(Math.abs(returnedX - x), `${name}: time solveY returns (${returnedX}) for the secondIntegral ${position} at ${x}`).toBeLessThanOrEqual(1e-6)
}

/**
 * @description The torque on the handle that the motion of the flywheel requires: inertia * acceleration + drag factor * velocity^2,
 * with the inertia (0.1001 kg m^2) and drag factor (120 * 10^-6 kg m^2) of the theoretical model
 */
function handleTorque (point: curveFunctionResult): number {
  return 0.1001 * point.plain.y + 0.00012 * point.firstIntegral.y * point.firstIntegral.y
}

/**
 * @description The lowest and highest velocity of a drive on the drive grid. The grid misses the exact extremes, but every grid point lies within this range,
 * which is all the chain tests need
 */
function velocityRange (drive: curveSimulator): { lowest: number, highest: number } {
  let lowest = drive.projectX(0).firstIntegral.y
  let highest = lowest
  for (let index = 0; index < driveGrid.length; index++) {
    const velocity = drive.projectX(driveGrid[index]).firstIntegral.y
    lowest = Math.min(lowest, velocity)
    highest = Math.max(highest, velocity)
  }
  return { lowest, highest }
}

/**
 * @description The phase layout createStrokeChain should produce, each phase with its own grid, so the grid includes all piece boundaries
 */
function strokeChainPhases (drive: curveSimulator, numberOfStrokes: number, finalPhase: chainPhase): chainPhase[] {
  const phases: chainPhase[] = [recoveryPhase]
  for (let stroke = 0; stroke < numberOfStrokes; stroke++) {
    phases.push({ curve: drive, duration: driveDuration, grid: driveGrid })
    phases.push(stroke < numberOfStrokes - 1 ? recoveryPhase : finalPhase)
  }
  return phases
}

function uniformGrid (duration: number, steps: number): number[] {
  const grid: number[] = []
  for (let step = 0; step <= steps; step++) {
    grid.push(duration * step / steps)
  }
  return grid
}

/**
 * @description The times at which one phase of a chain ends and the next one begins
 */
function chainJoins (phases: chainPhase[]): number[] {
  const joins: number[] = []
  let joinTime = 0
  for (let index = 0; index < phases.length - 1; index++) {
    joinTime += phases[index].duration
    joins.push(joinTime)
  }
  return joins
}

/**
 * @description The grid points of all phases, each on its own grid, so the joins and all piece boundaries are included
 */
function chainGrid (phases: chainPhase[]): number[] {
  const grid: number[] = []
  let phaseStart = 0
  for (let phase = 0; phase < phases.length; phase++) {
    for (let step = (phase === 0 ? 0 : 1); step < phases[phase].grid.length; step++) {
      grid.push(phaseStart + phases[phase].grid[step])
    }
    phaseStart += phases[phase].duration
  }
  return grid
}

function checkChainPlain (name: string, chain: curveChain, phases: chainPhase[]): void {
  // The derivatives of the plain curve are not checked at the joins, as they jump there: the slope of the plain curve differs between drive and recovery
  // The value at each join must be the end value of the phase that should end there, so a chain that is laid out differently fails
  const joins = chainJoins(phases)
  for (let index = 0; index < joins.length; index++) {
    const before = chain.projectX(joins[index] - chainJoinDelta)
    const after = chain.projectX(joins[index] + chainJoinDelta)
    expect(after.plain.y, `${name}: plain at join ${index + 1}`).toBeCloseTo(before.plain.y, 5)
    expect(chain.projectX(joins[index]).plain.y, `${name}: plain value at join ${index + 1}`).toBeCloseTo(phases[index].curve.projectX(phases[index].duration).plain.y, 9)
  }
}

function checkChainFirstIntegral (name: string, chain: curveChain, phases: chainPhase[]): void {
  const joins = chainJoins(phases)
  for (let index = 0; index < joins.length; index++) {
    const before = chain.projectX(joins[index] - chainJoinDelta)
    const after = chain.projectX(joins[index] + chainJoinDelta)
    expect(after.firstIntegral.y, `${name}: firstIntegral at join ${index + 1}`).toBeCloseTo(before.firstIntegral.y, 5)
    expect(chain.projectX(joins[index]).firstIntegral.y, `${name}: firstIntegral value at join ${index + 1}`).toBeCloseTo(phases[index].curve.projectX(phases[index].duration).firstIntegral.y, 9)
  }

  const grid = chainGrid(phases)
  for (let index = 0; index < grid.length; index++) {
    const before = chain.projectX(grid[index] - chainDelta)
    const current = chain.projectX(grid[index])
    const after = chain.projectX(grid[index] + chainDelta)
    expect((after.firstIntegral.y - before.firstIntegral.y) / (2 * chainDelta), `${name}: first derivative of firstIntegral at ${grid[index]}`).toBeCloseTo(current.plain.y, 3)
  }
}

function checkChainSecondIntegral (name: string, chain: curveChain, phases: chainPhase[]): void {
  const joins = chainJoins(phases)
  let expectedPosition = 0
  for (let index = 0; index < joins.length; index++) {
    const before = chain.projectX(joins[index] - chainJoinDelta)
    const after = chain.projectX(joins[index] + chainJoinDelta)
    expectedPosition += phases[index].curve.projectX(phases[index].duration).secondIntegral.y
    expect(after.secondIntegral.y, `${name}: secondIntegral at join ${index + 1}`).toBeCloseTo(before.secondIntegral.y, 5)
    expect(chain.projectX(joins[index]).secondIntegral.y, `${name}: secondIntegral value at join ${index + 1}`).toBeCloseTo(expectedPosition, 9)
  }

  const grid = chainGrid(phases)
  for (let index = 0; index < grid.length; index++) {
    const before = chain.projectX(grid[index] - chainDelta)
    const current = chain.projectX(grid[index])
    const after = chain.projectX(grid[index] + chainDelta)
    const positionBefore = chain.projectX(grid[index] - chainPositionDelta).secondIntegral.y
    const positionAfter = chain.projectX(grid[index] + chainPositionDelta).secondIntegral.y
    expect((after.secondIntegral.y - before.secondIntegral.y) / (2 * chainDelta), `${name}: first derivative of secondIntegral at ${grid[index]}`).toBeCloseTo(current.firstIntegral.y, 3)
    expect((positionAfter - 2 * current.secondIntegral.y + positionBefore) / (chainPositionDelta * chainPositionDelta), `${name}: second derivative of secondIntegral at ${grid[index]}`).toBeCloseTo(current.plain.y, 1)
  }
}

function checkChainRoundTrip (name: string, chain: curveChain, phases: chainPhase[]): void {
  // Every 5th grid point keeps the run time acceptable, and still includes all joins between strokes, as all grid sizes are multiples of 5
  const grid = chainGrid(phases)
  const driveRange = velocityRange(phases[1].curve)
  for (let index = 0; index < grid.length; index += 5) {
    const point = chain.projectX(grid[index])
    expect(chain.solveY(point.secondIntegral.y)?.secondIntegral.x, `${name}: secondIntegral round-trip at ${grid[index]}`).toBeCloseTo(grid[index], 6)
    expect(chain.solvePosition(point.secondIntegral.y), `${name}: solvePosition round-trip at ${grid[index]}`).toBeCloseTo(grid[index], 6)
    // The velocities between those at the catch and at the finish first occur in the first recovery, the dips and peaks of the drives in the first drive.
    // Lower velocities only occur during the dwell
    const velocityX = chain.solveY(point.firstIntegral.y)?.firstIntegral.x as number
    let latestOccurrence = grid[index]
    if (point.firstIntegral.y >= 97.5 && point.firstIntegral.y <= 971157 / 7396) {
      latestOccurrence = recoveryDuration
    } else if (point.firstIntegral.y >= driveRange.lowest && point.firstIntegral.y <= driveRange.highest) {
      latestOccurrence = recoveryDuration + driveDuration
    }
    expect(velocityX, `${name}: earliest firstIntegral occurrence for ${grid[index]}`).toBeLessThanOrEqual(latestOccurrence + 1e-9)
    expect(chain.projectX(velocityX).firstIntegral.y, `${name}: firstIntegral at the returned x for ${grid[index]}`).toBeCloseTo(point.firstIntegral.y, 6)
  }
}
