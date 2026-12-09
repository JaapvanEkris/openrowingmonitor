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
 *  _B, _C, _sst, _goodnessOfFit use null as a "needs recalculation" sentinel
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
  let _sst: number | null = 0
  let _goodnessOfFit: number | null = 0

  /**
   * @param {float} x - the x value of the datapoint
   * @param {float} y - the y value of the datapoint
   * @param {float} w - the optional weight of the datapoint (defaults to 1)
   * Invariant: BinarySearchTree A contains all calculated a's (as in the general formula y = a * x^2 + b * x + c),
   * where the a's are labeled in the BinarySearchTree with their Xi when they BEGIN in the point (Xi, Yi)
   */
  /* eslint-disable max-statements -- A lot of variables have to be set */
  function push (x: Readonly<number>, y: Readonly<number>, w: Readonly<number> = 1): void {
    if (x === undefined || isNaN(x) || y === undefined || isNaN(y) || w === undefined || isNaN(w)) { return }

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
    _sst = 0
    _goodnessOfFit = 0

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
      _sst = null
      _goodnessOfFit = null
    }
  }
  /* eslint-enable max-statements */

  /**
   * @param {integer} position - the position in the flank of the requested value (default = 0)
   * @returns {float} the first derivative of the quadratic function y = a x^2 + b x + c
   */
  function firstDerivativeAtPosition (position: Readonly<number> = 0): number | undefined {
    if (X.length() >= 3 && position < X.length() && A.reliableWeighted()) {
      calculateB()
      if (linearResidu.reliable()) {
        return ((_A * 2 * X.get(position)) + _B)
      } else {
        return undefined
      }
    } else {
      return undefined
    }
  }

  /**
   * @param {integer} position - the position in the flank of the requested value (default = 0)
   * @returns {float} the second derivative of the quadratic function y = a x^2 + b x + c
   */
  function secondDerivativeAtPosition (position: Readonly<number> = 0): number | undefined {
    if (X.length() >= 3 && position < X.length() && A.reliableWeighted()) {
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
    if (_goodnessOfFit === null) {
      calculateB()
      calculateC()
      _sst = 0
      const weightedAverageY: number = WY.sum() / weight.sum()

      while (i < X.length() && linearResidu.reliable()) {
        sse += weight.get(i) * Math.pow(Y.get(i) - projectX(X.get(i)), 2)
        _sst += weight.get(i) * Math.pow(Y.get(i) - weightedAverageY, 2)
        i++
      }

      switch (true) {
        case (sse === 0):
          _goodnessOfFit = 1
          break
        case (sse > _sst):
          // This is a pretty bad fit as the error is bigger than just using the line for the average y as intercept
          _goodnessOfFit = 0.01
          break
        case (_sst !== 0):
          _goodnessOfFit = 1 - (sse / _sst)
          break
        default:
          // When _SST = 0, R2 isn't defined
          _goodnessOfFit = 0.01
      }
    }
    return _goodnessOfFit
  }

  /**
   * @param {integer} position - the position whose local goodness of fit is requested
   * @returns {float} the local R^2 as a local goodness of fit indicator
   */
  function localGoodnessOfFit (position: Readonly<number>): number | undefined {
    if (_sst === null) {
      // Force the recalculation of the _sst if not yet calculated
      goodnessOfFit()
    }
    if (X.length() >= 3 && position < X.length() && A.reliableWeighted() && linearResidu.reliable()) {
      // Weighted like the SSE and SST in goodnessOfFit, as an unweighted error makes the result depend on the overall level of the weights
      const weightedSquaredError: number = weight.get(position) * Math.pow((Y.get(position) - projectX(X.get(position))), 2)
      /* eslint-disable no-unreachable -- rather be systematic and add a break in all case statements */
      switch (true) {
        case (weightedSquaredError === 0):
          return 1
          break
        case (weightedSquaredError > (_sst as number)):
          // This is a pretty bad fit as the error is bigger than just using the line for the average y as intercept
          return 0.01
          break
        case ((_sst as number) !== 0):
          return Math.min(Math.max(1 - ((weightedSquaredError * X.length()) / (_sst as number)), 0), 1)
          break
        default:
          // When _SST = 0, localGoodnessOfFit isn't defined
          return 0.01
      }
      /* eslint-enable no-unreachable */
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
