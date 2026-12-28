/*
  Open Rowing Monitor, https://github.com/JaapvanEkris/openrowingmonitor

  Component that shows the finished splits, the current split and the splits to come
*/

import { AppElement, html, css, TemplateResult } from './AppElement'
import { customElement, property, state } from 'lit/decorators.js'
import type { SplitBarData } from '../lib/split-utils'

@customElement('dashboard-split-bar')
export class DashboardSplitBar extends AppElement {
  static styles = css`
    :host {
      display: flex;
      gap: 0.15em;
      height: 1.7em;
      min-width: 0; /* the current split gives way, the bar must not widen the page */
      contain: layout paint; /* a change in the bar doesn't affect the tiles */
      overflow: hidden;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }

    .block {
      display: flex;
      flex: none;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      width: 1.3em;
      border: 1px solid var(--theme-progress-color);
      border-radius: var(--theme-border-radius);
      background: var(--theme-widget-color);
    }

    .block span {
      font-size: 0.6em;
      /* a sharp outline, to keep the text apart from the fill */
      text-shadow: 0.06em 0.06em var(--theme-widget-color), -0.06em 0.06em var(--theme-widget-color), 0.06em -0.06em var(--theme-widget-color), -0.06em -0.06em var(--theme-widget-color);
    }

    .finished {
      background: var(--theme-progress-fill);
    }

    .rest {
      width: 0.3em;
      background: var(--theme-rest-color);
      border-color: var(--theme-rest-color);
    }

    .count, .last {
      width: auto;
      padding: 0 0.4em;
    }

    .last span {
      font-size: 0.8em;
    }

    /* Without a current split, there is room for all the finished ones */
    .stopped {
      flex: 1;
      min-width: 0;
    }

    .last.stopped {
      min-width: max-content;
    }

    .current {
      position: relative;
      flex: 1;
      width: auto;
      min-width: 0;
      overflow: hidden;
    }

    .current span {
      position: relative;
      font-size: 0.95em;
      font-weight: bold;
    }

    .fill {
      position: absolute;
      inset: 0 auto 0 0;
      background: var(--theme-progress-color); /* stands out from the finished splits */
    }

    /* A pause has no progress of its own, so it fills the entire block */
    .current.paused {
      background: var(--theme-rest-color);
      border-color: var(--theme-rest-color);
    }

    .paused .fill {
      display: none;
    }

    .unknown {
      width: 2.4em;
      border: 0;
      background: linear-gradient(90deg, var(--theme-progress-color), transparent);
      opacity: 0.6;
    }
  `

  @property({ type: Object })
  data?: SplitBarData

  // Metrics arrive several times per second. Like the force curve, once per stroke is enough and saves a lot of repaints
  @property({ type: Boolean })
  updateSplitBar = false

  // The number of blocks that fit on either side of the current split, above that we show a count
  @state()
  _maxBlocks = 3

  _resizeObserver = new ResizeObserver(() => { this._computeMaxBlocks() })

  connectedCallback () {
    super.connectedCallback()
    this._resizeObserver.observe(this)
  }

  disconnectedCallback () {
    super.disconnectedCallback()
    this._resizeObserver.disconnect()
  }

  shouldUpdate (changedProperties: Map<string, unknown>) {
    return this.updateSplitBar || changedProperties.has('_maxBlocks') || !this.hasUpdated
  }

  // The blocks on each side get about a sixth of the width, so the current split stays by far the largest
  _computeMaxBlocks () {
    const blockWidth = 1.45 * parseFloat(getComputedStyle(this).fontSize) // including the gap
    this._maxBlocks = Math.max(Math.floor(this.clientWidth * 0.17 / blockWidth), 1)
  }

  render () {
    if (!this.data) { return html`` }
    const { lastPace, restAfterLast, current } = this.data
    return html`
      ${this._renderOlder()}
      ${lastPace ? html`<div class="block finished last ${current ? '' : 'stopped'}"><span>${lastPace}</span></div>` : ''}
      ${restAfterLast ? html`<div class="block rest"></div>` : ''}
      ${current ?
        html`<div class="block current ${current.isPaused ? 'paused' : ''}">
          <div class="fill" style="width: ${100 * current.progress}%"></div>
          <span>${current.label}</span>
        </div>` :
        ''}
      ${this._renderUpcoming()}
    `
  }

  _renderOlder (): TemplateResult | TemplateResult[] {
    const older = this.data?.older ?? []
    const numberOfSplits = older.filter((type) => type === 'work').length
    if (this.data?.current && numberOfSplits > this._maxBlocks) { return html`<div class="block finished count"><span>${numberOfSplits}</span></div>` }
    return older.map((type) => html`<div class="block ${type === 'rest' ? 'rest' : `finished ${this.data?.current ? '' : 'stopped'}`}"></div>`)
  }

  _renderUpcoming (): TemplateResult | TemplateResult[] {
    const upcoming = this.data?.upcoming ?? null
    if (upcoming === null) { return html`<div class="block unknown"></div>` }
    if (upcoming > this._maxBlocks) { return html`<div class="block count"><span>${upcoming}</span></div>` }
    return Array.from({ length: upcoming }, () => html`<div class="block"></div>`)
  }
}
