# AutoSGS Chrome Extension — Chrome Web Store Listing & Release Guide

- **Extension ID:** `mdfngcmmcknleimggfhjdjpmledoogea`
- **Chrome Web Store URL:** `https://chromewebstore.google.com/detail/mdfngcmmcknleimggfhjdjpmledoogea`
- **Current Version:** `1.1.0` (updated from `1.0.0`)
- **Upload Package Path:** `apps/sgs/web/dist/extension/autosgs-extension-v1.1.0.zip`

---

## 1. Store Listing — Thai (`th`, Default)

### Extension Name (43 chars)
```text
AutoSGS — ระบบช่วยกรอกคะแนน SGS (TU-North)
```

### Short Summary / Manifest Description (120 chars, limit 132)
```text
ช่วยกรอกคะแนนจาก Excel / Google Sheets / NewTEA ลงระบบ SGS อัตโนมัติ ครบ 3 โหมด รองรับภาษาไทย/อังกฤษ ไม่ต้องติดตั้ง .exe
```

### Detailed Description (Thai)
```text
AutoSGS — ส่วนขยายช่วยกรอกคะแนนลงระบบ SGS (Secondary Grading System) อัตโนมัติสำหรับครูผู้สอน พัฒนาโดยโรงเรียนเตรียมอุดมศึกษา ภาคเหนือ (TU-North) เพื่อลดเวลาการคีย์คะแนนซ้ำซ้อน ไม่ต้องติดตั้งไฟล์ .exe และใช้งานได้ทั้งบน Windows, macOS และ Chromebook

✨ ฟีเจอร์หลัก
• รองรับครบทั้ง 3 โหมดของระบบ SGS:
  1. ผลการเรียน: กรอกคะแนนทีละช่องพร้อมเลื่อนช่อง (Tab) อัตโนมัติ
  2. คุณลักษณะอันพึงประสงค์ (8 ข้อ): กรอกครบ 8 ช่องแล้วกด Tab ข้ามไปนักเรียนคนถัดไปให้อัตโนมัติ
  3. การอ่าน คิดวิเคราะห์และเขียน (5 ข้อ): กรอกครบ 5 ช่องแล้วกด Tab ข้ามไปนักเรียนคนถัดไปให้อัตโนมัติ
• รองรับ 2 ภาษา (ไทย / อังกฤษ) ในตัว [ใหม่ใน v1.1.0]:
  สลับภาษา TH / EN ได้ทันทีจากปุ่มมุมบนขวาของหน้าต่างลอย เหมาะสำหรับทั้งครูไทยและครูต่างชาติ
• เชื่อมต่อระบบ NewTEA (tea.tn.ac.th) ข้ามแท็บอัตโนมัติ:
  ส่งคะแนนและภาษาที่เลือกจากหน้า NewTEA มายังหน้าต่าง AutoSGS ได้ทันทีโดยไม่ต้องคัดลอกเองซ้ำ
• ข้ามช่องว่างและรองรับรหัสสถานะ สพฐ. (ข, ร, มส, ผ, มผ) อย่างแม่นยำ
• ปรับความเร็วในการกรอกแยกอิสระตามโหมด พร้อมแถบเตือนให้กดบันทึกใน SGS
• ใช้งานสะดวกด้วยคีย์ลัด: กด Alt+Shift+S เพื่อเปิด/ซ่อนหน้าต่าง, F2 เพื่อเริ่มกรอก และ ESC เพื่อหยุดฉุกเฉินทันที

🔒 ความปลอดภัยและความเป็นส่วนตัว
• ประมวลผลทั้งหมดภายในเบราว์เซอร์ของผู้ใช้ 100%
• ไม่มีการเก็บข้อมูลส่วนบุคคล ไม่ส่งข้อมูลคะแนนออกไปยังเซิร์ฟเวอร์ภายนอก
```

---

## 2. Store Listing — English (`en`, Optional Secondary Store Language)

### Extension Name (42 chars)
```text
AutoSGS — SGS Auto Score Filler (TU-North)
```

### Short Summary / Manifest Description (124 chars, limit 132)
```text
Auto-fill scores from Excel, Google Sheets, or NewTEA into SGS across all 3 modes. Supports Thai & English — no .exe needed.
```

### Detailed Description (English)
```text
AutoSGS helps teachers automatically fill student scores from Excel, Google Sheets, or NewTEA into Thailand's Secondary Grading System (SGS) directly inside Chrome or Edge — no .exe installation required. Developed by Triam Udom Suksa School Of The North (TU-North).

✨ Key Features
• All 3 SGS Grading Modes Supported:
  1. Academic Grades: Fills cell by cell with automatic Tab navigation.
  2. Desirable Characteristics (8 items): Auto-fills 8 cells and skips cleanly to the next student row.
  3. Reading, Analytical Thinking & Writing (5 items): Auto-fills 5 cells and advances to the next student automatically.
• Built-in Thai / English Language Switcher [New in v1.1.0]:
  Switch the floating panel between TH and EN with one click — ideal for both Thai and international teachers.
• Automatic Cross-Tab Sync with NewTEA (tea.tn.ac.th):
  Transfers scores and the active language seamlessly from NewTEA to the AutoSGS panel.
• Preserves blank cells and Thai OBEC status codes (ข, ร, มส, ผ, มผ) accurately.
• Per-mode speed control, save reminder banner, and quick shortcuts: Alt+Shift+S to toggle panel, F2 to start, and ESC for emergency stop.

🔒 Privacy & Security
• Runs 100% locally in your browser.
• Collects no personal data and never sends student scores to external servers.
```

---

## 3. What's New / Release Notes (`v1.1.0`)

### Thai (แนะนำใส่ช่อง What's new สำหรับร้านค้าภาษาไทย)
```text
v1.1.0 — รองรับ 2 ภาษา (ไทย / อังกฤษ) เต็มรูปแบบ
• เพิ่มปุ่มสลับภาษา TH / EN บนหน้าต่างลอยของ AutoSGS สำหรับทั้งครูไทยและครูต่างชาติ
• รองรับ _locales (th / en) ในตัว Extension ให้แสดงชื่อและคำอธิบายตามภาษาของเบราว์เซอร์อัตโนมัติ
• รับการซิงค์ภาษาที่เลือกจากระบบ NewTEA (tea.tn.ac.th) ข้ามแท็บอัตโนมัติพร้อมข้อมูลคะแนน
• ปรับปรุงการจัดการช่องว่างและโหมดประเมินให้เสถียรยิ่งขึ้น
```

### English
```text
v1.1.0 — Full Thai & English Bilingual Support
• Added a TH / EN language switcher directly inside the AutoSGS floating panel for Thai and international teachers.
• Added native Chrome Extension _locales (th / en) so the extension name and description adapt automatically to the browser language.
• Automatically syncs the selected language alongside score data when launched from NewTEA (tea.tn.ac.th).
• Improved blank-cell handling and stability across all 3 SGS grading modes.
```

---

## 4. Chrome Web Store Privacy & Permission Justifications (If Prompted During Review)

- **Single Purpose:** Automatically fills tabular student score data copied by the teacher (or synced from the school's NewTEA portal) into the active SGS grading webpage.
- **`activeTab`:** Injects and toggles the AutoSGS floating score-filler panel only when the user explicitly clicks the extension icon or presses `Alt+Shift+S` on the active grading tab.
- **`scripting`:** Executes the bundled local `content.js` script on the user-triggered active tab to render the floating Shadow DOM panel and dispatch standard input/keyboard events into the grading cells.
- **`storage`:** Saves user preferences locally (`chrome.storage.local`), including selected UI language (`th`/`en`), per-mode typing speed, and temporary score payload synced from NewTEA.
- **Host `content_scripts` (`https://tea.tn.ac.th/*`, `http://tea.local/*`, `http://192.168.165.11:8010/*`, `http://localhost:3000/*`):** Bridges score payloads and language preference from the school's NewTEA web app to `chrome.storage.local` when the teacher clicks "Send to AutoSGS".
- **Remote Code:** No (all scripts are bundled directly inside the extension package).
- **Data Collection:** None (no analytics, no telemetry, no external transmission).
