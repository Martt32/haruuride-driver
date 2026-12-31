const EMPTY_DATE = '—'

const RIDE_STATUS_LABELS = {
  requested: 'Requested',
  accepted: 'Accepted',
  arrived: 'Arrived',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

const RIDE_STATUS_TONES = {
  requested: 'info',
  accepted: 'warning',
  arrived: 'warning',
  in_progress: 'info',
  completed: 'success',
  cancelled: 'danger',
}

function normalizeStatus(status) {
  return typeof status === 'string' ? status.trim().toLowerCase() : ''
}

function toFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function readCoordinatePair(point) {
  if (!point || typeof point !== 'object') return null
  const lat = point.lat !== undefined ? point.lat : point.latitude
  const lng = point.lng !== undefined ? point.lng : point.longitude
  const numericLat = toFiniteNumber(lat)
  const numericLng = toFiniteNumber(lng)
  if (numericLat === null || numericLng === null) return null
  if (numericLat < -90 || numericLat > 90) return null
  if (numericLng < -180 || numericLng > 180) return null
  return { lat: numericLat, lng: numericLng }
}

function asPlace(value) {
  return value && typeof value === 'object' ? value : null
}

export function formatNaira(amount) {
  const numeric = Number(amount)
  if (!Number.isFinite(numeric)) return '₦0'
  const rounded = Math.round(numeric)
  const sign = rounded < 0 ? '-' : ''
  return `${sign}₦${Math.abs(rounded).toLocaleString('en-US')}`
}

export function toMillis(value) {
  if (value === null || value === undefined) return 0

  if (value instanceof Date) {
    const time = value.getTime()
    return Number.isFinite(time) ? time : 0
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0
  }

  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return 0
    const numeric = Number(trimmed)
    if (Number.isFinite(numeric)) return numeric
    const parsed = Date.parse(trimmed)
    return Number.isFinite(parsed) ? parsed : 0
  }

  if (typeof value === 'object') {
    const rawSeconds =
      value._seconds !== undefined ? value._seconds : value.seconds
    const seconds = typeof rawSeconds === 'string' ? Number(rawSeconds) : rawSeconds
    if (typeof seconds === 'number' && Number.isFinite(seconds)) {
      const rawNanos =
        value._nanoseconds !== undefined ? value._nanoseconds : value.nanoseconds
      const nanos = typeof rawNanos === 'number' && Number.isFinite(rawNanos) ? rawNanos : 0
      return seconds * 1000 + Math.trunc(nanos / 1e6)
    }
  }

  return 0
}

function formatIntl(date, options, fallback) {
  try {
    return new Intl.DateTimeFormat('en-NG', options).format(date)
  } catch {
    return fallback(date)
  }
}

export function formatDate(value) {
  const ms = toMillis(value)
  if (!ms) return EMPTY_DATE
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) return EMPTY_DATE
  return formatIntl(
    date,
    { day: 'numeric', month: 'short', year: 'numeric' },
    (d) => d.toISOString().slice(0, 10),
  )
}

export function formatDateTime(value) {
  const ms = toMillis(value)
  if (!ms) return EMPTY_DATE
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) return EMPTY_DATE
  return formatIntl(
    date,
    {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    },
    (d) => d.toISOString(),
  )
}

export function formatRelativeTime(value, now = Date.now()) {
  const ms = toMillis(value)
  if (!ms) return EMPTY_DATE
  const nowMs = toMillis(now)
  const current = nowMs || Date.now()
  const diff = current - ms
  if (diff < 45000) return 'Just now'
  const minutes = Math.floor(diff / 60000)
  if (diff < 3600000) return `${minutes}m ago`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
  if (diff < 7 * 86400000) return `${Math.floor(diff / 86400000)}d ago`
  return formatDate(value)
}

export function rideStatusLabel(status) {
  const key = normalizeStatus(status)
  return RIDE_STATUS_LABELS[key] || 'Unknown'
}

export function rideStatusTone(status) {
  const key = normalizeStatus(status)
  return RIDE_STATUS_TONES[key] || 'neutral'
}

export function shortRideId(rideId) {
  if (typeof rideId !== 'string' && typeof rideId !== 'number') return EMPTY_DATE
  const text = String(rideId).trim()
  if (!text) return EMPTY_DATE
  return `#${text.slice(-6).toUpperCase()}`
}

export function getRidePickup(ride) {
  if (!ride || typeof ride !== 'object') return null
  const isPool = normalizeStatus(ride.type) === 'pool'
  if (isPool && Array.isArray(ride.riders) && ride.riders.length > 0) {
    return asPlace(ride.riders[0]?.pickup)
  }
  return asPlace(ride.pickup)
}

export function getRideDestination(ride) {
  if (!ride || typeof ride !== 'object') return null
  const isPool = normalizeStatus(ride.type) === 'pool'
  if (isPool && Array.isArray(ride.riders) && ride.riders.length > 0) {
    return asPlace(ride.riders[ride.riders.length - 1]?.destination)
  }
  return asPlace(ride.destination)
}

export function haversineKm(a, b) {
  const first = readCoordinatePair(a)
  const second = readCoordinatePair(b)
  if (!first || !second) return 0
  const toRad = (degrees) => (degrees * Math.PI) / 180
  const dLat = toRad(second.lat - first.lat)
  const dLng = toRad(second.lng - first.lng)
  const lat1 = toRad(first.lat)
  const lat2 = toRad(second.lat)
  const sinLat = Math.sin(dLat / 2)
  const sinLng = Math.sin(dLng / 2)
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng
  const clamped = Math.min(1, Math.max(0, h))
  return 2 * 6371 * Math.asin(Math.sqrt(clamped))
}

export function distanceLabel(km) {
  const numeric = Number(km)
  if (!Number.isFinite(numeric) || numeric <= 0) return EMPTY_DATE
  if (numeric < 1) return `${Math.round(numeric * 1000)} m`
  if (numeric < 10) return `${numeric.toFixed(1)} km`
  return `${Math.round(numeric)} km`
}

export function buildNavigationUrl(place) {
  if (!place || typeof place !== 'object') return ''
  const coords = readCoordinatePair(place)
  if (coords) {
    return `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}`
  }
  const address = typeof place.address === 'string' ? place.address.trim() : ''
  if (address) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
  }
  return ''
}

export function initialsFromName(name) {
  const text = typeof name === 'string' ? name.trim() : ''
  if (!text) return 'HR'
  const words = text.split(/\s+/).filter(Boolean)
  if (words.length === 0) return 'HR'
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()
}

export function firstNameFromName(name) {
  const text = typeof name === 'string' ? name.trim() : ''
  if (!text) return 'Driver'
  const [first] = text.split(/\s+/)
  return first || 'Driver'
}

export function rideTypeLabel(ride) {
  return normalizeStatus(ride?.type) === 'pool' ? 'Haruu Pool' : 'Standard'
}

export function rideFare(ride) {
  const value = Number(ride?.fare)
  return Number.isFinite(value) ? value : 0
}

export function rideSeatSummary(ride) {
  if (normalizeStatus(ride?.type) === 'pool') {
    const available = ride?.availableSeats ?? 0
    const max = ride?.maxSeats ?? 3
    return `${available} of ${max} seats open`
  }
  return 'Private ride'
}
