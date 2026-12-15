import { getStrings } from './i18n'
import type {
  AutoSGSConfig,
  ColumnValidationResult,
  EntryModeKey,
  LanguageCode,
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

export function getLocalizedModeSpec(
  modeKey: EntryModeKey,
  lang: LanguageCode = 'th',
): ModeSpec {
  const base = MODE_SPECS[modeKey]
  const loc = getStrings(lang).modes[modeKey]
  return {
    ...base,
    label: loc.label,
    displayName: loc.displayName,
    desc: loc.desc,
    reminderMessage: loc.reminderMessage,
  }
}

export function validateMatrixColumns(
  matrix: ScoreMatrix,
  modeKey: EntryModeKey,
  lang: LanguageCode = 'th',
): ColumnValidationResult {
  const spec = getLocalizedModeSpec(modeKey, lang)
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
      warningMessage: getStrings(lang).warnColsMismatch(
        spec.label,
        spec.expectedCols,
        matrix.totalColumns,
      ),
    }
  }

  return {
    valid: true,
    expectedCols: spec.expectedCols,
    actualCols: matrix.totalColumns,
    warningMessage: null,
  }
}
