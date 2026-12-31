// Cloudflare Worker entrypoint for the driver portal.
// Serves the Vite SPA from ./dist and proxies API + Socket.IO paths to the
// backend on leah so the portal works same-origin on driver.haruuride.com.
const UPSTREAM = 'https://145.241.225.141.nip.io'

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

    return env.ASSETS.fetch(request)
  },
}
