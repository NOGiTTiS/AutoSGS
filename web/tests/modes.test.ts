import { describe, expect, test } from 'bun:test'
import { DEFAULT_CONFIG } from '../src/core/configStore'
import {
  MODE_SPECS,
  getModeDelayMs,
  setModeDelayMs,
  validateMatrixColumns,
} from '../src/core/modes'
import { parseTsv } from '../src/core/tsvParser'

describe('modes and config', () => {
  test('MODE_SPECS matches all 3 SGS grading modes', () => {
    expect(MODE_SPECS.scores.label).toBe('ผลการเรียน')
    expect(MODE_SPECS.scores.expectedCols).toBeNull()
    expect(MODE_SPECS.scores.extraRowEndTabs).toBe(0)
    expect(MODE_SPECS.scores.showSaveReminder).toBe(false)

    expect(MODE_SPECS.characteristics.label).toBe('คุณลักษณะอันพึงประสงค์')
    expect(MODE_SPECS.characteristics.expectedCols).toBe(8)
    expect(MODE_SPECS.characteristics.extraRowEndTabs).toBe(4)
    expect(MODE_SPECS.characteristics.showSaveReminder).toBe(true)

    expect(MODE_SPECS.reading_analysis.label).toBe('การอ่าน คิดวิเคราะห์และเขียน')
    expect(MODE_SPECS.reading_analysis.expectedCols).toBe(5)
    expect(MODE_SPECS.reading_analysis.extraRowEndTabs).toBe(3)
    expect(MODE_SPECS.reading_analysis.showSaveReminder).toBe(true)
  })

  test('maintains independent per-mode delays', () => {
    expect(getModeDelayMs(DEFAULT_CONFIG, 'scores')).toBe(100)
    expect(getModeDelayMs(DEFAULT_CONFIG, 'characteristics')).toBe(20)
    expect(getModeDelayMs(DEFAULT_CONFIG, 'reading_analysis')).toBe(20)

    const updated = setModeDelayMs(DEFAULT_CONFIG, 'characteristics', 50)
    expect(getModeDelayMs(updated, 'characteristics')).toBe(50)
    expect(getModeDelayMs(updated, 'scores')).toBe(100)
  })

  test('validates column counts for characteristics and reading_analysis', () => {
    const threeCols = parseTsv('10\t20\t30')
    expect(validateMatrixColumns(threeCols, 'scores').valid).toBe(true)
    expect(validateMatrixColumns(threeCols, 'characteristics').valid).toBe(false)
    expect(validateMatrixColumns(threeCols, 'reading_analysis').valid).toBe(false)

    const eightCols = parseTsv('3\t3\t3\t3\t3\t3\t3\t3')
    expect(validateMatrixColumns(eightCols, 'characteristics').valid).toBe(true)

    const fiveCols = parseTsv('3\t3\t3\t3\t3')
    expect(validateMatrixColumns(fiveCols, 'reading_analysis').valid).toBe(true)
  })
})
