"""
Main Application Window for AutoSGS.
Features compact floating view, collapsible preview grid, speed control,
status badge, progress tracking, and integration with TyperEngine and HotkeyManager.
Supports configurable UI Scaling and uses the modern 'Prompt' font.
"""

import sys
import tkinter as tk
from typing import Optional
import customtkinter as ctk

from autosgs.core.config_manager import (
    AppConfig,
    load_config,
    save_config,
    get_scaling_factor,
    get_mode_delay,
    set_mode_delay,
)
from autosgs.core.i18n import (
    get_mode_specs,
    normalize_language,
    t,
)
from autosgs.core.clipboard_parser import (
    ScoreMatrix,
    load_matrix_from_clipboard,
    parse_tsv,
    get_clipboard_text,
)
from autosgs.core.typer_engine import TyperEngine
from autosgs.core.hotkey_manager import HotkeyManager
from autosgs.core.sound_notifier import play_countdown_beep, play_success_sound, play_stop_sound
from autosgs.core.font_manager import register_fonts, get_ui_font, FONT_FAMILY, get_asset_path, get_base_dir
from autosgs.ui.settings_dialog import SettingsDialog


class AutoSGSApp(ctk.CTk):
    COMPACT_HEIGHT = 445
    EXPANDED_HEIGHT = 725
    WINDOW_WIDTH = 520

    def __init__(self):
        # Register Prompt font family before creating widgets
        register_fonts()

        super().__init__()

        # Load configurations
        self.config = load_config()
        ctk.set_appearance_mode(self.config.theme)
        ctk.set_default_color_theme("blue")

        # Apply widget scaling for accessibility & larger fonts
        self.current_scaling = get_scaling_factor(self.config.ui_scale)
        ctk.set_widget_scaling(self.current_scaling)

        # Window settings
        self.config.language = normalize_language(getattr(self.config, "language", "th"))
        self.title(t("window_title", self.config.language))
        self.geometry(f"{self.WINDOW_WIDTH}x{self.COMPACT_HEIGHT}")
        self.minsize(self.WINDOW_WIDTH, self.COMPACT_HEIGHT)
        self.attributes("-topmost", self.config.always_on_top)

        # Set window icon
        icon_path = get_asset_path("assets/icon.ico")
        if icon_path.exists() and sys.platform == "win32":
            try:
                self.iconbitmap(str(icon_path))
            except Exception:
                pass

        # State variables
        self.matrix = ScoreMatrix()
        self.is_expanded = False
        self.engine = TyperEngine()
        self._last_clipboard_text = ""

        # Build UI
        self._build_ui()

        # Initialize Hotkey Manager
        self.hotkey_manager = HotkeyManager(
            on_start=self._handle_hotkey_start,
            on_stop=self._handle_hotkey_stop,
            start_hotkey=self.config.start_hotkey,
        )
        self.hotkey_manager.start()

        # Initial clipboard load
        self.refresh_clipboard(show_notice=False)

        # Auto-detect clipboard changes on focus and via lightweight polling loop (800ms)
        self.bind("<FocusIn>", self._on_window_focus)
        self._clipboard_poll_job = self.after(800, self._poll_clipboard)

        # Handle window close
        self.protocol("WM_DELETE_WINDOW", self._on_close)

    def _build_ui(self):
        # 1. Top Bar (Header, Topmost, Settings)
        top_bar = ctk.CTkFrame(self, fg_color="transparent")
        top_bar.pack(fill="x", padx=16, pady=(12, 6))

        title_lbl = ctk.CTkLabel(
            top_bar,
            text="⚡ AutoSGS",
            font=get_ui_font(size=20, weight="bold"),
            text_color=("#1f538d", "#3b8ed0"),
        )
        title_lbl.pack(side="left")

        # Settings button - prominent dark color
        self.btn_settings = ctk.CTkButton(
            top_bar,
            text=t("btn_settings", self._lang()),
            width=80,
            height=32,
            fg_color=("#2c3e50", "#1a252f"),
            hover_color=("#1a252f", "#11171d"),
            text_color="white",
            font=get_ui_font(size=13, weight="bold"),
            command=self._open_settings,
        )
        self.btn_settings.pack(side="right")

        # Quick Language toggle button
        self.btn_lang = ctk.CTkButton(
            top_bar,
            text=t("lang_btn", self._lang()),
            width=64,
            height=32,
            fg_color=("gray82", "#333333"),
            hover_color=("gray72", "#444444"),
            text_color=("black", "white"),
            font=get_ui_font(size=12, weight="bold"),
            command=self._toggle_language,
        )
        self.btn_lang.pack(side="right", padx=(0, 6))

        # Always on top switch
        self.topmost_var = ctk.BooleanVar(value=self.config.always_on_top)
        self.topmost_switch = ctk.CTkSwitch(
            top_bar,
            text=t("topmost_switch", self._lang()),
            variable=self.topmost_var,
            font=get_ui_font(size=13),
            command=self._toggle_always_on_top,
            width=85,
        )
        self.topmost_switch.pack(side="right", padx=(0, 10))

        # 2. Mode Selector
        mode_frame = ctk.CTkFrame(self, fg_color="transparent")
        mode_frame.pack(fill="x", padx=16, pady=(0, 4))

        self.mode_lbl = ctk.CTkLabel(
            mode_frame,
            text=t("mode_label", self._lang()),
            font=get_ui_font(size=13, weight="bold"),
        )
        self.mode_lbl.pack(side="left", padx=(0, 8))

        specs = get_mode_specs(self._lang())
        self.mode_segmented = ctk.CTkSegmentedButton(
            mode_frame,
            values=[
                specs["scores"]["display_name"],
                specs["characteristics"]["display_name"],
                specs["reading_analysis"]["display_name"],
            ],
            command=self._on_mode_change,
            font=get_ui_font(size=12, weight="bold"),
            height=32,
        )
        self.mode_segmented.pack(side="left", fill="x", expand=True)
        current_display = specs.get(self.config.entry_mode, specs["scores"])["display_name"]
        self.mode_segmented.set(current_display)

        # 3. Status Badge & Info
        self.status_frame = ctk.CTkFrame(self, corner_radius=8, fg_color=("gray90", "#2b2b2b"))
        self.status_frame.pack(fill="x", padx=16, pady=4)

        self.status_lbl = ctk.CTkLabel(
            self.status_frame,
            text=t("status_ready", self._lang(), hotkey=self.config.start_hotkey),
            font=get_ui_font(size=15, weight="bold"),
            text_color=("#27ae60", "#2ecc71"),
        )
        self.status_lbl.pack(pady=(8, 2))

        self.progress_detail_lbl = ctk.CTkLabel(
            self.status_frame,
            text=t("status_waiting_clip", self._lang()),
            font=get_ui_font(size=13),
            text_color="gray",
        )
        self.progress_detail_lbl.pack(pady=(0, 8))

        # Progress bar
        self.progress_bar = ctk.CTkProgressBar(self)
        self.progress_bar.pack(fill="x", padx=16, pady=(4, 8))
        self.progress_bar.set(0.0)

        # Save Reminder Banner (for characteristics and reading_analysis modes)
        self.reminder_frame = ctk.CTkFrame(
            self,
            corner_radius=8,
            fg_color=("#fef3c7", "#451a03"),
            border_width=1.5,
            border_color=("#f59e0b", "#d97706"),
        )
        # Will be packed above btn_action when save reminder is active

        self.reminder_lbl = ctk.CTkLabel(
            self.reminder_frame,
            text=t("reminder_msg", self._lang()),
            font=get_ui_font(size=13, weight="bold"),
            text_color=("#92400e", "#fbbf24"),
        )
        self.reminder_lbl.pack(side="left", padx=(12, 6), pady=6, fill="x", expand=True)

        self.btn_dismiss_reminder = ctk.CTkButton(
            self.reminder_frame,
            text="✕",
            width=24,
            height=24,
            fg_color="transparent",
            hover_color=("#fde68a", "#78350f"),
            text_color=("#92400e", "#fbbf24"),
            font=get_ui_font(size=12, weight="bold"),
            command=self._hide_save_reminder,
        )
        self.btn_dismiss_reminder.pack(side="right", padx=(0, 6), pady=6)

        # 3. Main Action Controls (Start / Stop Button)
        self.btn_action = ctk.CTkButton(
            self,
            text=t("btn_start", self._lang(), sec=self.config.countdown_seconds, hotkey=self.config.start_hotkey),
            font=get_ui_font(size=16, weight="bold"),
            height=46,
            fg_color="#2980b9",
            hover_color="#3498db",
            command=self._on_action_button_click,
        )
        self.btn_action.pack(fill="x", padx=16, pady=6)

        # 4. Delay / Speed Slider
        slider_frame = ctk.CTkFrame(self, fg_color="transparent")
        slider_frame.pack(fill="x", padx=16, pady=4)

        self.delay_lbl = ctk.CTkLabel(
            slider_frame,
            text="",
            font=get_ui_font(size=13),
        )
        self.delay_lbl.pack(anchor="w")

        self.delay_slider = ctk.CTkSlider(
            slider_frame,
            from_=0.01,
            to=0.50,
            number_of_steps=49,
            command=self._on_delay_change,
        )
        self.delay_slider.pack(fill="x", pady=(2, 6))
        self._update_delay_ui()

        # 5. Collapsible Preview Accordion Header
        preview_header_frame = ctk.CTkFrame(self, fg_color="transparent")
        preview_header_frame.pack(fill="x", padx=16, pady=(6, 2))

        self.btn_toggle_preview = ctk.CTkButton(
            preview_header_frame,
            text=t("btn_preview_show", self._lang()),
            font=get_ui_font(size=13, weight="bold"),
            fg_color=("gray85", "#333333"),
            hover_color=("gray75", "#444444"),
            text_color=("black", "white"),
            height=34,
            command=self._toggle_preview,
        )
        self.btn_toggle_preview.pack(side="left", fill="x", expand=True)

        self.btn_refresh = ctk.CTkButton(
            preview_header_frame,
            text="🔄",
            width=38,
            height=34,
            font=get_ui_font(size=15),
            fg_color=("gray85", "#333333"),
            hover_color=("gray75", "#444444"),
            text_color=("black", "white"),
            command=lambda: self.refresh_clipboard(show_notice=True),
        )
        self.btn_refresh.pack(side="right", padx=(6, 0))

        # 6. Preview Panel (Expandable)
        self.preview_panel = ctk.CTkFrame(self, corner_radius=8)
        # (Will be packed when expanded)

        self.preview_summary_lbl = ctk.CTkLabel(
            self.preview_panel,
            text=t("matrix_empty", self._lang()),
            font=get_ui_font(size=13, weight="bold"),
            text_color=("#1f538d", "#3b8ed0"),
        )
        self.preview_summary_lbl.pack(padx=10, pady=(8, 4), anchor="w")

        # Scrollable textbox for preview table
        self.preview_text = ctk.CTkTextbox(
            self.preview_panel,
            font=get_ui_font(size=13),
            wrap="none",
        )
        self.preview_text.pack(fill="both", expand=True, padx=10, pady=(4, 10))

    def _lang(self) -> str:
        return normalize_language(getattr(self.config, "language", "th"))

    def _toggle_language(self):
        self.config.language = "en" if self._lang() == "th" else "th"
        save_config(self.config)
        self._apply_language()

    def _apply_language(self):
        lang = self._lang()
        specs = get_mode_specs(lang)
        self.title(t("window_title", lang))
        self.btn_lang.configure(text=t("lang_btn", lang))
        self.btn_settings.configure(text=t("btn_settings", lang))
        self.topmost_switch.configure(text=t("topmost_switch", lang))
        self.mode_lbl.configure(text=t("mode_label", lang))
        self.mode_segmented.configure(
            values=[
                specs["scores"]["display_name"],
                specs["characteristics"]["display_name"],
                specs["reading_analysis"]["display_name"],
            ]
        )
        self.mode_segmented.set(specs.get(self.config.entry_mode, specs["scores"])["display_name"])
        self.reminder_lbl.configure(text=t("reminder_msg", lang))
        if not self.engine.is_running:
            self.btn_action.configure(
                text=t("btn_start", lang, sec=self.config.countdown_seconds, hotkey=self.config.start_hotkey)
            )
            self.status_lbl.configure(
                text=t("status_ready", lang, hotkey=self.config.start_hotkey),
                text_color=("#27ae60", "#2ecc71"),
            )
        else:
            self.btn_action.configure(text=t("btn_stop", lang))
        self.btn_toggle_preview.configure(
            text=t("btn_preview_hide", lang) if self.is_expanded else t("btn_preview_show", lang)
        )
        self._update_delay_ui()
        self.refresh_clipboard(show_notice=False)

    def _toggle_always_on_top(self):
        self.config.always_on_top = self.topmost_var.get()
        self.attributes("-topmost", self.config.always_on_top)
        save_config(self.config)

    def _update_delay_ui(self):
        """Updates slider position and label text according to the current mode's delay setting."""
        lang = self._lang()
        current_delay = get_mode_delay(self.config, self.config.entry_mode)
        self.delay_slider.set(current_delay)
        speed_tag = t("delay_turbo_tag", lang) if current_delay <= 0.02 else ""
        self.delay_lbl.configure(
            text=t("delay_label", lang, sec=current_delay, ms=int(current_delay * 1000), tag=speed_tag)
        )

    def _on_delay_change(self, value: float):
        lang = self._lang()
        val = round(value, 2)
        set_mode_delay(self.config, self.config.entry_mode, val)
        speed_tag = t("delay_turbo_tag", lang) if val <= 0.02 else ""
        self.delay_lbl.configure(
            text=t("delay_label", lang, sec=val, ms=int(val * 1000), tag=speed_tag)
        )
        save_config(self.config)

    def _on_mode_change(self, selected_display: str):
        specs = get_mode_specs(self._lang())
        display_to_mode = {v["display_name"]: k for k, v in specs.items()}
        mode_key = display_to_mode.get(selected_display, "scores")
        self.config.entry_mode = mode_key
        save_config(self.config)
        self._hide_save_reminder()
        self._update_delay_ui()
        self.refresh_clipboard(show_notice=False)

    def _show_save_reminder(self):
        """Displays the amber reminder banner above the main action button."""
        try:
            self.reminder_frame.pack(fill="x", padx=16, pady=(0, 6), before=self.btn_action)
        except Exception:
            self.reminder_frame.pack(fill="x", padx=16, pady=(0, 6))

    def _hide_save_reminder(self):
        """Hides the save reminder banner."""
        self.reminder_frame.pack_forget()

    def _toggle_preview(self):
        lang = self._lang()
        self.is_expanded = not self.is_expanded
        if self.is_expanded:
            self.btn_toggle_preview.configure(text=t("btn_preview_hide", lang))
            self.geometry(f"{self.WINDOW_WIDTH}x{self.EXPANDED_HEIGHT}")
            self.preview_panel.pack(fill="both", expand=True, padx=16, pady=(4, 12))
            self._render_preview()
        else:
            self.btn_toggle_preview.configure(text=t("btn_preview_show", lang))
            self.preview_panel.pack_forget()
            self.geometry(f"{self.WINDOW_WIDTH}x{self.COMPACT_HEIGHT}")

    def _poll_clipboard(self):
        """Lightweight polling loop to auto-refresh preview when clipboard content changes."""
        if not self.engine.is_running:
            try:
                raw_text = get_clipboard_text()
                if raw_text != self._last_clipboard_text:
                    self._last_clipboard_text = raw_text
                    self.refresh_clipboard(show_notice=True)
            except Exception:
                pass
        self._clipboard_poll_job = self.after(800, self._poll_clipboard)

    def _on_window_focus(self, event=None):
        """Auto-refresh immediately when user switches focus to AutoSGS window."""
        if not self.engine.is_running:
            try:
                raw_text = get_clipboard_text()
                if raw_text != self._last_clipboard_text:
                    self._last_clipboard_text = raw_text
                    self.refresh_clipboard(show_notice=True)
            except Exception:
                pass

    def refresh_clipboard(self, show_notice: bool = False):
        lang = self._lang()
        raw_text = get_clipboard_text()
        self._last_clipboard_text = raw_text
        self.matrix = parse_tsv(raw_text)

        specs = get_mode_specs(lang)
        mode_spec = specs.get(self.config.entry_mode, specs["scores"])
        expected_cols = mode_spec["expected_cols"]

        if self.matrix.is_empty:
            self.progress_detail_lbl.configure(text=t("progress_waiting_mode", lang, mode=mode_spec["label"]))
            self.preview_summary_lbl.configure(text=t("preview_summary_empty", lang, mode=mode_spec["label"]))
        else:
            col_warning = ""
            if expected_cols is not None and self.matrix.total_columns != expected_cols:
                col_warning = t("col_warning", lang, expected=expected_cols)

            info = t(
                "clipboard_info",
                lang,
                mode=mode_spec["label"],
                rows=self.matrix.total_rows,
                cols=self.matrix.total_columns,
                warn=col_warning,
            )
            self.progress_detail_lbl.configure(text=info)
            self.preview_summary_lbl.configure(
                text=t("preview_summary_data", lang, info=info, empty=self.matrix.empty_cells_count)
            )

        if self.is_expanded:
            self._render_preview()

        if show_notice and not self.matrix.is_empty and not self.engine.is_running:
            self._set_status(
                t("status_ready_auto", lang),
                t("found_data_detail", lang, rows=self.matrix.total_rows, cols=self.matrix.total_columns),
                "#27ae60",
            )

    def _render_preview(self):
        lang = self._lang()
        self.preview_text.configure(state="normal")
        self.preview_text.delete("1.0", "end")

        specs = get_mode_specs(lang)
        mode_spec = specs.get(self.config.entry_mode, specs["scores"])

        if self.matrix.is_empty:
            self.preview_text.insert(
                "1.0",
                t("preview_empty_body", lang, mode=mode_spec["label"], desc=mode_spec["desc"]),
            )
        else:
            extra_info = (
                t("preview_extra_tabs", lang, tabs=mode_spec["extra_row_end_tabs"])
                if mode_spec["extra_row_end_tabs"] > 0
                else ""
            )
            self.preview_text.insert(
                "1.0",
                t("preview_header_mode", lang, mode=mode_spec["label"], desc=mode_spec["desc"], extra=extra_info),
            )

            # Header
            header = f"{t('preview_col_row', lang):<6}"
            col_prefix = t("preview_col_prefix", lang)
            for c in range(self.matrix.total_columns):
                header += f"| {col_prefix + str(c + 1):<10}"
            if mode_spec["extra_row_end_tabs"] > 0:
                header += f"| {'+Tab x ' + str(mode_spec['extra_row_end_tabs']):<12}"
            self.preview_text.insert("end", header + "\n" + "-" * len(header) + "\n")

            # Data rows
            blank_lbl = t("preview_blank_cell", lang)
            next_lbl = t("preview_next_student", lang)
            for idx, row in enumerate(self.matrix.rows, start=1):
                line = f"{idx:<6}"
                for cell in row:
                    val = cell if cell != "" else blank_lbl
                    line += f"| {val:<10}"
                if mode_spec["extra_row_end_tabs"] > 0:
                    line += f"| {next_lbl:<12}"
                self.preview_text.insert("end", line + "\n")

        self.preview_text.configure(state="disabled")

    def _set_status(self, title: str, detail: str, color: str):
        self.status_lbl.configure(text=title, text_color=color)
        self.progress_detail_lbl.configure(text=detail)

    def _open_settings(self):
        SettingsDialog(self, self.config, on_save_callback=self._on_settings_saved)

    def _on_settings_saved(self, new_cfg: AppConfig):
        self.config = new_cfg

        # Apply UI Scaling if changed
        new_scale = get_scaling_factor(self.config.ui_scale)
        if new_scale != self.current_scaling:
            self.current_scaling = new_scale
            ctk.set_widget_scaling(new_scale)

        self.hotkey_manager.update_start_hotkey(self.config.start_hotkey)
        self.attributes("-topmost", self.config.always_on_top)
        self.topmost_var.set(self.config.always_on_top)
        self._apply_language()

    # ---------------- Automation Control ----------------

    def _on_action_button_click(self):
        if self.engine.is_running:
            self._stop_typing(t("stop_user_btn", self._lang()))
        else:
            self._start_countdown_typing()

    def _handle_hotkey_start(self):
        # Triggered from background hotkey listener
        self.after(0, self._start_hotkey_typing)

    def _handle_hotkey_stop(self):
        # Triggered from background hotkey listener (ESC)
        self.after(0, lambda: self._stop_typing(t("stop_user_esc", self._lang())))

    def _start_countdown_typing(self):
        lang = self._lang()
        self.refresh_clipboard(show_notice=False)
        if self.matrix.is_empty:
            self._set_status(t("status_no_data", lang), t("status_no_data_excel", lang), "#e67e22")
            return

        specs = get_mode_specs(lang)
        mode_spec = specs.get(self.config.entry_mode, specs["scores"])
        extra_tabs = mode_spec["extra_row_end_tabs"]
        current_delay = get_mode_delay(self.config, self.config.entry_mode)

        self._prepare_ui_for_typing()
        self.engine.start_typing(
            matrix=self.matrix,
            delay=current_delay,
            countdown=self.config.countdown_seconds,
            extra_row_end_tabs=extra_tabs,
            on_countdown=lambda sec: self.after(0, self._on_countdown_tick, sec),
            on_progress=lambda r, tr, c, tc, val: self.after(0, self._on_typing_progress, r, tr, c, tc, val),
            on_finished=lambda total: self.after(0, self._on_typing_finished, total),
            on_stopped=lambda reason: self.after(0, self._on_typing_stopped, reason),
            language=lang,
        )

    def _start_hotkey_typing(self):
        if self.engine.is_running:
            return

        lang = self._lang()
        self.refresh_clipboard(show_notice=False)
        if self.matrix.is_empty:
            self._set_status(t("status_no_data", lang), t("status_no_data_clip", lang), "#e67e22")
            return

        specs = get_mode_specs(lang)
        mode_spec = specs.get(self.config.entry_mode, specs["scores"])
        extra_tabs = mode_spec["extra_row_end_tabs"]
        current_delay = get_mode_delay(self.config, self.config.entry_mode)

        self._prepare_ui_for_typing()
        # Direct typing without countdown when triggered by hotkey
        self.engine.start_typing(
            matrix=self.matrix,
            delay=current_delay,
            countdown=0,
            extra_row_end_tabs=extra_tabs,
            on_progress=lambda r, tr, c, tc, val: self.after(0, self._on_typing_progress, r, tr, c, tc, val),
            on_finished=lambda total: self.after(0, self._on_typing_finished, total),
            on_stopped=lambda reason: self.after(0, self._on_typing_stopped, reason),
            language=lang,
        )

    def _stop_typing(self, reason: str):
        if self.engine.is_running:
            self.engine.stop(reason)

    def _prepare_ui_for_typing(self):
        self._hide_save_reminder()
        self.btn_action.configure(
            text=t("btn_stop", self._lang()),
            fg_color="#c0392b",
            hover_color="#e74c3c",
        )
        self.progress_bar.set(0.0)

    def _on_countdown_tick(self, sec: int):
        lang = self._lang()
        self._set_status(t("status_countdown_title", lang, sec=sec), t("status_countdown_detail", lang), "#f39c12")
        play_countdown_beep(self.config.sound_enabled)

    def _on_typing_progress(self, row: int, total_rows: int, cell: int, total_cells: int, val: str):
        lang = self._lang()
        ratio = cell / max(total_cells, 1)
        self.progress_bar.set(ratio)
        val_display = val if val else t("status_skip_tab", lang)
        self._set_status(
            t("status_typing_title", lang, row=row, total_rows=total_rows),
            t("status_typing_detail", lang, cell=cell, total_cells=total_cells, val=val_display),
            "#2980b9",
        )

    def _on_typing_finished(self, total_cells: int):
        lang = self._lang()
        self.progress_bar.set(1.0)
        self.btn_action.configure(
            text=t("btn_start", lang, sec=self.config.countdown_seconds, hotkey=self.config.start_hotkey),
            fg_color="#2980b9",
            hover_color="#3498db",
        )

        specs = get_mode_specs(lang)
        mode_spec = specs.get(self.config.entry_mode, specs["scores"])
        if mode_spec.get("show_save_reminder", False):
            self.reminder_lbl.configure(
                text=mode_spec.get("reminder_message", t("reminder_msg", lang))
            )
            self._show_save_reminder()
            self._set_status(
                t("status_finished_reminder_title", lang),
                t("status_finished_reminder_detail", lang, total=total_cells),
                "#d97706",
            )
        else:
            self._hide_save_reminder()
            self._set_status(
                t("status_finished_title", lang),
                t("status_finished_detail", lang, total=total_cells),
                "#27ae60",
            )
        play_success_sound(self.config.sound_enabled)

    def _on_typing_stopped(self, reason: str):
        lang = self._lang()
        self.btn_action.configure(
            text=t("btn_start", lang, sec=self.config.countdown_seconds, hotkey=self.config.start_hotkey),
            fg_color="#2980b9",
            hover_color="#3498db",
        )
        self._set_status(
            t("status_stopped_title", lang),
            reason,
            "#e74c3c",
        )
        play_stop_sound(self.config.sound_enabled)

    def _on_close(self):
        # Cancel clipboard poll loop
        if hasattr(self, "_clipboard_poll_job"):
            try:
                self.after_cancel(self._clipboard_poll_job)
            except Exception:
                pass
        # Stop background hotkey listener
        if hasattr(self, "hotkey_manager"):
            self.hotkey_manager.stop()
        if hasattr(self, "engine") and self.engine.is_running:
            self.engine.stop()
        self.destroy()


def run_app():
    register_fonts()
    app = AutoSGSApp()
    app.mainloop()


if __name__ == "__main__":
    run_app()
