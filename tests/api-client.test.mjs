import test from 'node:test'
import assert from 'node:assert/strict'
import { api, API_BASE, ApiError, apiRequest } from '../src/services/api-client.js'
import {
  clearAuthToken,
  getAuthToken,
  setAuthToken,
} from '../src/lib/token-store.js'

function mockResponse({ status = 200, body = '' }) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => body,
  }
}

async function withMockFetch(handler, run) {
  const originalFetch = globalThis.fetch
  globalThis.fetch = handler
  try {
    return await run()
  } finally {
    globalThis.fetch = originalFetch
    clearAuthToken()
  }
}

test('API_BASE defaults to empty in Node test environment', () => {
  assert.equal(API_BASE, '')
})

test('requires an auth token for authenticated requests', async () => {
  let called = false
  await withMockFetch(
    async () => {
      called = true
      return mockResponse({ body: '{}' })
    },
    async () => {
      clearAuthToken()
      await assert.rejects(
        () => apiRequest('/api/users/me'),
        (error) => {
          assert.ok(error instanceof ApiError)
          assert.equal(error.status, 401)
          assert.equal(error.message, 'Please sign in again.')
          return true
        },
      )
    },
  )
  assert.equal(called, false)
})

test('skips auth and body for public GET and parses JSON', async () => {
  await withMockFetch(
    async (url, options) => {
      assert.equal(url, '/api/users/signup')
      assert.equal(options.method, 'GET')
      assert.equal(options.body, undefined)
      assert.equal(options.headers.Authorization, undefined)
      assert.equal(options.headers.Accept, 'application/json')
      assert.equal(options.headers['Content-Type'], undefined)
      return mockResponse({ body: JSON.stringify({ rides: [] }) })
    },
    async () => {
      clearAuthToken()
      const data = await apiRequest('/api/users/signup', { auth: false })
      assert.deepEqual(data, { rides: [] })
    },
  )
})

test('adds bearer token, JSON headers and stringified body', async () => {
  await withMockFetch(
    async (url, options) => {
      assert.equal(url, '/api/rides/abc/status')
      assert.equal(options.method, 'PATCH')
      assert.equal(options.headers.Authorization, 'Bearer token-123')
      assert.equal(options.headers['Content-Type'], 'application/json')
      assert.equal(options.headers.Accept, 'application/json')
      assert.equal(options.body, JSON.stringify({ status: 'arrived' }))
      return mockResponse({ body: JSON.stringify({ message: 'ok' }) })
    },
    async () => {
      setAuthToken('token-123')
      assert.equal(getAuthToken(), 'token-123')
      const data = await apiRequest('/api/rides/abc/status', {
        method: 'patch',
        body: { status: 'arrived' },
      })
      assert.deepEqual(data, { message: 'ok' })
    },
  )
})

test('normalizes relative paths and accepts absolute URLs', async () => {
  const seen = []
  await withMockFetch(
    async (url) => {
      seen.push(url)
      return mockResponse({ body: '{}' })
    },
    async () => {
      clearAuthToken()
      await apiRequest('api/rides/available', { auth: false })
      await apiRequest('https://example.com/api/test', { auth: false })
      await apiRequest('http://example.com/api/test2', { auth: false })
    },
  )
  assert.deepEqual(seen, [
    '/api/rides/available',
    'https://example.com/api/test',
    'http://example.com/api/test2',
  ])
})

test('throws ApiError with server JSON error message and status', async () => {
  await withMockFetch(
    async () => mockResponse({ status: 409, body: JSON.stringify({ error: 'Email already in use' }) }),
    async () => {
      clearAuthToken()
      await assert.rejects(
        () => apiRequest('/api/users/signup', { method: 'POST', auth: false, body: {} }),
        (error) => {
          assert.ok(error instanceof ApiError)
          assert.equal(error.name, 'ApiError')
          assert.equal(error.status, 409)
          assert.equal(error.message, 'Email already in use')
          return true
        },
      )
    },
  )
})

test('uses plain text or fallback for non-JSON error responses', async () => {
  await withMockFetch(
    async () => mockResponse({ status: 500, body: 'Server exploded' }),
    async () => {
      clearAuthToken()
      await assert.rejects(
        () => apiRequest('/api/rides/available', { auth: false }),
        (error) => error instanceof ApiError && error.message === 'Server exploded' && error.status === 500,
      )
    },
  )

  await withMockFetch(
    async () => mockResponse({ status: 403, body: '' }),
    async () => {
      clearAuthToken()
      await assert.rejects(
        () => apiRequest('/api/rides/available', { auth: false }),
        (error) => error instanceof ApiError && error.message === 'Request failed' && error.status === 403,
      )
    },
  )
})

test('handles 204 and empty success bodies as null, and non-JSON text as text', async () => {
  await withMockFetch(
    async () => mockResponse({ status: 204, body: '' }),
    async () => {
      const result = await apiRequest('/api/rides/abc/cancel', { method: 'PATCH', auth: false })
      assert.equal(result, null)
    },
  )

  await withMockFetch(
    async () => mockResponse({ status: 200, body: '' }),
    async () => {
      const result = await apiRequest('/api/test', { auth: false })
      assert.equal(result, null)
    },
  )

  await withMockFetch(
    async () => mockResponse({ status: 200, body: 'plain text' }),
    async () => {
      const result = await apiRequest('/api/test', { auth: false })
      assert.equal(result, 'plain text')
    },
  )
})

test('maps network failures to a friendly ApiError with status 0', async () => {
  await withMockFetch(
    async () => {
      throw new TypeError('fetch failed')
    },
    async () => {
      clearAuthToken()
      await assert.rejects(
        () => apiRequest('/api/rides/available', { auth: false }),
        (error) => {
          assert.ok(error instanceof ApiError)
          assert.equal(error.status, 0)
          assert.equal(
            error.message,
            'Could not reach Haruu Ride. Check your connection and try again.',
          )
          return true
        },
      )
    },
  )
})

test('preserves an ApiError thrown by fetch and supports the api helper', async () => {
  const thrown = new ApiError('Custom failure', 418)
  await withMockFetch(
    async () => {
      throw thrown
    },
    async () => {
      await assert.rejects(
        () => apiRequest('/api/test', { auth: false }),
        (error) => error === thrown,
      )
    },
  )

  await withMockFetch(
    async (url, options) => {
      assert.equal(url, '/api/users/profile')
      assert.equal(options.method, 'POST')
      assert.equal(options.body, JSON.stringify({ bio: 'hi' }))
      assert.equal(options.headers.Authorization, 'Bearer t')
      return mockResponse({ body: JSON.stringify({ ok: true }) })
    },
    async () => {
      setAuthToken('t')
      const data = await api.post('/api/users/profile', { bio: 'hi' })
      assert.deepEqual(data, { ok: true })
    },
  )
})
