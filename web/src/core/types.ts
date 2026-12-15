export type EntryModeKey = 'scores' | 'characteristics' | 'reading_analysis'
export type LanguageCode = 'th' | 'en'

export interface ScoreMatrix {
  totalRows: number
  totalColumns: number
  totalCells: number
  emptyCellsCount: number
  rows: string[][]
  rawText: string
  isEmpty: boolean
  source?: 'NewTEA' | null
  detectedMode?: EntryModeKey | null
}

export interface ModeSpec {
  key: EntryModeKey
  label: string
  displayName: string
  expectedCols: number | null
  extraRowEndTabs: number
  defaultDelayMs: number
  desc: string
  showSaveReminder: boolean
  reminderMessage?: string
}

export type UIScale = 1 | 1.15 | 1.3
export type ThemeMode = 'light' | 'dark'

export interface AutoSGSConfig {
  entryMode: EntryModeKey
  delayScoresMs: number
  delayCharacteristicsMs: number
  delayReadingAnalysisMs: number
  countdownSeconds: number
  startHotkey: string
  soundEnabled: boolean
  theme: ThemeMode
  uiScale: UIScale
  language: LanguageCode
}

export interface ConfigStorageAdapter {
  load(): Promise<Partial<AutoSGSConfig> | null>
  save(config: AutoSGSConfig): Promise<void>
}

export type NewTEAHandoffMode =
  | 'SCORES_MIDTERM'
  | 'SCORES_FINAL'
  | 'SCORES_ALL'
  | 'DESIRABLE'
  | 'READING'

export interface NewTEAHandoffPayload {
  tsv: string
  mode: NewTEAHandoffMode
  roomLabel?: string
  courseCode?: string
  studentCount?: number
  language?: LanguageCode
  timestamp: number
}

export interface HandoffStorageAdapter {
  load(): Promise<NewTEAHandoffPayload | null>
  clear(): Promise<void>
}

export interface ColumnValidationResult {
  valid: boolean
  expectedCols: number | null
  actualCols: number
  warningMessage: string | null
}

export interface FillProgress {
  row: number
  totalRows: number
  cellIndex: number
  totalCells: number
  value: string
}

export interface FillCallbacks {
  onCountdown?: (secondsLeft: number) => void
  onProgress?: (progress: FillProgress) => void
  onFinished?: (totalProcessed: number) => void
  onStopped?: (reason: string) => void
  onWarning?: (message: string) => void
}

export interface FillOptions extends FillCallbacks {
  matrix: ScoreMatrix
  startElement: HTMLElement
  targetDoc: Document
  delayMs: number
  countdownSeconds: number
  extraRowEndTabs: number
  preventKeyboardPopup?: boolean
  language?: LanguageCode
}
