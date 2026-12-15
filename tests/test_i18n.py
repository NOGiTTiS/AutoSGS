"""Tests for AutoSGS Desktop Python i18n."""

import json
from pathlib import Path
from autosgs.core.clipboard_parser import ScoreMatrix, parse_tsv
from autosgs.core.config_manager import AppConfig, load_config, save_config
from autosgs.core.i18n import TRANSLATIONS, get_mode_specs, get_scale_display_maps, normalize_language, t
from autosgs.core.typer_engine import TyperEngine


def test_translation_key_parity():
    th_keys = set(TRANSLATIONS["th"].keys())
    en_keys = set(TRANSLATIONS["en"].keys())
    assert th_keys == en_keys
    for k in th_keys:
        assert TRANSLATIONS["th"][k]
        assert TRANSLATIONS["en"][k]


def test_normalize_and_config_backward_compat(tmp_path: Path):
    assert normalize_language("en") == "en"
    assert normalize_language("th") == "th"
    assert normalize_language("unknown") == "th"
    assert normalize_language(None) == "th"

    # Old config JSON without 'language' field should load as 'th'
    old_cfg_path = tmp_path / "old_config.json"
    old_cfg_path.write_text(json.dumps({"entry_mode": "scores"}), encoding="utf-8")
    loaded_old = load_config(old_cfg_path)
    assert loaded_old.language == "th"

    # Save and reload with 'en'
    cfg_path = tmp_path / "config.json"
    cfg = AppConfig(language="en", entry_mode="characteristics")
    assert save_config(cfg, cfg_path) is True
    loaded_new = load_config(cfg_path)
    assert loaded_new.language == "en"
    assert loaded_new.entry_mode == "characteristics"


def test_localized_mode_specs_and_scale_maps():
    en_specs = get_mode_specs("en")
    assert en_specs["characteristics"]["expected_cols"] == 8
    assert en_specs["characteristics"]["extra_row_end_tabs"] == 4
    assert "Traits" in en_specs["characteristics"]["display_name"]

    d2s, s2d = get_scale_display_maps("en")
    assert d2s[s2d["Large"]] == "Large"


def test_matrix_format_summary_en():
    empty = ScoreMatrix()
    assert empty.format_summary("en") == t("matrix_empty", "en")

    matrix = parse_tsv("10\t20\n30\t\n")
    summary_en = matrix.format_summary("en")
    assert "2 rows" in summary_en
    assert "2 cols" in summary_en
    assert "1 empty" in summary_en


def test_typer_engine_stopped_message_en():
    engine = TyperEngine()
    stopped_reasons = []
    ok = engine.start_typing(
        matrix=ScoreMatrix(),
        on_stopped=lambda reason: stopped_reasons.append(reason),
        language="en",
    )
    assert ok is False
    assert stopped_reasons == [t("engine_no_data", "en")]
