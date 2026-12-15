import { HANDOFF_STORAGE_KEY } from '../core/configStore'
import type { NewTEAHandoffPayload } from '../core/types'

const EXPECTED_TYPE = 'AUTOSGS_NEWTEA_EXPORT'

window.addEventListener('message', (event: MessageEvent) => {
  if (event.source !== window) {
    return
  }
  const data = event.data as { type?: unknown; payload?: NewTEAHandoffPayload } | null
  if (!data || data.type !== EXPECTED_TYPE || !data.payload) {
    return
  }
  if (typeof data.payload.tsv !== 'string' || !data.payload.tsv.trim()) {
    return
  }

  const lang =
    data.payload.language === 'en' || data.payload.language === 'th'
      ? data.payload.language
      : undefined

  const payload: NewTEAHandoffPayload = {
    tsv: data.payload.tsv,
    mode: data.payload.mode,
    roomLabel: data.payload.roomLabel,
    courseCode: data.payload.courseCode,
    studentCount: data.payload.studentCount,
    language: lang,
    timestamp:
      typeof data.payload.timestamp === 'number' ? data.payload.timestamp : Date.now(),
  }

  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      void chrome.storage.local.set({ [HANDOFF_STORAGE_KEY]: payload })
    }
  } catch {
    // Ignore storage errors if extension context was invalidated
  }
})
