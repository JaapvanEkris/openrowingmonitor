'use strict'
/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file The WLSLinearSeries is a datatype that represents a Linear Series. It allows
 * values to be retrieved (like a FiFo buffer, or Queue) but it also includes
 * a Weighted Linear Regressor to determine the slope, intercept and R^2 of this series
 * of x and y coordinates through Weighted Least Squares Regression.
 *
 * At creation it can be determined that the Series is limited (i.e. after it
 * is filled, the oldest will be pushed out of the queue) or that the series
 * is unlimited (will only expand). The latter is activated by calling the creation with
 * an empty argument.
 *
 * please note that for unlimited series it is up to the calling function to handle resetting
 * the Linear Series when needed through the reset() call.
 *
 * This implementation uses concepts that are described here:
 * https://www.colorado.edu/amath/sites/default/files/attached-files/ch12_0.pdf
 *
 * For weighted least squares:
 * https://en.wikipedia.org/wiki/Weighted_least_squares
 *
 * The variances treat a weight as the inverse of a datapoint's relative variance: residualVariance() is the variance of a datapoint with weight 1.
 * So scaling all weights by the same factor changes the residual variance, but not the variances of the slope and of a projection
 *
 * The regression uses sums around 0 instead of around the averages. When the x values lie far from 0 compared to their spread, terms much larger
 * than the result cancel out, so the slope and intercept lose precision. A denominator, sum of squared errors (SSE) or total sum of squares (SST)
 * within the bound of its rounding error counts as 0, as it can't be told apart from 0
 */
import { createSeries } from './Series.ts'
import type { Series } from './Series.ts'

import loglevel from 'loglevel'
const log = loglevel.getLogger('RowingEngine')

// ---------------------------------------------------------------------------
// Public interface
// ---------------------------------------------------------------------------

export interface WLSLinearSeries {
  readonly X: Series
  readonly Y: Series
  readonly weight: Series
  push(x: Readonly<number>, y: Readonly<number>, w?: Readonly<number>): void
  slope(): number | undefined
  intercept(): number | undefined
  length(): number
  goodnessOfFit(): number | undefined
  residualVariance(): number | undefined
  slopeVariance(): number | undefined
  varianceOfY(): number | undefined
  projectX(x: Readonly<number>): number | undefined
  projectXVariance(x: Readonly<number>): number | undefined
  projectY(y: Readonly<number>): number | undefined
  reliable(): boolean
  reset(): void
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

/**
 * @param maxSeriesLength - the maximum length of the linear series, default = 0 for unlimited
 */
export function createWLSLinearSeries (maxSeriesLength: Readonly<number> = 0): WLSLinearSeries {
  const X: Series = createSeries(maxSeriesLength)
  const weight: Series = createSeries(maxSeriesLength)
  const WX: Series = createSeries(maxSeriesLength)
  const WY: Series = createSeries(maxSeriesLength)
  const WXX: Series = createSeries(maxSeriesLength)
  const WYY: Series = createSeries(maxSeriesLength)
  const WXY: Series = createSeries(maxSeriesLength)
  const Y: Series = createSeries(maxSeriesLength)
  let _weightSum: number = 0
  let _denominator: number = 0
  let _slope: number = 0
  let _intercept: number = 0
  let _goodnessOfFit: number = 0
  let _sse: number = 0
  let _sst: number = 0

  /**
   * @param {float} x - the x value of the datapoint
   * @param {float} y - the y value of the datapoint
   * @param {float} w - the weight of the datapoint, default = 1
   */
  function push (x: Readonly<number>, y: Readonly<number>, w: Readonly<number> = 1): void {
    if (x === undefined || isNaN(x) || y === undefined || isNaN(y)) { return }

    // As in the other series, an invalid or negative weight still counts, but barely
    const _weight: number = (w === undefined || isNaN(w) || w < 0) ? 0.01 : w

    X.push(x)
    Y.push(y)
    weight.push(_weight)
    WX.push(_weight * x)
    WY.push(_weight * y)
    WXX.push(_weight * x * x)
    WYY.push(_weight * y * y)
    WXY.push(_weight * x * y)
    calculateRegression()
  }

  /**
   * @description Calculates the slope, intercept and sums of squares of the datapoints in the series
   */
  function calculateRegression (): void {
    // The series hold at least one datapoint here, so their sums are numbers
    _weightSum = weight.sum() as number
    const weighedXSum: number = WX.sum() as number
    const weighedYSum: number = WY.sum() as number
    const weighedXXSum: number = WXX.sum() as number
    const weighedYYSum: number = WYY.sum() as number
    const weighedXYSum: number = WXY.sum() as number

    // Calculate regression parameters using Weighted Least Squares
    _denominator = (_weightSum * weighedXXSum) - (weighedXSum * weighedXSum)
    // For (nearly) identical x values, rounding leaves a remainder of either sign instead of 0
    if (_denominator <= roundingErrorBound(_weightSum * weighedXXSum)) { _denominator = 0 }
    if (X.length() >= 2 && _denominator !== 0 && _weightSum > 0) {
      _slope = ((_weightSum * weighedXYSum) - (weighedXSum * weighedYSum)) / _denominator
      _intercept = (weighedYSum - (_slope * weighedXSum)) / _weightSum

      // Calculate weighted R^2
      const weighedAverageY: number = weighedYSum / _weightSum
      _sse = weighedYYSum - (2 * _intercept * weighedYSum) - (2 * _slope * weighedXYSum) +
        (_intercept * _intercept * _weightSum) + (2 * _slope * _intercept * weighedXSum) +
        (_slope * _slope * weighedXXSum)
      _sst = weighedYYSum - (weighedAverageY * weighedAverageY * _weightSum)
      // For a (nearly) perfect fit or (nearly) identical y values, rounding leaves a remainder of either sign instead of 0. The terms of the SSE add up
      // to at most three times the sum of these three terms in size
      if (_sse <= roundingErrorBound(weighedYYSum + (_intercept * _intercept * _weightSum) + (_slope * _slope * weighedXXSum))) { _sse = 0 }
      if (_sst <= roundingErrorBound(weighedYYSum)) { _sst = 0 }

      switch (true) {
        case (_sse === 0):
          _goodnessOfFit = 1
          break
        case (_sse > _sst):
          // This is a pretty bad fit as the error is bigger than just using the line for the average y as intercept
          _goodnessOfFit = 0.01
          break
        case (_sst !== 0):
          _goodnessOfFit = Math.max(1 - (_sse / _sst), 0.01)
          break
        default:
          // When SST = 0, R2 isn't defined
          _goodnessOfFit = 0.01
      }
    } else {
      _slope = 0
      _intercept = 0
      _goodnessOfFit = 0
      _sse = 0
      _sst = 0
    }
  }

  /**
   * @param {float} sizeOfTerms - the size of the terms that are added or subtracted
   * @returns {float} a bound of the rounding error of a result calculated from the sums over all datapoints. Each sum over n datapoints adds up to
   * about n times the machine precision relative to the size of its terms, and the products and subtractions on top of it a few times more
   */
  function roundingErrorBound (sizeOfTerms: Readonly<number>): number {
    return 8 * (X.length() + 2) * Number.EPSILON * sizeOfTerms
  }

  /**
   * @returns {float} the slope of the linear function
   */
  function slope (): number | undefined {
    if (X.length() >= 2 && _denominator !== 0 && _weightSum > 0) {
      return _slope
    } else {
      return undefined
    }
  }

  /**
   * @returns {float} the intercept of the linear function
   */
  function intercept (): number | undefined {
    if (X.length() >= 2 && _denominator !== 0 && _weightSum > 0) {
      return _intercept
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
   * @returns {float} the R^2 as a goodness of fit indicator
   */
  function goodnessOfFit (): number | undefined {
    if (X.length() >= 2 && _denominator !== 0 && _weightSum > 0) {
      return _goodnessOfFit
    } else {
      return undefined
    }
  }

  /**
   * @returns {float} the variance of a datapoint with weight 1 around the line: the weighted sum of squared errors per degree of freedom
   */
  function residualVariance (): number | undefined {
    if (X.length() >= 3 && _denominator !== 0 && _weightSum > 0) {
      // push() already sets a remainder of rounding to 0, so this only guards against a negative SSE
      return Math.max(_sse, 0) / (X.length() - 2)
    } else {
      return undefined
    }
  }

  /**
   * @returns {float} the variance of the slope
   */
  function slopeVariance (): number | undefined {
    if (X.length() >= 3 && _denominator !== 0 && _weightSum > 0) {
      // residualVariance() has the same conditions as this function, so it returns a number here
      return ((residualVariance() as number) * _weightSum) / _denominator
    } else {
      return undefined
    }
  }

  /**
   * @returns {float} the weighted variance of the y values
   */
  function varianceOfY (): number | undefined {
    if (X.length() >= 2 && _denominator !== 0 && _weightSum > 0) {
      return Math.max(_sst, 0) / _weightSum
    } else {
      return undefined
    }
  }

  /**
   * @param {float} x - the x value to be projected
   * @returns {float} the resulting y value when projected via the linear function
   */
  function projectX (x: Readonly<number>): number | undefined {
    if (X.length() >= 2 && _denominator !== 0 && _weightSum > 0) {
      return (_slope * x) + _intercept
    } else {
      return undefined
    }
  }

  /**
   * @param {float} x - the x value to be projected
   * @returns {float} the variance of the projected y value that comes from the uncertainty of the slope and intercept, without the variance of a
   * new datapoint itself. It grows with the distance to the weighted average of x
   */
  function projectXVariance (x: Readonly<number>): number | undefined {
    if (X.length() >= 3 && _denominator !== 0 && _weightSum > 0) {
      // The series hold datapoints here, so WX.sum() is a number, and residualVariance() has the same conditions as this function
      const distanceToAverageX: number = x - ((WX.sum() as number) / _weightSum)
      return (residualVariance() as number) * ((1 / _weightSum) + ((_weightSum * distanceToAverageX * distanceToAverageX) / _denominator))
    } else {
      return undefined
    }
  }

  /**
   * @param {float} y - the y value to be solved
   * @returns {float} the resulting x value when solved via the linear function
   */
  function projectY (y: Readonly<number>): number | undefined {
    if (X.length() >= 2 && _denominator !== 0 && _slope !== 0 && _weightSum > 0) {
      return ((y - _intercept) / _slope)
    } else {
      log.error('WLS Regressor, attempted a Y-projection while slope was zero!')
      return undefined
    }
  }

  /**
   * @returns {boolean} whether the linear regression should be considered reliable to produce results
   */
  function reliable (): boolean {
    return (X.length() >= 2 && _denominator !== 0 && _weightSum > 0)
  }

  /**
   * @description Used for clearing all data, typically when flywheel.js is completely reset
   */
  function reset (): void {
    X.reset()
    Y.reset()
    weight.reset()
    WX.reset()
    WY.reset()
    WXX.reset()
    WYY.reset()
    WXY.reset()
    _weightSum = 0
    _denominator = 0
    _slope = 0
    _intercept = 0
    _goodnessOfFit = 0
    _sse = 0
    _sst = 0
  }

  return {
    push,
    X,
    Y,
    weight,
    slope,
    intercept,
    length,
    goodnessOfFit,
    residualVariance,
    slopeVariance,
    varianceOfY,
    projectX,
    projectXVariance,
    projectY,
    reliable,
    reset
  }
}
