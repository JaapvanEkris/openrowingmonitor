'use strict'
/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file This creates a series with a maximum number of values. It allows for determining the Average, Median, Number of Positive, number of Negative
 * BE AWARE: The median function is extremely CPU intensive for larger series. Use the BinarySearchTree for that situation instead!
 * BE AWARE: Accumulators (seriesSum especially) are vulnerable to floating point rounding errors causing drift, thus the sum is recalculated from the array
 */

// ---------------------------------------------------------------------------
// Public interface
// ---------------------------------------------------------------------------

export interface Series {
  push(x: Readonly<number>): void
  length(): number
  get(index: Readonly<number>): number | undefined
  atSeriesBegin(): number | undefined
  atSeriesEnd(): number | undefined
  numberOfValuesAbove(testedValue: Readonly<number>): number | undefined
  numberOfValuesEqualOrBelow(testedValue: Readonly<number>): number | undefined
  sum(): number | undefined
  average(): number | undefined
  minimum(): number | undefined
  maximum(): number | undefined
  median(): number | undefined
  series(): number[]
  reset(): void
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

/**
 * Creates a series object with a maximum number of values
 * @param maxSeriesLength - The maximum length of the series (0 for unlimited)
 * @returns Series object with methods to manipulate and query the series
 */
export function createSeries (maxSeriesLength: Readonly<number> = 0): Series {
  /**
   * 'updateCountCeiling' is added as a future provision. It currently set to 1, forcing a sum recalc every push.
   * Setting it higher reduces CPU load, but also reduces accuracy due to accumulator rounding issues.
   * Special tests are present in the corresponding unit-tests, but testing of dependent modules show small deviations
   * @todo Maintaining the running sum without drift over a prolonged time is an open point, which keeps updateCountCeiling at 1
   */
  const updateCountCeiling: number = maxSeriesLength > 0 ? Math.min(1, maxSeriesLength) : 1
  let seriesArray: number[] = []
  let numPos: number = 0
  let numNeg: number = 0
  let min: number | undefined = undefined
  let max: number | undefined = undefined
  let seriesSum: number | null = null
  let updatecount: number = 0

  /**
   * Adds a value to the series
   * @param {float} value - value to be added to the series
   */
  function push (value: Readonly<number>): void {
    if (value === undefined || isNaN(value)) {
      return
    }

    if (min !== undefined) {
      min = Math.min(min, value)
    }
    if (max !== undefined) {
      max = Math.max(max, value)
    }

    if (maxSeriesLength > 0 && seriesArray.length >= maxSeriesLength) {
      // The maximum of the array has been reached, we have to create room by removing the first value from the array
      if (seriesArray[0] > 0) {
        numPos--
      } else {
        numNeg--
      }
      if (min === seriesArray[0]) {
        min = undefined
      }
      if (max === seriesArray[0]) {
        max = undefined
      }
      if (seriesSum !== null) {
        seriesSum -= seriesArray[0]
      }
      seriesArray.shift()
    }
    seriesArray.push(value)

    updatecount++

    if (updatecount < updateCountCeiling && seriesSum !== null) {
      seriesSum += value
    } else {
      updatecount = 0
      seriesSum = null
    }

    if (value > 0) {
      numPos++
    } else {
      numNeg++
    }
  }

  /**
   * Gets the length of the series
   * @returns {integer} length of the series
   */
  function length (): number {
    return seriesArray.length
  }

  /**
   * Gets the oldest value of the series (i.e. the one first added)
   * @returns {float} the oldest value of the series
   */
  function atSeriesBegin (): number | undefined {
    if (seriesArray.length > 0) {
      return seriesArray[0]
    } else {
      return undefined
    }
  }

  /**
   * Gets the youngest value of the series (i.e. the one last added)
   * @returns {float} the youngest value of the series
   */
  function atSeriesEnd (): number | undefined {
    if (seriesArray.length > 0) {
      return seriesArray[seriesArray.length - 1]
    } else {
      return undefined
    }
  }

  /**
   * Gets the value at a specific position in the series
   * @param {integer} position - position to be retrieved, starting at 0
   * @returns {float} value at that specific position in the series
   */
  function get (position: Readonly<number>): number | undefined {
    if (position >= 0 && position < seriesArray.length) {
      return seriesArray[position]
    } else {
      return undefined
    }
  }

  /**
   * Counts values in the series above the tested value
   * @param {float} testedValue - tested value
   * @returns {integer} count of values in the series above the tested value
   */
  function numberOfValuesAbove (testedValue: Readonly<number>): number | undefined {
    if (seriesArray.length === 0) { return undefined }
    if (testedValue === 0) {
      return numPos
    } else {
      let i: number = seriesArray.length - 1
      let count: number = 0
      while (i >= 0) {
        if (seriesArray[i] > testedValue) {
          count++
        }
        i--
      }
      return count
    }
  }

  /**
   * Counts values in the series below or equal to the tested value
   * @param {float} testedValue - tested value
   * @returns {integer} number of values in the series below or equal to the tested value
   */
  function numberOfValuesEqualOrBelow (testedValue: Readonly<number>): number | undefined {
    if (seriesArray.length === 0) { return undefined }
    if (testedValue === 0) {
      return numNeg
    } else {
      let i: number = seriesArray.length - 1
      let count: number = 0
      while (i >= 0) {
        if (seriesArray[i] <= testedValue) {
          count++
        }
        i--
      }
      return count
    }
  }

  /**
   * Calculates the sum of the entire series
   * As a running sum becomes unstable after longer running sums, we need to summarise this via a loop over the array
   * @returns {float} sum of the entire series
   */
  function sum (): number | undefined {
    if (seriesArray.length === 0) { return undefined }
    if (seriesSum === null) {
      let total: number = 0
      let i: number = 0
      while (i < seriesArray.length) {
        total += seriesArray[i]
        i++
      }
      seriesSum = total
    }
    return seriesSum
  }

  /**
   * Calculates the average of the entire series
   * @returns {float} average of the entire series
   */
  function average (): number | undefined {
    if (seriesArray.length > 0) {
      return sum() / seriesArray.length
    } else {
      return undefined
    }
  }

  /**
   * Gets the smallest element in the series
   * @returns {float} smallest element in the series
   */
  function minimum (): number | undefined {
    if (seriesArray.length === 0) { return undefined }
    if (min === undefined) {
      // A loop instead of Math.min(...seriesArray), as spreading an array of more than about 125.000 values exceeds the call stack
      let i: number = 1
      min = seriesArray[0]
      while (i < seriesArray.length) {
        if (seriesArray[i] < min) { min = seriesArray[i] }
        i++
      }
    }
    return min
  }

  /**
   * Gets the largest value in the series
   * @returns {float} largest value in the series
   */
  function maximum (): number | undefined {
    if (seriesArray.length === 0) { return undefined }
    if (max === undefined) {
      // A loop instead of Math.max(...seriesArray), as spreading an array of more than about 125.000 values exceeds the call stack
      let i: number = 1
      max = seriesArray[0]
      while (i < seriesArray.length) {
        if (seriesArray[i] > max) { max = seriesArray[i] }
        i++
      }
    }
    return max
  }

  /**
   * Calculates the median of the series
   * CAUTION: This is a CPU intensive approach, DO NOT USE FOR LARGE SERIES!
   * For larger series, use the BinarySearchTree instead
   * @returns {float} median of the series
   */
  function median (): number | undefined {
    if (seriesArray.length > 0) {
      const mid: number = Math.floor(seriesArray.length / 2)
      const sortedArray: number[] = [...seriesArray].sort((a: number, b: number) => a - b)
      return seriesArray.length % 2 !== 0 ? sortedArray[mid] : (sortedArray[mid - 1] + sortedArray[mid]) / 2
    } else {
      return undefined
    }
  }

  /**
   * Returns the entire series
   * @returns {float[]} a copy of the entire series, as changing the series itself from outside would bypass the counters, minimum, maximum and sum
   */
  function series (): number[] {
    return seriesArray.slice()
  }

  /**
   * Resets the series to its initial state
   */
  function reset (): void {
    seriesArray = []
    numPos = 0
    numNeg = 0
    min = undefined
    max = undefined
    seriesSum = null
  }

  return {
    push,
    length,
    atSeriesBegin,
    atSeriesEnd,
    get,
    numberOfValuesAbove,
    numberOfValuesEqualOrBelow,
    sum,
    average,
    minimum,
    maximum,
    median,
    series,
    reset
  }
}
