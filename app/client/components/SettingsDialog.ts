/*
  Open Rowing Monitor, https://github.com/JaapvanEkris/openrowingmonitor

  Component that renders the action buttons of the dashboard
*/

import { AppElement, html, css } from './AppElement'
import { customElement, property, query, state } from 'lit/decorators.js'
import { iconSettings } from '../lib/icons'
import './AppDialog'
import type { GuiConfig } from '../store/types'

@customElement('settings-dialog')
export class DashboardActions extends AppElement {
  static styles = css`
    .settings-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      font-size: 55%;
    }

    .grid-config {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .grid-config fieldset {
      border: 1px solid var(--theme-font-color);
      border-radius: var(--theme-border-radius);
      padding: 6px 10px;
    }

    .grid-config legend {
      text-align: left;
    }

    .grid-config label:not(.checkbox-setting),
    .range-setting {
      display: flex;
      flex-direction: column;
    }

    .grid-config label {
      margin-top: 6px;
    }

    input[type="range"] {
      width: 100%;
      cursor: pointer;
    }

    input[type="checkbox"] {
      cursor: pointer;
      flex-shrink: 0;
      width: 1.5em;
      height: 1.5em;
    }

    label > span {
      cursor: pointer;
      -webkit-user-select: none;
      user-select: none;
    }

    .icon {
      height: 1.6em;
    }

    .dialog-title {
      text-align: center;
    }

    .checkbox-settings {
      display: flex;
      flex-wrap: wrap;
      gap: 12px 24px;
    }

    .checkbox-setting {
      display: flex;
      align-items: center;
      gap: 8px;
      width: fit-content;
    }

    app-dialog > *:last-child {
      margin-bottom: -24px;
    }
  `

  @property({ type: Object })
   config!: GuiConfig

  @query('input[name="showIcons"]')
  _showIconInput!: HTMLInputElement

  @query('input[name="showSplits"]')
  _showSplitsInput!: HTMLInputElement

  @query('input[name="trueBlackTheme"]')
  _trueBlackThemeInput!: HTMLInputElement

  @state()
  _columns = 4

  @state()
  _rows = 2

  @state()
  _isPortrait = false

  @state()
  _showIcons = true

  @state()
  _showSplits = true

  @state()
  _trueBlackTheme = false

  @state()
  _autoSplitDistance = 500

  _orientationMediaQuery: MediaQueryList | null = null
  _handleOrientationChange = (e: MediaQueryListEvent) => {
    ;[this._columns, this._rows] = [this._rows, this._columns]
    this._isPortrait = e.matches
  }

  connectedCallback () {
    super.connectedCallback()
    this._orientationMediaQuery = window.matchMedia('(orientation: portrait)')
    this._orientationMediaQuery.addEventListener('change', this._handleOrientationChange)
  }

  disconnectedCallback () {
    super.disconnectedCallback()
    this._orientationMediaQuery?.removeEventListener('change', this._handleOrientationChange)
  }

  render () {
    return html`
    <app-dialog .isValid=${true} @close=${this.close}>
    <p class="dialog-title">${iconSettings}<br/>Settings</p>

    <div class="settings-list">
      <div class="grid-config">
        <fieldset>
          <legend>Grid layout (${this._isPortrait ? 'portrait' : 'landscape'})</legend>
          <label>
            <span>Columns: ${this._columns}</span>
            <input
              type="range" min="1" .max=${this._isPortrait ? '4' : '8'}
              .value=${String(this._columns)}
              @input=${(e: Event) => { this._columns = parseInt((e.target as HTMLInputElement).value, 10) }}
            />
          </label>
          <label>
            <span>Rows: ${this._rows}</span>
            <input
              type="range" min="1" .max=${this._isPortrait ? '8' : '4'}
              .value=${String(this._rows)}
              @input=${(e: Event) => { this._rows = parseInt((e.target as HTMLInputElement).value, 10) }}
            />
          </label>
          <label class="checkbox-setting">
            <span>Show splits</span>
            <input @change=${this.toggleSplits} name="showSplits" type="checkbox" />
          </label>
        </fieldset>
      </div>

      <label class="range-setting">
        <span>Auto split: ${this._autoSplitDistance > 0 ? `${this._autoSplitDistance} m` : 'off'}</span>
        <input
          name="autoSplitDistance" type="range" min="0" max="2000" step="250"
          .value=${String(this._autoSplitDistance)}
          @input=${(e: Event) => { this._autoSplitDistance = parseInt((e.target as HTMLInputElement).value, 10) }}
        />
      </label>
      <div class="checkbox-settings">
        <label class="checkbox-setting">
          <span>Show icons</span>
          <input @change=${this.toggleIcons} name="showIcons" type="checkbox" />
        </label>
        <label class="checkbox-setting">
          <span>True Black</span>
          <input @change=${this.toggleTrueBlackTheme} name="trueBlackTheme" type="checkbox" />
        </label>
      </div>
    </div>
    </app-dialog>
  `
  }

  firstUpdated () {
    this._isPortrait = window.matchMedia('(orientation: portrait)').matches
    const orientConfig = this._isPortrait ? this.config.gridConfig.portrait : this.config.gridConfig.landscape
    this._columns = orientConfig.columns
    this._rows = orientConfig.rows
    this._showIcons = this.config.showIcons
    this._showSplits = this.config.showSplits
    this._trueBlackTheme = this.config.trueBlackTheme ?? false
    this._autoSplitDistance = this.config.autoSplitDistance
    this._showIconInput.checked = this._showIcons
    this._showSplitsInput.checked = this._showSplits
    this._trueBlackThemeInput.checked = this._trueBlackTheme
  }

  toggleIcons (e: Event) {
    this._showIcons = (e.target as HTMLInputElement).checked
  }

  toggleSplits (e: Event) {
    this._showSplits = (e.target as HTMLInputElement).checked
  }

  toggleTrueBlackTheme (e: Event) {
    this._trueBlackTheme = (e.target as HTMLInputElement).checked
  }

  close (event: CustomEvent) {
    this.dispatchEvent(new CustomEvent('close'))
    if (event.detail === 'confirm') {
      const gridConfig = this._isPortrait ?
        {
          landscape: { columns: this._rows, rows: this._columns },
          portrait: { columns: this._columns, rows: this._rows }
        } :
        {
          landscape: { columns: this._columns, rows: this._rows },
          portrait: { columns: this._rows, rows: this._columns }
        }
      this.sendEvent('changeGuiSetting', {
        gridConfig,
        showIcons: this._showIcons,
        showSplits: this._showSplits,
        trueBlackTheme: this._trueBlackTheme,
        autoSplitDistance: this._autoSplitDistance
      })
    }
  }
}
