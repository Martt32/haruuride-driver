import { apiRequest } from './api-client.js'

function requireRideId(rideId) {
  const id = typeof rideId === 'string' ? rideId.trim() : ''
  if (!id) throw new Error('Ride id is required.')
  return id
}

function ridePath(rideId, suffix = '') {
  return `/api/rides/${encodeURIComponent(requireRideId(rideId))}${suffix}`
}

function readRides(data) {
  return Array.isArray(data?.rides) ? data.rides : []
}

export async function getAvailableRides() {
  const data = await apiRequest('/api/rides/available')
  return readRides(data)
}

export async function getNearbyRides() {
  const data = await apiRequest('/api/rides/nearby')
  return readRides(data)
}

export async function getMyRides() {
  const data = await apiRequest('/api/rides/mine')
  return readRides(data)
}

export async function getRide(rideId) {
  const data = await apiRequest(ridePath(rideId))
  return data?.ride ?? null
}

export async function acceptRide(rideId) {
  return apiRequest(ridePath(rideId, '/accept'), { method: 'POST' })
}

export async function updateRideStatus(rideId, status) {
  return apiRequest(ridePath(rideId, '/status'), {
    method: 'PATCH',
    body: { status },
  })
}

export async function cancelRide(rideId) {
  return apiRequest(ridePath(rideId, '/cancel'), { method: 'PATCH' })
}
