import { describe, expect, test } from 'bun:test'
import { Window } from 'happy-dom'
import { DEFAULT_CONFIG, normalizeConfig } from '../src/core/configStore'
import { DomFillerEngine } from '../src/core/domFiller'
import { STRINGS, getStrings, normalizeLanguage } from '../src/core/i18n'
import { getLocalizedModeSpec, validateMatrixColumns } from '../src/core/modes'
import { createEmptyMatrix, parseTsv, summarizeMatrix } from '../src/core/tsvParser'

describe('AutoSGS Web i18n', () => {
  test('STRINGS th and en have identical top-level keys', () => {
    const thKeys = Object.keys(STRINGS.th).sort()
    const enKeys = Object.keys(STRINGS.en).sort()
    expect(enKeys).toEqual(thKeys)
    expect(Object.keys(STRINGS.en.modes).sort()).toEqual(Object.keys(STRINGS.th.modes).sort())
  })

  test('normalizeLanguage and normalizeConfig default safely to th', () => {
    expect(normalizeLanguage('en')).toBe('en')
    expect(normalizeLanguage('th')).toBe('th')
    expect(normalizeLanguage('fr')).toBe('th')
    expect(normalizeLanguage(undefined)).toBe('th')

    expect(DEFAULT_CONFIG.language).toBe('th')
    expect(normalizeConfig(undefined).language).toBe('th')
    expect(normalizeConfig({ entryMode: 'scores' }).language).toBe('th')
    expect(normalizeConfig({ language: 'en' }).language).toBe('en')
  })

  test('getLocalizedModeSpec returns English and Thai specs while keeping counts', () => {
    const enChar = getLocalizedModeSpec('characteristics', 'en')
    expect(enChar.label).toBe('Desirable Characteristics')
    expect(enChar.expectedCols).toBe(8)
    expect(enChar.extraRowEndTabs).toBe(4)
    expect(enChar.showSaveReminder).toBe(true)
    expect(enChar.reminderMessage).toContain('Save')

    const thRead = getLocalizedModeSpec('reading_analysis', 'th')
    expect(thRead.label).toBe('การอ่าน คิดวิเคราะห์และเขียน')
    expect(thRead.expectedCols).toBe(5)
    expect(thRead.extraRowEndTabs).toBe(3)
  })

  test('validateMatrixColumns and summarizeMatrix support English output', () => {
    const empty = createEmptyMatrix()
    expect(summarizeMatrix(empty, 'en')).toBe('No data in clipboard')

    const threeCols = parseTsv('10\t20\t30')
    expect(summarizeMatrix(threeCols, 'en')).toBe('1 rows × 3 cols (3 cells, 0 empty)')

    const colCheck = validateMatrixColumns(threeCols, 'characteristics', 'en')
    expect(colCheck.valid).toBe(false)
    expect(colCheck.warningMessage).toContain('expects 8 columns, but data has 3')
  })

  test('DomFillerEngine emits English stop message when language is en', async () => {
    const win = new Window()
    const doc = win.document as unknown as Document
    const engine = new DomFillerEngine()
    let stoppedReason = ''
    const ok = await engine.start({
      matrix: createEmptyMatrix(),
      startElement: doc.createElement('input'),
      targetDoc: doc,
      delayMs: 10,
      countdownSeconds: 0,
      extraRowEndTabs: 0,
      language: 'en',
      onStopped: (r) => {
        stoppedReason = r
      },
    })
    expect(ok).toBe(false)
    expect(stoppedReason).toBe(getStrings('en').statusNoData)
  })
})
