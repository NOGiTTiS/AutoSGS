import { describe, expect, test } from 'bun:test'
import { Window } from 'happy-dom'
import {
  DomFillerEngine,
  collectAccessibleDocuments,
} from '../src/core/domFiller'
import { MODE_SPECS } from '../src/core/modes'
import { parseTsv } from '../src/core/tsvParser'

function buildGradingTable(
  doc: Document,
  students: number,
  scoreCols: number,
  skipCols: number,
): HTMLInputElement[] {
  const table = doc.createElement('table')
  const scoreInputs: HTMLInputElement[] = []
  const stride = scoreCols + skipCols

  for (let r = 0; r < students; r += 1) {
    const tr = doc.createElement('tr')
    for (let c = 0; c < scoreCols; c += 1) {
      const td = doc.createElement('td')
      const inp = doc.createElement('input')
      inp.type = 'text'
      inp.id = `s${r}_c${c}`
      inp.tabIndex = r * stride + c + 1
      td.appendChild(inp)
      tr.appendChild(td)
      scoreInputs.push(inp)
    }
    for (let s = 0; s < skipCols; s += 1) {
      const td = doc.createElement('td')
      const skip = doc.createElement('input')
      skip.type = 'text'
      skip.readOnly = true
      skip.value = '-'
      skip.tabIndex = r * stride + scoreCols + s + 1
      td.appendChild(skip)
      tr.appendChild(td)
    }
    table.appendChild(tr)
  }

  doc.body.appendChild(table)
  return scoreInputs
}

describe('DomFillerEngine', () => {
  test('Mode 1 (scores): fills 2 students x 3 cols and fires input/change events', async () => {
    const win = new Window()
    const doc = win.document as unknown as Document
    const inputs = buildGradingTable(doc, 2, 3, 0)

    let eventCount = 0
    inputs.forEach((inp) => {
      inp.addEventListener('input', () => {
        eventCount += 1
      })
      inp.addEventListener('change', () => {
        eventCount += 1
      })
    })

    const matrix = parseTsv('18\t19\t20\n15\t16\t17')
    const engine = new DomFillerEngine()
    const ok = await engine.start({
      matrix,
      startElement: inputs[0],
      targetDoc: doc,
      delayMs: 0,
      countdownSeconds: 0,
      extraRowEndTabs: MODE_SPECS.scores.extraRowEndTabs,
    })

    expect(ok).toBe(true)
    expect(inputs.map((i) => i.value)).toEqual(['18', '19', '20', '15', '16', '17'])
    expect(eventCount).toBe(12)
  })

  test('Mode 2 (characteristics): skips 4 readonly summary cols per student', async () => {
    const win = new Window()
    const doc = win.document as unknown as Document
    const inputs = buildGradingTable(doc, 2, 8, 4)

    const matrix = parseTsv('3\t3\t3\t3\t3\t3\t3\t3\n3\t2\t3\t3\t2\t3\t3\t3')
    const engine = new DomFillerEngine()
    const ok = await engine.start({
      matrix,
      startElement: inputs[0],
      targetDoc: doc,
      delayMs: 0,
      countdownSeconds: 0,
      extraRowEndTabs: MODE_SPECS.characteristics.extraRowEndTabs,
    })

    expect(ok).toBe(true)
    expect(inputs.slice(0, 8).map((i) => i.value)).toEqual(['3', '3', '3', '3', '3', '3', '3', '3'])
    expect(inputs.slice(8, 16).map((i) => i.value)).toEqual(['3', '2', '3', '3', '2', '3', '3', '3'])
  })

  test('Mode 3 (reading_analysis): skips 3 readonly summary cols and preserves blank cells', async () => {
    const win = new Window()
    const doc = win.document as unknown as Document
    const inputs = buildGradingTable(doc, 2, 5, 3)
    inputs[2].value = 'KEEP'

    const matrix = parseTsv('3\t3\t\t3\t3\n2\t3\t3\t2\t3')
    const engine = new DomFillerEngine()
    const ok = await engine.start({
      matrix,
      startElement: inputs[0],
      targetDoc: doc,
      delayMs: 0,
      countdownSeconds: 0,
      extraRowEndTabs: MODE_SPECS.reading_analysis.extraRowEndTabs,
    })

    expect(ok).toBe(true)
    expect(inputs[2].value).toBe('KEEP')
    expect(inputs.slice(5, 10).map((i) => i.value)).toEqual(['2', '3', '3', '2', '3'])
  })

  test('Emergency stop halts within < 50ms without filling remaining cells', async () => {
    const win = new Window()
    const doc = win.document as unknown as Document
    const inputs = buildGradingTable(doc, 10, 3, 0)
    const rows = Array.from({ length: 10 }, () => '10\t20\t30').join('\n')
    const matrix = parseTsv(rows)

    const engine = new DomFillerEngine()
    let stoppedReason = ''

    const runPromise = engine.start({
      matrix,
      startElement: inputs[0],
      targetDoc: doc,
      delayMs: 40,
      countdownSeconds: 0,
      extraRowEndTabs: 0,
      onStopped: (reason) => {
        stoppedReason = reason
      },
    })

    await new Promise((r) => setTimeout(r, 30))
    const t0 = performance.now()
    engine.stop('หยุดฉุกเฉินโดยผู้ใช้ (ESC)')
    const ok = await runPromise
    const elapsed = performance.now() - t0

    expect(ok).toBe(false)
    expect(stoppedReason).toContain('ESC')
    expect(elapsed).toBeLessThan(50)
    expect(inputs[29].value).toBe('')
  })

  test('collectAccessibleDocuments and DomFillerEngine work inside same-origin iframe', async () => {
    const win = new Window({ url: 'https://sgs.local/main.html' })
    const topDoc = win.document as unknown as Document
    const iframe = topDoc.createElement('iframe')
    topDoc.body.appendChild(iframe)

    // happy-dom does not auto-initialize iframe.contentDocument synchronously without a frame document
    const childWin = new Window({ url: 'https://sgs.local/frame.html' })
    const childDoc = childWin.document as unknown as Document
    Object.defineProperty(iframe, 'contentDocument', {
      value: childDoc,
      configurable: true,
    })

    const frameInputs = buildGradingTable(childDoc, 1, 3, 0)

    const docs = collectAccessibleDocuments(topDoc)
    expect(docs.length).toBe(2)

    const engine = new DomFillerEngine()
    const ok = await engine.start({
      matrix: parseTsv('19\t20\t18'),
      startElement: frameInputs[0],
      targetDoc: childDoc,
      delayMs: 0,
      countdownSeconds: 0,
      extraRowEndTabs: 0,
    })

    expect(ok).toBe(true)
    expect(frameInputs.map((i) => i.value)).toEqual(['19', '20', '18'])
  })

  test('Tablet mode (preventKeyboardPopup): fills values and dispatches events without calling focus()', async () => {
    const win = new Window()
    const doc = win.document as unknown as Document
    const inputs = buildGradingTable(doc, 2, 3, 0)

    let focusCalls = 0
    let changeEvents = 0
    let blurEvents = 0
    inputs.forEach((inp) => {
      inp.focus = () => {
        focusCalls += 1
      }
      inp.addEventListener('change', () => {
        changeEvents += 1
      })
      inp.addEventListener('blur', () => {
        blurEvents += 1
      })
    })

    const engine = new DomFillerEngine()
    const ok = await engine.start({
      matrix: parseTsv('18\t19\t20\n15\t\t17'),
      startElement: inputs[0],
      targetDoc: doc,
      delayMs: 0,
      countdownSeconds: 0,
      extraRowEndTabs: 0,
      preventKeyboardPopup: true,
    })

    expect(ok).toBe(true)
    expect(inputs.map((i) => i.value)).toEqual(['18', '19', '20', '15', '', '17'])
    expect(focusCalls).toBe(0)
    expect(changeEvents).toBe(5)
    expect(blurEvents).toBe(6)
  })
})
