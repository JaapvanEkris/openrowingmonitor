/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file Builds and aligns a curve of in-stroke metrics, trimming leading and trailing
 * sub-minimum noise incrementally and at finalization respectively.
 */

// ---------------------------------------------------------------------------
// Public interface
// ---------------------------------------------------------------------------

export interface CurveAndMetrics {
  readonly length: number
  readonly curve: number[]
  readonly peak: number | undefined
  readonly peakNormalizedPosition: number | undefined
  readonly average: number | undefined
}

export interface CurveMetrics {
  push(inputValue: Readonly<number | undefined>): void
  completeCurveAndMetrics(): CurveAndMetrics
  reset(): void
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

/**
 * @description the creator function, creates and returns a CurveMetrics instance
 */
export function createCurveMetrics (minimumValue: number): CurveMetrics {
  // Negative values are trimmed at the head and the tail, also when the minimum is negative or not a number
  const edgeMinimum: number = minimumValue > 0 ? minimumValue : 0
  let _curve: number[] = []

  /**
   * Adds a value to the series
   * @param {float} value - value to be added to the series
   */
  function push (value: Readonly<number | undefined>): void {
    if (value === undefined || !Number.isFinite(value)) { return }
    if (_curve.length < 2 && value < edgeMinimum) {
      reset()
      return
    }

    // A single value at the minimum marks the start of the curve, more of them are leading noise
    if (_curve.length === 1 && _curve[0] === edgeMinimum && value === edgeMinimum) { return }

    // The raw value is stored, as the trim at the tail has to tell a true zero from a negative value
    _curve.push(value)
  }

  /**
   * Returns the entire curve and associated metrics
   * @returns {object} curveAndMetrics - the entire data package
   * @returns {number} length - The number of valid datapoints in the curve
   * @returns {array} curveAndMetrics.curve - The accumulated curve
   * @returns {float} peak - The peak value found in the curve
   * @returns {float} peakNormalizedPosition - The relative position (0-1) of the peak in the curve
   * @returns {float} average - The average value in the curve
   */
  function completeCurveAndMetrics (): CurveAndMetrics {
    let length: number = _curve.length
    // A single value at the minimum marks the end of the curve, more of them are trailing noise
    while (length > 5 && (_curve[length - 1] < edgeMinimum || _curve[length - 2] < edgeMinimum || (_curve[length - 1] === edgeMinimum && _curve[length - 2] === edgeMinimum))) {
      length--
    }

    const curve: number[] = []
    let sum: number = 0
    let maximum: number = 0
    let maximumPosition: number = 0
    for (let index = 0; index < length; index++) {
      // Negative values inside the curve are kept as 0, so the curve stays aligned in time
      const value: number = _curve[index] > 0 ? _curve[index] : 0
      curve.push(value)
      sum += value
      if (value > maximum) {
        maximum = value
        maximumPosition = index
      }
    }

    const average: number | undefined = (length > 0 && sum > 0) ? sum / length : undefined
    const peak: number | undefined = (length > 0 && sum > 0) ? maximum : undefined
    const peakNormalizedPosition: number | undefined = (length > 1 && sum > 0) ? Math.min(1, maximumPosition / (length - 1)) : undefined
    return { curve, peak, peakNormalizedPosition, average, length }
  }

  function reset (): void {
    _curve = []
  }

  return {
    push,
    completeCurveAndMetrics,
    reset
  }
}
