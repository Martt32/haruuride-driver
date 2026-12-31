/* Contract stubs for worker-1: replace with full implementation + tests. */

export function isGeolocationSupported() {
  return typeof navigator !== 'undefined' && Boolean(navigator.geolocation)
}
export async function getCurrentPosition() {
  throw new Error('getCurrentPosition not implemented')
}
export async function sendDriverLocation() {
  throw new Error('sendDriverLocation not implemented')
}
export function startDriverLocationTracking() {
  throw new Error('startDriverLocationTracking not implemented')
}
