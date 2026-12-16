'use strict'
/**
 * @copyright [OpenRowingMonitor]{@link https://github.com/JaapvanEkris/openrowingmonitor}
 *
 * @file The TSLinearSeries is a datatype that represents a Weighted Linear Series. It allows
 * values to be retrieved (like a FiFo buffer, or Queue) but it also includes
 * a Weighted Theil-Sen estimator Linear Regressor to determine the slope of this timeseries.
 *
 * At creation its length is determined. After it is filled, the oldest will be pushed
 * out of the queue) automatically. This is a property of the Series object
 *
 * A key constraint is to prevent heavy calculations at the end (due to large
 * array based curve fitting), which might happen on a Pi zero
 *
 * In order to prevent unneccessary calculations, this implementation uses lazy evaluation,
 * so it will calculate the intercept and goodnessOfFit only when needed, as many uses only
 * (first) need the slope.
 *
 * This implementation uses concepts that are described here:
 * https://en.wikipedia.org/wiki/Theil%E2%80%93Sen_estimator
 *
 * The array is ordered such that x[0] is the oldest, and x[x.length-1] is the youngest
 */

import { createSeries } from './Series.ts'
import { createLabelledBinarySearchTree } from './BinarySearchTree.ts'

import loglevel from 'loglevel'
const log = loglevel.getLogger('RowingEngine')

// ---------------------------------------------------------------------------
// Public interface
// ---------------------------------------------------------------------------

export interface TSLinearSeries {
  push(x: Readonly<number>, y: Readonly<number>, w?: Readonly<number>): void
  readonly X: Series
  readonly Y: Series
  readonly weight: Series
  length(): number
  slope(): number | undefined
  intercept(): number | undefined
  coefficientA(): number | undefined
  coefficientB(): number | undefined
  goodnessOfFit(): number | undefined
  localGoodnessOfFit(position: Readonly<number>): number | undefined
  projectX(x: Readonly<number>): number | undefined
  projectY(y: Readonly<number>): number | undefined
  reliable(): boolean
  reset(): void
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

/**
 * @param {integer} maxSeriesLength - the maximum length of the quadratic series, default = 0 for unlimited
 */
export function createTSLinearSeries (maxSeriesLength: Readonly<number> = 0): TSLinearSeries {
  const X: SeriesInterface = createSeries(maxSeriesLength)
  const Y: SeriesInterface = createSeries(maxSeriesLength)
  const weight: SeriesInterface = createSeries(maxSeriesLength)
  const WY: SeriesInterface = createSeries(maxSeriesLength)
  const A: BinarySearchTree = createLabelledBinarySearchTree()

  let _A: number = 0
  let _B: number | null = 0
  let _localScale: number | null = 0
  let _goodnessOfFit: number | null = 0

  /**
   * @param {float} x - the x value of the datapoint
   * @param {float} y - the y value of the datapoint
   * @param {float} w - the optional weight of the datapoint (optional, defaults to 1 for unweighted regression, an invalid or negative weight counts as 0.01)
   * Invariant: BinarySearchTree A contains all calculated a's (as in the general formula y = a * x + b),
   * where the a's are labeled in the BinarySearchTree with their Xi when they BEGIN in the point (Xi, Yi)
   */
  function push (x: Readonly<number>, y: Readonly<number>, w: Readonly<number> = 1): void {
    if (x === undefined || isNaN(x) || y === undefined || isNaN(y)) { return }
    // A negative weight has no meaning in a weighted regression, so it counts as an invalid weight
    if (w === undefined || isNaN(w) || w < 0) { w = 0.01 }

    if (maxSeriesLength > 0 && X.length() >= maxSeriesLength) {
      // The maximum of the array has been reached, so when pushing the x,y the array gets shifted,
      // thus we have to remove the a's belonging to the current position X[0] as well before this value is trashed
      A.remove(X.get(0))
    }

    X.push(x)
    Y.push(y)
    weight.push(w)
    WY.push(w * y)

    // Calculate all the slopes of the newly added point
    if (X.length() > 1) {
      // There are at least two points in the X and Y arrays, so let's add the new datapoint
      let i: number = 0
      let slope: number
      let combinedweight: number
      while (i < X.length() - 1) {
        // Calculate the slope with all preceeding datapoints and X.length() - 1'th datapoint (as the array starts at zero)
        slope = calculateSlope(i, X.length() - 1)
        combinedweight = weight.get(i) * w
        A.push(X.get(i), slope, combinedweight)
        i++
      }
    }

    // Calculate the median of the slopes
    if (A.reliableWeighted()) {
      _A = A.weightedMedian() ?? 0
    } else {
      _A = 0
    }

    // Invalidate the previously calculated intercept and goodnessOfFit. We'll only calculate them if we need them
    _B = null
    _localScale = null
    _goodnessOfFit = null
  }

  /**
   * @returns {float} the slope of the linear function
   */
  function slope (): number | undefined {
    if (X.length() >= 2 && A.reliableWeighted()) {
      return _A
    } else {
      return undefined
    }
  }

  /**
   * @returns {float} the intercept of the linear function
   */
  function intercept (): number | undefined {
    if (X.length() >= 2 && A.reliableWeighted()) {
      calculateIntercept()
      return _B
    } else {
      return undefined
    }
  }

  /**
   * @returns {float} the coefficient a of the linear function y = a * x + b
   */
  function coefficientA (): number | undefined {
    if (X.length() >= 2 && A.reliableWeighted()) {
      return _A
    } else {
      return undefined
    }
  }

  /**
   * @returns {float} the coefficient b of the linear function y = a * x + b
   */
  function coefficientB (): number | undefined {
    if (X.length() >= 2 && A.reliableWeighted()) {
      calculateIntercept()
      return _B
    } else {
      return undefined
    }
  }

  /**
   * @returns {integer} the lenght of the stored series
   */
  function length (): number {
    return X.length()
  }

  /**
   * @returns {float} the R^2 as a global goodness of fit indicator
   * It will automatically recalculate the _goodnessOfFit when it isn't defined
   * This lazy approach is intended to prevent unneccesary calculations, especially when there is a batch of datapoints
   * pushes from the TSQuadratic regressor processing its linear residu
   * @see {@link https://web.maths.unsw.edu.au/~adelle/Garvan/Assays/GoodnessOfFit.html|Goodness-of-Fit Statistics}
   */
  function goodnessOfFit (): number | undefined {
    if (X.length() < 2 || !A.reliableWeighted() || weight.sum() === 0) { return undefined }
    let i: number = 0
    let sse: number = 0
    let sst: number = 0
    calculateIntercept()
    if (_goodnessOfFit === null) {
      // Calculate weighted R^2
      const weightedAverageY: number = WY.sum() / weight.sum()

      while (i < X.length()) {
        const xVal: number | undefined = X.get(i)
        const yVal: number | undefined = Y.get(i)
        const weightVal: number | undefined = weight.get(i)
        if (xVal !== undefined && yVal !== undefined && weightVal !== undefined) {
          sse += weightVal * Math.pow(yVal - projectX(xVal), 2)
          sst += weightVal * Math.pow(yVal - weightedAverageY, 2)
        }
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
      // uses that limit, so a datapoint off the line (which can only have weight 0) still scores by its distance relative to the spread of y,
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
   * @param {integer} position - The position in the series for which the Local Goodness Of Fit has to be calcuated
   * @returns {float} the local goodness of fit, between 0.01 and 1, whose geometric mean over the series, weighted with the datapoint weights, equals the goodnessOfFit
   */
  function localGoodnessOfFit (position: Readonly<number>): number {
    if (_localScale === null) {
      // Force the recalculation of the _localScale
      goodnessOfFit()
    }
    if (X.length() >= 2 && A.reliableWeighted() && position < X.length()) {
      const posXVal: number | undefined = X.get(position)
      const posYVal: number | undefined = Y.get(position)
      if (posXVal !== undefined && posYVal !== undefined) {
        // The datapoint's own weight isn't applied to its error, as a datapoint with weight 0 would then score 1 whatever its distance to the line
        const squaredError: number = Math.pow((posYVal - projectX(posXVal)), 2)
        // A datapoint on the line scores 1, also when the scale is -Infinity, where 0 * -Infinity would give NaN
        if (squaredError === 0) { return 1 }
        // The exponential stays within (0, 1] and falls monotonically without clamping; like goodnessOfFit it stays at or above 0.01, so no point gets a zero weight downstream
        return Math.max(Math.exp(squaredError * (_localScale as number)), 0.01)
      }
    }
    return undefined
  }

  /**
   * @param {float} x - the x value to be projected
   * @returns {float} the resulting y value when projected via the linear function
   */
  function projectX (x: Readonly<number>): number | undefined {
    if (X.length() >= 2 && A.reliableWeighted()) {
      calculateIntercept()
      return (_A * x) + _B
    } else {
      return undefined
    }
  }

  /**
   * @param {float} y - the y value to be solved
   * @returns {float} the resulting x value when solved via the linear function
   */
  function projectY (y: Readonly<number>): number | undefined {
    if (X.length() >= 2 && A.reliableWeighted() && _A !== 0) {
      calculateIntercept()
      return ((y - _B) / _A)
    } else {
      log.error('TS Linear Regressor, attempted a Y-projection while slope was zero!')
      return undefined
    }
  }

  /**
   * @param {integer} pointOne - The position in the series of the first datapoint used for the slope calculation
   * @param {integer} pointTwo - The position in the series of the second datapoint used for the slope calculation
   * @returns {float} the slope of the linear function
   */
  function calculateSlope (pointOne: Readonly<number>, pointTwo: Readonly<number>): number | undefined {
    const xOne: number | undefined = X.get(pointOne)
    const xTwo: number | undefined = X.get(pointTwo)
    const yOne: number | undefined = Y.get(pointOne)
    const yTwo: number | undefined = Y.get(pointTwo)

    if (pointOne !== pointTwo && xOne !== undefined && xTwo !== undefined && xOne !== xTwo && yOne !== undefined && yTwo !== undefined) {
      return ((yTwo - yOne) / (xTwo - xOne))
    } else {
      log.error('TS Linear Regressor, Division by zero prevented!')
      return undefined
    }
  }

  /**
   * @description This helper function calculates the intercept and stores it in _B
   */
  function calculateIntercept (): void {
    // Calculate all the intercepts for the newly added point and the newly calculated A, when needed
    // This function is only called when an intercept is really needed, as this saves a lot of CPU cycles when only a slope suffices
    const B: BinarySearchTree = createLabelledBinarySearchTree()
    if (_B === null) {
      if (X.length() >= 2 && A.reliableWeighted()) {
        // There are at least two points in the X and Y arrays, so let's calculate the intercept
        let i: number = 0
        while (i < X.length()) {
          // Please note, we recreate the B-tree for each newly added datapoint anyway, so the label i isn't relevant
          const xVal: number | undefined = X.get(i)
          const yVal: number | undefined = Y.get(i)
          const weightVal: number | undefined = weight.get(i)
          if (xVal !== undefined && yVal !== undefined && weightVal !== undefined) {
            B.push(i, (yVal - (_A * xVal)), weightVal)
          }
          i++
        }
        _B = B.weightedMedian() ?? 0
      } else {
        _B = 0
      }
    }
    B.reset()
  }

  /**
   * @returns {boolean} whether the linear regression should be considered reliable to produce results
   */
  function reliable (): boolean {
    return (X.length() >= 2 && A.reliableWeighted() && weight.sum() > 0)
  }

  /**
   * @description This function is used for clearing data and state, bringing it back to its original state
   */
  function reset (): void {
    if (X.length() > 0) {
      // There is something to reset
      X.reset()
      Y.reset()
      weight.reset()
      WY.reset()
      A.reset()
      _A = 0
      _B = 0
      _localScale = 0
      _goodnessOfFit = 0
    }
  }

  return {
    push,
    X,
    Y,
    weight,
    slope,
    intercept,
    coefficientA,
    coefficientB,
    length,
    goodnessOfFit,
    localGoodnessOfFit,
    projectX,
    projectY,
    reliable,
    reset
  }
}
