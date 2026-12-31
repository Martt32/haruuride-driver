/* Contract stubs for worker-1: replace with full implementation + tests. */

export const ACTIVE_RIDE_STATUSES = ['accepted', 'arrived', 'in_progress']

export function isActiveRide(ride) {
  return Boolean(ride && ACTIVE_RIDE_STATUSES.includes(ride.status))
}
export function findActiveRide(rides) {
  return (rides || []).find(isActiveRide) || null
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
  return [...(rides || [])]
}
export function deriveDriverStats() {
  throw new Error('deriveDriverStats not implemented')
}
export function validateProfileInput() {
  return ''
}
