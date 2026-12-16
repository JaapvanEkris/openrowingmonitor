'use strict'
/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file This file contains a collection of artificial curves for testing purposses, shared among the several regression and curve ploting algorithms
 * For each curve they have an algebraicly derived second derivative, first derivative, plain function, first integral and second integral
 * This allows feeding a regression algoirthm the second integral, and test the speed against the first integral and the acceleration against the plain function
 * Aside for testing for mathematical correctness of these regression functions, this also helps in identifying too agressive smoothing effects, etc..
 *
 * The curves describe the flywheel of the theoretical model (inertia 0.1001 kg m^2, drag factor 120 * 10^-6 kg m^2), so it obeys the physics of the engine:
 * inertia * acceleration = handle torque - drag factor * velocity^2. This gives every stage of the metric processing an exact truth: angular position,
 * velocity and acceleration, but also the drag factor, the handle force, the work and the power.
 * The recovery is a spin-down under air drag alone. Each drive is one of the shapes, scaled up, plus a linear baseline that runs from the drag deceleration
 * at the catch to the one at the finish, so the handle force is zero at both ends. The scaling makes up for the velocity the baseline costs, so all drives
 * run from t = 0 to 63/86 s with a first integral from 97.5 to 971157/7396 rad/s, and any of them can be chained with the recovery.
 * createStrokeChain builds such chains, optionally ending in cleanSimulatorDwell, where the flywheel spins down after the last drive.
 * createImpulseStream turns a chain into the impulses of a flywheel sensor, so all testers can be fed the same data
 *
 * It also contains fuzzing functions, to inject artificial noise
 */
/* eslint-disable max-lines -- This sets up quite complex functons for testing, we need a lot of code for it */
export interface curveSimulator {
  projectX (x: Readonly<number>): curveFunctionResult
  solveY (y: Readonly<number>): curveFunctionResult
}

/**
 * A curve createImpulseStream can turn into impulses: a stroke chain, or one of the spin-downs on its own
 */
export interface curveChain extends curveSimulator {
  readonly duration: number
  solvePosition (y: Readonly<number>): number | null
}

export interface cartesianCoordinates {
  readonly x: number
  readonly y: number
}

export interface curveFunctionResult {
  readonly secondDerivative: cartesianCoordinates
  readonly firstDerivative: cartesianCoordinates
  readonly plain: cartesianCoordinates
  readonly firstIntegral: cartesianCoordinates
  readonly secondIntegral: cartesianCoordinates
}

export interface impulseStream {
  readonly currentDt: number[]
  readonly cleanCurrentDt: number[]
  readonly time: number[]
  readonly angularPosition: number[]
  readonly angularVelocity: number[]
  readonly angularAcceleration: number[]
}

export interface fuzzingFunctions {
  readonly noNoise: fuzzingFunction
  readonly randomNoise: fuzzingFunction
  readonly systematicNoise: fuzzingFunction
  readonly systematicPlusRandomNoise: fuzzingFunction
}

export interface fuzzingFunction {
  X (datapointnumber: Readonly<number>, previousTupple: Readonly<cartesianCoordinates>, inputTupple: Readonly<cartesianCoordinates>): cartesianCoordinates
  Y (datapointnumber: Readonly<number>, previousTupple: Readonly<cartesianCoordinates>, inputTupple: Readonly<cartesianCoordinates>): cartesianCoordinates
  currentDt (datapointnumber: Readonly<number>, inputValue: Readonly<number>): number
}

/**
 * Basic parabola, the same shape as cleanSimulatorDrive
 * Peak of the shape at t = 63/172 s
 */
export function parabola (): curveSimulator {
}

parabola.projectX = function projectXparabola (x: Readonly<number>): curveFunctionResult {
  const secondDerivY: number = project(0, 0, 0, 0, -630540389021 / 453458005, x)
  const firstDerivY: number = project(0, 0, 0, -630540389021 / 453458005, 2766907369503 / 5571055490, x)
  const y: number = project(0, 0, -630540389021 / 906916010, 2766907369503 / 5571055490, -1755 / 154, x)
  const firstIntY: number = project(0, -630540389021 / 2720748030, 2766907369503 / 11142110980, -1755 / 154, 97.5, x)
  const secondIntY: number = project(-630540389021 / 10882992120, 922302456501 / 11142110980, -1755 / 308, 97.5, 0, x)

  return {
    secondDerivative: { x, y: secondDerivY },
    firstDerivative: { x, y: firstDerivY },
    plain: { x, y },
    firstIntegral: { x, y: firstIntY },
    secondIntegral: { x, y: secondIntY }
  }
}

parabola.solveY = function solveYparabola (y: Readonly<number>): curveFunctionResult {
  if (y === undefined || isNaN(y) || y < 0) { return undefined }

  const firstIntX: number | null = solveEarliest(0, -630540389021 / 2720748030, 2766907369503 / 11142110980, -1755 / 154, 97.5, y, 0, 63 / 86)

  // A position beyond the end of the drive has no solution, the margin leaves the rounding errors at the end to solve()
  let secondIntX: number | null = null
  if (y <= project(-630540389021 / 10882992120, 922302456501 / 11142110980, -1755 / 308, 97.5, 0, 63 / 86) + 1e-9) {
    secondIntX = solve(-630540389021 / 10882992120, 922302456501 / 11142110980, -1755 / 308, 97.5, 0, y, 0, 63 / 86)
  }

  return {
    secondDerivative: { x: undefined, y },
    firstDerivative: { x: undefined, y },
    plain: { x: undefined, y },
    firstIntegral: { x: firstIntX, y },
    secondIntegral: { x: secondIntX, y }
  }
}

/**
 * A combination of two lines
 * Peak of the shape and curve transition at t = 63/172 s
 */
export function pyramid (): curveSimulator {
}

pyramid.projectX = function projectXpyramid (x: Readonly<number>): curveFunctionResult {
  let secondDerivY: number = 0
  let firstDerivY: number = 0
  let y: number = 0
  let firstIntY: number = 0
  let secondIntY: number = 0
  if (x <= 63 / 172) {
    secondDerivY = project(0, 0, 0, 0, 0, x)
    firstDerivY = project(0, 0, 0, 0, 3642193571943 / 11142110980, x)
    y = project(0, 0, 0, 3642193571943 / 11142110980, -1755 / 154, x)
    firstIntY = project(0, 0, 3642193571943 / 22284221960, -1755 / 154, 97.5, x)
    secondIntY = project(0, 1214064523981 / 22284221960, -1755 / 308, 97.5, 0, x)
  } else {
    secondDerivY = project(0, 0, 0, 0, 0, x)
    firstDerivY = project(0, 0, 0, 0, -3924291096309 / 11142110980, x)
    y = project(0, 0, 0, -3924291096309 / 11142110980, 16244591055417 / 68444396020, x)
    firstIntY = project(0, 0, -3924291096309 / 22284221960, 16244591055417 / 68444396020, 174725120112297 / 3363553175840, x)
    secondIntY = project(0, -1308097032103 / 22284221960, 16244591055417 / 136888792040, 174725120112297 / 3363553175840, 3217647605174163 / 578531146244480, x)
  }

  return {
    secondDerivative: { x, y: secondDerivY },
    firstDerivative: { x, y: firstDerivY },
    plain: { x, y },
    firstIntegral: { x, y: firstIntY },
    secondIntegral: { x, y: secondIntY }
  }
}

pyramid.solveY = function solveYpyramid (y: Readonly<number>): curveFunctionResult {
  if (y === undefined || isNaN(y) || y < 0) { return undefined }

  let firstIntX: number | null = solveEarliest(0, 0, 3642193571943 / 22284221960, -1755 / 154, 97.5, y, 0, 63 / 172)
  if (firstIntX === null) {
    firstIntX = solveEarliest(0, 0, -3924291096309 / 22284221960, 16244591055417 / 68444396020, 174725120112297 / 3363553175840, y, 63 / 172, 63 / 86)
  }

  // A position beyond the end of the drive has no solution, the margin leaves the rounding errors at the end to solve()
  let secondIntX: number | null = null
  if (y <= project(0, 1214064523981 / 22284221960, -1755 / 308, 97.5, 0, 63 / 172)) {
    secondIntX = solve(0, 1214064523981 / 22284221960, -1755 / 308, 97.5, 0, y, 0, 63 / 172)
  } else if (y <= project(0, -1308097032103 / 22284221960, 16244591055417 / 136888792040, 174725120112297 / 3363553175840, 3217647605174163 / 578531146244480, 63 / 86) + 1e-9) {
    secondIntX = solve(0, -1308097032103 / 22284221960, 16244591055417 / 136888792040, 174725120112297 / 3363553175840, 3217647605174163 / 578531146244480, y, 63 / 172, 63 / 86)
  }

  return {
    secondDerivative: { x: undefined, y },
    firstDerivative: { x: undefined, y },
    plain: { x: undefined, y },
    firstIntegral: { x: firstIntX, y },
    secondIntegral: { x: secondIntX, y }
  }
}

/**
 * Two consecutive parabolas
 * Peaks of the shape at t = 63/344 s and t = 189/344 s
 * Shared datapoint at t = 63/172 s, where the shape is zero
 */
export function camel (): curveSimulator {
}

camel.projectX = function projectXcamel (x: Readonly<number>): curveFunctionResult {
  let secondDerivY: number = 0
  let firstDerivY: number = 0
  let y: number = 0
  let firstIntY: number = 0
  let secondIntY: number = 0
  if (x <= 63 / 172) {
    secondDerivY = project(0, 0, 0, 0, -2522161556084 / 453458005, x)
    firstDerivY = project(0, 0, 0, -2522161556084 / 453458005, 2241735648039 / 2228422196, x)
    y = project(0, 0, -1261080778042 / 453458005, 2241735648039 / 2228422196, -1755 / 154, x)
    firstIntY = project(0, -1261080778042 / 1360374015, 2241735648039 / 4456844392, -1755 / 154, 97.5, x)
    secondIntY = project(-630540389021 / 2720748030, 747245216013 / 4456844392, -1755 / 308, 97.5, 0, x)
  } else {
    secondDerivY = project(0, 0, 0, 0, -2522161556084 / 453458005, x)
    firstDerivY = project(0, 0, 0, -2522161556084 / 453458005, 33908132244951 / 11142110980, x)
    y = project(0, 0, -1261080778042 / 453458005, 33908132244951 / 11142110980, -51853770958851 / 68444396020, x)
    firstIntY = project(0, -1261080778042 / 1360374015, 33908132244951 / 22284221960, -51853770958851 / 68444396020, 787610378240709 / 3363553175840, x)
    secondIntY = project(-630540389021 / 2720748030, 11302710748317 / 22284221960, -51853770958851 / 136888792040, 787610378240709 / 3363553175840, -16.68526038431002, x)
  }

  return {
    secondDerivative: { x, y: secondDerivY },
    firstDerivative: { x, y: firstDerivY },
    plain: { x, y },
    firstIntegral: { x, y: firstIntY },
    secondIntegral: { x, y: secondIntY }
  }
}

camel.solveY = function solveYcamel (y: Readonly<number>): curveFunctionResult {
  if (y === undefined || isNaN(y) || y < 0) { return undefined }

  let firstIntX: number | null = solveEarliest(0, -1261080778042 / 1360374015, 2241735648039 / 4456844392, -1755 / 154, 97.5, y, 0, 63 / 172)
  if (firstIntX === null) {
    firstIntX = solveEarliest(0, -1261080778042 / 1360374015, 33908132244951 / 22284221960, -51853770958851 / 68444396020, 787610378240709 / 3363553175840, y, 63 / 172, 63 / 86)
  }

  // A position beyond the end of the drive has no solution, the margin leaves the rounding errors at the end to solve()
  let secondIntX: number | null = null
  if (y <= project(-630540389021 / 2720748030, 747245216013 / 4456844392, -1755 / 308, 97.5, 0, 63 / 172)) {
    secondIntX = solve(-630540389021 / 2720748030, 747245216013 / 4456844392, -1755 / 308, 97.5, 0, y, 0, 63 / 172)
  } else if (y <= project(-630540389021 / 2720748030, 11302710748317 / 22284221960, -51853770958851 / 136888792040, 787610378240709 / 3363553175840, -16.68526038431002, 63 / 86) + 1e-9) {
    secondIntX = solve(-630540389021 / 2720748030, 11302710748317 / 22284221960, -51853770958851 / 136888792040, 787610378240709 / 3363553175840, -16.68526038431002, y, 63 / 172, 63 / 86)
  }

  return {
    secondDerivative: { x: undefined, y },
    firstDerivative: { x: undefined, y },
    plain: { x: undefined, y },
    firstIntegral: { x: firstIntX, y },
    secondIntegral: { x: secondIntX, y }
  }
}

/**
 * Two partially overlapping parabolas, the mirror image in time of dromedaryRight
 * Main peak of the shape at t = 0.2839 s, followed by a dent and a second peak at t = 0.5494 s
 * Shared datapoint at t = 315/688 s
 */
export function dromedaryLeft (): curveSimulator {
}

dromedaryLeft.projectX = function projectXdromedaryLeft (x: Readonly<number>): curveFunctionResult {
  let secondDerivY: number = 0
  let firstDerivY: number = 0
  let y: number = 0
  let firstIntY: number = 0
  let secondIntY: number = 0
  if (x <= 315 / 688) {
    secondDerivY = project(0, 0, 0, 0, -322836679178752 / 146466935615, x)
    firstDerivY = project(0, 0, 0, -322836679178752 / 146466935615, 613.0278571525263, x)
    y = project(0, 0, -161418339589376 / 146466935615, 613.0278571525263, -1755 / 154, x)
    firstIntY = project(0, -161418339589376 / 439400806845, 306.51392857626314, -1755 / 154, 97.5, x)
    secondIntY = project(-40354584897344 / 439400806845, 3677045145144477 / 35989018465400, -1755 / 308, 97.5, 0, x)
  } else {
    secondDerivY = project(0, 0, 0, 0, -645673358357504 / 146466935615, x)
    firstDerivY = project(0, 0, 0, -645673358357504 / 146466935615, 1734206317528239 / 719780369308, x)
    y = project(0, 0, -322836679178752 / 146466935615, 1734206317528239 / 719780369308, -86537826808389 / 143555453990, x)
    firstIntY = project(0, -322836679178752 / 439400806845, 1734206317528239 / 1439560738616, -86537826808389 / 143555453990, 215.26190949897318, x)
    secondIntY = project(-80709169794688 / 439400806845, 578068772509413 / 1439560738616, -86537826808389 / 287110907980, 215.26190949897318, -16.627146087305842, x)
  }

  return {
    secondDerivative: { x, y: secondDerivY },
    firstDerivative: { x, y: firstDerivY },
    plain: { x, y },
    firstIntegral: { x, y: firstIntY },
    secondIntegral: { x, y: secondIntY }
  }
}

dromedaryLeft.solveY = function solveYdromedaryLeft (y: Readonly<number>): curveFunctionResult {
  if (y === undefined || isNaN(y) || y < 0) { return undefined }

  let firstIntX: number | null = solveEarliest(0, -161418339589376 / 439400806845, 306.51392857626314, -1755 / 154, 97.5, y, 0, 315 / 688)
  if (firstIntX === null) {
    firstIntX = solveEarliest(0, -322836679178752 / 439400806845, 1734206317528239 / 1439560738616, -86537826808389 / 143555453990, 215.26190949897318, y, 315 / 688, 63 / 86)
  }

  // A position beyond the end of the drive has no solution, the margin leaves the rounding errors at the end to solve()
  let secondIntX: number | null = null
  if (y <= project(-40354584897344 / 439400806845, 3677045145144477 / 35989018465400, -1755 / 308, 97.5, 0, 315 / 688)) {
    secondIntX = solve(-40354584897344 / 439400806845, 3677045145144477 / 35989018465400, -1755 / 308, 97.5, 0, y, 0, 315 / 688)
  } else if (y <= project(-80709169794688 / 439400806845, 578068772509413 / 1439560738616, -86537826808389 / 287110907980, 215.26190949897318, -16.627146087305842, 63 / 86) + 1e-9) {
    secondIntX = solve(-80709169794688 / 439400806845, 578068772509413 / 1439560738616, -86537826808389 / 287110907980, 215.26190949897318, -16.627146087305842, y, 315 / 688, 63 / 86)
  }

  return {
    secondDerivative: { x: undefined, y },
    firstDerivative: { x: undefined, y },
    plain: { x: undefined, y },
    firstIntegral: { x: firstIntX, y },
    secondIntegral: { x: secondIntX, y }
  }
}

/**
 * Two partially overlapping parabolas. dromedaryLeft is its mirror image in time, so a change here needs the mirrored change there
 * First peak of the shape at t = 0.1831 s, followed by a dent and the main peak at t = 0.4487 s
 * Shared datapoint at t = 189/688 s
 */
export function dromedaryRight (): curveSimulator {
}

dromedaryRight.projectX = function projectXdromedaryRight (x: Readonly<number>): curveFunctionResult {
  let secondDerivY: number = 0
  let firstDerivY: number = 0
  let y: number = 0
  let firstIntY: number = 0
  let secondIntY: number = 0
  if (x <= 189 / 688) {
    secondDerivY = project(0, 0, 0, 0, -645673358357504 / 146466935615, x)
    firstDerivY = project(0, 0, 0, -645673358357504 / 146466935615, 259997396583969 / 327172895140, x)
    y = project(0, 0, -322836679178752 / 146466935615, 259997396583969 / 327172895140, -1755 / 154, x)
    firstIntY = project(0, -322836679178752 / 439400806845, 259997396583969 / 654345790280, -1755 / 154, 97.5, x)
    secondIntY = project(-80709169794688 / 439400806845, 86665798861323 / 654345790280, -1755 / 308, 97.5, 0, x)
  } else {
    secondDerivY = project(0, 0, 0, 0, -322836679178752 / 146466935615, x)
    firstDerivY = project(0, 0, 0, -322836679178752 / 146466935615, 358542412016391 / 367234882300, x)
    y = project(0, 0, -161418339589376 / 146466935615, 358542412016391 / 367234882300, -7984472651922069 / 55268849786150, x)
    firstIntY = project(0, -161418339589376 / 439400806845, 358542412016391 / 734469764600, -7984472651922069 / 55268849786150, 119.5856467395679, x)
    secondIntY = project(-40354584897344 / 439400806845, 119514137338797 / 734469764600, -7984472651922069 / 110537699572300, 119.5856467395679, -2.1967204267578437, x)
  }

  return {
    secondDerivative: { x, y: secondDerivY },
    firstDerivative: { x, y: firstDerivY },
    plain: { x, y },
    firstIntegral: { x, y: firstIntY },
    secondIntegral: { x, y: secondIntY }
  }
}

dromedaryRight.solveY = function solveYdromedaryRight (y: Readonly<number>): curveFunctionResult {
  if (y === undefined || isNaN(y) || y < 0) { return undefined }

  let firstIntX: number | null = solveEarliest(0, -322836679178752 / 439400806845, 259997396583969 / 654345790280, -1755 / 154, 97.5, y, 0, 189 / 688)
  if (firstIntX === null) {
    firstIntX = solveEarliest(0, -161418339589376 / 439400806845, 358542412016391 / 734469764600, -7984472651922069 / 55268849786150, 119.5856467395679, y, 189 / 688, 63 / 86)
  }

  // A position beyond the end of the drive has no solution, the margin leaves the rounding errors at the end to solve()
  let secondIntX: number | null = null
  if (y <= project(-80709169794688 / 439400806845, 86665798861323 / 654345790280, -1755 / 308, 97.5, 0, 189 / 688)) {
    secondIntX = solve(-80709169794688 / 439400806845, 86665798861323 / 654345790280, -1755 / 308, 97.5, 0, y, 0, 189 / 688)
  } else if (y <= project(-40354584897344 / 439400806845, 119514137338797 / 734469764600, -7984472651922069 / 110537699572300, 119.5856467395679, -2.1967204267578437, 63 / 86) + 1e-9) {
    secondIntX = solve(-40354584897344 / 439400806845, 119514137338797 / 734469764600, -7984472651922069 / 110537699572300, 119.5856467395679, -2.1967204267578437, y, 189 / 688, 63 / 86)
  }

  return {
    secondDerivative: { x: undefined, y },
    firstDerivative: { x: undefined, y },
    plain: { x: undefined, y },
    firstIntegral: { x: firstIntX, y },
    secondIntegral: { x: secondIntX, y }
  }
}

/**
 * Three parabolas stacked on top of each other (essentially extending the camel)
 * Peak of the shape at t = 63/172 s
 * - Shared datapoint between curve 1 and 2 at t = 189/860 s, just after curve 1 peaks
 * - Shared datapoint between curve 2 and 3 at t = 441/860 s, just before curve 3 peaks
 */
export function alps (): curveSimulator {
}

alps.projectX = function projectXalps (x: Readonly<number>): curveFunctionResult {
  let secondDerivY: number = 0
  let firstDerivY: number = 0
  let y: number = 0
  let firstIntY: number = 0
  let secondIntY: number = 0
  if (x <= 189 / 860) {
    secondDerivY = project(0, 0, 0, 0, -37832423341260 / 10248150913, x)
    firstDerivY = project(0, 0, 0, -37832423341260 / 10248150913, 835291015051671 / 1259058540740, x)
    y = project(0, 0, -18916211670630 / 10248150913, 835291015051671 / 1259058540740, -1755 / 154, x)
    firstIntY = project(0, -6305403890210 / 10248150913, 835291015051671 / 2518117081480, -1755 / 154, 97.5, x)
    secondIntY = project(-3152701945105 / 20496301826, 278430338350557 / 2518117081480, -1755 / 308, 97.5, 0, x)
  } else if (x <= 441 / 860) {
    secondDerivY = project(0, 0, 0, 0, -167093203090565 / 40992603652, x)
    firstDerivY = project(0, 0, 0, -167093203090565 / 40992603652, 573495392197593 / 387402627920, x)
    y = project(0, 0, -167093203090565 / 81985207304, 573495392197593 / 387402627920, -8991267900167745 / 49498987201664, x)
    firstIntY = project(0, -167093203090565 / 245955621912, 573495392197593 / 774805255840, -8991267900167745 / 49498987201664, 115.86749744581283, x)
    secondIntY = project(-167093203090565 / 983822487648, 191165130732531 / 774805255840, -8991267900167745 / 98997974403328, 115.86749744581283, -1.3330674018327338, x)
  } else {
    secondDerivY = project(0, 0, 0, 0, -37832423341260 / 10248150913, x)
    firstDerivY = project(0, 0, 0, -37832423341260 / 10248150913, 230704551400761 / 114459867340, x)
    y = project(0, 0, -18916211670630 / 10248150913, 230704551400761 / 114459867340, -783734560188705 / 1546843350052, x)
    firstIntY = project(0, -6305403890210 / 10248150913, 230704551400761 / 228919734680, -783734560188705 / 1546843350052, 203.5225366968181, x)
    secondIntY = project(-3152701945105 / 20496301826, 76901517133587 / 228919734680, -783734560188705 / 3093686700104, 203.5225366968181, -16.68526038431002, x)
  }

  return {
    secondDerivative: { x, y: secondDerivY },
    firstDerivative: { x, y: firstDerivY },
    plain: { x, y },
    firstIntegral: { x, y: firstIntY },
    secondIntegral: { x, y: secondIntY }
  }
}

alps.solveY = function solveYalps (y: Readonly<number>): curveFunctionResult {
  if (y === undefined || isNaN(y) || y < 0) { return undefined }

  let firstIntX: number | null = solveEarliest(0, -6305403890210 / 10248150913, 835291015051671 / 2518117081480, -1755 / 154, 97.5, y, 0, 189 / 860)
  if (firstIntX === null) {
    firstIntX = solveEarliest(0, -167093203090565 / 245955621912, 573495392197593 / 774805255840, -8991267900167745 / 49498987201664, 115.86749744581283, y, 189 / 860, 441 / 860)
  }
  if (firstIntX === null) {
    firstIntX = solveEarliest(0, -6305403890210 / 10248150913, 230704551400761 / 228919734680, -783734560188705 / 1546843350052, 203.5225366968181, y, 441 / 860, 63 / 86)
  }

  // A position beyond the end of the drive has no solution, the margin leaves the rounding errors at the end to solve()
  let secondIntX: number | null = null
  if (y <= project(-3152701945105 / 20496301826, 278430338350557 / 2518117081480, -1755 / 308, 97.5, 0, 189 / 860)) {
    secondIntX = solve(-3152701945105 / 20496301826, 278430338350557 / 2518117081480, -1755 / 308, 97.5, 0, y, 0, 189 / 860)
  } else if (y <= project(-167093203090565 / 983822487648, 191165130732531 / 774805255840, -8991267900167745 / 98997974403328, 115.86749744581283, -1.3330674018327338, 441 / 860)) {
    secondIntX = solve(-167093203090565 / 983822487648, 191165130732531 / 774805255840, -8991267900167745 / 98997974403328, 115.86749744581283, -1.3330674018327338, y, 189 / 860, 441 / 860)
  } else if (y <= project(-3152701945105 / 20496301826, 76901517133587 / 228919734680, -783734560188705 / 3093686700104, 203.5225366968181, -16.68526038431002, 63 / 86) + 1e-9) {
    secondIntX = solve(-3152701945105 / 20496301826, 76901517133587 / 228919734680, -783734560188705 / 3093686700104, 203.5225366968181, -16.68526038431002, y, 441 / 860, 63 / 86)
  }

  return {
    secondDerivative: { x: undefined, y },
    firstDerivative: { x: undefined, y },
    plain: { x: undefined, y },
    firstIntegral: { x: firstIntX, y },
    secondIntegral: { x: secondIntX, y }
  }
}

/**
 * A half parabola, followed by a straight line
 * Peak of the shape and shared datapoint at t = 63/172 s
 */
export function artificialStroke (): curveSimulator {
}

artificialStroke.projectX = function projectXartificialStroke (x: Readonly<number>): curveFunctionResult {
  let secondDerivY: number = 0
  let firstDerivY: number = 0
  let y: number = 0
  let firstIntY: number = 0
  let secondIntY: number = 0
  if (x <= 63 / 172) {
    secondDerivY = project(0, 0, 0, 0, -5044323112168 / 3174206035, x)
    firstDerivY = project(0, 0, 0, -5044323112168 / 3174206035, 44411566674231 / 77994776860, x)
    y = project(0, 0, -2522161556084 / 3174206035, 44411566674231 / 77994776860, -1755 / 154, x)
    firstIntY = project(0, -2522161556084 / 9522618105, 44411566674231 / 155989553720, -1755 / 154, 97.5, x)
    secondIntY = project(-630540389021 / 9522618105, 14803855558077 / 155989553720, -1755 / 308, 97.5, 0, x)
  } else {
    secondDerivY = project(0, 0, 0, 0, 0, x)
    firstDerivY = project(0, 0, 0, 0, -23686795340037 / 77994776860, x)
    y = project(0, 0, 0, -23686795340037 / 77994776860, 24171886721088 / 119777693035, x)
    firstIntY = project(0, 0, -23686795340037 / 155989553720, 24171886721088 / 119777693035, 305903693970057 / 4708974446176, x)
    secondIntY = project(0, -7895598446679 / 155989553720, 12085943360544 / 119777693035, 305903693970057 / 4708974446176, 4136975492366781 / 1157062292488960, x)
  }

  return {
    secondDerivative: { x, y: secondDerivY },
    firstDerivative: { x, y: firstDerivY },
    plain: { x, y },
    firstIntegral: { x, y: firstIntY },
    secondIntegral: { x, y: secondIntY }
  }
}

artificialStroke.solveY = function solveYartificialStroke (y: Readonly<number>): curveFunctionResult {
  if (y === undefined || isNaN(y) || y < 0) { return undefined }

  let firstIntX: number | null = solveEarliest(0, -2522161556084 / 9522618105, 44411566674231 / 155989553720, -1755 / 154, 97.5, y, 0, 63 / 172)
  if (firstIntX === null) {
    firstIntX = solveEarliest(0, 0, -23686795340037 / 155989553720, 24171886721088 / 119777693035, 305903693970057 / 4708974446176, y, 63 / 172, 63 / 86)
  }

  // A position beyond the end of the drive has no solution, the margin leaves the rounding errors at the end to solve()
  let secondIntX: number | null = null
  if (y <= project(-630540389021 / 9522618105, 14803855558077 / 155989553720, -1755 / 308, 97.5, 0, 63 / 172)) {
    secondIntX = solve(-630540389021 / 9522618105, 14803855558077 / 155989553720, -1755 / 308, 97.5, 0, y, 0, 63 / 172)
  } else if (y <= project(0, -7895598446679 / 155989553720, 12085943360544 / 119777693035, 305903693970057 / 4708974446176, 4136975492366781 / 1157062292488960, 63 / 86) + 1e-9) {
    secondIntX = solve(0, -7895598446679 / 155989553720, 12085943360544 / 119777693035, 305903693970057 / 4708974446176, 4136975492366781 / 1157062292488960, y, 63 / 172, 63 / 86)
  }

  return {
    secondDerivative: { x: undefined, y },
    firstDerivative: { x: undefined, y },
    plain: { x: undefined, y },
    firstIntegral: { x: firstIntX, y },
    secondIntegral: { x: secondIntX, y }
  }
}

/**
 * Regression model based on sample of the clean simulator
 * Domain: 0 to 63/86 seconds
 */
export function cleanSimulatorDrive (): curveSimulator {
}

cleanSimulatorDrive.projectX = function projectXcleanSimulator (x: Readonly<number>): curveFunctionResult {
  const secondDerivY: number = project(0, 0, 0, 0, -630540389021 / 453458005, x)
  const firstDerivY: number = project(0, 0, 0, -630540389021 / 453458005, 2766907369503 / 5571055490, x)
  const y: number = project(0, 0, -630540389021 / 906916010, 2766907369503 / 5571055490, -1755 / 154, x)
  const firstIntY: number = project(0, -630540389021 / 2720748030, 2766907369503 / 11142110980, -1755 / 154, 97.5, x)
  const secondIntY: number = project(-630540389021 / 10882992120, 922302456501 / 11142110980, -1755 / 308, 97.5, 0, x)

  return {
    secondDerivative: { x, y: secondDerivY },
    firstDerivative: { x, y: firstDerivY },
    plain: { x, y },
    firstIntegral: { x, y: firstIntY },
    secondIntegral: { x, y: secondIntY }
  }
}

cleanSimulatorDrive.solveY = function solveYcleanSimulator (y: Readonly<number>): curveFunctionResult {
  if (y === undefined || isNaN(y) || y < 0) { return undefined }

  const firstIntX: number | null = solveEarliest(0, -630540389021 / 2720748030, 2766907369503 / 11142110980, -1755 / 154, 97.5, y, 0, 63 / 86)

  // A position beyond the end of the drive has no solution, the margin leaves the rounding errors at the end to solve()
  let secondIntX: number | null = null
  if (y <= project(-630540389021 / 10882992120, 922302456501 / 11142110980, -1755 / 308, 97.5, 0, 63 / 86) + 1e-9) {
    secondIntX = solve(-630540389021 / 10882992120, 922302456501 / 11142110980, -1755 / 308, 97.5, 0, y, 0, 63 / 86)
  }

  return {
    secondDerivative: { x: undefined, y },
    firstDerivative: { x: undefined, y },
    plain: { x: undefined, y },
    firstIntegral: { x: firstIntX, y },
    secondIntegral: { x: secondIntX, y }
  }
}
/**
 * The recovery: the flywheel spins down under air drag alone, from the velocity at the finish (971157/7396 rad/s) to the one at the catch (97.5 rad/s)
 * The acceleration is -(drag factor / inertia) * velocity^2, with drag factor / inertia = 6/5005 for the theoretical model, so the velocity is
 * (971157/7396) / (1 + 264861/1682590 * t), where 264861/1682590 = 6/5005 * 971157/7396, and the position is its logarithmic integral.
 * Both integrals therefore have a closed-form inverse
 * Domain: 0 to 64827/29429 seconds (about 2.2028 s)
 */
export function cleanSimulatorRecovery (): curveSimulator {
}

cleanSimulatorRecovery.projectX = function projectXcleanSimulatorRecovery (x: Readonly<number>): curveFunctionResult {
  const firstIntY: number = (971157 / 7396) / (1 + 264861 / 1682590 * x)
  const y: number = -6 / 5005 * firstIntY * firstIntY
  const firstDerivY: number = -12 / 5005 * firstIntY * y
  const secondDerivY: number = -12 / 5005 * (y * y + firstIntY * firstDerivY)
  const secondIntY: number = 5005 / 6 * Math.log(1 + 264861 / 1682590 * x)

  return {
    secondDerivative: { x, y: secondDerivY },
    firstDerivative: { x, y: firstDerivY },
    plain: { x, y },
    firstIntegral: { x, y: firstIntY },
    secondIntegral: { x, y: secondIntY }
  }
}

cleanSimulatorRecovery.solveY = function solveYcleanSimulatorRecovery (y: Readonly<number>): curveFunctionResult {
  return solveSpinDown(y, cleanSimulatorRecovery.duration)
}

cleanSimulatorRecovery.solvePosition = function solvePositionCleanSimulatorRecovery (y: Readonly<number>): number | null {
  return solveSpinDownPosition(y, cleanSimulatorRecovery.duration)
}

cleanSimulatorRecovery.duration = 64827 / 29429

/**
 * A recovery after which the rower stops rowing: the spin-down of the recovery, continued past the catch that never comes.
 * Air drag alone never stops the flywheel, it only slows it down ever further, so the dwell ends after 30 s, well beyond the pause criteria of the Theoretical_Model
 */
export function cleanSimulatorDwell (): curveSimulator {
}

cleanSimulatorDwell.projectX = cleanSimulatorRecovery.projectX

cleanSimulatorDwell.solveY = function solveYcleanSimulatorDwell (y: Readonly<number>): curveFunctionResult {
  return solveSpinDown(y, cleanSimulatorDwell.duration)
}

cleanSimulatorDwell.solvePosition = function solvePositionCleanSimulatorDwell (y: Readonly<number>): number | null {
  return solveSpinDownPosition(y, cleanSimulatorDwell.duration)
}

cleanSimulatorDwell.duration = 30

/**
 * A recovery, followed by numberOfStrokes times a drive and a recovery: recovery-(drive-recovery)^n
 * Every curve starts at x = 0 with a second integral of 0, so x and the second integral of each phase are offset to continue where the previous
 * phase ended. The other levels already match at the joins, as all drives start and end at the velocity and drag deceleration of the recovery
 * The recovery after the last drive is finalRecovery: cleanSimulatorRecovery, or cleanSimulatorDwell to end the chain in a long spin-down
 */
export function createStrokeChain (drive: curveSimulator, numberOfStrokes: number, finalRecovery: curveSimulator & { readonly duration: number } = cleanSimulatorRecovery): curveChain {
  const driveDuration = 63 / 86
  const phaseCurves: curveSimulator[] = [cleanSimulatorRecovery]
  const phaseDurations: number[] = [cleanSimulatorRecovery.duration]
  for (let stroke = 0; stroke < numberOfStrokes; stroke++) {
    phaseCurves.push(drive)
    phaseDurations.push(driveDuration)
    if (stroke < numberOfStrokes - 1) {
      phaseCurves.push(cleanSimulatorRecovery)
      phaseDurations.push(cleanSimulatorRecovery.duration)
    } else {
      phaseCurves.push(finalRecovery)
      phaseDurations.push(finalRecovery.duration)
    }
  }

  // One entry more than there are phases, so the last entry holds the end of the chain
  const phaseStarts: number[] = [0]
  const positionOffsets: number[] = [0]
  for (let phase = 0; phase < phaseCurves.length; phase++) {
    phaseStarts.push(phaseStarts[phase] + phaseDurations[phase])
    positionOffsets.push(positionOffsets[phase] + phaseCurves[phase].projectX(phaseDurations[phase]).secondIntegral.y)
  }

  /**
   * @returns the phase holding the value, found by bisection, as long chains have thousands of phases. boundaries holds the start of each phase and
   * the end of the chain. A join belongs to the earlier phase, like a piece boundary belongs to the earlier piece within the curves
   */
  function findPhase (boundaries: Readonly<number[]>, value: Readonly<number>): number {
    let firstPhase = 0
    let lastPhase = phaseCurves.length - 1
    while (firstPhase < lastPhase) {
      const middlePhase = Math.floor((firstPhase + lastPhase) / 2)
      if (value > boundaries[middlePhase + 1]) {
        firstPhase = middlePhase + 1
      } else {
        lastPhase = middlePhase
      }
    }
    return firstPhase
  }

  function projectX (x: Readonly<number>): curveFunctionResult {
    const phase = findPhase(phaseStarts, x)
    const phaseResult = phaseCurves[phase].projectX(x - phaseStarts[phase])

    return {
      secondDerivative: { x, y: phaseResult.secondDerivative.y },
      firstDerivative: { x, y: phaseResult.firstDerivative.y },
      plain: { x, y: phaseResult.plain.y },
      firstIntegral: { x, y: phaseResult.firstIntegral.y },
      secondIntegral: { x, y: phaseResult.secondIntegral.y + positionOffsets[phase] }
    }
  }

  function solveY (y: Readonly<number>): curveFunctionResult {
    if (y === undefined || isNaN(y) || y < 0) { return undefined }

    // The velocity rises and falls along the chain, and the drives dip below the velocity at the catch and peak above the one at the finish,
    // so a velocity occurs in many phases. Like solve(), the earliest solution is returned, so the phases are asked in order
    let firstIntX: number | null = null
    let velocityPhase = 0
    while (firstIntX === null && velocityPhase < phaseCurves.length) {
      const phaseX = phaseCurves[velocityPhase].solveY(y).firstIntegral.x
      if (Number.isFinite(phaseX)) { firstIntX = phaseStarts[velocityPhase] + phaseX }
      velocityPhase++
    }

    return {
      secondDerivative: { x: undefined, y },
      firstDerivative: { x: undefined, y },
      plain: { x: undefined, y },
      firstIntegral: { x: firstIntX, y },
      secondIntegral: { x: solvePosition(y), y }
    }
  }

  /**
   * @returns the moment the second integral, the angular position, reaches y. It skips the search for the first integral of solveY, which asks every
   * phase in turn, as a velocity can occur in any of them
   */
  function solvePosition (y: Readonly<number>): number | null {
    if (y === undefined || isNaN(y) || y < 0) { return null }

    // The second integral increases along the whole chain, as the velocity stays positive
    const phase = findPhase(positionOffsets, y)
    const phaseX = phaseCurves[phase].solveY(y - positionOffsets[phase]).secondIntegral.x
    return Number.isFinite(phaseX) ? phaseStarts[phase] + phaseX : null
  }

  return {
    projectX,
    solveY,
    solvePosition,
    duration: phaseStarts[phaseCurves.length]
  }
}

/**
 * @description The impulses a flywheel sensor produces along the chain: one each time a magnet passes, so at equal steps in angular position.
 * currentDt holds the time between impulses as the engine is fed with it, including the noise. The other series hold the truth at each impulse,
 * as the noise only disturbs the measured timing, not the flywheel itself
 */
export function createImpulseStream (chain: Readonly<curveChain>, impulsesPerRevolution: Readonly<number>, noise: Readonly<fuzzingFunction>): impulseStream {
  const angleBetweenImpulses = 2 * Math.PI / impulsesPerRevolution
  const endPosition = chain.projectX(chain.duration).secondIntegral.y
  const currentDt: number[] = []
  const cleanCurrentDt: number[] = []
  const time: number[] = []
  const angularPosition: number[] = []
  const angularVelocity: number[] = []
  const angularAcceleration: number[] = []

  let impulse = 1
  let previousTime = 0
  while (impulse * angleBetweenImpulses <= endPosition) {
    const position = impulse * angleBetweenImpulses
    const impulseTime = chain.solvePosition(position) as number
    const flywheelState = chain.projectX(impulseTime)
    const cleanDt = impulseTime - previousTime
    // The datapoint numbering of the noise starts at 0 with the first currentDt, like in the earlier testers
    currentDt.push(noise.currentDt(impulse - 1, cleanDt))
    cleanCurrentDt.push(cleanDt)
    time.push(impulseTime)
    angularPosition.push(position)
    angularVelocity.push(flywheelState.firstIntegral.y)
    angularAcceleration.push(flywheelState.plain.y)
    previousTime = impulseTime
    impulse++
  }

  return {
    currentDt,
    cleanCurrentDt,
    time,
    angularPosition,
    angularVelocity,
    angularAcceleration
  }
}

/**
 * None Fuzzing function, adding no noise at all
 */
const noNoise: fuzzingFunction = {
  X: function noneXFuzzing (datapointnumber: Readonly<number>, previousTupple: Readonly<cartesianCoordinates>, inputTupple: Readonly<cartesianCoordinates>): cartesianCoordinates {
    return {
      x: inputTupple.x,
      y: inputTupple.y
    }
  },

  Y: function noneYFuzzing (datapointnumber: Readonly<number>, previousTupple: Readonly<cartesianCoordinates>, inputTupple: Readonly<cartesianCoordinates>): cartesianCoordinates {
    return {
      x: inputTupple.x,
      y: inputTupple.y
    }
  },

  currentDt: function noneCurrentDtFuzzing (datapointnumber: Readonly<number>, inputValue: Readonly<number>): number {
    return inputValue
  }
}

const randomNoise: fuzzingFunction = {
  /**
   * Fuzzing function, adding the random noise of randomNoise.currentDt to the x coordinates (typically time)
   */
  X: function randomXFuzzing (datapointnumber: Readonly<number>, previousTupple: Readonly<cartesianCoordinates>, inputTupple: Readonly<cartesianCoordinates>): cartesianCoordinates {
    const cleanDeltaX = inputTupple.x - previousTupple.x
    const noisyDeltaX = randomNoise.currentDt(datapointnumber, cleanDeltaX)
    const noisyX = (inputTupple.x - cleanDeltaX) + noisyDeltaX

    return {
      x: noisyX,
      y: inputTupple.y
    }
  },

  /**
   * Fuzzing function, adding the random noise of randomNoise.currentDt to the y coordinates (typically distance)
   */
  Y: function randomYFuzzing (datapointnumber: Readonly<number>, previousTupple: Readonly<cartesianCoordinates>, inputTupple: Readonly<cartesianCoordinates>): cartesianCoordinates {
    const cleanDeltaY = inputTupple.y - previousTupple.y
    const noisyDeltaY = randomNoise.currentDt(datapointnumber, cleanDeltaY)
    const noisyY = (inputTupple.y - cleanDeltaY) + noisyDeltaY

    return {
      x: inputTupple.x,
      y: noisyY
    }
  },

  /**
   * Fuzzing function, adding random noise to currentDt, with a factor between 0.9975 and 1.0025 (so +/-0.25%)
   * On the stroke chain of the theoretical model, stroke detection still finds every stroke at this level but not at +/-0.375%, so the noise tests
   * the regressions about as hard as the chain allows.
   * The 499 values outnumber the impulses of the longest recovery (478, in the dwell), and as 499 is a prime they don't line up with the six magnets.
   * So no regression, and no magnet's regressor in the cyclic error filter, sees the same noise twice
   */
  currentDt: function randomCurrentDtFuzzing (datapointnumber: Readonly<number>, inputValue: Readonly<number>): number {
    const maxNoiseLevel: number = 0.005
    const noiseVector: number[] = [0.362983358, 0.902896489, 0.195344252, 0.191309386, 0.736501025, 0.574923769, 0.678981554, 0.593413437, 0.33778425, 0.614321004, 0.11326172, 0.723371145, 0.43558542, 0.011992049, 0.913996445, 0.374276223, 0.713016154, 0.856803369, 0.344422239, 0.792627396, 0.144031064, 0.000106465, 0.216884612, 0.579060805, 0.707127774, 0.62039499, 0.573938716, 0.118905112, 0.140309774, 0.890857353, 0.3045947, 0.455922878, 0.539650891, 0.696400456, 0.631535821, 0.43863799, 0.716106011, 0.057274705, 0.487315805, 0.543589339, 0.651457884, 0.478043557, 0.673418293, 0.579425411, 0.344787352, 0.637331257, 0.620442629, 0.337341089, 0.127770611, 0.873241783, 0.302428492, 0.618533511, 0.146278373, 0.992357621, 0.021143278, 0.652834146, 0.850446503, 0.96763327, 0.171495787, 0.067086148, 0.126048085, 0.392876801, 0.481635464, 0.496808532, 0.75088968, 0.640720152, 0.252829348, 0.475315871, 0.487929901, 0.878802548, 0.169031209, 0.775708512, 0.782393113, 0.054553823, 0.792227725, 0.298634223, 0.112782097, 0.75732495, 0.852059951, 0.255772567, 0.658055404, 0.687396323, 0.144175617, 0.472735884, 0.792772287, 0.78732956, 0.675745635, 0.984115497, 0.981068176, 0.895400418, 0.976099858, 0.806882916, 0.179217502, 0.644991762, 0.023241968, 0.338141824, 0.764955944, 0.243711021, 0.262124759, 0.275138547, 0.426470026, 0.90353044, 0.938974817, 0.896970947, 0.340240997, 0.193329066, 0.563078515, 0.144400878, 0.596341162, 0.025370292, 0.542794913, 0.724600256, 0.18701935, 0.134240648, 0.460929134, 0.158915534, 0.334504504, 0.131729969, 0.173066402, 0.541094597, 0.011735444, 0.769915639, 0.988328633, 0.192912171, 0.583446718, 0.585939006, 0.779331413, 0.292934888, 0.550694634, 0.967938884, 0.476899836, 0.969116934, 0.312248856, 0.577913356, 0.101094981, 0.253867678, 0.167910262, 0.045804364, 0.286601277, 0.1044386, 0.281578512, 0.552648542, 0.218595901, 0.361034531, 0.386424148, 0.732405762, 0.842441079, 0.808704801, 0.987198908, 0.567754243, 0.58135886, 0.060248792, 0.857424889, 0.262499387, 0.542997437, 0.951833958, 0.213962481, 0.415178053, 0.507222186, 0.675799333, 0.401518955, 0.739986828, 0.821932361, 0.477800077, 0.596611138, 0.284780314, 0.464645421, 0.30989232, 0.253516253, 0.888072303, 0.955062399, 0.328091806, 0.808854395, 0.107733438, 0.993440704, 0.181659007, 0.77047131, 0.832626567, 0.833690049, 0.229227539, 0.367808547, 0.853840116, 0.345695299, 0.16400746, 0.713146352, 0.442394906, 0.768502671, 0.571540503, 0.564692492, 0.863232764, 0.217365739, 0.439635916, 0.619812114, 0.216397699, 0.879572123, 0.585654277, 0.634554473, 0.203350806, 0.943951474, 0.143816024, 0.422633578, 0.050684335, 0.48181302, 0.37741383, 0.02183084, 0.854054728, 0.437990722, 0.874479279, 0.871145637, 0.505606427, 0.272539648, 0.441377645, 0.997833217, 0.411643151, 0.122925196, 0.390676246, 0.305441617, 0.603980489, 0.213242871, 0.560615381, 0.153609928, 0.21089333, 0.690975003, 0.953720141, 0.194610111, 0.100641291, 0.60591204, 0.632009685, 0.290116729, 0.590551913, 0.568390426, 0.318131446, 0.91230499, 0.54437896, 0.349025256, 0.910257482, 0.469726415, 0.714051267, 0.295239962, 0.800777428, 0.620166061, 0.007962859, 0.793733903, 0.891374105, 0.116874839, 0.188293208, 0.915864768, 0.438834594, 0.151330618, 0.16182481, 0.250647407, 0.709893748, 0.824332173, 0.192109897, 0.60181369, 0.913113564, 0.85393636, 0.994788604, 0.913538254, 0.911489152, 0.697480171, 0.563538993, 0.876142398, 0.572210875, 0.115460277, 0.327948691, 0.153553482, 0.54923141, 0.139299452, 0.825315109, 0.7208511, 0.695542967, 0.430078712, 0.412074067, 0.434737432, 0.190949259, 0.509050397, 0.445271023, 0.23874758, 0.451110664, 0.011592885, 0.788327683, 0.450971646, 0.235784065, 0.403211686, 0.565207995, 0.104522425, 0.171622123, 0.881660485, 0.605290687, 0.512090312, 0.727721795, 0.109650406, 0.810311859, 0.016374184, 0.763728552, 0.206143356, 0.963536558, 0.732606809, 0.399167088, 0.387913068, 0.233914216, 0.210369392, 0.211772001, 0.517342708, 0.82198116, 0.163599356, 0.40347689, 0.975131613, 0.509913988, 0.888632898, 0.951480166, 0.131513664, 0.337046086, 0.643099418, 0.16577609, 0.246023454, 0.019607566, 0.623464031, 0.321465172, 0.307226942, 0.61148815, 0.741163954, 0.112635461, 0.473526876, 0.925129062, 0.939129901, 0.030456753, 0.889562674, 0.290524184, 0.520496171, 0.555204239, 0.977662717, 0.096725945, 0.979387019, 0.126780461, 0.493523117, 0.133897992, 0.852611427, 0.099952158, 0.762811296, 0.987920219, 0.675942886, 0.895246997, 0.574440469, 0.849404277, 0.422585122, 0.487018364, 0.546978605, 0.297818913, 0.02472992, 0.548144233, 0.355996259, 0.270671193, 0.786298045, 0.35812899, 0.511702748, 0.182157366, 0.389952029, 0.47478908, 0.57854487, 0.660909541, 0.78342235, 0.865012961, 0.75926641, 0.999938234, 0.154622874, 0.703816772, 0.15288216, 0.75633998, 0.099600376, 0.233844154, 0.582015996, 0.080653281, 0.548189228, 0.396649695, 0.664863246, 0.05856963, 0.300956493, 0.012131355, 0.802148089, 0.750684935, 0.94708412, 0.47977264, 0.130820026, 0.381591425, 0.245257873, 0.665917046, 0.711129515, 0.12615641, 0.995254146, 0.942656107, 0.101916589, 0.397394595, 0.422042486, 0.638626301, 0.129075715, 0.645983161, 0.885347595, 0.509255817, 0.874556018, 0.583386403, 0.011298746, 0.569124664, 0.024376479, 0.423951366, 0.616999239, 0.575525044, 0.545933193, 0.979043458, 0.565616942, 0.323012973, 0.534762592, 0.043817802, 0.393969137, 0.845722646, 0.489899212, 0.286032188, 0.889386689, 0.209146068, 0.538551292, 0.60716498, 0.656054355, 0.019702997, 0.474883179, 0.982596489, 0.970388545, 0.136192472, 0.169831933, 0.03126392, 0.229637227, 0.561259414, 0.14993438, 0.068687666, 0.773877968, 0.157252344, 0.923758517, 0.777083311, 0.169621373, 0.337942974, 0.763470067, 0.367290223, 0.591099267, 0.080469347, 0.556993872, 0.883495685, 0.525152198, 0.356135351, 0.696015105, 0.153455705, 0.385748113, 0.150201061, 0.571910053, 0.648511056, 0.632025819, 0.089318041, 0.81276269, 0.427789958, 0.894352604, 0.449802529, 0.910595232, 0.286881506, 0.646545711, 0.7237956, 0.224490669, 0.15192837, 0.251676733, 0.519461003, 0.725441304, 0.374274076, 0.984851999, 0.97859797, 0.479073035, 0.03918642, 0.005963825, 0.37846729, 0.246395228, 0.957242165, 0.829719246, 0.470586054, 0.904086778, 0.201369806, 0.627218761, 0.690191072, 0.330055145, 0.964504601, 0.297846927, 0.381248698, 0.623035978, 0.979777324, 0.968594817, 0.323222931, 0.674474347, 0.26769985, 0.283650676, 0.006381271, 0.248899356, 0.955370322, 0.481465202]
    const noise = (1 - (maxNoiseLevel / 2)) + (maxNoiseLevel * noiseVector[datapointnumber % noiseVector.length])

    return (inputValue * noise)
  }
}

const systematicNoise: fuzzingFunction = {
  X: function systematicXFuzzing (datapointnumber: Readonly<number>, previousTupple: Readonly<cartesianCoordinates>, inputTupple: Readonly<cartesianCoordinates>): cartesianCoordinates {
    const cleanDeltaX = inputTupple.x - previousTupple.x
    const noisyDeltaX = systematicNoise.currentDt(datapointnumber, cleanDeltaX)
    const noisyX = (inputTupple.x - cleanDeltaX) + noisyDeltaX

    return {
      x: noisyX,
      y: inputTupple.y
    }
  },

  Y: function systematicYFuzzing (datapointnumber: Readonly<number>, previousTupple: Readonly<cartesianCoordinates>, inputTupple: Readonly<cartesianCoordinates>): cartesianCoordinates {
    const cleanDeltaY = inputTupple.y - previousTupple.y
    const noisyDeltaY = systematicNoise.currentDt(datapointnumber, cleanDeltaY)
    const noisyY = (inputTupple.y - cleanDeltaY) + noisyDeltaY

    return {
      x: inputTupple.x,
      y: noisyY
    }
  },

  /**
   * Fuzzing function, adding the systematic error of six unevenly placed magnets
   * A misplaced magnet lengthens one interval at the expense of the next, but together the six intervals still make up exactly one rotation.
   * So the deviations add up to zero, and the noise doesn't change the time of a rotation
   */
  currentDt: function systematicCurrentDtFuzzing (datapointnumber: Readonly<number>, inputValue: Readonly<number>): number {
    let result: number = NaN
    switch (datapointnumber % 6) {
      case 0:
        result = 1.0125 * inputValue
        break
      case 1:
        result = 1.025 * inputValue
        break
      case 2:
        result = 1.0125 * inputValue
        break
      case 3:
        result = 0.9875 * inputValue
        break
      case 4:
        result = 0.975 * inputValue
        break
      case 5:
        result = 0.9875 * inputValue
        break
      // No default
    }
    return result
  }
}

/**
 *  randomPlusSystematic Fuzzing function, adding both Random and systematic noise to the datapoints
 */
const systematicPlusRandomNoise: fuzzingFunction = {
  X: function randomPlusSystematicXFuzzing (datapointnumber: Readonly<number>, previousTupple: Readonly<cartesianCoordinates>, inputTupple: Readonly<cartesianCoordinates>): cartesianCoordinates {
    return randomNoise.X(datapointnumber, previousTupple, systematicNoise.X(datapointnumber, previousTupple, inputTupple))
  },

  Y: function randomPlusSystematicYFuzzing (datapointnumber: Readonly<number>, previousTupple: Readonly<cartesianCoordinates>, inputTupple: Readonly<cartesianCoordinates>): cartesianCoordinates {
    return randomNoise.Y(datapointnumber, previousTupple, systematicNoise.Y(datapointnumber, previousTupple, inputTupple))
  },

  currentDt: function randomPlusSystematicCurrentDtFuzzing (datapointnumber: Readonly<number>, inputValue: Readonly<number>): number {
    return randomNoise.currentDt(datapointnumber, systematicNoise.currentDt(datapointnumber, inputValue))
  }
}

export const fuzzing: fuzzingFunctions = {
  noNoise,
  randomNoise,
  systematicNoise,
  systematicPlusRandomNoise
}

/**
 * @description projects x in a * x^4 + b * x^3 + c * x^2 + d * x + e = y
 */
function project (a: Readonly<number>, b: Readonly<number>, c: Readonly<number>, d: Readonly<number>, e: Readonly<number>, x: Readonly<number>): number | null {
  if (a === undefined || b === undefined || c === undefined || d === undefined || e === undefined || x === undefined) { return [] }
  const result = (a * Math.pow(x, 4)) + (b * Math.pow(x, 3)) + (c * Math.pow(x, 2)) + (d * x) + e
  return result
}

/**
 * @description Solver for the general case a * x^4 + b * x^3 + c * x^2 + d * x + e = y
 * @returns the real solution closest to zero, within the domain
 */
function solve (a: Readonly<number>, b: Readonly<number>, c: Readonly<number>, d: Readonly<number>, e: Readonly<number>, y: Readonly<number>, xMin: Readonly<number>, xMax: Readonly<number>): number | null {
  if (a === undefined || b === undefined || c === undefined || d === undefined || e === undefined || y === undefined) { return null }

  // The bracketed search is used for all degrees: the closed-form solutions lose double roots (where the slope is zero),
  // and place roots at piece boundaries and domain edges just outside the domain
  const roots: number[] = solveQuartic(a, b, c, d, e, y, xMin, xMax)

  let closestRoot: number | null = null
  for (let index = 0; index < roots.length; index++) {
    if (roots[index] >= xMin && roots[index] <= xMax && (closestRoot === null || Math.abs(roots[index]) < Math.abs(closestRoot))) {
      closestRoot = roots[index]
    }
  }
  return closestRoot
}

/**
 * @description Solver for a first integral (a cubic, so a is 0) whose slope changes sign within the domain: the velocity dips after the catch and peaks
 * before the finish, so a velocity can occur more than once. The domain is split where the slope is zero, so each part is monotone and holds at most one solution
 * @returns the earliest solution within the domain
 */
function solveEarliest (a: Readonly<number>, b: Readonly<number>, c: Readonly<number>, d: Readonly<number>, e: Readonly<number>, y: Readonly<number>, xMin: Readonly<number>, xMax: Readonly<number>): number | null {
  const bounds: number[] = [xMin]
  const turningPoints = quadraticRoots(3 * b, 2 * c, d)
  for (let index = 0; index < turningPoints.length; index++) {
    if (turningPoints[index] > xMin && turningPoints[index] < xMax) {
      bounds.push(turningPoints[index])
    }
  }
  bounds.push(xMax)

  // Values at the ends of a part carry rounding errors, so they are accepted within a small margin
  const margin = 1e-9
  for (let part = 0; part < bounds.length - 1; part++) {
    const startValue = project(a, b, c, d, e, bounds[part])
    const endValue = project(a, b, c, d, e, bounds[part + 1])
    if (y >= Math.min(startValue, endValue) - margin && y <= Math.max(startValue, endValue) + margin) {
      const root = solve(a, b, c, d, e, y, bounds[part], bounds[part + 1])
      if (root !== null) { return root }
    }
  }
  return null
}

/**
 * @description The real roots of quadratic * x^2 + linear * x + constant = 0, in ascending order
 */
function quadraticRoots (quadratic: Readonly<number>, linear: Readonly<number>, constant: Readonly<number>): number[] {
  if (quadratic === 0) {
    if (linear === 0) { return [] }
    return [-constant / linear]
  }
  const discriminant = linear * linear - 4 * quadratic * constant
  if (discriminant < 0) { return [] }
  const firstRoot = (-linear - Math.sqrt(discriminant)) / (2 * quadratic)
  const secondRoot = (-linear + Math.sqrt(discriminant)) / (2 * quadratic)
  return [Math.min(firstRoot, secondRoot), Math.max(firstRoot, secondRoot)]
}

/**
 * @description The inverse of the spin-down under air drag of cleanSimulatorRecovery and cleanSimulatorDwell, within the domain of each
 */
function solveSpinDown (y: Readonly<number>, duration: Readonly<number>): curveFunctionResult {
  if (y === undefined || isNaN(y) || y < 0) { return undefined }

  // Values at the ends of the domain carry rounding errors, so they are accepted within a small margin
  const margin = 1e-9
  let firstIntX: number | null = (1 / y - 7396 / 971157) * 5005 / 6
  if (firstIntX < -margin || firstIntX > duration + margin) {
    firstIntX = null
  } else {
    firstIntX = Math.min(Math.max(firstIntX, 0), duration)
  }

  return {
    secondDerivative: { x: undefined, y },
    firstDerivative: { x: undefined, y },
    plain: { x: undefined, y },
    firstIntegral: { x: firstIntX, y },
    secondIntegral: { x: solveSpinDownPosition(y, duration), y }
  }
}

/**
 * @description The inverse of the position of the spin-down of cleanSimulatorRecovery and cleanSimulatorDwell, within the domain of each
 */
function solveSpinDownPosition (y: Readonly<number>, duration: Readonly<number>): number | null {
  if (y === undefined || isNaN(y) || y < 0) { return null }

  // Values at the ends of the domain carry rounding errors, so they are accepted within a small margin
  const margin = 1e-9
  const secondIntX: number = (Math.exp(6 / 5005 * y) - 1) * 1682590 / 264861
  if (secondIntX < -margin || secondIntX > duration + margin) { return null }
  return Math.min(Math.max(secondIntX, 0), duration)
}

/**
 * @description The real roots of a * x^4 + b * x^3 + c * x^2 + d * x + e = y within [xMin, xMax], in ascending order.
 * Each root is found by bisection on an interval where the residual (the quartic minus y) changes sign, and polished with Newton's method.
 */
function solveQuartic (
  a: Readonly<number>,
  b: Readonly<number>,
  c: Readonly<number>,
  d: Readonly<number>,
  e: Readonly<number>,
  y: Readonly<number>,
  xMin: Readonly<number>,
  xMax: Readonly<number>,
  samples: number = 2000
): number[] {
  if (a === undefined || b === undefined || c === undefined || d === undefined || e === undefined || y === undefined) { return [] }

  const nearZero = 1e-12

  function residual (x: number): number {
    return (a * x ** 4) + (b * x ** 3) + (c * x ** 2) + (d * x) + e - y
  }

  function slope (x: number): number {
    return (4 * a * x ** 3) + (3 * b * x ** 2) + (2 * c * x) + d
  }

  const roots: number[] = []

  const residualAtMin = residual(xMin)
  const residualAtMax = residual(xMax)

  // A root at an edge of the domain doesn't show as a sign change
  if (Math.abs(residualAtMin) < nearZero) { roots.push(xMin) }
  if (Math.abs(residualAtMax) < nearZero && xMax !== xMin) { roots.push(xMax) }

  if (residualAtMin * residualAtMax < 0) {
    // Bisecting the whole domain finds a single root, which is all there is on a monotone curve, like a second integral or a part solveEarliest passes
    let lowerBound = xMin
    let upperBound = xMax
    let residualAtLowerBound = residualAtMin

    for (let bisection = 0; bisection < 80; bisection++) {
      const midpoint = 0.5 * (lowerBound + upperBound)
      const residualAtMidpoint = residual(midpoint)

      if (Math.abs(residualAtMidpoint) < nearZero) {
        lowerBound = midpoint
        upperBound = midpoint
        break
      }

      if (residualAtLowerBound * residualAtMidpoint <= 0) {
        upperBound = midpoint
      } else {
        lowerBound = midpoint
        residualAtLowerBound = residualAtMidpoint
      }
    }

    let root = 0.5 * (lowerBound + upperBound)

    for (let newtonIteration = 0; newtonIteration < 20; newtonIteration++) {
      const slopeAtRoot = slope(root)
      if (Math.abs(slopeAtRoot) < nearZero) { break }
      const newtonStep = residual(root) / slopeAtRoot
      // A step outside the domain would make solve() discard a valid root
      if (root - newtonStep < xMin || root - newtonStep > xMax) { break }
      root -= newtonStep
      if (Math.abs(newtonStep) <= 1e-12 * (1 + Math.abs(root))) { break }
    }

    if (root >= xMin - 1e-9 && root <= xMax + 1e-9) {
      roots.push(root)
    }
  } else {
    // Without a sign change over the whole domain, the curve can still cross y an even number of times, so the domain is scanned for sign changes
    let previousSampleX = xMin
    let residualAtPreviousSample = residualAtMin
    const sampleWidth = (xMax - xMin) / samples

    for (let sample = 1; sample <= samples; sample++) {
      const sampleX = (sample === samples) ? xMax : xMin + sample * sampleWidth
      const residualAtSample = residual(sampleX)

      if (Math.abs(residualAtSample) < nearZero) {
        roots.push(sampleX)
      } else if (residualAtPreviousSample * residualAtSample < 0) {
        let lowerBound = previousSampleX
        let upperBound = sampleX
        let residualAtLowerBound = residualAtPreviousSample

        for (let bisection = 0; bisection < 60; bisection++) {
          const midpoint = 0.5 * (lowerBound + upperBound)
          const residualAtMidpoint = residual(midpoint)

          if (Math.abs(residualAtMidpoint) < nearZero) {
            lowerBound = midpoint
            upperBound = midpoint
            break
          }

          if (residualAtLowerBound * residualAtMidpoint <= 0) {
            upperBound = midpoint
          } else {
            lowerBound = midpoint
            residualAtLowerBound = residualAtMidpoint
          }
        }

        let root = 0.5 * (lowerBound + upperBound)

        for (let newtonIteration = 0; newtonIteration < 20; newtonIteration++) {
          const slopeAtRoot = slope(root)
          if (Math.abs(slopeAtRoot) < nearZero) { break }
          const newtonStep = residual(root) / slopeAtRoot
          if (root - newtonStep < xMin || root - newtonStep > xMax) { break }
          root -= newtonStep
          if (Math.abs(newtonStep) <= 1e-12 * (1 + Math.abs(root))) { break }
        }

        if (root >= xMin - 1e-9 && root <= xMax + 1e-9) {
          roots.push(root)
        }
      }

      previousSampleX = sampleX
      residualAtPreviousSample = residualAtSample
    }
  }

  // The root at xMax is added before the others, and Newton's method can move a root out of its interval, so the roots are sorted before
  // the duplicates are removed
  for (let index = 1; index < roots.length; index++) {
    const root = roots[index]
    let position = index - 1
    while (position >= 0 && roots[position] > root) {
      roots[position + 1] = roots[position]
      position--
    }
    roots[position + 1] = root
  }

  const distinctRoots: number[] = []
  for (let index = 0; index < roots.length; index++) {
    if (distinctRoots.length === 0 || Math.abs(roots[index] - distinctRoots[distinctRoots.length - 1]) > 1e-7) {
      distinctRoots.push(roots[index])
    }
  }

  return distinctRoots
}
