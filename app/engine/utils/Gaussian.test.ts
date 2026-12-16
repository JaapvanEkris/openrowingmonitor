/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file Tests of the Gaussian weight function, which weighs the datapoints of a flank in the MovingWindowRegressor:
 * - The weights at every 1/8 of the half window in the domains -1 to +1, -10 to +10 and 100 to 120, also when the window shifts between them
 * - Init failures: no window, a window of zero width and a reversed window, and the recovery from a reversed window
 * - Input_01: invalid and infinite x values
 * - Window_01 and _02: windows with invalid or infinite edges, also after a valid window, and the recovery from them
 * - Edges_01: the edges belong to the window, the next representable values outside it don't
 * - Reference_01: 200 seeded windows, at every 1/16 of the half window, against exp(-0.5 * distance^2), and just outside them
 * - Precision_01: a window of 0.25 seconds an hour into a session
 *
 * At a distance of k/8 of the half window from the middle, the weight is exp(-0.5 * (k / 8)^2), which the literals below are exactly
 *
 * Test coverage:
 *  - Statement coverage: 100%
 *  - Branch coverge: 100%
 *  - Function coverage: 100%
 *  - Line coverage: 100%
 */
// @vitest-environment node
import { test, assert, describe } from 'vitest'
import { createGaussianWeightFunction } from './Gaussian.ts'
import type { GaussianWeight } from './Gaussian.ts'

describe('Basic test of Gaussian filter', () => {
/**
 * Test of the weight function in the basic -1 to +1 domain
 */
  test('Test of weight function for basic -1 to +1 domain', () => {
    const gaussianWeight = createGaussianWeightFunction()
    gaussianWeight.setWindowWidth(-1, 1)
    testWeight(gaussianWeight, -1.125, 0)
    testWeight(gaussianWeight, -1, 0.6065306597126334)
    testWeight(gaussianWeight, -0.875, 0.6819407511903481)
    testWeight(gaussianWeight, -0.75, 0.7548396019890073)
    testWeight(gaussianWeight, -0.625, 0.8225775623986646)
    testWeight(gaussianWeight, -0.5, 0.8824969025845955)
    testWeight(gaussianWeight, -0.375, 0.9321024923595276)
    testWeight(gaussianWeight, -0.25, 0.9692332344763441)
    testWeight(gaussianWeight, -0.125, 0.9922179382602435)
    testWeight(gaussianWeight, 0, 1)
    testWeight(gaussianWeight, 0.125, 0.9922179382602435)
    testWeight(gaussianWeight, 0.25, 0.9692332344763441)
    testWeight(gaussianWeight, 0.375, 0.9321024923595276)
    testWeight(gaussianWeight, 0.5, 0.8824969025845955)
    testWeight(gaussianWeight, 0.625, 0.8225775623986646)
    testWeight(gaussianWeight, 0.75, 0.7548396019890073)
    testWeight(gaussianWeight, 0.875, 0.6819407511903481)
    testWeight(gaussianWeight, 1, 0.6065306597126334)
    testWeight(gaussianWeight, 1.125, 0)
  })

  /**
   * Test of the weight function in the -10 to +10 domain
   */
  test('Test of weight function for basic -10 to +10 domain', () => {
    const gaussianWeight = createGaussianWeightFunction()
    gaussianWeight.setWindowWidth(-10, 10)
    testWeight(gaussianWeight, -11.25, 0)
    testWeight(gaussianWeight, -10, 0.6065306597126334)
    testWeight(gaussianWeight, -8.75, 0.6819407511903481)
    testWeight(gaussianWeight, -7.5, 0.7548396019890073)
    testWeight(gaussianWeight, -6.25, 0.8225775623986646)
    testWeight(gaussianWeight, -5, 0.8824969025845955)
    testWeight(gaussianWeight, -3.75, 0.9321024923595276)
    testWeight(gaussianWeight, -2.5, 0.9692332344763441)
    testWeight(gaussianWeight, -1.25, 0.9922179382602435)
    testWeight(gaussianWeight, 0, 1)
    testWeight(gaussianWeight, 1.25, 0.9922179382602435)
    testWeight(gaussianWeight, 2.5, 0.9692332344763441)
    testWeight(gaussianWeight, 3.75, 0.9321024923595276)
    testWeight(gaussianWeight, 5, 0.8824969025845955)
    testWeight(gaussianWeight, 6.25, 0.8225775623986646)
    testWeight(gaussianWeight, 7.5, 0.7548396019890073)
    testWeight(gaussianWeight, 8.75, 0.6819407511903481)
    testWeight(gaussianWeight, 10, 0.6065306597126334)
    testWeight(gaussianWeight, 11.25, 0)
  })

  /**
   * Test of the weight function in the 100 to 120 domain
   */
  test('Test of weight function for basic 100 to +120 domain', () => {
    const gaussianWeight = createGaussianWeightFunction()
    gaussianWeight.setWindowWidth(100, 120)
    testWeight(gaussianWeight, 98.75, 0)
    testWeight(gaussianWeight, 100, 0.6065306597126334)
    testWeight(gaussianWeight, 101.25, 0.6819407511903481)
    testWeight(gaussianWeight, 102.5, 0.7548396019890073)
    testWeight(gaussianWeight, 103.75, 0.8225775623986646)
    testWeight(gaussianWeight, 105, 0.8824969025845955)
    testWeight(gaussianWeight, 106.25, 0.9321024923595276)
    testWeight(gaussianWeight, 107.5, 0.9692332344763441)
    testWeight(gaussianWeight, 108.75, 0.9922179382602435)
    testWeight(gaussianWeight, 110, 1)
    testWeight(gaussianWeight, 111.25, 0.9922179382602435)
    testWeight(gaussianWeight, 112.5, 0.9692332344763441)
    testWeight(gaussianWeight, 113.75, 0.9321024923595276)
    testWeight(gaussianWeight, 115, 0.8824969025845955)
    testWeight(gaussianWeight, 116.25, 0.8225775623986646)
    testWeight(gaussianWeight, 117.5, 0.7548396019890073)
    testWeight(gaussianWeight, 118.75, 0.6819407511903481)
    testWeight(gaussianWeight, 120, 0.6065306597126334)
    testWeight(gaussianWeight, 121.25, 0)
  })
})

describe('Behaviour of Gaussian filter with shifting domain', () => {
/**
 * Test of the weight function in the basic -1 to +1 domain
 */
  test('Test of weight function for basic -1 to +1 domain, then -10 to +10, then 100 to 120', () => {
    const gaussianWeight = createGaussianWeightFunction()
    gaussianWeight.setWindowWidth(-1, 1)
    testWeight(gaussianWeight, -1.125, 0)
    testWeight(gaussianWeight, -1, 0.6065306597126334)
    testWeight(gaussianWeight, -0.875, 0.6819407511903481)
    testWeight(gaussianWeight, -0.75, 0.7548396019890073)
    testWeight(gaussianWeight, -0.625, 0.8225775623986646)
    testWeight(gaussianWeight, -0.5, 0.8824969025845955)
    testWeight(gaussianWeight, -0.375, 0.9321024923595276)
    testWeight(gaussianWeight, -0.25, 0.9692332344763441)
    testWeight(gaussianWeight, -0.125, 0.9922179382602435)
    testWeight(gaussianWeight, 0, 1)
    testWeight(gaussianWeight, 0.125, 0.9922179382602435)
    testWeight(gaussianWeight, 0.25, 0.9692332344763441)
    testWeight(gaussianWeight, 0.375, 0.9321024923595276)
    testWeight(gaussianWeight, 0.5, 0.8824969025845955)
    testWeight(gaussianWeight, 0.625, 0.8225775623986646)
    testWeight(gaussianWeight, 0.75, 0.7548396019890073)
    testWeight(gaussianWeight, 0.875, 0.6819407511903481)
    testWeight(gaussianWeight, 1, 0.6065306597126334)
    testWeight(gaussianWeight, 1.125, 0)

    gaussianWeight.setWindowWidth(-10, 10)
    testWeight(gaussianWeight, -11.25, 0)
    testWeight(gaussianWeight, -10, 0.6065306597126334)
    testWeight(gaussianWeight, -8.75, 0.6819407511903481)
    testWeight(gaussianWeight, -7.5, 0.7548396019890073)
    testWeight(gaussianWeight, -6.25, 0.8225775623986646)
    testWeight(gaussianWeight, -5, 0.8824969025845955)
    testWeight(gaussianWeight, -3.75, 0.9321024923595276)
    testWeight(gaussianWeight, -2.5, 0.9692332344763441)
    testWeight(gaussianWeight, -1.25, 0.9922179382602435)
    testWeight(gaussianWeight, 0, 1)
    testWeight(gaussianWeight, 1.25, 0.9922179382602435)
    testWeight(gaussianWeight, 2.5, 0.9692332344763441)
    testWeight(gaussianWeight, 3.75, 0.9321024923595276)
    testWeight(gaussianWeight, 5, 0.8824969025845955)
    testWeight(gaussianWeight, 6.25, 0.8225775623986646)
    testWeight(gaussianWeight, 7.5, 0.7548396019890073)
    testWeight(gaussianWeight, 8.75, 0.6819407511903481)
    testWeight(gaussianWeight, 10, 0.6065306597126334)
    testWeight(gaussianWeight, 11.25, 0)

    gaussianWeight.setWindowWidth(100, 120)
    testWeight(gaussianWeight, 98.75, 0)
    testWeight(gaussianWeight, 100, 0.6065306597126334)
    testWeight(gaussianWeight, 101.25, 0.6819407511903481)
    testWeight(gaussianWeight, 102.5, 0.7548396019890073)
    testWeight(gaussianWeight, 103.75, 0.8225775623986646)
    testWeight(gaussianWeight, 105, 0.8824969025845955)
    testWeight(gaussianWeight, 106.25, 0.9321024923595276)
    testWeight(gaussianWeight, 107.5, 0.9692332344763441)
    testWeight(gaussianWeight, 108.75, 0.9922179382602435)
    testWeight(gaussianWeight, 110, 1)
    testWeight(gaussianWeight, 111.25, 0.9922179382602435)
    testWeight(gaussianWeight, 112.5, 0.9692332344763441)
    testWeight(gaussianWeight, 113.75, 0.9321024923595276)
    testWeight(gaussianWeight, 115, 0.8824969025845955)
    testWeight(gaussianWeight, 116.25, 0.8225775623986646)
    testWeight(gaussianWeight, 117.5, 0.7548396019890073)
    testWeight(gaussianWeight, 118.75, 0.6819407511903481)
    testWeight(gaussianWeight, 120, 0.6065306597126334)
    testWeight(gaussianWeight, 121.25, 0)
  })
})

describe('Test of init-failures of Gaussian filter', () => {
/**
 * Test of the weight function in the basic -1 to +1 domain
 */
  test('Test of weight function WITHOUT setting the window', () => {
    const gaussianWeight = createGaussianWeightFunction()
    testWeight(gaussianWeight, -1.125, undefined)
    testWeight(gaussianWeight, -1, undefined)
    testWeight(gaussianWeight, -0.875, undefined)
    testWeight(gaussianWeight, -0.75, undefined)
    testWeight(gaussianWeight, -0.625, undefined)
    testWeight(gaussianWeight, -0.5, undefined)
    testWeight(gaussianWeight, -0.375, undefined)
    testWeight(gaussianWeight, -0.25, undefined)
    testWeight(gaussianWeight, -0.125, undefined)
    testWeight(gaussianWeight, 0, undefined)
    testWeight(gaussianWeight, 0.125, undefined)
    testWeight(gaussianWeight, 0.25, undefined)
    testWeight(gaussianWeight, 0.375, undefined)
    testWeight(gaussianWeight, 0.5, undefined)
    testWeight(gaussianWeight, 0.625, undefined)
    testWeight(gaussianWeight, 0.75, undefined)
    testWeight(gaussianWeight, 0.875, undefined)
    testWeight(gaussianWeight, 1, undefined)
    testWeight(gaussianWeight, 1.125, undefined)
  })

  test('Test of weight function for basic 0 to 0 domain', () => {
    const gaussianWeight = createGaussianWeightFunction()
    gaussianWeight.setWindowWidth(0, 0)
    testWeight(gaussianWeight, -1.125, undefined)
    testWeight(gaussianWeight, -1, undefined)
    testWeight(gaussianWeight, -0.875, undefined)
    testWeight(gaussianWeight, -0.75, undefined)
    testWeight(gaussianWeight, -0.625, undefined)
    testWeight(gaussianWeight, -0.5, undefined)
    testWeight(gaussianWeight, -0.375, undefined)
    testWeight(gaussianWeight, -0.25, undefined)
    testWeight(gaussianWeight, -0.125, undefined)
    testWeight(gaussianWeight, 0, undefined)
    testWeight(gaussianWeight, 0.125, undefined)
    testWeight(gaussianWeight, 0.25, undefined)
    testWeight(gaussianWeight, 0.375, undefined)
    testWeight(gaussianWeight, 0.5, undefined)
    testWeight(gaussianWeight, 0.625, undefined)
    testWeight(gaussianWeight, 0.75, undefined)
    testWeight(gaussianWeight, 0.875, undefined)
    testWeight(gaussianWeight, 1, undefined)
    testWeight(gaussianWeight, 1.125, undefined)
  })

  test('Test of weight function for basic +1 to -1 domain', () => {
    const gaussianWeight = createGaussianWeightFunction()
    gaussianWeight.setWindowWidth(1, -1)
    testWeight(gaussianWeight, -1.125, undefined)
    testWeight(gaussianWeight, -1, undefined)
    testWeight(gaussianWeight, -0.875, undefined)
    testWeight(gaussianWeight, -0.75, undefined)
    testWeight(gaussianWeight, -0.625, undefined)
    testWeight(gaussianWeight, -0.5, undefined)
    testWeight(gaussianWeight, -0.375, undefined)
    testWeight(gaussianWeight, -0.25, undefined)
    testWeight(gaussianWeight, -0.125, undefined)
    testWeight(gaussianWeight, 0, undefined)
    testWeight(gaussianWeight, 0.125, undefined)
    testWeight(gaussianWeight, 0.25, undefined)
    testWeight(gaussianWeight, 0.375, undefined)
    testWeight(gaussianWeight, 0.5, undefined)
    testWeight(gaussianWeight, 0.625, undefined)
    testWeight(gaussianWeight, 0.75, undefined)
    testWeight(gaussianWeight, 0.875, undefined)
    testWeight(gaussianWeight, 1, undefined)
    testWeight(gaussianWeight, 1.125, undefined)
  })

  test('Test of recovery of the weight function for basic -1 to +1 domain, then +1 to -1 (a failure), then 100 to 120', () => {
    const gaussianWeight = createGaussianWeightFunction()
    gaussianWeight.setWindowWidth(-1, 1)
    testWeight(gaussianWeight, -1.125, 0)
    testWeight(gaussianWeight, -1, 0.6065306597126334)
    testWeight(gaussianWeight, -0.875, 0.6819407511903481)
    testWeight(gaussianWeight, -0.75, 0.7548396019890073)
    testWeight(gaussianWeight, -0.625, 0.8225775623986646)
    testWeight(gaussianWeight, -0.5, 0.8824969025845955)
    testWeight(gaussianWeight, -0.375, 0.9321024923595276)
    testWeight(gaussianWeight, -0.25, 0.9692332344763441)
    testWeight(gaussianWeight, -0.125, 0.9922179382602435)
    testWeight(gaussianWeight, 0, 1)
    testWeight(gaussianWeight, 0.125, 0.9922179382602435)
    testWeight(gaussianWeight, 0.25, 0.9692332344763441)
    testWeight(gaussianWeight, 0.375, 0.9321024923595276)
    testWeight(gaussianWeight, 0.5, 0.8824969025845955)
    testWeight(gaussianWeight, 0.625, 0.8225775623986646)
    testWeight(gaussianWeight, 0.75, 0.7548396019890073)
    testWeight(gaussianWeight, 0.875, 0.6819407511903481)
    testWeight(gaussianWeight, 1, 0.6065306597126334)
    testWeight(gaussianWeight, 1.125, 0)

    gaussianWeight.setWindowWidth(1, -1)
    testWeight(gaussianWeight, -1.125, undefined)
    testWeight(gaussianWeight, -1, undefined)
    testWeight(gaussianWeight, -0.875, undefined)
    testWeight(gaussianWeight, -0.75, undefined)
    testWeight(gaussianWeight, -0.625, undefined)
    testWeight(gaussianWeight, -0.5, undefined)
    testWeight(gaussianWeight, -0.375, undefined)
    testWeight(gaussianWeight, -0.25, undefined)
    testWeight(gaussianWeight, -0.125, undefined)
    testWeight(gaussianWeight, 0, undefined)
    testWeight(gaussianWeight, 0.125, undefined)
    testWeight(gaussianWeight, 0.25, undefined)
    testWeight(gaussianWeight, 0.375, undefined)
    testWeight(gaussianWeight, 0.5, undefined)
    testWeight(gaussianWeight, 0.625, undefined)
    testWeight(gaussianWeight, 0.75, undefined)
    testWeight(gaussianWeight, 0.875, undefined)
    testWeight(gaussianWeight, 1, undefined)
    testWeight(gaussianWeight, 1.125, undefined)

    gaussianWeight.setWindowWidth(100, 120)
    testWeight(gaussianWeight, 98.75, 0)
    testWeight(gaussianWeight, 100, 0.6065306597126334)
    testWeight(gaussianWeight, 101.25, 0.6819407511903481)
    testWeight(gaussianWeight, 102.5, 0.7548396019890073)
    testWeight(gaussianWeight, 103.75, 0.8225775623986646)
    testWeight(gaussianWeight, 105, 0.8824969025845955)
    testWeight(gaussianWeight, 106.25, 0.9321024923595276)
    testWeight(gaussianWeight, 107.5, 0.9692332344763441)
    testWeight(gaussianWeight, 108.75, 0.9922179382602435)
    testWeight(gaussianWeight, 110, 1)
    testWeight(gaussianWeight, 111.25, 0.9922179382602435)
    testWeight(gaussianWeight, 112.5, 0.9692332344763441)
    testWeight(gaussianWeight, 113.75, 0.9321024923595276)
    testWeight(gaussianWeight, 115, 0.8824969025845955)
    testWeight(gaussianWeight, 116.25, 0.8225775623986646)
    testWeight(gaussianWeight, 117.5, 0.7548396019890073)
    testWeight(gaussianWeight, 118.75, 0.6819407511903481)
    testWeight(gaussianWeight, 120, 0.6065306597126334)
    testWeight(gaussianWeight, 121.25, 0)
  })
})

describe('Test of invalid input of the Gaussian filter', () => {
  // An infinite x lies outside every finite window
  test('Input_01: Weights of invalid and infinite x values in the -1 to +1 domain', () => {
    const gaussianWeight = createGaussianWeightFunction()
    gaussianWeight.setWindowWidth(-1, 1)
    testWeight(gaussianWeight, NaN, undefined)
    testWeight(gaussianWeight, undefined as unknown as number, undefined)
    testWeight(gaussianWeight, Infinity, 0)
    testWeight(gaussianWeight, -Infinity, 0)
    testWeight(gaussianWeight, 0, 1)
  })

  test('Window_01: Windows with an invalid edge, also after a valid window, and the recovery from them', () => {
    const gaussianWeight = createGaussianWeightFunction()
    gaussianWeight.setWindowWidth(NaN, 1)
    testWeight(gaussianWeight, 0, undefined)
    gaussianWeight.setWindowWidth(-1, 1)
    testWeight(gaussianWeight, 0, 1)
    gaussianWeight.setWindowWidth(-1, NaN)
    testWeight(gaussianWeight, 0, undefined)
    gaussianWeight.setWindowWidth(-1, 1)
    gaussianWeight.setWindowWidth(undefined as unknown as number, 1)
    testWeight(gaussianWeight, 0, undefined)
    gaussianWeight.setWindowWidth(-1, 1)
    gaussianWeight.setWindowWidth(-1, undefined as unknown as number)
    testWeight(gaussianWeight, 0, undefined)
    gaussianWeight.setWindowWidth(100, 120)
    testWeight(gaussianWeight, 110, 1)
    testWeight(gaussianWeight, 120, 0.6065306597126334)
  })

  // An infinite edge would make every weight NaN, so it counts as an invalid window
  test('Window_02: Windows with an infinite edge, also after a valid window, and the recovery from them', () => {
    const gaussianWeight = createGaussianWeightFunction()
    gaussianWeight.setWindowWidth(0, Infinity)
    testWeight(gaussianWeight, 5, undefined)
    gaussianWeight.setWindowWidth(-1, 1)
    testWeight(gaussianWeight, 0, 1)
    gaussianWeight.setWindowWidth(-Infinity, 0)
    testWeight(gaussianWeight, -5, undefined)
    gaussianWeight.setWindowWidth(-1, 1)
    gaussianWeight.setWindowWidth(-Infinity, Infinity)
    testWeight(gaussianWeight, 0, undefined)
    gaussianWeight.setWindowWidth(100, 120)
    testWeight(gaussianWeight, 110, 1)
    testWeight(gaussianWeight, 120, 0.6065306597126334)
  })
})

describe('Test of the edges of the window of the Gaussian filter', () => {
  // The spacing between representable numbers is 2^-52 just below 2 and 2^-46 just below 128
  test('Edges_01: The edges belong to the window, the next representable values outside it don\'t', () => {
    const gaussianWeight = createGaussianWeightFunction()
    gaussianWeight.setWindowWidth(-1, 1)
    testWeight(gaussianWeight, -1, 0.6065306597126334)
    testWeight(gaussianWeight, -1 - Math.pow(2, -52), 0)
    testWeight(gaussianWeight, 1, 0.6065306597126334)
    testWeight(gaussianWeight, 1 + Math.pow(2, -52), 0)
    gaussianWeight.setWindowWidth(100, 120)
    testWeight(gaussianWeight, 100, 0.6065306597126334)
    testWeight(gaussianWeight, 100 - Math.pow(2, -46), 0)
    testWeight(gaussianWeight, 120, 0.6065306597126334)
    testWeight(gaussianWeight, 120 + Math.pow(2, -46), 0)
  })
})

/**
 * The window edges and half widths are multiples of 1/8, so the middle and every point at k/16 of the half window from it are exact, and the
 * normalised distance is exactly k / 16. The weight then has to be exactly exp(-0.5 * (k / 16)^2), on both sides of the middle
 */
describe('Test of the Gaussian filter against its definition', () => {
  test('Reference_01: 200 seeded windows starting between -1000 and 1000, at every 1/16 of the half window and just outside the window', () => {
    const gaussianWeight = createGaussianWeightFunction()
    const random = createSeededRandom(1)
    let window = 0
    while (window < 200) {
      const begin = (Math.floor(random.next() * 16001) - 8000) / 8
      const halfLength = (1 + Math.floor(random.next() * 800)) / 8
      const middle = begin + halfLength
      gaussianWeight.setWindowWidth(begin, middle + halfLength)
      let step = 0
      while (step <= 16) {
        const expectedValue = Math.exp(-0.5 * Math.pow(step / 16, 2))
        testWeight(gaussianWeight, middle - (step * halfLength / 16), expectedValue)
        testWeight(gaussianWeight, middle + (step * halfLength / 16), expectedValue)
        step++
      }
      testWeight(gaussianWeight, begin - (halfLength / 16), 0)
      testWeight(gaussianWeight, middle + halfLength + (halfLength / 16), 0)
      window++
    }
  })
})

/**
 * An hour into a session, the times carry a rounding of about 4.5e-13 seconds (the spacing of representable numbers near 3600), which is
 * 3.6e-12 of a half window of 0.125 seconds. At 101 points across the window, the weights deviated at most 1.6e-12 from exp(-0.5 * distance^2)
 */
describe('Test of the precision of the Gaussian filter', () => {
  test('Precision_01: A window of 0.25 seconds an hour into a session', () => {
    const gaussianWeight = createGaussianWeightFunction()
    const begin = 3600.123456789
    const end = 3600.373456789
    const halfLength = (end - begin) / 2
    gaussianWeight.setWindowWidth(begin, end)
    let step = 0
    while (step <= 50) {
      const distance = step / 50
      const expectedValue = Math.exp(-0.5 * Math.pow(distance, 2))
      testWeightCloseTo(gaussianWeight, begin + halfLength + (distance * halfLength), expectedValue, 1e-11)
      testWeightCloseTo(gaussianWeight, begin + halfLength - (distance * halfLength), expectedValue, 1e-11)
      step++
    }
  })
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

function testWeight (weightFunction: Readonly<GaussianWeight>, xValue: Readonly<number>, expectedValue: Readonly<number | undefined>): void {
  assert.strictEqual(weightFunction.weight(xValue), expectedValue, `Weight should be ${expectedValue} at x = ${xValue}, is ${weightFunction.weight(xValue)}`)
}

function testWeightCloseTo (weightFunction: Readonly<GaussianWeight>, xValue: Readonly<number>, expectedValue: Readonly<number>, relativeTolerance: Readonly<number>): void {
  assert.closeTo(weightFunction.weight(xValue) as number, expectedValue, expectedValue * relativeTolerance, `Weight should be ${expectedValue} at x = ${xValue} within ${relativeTolerance * 100}%, is ${weightFunction.weight(xValue)}`)
}
