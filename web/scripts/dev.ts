import path from 'node:path'
import { buildAll } from './build'

const PORT = 3080
const PORTAL_DIR = path.resolve(import.meta.dir, '..', 'dist', 'portal')

await buildAll()

const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url)
    const relPath = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '')
    const filePath = path.join(PORTAL_DIR, relPath)
    const file = Bun.file(filePath)
    if (await file.exists()) {
      return new Response(file)
    }
    return new Response('Not Found', { status: 404 })
  },
})

console.log(`🚀 AutoSGS Web Portal running at http://localhost:${server.port}/`)
console.log(`🧪 Sandbox available at http://localhost:${server.port}/sandbox.html`)
