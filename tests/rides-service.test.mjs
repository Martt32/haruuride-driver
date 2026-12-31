import test from 'node:test'
import assert from 'node:assert/strict'
import {
  acceptRide,
  cancelRide,
  getAvailableRides,
  getMyRides,
  getNearbyRides,
  getRide,
  updateRideStatus,
} from '../src/services/rides-service.js'
import { ApiError } from '../src/services/api-client.js'
import { clearAuthToken, setAuthToken } from '../src/lib/token-store.js'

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

test('ride list helpers call the expected endpoints and return arrays', async () => {
  const seen = []
  await withMockFetch(
    async (url, options) => {
      seen.push({ url, options })
      if (url === '/api/rides/available') {
        return mockResponse({ body: JSON.stringify({ rides: [{ rideId: 'a' }] }) })
      }
      if (url === '/api/rides/nearby') {
        return mockResponse({ body: JSON.stringify({ rides: [{ rideId: 'n' }] }) })
      }
      if (url === '/api/rides/mine') {
        return mockResponse({ body: JSON.stringify({ rides: [{ rideId: 'm' }] }) })
      }
      return mockResponse({ body: JSON.stringify({}) })
    },
    async () => {
      setAuthToken('token')
      assert.deepEqual(await getAvailableRides(), [{ rideId: 'a' }])
      assert.deepEqual(await getNearbyRides(), [{ rideId: 'n' }])
      assert.deepEqual(await getMyRides(), [{ rideId: 'm' }])
    },
  )
  assert.equal(seen.length, 3)
  assert.equal(seen[0].options.headers.Authorization, 'Bearer token')
  assert.equal(seen[0].options.method, 'GET')
})

test('list helpers return an empty array when rides is missing', async () => {
  await withMockFetch(
    async () => mockResponse({ body: JSON.stringify({}) }),
    async () => {
      setAuthToken('token')
      assert.deepEqual(await getAvailableRides(), [])
      assert.deepEqual(await getNearbyRides(), [])
      assert.deepEqual(await getMyRides(), [])
    },
  )
})

test('getRide encodes the ride id and returns the ride', async () => {
  await withMockFetch(
    async (url) => {
      assert.equal(url, '/api/rides/ride%2Fwith%20space')
      return mockResponse({ body: JSON.stringify({ ride: { rideId: 'ride/with space' } }) })
    },
    async () => {
      setAuthToken('token')
      assert.deepEqual(await getRide('ride/with space'), { rideId: 'ride/with space' })
    },
  )
})

test('accept, status update and cancel hit the right endpoints', async () => {
  const calls = []
  await withMockFetch(
    async (url, options) => {
      calls.push({ url, method: options.method, body: options.body })
      return mockResponse({ body: JSON.stringify({ message: 'done' }) })
    },
    async () => {
      setAuthToken('token')
      assert.deepEqual(await acceptRide('r1'), { message: 'done' })
      assert.deepEqual(await updateRideStatus('r1', 'arrived'), { message: 'done' })
      assert.deepEqual(await cancelRide('r1'), { message: 'done' })
    },
  )
  assert.deepEqual(calls, [
    { url: '/api/rides/r1/accept', method: 'POST', body: undefined },
    {
      url: '/api/rides/r1/status',
      method: 'PATCH',
      body: JSON.stringify({ status: 'arrived' }),
    },
    { url: '/api/rides/r1/cancel', method: 'PATCH', body: undefined },
  ])
})

test('blank ride ids throw a friendly error before calling fetch', async () => {
  let called = false
  await withMockFetch(
    async () => {
      called = true
      return mockResponse({ body: '{}' })
    },
    async () => {
      setAuthToken('token')
      for (const action of [
        () => getRide('   '),
        () => acceptRide(''),
        () => updateRideStatus(null, 'arrived'),
        () => cancelRide(undefined),
      ]) {
        await assert.rejects(action, /Ride id is required\./)
      }
    },
  )
  assert.equal(called, false)
})

test('server errors propagate as ApiError with the server message', async () => {
  await withMockFetch(
    async () =>
      mockResponse({
        status: 409,
        body: JSON.stringify({ error: 'You already have an active ride' }),
      }),
    async () => {
      setAuthToken('token')
      await assert.rejects(
        () => acceptRide('r1'),
        (error) => {
          assert.ok(error instanceof ApiError)
          assert.equal(error.status, 409)
          assert.equal(error.message, 'You already have an active ride')
          return true
        },
      )
    },
  )
})
