// Cloudflare Worker entrypoint for the driver portal.
// Serves the Vite app from ./dist and proxies API + Socket.IO paths to the
// backend on leah so the portal works same-origin on driver.haruuride.com.
const UPSTREAM = 'https://145.241.225.141.nip.io'

const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self)',
}

const CONTENT_SIGNAL = 'search=yes, ai-input=yes, ai-train=yes'

function withHeaders(response, extra = {}) {
  const headers = new Headers(response.headers)
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(key)) headers.set(key, value)
  }
  for (const [key, value] of Object.entries(extra)) headers.set(key, value)
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

function isProxiedPath(pathname) {
  return (
    pathname === '/api' ||
    pathname.startsWith('/api/') ||
    pathname === '/socket.io' ||
    pathname.startsWith('/socket.io/')
  )
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    if (isProxiedPath(url.pathname)) {
      const target = new URL(url.pathname + url.search, UPSTREAM)
      const headers = new Headers(request.headers)
      headers.delete('host')

      const init = {
        method: request.method,
        headers,
        redirect: 'manual',
      }
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        init.body = request.body
      }

      // WebSocket upgrades need the original request forwarded as-is.
      if (request.headers.get('Upgrade') === 'websocket') {
        return fetch(new Request(target.toString(), request))
      }

      return fetch(target.toString(), init)
    }

    const isRead = request.method === 'GET' || request.method === 'HEAD'
    const acceptsMarkdown = (request.headers.get('accept') || '').includes('text/markdown')

    if (acceptsMarkdown && (url.pathname === '/' || url.pathname === '/index.md') && isRead) {
      const assetUrl = new URL('/index.md', url)
      const markdown = await env.ASSETS.fetch(new Request(assetUrl.toString(), request))
      const headers = new Headers(markdown.headers)
      headers.set('Content-Type', 'text/markdown; charset=utf-8')
      headers.set('Content-Signal', CONTENT_SIGNAL)
      headers.set('Cache-Control', 'public, max-age=0, must-revalidate')
      headers.append('Vary', 'Accept')
      return withHeaders(new Response(markdown.body, { status: markdown.status, headers }))
    }

    const response = await env.ASSETS.fetch(request)
    const extra = {}
    if (url.pathname.startsWith('/assets/')) {
      extra['Cache-Control'] = 'public, max-age=31536000, immutable'
    }
    const contentType = response.headers.get('Content-Type') || ''
    if (contentType.includes('text/html')) {
      extra['Content-Signal'] = CONTENT_SIGNAL
    }
    return withHeaders(response, extra)
  },
}
