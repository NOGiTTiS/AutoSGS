import type {
  AutoSGSConfig,
  ColumnValidationResult,
  EntryModeKey,
  ModeSpec,
  ScoreMatrix,
} from './types'

export const MODE_SPECS: Record<EntryModeKey, ModeSpec> = {
  scores: {
    key: 'scores',
    label: 'ผลการเรียน',
    displayName: '📊 ผลการเรียน',
    expectedCols: null,
    extraRowEndTabs: 0,
    defaultDelayMs: 100,
    desc: 'ผลการเรียนรายวิชาทั่วไป (พิมพ์ + Tab ทุกช่อง)',
    showSaveReminder: false,
  },
  characteristics: {
    key: 'characteristics',
    label: 'คุณลักษณะอันพึงประสงค์',
    displayName: '⭐ คุณลักษณะฯ (8 ช่อง)',
    expectedCols: 8,
    extraRowEndTabs: 4,
    defaultDelayMs: 20,
    desc: '8 ช่อง (พิมพ์ + Tab) + Tab ท้ายแถว 4 ครั้ง',
    showSaveReminder: true,
    reminderMessage: '💾 กรุณากดปุ่ม "บันทึก" ในระบบ SGS ด้วยนะครับ!',
  },
  reading_analysis: {
    key: 'reading_analysis',
    label: 'การอ่าน คิดวิเคราะห์และเขียน',
    displayName: '📖 การอ่านฯ (5 ช่อง)',
    expectedCols: 5,
    extraRowEndTabs: 3,
    defaultDelayMs: 20,
    desc: '5 ช่อง (พิมพ์ + Tab) + Tab ท้ายแถว 3 ครั้ง',
    showSaveReminder: true,
    reminderMessage: '💾 กรุณากดปุ่ม "บันทึก" ในระบบ SGS ด้วยนะครับ!',
  },
}

export function isValidEntryMode(value: unknown): value is EntryModeKey {
  return value === 'scores' || value === 'characteristics' || value === 'reading_analysis'
}

export function getModeDelayMs(config: AutoSGSConfig, modeKey: EntryModeKey): number {
  if (modeKey === 'characteristics') {
    return config.delayCharacteristicsMs
  }
  if (modeKey === 'reading_analysis') {
    return config.delayReadingAnalysisMs
  }
  return config.delayScoresMs
}

export function setModeDelayMs(
  config: AutoSGSConfig,
  modeKey: EntryModeKey,
  delayMs: number,
): AutoSGSConfig {
  const clamped = Math.max(10, Math.min(500, Math.round(delayMs / 10) * 10))
  if (modeKey === 'characteristics') {
    return { ...config, delayCharacteristicsMs: clamped }
  }
  if (modeKey === 'reading_analysis') {
    return { ...config, delayReadingAnalysisMs: clamped }
  }
  return { ...config, delayScoresMs: clamped }
}

export function validateMatrixColumns(
  matrix: ScoreMatrix,
  modeKey: EntryModeKey,
): ColumnValidationResult {
  const spec = MODE_SPECS[modeKey]
  if (matrix.isEmpty || spec.expectedCols === null) {
    return {
      valid: true,
      expectedCols: spec.expectedCols,
      actualCols: matrix.totalColumns,
      warningMessage: null,
    }
  }

  if (matrix.totalColumns !== spec.expectedCols) {
    return {
      valid: false,
      expectedCols: spec.expectedCols,
      actualCols: matrix.totalColumns,
      warningMessage: `⚠️ โหมด "${spec.label}" ต้องการ ${spec.expectedCols} คอลัมน์ แต่ข้อมูลมี ${matrix.totalColumns} คอลัมน์`,
    }
  }

  return {
    valid: true,
    expectedCols: spec.expectedCols,
    actualCols: matrix.totalColumns,
    warningMessage: null,
  }
}
