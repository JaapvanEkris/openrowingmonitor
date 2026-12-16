'use strict'
/**
 * @copyright [OpenRowingMonitor]{@link https://github.com/JaapvanEkris/openrowingmonitor}
 *
 * @file The FullTSQuadraticSeries is a datatype that represents a Quadratic Series. It allows
 * values to be retrieved (like a FiFo buffer, or Queue) but it also includes
 * a Theil-Sen Quadratic Regressor to determine the coefficients of this dataseries.
 *
 * At creation its maximum length is set. After the buffer is filled, the oldest will be pushed
 * out of the buffer automatically.
 *
 * A key constraint is to prevent heavy calculations at the end of a stroke (due to large
 * array based curve fitting), which might be performed on a Pi zero or Zero 2W
 *
 * In order to prevent unneccessary calculations, this implementation uses lazy evaluation,
 * so it will calculate the B, C and goodnessOfFit only when needed, as many uses only
 * (first) need the first and second direvative.
 *
 * The Theil-Senn implementation uses concepts that are described here:
 * https://stats.stackexchange.com/questions/317777/theil-sen-estimator-for-polynomial,
 *
 * The coefficient A of three datapoints is their second divided difference, which is the leading coefficient of the parabola through them:
 * - C. de Boor, Divided Differences, Surveys in Approximation Theory 1 (2005), 46-69, section 1, https://arxiv.org/abs/math/0502036
 * - R.L. Burden and J.D. Faires, Numerical Analysis, chapter 3, section "Divided Differences"
 */

import { createSeries } from './Series.ts'
import { createTSLinearSeries } from './TSLinearSeries.ts'
import { createLabelledBinarySearchTree } from './BinarySearchTree.ts'

import loglevel from 'loglevel'
const log = loglevel.getLogger('RowingEngine')

// ---------------------------------------------------------------------------
// Public interface
// ---------------------------------------------------------------------------

export interface TSQuadraticSeries {
  push(x: Readonly<number>, y: Readonly<number>, w?: Readonly<number>): void
  readonly X: Series
  readonly Y: Series
  length(): number
  firstDerivativeAtPosition(position?: Readonly<number>): number | undefined
  secondDerivativeAtPosition(position?: Readonly<number>): number | undefined
  slope(x: Readonly<number>): number | undefined
  intercept(x: Readonly<number>): number | undefined
  coefficientA(): number | undefined
  coefficientB(): number | undefined
  coefficientC(): number | undefined
  goodnessOfFit(): number | undefined
  localGoodnessOfFit(position: Readonly<number>): number | undefined
  projectX(x: Readonly<number>): number | undefined
  reliable(): boolean | undefined
  reset(): void
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

/**
 * @param {integer} maxSeriesLength - the maximum length of the quadratic series, 0 for unlimited
 *  _B, _C, _goodnessOfFit, _localScale use null as a "needs recalculation" sentinel
 * so that calculateB/C/goodnessOfFit are lazy and skipped when already fresh.
 */
export function createTSQuadraticSeries (maxSeriesLength: Readonly<number> = 0): TSQuadraticSeries {
  const X: Series = createSeries(maxSeriesLength)
  const Y: Series = createSeries(maxSeriesLength)
  const weight: Series = createSeries(maxSeriesLength)
  const WY: Series = createSeries(maxSeriesLength)
  const A: BinarySearchTree = createLabelledBinarySearchTree()
  const linearResidu: TSLinearSeries = createTSLinearSeries(maxSeriesLength)
  let _A: number = 0
  let _B: number | null = 0
  let _C: number | null = 0
  let _goodnessOfFit: number | null = 0
  let _localScale: number | null = 0

  /**
   * @param {float} x - the x value of the datapoint
   * @param {float} y - the y value of the datapoint
   * @param {float} w - the optional weight of the datapoint (default = 1, an invalid or negative weight counts as 0.01)
   * Invariant: BinarySearchTree A contains all calculated a's (as in the general formula y = a * x^2 + b * x + c),
   * where the a's are labeled in the BinarySearchTree with their Xi when they BEGIN in the point (Xi, Yi)
   */
  /* eslint-disable max-statements -- A lot of variables have to be set */
  function push (x: Readonly<number>, y: Readonly<number>, w: Readonly<number> = 1): void {
    if (x === undefined || isNaN(x) || y === undefined || isNaN(y)) { return }
    // A negative weight has no meaning in a weighted regression, so it counts as an invalid weight
    if (w === undefined || isNaN(w) || w < 0) { w = 0.01 }

    if (maxSeriesLength > 0 && X.length() >= maxSeriesLength) {
      // The maximum of the array has been reached, so when pushing the new datapoint (x,y), the array will get shifted,
      // thus we have to remove all the A's that start with the old position X0 BEFORE this value gets thrown away
      A.remove(X.get(0))
    }

    X.push(x)
    Y.push(y)
    weight.push(w)
    WY.push(w * y)
    _A = 0
    _B = 0
    _C = 0
    _goodnessOfFit = 0
    _localScale = 0

    if (X.length() >= 3) {
      // There are now at least three datapoints in the X and Y arrays, so let's calculate the A portion belonging for the new datapoint via Quadratic Theil-Sen regression
      let i: number = 0
      let j: number = 0

      // First we calculate the A for the formula
      let combinedweight: number = 0
      let coeffA: number = 1
      while (i < X.length() - 2) {
        j = i + 1
        while (j < X.length() - 1) {
          combinedweight = weight.get(i) * weight.get(j) * w
          coeffA = calculateA(i, j, X.length() - 1)
          A.push(X.get(i), coeffA, combinedweight)
          j++
        }
        i++
      }
      _A = A.weightedMedian()

      // We invalidate the linearResidu, B, C, and goodnessOfFit, as this will trigger a recalculate when they are needed
      linearResidu.reset()
      _B = null
      _C = null
      _goodnessOfFit = null
      _localScale = null
    }
  }
  /* eslint-enable max-statements */

  /**
   * @param {integer} position - the position in the flank of the requested value (default = 0)
   * @returns {float} the first derivative of the quadratic function y = a x^2 + b x + c, undefined for a position that doesn't exist
   */
  function firstDerivativeAtPosition (position: Readonly<number> = 0): number | undefined {
    // X.get returns undefined for every position that doesn't exist: negative, beyond the end of the series or not a whole number
    const positionX: number | undefined = X.get(position)
    if (X.length() >= 3 && positionX !== undefined && A.reliableWeighted()) {
      calculateB()
      if (linearResidu.reliable()) {
        return ((_A * 2 * positionX) + _B)
      } else {
        return undefined
      }
    } else {
      return undefined
    }
  }

  /**
   * @param {integer} position - the position in the flank of the requested value (default = 0)
   * @returns {float} the second derivative of the quadratic function y = a x^2 + b x + c, undefined for a position that doesn't exist
   */
  function secondDerivativeAtPosition (position: Readonly<number> = 0): number | undefined {
    // The second derivative is the same at every position, but like the other functions it only answers for a position that exists
    if (X.length() >= 3 && X.get(position) !== undefined && A.reliableWeighted()) {
      return (_A * 2)
    } else {
      return undefined
    }
  }

  /**
   * @param {float} x - the x value of the requested slope
   * @returns {float} the slope of the quadratic function at x
   */
  function slope (x: Readonly<number>): number {
    if (X.length() >= 3 && A.reliableWeighted()) {
      calculateB()
      if (linearResidu.reliable()) {
        return ((_A * 2 * x) + _B)
      } else {
        return undefined
      }
    } else {
      return undefined
    }
  }

  /**
   * @param {float} x - the x value of the requested slope
   * @returns {float} the intercept of the linear approaximation
   */
  function intercept (x: Readonly<number>): number | undefined {
    if (X.length() >= 3 && A.reliableWeighted()) {
      calculateB()
      calculateC()
      if (linearResidu.reliable()) {
        return projectX(x) - (slope(x) * x)
      } else {
        return undefined
      }
    } else {
      return undefined
    }
  }

  /**
   * @returns {float} the (quadratic) coefficient a of the quadratic function y = a x^2 + b x + c
   */
  function coefficientA (): number | undefined {
    if (X.length() >= 3 && A.reliableWeighted()) {
      return _A
    } else {
      return undefined
    }
  }

  /**
   * @returns {float} the (linear) coefficient b of the quadratic function y = a x^2 + b x + c
   */
  function coefficientB (): number | undefined {
    if (X.length() >= 3 && A.reliableWeighted()) {
      calculateB()
      if (linearResidu.reliable()) {
        return _B
      } else {
        return undefined
      }
    } else {
      return undefined
    }
  }

  /**
   * @returns {float} the (intercept) coefficient c of the quadratic function y = a x^2 + b x + c
   */
  function coefficientC (): number | undefined {
    if (X.length() >= 3 && A.reliableWeighted()) {
      calculateB()
      calculateC()
      if (linearResidu.reliable()) {
        return _C
      } else {
        return undefined
      }
    } else {
      return undefined
    }
  }

  /**
   * @returns {integer} the length of the stored series
   */
  function length (): number {
    return X.length()
  }

  /**
   * @returns {float} the R^2 as a global goodness of fit indicator
   */
  function goodnessOfFit (): number | undefined {
    if (X.length() < 3 || !A.reliableWeighted()) { return undefined }
    let i: number = 0
    let sse: number = 0
    let sst: number = 0
    if (_goodnessOfFit === null) {
      calculateB()
      calculateC()
      // Without a fit of the linear residu there is no curve to compare the datapoints with. Otherwise SSE and SST would both stay 0, which
      // would report a perfect fit
      if (!linearResidu.reliable()) { return undefined }
      const weightedAverageY: number = WY.sum() / weight.sum()

      while (i < X.length()) {
        sse += weight.get(i) * Math.pow(Y.get(i) - projectX(X.get(i)), 2)
        sst += weight.get(i) * Math.pow(Y.get(i) - weightedAverageY, 2)
        i++
      }

      switch (true) {
        case (sse === 0):
          _goodnessOfFit = 1
          break
        case (sse > sst):
          // This is a pretty bad fit as the error is bigger than just using the line for the average y as intercept
          _goodnessOfFit = 0.01
          break
        case (sst !== 0):
          // The minimum of 0.01 also applies just below SSE = SST, so a worse fit never scores higher
          _goodnessOfFit = Math.max(1 - (sse / sst), 0.01)
          break
        default:
          // When SST = 0, R2 isn't defined
          _goodnessOfFit = 0.01
      }

      // Calculated once per fit, as localGoodnessOfFit is called for many positions after each push. Scaling with the sum of the weights
      // keeps the result independent of the overall level of the weights. Unless it is held at 0.01, the goodness of fit is 1 - SSE / SST, and
      // log1p keeps the precision of its logarithm close to a perfect fit, where the scale tends to -(sum of the weights) / SST. A perfect fit
      // uses that limit, so a datapoint off the curve (which can only have weight 0) still scores by its distance relative to the spread of y,
      // as it does close to a perfect fit. When SST is 0 as well, the limit is -Infinity, and such a datapoint gets the minimum of 0.01
      switch (true) {
        case (sse > 0 && _goodnessOfFit > 0.01):
          _localScale = (weight.sum() * Math.log1p(-sse / sst)) / sse
          break
        case (sse > 0):
          _localScale = (weight.sum() * Math.log(_goodnessOfFit)) / sse
          break
        case (sst > 0):
          _localScale = -weight.sum() / sst
          break
        default:
          _localScale = -Infinity
      }
    }
    return _goodnessOfFit
  }

  /**
   * @param {integer} position - the position whose local goodness of fit is requested
   * @returns {float} the local goodness of fit, between 0.01 and 1, whose geometric mean over the series, weighted with the datapoint weights, equals
   * the goodnessOfFit; undefined for a position that doesn't exist
   */
  function localGoodnessOfFit (position: Readonly<number>): number | undefined {
    if (_localScale === null) {
      // Force the recalculation of the _localScale
      goodnessOfFit()
    }
    // X.get and Y.get return undefined for every position that doesn't exist: negative, beyond the end of the series or not a whole number
    const positionX: number | undefined = X.get(position)
    const positionY: number | undefined = Y.get(position)
    if (X.length() >= 3 && positionX !== undefined && positionY !== undefined && A.reliableWeighted() && linearResidu.reliable()) {
      // The datapoint's own weight isn't applied to its error, as a datapoint with weight 0 would then score 1 whatever its distance to the curve
      const squaredError: number = Math.pow((positionY - projectX(positionX)), 2)
      // A datapoint on the curve scores 1, also when the scale is -Infinity, where 0 * -Infinity would give NaN
      if (squaredError === 0) { return 1 }
      // The exponential stays within (0, 1] and falls monotonically without clamping; like goodnessOfFit it stays at or above 0.01, so no point gets a zero weight downstream
      return Math.max(Math.exp(squaredError * (_localScale as number)), 0.01)
    } else {
      return undefined
    }
  }

  /**
   * @param {float} x - the x value to be projected
   * @returns {float} the resulting y value when projected via the quadratic function
   */
  function projectX (x: Readonly<number>): number | undefined {
    if (X.length() >= 3 && A.reliableWeighted()) {
      calculateB()
      calculateC()
      if (linearResidu.reliable()) {
        return ((_A * x * x) + ((_B as number) * x) + (_C as number))
      } else {
        return undefined
      }
    } else {
      return undefined
    }
  }

  /**
   * @param {integer} pointOne - The position in the series of the first datapoint for the quadratic coefficient calculation
   * @param {integer} pointTwo - The position in the series of the second datapoint for the quadratic coefficient calculation
   * @param {integer} pointThree - The position in the series of the third datapoint for the quadratic coefficient calculation
   * @returns {float} the coefficient A of the parabola through the three points: their second divided difference
   * @description The algebraically identical Lagrange form multiplies absolute times with absolute angular positions. As both grow during
   * a session, subtracting these products loses precision, while the divided differences only use differences between nearby datapoints.
   * For the references, see the file header.
   */
  function calculateA (pointOne: Readonly<number>, pointTwo: Readonly<number>, pointThree: Readonly<number>): number | undefined {
    if (
      X.get(pointOne) !== X.get(pointTwo) &&
      X.get(pointOne) !== X.get(pointThree) &&
      X.get(pointTwo) !== X.get(pointThree)
    ) {
      return (
        ((Y.get(pointThree) - Y.get(pointTwo)) / (X.get(pointThree) - X.get(pointTwo))) -
        ((Y.get(pointTwo) - Y.get(pointOne)) / (X.get(pointTwo) - X.get(pointOne)))
      ) / (X.get(pointThree) - X.get(pointOne))
    } else {
      log.error('TS Quadratic Regressor, Division by zero prevented in CalculateA!')
      return undefined
    }
  }

  /**
   * @description Calculates the linear slope of the residual and stores it in _B.
   * Only runs when _B is null (dirty), saving CPU when only _A is needed.
   */
  function calculateB (): void {
    if (_B === null) {
      if (X.length() >= 3 && A.reliableWeighted()) {
        fillLinearResidu()
        if (linearResidu.reliable()) {
          _B = linearResidu.slope()
        } else {
          _B = undefined
        }
      } else {
        _B = undefined
      }
    }
  }

  /**
   * @description Calculates the intercept of the residual and stores it in _C.
   * Only runs when _C is null (dirty), saving CPU when only slope is needed.
   */
  function calculateC (): void {
    if (_C === null) {
      if (X.length() >= 3 && A.reliableWeighted()) {
        fillLinearResidu()
        _C = linearResidu.intercept()
      } else {
        _C = undefined
      }
    }
  }

  /**
   * @description Fills linearResidu with (x, y - A*x^2) pairs when it is empty.
   */
  function fillLinearResidu (): void {
    if (linearResidu.length() === 0) {
      let i: number = 0
      while (i < X.length()) {
        linearResidu.push(X.get(i), Y.get(i) - (_A * Math.pow(X.get(i), 2)), weight.get(i))
        i++
      }
    }
  }

  /**
   * @returns {boolean} whether the quadratic regression should be considered reliable to produce results
   */
  function reliable (): boolean {
    return (X.length() >= 3 && A.reliableWeighted())
  }

  /**
   * @description Clears all data and resets state.
   */
  function reset (): void {
    if (X.length() > 0) {
      X.reset()
      Y.reset()
      weight.reset()
      WY.reset()
      A.reset()
      linearResidu.reset()
      _A = 0
      _B = 0
      _C = 0
      _goodnessOfFit = 0
      _localScale = 0
    }
  }

  return {
    push,
    X,
    Y,
    firstDerivativeAtPosition,
    secondDerivativeAtPosition,
    slope,
    coefficientA,
    coefficientB,
    coefficientC,
    intercept,
    length,
    goodnessOfFit,
    localGoodnessOfFit,
    projectX,
    reliable,
    reset
  }
}
