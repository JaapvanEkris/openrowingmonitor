'use strict'
/*
  Open Rowing Monitor, https://github.com/JaapvanEkris/openrowingmonitor
*/
import * as assert from 'uvu/assert'
import { suite } from 'uvu'

import { Concept2Date } from './C2toORMMapper.js'

const toC2DateByteArray = suite('Concept2Date.toC2DateByteArray')

toC2DateByteArray('00:30 is 12:30 AM', () => {
  assert.equal(new Concept2Date(2026, 11, 13, 0, 30).toC2DateByteArray(), [12, 30, 0, 12, 13, 0x07, 0xEA])
})

toC2DateByteArray('11:59 is AM', () => {
  assert.equal(new Concept2Date(2026, 11, 13, 11, 59).toC2DateByteArray().slice(0, 3), [11, 59, 0])
})

toC2DateByteArray('12:30 is 12:30 PM', () => {
  assert.equal(new Concept2Date(2026, 11, 13, 12, 30).toC2DateByteArray().slice(0, 3), [12, 30, 1])
})

toC2DateByteArray('23:05 is 11:05 PM', () => {
  assert.equal(new Concept2Date(2026, 11, 13, 23, 5).toC2DateByteArray().slice(0, 3), [11, 5, 1])
})

toC2DateByteArray.run()
