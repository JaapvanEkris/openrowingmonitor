/*
  Open Rowing Monitor, https://github.com/JaapvanEkris/openrowingmonitor
*/
// @vitest-environment happy-dom
import { test, expect, describe, afterEach } from 'vitest'

import './DashboardSplitBar'
import type { DashboardSplitBar } from './DashboardSplitBar'
import type { SplitBarData } from '../lib/split-utils'

const DATA: SplitBarData = { older: ['work'], lastPace: '2:04.8', restAfterLast: false, current: { progress: 0.36, label: '320 m left', isPaused: false }, upcoming: 1 }

async function blocks (data: SplitBarData, maxBlocks = 3): Promise<string[]> {
  const bar = document.createElement('dashboard-split-bar') as DashboardSplitBar
  document.body.append(bar)
  bar.data = data
  bar._maxBlocks = maxBlocks
  await bar.updateComplete
  return [...bar.shadowRoot!.querySelectorAll('.block')].map((block) =>
    [...block.classList].filter((name) => name !== 'block').concat(block.textContent!.trim() || []).join(' '))
}

afterEach(() => { document.body.innerHTML = '' })

describe('blocks', () => {
  test('should show the older splits, the last pace, the current split and the splits to come', async () => {
    expect(await blocks(DATA)).toEqual(['finished', 'finished last 2:04.8', 'current 320 m left', ''])
  })

  test('should show a count when the splits on a side do not fit', async () => {
    expect(await blocks({ ...DATA, older: ['work', 'work', 'work'], upcoming: 3 })).toEqual(['finished', 'finished', 'finished', 'finished last 2:04.8', 'current 320 m left', '', '', ''])
    expect(await blocks({ ...DATA, older: ['work', 'rest', 'work', 'work', 'work'], upcoming: 12 })).toEqual(['finished count 4', 'finished last 2:04.8', 'current 320 m left', 'count 12'])
  })

  test('should mark a pause between the last and the current split', async () => {
    expect(await blocks({ ...DATA, older: ['work', 'rest'], restAfterLast: true })).toEqual(['finished', 'rest', 'finished last 2:04.8', 'rest', 'current 320 m left', ''])
  })

  test('should show an open end when the number of splits to come is unknown', async () => {
    expect(await blocks({ ...DATA, upcoming: null })).toEqual(['finished', 'finished last 2:04.8', 'current 320 m left', 'unknown'])
  })

  test('should show a pause in the current split', async () => {
    expect(await blocks({ ...DATA, current: { progress: 0.4, label: 'Paused', isPaused: true } })).toContain('current paused Paused')
  })

  test('should show all finished splits when the session has stopped, also when they did not fit before', async () => {
    const older = Array.from({ length: 19 }, () => 'work' as const)
    expect(await blocks({ ...DATA, older, current: undefined, upcoming: 0 })).toHaveLength(20)
    expect(await blocks({ ...DATA, current: undefined, upcoming: 0 })).toEqual(['finished stopped', 'finished last stopped 2:04.8'])
  })
})

describe('progress', () => {
  test('should fill the current split', async () => {
    await blocks(DATA)
    const fill = document.querySelector('dashboard-split-bar')!.shadowRoot!.querySelector('.fill')!
    expect(fill.getAttribute('style')).toBe('width: 36%')
  })
})

describe('updates', () => {
  test('should only update when asked to', async () => {
    const bar = document.createElement('dashboard-split-bar') as DashboardSplitBar
    const label = () => bar.shadowRoot!.querySelector('.current span')?.textContent
    document.body.append(bar)
    bar.data = DATA
    await bar.updateComplete

    bar.data = { ...DATA, current: { progress: 0.38, label: '310 m left', isPaused: false } }
    await bar.updateComplete
    expect(label()).toBe('320 m left')

    bar.updateSplitBar = true
    await bar.updateComplete
    expect(label()).toBe('310 m left')
  })
})
