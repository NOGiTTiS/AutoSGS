"""
Internationalization (i18n) module for AutoSGS Desktop.
Supports Thai ('th') and English ('en').
"""

from typing import Dict, Tuple

SUPPORTED_LANGUAGES = ("th", "en")

LANGUAGE_DISPLAY_TO_CODE: Dict[str, str] = {
    "ภาษาไทย (TH)": "th",
    "English (EN)": "en",
}

LANGUAGE_CODE_TO_DISPLAY: Dict[str, str] = {
    v: k for k, v in LANGUAGE_DISPLAY_TO_CODE.items()
}


def normalize_language(lang: object) -> str:
    """Normalizes language code to 'th' or 'en' (defaults to 'th')."""
    return "en" if lang == "en" else "th"


TRANSLATIONS: Dict[str, Dict[str, str]] = {
    "th": {
        "window_title": "NOGiTTiS : AutoSGS v1.1.3 - ระบบช่วยพิมพ์คะแนน",
        "lang_btn": "🌐 EN",
        "btn_settings": "⚙️ ตั้งค่า",
        "topmost_switch": "อยู่บนสุด",
        "mode_label": "โหมด:",
        "status_ready": "🟢 พร้อมทำงาน (กด {hotkey} หรือปุ่มเริ่ม)",
        "status_ready_auto": "🟢 พร้อมทำงาน (อัปเดตข้อมูลอัตโนมัติ)",
        "status_waiting_clip": "รอข้อมูลจาก Clipboard",
        "status_no_data": "⚠️ ไม่มีข้อมูล",
        "status_no_data_excel": "กรุณา Ctrl+C ตารางคะแนนจาก Excel ก่อนเริ่มพิมพ์",
        "status_no_data_clip": "ตรวจไม่พบข้อมูลในคลิปบอร์ด",
        "status_countdown_title": "⏳ สลับไปคลิกช่องแรก! ({sec})",
        "status_countdown_detail": "กำลังนับถอยหลัง...",
        "status_typing_title": "✍️ กำลังพิมพ์... คนที่ {row}/{total_rows}",
        "status_typing_detail": "ช่องที่ {cell}/{total_cells} -> {val}",
        "status_skip_tab": "(ข้ามด้วย Tab)",
        "status_finished_reminder_title": "🎉 พิมพ์เสร็จแล้ว! 💾 อย่าลืมกดบันทึกใน SGS",
        "status_finished_reminder_detail": "กรอกคะแนนครบถ้วนแล้ว {total} ช่อง 👉 กรุณากดปุ่มบันทึกในระบบ SGS",
        "status_finished_title": "🎉 พิมพ์คะแนนเสร็จสมบูรณ์!",
        "status_finished_detail": "กรอกคะแนนเรียบร้อยแล้วทั้งหมด {total} ช่อง",
        "status_stopped_title": "🛑 หยุดการพิมพ์แล้ว",
        "btn_start": "▶ เริ่มพิมพ์ ({sec}s) หรือกด {hotkey}",
        "btn_stop": "⏹ หยุดฉุกเฉิน (ESC)",
        "delay_label": "⏱ ความเร็วหน่วงเวลา: {sec:.2f} วินาที ({ms} ms){tag}",
        "delay_turbo_tag": " ⚡ ความเร็วสูงสุด",
        "btn_preview_show": "▼ ดูตัวอย่างข้อมูลในคลิปบอร์ด (Preview)",
        "btn_preview_hide": "▲ ซ่อนตัวอย่างข้อมูล (Hide Preview)",
        "preview_summary_empty": "คลิปบอร์ด: ยังไม่มีข้อมูล (โหมด: {mode})",
        "progress_waiting_mode": "รอข้อมูลจากคลิปบอร์ด (โหมด: {mode})",
        "col_warning": " ⚠️ (แนะนำ {expected} ช่อง)",
        "clipboard_info": "โหมด: {mode} | ตรวจพบ: {rows} คน × {cols} ช่อง{warn}",
        "preview_summary_data": "📊 {info} (เว้นว่าง {empty} ช่อง)",
        "found_data_detail": "ตรวจพบข้อมูล {rows} คน × {cols} ช่อง",
        "preview_empty_body": (
            "📌 โหมดปัจจุบัน: {mode}\n{desc}\n\n"
            "ยังไม่มีข้อมูลในคลิปบอร์ด\n\nคำแนะนำ:\n"
            "1. ไปที่ Excel หรือ Google Sheets\n"
            "2. ลากคลุมคะแนนที่ต้องการ (1 คอลัมน์ หรือหลายคอลัมน์)\n"
            "3. กด Ctrl+C เพื่อคัดลอก\n"
            "4. กดปุ่ม 🔄 รีเฟรช หรือสลับกลับมาที่โปรแกรม"
        ),
        "preview_header_mode": "โหมด: {mode} ({desc}){extra}\n\n",
        "preview_extra_tabs": " | ท้ายแถว: Tab เพิ่ม {tabs} ครั้ง",
        "preview_col_row": "คนที่",
        "preview_col_prefix": "ช่อง ",
        "preview_blank_cell": "(ว่าง)",
        "preview_next_student": "ข้ามคนถัดไป",
        "matrix_empty": "ไม่พบข้อมูลในคลิปบอร์ด",
        "matrix_summary": "{rows} แถว × {cols} คอลัมน์ (รวม {cells} ช่อง, ว่าง {empty} ช่อง)",
        "stop_user_btn": "หยุดฉุกเฉินโดยผู้ใช้กดปุ่มในโปรแกรม",
        "stop_user_esc": "หยุดฉุกเฉินโดยการกดปุ่ม ESC",
        "engine_no_data": "ไม่พบข้อมูลที่จะพิมพ์",
        "engine_cancel_countdown": "ยกเลิกระหว่างนับถอยหลัง",
        "engine_stopped_before": "ถูกหยุดก่อนเริ่มพิมพ์",
        "engine_stop_esc": "หยุดฉุกเฉินโดยผู้ใช้ (ESC)",
        "engine_error": "เกิดข้อผิดพลาด: {err}",
        "settings_title": "การตั้งค่า - AutoSGS",
        "settings_header": "⚙️ ตั้งค่าระบบ AutoSGS",
        "settings_cancel": "ยกเลิก",
        "settings_save": "💾 บันทึกการตั้งค่า",
        "settings_hotkey_lbl": "ปุ่มลัดเริ่มพิมพ์ (Global Hotkey):",
        "settings_hotkey_hint": "* ปุ่มหยุดฉุกเฉิน (Emergency Stop) คือ ESC เสมอ",
        "settings_scale_lbl": "ขนาดตัวอักษรและการแสดงผล (Font / UI Size):",
        "settings_countdown_lbl": "เวลานับถอยหลังก่อนพิมพ์ (วินาที):",
        "settings_sound_switch": "เปิดเสียงแจ้งเตือน (Beep / Chime)",
        "settings_theme_lbl": "ธีมการแสดงผล (Theme):",
        "settings_lang_lbl": "ภาษาที่แสดงผล (Language):",
        "scale_standard": "ปกติ (100%)",
        "scale_large": "ใหญ่ (115%)",
        "scale_xlarge": "ใหญ่พิเศษ (130%)",
        "mode_scores_label": "ผลการเรียน",
        "mode_scores_display": "📊 ผลการเรียน",
        "mode_scores_desc": "ผลการเรียนรายวิชาทั่วไป (พิมพ์ + Tab ทุกช่อง)",
        "mode_char_label": "คุณลักษณะอันพึงประสงค์",
        "mode_char_display": "⭐ คุณลักษณะฯ (8 ช่อง)",
        "mode_char_desc": "8 ช่อง (พิมพ์ + Tab) + Tab ท้ายแถว 4 ครั้ง",
        "mode_read_label": "การอ่าน คิดวิเคราะห์และเขียน",
        "mode_read_display": "📖 การอ่านฯ (5 ช่อง)",
        "mode_read_desc": "5 ช่อง (พิมพ์ + Tab) + Tab ท้ายแถว 3 ครั้ง",
        "reminder_msg": "💾 กรุณากดปุ่ม \"บันทึก\" ในระบบ SGS ด้วยนะครับ!",
    },
    "en": {
        "window_title": "NOGiTTiS : AutoSGS v1.1.3 - Score Auto-Typer",
        "lang_btn": "🌐 TH",
        "btn_settings": "⚙️ Settings",
        "topmost_switch": "On Top",
        "mode_label": "Mode:",
        "status_ready": "🟢 Ready (Press {hotkey} or Start button)",
        "status_ready_auto": "🟢 Ready (Clipboard auto-updated)",
        "status_waiting_clip": "Waiting for clipboard data",
        "status_no_data": "⚠️ No Data",
        "status_no_data_excel": "Please Ctrl+C scores from Excel or NewTEA first",
        "status_no_data_clip": "No data found in clipboard",
        "status_countdown_title": "⏳ Focus the first SGS cell! ({sec})",
        "status_countdown_detail": "Counting down...",
        "status_typing_title": "✍️ Typing... Row {row}/{total_rows}",
        "status_typing_detail": "Cell {cell}/{total_cells} -> {val}",
        "status_skip_tab": "(Tab skip)",
        "status_finished_reminder_title": "🎉 Done! 💾 Remember to click Save in SGS",
        "status_finished_reminder_detail": "Filled {total} cells 👉 Please click Save in SGS",
        "status_finished_title": "🎉 Completed!",
        "status_finished_detail": "Successfully filled {total} cells",
        "status_stopped_title": "🛑 Typing Stopped",
        "btn_start": "▶ Start ({sec}s) or Press {hotkey}",
        "btn_stop": "⏹ Emergency Stop (ESC)",
        "delay_label": "⏱ Delay: {sec:.2f}s ({ms} ms){tag}",
        "delay_turbo_tag": " ⚡ Turbo",
        "btn_preview_show": "▼ Show Clipboard Preview",
        "btn_preview_hide": "▲ Hide Clipboard Preview",
        "preview_summary_empty": "Clipboard: Empty (Mode: {mode})",
        "progress_waiting_mode": "Waiting for clipboard (Mode: {mode})",
        "col_warning": " ⚠️ (Expected {expected} cols)",
        "clipboard_info": "Mode: {mode} | Detected: {rows} rows × {cols} cols{warn}",
        "preview_summary_data": "📊 {info} ({empty} empty)",
        "found_data_detail": "Detected {rows} rows × {cols} cols",
        "preview_empty_body": (
            "📌 Current Mode: {mode}\n{desc}\n\n"
            "Clipboard is empty.\n\nHow to use:\n"
            "1. Open Excel, Google Sheets, or NewTEA\n"
            "2. Select the score cells you want to fill\n"
            "3. Press Ctrl+C to copy\n"
            "4. Click 🔄 Refresh or switch back to this window"
        ),
        "preview_header_mode": "Mode: {mode} ({desc}){extra}\n\n",
        "preview_extra_tabs": " | Row-end: +{tabs} Tabs",
        "preview_col_row": "Row",
        "preview_col_prefix": "Col ",
        "preview_blank_cell": "(blank)",
        "preview_next_student": "Next row",
        "matrix_empty": "No data in clipboard",
        "matrix_summary": "{rows} rows × {cols} cols ({cells} cells, {empty} empty)",
        "stop_user_btn": "Stopped by user button",
        "stop_user_esc": "Emergency stop by ESC key",
        "engine_no_data": "No data to type",
        "engine_cancel_countdown": "Cancelled during countdown",
        "engine_stopped_before": "Stopped before typing started",
        "engine_stop_esc": "Emergency stop by user (ESC)",
        "engine_error": "Error: {err}",
        "settings_title": "Settings - AutoSGS",
        "settings_header": "⚙️ AutoSGS Settings",
        "settings_cancel": "Cancel",
        "settings_save": "💾 Save Settings",
        "settings_hotkey_lbl": "Start Typing Hotkey (Global Hotkey):",
        "settings_hotkey_hint": "* Emergency Stop key is always ESC",
        "settings_scale_lbl": "Font / UI Size:",
        "settings_countdown_lbl": "Countdown Before Typing (seconds):",
        "settings_sound_switch": "Enable Sound Alerts (Beep / Chime)",
        "settings_theme_lbl": "Appearance Theme:",
        "settings_lang_lbl": "Display Language:",
        "scale_standard": "Normal (100%)",
        "scale_large": "Large (115%)",
        "scale_xlarge": "Extra Large (130%)",
        "mode_scores_label": "Academic Scores",
        "mode_scores_display": "📊 Academic",
        "mode_scores_desc": "General subject scores (Type + Tab per cell)",
        "mode_char_label": "Desirable Characteristics",
        "mode_char_display": "⭐ Traits (8 cols)",
        "mode_char_desc": "8 cols (Type + Tab) + 4 extra Tabs at row end",
        "mode_read_label": "Reading & Critical Thinking",
        "mode_read_display": "📖 Reading (5 cols)",
        "mode_read_desc": "5 cols (Type + Tab) + 3 extra Tabs at row end",
        "reminder_msg": "💾 Please remember to click \"Save\" in SGS!",
    },
}


def t(key: str, lang: str = "th", **kwargs) -> str:
    """Returns translated string for the given key and language."""
    norm = normalize_language(lang)
    table = TRANSLATIONS.get(norm, TRANSLATIONS["th"])
    template = table.get(key, TRANSLATIONS["th"].get(key, key))
    if kwargs:
        return template.format(**kwargs)
    return template


def get_mode_specs(lang: str = "th") -> Dict[str, dict]:
    """Returns localized MODE_SPECS dict while preserving column/tab specs."""
    norm = normalize_language(lang)
    return {
        "scores": {
            "key": "scores",
            "label": t("mode_scores_label", norm),
            "display_name": t("mode_scores_display", norm),
            "expected_cols": None,
            "extra_row_end_tabs": 0,
            "desc": t("mode_scores_desc", norm),
            "show_save_reminder": False,
        },
        "characteristics": {
            "key": "characteristics",
            "label": t("mode_char_label", norm),
            "display_name": t("mode_char_display", norm),
            "expected_cols": 8,
            "extra_row_end_tabs": 4,
            "desc": t("mode_char_desc", norm),
            "show_save_reminder": True,
            "reminder_message": t("reminder_msg", norm),
        },
        "reading_analysis": {
            "key": "reading_analysis",
            "label": t("mode_read_label", norm),
            "display_name": t("mode_read_display", norm),
            "expected_cols": 5,
            "extra_row_end_tabs": 3,
            "desc": t("mode_read_desc", norm),
            "show_save_reminder": True,
            "reminder_message": t("reminder_msg", norm),
        },
    }


def get_scale_display_maps(lang: str = "th") -> Tuple[Dict[str, str], Dict[str, str]]:
    """Returns (display_to_scale, scale_to_display) for the given language."""
    norm = normalize_language(lang)
    display_to_scale = {
        t("scale_standard", norm): "Standard",
        t("scale_large", norm): "Large",
        t("scale_xlarge", norm): "Extra Large",
    }
    scale_to_display = {v: k for k, v in display_to_scale.items()}
    return display_to_scale, scale_to_display
