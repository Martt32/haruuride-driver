import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildNavigationUrl,
  distanceLabel,
  firstNameFromName,
  formatDate,
  formatDateTime,
  formatNaira,
  formatRelativeTime,
  getRideDestination,
  getRidePickup,
  haversineKm,
  initialsFromName,
  rideFare,
  rideSeatSummary,
  rideStatusLabel,
  rideStatusTone,
  rideTypeLabel,
  shortRideId,
  toMillis,
} from '../src/lib/format.js'

test('formatNaira formats integers, zero, negatives and invalid inputs', () => {
  assert.equal(formatNaira(2500), '₦2,500')
  assert.equal(formatNaira(0), '₦0')
  assert.equal(formatNaira(-200), '-₦200')
  assert.equal(formatNaira(1234567), '₦1,234,567')
  assert.equal(formatNaira(2499.6), '₦2,500')
  assert.equal(formatNaira(null), '₦0')
  assert.equal(formatNaira(undefined), '₦0')
  assert.equal(formatNaira(Number.NaN), '₦0')
  assert.equal(formatNaira(Number.POSITIVE_INFINITY), '₦0')
})

test('toMillis handles dates, numbers, strings and Firestore-like objects', () => {
  const date = new Date('2026-12-31T10:00:00.000Z')
  assert.equal(toMillis(date), date.getTime())
  assert.equal(toMillis(date.getTime()), date.getTime())
  assert.equal(toMillis(String(date.getTime())), date.getTime())
  assert.equal(toMillis('2026-12-31T10:00:00.000Z'), date.getTime())
  assert.equal(toMillis({ _seconds: 1767175200 }), 1767175200000)
  assert.equal(
    toMillis({ _seconds: 1767175200, _nanoseconds: 500000000 }),
    1767175200500,
  )
  assert.equal(toMillis({ seconds: 10, nanoseconds: 250000000 }), 10250)
  assert.equal(toMillis(null), 0)
  assert.equal(toMillis(undefined), 0)
  assert.equal(toMillis(''), 0)
  assert.equal(toMillis('not a date'), 0)
  assert.equal(toMillis(new Date('invalid')), 0)
  assert.equal(toMillis(Number.NaN), 0)
  assert.equal(toMillis({}), 0)
})

test('formatDate and formatDateTime format valid dates and mark invalid ones', () => {
  const date = new Date(2026, 11, 31, 14, 5, 0)
  const expectedDate = new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
  const expectedDateTime = new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)

  assert.equal(formatDate(date), expectedDate)
  assert.equal(formatDateTime(date), expectedDateTime)
  assert.equal(formatDate(null), '—')
  assert.equal(formatDate('bad'), '—')
  assert.equal(formatDateTime(undefined), '—')
  assert.equal(formatDateTime('bad'), '—')
})

test('formatRelativeTime covers just-now, minutes, hours, days and older', () => {
  const now = new Date(2026, 11, 31, 12, 0, 0).getTime()
  assert.equal(formatRelativeTime(now - 30000, now), 'Just now')
  assert.equal(formatRelativeTime(now + 5000, now), 'Just now')
  assert.equal(formatRelativeTime(now - 5 * 60000, now), '5m ago')
  assert.equal(formatRelativeTime(now - 2 * 3600000, now), '2h ago')
  assert.equal(formatRelativeTime(now - 3 * 86400000, now), '3d ago')
  const old = now - 10 * 86400000
  assert.equal(formatRelativeTime(old, now), formatDate(old))
  assert.equal(formatRelativeTime(null, now), '—')
})

test('ride status labels and tones map known statuses and fall back safely', () => {
  assert.equal(rideStatusLabel('requested'), 'Requested')
  assert.equal(rideStatusLabel('accepted'), 'Accepted')
  assert.equal(rideStatusLabel('arrived'), 'Arrived')
  assert.equal(rideStatusLabel('in_progress'), 'In progress')
  assert.equal(rideStatusLabel('completed'), 'Completed')
  assert.equal(rideStatusLabel('cancelled'), 'Cancelled')
  assert.equal(rideStatusLabel('mystery'), 'Unknown')
  assert.equal(rideStatusLabel(undefined), 'Unknown')

  assert.equal(rideStatusTone('requested'), 'info')
  assert.equal(rideStatusTone('accepted'), 'warning')
  assert.equal(rideStatusTone('arrived'), 'warning')
  assert.equal(rideStatusTone('in_progress'), 'info')
  assert.equal(rideStatusTone('completed'), 'success')
  assert.equal(rideStatusTone('cancelled'), 'danger')
  assert.equal(rideStatusTone('mystery'), 'neutral')
})

test('shortRideId returns last six uppercase characters', () => {
  assert.equal(shortRideId('ride-1234567890'), '#567890')
  assert.equal(shortRideId('abc'), '#ABC')
  assert.equal(shortRideId(''), '—')
  assert.equal(shortRideId(null), '—')
  assert.equal(shortRideId({}), '—')
})

test('getRidePickup and getRideDestination handle normal and pool rides', () => {
  const normalPickup = { address: 'A', lat: 1, lng: 2 }
  const normalDestination = { address: 'B', lat: 3, lng: 4 }
  const normal = { pickup: normalPickup, destination: normalDestination }
  assert.equal(getRidePickup(normal), normalPickup)
  assert.equal(getRideDestination(normal), normalDestination)

  const pool = {
    type: 'pool',
    riders: [
      { pickup: { address: 'P1' }, destination: { address: 'D1' } },
      { pickup: { address: 'P2' }, destination: { address: 'D2' } },
    ],
  }
  assert.deepEqual(getRidePickup(pool), { address: 'P1' })
  assert.deepEqual(getRideDestination(pool), { address: 'D2' })
  assert.equal(getRidePickup(null), null)
  assert.equal(getRideDestination(null), null)
})

test('haversineKm calculates distances and returns 0 for invalid coordinates', () => {
  const origin = { lat: 6.5244, lng: 3.3792 }
  assert.equal(haversineKm(origin, origin), 0)
  const oneDegree = haversineKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })
  assert.ok(Math.abs(oneDegree - 111.195) < 0.5)
  const viaAliases = haversineKm(
    { latitude: 0, longitude: 0 },
    { latitude: 1, longitude: 0 },
  )
  assert.ok(Math.abs(viaAliases - oneDegree) < 1e-9)
  assert.equal(haversineKm(null, origin), 0)
  assert.equal(haversineKm({ lat: 'x', lng: 0 }, origin), 0)
  assert.equal(haversineKm({ lat: 100, lng: 0 }, origin), 0)
})

test('distanceLabel formats metres, short km and long km', () => {
  assert.equal(distanceLabel(0.85), '850 m')
  assert.equal(distanceLabel(0.999), '999 m')
  assert.equal(distanceLabel(3.44), '3.4 km')
  assert.equal(distanceLabel(12.4), '12 km')
  assert.equal(distanceLabel(0), '—')
  assert.equal(distanceLabel(-1), '—')
  assert.equal(distanceLabel(Number.NaN), '—')
  assert.equal(distanceLabel(null), '—')
})

test('buildNavigationUrl prefers coordinates and falls back to address', () => {
  assert.equal(
    buildNavigationUrl({ lat: 6.5, lng: 3.3, address: 'Lagos' }),
    'https://www.google.com/maps/dir/?api=1&destination=6.5,3.3',
  )
  assert.equal(
    buildNavigationUrl({ address: '12 Allen Avenue, Lagos' }),
    'https://www.google.com/maps/search/?api=1&query=12%20Allen%20Avenue%2C%20Lagos',
  )
  assert.equal(buildNavigationUrl({ lat: Number.NaN, lng: 3, address: '' }), '')
  assert.equal(buildNavigationUrl(null), '')
})

test('name helpers and ride display helpers are robust', () => {
  assert.equal(initialsFromName('Ada Lovelace'), 'AL')
  assert.equal(initialsFromName('  ada   byron  king '), 'AB')
  assert.equal(initialsFromName('Ada'), 'A')
  assert.equal(initialsFromName(''), 'HR')
  assert.equal(initialsFromName(null), 'HR')

  assert.equal(firstNameFromName(' Ada Lovelace '), 'Ada')
  assert.equal(firstNameFromName('   '), 'Driver')
  assert.equal(firstNameFromName(undefined), 'Driver')

  assert.equal(rideTypeLabel({ type: 'pool' }), 'Haruu Pool')
  assert.equal(rideTypeLabel({}), 'Standard')
  assert.equal(rideTypeLabel(null), 'Standard')

  assert.equal(rideFare({ fare: 2500 }), 2500)
  assert.equal(rideFare({ fare: '1500' }), 1500)
  assert.equal(rideFare({ fare: 'abc' }), 0)
  assert.equal(rideFare(null), 0)

  assert.equal(
    rideSeatSummary({ type: 'pool', availableSeats: 2, maxSeats: 4 }),
    '2 of 4 seats open',
  )
  assert.equal(
    rideSeatSummary({ type: 'pool', availableSeats: 0, maxSeats: 3 }),
    '0 of 3 seats open',
  )
  assert.equal(rideSeatSummary({ type: 'pool' }), '0 of 3 seats open')
  assert.equal(rideSeatSummary({}), 'Private ride')
})
