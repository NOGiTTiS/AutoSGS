import type { EntryModeKey, LanguageCode } from './types'

export interface WebStrings {
  btnLang: string
  btnLangTitle: string
  btnThemeTitle: string
  btnScaleTitle: string
  btnSoundTitle: string
  btnMinimizeTitle: string
  btnCloseTitle: string
  modeScoresBtn: string
  modeCharBtn: string
  modeReadBtn: string
  btnReadClip: string
  btnPreview: string
  pastePlaceholder: string
  targetDefault: string
  targetSelected: (id: string, inFrame: boolean) => string
  speedLabel: string
  tabletMode: string
  btnStartNow: string
  btnCountdown: (sec: number) => string
  btnStop: string
  statusReady: (hotkey: string) => string
  statusClosed: string
  statusStopEsc: string
  statusStopUser: string
  statusNoData: string
  statusNoTarget: string
  statusNoStartEl: string
  statusCancelledCountdown: string
  statusStoppedBeforeStart: string
  statusClipUnsupported: string
  statusClipEmpty: string
  statusClipDenied: string
  statusLoaded: (rows: number) => string
  statusAutoNewTea: (modeLabel: string, rows: number) => string
  statusHandoffNewTea: (roomPart: string, countPart: string) => string
  statusNoReadableData: string
  statusCountdown: (sec: number) => string
  statusProgress: (row: number, totalRows: number, cell: number, totalCells: number) => string
  statusFinished: (total: number) => string
  warnEndOfInputs: (row: number, col: number) => string
  warnReadonlySkipped: string
  warnColsMismatch: (label: string, expected: number, actual: number) => string
  summaryEmpty: string
  summaryText: (badge: string, rows: number, cols: number, cells: number, empty: number) => string
  previewColPrefix: string
  previewMore: (shown: number, total: number) => string
  minimizedTitle: (rows: number) => string
  studentUnit: (n: number) => string
  modes: Record<
    EntryModeKey,
    {
      label: string
      displayName: string
      desc: string
      reminderMessage?: string
    }
  >
}

export const STRINGS: Record<LanguageCode, WebStrings> = {
  th: {
    btnLang: 'TH',
    btnLangTitle: 'สลับภาษา (TH/EN)',
    btnThemeTitle: 'สลับธีม',
    btnScaleTitle: 'ขนาดตัวอักษร',
    btnSoundTitle: 'เปิด/ปิดเสียง',
    btnMinimizeTitle: 'ย่อ/ขยายหน้าต่าง',
    btnCloseTitle: 'ซ่อนหน้าต่าง',
    modeScoresBtn: '📊 ผลการเรียน',
    modeCharBtn: '⭐ คุณลักษณะฯ (8)',
    modeReadBtn: '📖 การอ่านฯ (5)',
    btnReadClip: '📋 อ่านคลิปบอร์ด',
    btnPreview: '👁️ พรีวิว',
    pastePlaceholder: 'หรือคลิกที่นี่แล้วกด Ctrl+V เพื่อวางคะแนนจาก Excel / NewTEA',
    targetDefault: '🎯 กรุณาคลิกช่องแรกบนหน้าเว็บ SGS',
    targetSelected: (id, inFrame) => `🎯 ช่องเริ่มต้น: ${id}${inFrame ? ' (ใน frame)' : ''}`,
    speedLabel: '⏱ ความเร็วต่อช่อง',
    tabletMode: '📱 โหมดแท็บเล็ต (ไม่เด้งแป้นพิมพ์)',
    btnStartNow: '▶ เริ่มกรอกทันที',
    btnCountdown: (sec) => `⏱ นับถอยหลัง ${sec} วิ`,
    btnStop: '🛑 หยุดฉุกเฉิน (ESC)',
    statusReady: (hk) => `พร้อมใช้งาน (กด ${hk} เพื่อเริ่ม / ESC เพื่อหยุด)`,
    statusClosed: 'ปิดหน้าต่าง AutoSGS',
    statusStopEsc: 'หยุดฉุกเฉินโดยผู้ใช้ (ESC)',
    statusStopUser: 'หยุดฉุกเฉินโดยผู้ใช้',
    statusNoData: 'ไม่พบข้อมูลที่จะกรอก',
    statusNoTarget: 'กรุณาคลิกเลือกช่องคะแนนแรกในหน้าเว็บ SGS ก่อน',
    statusNoStartEl: 'ไม่พบช่องเริ่มต้นในหน้าเว็บ กรุณาคลิกช่องแรกใหม่อีกครั้ง',
    statusCancelledCountdown: 'ยกเลิกระหว่างนับถอยหลัง',
    statusStoppedBeforeStart: 'ถูกหยุดก่อนเริ่มกรอก',
    statusClipUnsupported: 'เบราว์เซอร์ไม่รองรับการอ่านอัตโนมัติ กรุณาวาง Ctrl+V ในช่องด้านล่าง',
    statusClipEmpty: 'คลิปบอร์ดว่างเปล่า กรุณาคัดลอกคะแนนจาก Excel ก่อน',
    statusClipDenied: 'ไม่ได้รับสิทธิ์อ่านคลิปบอร์ด กรุณากด Ctrl+V ในช่องวางแทน',
    statusLoaded: (rows) => `โหลดข้อมูลสำเร็จ (${rows} แถว)`,
    statusAutoNewTea: (label, rows) =>
      `✨ ตรวจพบข้อมูลจาก NewTEA → สลับเป็นโหมด "${label}" อัตโนมัติ (${rows} แถว)`,
    statusHandoffNewTea: (roomPart, countPart) =>
      `🔗 รับข้อมูลจาก NewTEA อัตโนมัติ${roomPart}${countPart}`,
    statusNoReadableData: 'ไม่พบข้อมูลคะแนนที่อ่านได้',
    statusCountdown: (sec) => `กำลังเริ่มใน ${sec} วินาที... คลิกช่องแรกค้างไว้`,
    statusProgress: (r, tr, c, tc) => `กำลังกรอกแถวที่ ${r}/${tr} (ช่อง ${c}/${tc})`,
    statusFinished: (total) => `✅ กรอกเสร็จสมบูรณ์ ${total} ช่อง!`,
    warnEndOfInputs: (r, c) => `สิ้นสุดช่องกรอกในหน้าเว็บที่แถว ${r} ช่อง ${c}`,
    warnReadonlySkipped: 'พบช่องที่แก้ไขไม่ได้ (readonly/ปุ่ม) ข้ามอัตโนมัติ',
    warnColsMismatch: (label, expected, actual) =>
      `⚠️ โหมด "${label}" ต้องการ ${expected} คอลัมน์ แต่ข้อมูลมี ${actual} คอลัมน์`,
    summaryEmpty: 'ไม่พบข้อมูลในคลิปบอร์ด',
    summaryText: (badge, rows, cols, cells, empty) =>
      `${badge}${rows} แถว × ${cols} คอลัมน์ (รวม ${cells} ช่อง, ว่าง ${empty} ช่อง)`,
    previewColPrefix: 'ช.',
    previewMore: (shown, total) => `แสดง ${shown} จากทั้งหมด ${total} แถว`,
    minimizedTitle: (rows) => `AutoSGS (${rows} แถว)`,
    studentUnit: (n) => ` (${n} คน)`,
    modes: {
      scores: {
        label: 'ผลการเรียน',
        displayName: '📊 ผลการเรียน',
        desc: 'ผลการเรียนรายวิชาทั่วไป (พิมพ์ + Tab ทุกช่อง)',
      },
      characteristics: {
        label: 'คุณลักษณะอันพึงประสงค์',
        displayName: '⭐ คุณลักษณะฯ (8 ช่อง)',
        desc: '8 ช่อง (พิมพ์ + Tab) + Tab ท้ายแถว 4 ครั้ง',
        reminderMessage: '💾 กรุณากดปุ่ม "บันทึก" ในระบบ SGS ด้วยนะครับ!',
      },
      reading_analysis: {
        label: 'การอ่าน คิดวิเคราะห์และเขียน',
        displayName: '📖 การอ่านฯ (5 ช่อง)',
        desc: '5 ช่อง (พิมพ์ + Tab) + Tab ท้ายแถว 3 ครั้ง',
        reminderMessage: '💾 กรุณากดปุ่ม "บันทึก" ในระบบ SGS ด้วยนะครับ!',
      },
    },
  },
  en: {
    btnLang: 'EN',
    btnLangTitle: 'Switch Language (TH/EN)',
    btnThemeTitle: 'Toggle Theme',
    btnScaleTitle: 'UI Scale',
    btnSoundTitle: 'Toggle Sound',
    btnMinimizeTitle: 'Minimize / Expand',
    btnCloseTitle: 'Hide Panel',
    modeScoresBtn: '📊 Academic',
    modeCharBtn: '⭐ Traits (8)',
    modeReadBtn: '📖 Reading (5)',
    btnReadClip: '📋 Read Clipboard',
    btnPreview: '👁️ Preview',
    pastePlaceholder: 'Or click here and press Ctrl+V to paste scores from Excel / NewTEA',
    targetDefault: '🎯 Click the first score input in SGS',
    targetSelected: (id, inFrame) => `🎯 Target: ${id}${inFrame ? ' (in frame)' : ''}`,
    speedLabel: '⏱ Delay per cell',
    tabletMode: '📱 Tablet mode (suppress keyboard)',
    btnStartNow: '▶ Start Now',
    btnCountdown: (sec) => `⏱ Countdown ${sec}s`,
    btnStop: '🛑 Emergency Stop (ESC)',
    statusReady: (hk) => `Ready (Press ${hk} to start / ESC to stop)`,
    statusClosed: 'AutoSGS panel closed',
    statusStopEsc: 'Emergency stop by user (ESC)',
    statusStopUser: 'Stopped by user',
    statusNoData: 'No score data to fill',
    statusNoTarget: 'Please click the first score input in SGS first',
    statusNoStartEl: 'Start input not found. Please click the first cell again',
    statusCancelledCountdown: 'Cancelled during countdown',
    statusStoppedBeforeStart: 'Stopped before filling started',
    statusClipUnsupported: 'Clipboard read unsupported. Paste with Ctrl+V below',
    statusClipEmpty: 'Clipboard is empty. Copy scores from Excel or NewTEA first',
    statusClipDenied: 'Clipboard permission denied. Press Ctrl+V in the box above',
    statusLoaded: (rows) => `Loaded ${rows} rows`,
    statusAutoNewTea: (label, rows) =>
      `✨ NewTEA data detected → Switched to "${label}" (${rows} rows)`,
    statusHandoffNewTea: (roomPart, countPart) =>
      `🔗 Synced from NewTEA${roomPart}${countPart}`,
    statusNoReadableData: 'No readable score data found',
    statusCountdown: (sec) => `Starting in ${sec}s... Keep focus on the first cell`,
    statusProgress: (r, tr, c, tc) => `Filling row ${r}/${tr} (cell ${c}/${tc})`,
    statusFinished: (total) => `✅ Completed ${total} cells!`,
    warnEndOfInputs: (r, c) => `Reached end of SGS inputs at row ${r}, col ${c}`,
    warnReadonlySkipped: 'Read-only/button element encountered and skipped automatically',
    warnColsMismatch: (label, expected, actual) =>
      `⚠️ "${label}" expects ${expected} columns, but data has ${actual}`,
    summaryEmpty: 'No data in clipboard',
    summaryText: (badge, rows, cols, cells, empty) =>
      `${badge}${rows} rows × ${cols} cols (${cells} cells, ${empty} empty)`,
    previewColPrefix: 'C',
    previewMore: (shown, total) => `Showing ${shown} of ${total} rows`,
    minimizedTitle: (rows) => `AutoSGS (${rows} rows)`,
    studentUnit: (n) => ` (${n} students)`,
    modes: {
      scores: {
        label: 'Academic Scores',
        displayName: '📊 Academic Scores',
        desc: 'General subject scores (Type + Tab each cell)',
      },
      characteristics: {
        label: 'Desirable Characteristics',
        displayName: '⭐ Traits (8 cols)',
        desc: '8 cols (Type + Tab) + 4 extra Tabs at row end',
        reminderMessage: '💾 Please remember to click "Save" in SGS!',
      },
      reading_analysis: {
        label: 'Reading, Critical Thinking & Writing',
        displayName: '📖 Reading (5 cols)',
        desc: '5 cols (Type + Tab) + 3 extra Tabs at row end',
        reminderMessage: '💾 Please remember to click "Save" in SGS!',
      },
    },
  },
}

export function normalizeLanguage(value: unknown): LanguageCode {
  return value === 'en' ? 'en' : 'th'
}

export function getStrings(lang: LanguageCode = 'th'): WebStrings {
  return STRINGS[lang === 'en' ? 'en' : 'th']
}
