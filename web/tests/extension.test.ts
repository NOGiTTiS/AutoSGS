import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const WEB_ROOT = path.resolve(import.meta.dir, '..')
const EXT_DIR = path.join(WEB_ROOT, 'src', 'extension')

interface ManifestJson {
  manifest_version: number
  name: string
  version: string
  default_locale?: string
  description: string
  permissions: string[]
  action?: {
    default_title?: string
  }
  commands?: {
    _execute_action?: {
      description?: string
    }
  }
}

type MessagesJson = Record<string, { message: string }>

describe('Chrome Extension manifest & locales', () => {
  const manifest = JSON.parse(readFileSync(path.join(EXT_DIR, 'manifest.json'), 'utf8')) as ManifestJson
  const thMessages = JSON.parse(readFileSync(path.join(EXT_DIR, '_locales', 'th', 'messages.json'), 'utf8')) as MessagesJson
  const enMessages = JSON.parse(readFileSync(path.join(EXT_DIR, '_locales', 'en', 'messages.json'), 'utf8')) as MessagesJson

  test('uses MV3 v1.1.0 with default_locale th and unchanged minimal permissions', () => {
    expect(manifest.manifest_version).toBe(3)
    expect(manifest.version).toBe('1.1.0')
    expect(manifest.default_locale).toBe('th')
    expect(manifest.permissions).toEqual(['activeTab', 'scripting', 'storage'])
  })

  test('all __MSG_*__ placeholders exist in both th and en locales within CWS limits', () => {
    const manifestFields = [
      manifest.name,
      manifest.description,
      manifest.action?.default_title ?? '',
      manifest.commands?._execute_action?.description ?? '',
    ]

    for (const field of manifestFields) {
      const match = field.match(/^__MSG_([A-Za-z0-9_]+)__$/)
      expect(match).not.toBeNull()
      const key = match![1]
      expect(thMessages[key]?.message.trim().length).toBeGreaterThan(0)
      expect(enMessages[key]?.message.trim().length).toBeGreaterThan(0)
    }

    expect(thMessages.extName.message.length).toBeLessThanOrEqual(75)
    expect(enMessages.extName.message.length).toBeLessThanOrEqual(75)
    expect(thMessages.extDescription.message.length).toBeLessThanOrEqual(132)
    expect(enMessages.extDescription.message.length).toBeLessThanOrEqual(132)
  })
})
