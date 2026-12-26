/*
  Open Rowing Monitor, https://github.com/JaapvanEkris/openrowingmonitor

  Type definitions for the client-side application state
*/
import { TemplateResult } from 'lit'

export interface MetricsContext {
  isMoving: boolean
  isDriveStart: boolean
  isRecoveryStart: boolean
  isSessionStart: boolean
  isIntervalEnd: boolean
  isSplitEnd: boolean
  isPauseStart: boolean
  isPauseEnd: boolean
  isSessionStop: boolean
  isUnplannedPause: boolean
}

export interface RangeStats {
  average: number
  minimum: number
  maximum: number
}

export interface DistanceData {
  absoluteStart?: number
  fromStart: number
  target?: number
  toEnd: number
  projectedEnd?: number
}

export interface MovingTimeData {
  absoluteStart?: number
  sinceStart: number
  target?: number
  toEnd: number
  projectedEnd?: number
}

export interface CaloriesData {
  absoluteStart?: number
  sinceStart: number
  target?: number
  toEnd: number
  totalSpent?: number
  averagePerHour?: number
}

export interface IntervalData {
  type: string
  // the split number, only present on a split
  number?: number
  // the position in the workout plan, only present on an interval
  workoutStepNumber?: number
  // only present on a workout
  numberOfIntervals?: number
  numberOfStrokes?: number
  distance: DistanceData
  movingTime: MovingTimeData
  calories?: CaloriesData
  linearVelocity?: RangeStats
  pace?: RangeStats
  power?: RangeStats
  work?: { absoluteStart: number, sinceStart: number }
  caloriesSpent?: { total: number, moving: number, rest: number }
  timeSpent?: { total: number, moving: number, rest: number }
  strokeDistance?: RangeStats
  strokerate?: RangeStats
  dragfactor?: RangeStats
}

export interface RowingMetrics {
  metricsContext?: MetricsContext
  sessionState: string
  strokeState: string
  timestamp?: Date
  totalMovingTime: number
  pauseCountdownTime: number
  totalLinearDistance: number
  totalNumberOfStrokes: number
  cyclePower?: number
  instantPower?: number
  totalWork?: number
  strokeWork?: number
  totalCalories?: number
  strokeCalories?: number
  totalCaloriesPerMinute?: number
  totalCaloriesPerHour?: number
  cycleDuration?: number
  cycleDistance?: number
  cycleStrokeRate?: number
  cyclePace: number
  cycleLinearVelocity?: number
  driveDuration?: number
  driveLength?: number
  driveDistance?: number
  driveLastStartTime?: number
  driveAverageHandleForce?: number
  drivePeakHandleForce?: number
  driveHandleForceCurve: number[]
  driveHandleVelocityCurve?: number[]
  driveHandlePowerCurve?: number[]
  recoveryDuration?: number
  dragFactor?: number
  heartrate?: number
  heartRateBatteryLevel?: number
  interval: IntervalData
  workout?: IntervalData
  split?: IntervalData
}

export interface FinishedSplit {
  type: 'work' | 'rest'
  distance: number
  movingTime: number
}

// The splits the client has seen since it was opened, as the server only sends the current one
export interface SplitHistory {
  finished: FinishedSplit[]
  current?: { number: number, type: string, startDistance: number, startTime: number, target: number }
  // the interval of the workout plan the current split is in
  step?: number
  // the type and full size of the splits in the current interval
  splitType?: string
  splitSize?: number
  // true once the last split has been added to the finished ones
  isClosed?: boolean
}

export interface GridOrientationConfig {
  columns: number
  rows: number
}

export interface GridConfig {
  landscape: GridOrientationConfig
  portrait: GridOrientationConfig
}

export interface GuiConfig {
  landscapeDashboardMetrics: string[]
  portraitDashboardMetrics: string[]
  showIcons: boolean
  // shows the split bar in workouts with splits
  showSplits: boolean
  trueBlackTheme: boolean
  forceCurveDivisionMode: number
  // adds a split every so many meters to workouts set in the GUI (0 = off)
  autoSplitDistance: number
  gridConfig: GridConfig
}

export interface AppConfig {
  blePeripheralMode: string
  hrmPeripheralMode: string
  antPeripheralMode: string
  uploadEnabled: boolean
  shutdownEnabled: boolean
  guiConfigs: GuiConfig
}

export interface AppState {
  metrics: RowingMetrics
  splitHistory: SplitHistory
  config: AppConfig
}

export interface DashboardMetricDefinition {
  displayName: string
  size: number
  template: (metrics: RowingMetrics, config?: AppConfig, onWorkoutOpen?: (type: string) => void, slotContent?: TemplateResult | string) => TemplateResult
}
