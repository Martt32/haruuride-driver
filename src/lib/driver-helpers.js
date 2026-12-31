import { toMillis } from './format.js'

export const ACTIVE_RIDE_STATUSES = ['accepted', 'arrived', 'in_progress']

export function isActiveRide(ride) {
  return Boolean(ride && ACTIVE_RIDE_STATUSES.includes(ride.status))
}

export function findActiveRide(rides) {
  if (!Array.isArray(rides)) return null
  return rides.find(isActiveRide) || null
}

export function nextStatusFor(status) {
  if (status === 'accepted') return 'arrived'
  if (status === 'arrived') return 'in_progress'
  if (status === 'in_progress') return 'completed'
  return null
}

export function nextActionLabel(status) {
  if (status === 'accepted') return "I've arrived"
  if (status === 'arrived') return 'Start trip'
  if (status === 'in_progress') return 'Complete trip'
  return ''
}

export function canCancelRide(status) {
  return status === 'accepted'
}

export function sortRidesNewest(rides) {
  if (!Array.isArray(rides)) return []
  return [...rides].sort(
    (a, b) => toMillis(b?.createdAt) - toMillis(a?.createdAt),
  )
}

function isSameLocalDay(firstMs, secondMs) {
  const first = new Date(firstMs)
  const second = new Date(secondMs)
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  )
}

export function deriveDriverStats(rides, now = Date.now()) {
  const list = Array.isArray(rides) ? rides.filter(Boolean) : []
  const nowMs = toMillis(now) || Date.now()
  const stats = {
    totalTrips: list.length,
    completedTrips: 0,
    cancelledTrips: 0,
    activeTrips: 0,
    todayCompleted: 0,
    completedFare: 0,
    todayFare: 0,
  }

  for (const ride of list) {
    const status = ride.status
    const fare = Number(ride.fare) || 0

    if (status === 'completed') {
      stats.completedTrips += 1
      stats.completedFare += fare
      const activityMs = toMillis(ride.updatedAt) || toMillis(ride.createdAt)
      if (activityMs && isSameLocalDay(activityMs, nowMs)) {
        stats.todayCompleted += 1
        stats.todayFare += fare
      }
    } else if (status === 'cancelled') {
      stats.cancelledTrips += 1
    } else if (ACTIVE_RIDE_STATUSES.includes(status)) {
      stats.activeTrips += 1
    }
  }

  return stats
}

export function validateProfileInput({ phone, address } = {}) {
  const cleanPhone = typeof phone === 'string' ? phone.trim() : ''
  if (!cleanPhone) return 'Phone number is required'
  if (cleanPhone.length < 7) return 'Enter a valid phone number'
  const cleanAddress = typeof address === 'string' ? address.trim() : ''
  if (!cleanAddress) return 'Service address is required'
  return ''
}
