'use strict'
/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file This implements a cyclic error filter. This is used to create a profile
 * The filterArray does the calculation, the slope and intercept arrays contain the results for easy retrieval
 * Each magnet's regressor describes how that magnet distorts the true currentDt, the filter applies its inverse
 * the slopeCorrection and interceptCorrection ensure preventing time dilation due to excessive corrections
 * The goodness of fit of a clean value is the expected error of its correction: the pull of the identity points still in the magnet's regressor and
 * the uncertainty of the regression on the measured datapoints alone, relative to the spread of the measured raw values
 * @see {@link https://github.com/JaapvanEkris/openrowingmonitor/blob/main/docs/Mathematical_Foundations.md|for the underlying math description)
 */
import loglevel from 'loglevel'
import { createSeries } from './Series.ts'
import type { Series } from './Series.ts'
import type { TSLinearSeries } from './TSLinearSeries.ts'
import { createWLSLinearSeries } from './WLSLinearSeries.ts'
import type { WLSLinearSeries } from './WLSLinearSeries.ts'

const log = loglevel.getLogger('RowingEngine')

// ---------------------------------------------------------------------------
// Public interfaces
// ---------------------------------------------------------------------------

export interface CECFilteredValue {
  clean: number | undefined
  raw: number | undefined
  goodnessOfFit: number
}

export interface CyclicErrorFilter {
  applyFilter(rawValue: Readonly<number>, position: Readonly<number>): CECFilteredValue
  recordRawDatapoint(relativePosition: Readonly<number>, absolutePosition: Readonly<number>, rawValue: Readonly<number>): void
  processNextRawDatapoint(): void
  atSeriesBegin(): CECFilteredValue
  forceFlushDatapointBuffer(): void
  clearDatapointBuffer(): void
  resetFilterConfiguration(): void
  reset(): void
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

export function createCyclicErrorFilter (rowerSettings: Readonly<RowerEngineSettings>, deltaTime: Readonly<TSLinearSeries>): CyclicErrorFilter {
  const CECFilterEnabled: boolean = (rowerSettings.autoAdjustDragFactor && rowerSettings.numOfImpulsesPerRevolution > 1 && rowerSettings.systematicErrorNumberOfDatapoints > 0 && rowerSettings.systematicErrorAgressiveness > 0)
  const _numberOfMagnets: number = Math.max(rowerSettings.numOfImpulsesPerRevolution, 1)
  const _flankLength: number = rowerSettings.flankLength
  const _agressiveness: number = Math.min(Math.max(rowerSettings.systematicErrorAgressiveness, 0), 1.5)
  const _numberOfFilterSamples: number = Math.max(Math.round((rowerSettings.systematicErrorNumberOfDatapoints / _numberOfMagnets)), 5)
  const _minimumTimeBetweenImpulses: number = rowerSettings.minimumTimeBetweenImpulses
  const _maximumTimeBetweenImpulses: number = rowerSettings.maximumTimeBetweenImpulses
  const raw: Series = createSeries(_flankLength)
  const clean: Series = createSeries(_flankLength)
  const goodnessOfFit: Series = createSeries(_flankLength)
  const linearRegressor: TSLinearSeries = deltaTime
  const domainBorder: number = (_minimumTimeBetweenImpulses > 0 ? _minimumTimeBetweenImpulses : 0.0001)

  let recordedRelativePosition: number[] = []
  let recordedAbsolutePosition: number[] = []
  let recordedRawValue: number[] = []
  let filterArray: WLSLinearSeries[] = []
  let slope: number[] = []
  let intercept: number[] = []
  let startPosition: number | undefined
  let lowerCursor: number | undefined
  let upperCursor: number | undefined
  let slopeSum: number = _numberOfMagnets
  let interceptSum: number = 0
  let slopeCorrection: number = 1
  let interceptCorrection: number = 0

  // Regressions on the measured datapoints alone, without the identity points
  let measuredArray: WLSLinearSeries[] = []
  let allMeasuredFitsReliable: boolean = false
  let measuredSlopeCorrection: number = 1
  let measuredInterceptCorrection: number = 0

  // Kept so the training can divide the applied reliability out of the drag calculation's weight
  const appliedPosition: Series = createSeries(_flankLength)
  const appliedReliability: Series = createSeries(_flankLength)
  let recordedReliability: number[] = []

  resetFilterConfiguration()

  /**
   * @param rawValue - the raw recorded value to be cleaned up
   * @param position - the position of the flywheel
   * @returns the clean value and its goodness-of-fit
   */
  function applyFilter (rawValue: Readonly<number>, position: Readonly<number>): CECFilteredValue {
    // Invalid input would put the flank series out of step, or has no magnet
    if (rawValue === undefined || isNaN(rawValue) || !Number.isInteger(position) || position < 0) {
      return {
        clean: undefined,
        raw: undefined,
        goodnessOfFit: 0
      }
    }
    if (startPosition === undefined) { startPosition = position + _flankLength }
    const magnet: number = position % _numberOfMagnets
    raw.push(rawValue)

    const projectedValue: number | undefined = (CECFilterEnabled && filterArray[magnet].reliable()) ? projectX(magnet, rawValue) : undefined
    let reliability: number = 1

    // A clean value that isn't a positive time would corrupt the flywheel's time accumulators
    if (Number.isFinite(projectedValue) && (projectedValue as number) > 0) {
      reliability = correctionReliability(magnet, rawValue, projectedValue as number)
      clean.push(projectedValue as number)
      goodnessOfFit.push(reliability * domainFit(rawValue) * domainFit(projectedValue as number))
    } else {
      clean.push(rawValue)
      goodnessOfFit.push(domainFit(rawValue) * domainFit(rawValue))
    }
    appliedPosition.push(position)
    appliedReliability.push(reliability)

    return {
      clean: clean.atSeriesEnd(),
      raw: raw.atSeriesEnd(),
      goodnessOfFit: goodnessOfFit.atSeriesEnd() as number
    }
  }

  /**
   * @param magnet - the magnet number
   * @param rawValue - the raw value to be projected by the function for that magnet
   * @returns projected result
   */
  function projectX (magnet: Readonly<number>, rawValue: Readonly<number>): number {
    // The magnet errors cancel out over a rotation, so the average of all magnets' regressions is the drag line's own error. Removing it keeps the
    // corrections time neutral
    const perfectValue: number = (((rawValue - intercept[magnet]) * slopeCorrection) / slope[magnet]) + interceptCorrection
    return rawValue + (_agressiveness * (perfectValue - rawValue))
  }

  /**
   * @param magnet - the magnet number
   * @param rawValue - the raw value
   * @param projectedValue - the clean value the filter applies
   * @returns the reliability of the correction, in the terms of the local goodness of fit
   */
  function correctionReliability (magnet: Readonly<number>, rawValue: Readonly<number>, projectedValue: Readonly<number>): number {
    if (!allMeasuredFitsReliable) { return 1 }

    const measuredSlope: number = measuredArray[magnet].slope() as number
    const measuredIntercept: number = measuredArray[magnet].intercept() as number
    const measuredPerfectValue: number = (((rawValue - measuredIntercept) * measuredSlopeCorrection) / measuredSlope) + measuredInterceptCorrection
    const measuredProjectedValue: number = rawValue + (_agressiveness * (measuredPerfectValue - rawValue))
    // Disappears as the identity points are pushed out of the magnet's regressor
    const identityPull: number = projectedValue - measuredProjectedValue
    const fitVariance: number = (measuredArray[magnet].projectXVariance((rawValue - measuredIntercept) / measuredSlope) as number) / (measuredSlope * measuredSlope)
    const expectedSquaredError: number = (identityPull * identityPull) + (_agressiveness * _agressiveness * fitVariance)
    const rawVariance: number = measuredArray[magnet].varianceOfY() as number

    switch (true) {
      case (expectedSquaredError === 0):
        return 1
      case (!Number.isFinite(expectedSquaredError) || !(rawVariance > 0)):
        return 0.01
      default:
        return Math.max(1 - (expectedSquaredError / rawVariance), 0.01)
    }
  }

  /**
   * @param value - the raw value to be mapped onto the domain
   * @returns an indication of the fit with the domain
   */
  function domainFit (value: Readonly<number>): number {
    switch (true) {
      case (value < _minimumTimeBetweenImpulses):
        return Math.min(Math.max(1 - ((_minimumTimeBetweenImpulses - value) / domainBorder), 0.001), 1)
      case (value > _maximumTimeBetweenImpulses):
        return Math.min(Math.max(1 - ((value - _maximumTimeBetweenImpulses) / domainBorder), 0.001), 1)
      default:
        return 1
    }
  }

  /**
   * @returns the oldest object at the head of the FiFo buffer
   */
  function atSeriesBegin (): CECFilteredValue {
    if (clean.length() >= _flankLength) {
      return {
        clean: clean.atSeriesBegin(),
        raw: raw.atSeriesBegin(),
        goodnessOfFit: goodnessOfFit.atSeriesBegin() as number
      }
    } else {
      return {
        clean: undefined,
        raw: undefined,
        goodnessOfFit: 0
      }
    }
  }

  /**
   * @param relativePosition - sequence number of the datapoint
   * @param absolutePosition - total spinning time of the flywheel
   * @param rawValue - the raw value
   */
  function recordRawDatapoint (relativePosition: Readonly<number>, absolutePosition: Readonly<number>, rawValue: Readonly<number>): void {
    // Every datapoint is recorded to stay aligned with linearRegressor's indices, invalid ones are skipped in the training
    if (CECFilterEnabled) {
      recordedRelativePosition.push(relativePosition)
      recordedAbsolutePosition.push(absolutePosition)
      recordedRawValue.push(rawValue)
      recordedReliability.push(reliabilityAtPosition(relativePosition))
    }
  }

  /**
   * @param position - the position of the flywheel of a value in the flank
   * @returns the reliability of the correction applied to that value, 1 when the value isn't in the flank
   */
  function reliabilityAtPosition (position: Readonly<number>): number {
    let index: number = appliedPosition.length() - 1
    while (index >= 0) {
      if (appliedPosition.get(index) === position) { return appliedReliability.get(index) as number }
      index--
    }
    return 1
  }

  /**
   * Processes the next two datapoints from the queue.
   */
  function processNextRawDatapoint (): void {
    if (!CECFilterEnabled || recordedRawValue.length < 1 || !linearRegressor.reliable()) { return }
    // Only a rising drag line gives valid perfect values
    const dragSlope: number | undefined = linearRegressor.slope()
    if (dragSlope === undefined || !Number.isFinite(dragSlope) || dragSlope <= 0) { return }

    if (lowerCursor === undefined || upperCursor === undefined) {
      lowerCursor = Math.ceil(recordedRelativePosition.length * 0.1)
      upperCursor = Math.floor(recordedRelativePosition.length * 0.9)
    }

    if (lowerCursor <= upperCursor) { updateFilter(lowerCursor) }
    lowerCursor++
    if (lowerCursor <= upperCursor) { updateFilter(upperCursor) }
    upperCursor--
  }

  /**
   * @param index - the index of the datapoint in the buffer and in linearRegressor
   */
  function updateFilter (index: Readonly<number>): void {
    const relativePosition: number = recordedRelativePosition[index]
    const rawValue: number = recordedRawValue[index]
    const weight: number | undefined = linearRegressor.weight.get(index)
    const localGoodnessOfFit: number | undefined = linearRegressor.localGoodnessOfFit(index)
    // The local goodness of fit ignores the datapoint's own weight. The filter's own reliability is divided out, as an uncertain correction would
    // otherwise slow down its own learning
    const trainingWeight: number = (weight !== undefined && localGoodnessOfFit !== undefined) ? (weight / recordedReliability[index]) * (linearRegressor.goodnessOfFit() as number) * localGoodnessOfFit : 0
    // A datapoint without weight would still push trained datapoints out of the magnet's regressor
    if (!(Number.isInteger(relativePosition) && relativePosition > (startPosition as number) && rawValue >= _minimumTimeBetweenImpulses && _maximumTimeBetweenImpulses >= rawValue && trainingWeight > 0)) { return }

    const magnet: number = relativePosition % _numberOfMagnets
    const perfectValue: number = linearRegressor.projectX(recordedAbsolutePosition[index]) as number
    slopeSum -= slope[magnet]
    interceptSum -= intercept[magnet]
    // The magnet's error and the timing noise are in the raw value, so it is the dependent variable. That makes circle closure hold for the plain
    // averages of the slopes and intercepts
    filterArray[magnet].push(perfectValue, rawValue, trainingWeight)
    // A rising drag line gives every datapoint its own perfect value, so the regressor stays reliable
    slope[magnet] = filterArray[magnet].slope() as number
    slopeSum += slope[magnet]
    slopeCorrection = slopeSum / _numberOfMagnets
    intercept[magnet] = filterArray[magnet].intercept() as number
    interceptSum += intercept[magnet]
    interceptCorrection = interceptSum / _numberOfMagnets
    measuredArray[magnet].push(perfectValue, rawValue, trainingWeight)
    updateMeasuredCorrections()
  }

  /**
   * @param magnet - the magnet number
   * @returns whether the regression on the measured datapoints of that magnet can be inverted into a correction
   */
  function measuredFitUsable (magnet: Readonly<number>): boolean {
    const slopeVariance: number | undefined = measuredArray[magnet].slopeVariance()
    const measuredSlope: number | undefined = measuredArray[magnet].slope()
    // Inverting the regression is only bounded when the slope differs from zero with 95 % confidence (Fieller)
    return (slopeVariance !== undefined && measuredSlope !== undefined && (measuredSlope * measuredSlope) > (1.96 * 1.96 * slopeVariance))
  }

  /**
   * Determines the corrections of the measured regressions with the same plain averages as the applied ones
   */
  function updateMeasuredCorrections (): void {
    let sumOfSlopes: number = 0
    let sumOfIntercepts: number = 0
    let magnet: number = 0
    allMeasuredFitsReliable = true
    while (magnet < _numberOfMagnets) {
      if (!measuredFitUsable(magnet)) {
        allMeasuredFitsReliable = false
        return
      }
      sumOfSlopes += measuredArray[magnet].slope() as number
      sumOfIntercepts += measuredArray[magnet].intercept() as number
      magnet++
    }
    measuredSlopeCorrection = sumOfSlopes / _numberOfMagnets
    measuredInterceptCorrection = sumOfIntercepts / _numberOfMagnets
  }

  /**
   * Forcefully clears the datapoint buffer (e.g. when recovery GoF is too weak).
   */
  function forceFlushDatapointBuffer (): void {
    if (recordedRawValue.length > 1) { log.info('*** Cyclic error filter: cleared datapoint buffer before processing its datapoints has started (recovery GoF was too weak)') }
    clearDatapointBuffer()
  }

  /**
   * Clears the datapoint buffer to prepare for a new set of recordings.
   */
  function clearDatapointBuffer (): void {
    if (CECFilterEnabled && recordedRawValue.length > 0) {
      recordedRelativePosition = []
      recordedAbsolutePosition = []
      recordedRawValue = []
      recordedReliability = []
      lowerCursor = undefined
      upperCursor = undefined
    }
  }

  /**
   * Resets all filter coefficients and re-initialises each magnet's WLS series
   * with an identity function spanning the valid time range.
   */
  /* eslint-disable max-statements -- resetting the complete filter state takes this many statements */
  function resetFilterConfiguration (): void {
    if (slopeSum !== _numberOfMagnets || interceptSum !== 0) { log.debug('*** WARNING: cyclic error filter has configuration forcefully been reset') }
    const noIncrements: number = _numberOfFilterSamples - 1
    const increment: number = (_maximumTimeBetweenImpulses - _minimumTimeBetweenImpulses) / noIncrements

    lowerCursor = undefined
    clearDatapointBuffer()

    let i: number = 0
    let j: number = 0
    let datapoint: number = 0
    while (i < _numberOfMagnets) {
      if (i < filterArray.length) {
        filterArray[i]?.reset()
      } else {
        filterArray[i] = createWLSLinearSeries(_numberOfFilterSamples)
      }
      j = 0
      while (j <= noIncrements) {
        datapoint = _maximumTimeBetweenImpulses - (j * increment)
        filterArray[i].push(datapoint, datapoint, 0.5)
        j++
      }
      slope[i] = 1
      intercept[i] = 0
      if (i < measuredArray.length) {
        measuredArray[i]?.reset()
      } else {
        measuredArray[i] = createWLSLinearSeries(_numberOfFilterSamples)
      }
      i++
    }
    slopeSum = _numberOfMagnets
    interceptSum = 0
    slopeCorrection = 1
    interceptCorrection = 0
    allMeasuredFitsReliable = false
    measuredSlopeCorrection = 1
    measuredInterceptCorrection = 0
    startPosition = undefined
  }
  /* eslint-enable max-statements */

  /**
   * Full reset: clears all buffers including the flank series.
   */
  function reset (): void {
    log.debug('*** WARNING: cyclic error filter is reset')
    slopeSum = _numberOfMagnets
    interceptSum = 0
    resetFilterConfiguration()
    raw.reset()
    clean.reset()
    goodnessOfFit.reset()
    appliedPosition.reset()
    appliedReliability.reset()
  }

  return {
    applyFilter,
    recordRawDatapoint,
    processNextRawDatapoint,
    atSeriesBegin,
    forceFlushDatapointBuffer,
    clearDatapointBuffer,
    resetFilterConfiguration,
    reset
  }
}
