import {
  DEFAULT_CONFIG,
  loadConfig,
  saveConfig,
} from '../core/configStore'
import {
  AUTOSGS_HOST_ID,
  DomFillerEngine,
  collectAccessibleDocuments,
  isEditableTarget,
} from '../core/domFiller'
import { getStrings, type WebStrings } from '../core/i18n'
import {
  getLocalizedModeSpec,
  getModeDelayMs,
  setModeDelayMs,
  validateMatrixColumns,
} from '../core/modes'
import {
  playCountdownBeep,
  playStopTone,
  playSuccessChime,
} from '../core/soundNotifier'
import { createEmptyMatrix, parseTsv, summarizeMatrix } from '../core/tsvParser'
import type {
  AutoSGSConfig,
  ConfigStorageAdapter,
  EntryModeKey,
  HandoffStorageAdapter,
  ScoreMatrix,
} from '../core/types'
import { PANEL_CSS } from './styles'

const MAX_PREVIEW_ROWS = 50

export class AutoSGSFloatingPanel {
  private readonly storage: ConfigStorageAdapter
  private readonly handoff?: HandoffStorageAdapter
  private readonly engine = new DomFillerEngine()
  private config: AutoSGSConfig = { ...DEFAULT_CONFIG }
  private matrix: ScoreMatrix = createEmptyMatrix()
  private hostEl: HTMLDivElement | null = null
  private shadow: ShadowRoot | null = null
  private panelEl: HTMLDivElement | null = null
  private isVisible = true
  private isMinimized = false
  private preventKeyboardPopup = false
  private showPreview = false

  private lastFocusedEl: HTMLElement | null = null
  private lastFocusedDoc: Document | null = null
  private boundDocs = new Set<Document>()

  private readonly onWindowResizeBound = (): void => {
    this.clampPanelToViewport()
  }

  private readonly onFocusInBound = (e: FocusEvent): void => {
    const target = e.target as Element | null
    if (!target || target === this.hostEl || this.hostEl?.contains(target)) {
      return
    }
    if (isEditableTarget(target)) {
      this.lastFocusedEl = target
      this.lastFocusedDoc = target.ownerDocument
      this.updateTargetLabel()
    }
  }

  private readonly onKeyDownBound = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && this.engine.isRunning) {
      e.preventDefault()
      this.engine.stop(this.s().statusStopEsc)
      playStopTone(this.config.soundEnabled)
      return
    }
    if (e.key === this.config.startHotkey && !this.engine.isRunning && this.isVisible) {
      e.preventDefault()
      void this.handleStart(false)
    }
  }

  private s(): WebStrings {
    return getStrings(this.config.language)
  }

  constructor(storage: ConfigStorageAdapter, handoff?: HandoffStorageAdapter) {
    this.storage = storage
    this.handoff = handoff
  }

  async mount(): Promise<void> {
    this.config = await loadConfig(this.storage)
    const isCoarse =
      typeof window !== 'undefined' &&
      (Boolean(window.matchMedia?.('(pointer: coarse)')?.matches) ||
        (navigator.maxTouchPoints ?? 0) > 0)
    this.preventKeyboardPopup = isCoarse

    const existing = document.getElementById(AUTOSGS_HOST_ID) as HTMLDivElement | null
    if (existing) {
      existing.remove()
    }

    const host = document.createElement('div')
    host.id = AUTOSGS_HOST_ID
    document.body.appendChild(host)
    this.hostEl = host

    const shadow = host.attachShadow({ mode: 'open' })
    this.shadow = shadow

    const style = document.createElement('style')
    style.textContent = PANEL_CSS
    shadow.appendChild(style)

    const panel = document.createElement('div')
    panel.className = 'panel'
    this.panelEl = panel
    shadow.appendChild(panel)

    this.render()
    this.applyThemeAndScale()
    this.attachDocumentListeners()
    this.enableDrag()
    window.addEventListener('resize', this.onWindowResizeBound)
    this.captureCurrentActiveElement()
    void this.tryLoadHandoff()
  }

  toggle(): void {
    if (!this.panelEl) {
      return
    }
    this.isVisible = !this.isVisible
    this.panelEl.classList.toggle('hidden', !this.isVisible)
    if (this.isVisible) {
      this.attachDocumentListeners()
      void this.tryLoadHandoff()
    }
  }

  show(): void {
    this.isVisible = true
    this.panelEl?.classList.remove('hidden')
    this.attachDocumentListeners()
    void this.tryLoadHandoff()
  }

  hide(): void {
    this.isVisible = false
    this.panelEl?.classList.add('hidden')
  }

  destroy(): void {
    this.engine.stop(this.s().statusClosed)
    window.removeEventListener('resize', this.onWindowResizeBound)
    for (const doc of this.boundDocs) {
      doc.removeEventListener('focusin', this.onFocusInBound, true)
      doc.removeEventListener('keydown', this.onKeyDownBound, true)
    }
    this.boundDocs.clear()
    this.hostEl?.remove()
    this.hostEl = null
    this.shadow = null
    this.panelEl = null
  }

  private captureCurrentActiveElement(): void {
    const docs = collectAccessibleDocuments(document)
    for (const doc of docs) {
      const active = doc.activeElement
      if (active && isEditableTarget(active) && !this.hostEl?.contains(active)) {
        this.lastFocusedEl = active
        this.lastFocusedDoc = doc
        this.updateTargetLabel()
        return
      }
    }
  }

  private attachDocumentListeners(): void {
    const docs = collectAccessibleDocuments(document)
    for (const doc of docs) {
      if (this.boundDocs.has(doc)) {
        continue
      }
      doc.addEventListener('focusin', this.onFocusInBound, true)
      doc.addEventListener('keydown', this.onKeyDownBound, true)
      this.boundDocs.add(doc)
    }
  }

  private q<T extends HTMLElement>(selector: string): T | null {
    return this.shadow?.querySelector<T>(selector) ?? null
  }

  private render(): void {
    if (!this.panelEl) {
      return
    }

    const s = this.s()
    const mode = getLocalizedModeSpec(this.config.entryMode, this.config.language)
    const delayMs = getModeDelayMs(this.config, this.config.entryMode)
    const delaySec = (delayMs / 1000).toFixed(2)

    this.panelEl.innerHTML = `
      <div class="header" id="dragHeader">
        <div class="header-title" id="headerTitle">
          <img class="header-logo" src="https://autosgs.tn.ac.th/logo.png" alt="" onerror="this.style.display='none'">
          <span id="headerTitleText">AutoSGS Web</span>
        </div>
        <div class="header-actions">
          <button class="icon-btn" id="btnLang" title="${s.btnLangTitle}" style="font-weight:700">${s.btnLang}</button>
          <button class="icon-btn" id="btnTheme" title="${s.btnThemeTitle}">☀️</button>
          <button class="icon-btn" id="btnScale" title="${s.btnScaleTitle}">A</button>
          <button class="icon-btn" id="btnSound" title="${s.btnSoundTitle}">🔊</button>
          <button class="icon-btn" id="btnMinimize" title="${s.btnMinimizeTitle}">—</button>
          <button class="icon-btn" id="btnClose" title="${s.btnCloseTitle}">✕</button>
        </div>
      </div>
      <div class="body">
        <div class="mode-grid">
          <button class="mode-btn" data-mode="scores">${s.modeScoresBtn}</button>
          <button class="mode-btn" data-mode="characteristics">${s.modeCharBtn}</button>
          <button class="mode-btn" data-mode="reading_analysis">${s.modeReadBtn}</button>
        </div>
        <div class="muted-text" id="modeDesc">${mode.desc}</div>

        <div class="section-card">
          <div class="row-between">
            <button class="btn-primary" id="btnReadClipboard">${s.btnReadClip}</button>
            <button class="btn-secondary" id="btnTogglePreview">${s.btnPreview}</button>
          </div>
          <textarea class="paste-box" id="pasteBox" placeholder="${s.pastePlaceholder}"></textarea>
          <div class="summary-text" id="matrixSummary">${summarizeMatrix(this.matrix, this.config.language)}</div>
          <div class="warn-banner" id="colWarning" style="display:none"></div>
          <div class="preview-wrap" id="previewWrap" style="display:none"></div>
        </div>

        <div class="target-pill" id="targetPill">${s.targetDefault}</div>

        <div class="section-card">
          <div class="row-between">
            <span class="summary-text" id="speedLabel">${s.speedLabel}</span>
            <span class="summary-text" id="delayLabel">${delaySec}s ${delayMs <= 20 ? '⚡ Turbo' : ''}</span>
          </div>
          <input class="slider" id="delaySlider" type="range" min="10" max="500" step="10" value="${delayMs}">
          <label class="tablet-toggle">
            <input type="checkbox" id="chkTabletMode" ${this.preventKeyboardPopup ? 'checked' : ''}>
            <span id="tabletModeText">${s.tabletMode}</span>
          </label>
        </div>

        <div class="action-grid" id="actionRow">
          <button class="btn-primary" id="btnStartNow">${s.btnStartNow}</button>
          <button class="btn-secondary" id="btnStartCountdown">${s.btnCountdown(this.config.countdownSeconds)}</button>
        </div>
        <button class="btn-danger" id="btnEmergencyStop" style="display:none">${s.btnStop}</button>

        <div class="progress-wrap">
          <div class="progress-bar" id="progressBar"></div>
        </div>
        <div class="status-line" id="statusLine">${s.statusReady(this.config.startHotkey)}</div>

        <div class="warn-banner" id="saveReminder" style="display:none"></div>
      </div>
    `

    this.bindEvents()
    this.syncModeUI()
    this.syncHeaderIcons()
    this.updateTargetLabel()
  }

  private bindEvents(): void {
    this.q('#btnClose')?.addEventListener('click', () => this.hide())
    this.q('#btnMinimize')?.addEventListener('click', () => this.toggleMinimize())

    const tabletChk = this.q<HTMLInputElement>('#chkTabletMode')
    tabletChk?.addEventListener('change', () => {
      this.preventKeyboardPopup = Boolean(tabletChk.checked)
    })

    this.q('#btnLang')?.addEventListener('click', () => {
      this.config.language = this.config.language === 'th' ? 'en' : 'th'
      this.applyLanguage()
      void saveConfig(this.storage, this.config)
    })

    this.q('#btnTheme')?.addEventListener('click', () => {
      this.config.theme = this.config.theme === 'dark' ? 'light' : 'dark'
      this.applyThemeAndScale()
      this.syncHeaderIcons()
      void saveConfig(this.storage, this.config)
    })

    this.q('#btnScale')?.addEventListener('click', () => {
      const next = this.config.uiScale === 1 ? 1.15 : this.config.uiScale === 1.15 ? 1.3 : 1
      this.config.uiScale = next
      this.applyThemeAndScale()
      this.syncHeaderIcons()
      void saveConfig(this.storage, this.config)
    })

    this.q('#btnSound')?.addEventListener('click', () => {
      this.config.soundEnabled = !this.config.soundEnabled
      this.syncHeaderIcons()
      void saveConfig(this.storage, this.config)
    })

    const modeBtns = this.shadow?.querySelectorAll<HTMLButtonElement>('.mode-btn') ?? []
    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.mode as EntryModeKey | undefined
        if (!key || this.engine.isRunning) {
          return
        }
        this.config.entryMode = key
        this.syncModeUI()
        this.hideSaveReminder()
        void saveConfig(this.storage, this.config)
      })
    })

    this.q('#btnReadClipboard')?.addEventListener('click', () => {
      void this.readFromClipboard()
    })

    this.q('#btnTogglePreview')?.addEventListener('click', () => {
      this.showPreview = !this.showPreview
      this.renderPreview()
    })

    const pasteBox = this.q<HTMLTextAreaElement>('#pasteBox')
    pasteBox?.addEventListener('input', () => {
      const text = pasteBox.value
      if (text.trim() !== '') {
        this.loadMatrixText(text)
        pasteBox.value = ''
      }
    })

    const slider = this.q<HTMLInputElement>('#delaySlider')
    slider?.addEventListener('input', () => {
      const val = Number.parseInt(slider.value, 10)
      this.config = setModeDelayMs(this.config, this.config.entryMode, val)
      this.updateDelayLabel()
      void saveConfig(this.storage, this.config)
    })

    this.q('#btnStartNow')?.addEventListener('click', () => {
      void this.handleStart(false)
    })

    this.q('#btnStartCountdown')?.addEventListener('click', () => {
      void this.handleStart(true)
    })

    this.q('#btnEmergencyStop')?.addEventListener('click', () => {
      this.engine.stop(this.s().statusStopUser)
      playStopTone(this.config.soundEnabled)
    })
  }

  private applyLanguage(): void {
    const s = this.s()
    const setText = (sel: string, text: string): void => {
      const el = this.q(sel)
      if (el) {
        el.textContent = text
      }
    }
    const setTitle = (sel: string, title: string): void => {
      const el = this.q(sel)
      if (el) {
        el.title = title
      }
    }

    setText('#btnLang', s.btnLang)
    setTitle('#btnLang', s.btnLangTitle)
    setTitle('#btnTheme', s.btnThemeTitle)
    setTitle('#btnScale', s.btnScaleTitle)
    setTitle('#btnSound', s.btnSoundTitle)
    setTitle('#btnMinimize', s.btnMinimizeTitle)
    setTitle('#btnClose', s.btnCloseTitle)

    setText('.mode-btn[data-mode="scores"]', s.modeScoresBtn)
    setText('.mode-btn[data-mode="characteristics"]', s.modeCharBtn)
    setText('.mode-btn[data-mode="reading_analysis"]', s.modeReadBtn)

    setText('#btnReadClipboard', s.btnReadClip)
    setText('#btnTogglePreview', s.btnPreview)
    const pasteBox = this.q<HTMLTextAreaElement>('#pasteBox')
    if (pasteBox) {
      pasteBox.placeholder = s.pastePlaceholder
    }
    setText('#matrixSummary', summarizeMatrix(this.matrix, this.config.language))
    setText('#speedLabel', s.speedLabel)
    setText('#tabletModeText', s.tabletMode)
    setText('#btnStartNow', s.btnStartNow)
    setText('#btnStartCountdown', s.btnCountdown(this.config.countdownSeconds))
    setText('#btnEmergencyStop', s.btnStop)

    if (!this.engine.isRunning) {
      setText('#statusLine', s.statusReady(this.config.startHotkey))
      const statusEl = this.q('#statusLine')
      if (statusEl) {
        statusEl.className = 'status-line'
      }
    }

    const banner = this.q('#saveReminder')
    if (banner && banner.style.display !== 'none') {
      this.showSaveReminderIfNeeded()
    }

    this.syncModeUI()
    this.syncMinimizeUI()
    this.updateTargetLabel()
    this.renderPreview()
  }

  private applyThemeAndScale(): void {
    if (!this.panelEl) {
      return
    }
    this.panelEl.classList.toggle('dark', this.config.theme === 'dark')
    this.panelEl.style.transform = `scale(${this.config.uiScale})`
  }

  private syncHeaderIcons(): void {
    const themeBtn = this.q('#btnTheme')
    if (themeBtn) {
      themeBtn.textContent = this.config.theme === 'dark' ? '🌙' : '☀️'
    }
    const scaleBtn = this.q('#btnScale')
    if (scaleBtn) {
      scaleBtn.textContent =
        this.config.uiScale === 1 ? '100%' : this.config.uiScale === 1.15 ? '115%' : '130%'
    }
    const soundBtn = this.q('#btnSound')
    if (soundBtn) {
      soundBtn.textContent = this.config.soundEnabled ? '🔊' : '🔇'
    }
  }

  private syncModeUI(): void {
    const spec = getLocalizedModeSpec(this.config.entryMode, this.config.language)
    const btns = this.shadow?.querySelectorAll<HTMLButtonElement>('.mode-btn') ?? []
    btns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === this.config.entryMode)
    })
    const descEl = this.q('#modeDesc')
    if (descEl) {
      descEl.textContent = spec.desc
    }
    const slider = this.q<HTMLInputElement>('#delaySlider')
    if (slider) {
      slider.value = String(getModeDelayMs(this.config, this.config.entryMode))
    }
    this.updateDelayLabel()
    this.updateColumnValidation()
  }

  private updateDelayLabel(): void {
    const delayMs = getModeDelayMs(this.config, this.config.entryMode)
    const label = this.q('#delayLabel')
    if (label) {
      label.textContent = `${(delayMs / 1000).toFixed(2)}s ${delayMs <= 20 ? '⚡ Turbo' : ''}`
    }
  }

  private async readFromClipboard(): Promise<void> {
    const s = this.s()
    try {
      if (!navigator.clipboard?.readText) {
        this.setStatus(s.statusClipUnsupported, 'err')
        this.q<HTMLTextAreaElement>('#pasteBox')?.focus()
        return
      }
      const text = await navigator.clipboard.readText()
      if (!text.trim()) {
        this.setStatus(s.statusClipEmpty, 'err')
        return
      }
      this.loadMatrixText(text)
    } catch {
      this.setStatus(s.statusClipDenied, 'err')
      this.q<HTMLTextAreaElement>('#pasteBox')?.focus()
    }
  }

  private async tryLoadHandoff(): Promise<void> {
    if (!this.handoff || this.engine.isRunning) {
      return
    }
    const payload = await this.handoff.load()
    if (!payload || !payload.tsv || payload.tsv === this.matrix.rawText) {
      return
    }
    if (
      (payload.language === 'th' || payload.language === 'en') &&
      payload.language !== this.config.language
    ) {
      this.config.language = payload.language
      this.applyLanguage()
      void saveConfig(this.storage, this.config)
    }
    const s = this.s()
    const roomPart = payload.roomLabel ? ` ${payload.roomLabel}` : ''
    const countPart = payload.studentCount ? s.studentUnit(payload.studentCount) : ''
    this.loadMatrixText(payload.tsv, s.statusHandoffNewTea(roomPart, countPart))
  }

  private loadMatrixText(text: string, customStatus?: string): void {
    this.matrix = parseTsv(text)
    const s = this.s()

    if (this.matrix.source === 'NewTEA' && this.matrix.detectedMode) {
      if (this.config.entryMode !== this.matrix.detectedMode) {
        this.config.entryMode = this.matrix.detectedMode
        this.syncModeUI()
        void saveConfig(this.storage, this.config)
      }
    }

    const summaryEl = this.q('#matrixSummary')
    if (summaryEl) {
      summaryEl.textContent = summarizeMatrix(this.matrix, this.config.language)
    }
    this.syncMinimizeUI()
    this.updateColumnValidation()
    this.renderPreview()
    this.hideSaveReminder()
    if (!this.matrix.isEmpty) {
      if (customStatus) {
        this.setStatus(customStatus, 'ok')
      } else if (this.matrix.source === 'NewTEA' && this.matrix.detectedMode) {
        const modeLabel = getLocalizedModeSpec(
          this.matrix.detectedMode,
          this.config.language,
        ).label
        this.setStatus(s.statusAutoNewTea(modeLabel, this.matrix.totalRows), 'ok')
      } else {
        this.setStatus(s.statusLoaded(this.matrix.totalRows), 'ok')
      }
    } else {
      this.setStatus(s.statusNoReadableData, 'err')
    }
  }

  private updateColumnValidation(): void {
    const warnEl = this.q('#colWarning')
    if (!warnEl) {
      return
    }
    const result = validateMatrixColumns(
      this.matrix,
      this.config.entryMode,
      this.config.language,
    )
    if (!result.valid && result.warningMessage) {
      warnEl.textContent = result.warningMessage
      warnEl.style.display = 'block'
    } else {
      warnEl.style.display = 'none'
    }
  }

  private renderPreview(): void {
    const wrap = this.q('#previewWrap')
    if (!wrap) {
      return
    }
    if (!this.showPreview || this.matrix.isEmpty) {
      wrap.style.display = 'none'
      return
    }
    const s = this.s()
    wrap.style.display = 'block'
    const rows = this.matrix.rows.slice(0, MAX_PREVIEW_ROWS)
    let html = '<table class="preview-table"><thead><tr><th>#</th>'
    for (let c = 0; c < this.matrix.totalColumns; c += 1) {
      html += `<th>${s.previewColPrefix}${c + 1}</th>`
    }
    html += '</tr></thead><tbody>'
    rows.forEach((row, idx) => {
      html += `<tr><td>${idx + 1}</td>`
      row.forEach((cell) => {
        const safe = cell
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
        html += `<td>${safe === '' ? '<span style="opacity:0.4">-</span>' : safe}</td>`
      })
      html += '</tr>'
    })
    html += '</tbody></table>'
    if (this.matrix.totalRows > MAX_PREVIEW_ROWS) {
      html += `<div class="muted-text" style="padding:4px 6px">${s.previewMore(MAX_PREVIEW_ROWS, this.matrix.totalRows)}</div>`
    }
    wrap.innerHTML = html
  }

  private updateTargetLabel(): void {
    const pill = this.q('#targetPill')
    if (!pill) {
      return
    }
    const s = this.s()
    if (!this.lastFocusedEl || !this.lastFocusedEl.isConnected) {
      pill.textContent = s.targetDefault
      return
    }
    const nameAttr = this.lastFocusedEl.getAttribute('name')
    const idPart = this.lastFocusedEl.id ? `#${this.lastFocusedEl.id}` : nameAttr || 'input'
    const inFrame = Boolean(this.lastFocusedDoc && this.lastFocusedDoc !== document)
    pill.textContent = s.targetSelected(idPart, inFrame)
  }

  private setRunningUI(running: boolean): void {
    const actionRow = this.q('#actionRow')
    const stopBtn = this.q('#btnEmergencyStop')
    if (actionRow) {
      actionRow.style.display = running ? 'none' : 'grid'
    }
    if (stopBtn) {
      stopBtn.style.display = running ? 'block' : 'none'
    }
  }

  private setStatus(message: string, kind: 'normal' | 'ok' | 'err' = 'normal'): void {
    const el = this.q('#statusLine')
    if (!el) {
      return
    }
    el.textContent = message
    el.className = `status-line${kind === 'ok' ? ' ok' : kind === 'err' ? ' err' : ''}`
  }

  private setProgress(percent: number): void {
    const bar = this.q('#progressBar')
    if (bar) {
      bar.style.width = `${Math.max(0, Math.min(100, percent))}%`
    }
  }

  private showSaveReminderIfNeeded(): void {
    const spec = getLocalizedModeSpec(this.config.entryMode, this.config.language)
    const banner = this.q('#saveReminder')
    if (!banner) {
      return
    }
    if (spec.showSaveReminder && spec.reminderMessage) {
      banner.textContent = spec.reminderMessage
      banner.style.display = 'block'
    } else {
      banner.style.display = 'none'
    }
  }

  private hideSaveReminder(): void {
    const banner = this.q('#saveReminder')
    if (banner) {
      banner.style.display = 'none'
    }
  }

  private async handleStart(withCountdown: boolean): Promise<void> {
    if (this.engine.isRunning) {
      return
    }
    this.attachDocumentListeners()
    this.hideSaveReminder()
    const s = this.s()

    if (this.matrix.isEmpty) {
      this.setStatus(s.statusNoData, 'err')
      return
    }

    if (!this.lastFocusedEl || !this.lastFocusedEl.isConnected || !this.lastFocusedDoc) {
      this.setStatus(s.statusNoTarget, 'err')
      return
    }

    const spec = getLocalizedModeSpec(this.config.entryMode, this.config.language)
    const delayMs = getModeDelayMs(this.config, this.config.entryMode)

    this.setRunningUI(true)
    this.setProgress(0)

    await this.engine.start({
      matrix: this.matrix,
      startElement: this.lastFocusedEl,
      targetDoc: this.lastFocusedDoc,
      delayMs,
      countdownSeconds: withCountdown ? this.config.countdownSeconds : 0,
      extraRowEndTabs: spec.extraRowEndTabs,
      preventKeyboardPopup: this.preventKeyboardPopup,
      language: this.config.language,
      onCountdown: (sec) => {
        playCountdownBeep(this.config.soundEnabled)
        this.setStatus(s.statusCountdown(sec))
      },
      onProgress: (p) => {
        const pct = (p.cellIndex / p.totalCells) * 100
        this.setProgress(pct)
        this.setStatus(s.statusProgress(p.row, p.totalRows, p.cellIndex, p.totalCells))
      },
      onWarning: (msg) => {
        this.setStatus(msg, 'err')
      },
      onStopped: (reason) => {
        this.setRunningUI(false)
        this.setStatus(reason, 'err')
      },
      onFinished: (total) => {
        this.setRunningUI(false)
        this.setProgress(100)
        playSuccessChime(this.config.soundEnabled)
        this.setStatus(s.statusFinished(total), 'ok')
        this.showSaveReminderIfNeeded()
      },
    })
  }

  private toggleMinimize(): void {
    this.isMinimized = !this.isMinimized
    this.syncMinimizeUI()
    this.clampPanelToViewport()
  }

  private syncMinimizeUI(): void {
    if (!this.panelEl) {
      return
    }
    this.panelEl.classList.toggle('minimized', this.isMinimized)
    const minBtn = this.q('#btnMinimize')
    if (minBtn) {
      minBtn.textContent = this.isMinimized ? '▢' : '—'
    }
    const titleEl = this.q('#headerTitleText')
    if (titleEl) {
      titleEl.textContent =
        this.isMinimized && !this.matrix.isEmpty
          ? this.s().minimizedTitle(this.matrix.totalRows)
          : 'AutoSGS Web'
    }
  }

  private clampPanelToViewport(): void {
    const panel = this.panelEl
    if (!panel || !panel.style.left || panel.style.left === 'auto') {
      return
    }
    const currentLeft = Number.parseFloat(panel.style.left)
    const currentTop = Number.parseFloat(panel.style.top)
    if (Number.isNaN(currentLeft) || Number.isNaN(currentTop)) {
      return
    }
    const maxLeft = Math.max(8, window.innerWidth - 100)
    const maxTop = Math.max(8, window.innerHeight - 60)
    panel.style.left = `${Math.max(8, Math.min(maxLeft, currentLeft))}px`
    panel.style.top = `${Math.max(8, Math.min(maxTop, currentTop))}px`
  }

  private enableDrag(): void {
    const header = this.q('#dragHeader')
    const panel = this.panelEl
    if (!header || !panel) {
      return
    }

    let dragging = false
    let activePointerId: number | null = null
    let startX = 0
    let startY = 0
    let origLeft = 0
    let origTop = 0

    header.addEventListener('pointerdown', (e: PointerEvent) => {
      if ((e.target as HTMLElement)?.closest('button')) {
        return
      }
      dragging = true
      activePointerId = e.pointerId
      const rect = panel.getBoundingClientRect()
      startX = e.clientX
      startY = e.clientY
      origLeft = rect.left
      origTop = rect.top
      panel.style.right = 'auto'
      panel.style.left = `${origLeft}px`
      panel.style.top = `${origTop}px`
      header.setPointerCapture?.(e.pointerId)
      e.preventDefault()
    })

    const onMove = (e: PointerEvent): void => {
      if (!dragging || (activePointerId !== null && e.pointerId !== activePointerId)) {
        return
      }
      const nextLeft = Math.max(8, Math.min(window.innerWidth - 100, origLeft + (e.clientX - startX)))
      const nextTop = Math.max(8, Math.min(window.innerHeight - 60, origTop + (e.clientY - startY)))
      panel.style.left = `${nextLeft}px`
      panel.style.top = `${nextTop}px`
    }

    const onEnd = (e: PointerEvent): void => {
      if (activePointerId !== null && e.pointerId !== activePointerId) {
        return
      }
      dragging = false
      activePointerId = null
    }

    header.addEventListener('pointermove', onMove)
    header.addEventListener('pointerup', onEnd)
    header.addEventListener('pointercancel', onEnd)
  }
}
