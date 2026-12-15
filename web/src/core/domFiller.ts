import { getStrings } from './i18n'
import type { FillOptions, LanguageCode } from './types'

export const AUTOSGS_HOST_ID = 'autosgs-root-host'

const NON_TEXT_INPUT_TYPES = new Set([
  'hidden',
  'button',
  'submit',
  'reset',
  'checkbox',
  'radio',
  'file',
  'image',
])

export type EditableElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement

export function collectAccessibleDocuments(rootDoc: Document = document): Document[] {
  const docs: Document[] = []
  const visited = new Set<Document>()

  function visit(doc: Document): void {
    if (visited.has(doc)) {
      return
    }
    visited.add(doc)
    docs.push(doc)

    const frames = doc.querySelectorAll('iframe, frame')
    for (let i = 0; i < frames.length; i += 1) {
      const frame = frames[i] as HTMLIFrameElement | HTMLFrameElement
      try {
        const childDoc = frame.contentDocument
        if (childDoc && childDoc.documentElement) {
          visit(childDoc)
        }
      } catch {
        // Cross-origin frame: skip safely
      }
    }
  }

  visit(rootDoc)
  return docs
}

export function isEditableTarget(el: Element | null): el is EditableElement {
  if (!el) {
    return false
  }
  const tag = el.tagName.toUpperCase()
  if (tag === 'TEXTAREA') {
    const ta = el as HTMLTextAreaElement
    return !ta.disabled && !ta.readOnly
  }
  if (tag === 'SELECT') {
    const sel = el as HTMLSelectElement
    return !sel.disabled
  }
  if (tag === 'INPUT') {
    const inp = el as HTMLInputElement
    const type = (inp.type || 'text').toLowerCase()
    if (NON_TEXT_INPUT_TYPES.has(type)) {
      return false
    }
    return !inp.disabled && !inp.readOnly
  }
  return false
}

export function isElementVisible(el: HTMLElement): boolean {
  const doc = el.ownerDocument
  const win = doc.defaultView

  let curr: HTMLElement | null = el
  while (curr) {
    if (curr.hasAttribute('hidden')) {
      return false
    }
    const inlineDisplay = curr.style?.display
    const inlineVisibility = curr.style?.visibility
    if (inlineDisplay === 'none' || inlineVisibility === 'hidden') {
      return false
    }
    if (win && typeof win.getComputedStyle === 'function') {
      const style = win.getComputedStyle(curr)
      if (style.display === 'none' || style.visibility === 'hidden') {
        return false
      }
    }
    curr = curr.parentElement
  }

  // Only enforce client rect geometry when the browser actually computes layout
  const bodyRect = doc.body?.getBoundingClientRect?.()
  if (bodyRect && (bodyRect.width > 0 || bodyRect.height > 0)) {
    const rects = el.getClientRects?.()
    if (rects && rects.length === 0) {
      return false
    }
  }

  return true
}

function getEffectiveTabIndex(el: HTMLElement): number {
  const attr = el.getAttribute('tabindex')
  if (attr !== null) {
    const parsed = Number.parseInt(attr, 10)
    if (!Number.isNaN(parsed)) {
      return parsed
    }
  }
  return typeof el.tabIndex === 'number' ? el.tabIndex : 0
}

export function getTabbableElements(
  doc: Document,
  ignoreRootId: string = AUTOSGS_HOST_ID,
): HTMLElement[] {
  const selector =
    'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), a[href], [tabindex]'
  const candidates = doc.querySelectorAll(selector)
  const host = doc.getElementById(ignoreRootId)

  const items: Array<{ el: HTMLElement; tabIndex: number; order: number }> = []
  for (let i = 0; i < candidates.length; i += 1) {
    const el = candidates[i] as HTMLElement
    if (host && (el === host || host.contains(el))) {
      continue
    }
    const tabIdx = getEffectiveTabIndex(el)
    if (tabIdx < 0) {
      continue
    }
    if (!isElementVisible(el)) {
      continue
    }
    items.push({ el, tabIndex: tabIdx, order: i })
  }

  items.sort((a, b) => {
    const aPos = a.tabIndex > 0
    const bPos = b.tabIndex > 0
    if (aPos && bPos) {
      if (a.tabIndex !== b.tabIndex) {
        return a.tabIndex - b.tabIndex
      }
      return a.order - b.order
    }
    if (aPos) {
      return -1
    }
    if (bPos) {
      return 1
    }
    return a.order - b.order
  })

  return items.map((item) => item.el)
}

export function setElementValue(el: EditableElement, value: string, skipFocus = false): void {
  try {
    if (!skipFocus) {
      el.focus()
    }
    el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  } catch {
    // Ignore focus/scroll issues in headless environments
  }

  const tag = el.tagName.toUpperCase()
  const win = el.ownerDocument.defaultView
  let proto: object | undefined
  if (tag === 'INPUT') {
    proto = win?.HTMLInputElement?.prototype ?? HTMLInputElement.prototype
  } else if (tag === 'TEXTAREA') {
    proto = win?.HTMLTextAreaElement?.prototype ?? HTMLTextAreaElement.prototype
  } else if (tag === 'SELECT') {
    proto = win?.HTMLSelectElement?.prototype ?? HTMLSelectElement.prototype
  }

  const descriptor = proto ? Object.getOwnPropertyDescriptor(proto, 'value') : undefined
  if (descriptor?.set) {
    descriptor.set.call(el, value)
  } else {
    el.value = value
  }

  const EventCtor = win?.Event ?? Event
  el.dispatchEvent(new EventCtor('input', { bubbles: true }))
  el.dispatchEvent(new EventCtor('change', { bubbles: true }))
}

function dispatchBlur(el: HTMLElement): void {
  const EventCtor = el.ownerDocument.defaultView?.Event ?? Event
  el.dispatchEvent(new EventCtor('blur', { bubbles: false }))
}

function abortableSleep(ms: number, signal: AbortSignal): Promise<boolean> {
  if (signal.aborted) {
    return Promise.resolve(false)
  }
  if (ms <= 0) {
    return Promise.resolve(true)
  }
  return new Promise((resolve) => {
    const onAbort = (): void => {
      clearTimeout(timer)
      resolve(false)
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve(true)
    }, ms)
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

export class DomFillerEngine {
  private _isRunning = false
  private _controller: AbortController | null = null
  private _lang: LanguageCode = 'th'
  private _stopReason = getStrings('th').statusStopEsc
  private _highlightedEl: HTMLElement | null = null
  private _prevOutline = ''

  get isRunning(): boolean {
    return this._isRunning
  }

  private applyHighlight(el: HTMLElement): void {
    this.clearHighlight()
    this._highlightedEl = el
    this._prevOutline = el.style.outline
    el.style.outline = '2px solid #ec4899'
  }

  private clearHighlight(): void {
    if (this._highlightedEl) {
      this._highlightedEl.style.outline = this._prevOutline
      this._highlightedEl = null
      this._prevOutline = ''
    }
  }

  stop(reason?: string): void {
    this._stopReason = reason ?? getStrings(this._lang).statusStopEsc
    this._controller?.abort()
  }

  async start(options: FillOptions): Promise<boolean> {
    if (this._isRunning) {
      return false
    }

    const {
      matrix,
      startElement,
      targetDoc,
      delayMs,
      countdownSeconds,
      extraRowEndTabs,
      language = 'th',
      onCountdown,
      onProgress,
      onFinished,
      onStopped,
      onWarning,
    } = options

    this._lang = language
    const s = getStrings(language)
    this._stopReason = s.statusStopEsc

    if (matrix.isEmpty) {
      onStopped?.(s.statusNoData)
      return false
    }

    const initialTabbables = getTabbableElements(targetDoc)
    const startIndex = initialTabbables.indexOf(startElement)
    if (startIndex < 0) {
      onStopped?.(s.statusNoStartEl)
      return false
    }

    this._controller = new AbortController()
    const { signal } = this._controller
    this._isRunning = true

    try {
      // 1. Countdown phase
      if (countdownSeconds > 0) {
        for (let sec = countdownSeconds; sec > 0; sec -= 1) {
          if (signal.aborted) {
            onStopped?.(s.statusCancelledCountdown)
            return false
          }
          onCountdown?.(sec)
          const ok = await abortableSleep(1000, signal)
          if (!ok) {
            onStopped?.(s.statusCancelledCountdown)
            return false
          }
        }
      }

      if (signal.aborted) {
        onStopped?.(s.statusStoppedBeforeStart)
        return false
      }

      const skipFocus = Boolean(options.preventKeyboardPopup)
      if (skipFocus) {
        try {
          const active = targetDoc.activeElement as HTMLElement | null
          active?.blur?.()
        } catch {
          // Ignore blur errors
        }
      }

      // 2. Traversal & Fill phase
      let cursor = startIndex
      let cellCounter = 0
      let warnedReadonly = false

      for (let r = 0; r < matrix.rows.length; r += 1) {
        const row = matrix.rows[r]
        for (let c = 0; c < row.length; c += 1) {
          if (signal.aborted) {
            onStopped?.(this._stopReason)
            return false
          }

          const tabbables = getTabbableElements(targetDoc)
          const el = tabbables[cursor]
          if (!el) {
            onWarning?.(s.warnEndOfInputs(r + 1, c + 1))
            onFinished?.(cellCounter)
            return true
          }

          cellCounter += 1
          const cellValue = row[c]

          onProgress?.({
            row: r + 1,
            totalRows: matrix.totalRows,
            cellIndex: cellCounter,
            totalCells: matrix.totalCells,
            value: cellValue,
          })

          if (cellValue !== '') {
            if (isEditableTarget(el)) {
              this.applyHighlight(el)
              setElementValue(el, cellValue, skipFocus)
              dispatchBlur(el)
            } else if (!warnedReadonly) {
              warnedReadonly = true
              onWarning?.(s.warnReadonlySkipped)
            }
          } else {
            try {
              if (!skipFocus) {
                el.focus()
              }
              dispatchBlur(el)
            } catch {
              // Ignore focus errors
            }
          }

          cursor += 1
          const nextEl = tabbables[cursor]
          if (nextEl && !skipFocus) {
            try {
              nextEl.focus()
            } catch {
              // Ignore focus errors
            }
          }

          if (delayMs > 0) {
            const ok = await abortableSleep(delayMs, signal)
            if (!ok) {
              onStopped?.(this._stopReason)
              return false
            }
          }
        }

        // Extra Tab steps at row end (e.g. skip summary fields in SGS)
        if (extraRowEndTabs > 0) {
          cursor += extraRowEndTabs
          const tabbables = getTabbableElements(targetDoc)
          const landedEl = tabbables[cursor]
          if (landedEl && !skipFocus) {
            try {
              landedEl.focus()
            } catch {
              // Ignore focus errors
            }
          }
          if (delayMs > 0 && r < matrix.rows.length - 1) {
            const ok = await abortableSleep(delayMs, signal)
            if (!ok) {
              onStopped?.(this._stopReason)
              return false
            }
          }
        }
      }

      onFinished?.(cellCounter)
      return true
    } finally {
      this.clearHighlight()
      this._isRunning = false
      this._controller = null
    }
  }
}
