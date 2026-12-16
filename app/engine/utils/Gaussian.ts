'use strict'
/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file This implements a Gaussian weight function, which is used in the moving regression filter
 * @see {@link https://en.wikipedia.org/wiki/Kernel_(statistics)#Kernel_functions_in_common_use|the description of the various kernels}
 * Please realize the constant factor 1/Math.Pow(2 * Math.pi(), 0.5) is omitted as it cancels out in the subsequent weight averaging filtering
 */

// ---------------------------------------------------------------------------
// Public interface
// ---------------------------------------------------------------------------

export interface GaussianWeight {
  setWindowWidth(xBegin: Readonly<number>, xEnd: Readonly<number>): void
  weight(x: Readonly<number>): number | undefined
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

export function createGaussianWeightFunction (): GaussianWeight {
  let begin: number | undefined = 0
  let end: number | undefined = 0
  let halfLength: number | undefined = 0
  let middle: number | undefined = 0

  /**
   * @description This sets the window for the Gaussian weight calculation
   * @param {float} xBegin - the minimum x value of the window
   * @param {float} xEnd - the maximum x value of the window
   */
  function setWindowWidth (xBegin: Readonly<number>, xEnd: Readonly<number>): void {
    // An infinite edge makes the half length or the middle infinite or NaN, which would make every weight NaN
    if (xBegin !== undefined && !isNaN(xBegin) && xEnd !== undefined && !isNaN(xEnd) && isFinite(xBegin) && isFinite(xEnd) && xBegin < xEnd) {
      begin = xBegin
      end = xEnd
      halfLength = (end - begin) / 2
      middle = halfLength + begin
    } else {
      begin = undefined
      end = undefined
      halfLength = undefined
      middle = undefined
    }
  }

  /**
   * @param {float} x - the x value of the datapoint
   * @returns The calculated Gaussian weight
   */
  function weight (x: Readonly<number>): number | undefined {
    // The window values are always set or cleared together, but checking each one lets the type checker treat them as numbers below
    if (begin === undefined || end === undefined || halfLength === undefined || middle === undefined) { return undefined }
    if (!(halfLength > 0) || x === undefined || isNaN(x)) { return undefined }
    if (x >= begin && end >= x) {
      const normalizedDistance: number = Math.abs((middle - x) / halfLength)
      return Math.exp(-0.5 * Math.pow(normalizedDistance, 2))
    } else {
      return 0
    }
  }

  return {
    setWindowWidth,
    weight
  }
}
