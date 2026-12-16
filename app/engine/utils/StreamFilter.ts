/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file This keeps a series of specified length, which we can ask for a moving median.
 * This is used by RowingStatistics.js to aggregate over multiple stroke phases.
 */
import { createLabelledBinarySearchTree, type BinarySearchTree } from './BinarySearchTree.ts'

// ---------------------------------------------------------------------------
// Public interface
// ---------------------------------------------------------------------------

export interface StreamFilter {
  push(dataPoint: Readonly<number | undefined>): void
  raw(): number | undefined
  clean(): number | undefined
  reliable(): boolean
  reset(): void
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

export function createStreamFilter (maxLength: Readonly<number>, defaultValue: Readonly<number | undefined>): StreamFilter {
  // A window length that isn't a whole number would cycle through fractional positions, and hold more values than its length
  const windowLength: number = Math.round(maxLength)
  let lastRawDatapoint: number | undefined = defaultValue
  let cleanDatapoint: number | undefined = defaultValue
  let position: number = 0
  const bst: BinarySearchTree = createLabelledBinarySearchTree()

  /**
   * Insert a datapoint in the buffer (and removes older datapoints if the filter is limited)
   */
  function push (dataPoint: Readonly<number | undefined>): void {
    if (dataPoint !== undefined && Number.isFinite(dataPoint)) {
      lastRawDatapoint = dataPoint
      if (windowLength > 0) {
        position = (position + 1) % windowLength
        bst.remove(position)
        bst.push(position, dataPoint, 1)
      } else {
        bst.push(position, dataPoint, 1)
      }
      cleanDatapoint = bst.median()
    }
  }

  /**
   * @returns {float} the last raw value
   */
  function raw (): number | undefined {
    return lastRawDatapoint
  }

  /**
   * @returns {float} the latest clean value, or defaultvalue if empty
   */
  function clean (): number | undefined {
    if (bst.size() > 0) {
      return cleanDatapoint
    } else {
      return defaultValue
    }
  }

  /**
   * @returns {boolean} if the filter had some values inserted
   */
  function reliable (): boolean {
    return bst.size() > 0
  }

  /**
   * @description resets the filter to default values
   */
  function reset (): void {
    bst.reset()
    position = 0
    lastRawDatapoint = defaultValue
    cleanDatapoint = defaultValue
  }

  return {
    push,
    raw,
    clean,
    reliable,
    reset
  }
}
