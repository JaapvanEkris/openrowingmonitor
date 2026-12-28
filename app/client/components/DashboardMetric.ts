/*
  Open Rowing Monitor, https://github.com/JaapvanEkris/openrowingmonitor

  Component that renders a metric of the dashboard
*/

import { AppElement, html, css } from './AppElement'
import { customElement, property } from 'lit/decorators.js'

@customElement('dashboard-metric')
export class DashboardMetric extends AppElement {
  static styles = css`
    :host {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      container-type: size;
    }

    /* Holds an icon or a text label. Both take up the same space, so the values of neighboring tiles line up */
    .icon {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 1.8em;
      margin-bottom: 0.2em;
      font-size: 80%;
    }

    .icon svg {
      height: 100%;
      aspect-ratio: 1;
    }

    .metric-value {
      font-size: 180%;
      line-height: 1;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }

    /* Also takes up its space without a unit, so the values line up */
    .metric-unit {
      height: 1.2em;
      margin-top: 0.1em;
      font-size: 80%;
      line-height: 1.2;
      opacity: 0.8;
    }

    /* Follows the size of the tile. Browsers without container units keep the sizes above */
    @supports (width: 1cqi) {
      .icon {
        height: min(28cqb, 36cqi);
        margin-bottom: 4cqb;
        font-size: min(14cqi, 16cqb);
      }

      .metric-value {
        font-size: min(33cqi, 94cqi / var(--value-width), 44cqb);
      }

      .metric-unit {
        font-size: min(13cqi, 14cqb);
      }
    }
  `

  @property({ type: Object })
  icon: unknown = ''

  @property({ type: String })
  unit = ''

  @property({ type: String })
  value: string | number | undefined

  // The width of the value in em, for a font with wide digits (like DejaVu Sans on a Raspberry Pi)
  _valueWidth (value: string | number): number {
    return [...String(value)].reduce((width, character) => width + (/[:.-]/.test(character) ? 0.36 : 0.64), 0)
  }

  render () {
    const value = this.value ?? '--'
    return html`
      <div class="${this.icon !== '' ? 'icon' : 'label'}">
        ${this.icon}
      </div>
      <div class="metric-value" style="--value-width: ${this._valueWidth(value).toFixed(2)}">${value}</div>
      <div class="metric-unit">${this.unit}</div>
      <slot></slot>
    `
  }
}
