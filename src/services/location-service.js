import { apiRequest } from './api-client.js'

function geolocationError(code) {
  switch (code) {
    case 1:
      return new Error(
        'Location permission was denied. Allow location access to go online.',
      )
    case 2:
      return new Error(
        'Your location is unavailable right now. Move to an open area and try again.',
      )
    case 3:
      return new Error('Finding your location timed out. Please try again.')
    default:
      return new Error('Could not determine your location. Please try again.')
  }
}

function toLocation(coords) {
  const lat = coords?.latitude
  const lng = coords?.longitude
  if (
    typeof lat !== 'number' ||
    typeof lng !== 'number' ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null
  }
  const accuracy = coords?.accuracy
  return {
    lat,
    lng,
    accuracy: typeof accuracy === 'number' && Number.isFinite(accuracy) ? accuracy : 0,
  }
}

export function isGeolocationSupported() {
  return typeof navigator !== 'undefined' && Boolean(navigator.geolocation)
}

export function getCurrentPosition() {
  if (!isGeolocationSupported()) {
    return Promise.reject(
      new Error('Location is not supported in this browser.'),
    )
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location = toLocation(position?.coords)
        if (!location) {
          reject(new Error('Could not determine your location. Please try again.'))
          return
        }
        resolve(location)
      },
      (error) => {
        reject(geolocationError(error?.code))
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    )
  })
}

export async function sendDriverLocation({ lat, lng } = {}) {
  if (
    typeof lat !== 'number' ||
    typeof lng !== 'number' ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    throw new Error('Invalid location coordinates.')
  }
  return apiRequest('/api/drivers/location', {
    method: 'PATCH',
    body: { lat, lng },
  })
}

export function startDriverLocationTracking({
  onLocation,
  onError,
  minIntervalMs = 15000,
} = {}) {
  if (!isGeolocationSupported()) {
    onError?.(new Error('Location is not supported in this browser.'))
    return () => {}
  }

  const interval =
    typeof minIntervalMs === 'number' &&
    Number.isFinite(minIntervalMs) &&
    minIntervalMs >= 0
      ? minIntervalMs
      : 15000

  let stopped = false
  let inFlight = false
  let lastSentAt = 0
  let watchId = null

  const maybeSend = (location) => {
    if (stopped || inFlight) return
    const now = Date.now()
    if (lastSentAt !== 0 && now - lastSentAt < interval) return
    inFlight = true
    lastSentAt = now
    sendDriverLocation({ lat: location.lat, lng: location.lng })
      .catch((error) => {
        if (!stopped) onError?.(error)
      })
      .finally(() => {
        inFlight = false
      })
  }

  const handlePosition = (position) => {
    if (stopped) return
    const location = toLocation(position?.coords)
    if (!location) {
      onError?.(new Error('Invalid location coordinates.'))
      return
    }
    onLocation?.(location)
    maybeSend(location)
  }

  const handleError = (error) => {
    if (!stopped) onError?.(geolocationError(error?.code))
  }

  try {
    watchId = navigator.geolocation.watchPosition(
      handlePosition,
      handleError,
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 },
    )
  } catch (error) {
    onError?.(
      error instanceof Error
        ? error
        : new Error('Could not start location tracking.'),
    )
    return () => {}
  }

  return function stop() {
    if (stopped) return
    stopped = true
    if (
      watchId !== null &&
      watchId !== undefined &&
      typeof navigator?.geolocation?.clearWatch === 'function'
    ) {
      try {
        navigator.geolocation.clearWatch(watchId)
      } catch {
        // Ignore clearWatch failures during teardown.
      }
    }
    watchId = null
  }
}
