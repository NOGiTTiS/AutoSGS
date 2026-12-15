import { normalizeLanguage } from './i18n'
import { isValidEntryMode } from './modes'
import type {
  AutoSGSConfig,
  ConfigStorageAdapter,
  HandoffStorageAdapter,
  NewTEAHandoffPayload,
  ThemeMode,
  UIScale,
} from './types'

export const STORAGE_KEY = 'autosgs_web_config_v1'
export const HANDOFF_STORAGE_KEY = 'autosgs_newtea_handoff_v1'
export const HANDOFF_MAX_AGE_MS = 30 * 60 * 1000

export const DEFAULT_CONFIG: AutoSGSConfig = {
  entryMode: 'scores',
  delayScoresMs: 100,
  delayCharacteristicsMs: 20,
  delayReadingAnalysisMs: 20,
  countdownSeconds: 3,
  startHotkey: 'F2',
  soundEnabled: true,
  theme: 'light',
  uiScale: 1,
  language: 'th',
}

function clampDelay(value: unknown, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(num)) {
    return fallback
  }
  return Math.max(10, Math.min(500, Math.round(num / 10) * 10))
}

function normalizeTheme(value: unknown): ThemeMode {
  return value === 'dark' ? 'dark' : 'light'
}

function normalizeScale(value: unknown): UIScale {
  if (value === 1.15 || value === 1.3) {
    return value
  }
  return 1
}

export function normalizeConfig(raw: Partial<AutoSGSConfig> | null | undefined): AutoSGSConfig {
  if (!raw) {
    return { ...DEFAULT_CONFIG }
  }
  return {
    entryMode: isValidEntryMode(raw.entryMode) ? raw.entryMode : DEFAULT_CONFIG.entryMode,
    delayScoresMs: clampDelay(raw.delayScoresMs, DEFAULT_CONFIG.delayScoresMs),
    delayCharacteristicsMs: clampDelay(
      raw.delayCharacteristicsMs,
      DEFAULT_CONFIG.delayCharacteristicsMs,
    ),
    delayReadingAnalysisMs: clampDelay(
      raw.delayReadingAnalysisMs,
      DEFAULT_CONFIG.delayReadingAnalysisMs,
    ),
    countdownSeconds:
      typeof raw.countdownSeconds === 'number' && Number.isFinite(raw.countdownSeconds)
        ? Math.max(0, Math.min(10, Math.round(raw.countdownSeconds)))
        : DEFAULT_CONFIG.countdownSeconds,
    startHotkey:
      typeof raw.startHotkey === 'string' && raw.startHotkey.trim() !== ''
        ? raw.startHotkey
        : DEFAULT_CONFIG.startHotkey,
    soundEnabled:
      typeof raw.soundEnabled === 'boolean' ? raw.soundEnabled : DEFAULT_CONFIG.soundEnabled,
    theme: normalizeTheme(raw.theme),
    uiScale: normalizeScale(raw.uiScale),
    language: normalizeLanguage(raw.language),
  }
}

export function createLocalStorageAdapter(): ConfigStorageAdapter {
  let memoryFallback: string | null = null

  return {
    async load() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY) ?? memoryFallback
        return raw ? (JSON.parse(raw) as Partial<AutoSGSConfig>) : null
      } catch {
        return memoryFallback ? (JSON.parse(memoryFallback) as Partial<AutoSGSConfig>) : null
      }
    },
    async save(config: AutoSGSConfig) {
      const serialized = JSON.stringify(config)
      memoryFallback = serialized
      try {
        window.localStorage.setItem(STORAGE_KEY, serialized)
      } catch {
        // Ignore storage quota or sandboxed iframe errors
      }
    },
  }
}

export function createChromeStorageAdapter(): ConfigStorageAdapter {
  const fallback = createLocalStorageAdapter()

  return {
    async load() {
      try {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
          const result = await chrome.storage.local.get(STORAGE_KEY)
          const stored = result[STORAGE_KEY]
          if (stored && typeof stored === 'object') {
            return stored as Partial<AutoSGSConfig>
          }
        }
      } catch {
        // Fall through to localStorage fallback
      }
      return fallback.load()
    },
    async save(config: AutoSGSConfig) {
      try {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
          await chrome.storage.local.set({ [STORAGE_KEY]: config })
          return
        }
      } catch {
        // Fall through to localStorage fallback
      }
      await fallback.save(config)
    },
  }
}

export async function loadConfig(adapter: ConfigStorageAdapter): Promise<AutoSGSConfig> {
  const raw = await adapter.load()
  return normalizeConfig(raw)
}

export async function saveConfig(
  adapter: ConfigStorageAdapter,
  config: AutoSGSConfig,
): Promise<void> {
  await adapter.save(normalizeConfig(config))
}

export function createChromeHandoffAdapter(): HandoffStorageAdapter {
  return {
    async load() {
      try {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
          const result = await chrome.storage.local.get(HANDOFF_STORAGE_KEY)
          const raw = result[HANDOFF_STORAGE_KEY] as NewTEAHandoffPayload | undefined
          if (raw && typeof raw.tsv === 'string' && typeof raw.timestamp === 'number') {
            if (Date.now() - raw.timestamp <= HANDOFF_MAX_AGE_MS) {
              return raw
            }
          }
        }
      } catch {
        // Ignore storage errors
      }
      return null
    },
    async clear() {
      try {
        if (typeof chrome !== 'undefined' && chrome.storage?.local) {
          await chrome.storage.local.remove(HANDOFF_STORAGE_KEY)
        }
      } catch {
        // Ignore storage errors
      }
    },
  }
}
