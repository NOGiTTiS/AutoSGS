import { createHash } from 'node:crypto'
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createZipBuffer } from './zip'

const WEB_ROOT = path.resolve(import.meta.dir, '..')
const SRC_DIR = path.join(WEB_ROOT, 'src')
const DIST_DIR = path.join(WEB_ROOT, 'dist')
const MAX_BOOKMARKLET_BYTES = 61440
const LOADER_BOOKMARKLET_URL =
  "javascript:(function(){if(window.__AUTOSGS_WEB__){window.__AUTOSGS_WEB__.toggle();return}var s=document.createElement('script');s.src='https://autosgs.tn.ac.th/autosgs.min.js?v='+Date.now();document.head.appendChild(s)})()"

function toBookmarkletUrl(minifiedJs: string): string {
  // Strip trailing semicolon/whitespace and escape characters unsafe in javascript: URLs
  const trimmed = minifiedJs.trim().replace(/;+$/, '')
  const urlSafe = trimmed
    .replace(/%/g, '%25')
    .replace(/\r/g, '')
    .replace(/\n/g, '%0A')
    .replace(/#/g, '%23')
    .replace(/"/g, '%22')
    .replace(/</g, '%3C')
    .replace(/>/g, '%3E')
  return `javascript:(function(){${urlSafe}})()`
}

function escapeHtmlAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
}

export async function buildAll(): Promise<{ bookmarkletBytes: number }> {
  await rm(DIST_DIR, { recursive: true, force: true })

  const bmDir = path.join(DIST_DIR, 'bookmarklet')
  const extDir = path.join(DIST_DIR, 'extension')
  const extIconsDir = path.join(extDir, 'icons')
  const portalDir = path.join(DIST_DIR, 'portal')

  await mkdir(bmDir, { recursive: true })
  await mkdir(extIconsDir, { recursive: true })
  await mkdir(portalDir, { recursive: true })

  // 1. Build Bookmarklet
  const bmBuild = await Bun.build({
    entrypoints: [path.join(SRC_DIR, 'bookmarklet', 'entry.ts')],
    minify: true,
    target: 'browser',
    format: 'iife',
  })
  if (!bmBuild.success) {
    throw new Error(`Bookmarklet build failed: ${bmBuild.logs.map((l) => l.message).join('\n')}`)
  }

  const bmJs = await bmBuild.outputs[0].text()
  const bmMinPath = path.join(bmDir, 'autosgs.min.js')
  await writeFile(bmMinPath, bmJs, 'utf8')

  const bmUrl = toBookmarkletUrl(bmJs)
  const bmBytes = Buffer.byteLength(bmUrl, 'utf8')
  await writeFile(path.join(bmDir, 'bookmarklet-url.txt'), bmUrl, 'utf8')
  await writeFile(path.join(bmDir, 'loader-url.txt'), LOADER_BOOKMARKLET_URL, 'utf8')

  if (bmBytes > MAX_BOOKMARKLET_BYTES) {
    throw new Error(`Bookmarklet size (${bmBytes} bytes) exceeds ${MAX_BOOKMARKLET_BYTES} bytes limit`)
  }

  // 2. Build Chrome / Edge Extension (MV3)
  const extBgBuild = await Bun.build({
    entrypoints: [path.join(SRC_DIR, 'extension', 'background.ts')],
    minify: true,
    target: 'browser',
    format: 'iife',
  })
  const extContentBuild = await Bun.build({
    entrypoints: [path.join(SRC_DIR, 'extension', 'content.ts')],
    minify: true,
    target: 'browser',
    format: 'iife',
  })
  const extTeaBridgeBuild = await Bun.build({
    entrypoints: [path.join(SRC_DIR, 'extension', 'teaBridge.ts')],
    minify: true,
    target: 'browser',
    format: 'iife',
  })
  if (!extBgBuild.success || !extContentBuild.success || !extTeaBridgeBuild.success) {
    throw new Error('Extension build failed')
  }

  const bgCode = await extBgBuild.outputs[0].text()
  const contentCode = await extContentBuild.outputs[0].text()
  const teaBridgeCode = await extTeaBridgeBuild.outputs[0].text()
  const manifestData = await readFile(path.join(SRC_DIR, 'extension', 'manifest.json'))
  const manifestJson = JSON.parse(manifestData.toString('utf8')) as { version: string }
  const extVersion = manifestJson.version
  const localeThData = await readFile(path.join(SRC_DIR, 'extension', '_locales', 'th', 'messages.json'))
  const localeEnData = await readFile(path.join(SRC_DIR, 'extension', '_locales', 'en', 'messages.json'))
  const sharedIcon = path.resolve(WEB_ROOT, '..', 'assets', 'icon.png')
  const iconData = await readFile(sharedIcon)

  const extLocaleThDir = path.join(extDir, '_locales', 'th')
  const extLocaleEnDir = path.join(extDir, '_locales', 'en')
  await mkdir(extLocaleThDir, { recursive: true })
  await mkdir(extLocaleEnDir, { recursive: true })

  await writeFile(path.join(extDir, 'background.js'), bgCode, 'utf8')
  await writeFile(path.join(extDir, 'content.js'), contentCode, 'utf8')
  await writeFile(path.join(extDir, 'teaBridge.js'), teaBridgeCode, 'utf8')
  await writeFile(path.join(extDir, 'manifest.json'), manifestData)
  await writeFile(path.join(extIconsDir, 'icon128.png'), iconData)
  await writeFile(path.join(extLocaleThDir, 'messages.json'), localeThData)
  await writeFile(path.join(extLocaleEnDir, 'messages.json'), localeEnData)

  // 3. Build Static Web Portal + Sandbox + Extension ZIP
  const downloadsDir = path.join(portalDir, 'downloads')
  await mkdir(downloadsDir, { recursive: true })

  const encoder = new TextEncoder()
  const zipBytes = createZipBuffer([
    { name: 'manifest.json', data: new Uint8Array(manifestData) },
    { name: 'background.js', data: encoder.encode(bgCode) },
    { name: 'content.js', data: encoder.encode(contentCode) },
    { name: 'teaBridge.js', data: encoder.encode(teaBridgeCode) },
    { name: 'icons/icon128.png', data: new Uint8Array(iconData) },
    { name: '_locales/th/messages.json', data: new Uint8Array(localeThData) },
    { name: '_locales/en/messages.json', data: new Uint8Array(localeEnData) },
  ])
  const versionedZipName = `autosgs-extension-v${extVersion}.zip`
  await writeFile(path.join(downloadsDir, 'autosgs-extension.zip'), zipBytes)
  await writeFile(path.join(extDir, versionedZipName), zipBytes)

  const cssBytes = await readFile(path.join(SRC_DIR, 'portal', 'portal.css'))
  const assetHash = createHash('sha256')
    .update(cssBytes)
    .update(iconData)
    .digest('hex')
    .slice(0, 8)

  await writeFile(path.join(portalDir, 'portal.css'), cssBytes)
  const sandboxTpl = await readFile(path.join(SRC_DIR, 'portal', 'sandbox.html'), 'utf8')
  await writeFile(
    path.join(portalDir, 'sandbox.html'),
    sandboxTpl.replaceAll('__ASSET_HASH__', assetHash),
    'utf8',
  )
  await copyFile(bmMinPath, path.join(portalDir, 'autosgs.min.js'))
  await writeFile(path.join(portalDir, 'logo.png'), iconData)

  const indexTpl = await readFile(path.join(SRC_DIR, 'portal', 'index.html'), 'utf8')
  const sizeKb = (bmBytes / 1024).toFixed(1)
  const loaderChars = String(LOADER_BOOKMARKLET_URL.length)
  const indexHtml = indexTpl
    .replace('__BOOKMARKLET_HREF__', escapeHtmlAttr(bmUrl))
    .replace('__BOOKMARKLET_SIZE_KB__', sizeKb)
    .replace('__LOADER_BOOKMARKLET_HREF__', escapeHtmlAttr(LOADER_BOOKMARKLET_URL))
    .replace('__LOADER_BOOKMARKLET_CHARS__', loaderChars)
    .replaceAll('__ASSET_HASH__', assetHash)
  await writeFile(path.join(portalDir, 'index.html'), indexHtml, 'utf8')

  const zipKb = (zipBytes.length / 1024).toFixed(1)
  console.log(`✅ Built AutoSGS Web:`)
  console.log(`   - Bookmarklet: ${sizeKb} KB (${bmBytes} bytes) -> dist/bookmarklet/`)
  console.log(`   - Extension MV3 v${extVersion} -> dist/extension/${versionedZipName} (+ ${zipKb} KB ZIP in dist/portal/downloads/)`)
  console.log(`   - Portal & Sandbox -> dist/portal/`)

  return { bookmarkletBytes: bmBytes }
}

if (import.meta.main) {
  await buildAll()
}
