'use strict'
/*
  Open Rowing Monitor, https://github.com/JaapvanEkris/openrowingmonitor
*/
import * as assert from 'uvu/assert'
import { suite } from 'uvu'

import { GattNotifyCharacteristic } from '../../../BleManager.js'
import { WorkoutSummaryCharacteristic } from './WorkoutSummaryCharacteristic.js'

const workoutSummaryTest = suite('WorkoutSummaryCharacteristic')

const metrics = (paceAverage) => ({
  workout: {
    type: 'justrow',
    numberOfIntervals: 1,
    timeSpent: { total: 600, C2Rest: 0 },
    distance: { fromStart: 2500 },
    strokerate: { average: 22 },
    dragfactor: { average: 110 },
    pace: { average: paceAverage }
  },
  split: { type: 'justrow' },
  interval: { distance: { target: 0 } }
})

const hrData = { atSeriesEnd: () => 0, average: () => 0, minimum: () => 0, maximum: () => 0 }

/**
 * Notifies as if an app subscribed to 0x0039 itself, and returns the bytes it would get.
 */
function subscribedNotification (paceAverage) {
  const characteristic = new WorkoutSummaryCharacteristic({ notify: () => {} })
  Object.defineProperty(characteristic, 'isSubscribed', { get: () => true })
  const original = GattNotifyCharacteristic.prototype.notify
  let sent
  GattNotifyCharacteristic.prototype.notify = (buffer) => { sent = buffer }
  try {
    characteristic.notify(metrics(paceAverage), hrData)
  } finally {
    GattNotifyCharacteristic.prototype.notify = original
  }
  return sent
}

workoutSummaryTest('average pace is sent in 0.1 s, like 0x003C', () => {
  const buffer = subscribedNotification(120) // 2:00/500m
  assert.is(buffer.length, 20)
  assert.is(buffer.readUInt16LE(18), 1200)
})

workoutSummaryTest('an infinite average pace is sent as 0', () => {
  assert.is(subscribedNotification(Infinity).readUInt16LE(18), 0)
})

workoutSummaryTest.run()
