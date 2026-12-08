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
import { createWLSLinearSeries } from './WLSLinearSeries.ts'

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
  const raw: ISeries = createSeries(_flankLength)
  const clean: ISeries = createSeries(_flankLength)
  const goodnessOfFit: ISeries = createSeries(_flankLength)
  const linearRegressor: ILinearRegressor = deltaTime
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

  // The identity points describe no magnet, so the regressions on the measured datapoints alone show how far the applied correction still is from
  // what the data says, and how certain the data itself is
  let measuredArray: WLSLinearSeries[] = []
  let allMeasuredFitsReliable: boolean = false
  let measuredSlopeCorrection: number = 1
  let measuredInterceptCorrection: number = 0

  // The reliability of each value in the flank is kept, so the training can take it out of the weight the drag calculation gave that datapoint
  const appliedPosition: ISeries = createSeries(_flankLength)
  const appliedReliability: ISeries = createSeries(_flankLength)
  let recordedReliability: number[] = []

  resetFilterConfiguration()

  /**
   * @param rawValue - the raw recorded value to be cleaned up
   * @param position - the position of the flywheel
   * @returns the clean value and its goodness-of-fit
   */
  function applyFilter (rawValue: Readonly<number>, position: Readonly<number>): CECFilteredValue {
    if (startPosition === undefined) { startPosition = position + _flankLength }
    const magnet: number = position % _numberOfMagnets
    raw.push(rawValue)

    const projectedValue: number | undefined = (CECFilterEnabled && filterArray[magnet].reliable()) ? projectX(magnet, rawValue) : undefined
    let reliability: number = 1

    // The clean value is added to the flywheel's time accumulators, where a value that isn't a finite positive time would corrupt them for
    // the rest of the session. So the raw value is used instead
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
      goodnessOfFit: goodnessOfFit.atSeriesEnd()
    }
  }

  /**
   * @param magnet - the magnet number
   * @param rawValue - the raw value to be projected by the function for that magnet
   * @returns projected result
   */
  function projectX (magnet: Readonly<number>, rawValue: Readonly<number>): number {
    // The magnet errors cancel out over a rotation (circle closure), so the average of the regressions of all magnets is the drag line's
    // own error. Removing it from the inverted regression keeps the corrections time neutral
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
    // Without a regression on measured datapoints for every magnet nothing is known about the corrections yet, and every value is equally uncertain
    if (!allMeasuredFitsReliable) { return 1 }

    const measuredSlope: number = measuredArray[magnet].slope()
    const measuredIntercept: number = measuredArray[magnet].intercept()
    const measuredPerfectValue: number = (((rawValue - measuredIntercept) * measuredSlopeCorrection) / measuredSlope) + measuredInterceptCorrection
    const measuredProjectedValue: number = rawValue + (_agressiveness * (measuredPerfectValue - rawValue))
    // The pull of the identity points: as they are pushed out of the regressor, the applied correction moves to the measured one
    const identityPull: number = projectedValue - measuredProjectedValue
    // The uncertainty of the measured regression where the raw value meets it, which grows outside the range the magnet was trained on
    const fitVariance: number = measuredArray[magnet].projectXVariance((rawValue - measuredIntercept) / measuredSlope) / (measuredSlope * measuredSlope)
    const expectedSquaredError: number = (identityPull * identityPull) + (_agressiveness * _agressiveness * fitVariance)
    const rawVariance: number = measuredArray[magnet].varianceOfY()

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
        goodnessOfFit: goodnessOfFit.atSeriesBegin()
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
    // Every datapoint has to be recorded, as the training weighs each datapoint with linearRegressor's weight and local goodness of fit at the
    // same index, and linearRegressor receives every datapoint. Datapoints outside the valid range are therefore excluded during training instead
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
    let perfectCurrentDt: number
    let GoF: number

    if (!CECFilterEnabled || recordedRawValue.length < 1 || !linearRegressor.reliable()) { return }

    if (lowerCursor === undefined || upperCursor === undefined) {
      lowerCursor = Math.ceil(recordedRelativePosition.length * 0.1)
      upperCursor = Math.floor(recordedRelativePosition.length * 0.9)
    }

    if (lowerCursor < upperCursor && recordedRelativePosition[lowerCursor] > (startPosition as number) && recordedRawValue[lowerCursor] >= _minimumTimeBetweenImpulses && _maximumTimeBetweenImpulses >= recordedRawValue[lowerCursor]) {
      perfectCurrentDt = linearRegressor.projectX(recordedAbsolutePosition[lowerCursor])
      // The local goodness of fit only measures the distance to the line, so the datapoint's own weight is needed to keep datapoints
      // without weight out of the training. The filter's own reliability is taken out of that weight, as a correction that is still uncertain
      // would otherwise slow down its own learning against the identity points
      GoF = (linearRegressor.weight.get(lowerCursor) / recordedReliability[lowerCursor]) * linearRegressor.goodnessOfFit() * linearRegressor.localGoodnessOfFit(lowerCursor)
      updateFilter(recordedRelativePosition[lowerCursor] % _numberOfMagnets, recordedRawValue[lowerCursor], perfectCurrentDt, GoF)
    }
    lowerCursor++

    if (lowerCursor < upperCursor && recordedRelativePosition[upperCursor] > (startPosition as number) && recordedRawValue[upperCursor] >= _minimumTimeBetweenImpulses && _maximumTimeBetweenImpulses >= recordedRawValue[upperCursor]) {
      perfectCurrentDt = linearRegressor.projectX(recordedAbsolutePosition[upperCursor])
      GoF = (linearRegressor.weight.get(upperCursor) / recordedReliability[upperCursor]) * linearRegressor.goodnessOfFit() * linearRegressor.localGoodnessOfFit(upperCursor)
      updateFilter(recordedRelativePosition[upperCursor] % _numberOfMagnets, recordedRawValue[upperCursor], perfectCurrentDt, GoF)
    }
    upperCursor--
  }

  /**
   * Updates the filter state for a given magnet position.
   */
  function updateFilter (magnet: Readonly<number>, rawDatapoint: Readonly<number>, perfectDatapoint: Readonly<number>, goodnessOfFit: Readonly<number>): void {
    // A datapoint without weight adds nothing to the correction, but it does push a weighted datapoint out of the magnet's regressor.
    // Once that regressor only holds datapoints without weight, it becomes unreliable and turns the slopeCorrection of all magnets into NaN
    if (isNaN(goodnessOfFit) || goodnessOfFit <= 0) { return }
    slopeSum -= slope[magnet]
    interceptSum -= intercept[magnet]
    // The raw value is the dependent variable, as the magnet's error and the timing noise are in the raw value, not in the drag line.
    // This is also what makes circle closure hold for the plain averages of the slopes and intercepts
    filterArray[magnet].push(perfectDatapoint, rawDatapoint, goodnessOfFit)
    slope[magnet] = filterArray[magnet].slope()
    slopeSum += slope[magnet]
    slopeCorrection = slopeSum / _numberOfMagnets
    intercept[magnet] = filterArray[magnet].intercept()
    interceptSum += intercept[magnet]
    interceptCorrection = interceptSum / _numberOfMagnets
    measuredArray[magnet].push(perfectDatapoint, rawDatapoint, goodnessOfFit)
    updateMeasuredCorrections()
  }

  /**
   * @param magnet - the magnet number
   * @returns whether the regression on the measured datapoints of that magnet can be inverted into a correction
   */
  function measuredFitUsable (magnet: Readonly<number>): boolean {
    const slopeVariance: number | undefined = measuredArray[magnet].slopeVariance()
    // Inverting the regression only gives a bounded result when the slope differs from zero with 95 % confidence (Fieller). Without it, as when
    // the drag line hardly varies, the measured datapoints say nothing about the correction
    return (slopeVariance !== undefined && (measuredArray[magnet].slope() * measuredArray[magnet].slope()) > (1.96 * 1.96 * slopeVariance))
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
      sumOfSlopes += measuredArray[magnet].slope()
      sumOfIntercepts += measuredArray[magnet].intercept()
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
  function resetFilterConfiguration (): void {
    if (slopeSum !== _numberOfMagnets || interceptSum !== 0) { log.debug('*** WARNING: cyclic error filter has configuration forcefully been reset') }
    const noIncrements: number = _numberOfFilterSamples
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
    updateFilter,
    atSeriesBegin,
    forceFlushDatapointBuffer,
    clearDatapointBuffer,
    resetFilterConfiguration,
    reset
  }
}
