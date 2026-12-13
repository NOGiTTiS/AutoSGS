export const PANEL_CSS = `
:host {
  all: initial;
  font-family: 'Prompt', 'Segoe UI', Tahoma, sans-serif;
}

* {
  box-sizing: border-box;
}

.panel {
  --brand: #ec4899;
  --brand-hover: #db2777;
  --brand-soft: #fdf2f8;
  --bg: #ffffff;
  --bg-muted: #f1f5f9;
  --text: #0f172a;
  --text-muted: #64748b;
  --border: #e2e8f0;
  --danger: #dc2626;
  --danger-hover: #b91c1c;
  --success: #059669;
  --warn-bg: #fff7ed;
  --warn-border: #f59e0b;
  --warn-text: #9a3412;

  position: fixed;
  top: 20px;
  right: 20px;
  width: 372px;
  max-width: calc(100vw - 24px);
  max-height: calc(100vh - 32px);
  overflow-y: auto;
  background: var(--bg);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 14px;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.22);
  z-index: 2147483647;
  font-size: 13px;
  line-height: 1.45;
  transform-origin: top right;
}

.panel.dark {
  --brand: #f472b6;
  --brand-hover: #ec4899;
  --brand-soft: #500724;
  --bg: #0f172a;
  --bg-muted: #1e293b;
  --text: #f8fafc;
  --text-muted: #94a3b8;
  --border: #334155;
  --warn-bg: #451a03;
  --warn-border: #f59e0b;
  --warn-text: #fde68a;
}

.panel.hidden {
  display: none;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  background: var(--brand);
  color: #ffffff;
  border-radius: 13px 13px 0 0;
  cursor: move;
  user-select: none;
  touch-action: none;
}

.panel.minimized {
  width: auto;
  min-width: 165px;
  border-radius: 999px;
  overflow: hidden;
}

.panel.minimized .header {
  border-radius: 999px;
  padding: 8px 12px;
  gap: 8px;
}

.panel.minimized .body {
  display: none;
}

.header-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  font-size: 14px;
}

.header-logo {
  width: 20px;
  height: 20px;
  border-radius: 5px;
  object-fit: contain;
  background: rgba(255, 255, 255, 0.92);
  padding: 1px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.icon-btn {
  background: rgba(255, 255, 255, 0.16);
  border: none;
  color: #ffffff;
  border-radius: 6px;
  padding: 3px 7px;
  font-size: 12px;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s;
}

.icon-btn:hover {
  background: rgba(255, 255, 255, 0.28);
}

.body {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mode-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 5px;
}

.mode-btn {
  border: 1.5px solid var(--border);
  background: var(--bg-muted);
  color: var(--text);
  border-radius: 8px;
  padding: 6px 4px;
  font-size: 11.5px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  text-align: center;
  transition: all 0.15s;
}

.mode-btn.active {
  background: var(--brand);
  border-color: var(--brand);
  color: #ffffff;
}

.section-card {
  background: var(--bg-muted);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 9px 10px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.row-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.btn-primary {
  background: var(--brand);
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 8px 12px;
  font-weight: 600;
  font-size: 13px;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s;
}

.btn-primary:hover:not(:disabled) {
  background: var(--brand-hover);
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-secondary {
  background: var(--bg);
  color: var(--text);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 6px 10px;
  font-weight: 600;
  font-size: 12px;
  font-family: inherit;
  cursor: pointer;
}

.btn-secondary:hover {
  border-color: var(--brand);
}

.btn-danger {
  background: var(--danger);
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 8px 12px;
  font-weight: 700;
  font-size: 13px;
  font-family: inherit;
  cursor: pointer;
}

.btn-danger:hover {
  background: var(--danger-hover);
}

.paste-box {
  width: 100%;
  min-height: 36px;
  max-height: 60px;
  resize: none;
  border: 1.5px dashed var(--border);
  border-radius: 8px;
  padding: 6px 8px;
  font-size: 12px;
  font-family: inherit;
  background: var(--bg);
  color: var(--text);
}

.paste-box:focus {
  outline: none;
  border-color: var(--brand);
}

.summary-text {
  font-size: 12px;
  font-weight: 600;
  color: var(--text);
}

.muted-text {
  font-size: 11.5px;
  color: var(--text-muted);
}

.target-pill {
  background: var(--brand-soft);
  border: 1px solid var(--brand);
  color: var(--text);
  border-radius: 8px;
  padding: 6px 9px;
  font-size: 12px;
  font-weight: 500;
}

.warn-banner {
  background: var(--warn-bg);
  border: 1.5px solid var(--warn-border);
  color: var(--warn-text);
  border-radius: 9px;
  padding: 8px 10px;
  font-size: 12px;
  font-weight: 600;
}

.progress-wrap {
  width: 100%;
  height: 8px;
  background: var(--bg-muted);
  border-radius: 999px;
  overflow: hidden;
  border: 1px solid var(--border);
}

.progress-bar {
  height: 100%;
  width: 0%;
  background: var(--brand);
  transition: width 0.08s linear;
}

.preview-wrap {
  max-height: 150px;
  overflow: auto;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
}

.preview-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11px;
}

.preview-table th,
.preview-table td {
  border: 1px solid var(--border);
  padding: 3px 5px;
  text-align: center;
}

.preview-table th {
  background: var(--bg-muted);
  position: sticky;
  top: 0;
}

.slider {
  width: 100%;
  accent-color: var(--brand);
}

.status-line {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-muted);
  min-height: 18px;
}

.status-line.ok {
  color: var(--success);
  font-weight: 600;
}

.status-line.err {
  color: var(--danger);
  font-weight: 600;
}

.action-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.tablet-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text);
  cursor: pointer;
  user-select: none;
}

.tablet-toggle input {
  accent-color: var(--brand);
  width: 15px;
  height: 15px;
  cursor: pointer;
}

@media (pointer: coarse) {
  .btn-primary,
  .btn-secondary,
  .btn-danger {
    min-height: 42px;
    font-size: 14px;
  }

  .mode-btn {
    min-height: 38px;
    padding: 8px 4px;
  }

  .icon-btn {
    min-width: 34px;
    min-height: 32px;
  }
}
`
