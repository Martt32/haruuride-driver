import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ACTIVE_RIDE_STATUSES,
  canCancelRide,
  deriveDriverStats,
  findActiveRide,
  isActiveRide,
  nextActionLabel,
  nextStatusFor,
  sortRidesNewest,
  validateProfileInput,
} from '../src/lib/driver-helpers.js'

test('active ride helpers detect active statuses', () => {
  assert.deepEqual(ACTIVE_RIDE_STATUSES, ['accepted', 'arrived', 'in_progress'])
  assert.equal(isActiveRide({ status: 'accepted' }), true)
  assert.equal(isActiveRide({ status: 'in_progress' }), true)
  assert.equal(isActiveRide({ status: 'completed' }), false)
  assert.equal(isActiveRide(null), false)

  const active = { rideId: 'r2', status: 'arrived' }
  const rides = [
    { rideId: 'r1', status: 'completed' },
    active,
    { rideId: 'r3', status: 'accepted' },
  ]
  assert.equal(findActiveRide(rides), active)
  assert.equal(findActiveRide([]), null)
  assert.equal(findActiveRide(null), null)
})

test('ride transitions and cancellation rules', () => {
  assert.equal(nextStatusFor('accepted'), 'arrived')
  assert.equal(nextStatusFor('arrived'), 'in_progress')
  assert.equal(nextStatusFor('in_progress'), 'completed')
  assert.equal(nextStatusFor('completed'), null)
  assert.equal(nextStatusFor('requested'), null)

  assert.equal(nextActionLabel('accepted'), "I've arrived")
  assert.equal(nextActionLabel('arrived'), 'Start trip')
  assert.equal(nextActionLabel('in_progress'), 'Complete trip')
  assert.equal(nextActionLabel('cancelled'), '')

  assert.equal(canCancelRide('accepted'), true)
  assert.equal(canCancelRide('arrived'), false)
  assert.equal(canCancelRide('in_progress'), false)
})

test('sortRidesNewest returns a new array sorted by createdAt descending', () => {
  const rides = [
    { rideId: 'old', createdAt: { _seconds: 100 } },
    { rideId: 'new', createdAt: '2026-12-31T10:00:00.000Z' },
    { rideId: 'mid', createdAt: 1767170000000 },
  ]
  const snapshot = rides.map((ride) => ride.rideId)
  const sorted = sortRidesNewest(rides)
  assert.notEqual(sorted, rides)
  assert.deepEqual(
    sorted.map((ride) => ride.rideId),
    ['new', 'mid', 'old'],
  )
  assert.deepEqual(
    rides.map((ride) => ride.rideId),
    snapshot,
  )
  assert.deepEqual(sortRidesNewest(null), [])
})

test('deriveDriverStats counts trips and today earnings by local calendar day', () => {
  const now = new Date(2026, 11, 31, 15, 0, 0).getTime()
  const today = new Date(2026, 11, 31, 9, 0, 0).getTime()
  const yesterday = new Date(2026, 11, 30, 9, 0, 0).getTime()

  const rides = [
    { status: 'completed', fare: 2000, createdAt: today, updatedAt: today },
    {
      status: 'completed',
      fare: 1000,
      createdAt: yesterday,
      updatedAt: yesterday,
    },
    { status: 'completed', fare: 500, createdAt: yesterday, updatedAt: today },
    { status: 'cancelled', fare: 700, createdAt: today, updatedAt: today },
    { status: 'accepted', fare: 300, createdAt: today },
    { status: 'in_progress', fare: 100, createdAt: today },
    { status: 'completed', fare: '1500', createdAt: today },
  ]

  assert.deepEqual(deriveDriverStats(rides, now), {
    totalTrips: 7,
    completedTrips: 4,
    cancelledTrips: 1,
    activeTrips: 2,
    todayCompleted: 3,
    completedFare: 5000,
    todayFare: 4000,
  })

  assert.deepEqual(deriveDriverStats([], now), {
    totalTrips: 0,
    completedTrips: 0,
    cancelledTrips: 0,
    activeTrips: 0,
    todayCompleted: 0,
    completedFare: 0,
    todayFare: 0,
  })
  assert.equal(deriveDriverStats(null, now).totalTrips, 0)
})

test('validateProfileInput enforces phone and address rules', () => {
  assert.equal(validateProfileInput({}), 'Phone number is required')
  assert.equal(validateProfileInput({ phone: '   ', address: 'x' }), 'Phone number is required')
  assert.equal(
    validateProfileInput({ phone: '12345', address: '12 Allen Avenue' }),
    'Enter a valid phone number',
  )
  assert.equal(
    validateProfileInput({ phone: '08012345678', address: '  ' }),
    'Service address is required',
  )
  assert.equal(
    validateProfileInput({ phone: '08012345678', address: '12 Allen Avenue' }),
    '',
  )
})
