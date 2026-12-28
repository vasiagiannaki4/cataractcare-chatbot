import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DIST_DIR = path.resolve(__dirname, 'dist')
const INDEX_FILE = path.join(DIST_DIR, 'index.html')

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.ics': 'text/calendar; charset=utf-8',
}

function sendFile(res, filePath, isHead) {
  const ext = path.extname(filePath).toLowerCase()
  const contentType = MIME_TYPES[ext] || 'application/octet-stream'
  const isHashedAsset = filePath.includes(`${path.sep}assets${path.sep}`)

  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': isHashedAsset
      ? 'public, max-age=31536000, immutable'
      : 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  })

  if (isHead) {
    res.end()
    return
  }

  const stream = fs.createReadStream(filePath)
  stream.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    }
    res.end('Internal server error')
  })
  stream.pipe(res)
}

const server = http.createServer((req, res) => {
  const method = req.method || 'GET'
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Method not allowed')
    return
  }

  const reqUrl = new URL(req.url || '/', 'http://localhost')
  let decodedPath
  try {
    decodedPath = decodeURIComponent(reqUrl.pathname)
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Bad request')
    return
  }

  if (decodedPath === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ status: 'ok' }))
    return
  }

  const relativePath = decodedPath.replace(/^\/+/, '')
  const candidate = path.resolve(DIST_DIR, relativePath || 'index.html')

  if (
    candidate.startsWith(DIST_DIR) &&
    fs.existsSync(candidate) &&
    fs.statSync(candidate).isFile()
  ) {
    sendFile(res, candidate, method === 'HEAD')
    return
  }

  if (fs.existsSync(INDEX_FILE)) {
    sendFile(res, INDEX_FILE, method === 'HEAD')
    return
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end('Not found')
})

const port = Number(process.env.PORT) || 8080
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1'

server.listen(port, host, () => {
  console.log(`CataractCare server listening on http://localhost:${port}`)
})
