import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Ban,
  Car,
  CheckCircle2,
  Clock,
  Flag,
  History,
  Loader2,
  MapPin,
  RefreshCw,
  Route,
  Users,
} from 'lucide-react'
import { getMyRides } from '@/services/rides-service'
import {
  formatDateTime,
  formatNaira,
  getRideDestination,
  getRidePickup,
  rideFare,
  rideSeatSummary,
  rideStatusLabel,
  rideStatusTone,
  rideTypeLabel,
  shortRideId,
} from '@/lib/format'
import {
  ACTIVE_RIDE_STATUSES,
  deriveDriverStats,
  findActiveRide,
  sortRidesNewest,
} from '@/lib/driver-helpers'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
]

function errorText(error, fallback) {
  if (error && typeof error.message === 'string' && error.message.trim()) return error.message
  return fallback
}

function emptyStats() {
  return {
    totalTrips: 0,
    completedTrips: 0,
    cancelledTrips: 0,
    activeTrips: 0,
    todayCompleted: 0,
    completedFare: 0,
    todayFare: 0,
  }
}

function matchesFilter(ride, filter) {
  if (filter === 'all') return true
  if (filter === 'active') return ACTIVE_RIDE_STATUSES.includes(ride.status)
  return ride.status === filter
}

function filterEmptyCopy(filter) {
  if (filter === 'active') return 'No active trips right now. Accept a ride from the Drive tab to get started.'
  if (filter === 'completed') return 'No completed trips yet. Finished trips will appear here.'
  if (filter === 'cancelled') return 'No cancelled trips. Cancelled rides will appear here.'
  return 'No trips yet. Accepted rides will appear here.'
}

function TripCard({ ride }) {
  const tone = rideStatusTone(ride.status)
  const seats = rideSeatSummary(ride)
  const isPool = ride.type === 'pool'
  const pickup = getRidePickup(ride)
  const destination = getRideDestination(ride)

  return (
    <article className="trip-card card">
      <div className="trip-card__head">
        <div className="trip-card__tags">
          <span className={`ride-status ride-status--${tone}`}>{rideStatusLabel(ride.status)}</span>
          <span className="badge badge--muted">{rideTypeLabel(ride)}</span>
          {isPool && seats ? (
            <span className="badge badge--muted">
              <Users size={13} aria-hidden="true" /> {seats}
            </span>
          ) : null}
        </div>
        <div className="trip-card__meta">
          <span className="trip-card__id">#{shortRideId(ride.rideId)}</span>
          <span className="trip-card__date">
            <Clock size={13} aria-hidden="true" /> {formatDateTime(ride.updatedAt || ride.createdAt)}
          </span>
        </div>
      </div>

      <div className="trip-card__body">
        <div className="trip-card__route">
          <div className="trip-card__place">
            <span className="trip-place-dot trip-place-dot--pickup" aria-hidden="true">
              <MapPin size={15} />
            </span>
            <div>
              <span className="trip-card__label">Pickup</span>
              <p className="trip-card__address">{pickup?.address || 'Pickup address unavailable'}</p>
            </div>
          </div>
          <div className="trip-card__place">
            <span className="trip-place-dot trip-place-dot--drop" aria-hidden="true">
              <Flag size={15} />
            </span>
            <div>
              <span className="trip-card__label">Drop-off</span>
              <p className="trip-card__address">{destination?.address || 'Destination address unavailable'}</p>
            </div>
          </div>
        </div>
        <div className="trip-card__fare">
          <span className="trip-card__fare-label">Fare</span>
          <span className="trip-card__fare-value">{formatNaira(rideFare(ride))}</span>
        </div>
      </div>
    </article>
  )
}

export default function TripsPage({ onNavigateDrive }) {
  const [rides, setRides] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')

  const loadRides = useCallback(async () => {
    try {
      const list = await getMyRides()
      setRides(Array.isArray(list) ? list : [])
      setError('')
    } catch (err) {
      setError(errorText(err, 'Could not load your trips. Please try again.'))
    }
  }, [])

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const list = await getMyRides()
        if (!active) return
        setRides(Array.isArray(list) ? list : [])
        setError('')
      } catch (err) {
        if (active) setError(errorText(err, 'Could not load your trips. Please try again.'))
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const handleRefresh = async () => {
    setLoading(true)
    await loadRides()
    setLoading(false)
  }

  const stats = useMemo(() => {
    try {
      return deriveDriverStats(rides)
    } catch {
      return emptyStats()
    }
  }, [rides])

  const activeRide = useMemo(
    () => {
      try {
        return findActiveRide(rides)
      } catch {
        return null
      }
    },
    [rides],
  )

  const sortedRides = useMemo(() => {
    try {
      return sortRidesNewest(rides)
    } catch {
      return [...rides]
    }
  }, [rides])

  const visibleRides = useMemo(
    () => sortedRides.filter((ride) => matchesFilter(ride, filter)),
    [sortedRides, filter],
  )

  const counts = useMemo(
    () => ({
      all: rides.length,
      active: rides.filter((ride) => matchesFilter(ride, 'active')).length,
      completed: rides.filter((ride) => ride.status === 'completed').length,
      cancelled: rides.filter((ride) => ride.status === 'cancelled').length,
    }),
    [rides],
  )

  return (
    <div className="page trips-page">
      <section className="page-head">
        <div>
          <p className="page-eyebrow">Trip history</p>
          <h1 className="page-title">Trips</h1>
          <p className="page-subtitle">Every trip you have accepted, completed, or cancelled.</p>
        </div>
        <button type="button" className="btn btn--secondary btn--md" onClick={handleRefresh} disabled={loading}>
          <RefreshCw size={16} className={loading && rides.length > 0 ? 'spin' : undefined} aria-hidden="true" />
          <span>{loading && rides.length > 0 ? 'Refreshing…' : 'Refresh'}</span>
        </button>
      </section>

      {activeRide && (
        <div className="active-banner" role="status">
          <span className="active-banner__icon" aria-hidden="true">
            <Route size={19} />
          </span>
          <div className="active-banner__text">
            <strong>You have an active trip</strong>
            <span>
              #{shortRideId(activeRide.rideId)} · {rideStatusLabel(activeRide.status)} — manage it from the Drive tab.
            </span>
          </div>
          <button type="button" className="btn btn--primary btn--sm" onClick={onNavigateDrive}>
            <span>Go to Drive</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      )}

      <section className="trips-summary" aria-label="Trip summary">
        <div className="mini-stat">
          <span className="mini-stat__icon mini-stat__icon--success" aria-hidden="true">
            <CheckCircle2 size={18} />
          </span>
          <div>
            <span className="mini-stat__value">{stats.completedTrips}</span>
            <span className="mini-stat__label">Completed trips</span>
          </div>
        </div>
        <div className="mini-stat">
          <span className="mini-stat__icon mini-stat__icon--brand" aria-hidden="true">
            <History size={18} />
          </span>
          <div>
            <span className="mini-stat__value">{formatNaira(stats.completedFare)}</span>
            <span className="mini-stat__label">Completed fares</span>
          </div>
        </div>
        <div className="mini-stat">
          <span className="mini-stat__icon mini-stat__icon--danger" aria-hidden="true">
            <Ban size={18} />
          </span>
          <div>
            <span className="mini-stat__value">{stats.cancelledTrips}</span>
            <span className="mini-stat__label">Cancelled trips</span>
          </div>
        </div>
      </section>

      <div className="filter-chips" role="group" aria-label="Filter trips">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`filter-chip${filter === item.id ? ' is-active' : ''}`}
            onClick={() => setFilter(item.id)}
            aria-pressed={filter === item.id}
          >
            {item.label}
            <span className="filter-chip__count">{counts[item.id]}</span>
          </button>
        ))}
      </div>

      {error && (
        <div className="alert alert--danger" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <div className="alert__body">
            <span>{error}</span>
            <button type="button" className="link-button" onClick={handleRefresh}>
              Retry
            </button>
          </div>
        </div>
      )}

      {loading && rides.length === 0 ? (
        <div className="trips-list" aria-label="Loading trips">
          {[0, 1, 2].map((item) => (
            <div key={item} className="card skeleton skeleton--trip" aria-hidden="true" />
          ))}
        </div>
      ) : visibleRides.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state__icon" aria-hidden="true">
            <Car size={26} />
          </span>
          <h2 className="empty-state__title">No trips to show</h2>
          <p className="empty-state__text">{filterEmptyCopy(filter)}</p>
          {filter !== 'all' && (
            <button type="button" className="btn btn--secondary btn--md" onClick={() => setFilter('all')}>
              Show all trips
            </button>
          )}
        </div>
      ) : (
        <div className="trips-list">
          {visibleRides.map((ride) => (
            <TripCard key={ride.rideId} ride={ride} />
          ))}
        </div>
      )}

      {loading && rides.length > 0 && (
        <p className="trips-footnote" role="status">
          <Loader2 size={14} className="spin" aria-hidden="true" /> Refreshing trips…
        </p>
      )}
    </div>
  )
}
