import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Ban,
  Car,
  Check,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  Flag,
  Info,
  ListChecks,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  Power,
  RefreshCw,
  Route,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import {
  acceptRide,
  cancelRide,
  getAvailableRides,
  getMyRides,
  updateRideStatus,
} from '@/services/rides-service'
import {
  isGeolocationSupported,
  startDriverLocationTracking,
} from '@/services/location-service'
import { connectDriverSocket } from '@/services/socket-service'
import {
  buildNavigationUrl,
  distanceLabel,
  firstNameFromName,
  formatNaira,
  formatRelativeTime,
  getRideDestination,
  getRidePickup,
  rideFare,
  rideSeatSummary,
  rideTypeLabel,
  shortRideId,
} from '@/lib/format'
import {
  canCancelRide,
  deriveDriverStats,
  findActiveRide,
  nextActionLabel,
  nextStatusFor,
} from '@/lib/driver-helpers'

const STEPS = [
  { key: 'accepted', label: 'Accepted' },
  { key: 'arrived', label: 'Arrived' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'completed', label: 'Completed' },
]

const ACTIVE_MESSAGES = {
  accepted: 'Head to the pickup point.',
  arrived: 'Rider notified — pick up and start when ready.',
  in_progress: 'Trip in progress — complete when the rider is dropped off.',
}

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

function RideRoute({ pickup, destination }) {
  return (
    <div className="ride-route">
      <div className="ride-route__row">
        <span className="ride-route__dot ride-route__dot--pickup" aria-hidden="true">
          <MapPin size={15} />
        </span>
        <div className="ride-route__text">
          <span className="ride-route__label">Pickup</span>
          <span className="ride-route__address">{pickup?.address || 'Pickup address unavailable'}</span>
        </div>
      </div>
      <div className="ride-route__line" aria-hidden="true" />
      <div className="ride-route__row">
        <span className="ride-route__dot ride-route__dot--drop" aria-hidden="true">
          <Flag size={15} />
        </span>
        <div className="ride-route__text">
          <span className="ride-route__label">Drop-off</span>
          <span className="ride-route__address">{destination?.address || 'Destination address unavailable'}</span>
        </div>
      </div>
    </div>
  )
}

function NavigateButton({ place, label }) {
  const url = buildNavigationUrl(place)
  if (!url) {
    return (
      <span
        className="btn btn--secondary btn--sm ride-route__nav is-disabled"
        aria-disabled="true"
        title={`No address or coordinates available for the ${label}`}
      >
        <Navigation size={15} aria-hidden="true" />
        <span>Navigate</span>
      </span>
    )
  }
  return (
    <a
      className="btn btn--secondary btn--sm ride-route__nav"
      href={url}
      target="_blank"
      rel="noreferrer"
      aria-label={`Navigate to ${label}`}
    >
      <Navigation size={15} aria-hidden="true" />
      <span>Navigate</span>
    </a>
  )
}

function ActiveRidePanel({
  ride,
  busy,
  error,
  confirmingCancel,
  onAdvance,
  onRequestCancel,
  onConfirmCancel,
  onKeepRide,
}) {
  const currentStep = STEPS.findIndex((step) => step.key === ride.status)
  const pickup = getRidePickup(ride)
  const destination = getRideDestination(ride)
  const isPool = ride.type === 'pool'
  const fare = rideFare(ride)
  const seats = rideSeatSummary(ride)

  return (
    <section className="active-ride card" aria-labelledby="active-ride-heading">
      <div className="active-ride__top">
        <div>
          <span className="active-ride__eyebrow">
            <span className="live-dot" aria-hidden="true" /> Active trip
          </span>
          <h2 id="active-ride-heading" className="active-ride__title">
            {ride.status === 'accepted' && 'Head to pickup'}
            {ride.status === 'arrived' && 'You have arrived'}
            {ride.status === 'in_progress' && 'Trip in progress'}
          </h2>
          <p className="active-ride__message">{ACTIVE_MESSAGES[ride.status] || 'Manage your active trip below.'}</p>
        </div>
        <div className="active-ride__meta">
          <span className="badge badge--type">{rideTypeLabel(ride)}</span>
          <span className="active-ride__id">{shortRideId(ride.rideId)}</span>
          <span className="active-ride__fare">{formatNaira(fare)}</span>
        </div>
      </div>

      <ol className="stepper" aria-label="Trip progress">
        {STEPS.map((step, index) => {
          const done = index < currentStep
          const current = index === currentStep
          return (
            <li
              key={step.key}
              className={`stepper__item${done ? ' is-done' : ''}${current ? ' is-current' : ''}`}
              aria-current={current ? 'step' : undefined}
            >
              <span className="stepper__marker" aria-hidden="true">
                {done ? <Check size={14} /> : index + 1}
              </span>
              <span className="stepper__label">{step.label}</span>
            </li>
          )
        })}
      </ol>

      {isPool && seats && (
        <div className="active-ride__note">
          <Users size={16} aria-hidden="true" />
          <span>{seats}</span>
        </div>
      )}

      <div className="active-ride__locations">
        <div className="location-box">
          <div className="location-box__head">
            <span className="location-box__icon location-box__icon--pickup" aria-hidden="true">
              <MapPin size={17} />
            </span>
            <span className="location-box__label">Pickup</span>
            <NavigateButton place={pickup} label="pickup" />
          </div>
          <p className="location-box__address">{pickup?.address || 'Pickup address unavailable'}</p>
        </div>
        <div className="location-box">
          <div className="location-box__head">
            <span className="location-box__icon location-box__icon--drop" aria-hidden="true">
              <Flag size={17} />
            </span>
            <span className="location-box__label">Destination</span>
            <NavigateButton place={destination} label="destination" />
          </div>
          <p className="location-box__address">{destination?.address || 'Destination address unavailable'}</p>
        </div>
      </div>

      {error && (
        <div className="alert alert--danger" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="active-ride__actions">
        <button
          type="button"
          className="btn btn--accent btn--lg active-ride__primary"
          onClick={onAdvance}
          disabled={busy !== ''}
        >
          {busy === 'status' ? (
            <Loader2 size={18} className="spin" aria-hidden="true" />
          ) : (
            <ArrowRight size={18} aria-hidden="true" />
          )}
          <span>{busy === 'status' ? 'Updating trip…' : nextActionLabel(ride.status)}</span>
        </button>

        {canCancelRide(ride.status) && !confirmingCancel && (
          <button type="button" className="btn btn--danger-ghost btn--lg" onClick={onRequestCancel} disabled={busy !== ''}>
            <Ban size={17} aria-hidden="true" />
            <span>Cancel ride</span>
          </button>
        )}

        {confirmingCancel && (
          <div className="confirm-inline" role="group" aria-label="Confirm ride cancellation">
            <span className="confirm-inline__text">Cancel this accepted ride?</span>
            <button
              type="button"
              className="btn btn--danger btn--md"
              onClick={onConfirmCancel}
              disabled={busy !== ''}
            >
              {busy === 'cancel' ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <Ban size={16} aria-hidden="true" />}
              <span>{busy === 'cancel' ? 'Cancelling…' : 'Confirm cancel'}</span>
            </button>
            <button type="button" className="btn btn--secondary btn--md" onClick={onKeepRide} disabled={busy !== ''}>
              Keep ride
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

function StatCard({ icon: Icon, label, value, hint, tone = 'default' }) {
  return (
    <div className={`stat-card stat-card--${tone}`}>
      <span className="stat-card__icon" aria-hidden="true">
        <Icon size={18} />
      </span>
      <div className="stat-card__body">
        <span className="stat-card__label">{label}</span>
        <span className="stat-card__value">{value}</span>
        {hint ? <span className="stat-card__hint">{hint}</span> : null}
      </div>
    </div>
  )
}

function RequestCard({ ride, disabled, accepting, onAccept }) {
  const pickup = getRidePickup(ride)
  const destination = getRideDestination(ride)
  const fare = rideFare(ride)
  const seats = rideSeatSummary(ride)
  const isPool = ride.type === 'pool'
  const rawDistance = ride.distance
  const distance = rawDistance === null || rawDistance === undefined ? NaN : Number(rawDistance)

  return (
    <article className="request-card">
      <div className="request-card__head">
        <div className="request-card__tags">
          <span className={`badge${isPool ? ' badge--pool' : ' badge--standard'}`}>{rideTypeLabel(ride)}</span>
          {isPool && seats ? (
            <span className="badge badge--muted">
              <Users size={13} aria-hidden="true" /> {seats}
            </span>
          ) : null}
        </div>
        <div className="request-card__meta">
          <span className="request-card__id">{shortRideId(ride.rideId)}</span>
          <span className="request-card__time">
            <Clock size={13} aria-hidden="true" /> {formatRelativeTime(ride.createdAt)}
          </span>
        </div>
      </div>

      <RideRoute pickup={pickup} destination={destination} />

      <div className="request-card__foot">
        <div className="request-card__facts">
          <span className="request-card__fare">{formatNaira(fare)}</span>
          {Number.isFinite(distance) && (
            <span className="request-card__distance">
              <LocateFixed size={14} aria-hidden="true" /> {distanceLabel(distance)} away
            </span>
          )}
        </div>
        <button
          type="button"
          className="btn btn--primary btn--md request-card__accept"
          onClick={() => onAccept(ride)}
          disabled={disabled || accepting}
        >
          {accepting ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <CheckCircle2 size={16} aria-hidden="true" />}
          <span>{accepting ? 'Accepting…' : 'Accept ride'}</span>
        </button>
      </div>
    </article>
  )
}

export default function DrivePage() {
  const { profile, token } = useAuth()
  const [rides, setRides] = useState([])
  const [myRides, setMyRides] = useState([])
  const [loadingRides, setLoadingRides] = useState(true)
  const [myRidesLoading, setMyRidesLoading] = useState(true)
  const [ridesError, setRidesError] = useState('')
  const [myRidesError, setMyRidesError] = useState('')
  const [online, setOnline] = useState(false)
  const [location, setLocation] = useState(null)
  const [locationStatus, setLocationStatus] = useState('Location sharing off')
  const [locationError, setLocationError] = useState('')
  const [socketStatus, setSocketStatus] = useState('disconnected')
  const [acceptingId, setAcceptingId] = useState('')
  const [acceptError, setAcceptError] = useState('')
  const [actionBusy, setActionBusy] = useState('')
  const [panelError, setPanelError] = useState('')
  const [confirmingCancel, setConfirmingCancel] = useState(false)
  const [toast, setToast] = useState(null)
  const toastTimerRef = useRef(null)
  const activeRideIdRef = useRef(null)

  const activeRide = useMemo(() => findActiveRide(myRides), [myRides])
  const stats = useMemo(() => {
    try {
      return deriveDriverStats(myRides)
    } catch {
      return emptyStats()
    }
  }, [myRides])

  useEffect(() => {
    activeRideIdRef.current = activeRide ? activeRide.rideId : null
  }, [activeRide])

  const showToast = useCallback((type, text) => {
    setToast({ type, text })
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => {
      setToast(null)
    }, 4500)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  const loadAvailable = useCallback(async () => {
    try {
      const list = await getAvailableRides()
      setRides(Array.isArray(list) ? list : [])
      setRidesError('')
      return true
    } catch (err) {
      setRidesError(errorText(err, 'Could not load ride requests.'))
      return false
    }
  }, [])

  const loadMyRides = useCallback(async () => {
    try {
      const list = await getMyRides()
      setMyRides(Array.isArray(list) ? list : [])
      setMyRidesError('')
      return true
    } catch (err) {
      setMyRidesError(errorText(err, 'Could not load your trips.'))
      return false
    }
  }, [])

  useEffect(() => {
    let active = true
    const loadInitial = async () => {
      try {
        const my = await getMyRides()
        if (!active) return
        setMyRides(Array.isArray(my) ? my : [])
        setMyRidesError('')
      } catch (err) {
        if (active) setMyRidesError(errorText(err, 'Could not load your trips.'))
      } finally {
        if (active) setMyRidesLoading(false)
      }
      try {
        const available = await getAvailableRides()
        if (!active) return
        setRides(Array.isArray(available) ? available : [])
        setRidesError('')
      } catch (err) {
        if (active) setRidesError(errorText(err, 'Could not load ride requests.'))
      } finally {
        if (active) setLoadingRides(false)
      }
    }
    loadInitial()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!online) return undefined
    let cancelled = false

    const handleLocation = (position) => {
      if (cancelled) return
      setLocation(position)
      setLocationError('')
      setLocationStatus('Location sharing on')
    }

    const handleLocationError = (err) => {
      if (cancelled) return
      const message = errorText(err, 'Location access failed. Enable location permissions to share your position.')
      setLocationError(message)
      if (/permission was denied/i.test(message)) {
        // Without location permission the driver cannot receive nearby requests, so go offline honestly.
        setLocation(null)
        setLocationStatus('Location sharing off')
        setSocketStatus('disconnected')
        setOnline(false)
        return
      }
      setLocationStatus('Location issue')
    }

    const stopTracking = startDriverLocationTracking({
      onLocation: handleLocation,
      onError: handleLocationError,
      minIntervalMs: 15000,
    })

    const socket = token
      ? connectDriverSocket(token, {
          onStatus: (status) => {
            if (cancelled) return
            setSocketStatus(status === 'connected' ? 'connected' : status === 'error' ? 'error' : 'disconnected')
          },
          onEvent: (eventName, payload) => {
            if (cancelled) return
            if (eventName === 'new_ride' || eventName === 'new_pool_ride') {
              loadAvailable()
            } else if (eventName === 'ride_cancelled') {
              const cancelledMine = payload?.rideId && payload.rideId === activeRideIdRef.current
              if (cancelledMine) {
                showToast('info', 'Your active trip was cancelled. You can accept a new request.')
              } else {
                showToast('info', 'A ride was cancelled. Requests have been refreshed.')
              }
              loadMyRides()
              loadAvailable()
            } else if (
              eventName === 'ride_accepted' ||
              eventName === 'ride_status_updated' ||
              eventName === 'ride_completed'
            ) {
              loadMyRides()
              loadAvailable()
            }
          },
        })
      : null

    const availableTimer = setInterval(() => {
      if (document.visibilityState === 'visible') loadAvailable()
    }, 15000)

    return () => {
      cancelled = true
      try {
        stopTracking()
      } catch {
        // Ignore tracker cleanup errors.
      }
      try {
        socket?.disconnect()
      } catch {
        // Ignore socket cleanup errors.
      }
      clearInterval(availableTimer)
    }
  }, [online, token, loadAvailable, loadMyRides, showToast])

  useEffect(() => {
    if (!online && !activeRide) return undefined
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') loadMyRides()
    }, 15000)
    return () => clearInterval(timer)
  }, [online, activeRide, loadMyRides])

  const handleToggleOnline = () => {
    if (online) {
      setOnline(false)
      setSocketStatus('disconnected')
      setLocationStatus(location ? 'Location sharing paused' : 'Location sharing off')
      setLocationError('')
      return
    }
    if (!isGeolocationSupported()) {
      setLocationError(
        'Location services are not available in this browser. Open the portal in a supported mobile browser with location enabled to go online.',
      )
      setLocationStatus('Location unavailable')
      return
    }
    setLocationError('')
    setLocationStatus('Starting location sharing…')
    setSocketStatus('disconnected')
    setOnline(true)
    loadAvailable()
    loadMyRides()
  }

  const handleRefresh = async () => {
    setLoadingRides(true)
    setAcceptError('')
    try {
      await loadAvailable()
    } finally {
      setLoadingRides(false)
    }
  }

  const handleAccept = async (ride) => {
    if (acceptingId || activeRide) return
    setAcceptingId(ride.rideId)
    setAcceptError('')
    try {
      await acceptRide(ride.rideId)
      showToast('success', 'Ride accepted — head to pickup')
      await Promise.all([loadMyRides(), loadAvailable()])
    } catch (err) {
      setAcceptError(errorText(err, 'Could not accept this ride. It may no longer be available.'))
    } finally {
      setAcceptingId('')
    }
  }

  const handleAdvance = async () => {
    if (!activeRide || actionBusy) return
    const next = nextStatusFor(activeRide.status)
    if (!next) return
    setActionBusy('status')
    setPanelError('')
    setConfirmingCancel(false)
    try {
      await updateRideStatus(activeRide.rideId, next)
      await loadMyRides()
      loadAvailable()
      if (next === 'arrived') {
        showToast('success', 'Marked as arrived — rider notified.')
      } else if (next === 'in_progress') {
        showToast('success', 'Trip started — drive safely.')
      } else if (next === 'completed') {
        showToast('success', 'Trip completed. Great job!')
      }
    } catch (err) {
      setPanelError(errorText(err, 'Could not update the trip status. Please try again.'))
    } finally {
      setActionBusy('')
    }
  }

  const handleConfirmCancel = async () => {
    if (!activeRide || actionBusy) return
    setActionBusy('cancel')
    setPanelError('')
    try {
      await cancelRide(activeRide.rideId)
      setConfirmingCancel(false)
      await Promise.all([loadMyRides(), loadAvailable()])
      showToast('success', 'Ride cancelled.')
    } catch (err) {
      setPanelError(errorText(err, 'Could not cancel the ride. Please try again.'))
    } finally {
      setActionBusy('')
    }
  }

  const socketHealthy = online && socketStatus === 'connected'
  const socketReconnecting = online && socketStatus !== 'connected'
  const displayRides = useMemo(() => {
    const activeId = activeRide?.rideId
    return rides.filter((ride) => ride?.rideId !== activeId)
  }, [rides, activeRide])

  const greetingName = firstNameFromName(profile?.name || 'Driver')
  const locationAccuracy =
    location && Number.isFinite(Number(location.accuracy)) ? ` (±${Math.round(Number(location.accuracy))}m)` : ''

  return (
    <div className="page drive-page">
      <section className="page-head">
        <div>
          <p className="page-eyebrow">Good to see you, {greetingName}</p>
          <h1 className="page-title">Drive</h1>
          <p className="page-subtitle">Go online to receive nearby requests and manage your active trips.</p>
        </div>
        <div className="drive-head__controls">
          <button
            type="button"
            className={`btn btn--lg online-toggle${online ? ' is-online' : ''}`}
            onClick={handleToggleOnline}
            aria-pressed={online}
          >
            {online ? <Wifi size={18} aria-hidden="true" /> : <Power size={18} aria-hidden="true" />}
            <span>{online ? 'Go offline' : 'Go online'}</span>
          </button>
        </div>
      </section>

      <section className="status-bar" aria-label="Connection and location status">
        <div className="status-chip">
          <span className={`status-dot${online ? ' status-dot--online' : ''}`} aria-hidden="true" />
          <span>{online ? 'Online' : 'Offline'}</span>
        </div>
        <div className="status-chip">
          <SignalIcon online={online} connected={socketHealthy} />
          <span>{socketHealthy ? 'Live updates active' : socketReconnecting ? 'Live updates reconnecting…' : 'Live updates off'}</span>
        </div>
        <div className="status-chip">
          <LocateFixed size={15} aria-hidden="true" />
          <span>
            {online && location && !locationError
              ? `Location sharing on${locationAccuracy}`
              : locationStatus}
          </span>
        </div>
        {activeRide && (
          <div className="status-chip status-chip--active">
            <Route size={15} aria-hidden="true" />
            <span>Active trip in progress</span>
          </div>
        )}
      </section>

      {(locationError || myRidesError) && (
        <div className="alert alert--warning" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <div className="alert__body">
            <span>{locationError || myRidesError}</span>
            {!locationError && myRidesError && (
              <button type="button" className="link-button" onClick={() => loadMyRides()}>
                Retry
              </button>
            )}
          </div>
        </div>
      )}

      {myRidesLoading ? (
        <div className="stats-grid" aria-hidden="true">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="stat-card skeleton skeleton--stat" />
          ))}
        </div>
      ) : (
        <section className="stats-grid" aria-label="Your driving summary">
          <StatCard
            icon={ListChecks}
            label="Today's trips"
            value={stats.todayCompleted}
            hint={stats.todayFare ? `${formatNaira(stats.todayFare)} completed today` : 'Completed today'}
            tone="brand"
          />
          <StatCard
            icon={CheckCircle2}
            label="Total completed"
            value={stats.completedTrips}
            hint={`${stats.totalTrips} trips on record`}
          />
          <StatCard
            icon={CircleDollarSign}
            label="Completed fares"
            value={formatNaira(stats.completedFare)}
            hint="Total value of completed trips"
          />
          <StatCard
            icon={online ? Wifi : WifiOff}
            label="Availability"
            value={online ? 'Online' : 'Offline'}
            hint={activeRide ? 'Active trip underway' : online ? 'Receiving requests' : 'Not receiving requests'}
            tone={online ? 'success' : 'muted'}
          />
        </section>
      )}

      {activeRide && (
        <ActiveRidePanel
          ride={activeRide}
          busy={actionBusy}
          error={panelError}
          confirmingCancel={confirmingCancel}
          onAdvance={handleAdvance}
          onRequestCancel={() => {
            setPanelError('')
            setConfirmingCancel(true)
          }}
          onConfirmCancel={handleConfirmCancel}
          onKeepRide={() => setConfirmingCancel(false)}
        />
      )}

      <section className="requests-section" aria-labelledby="requests-heading">
        <div className="section-head">
          <div>
            <div className="section-head__title-row">
              <h2 id="requests-heading" className="section-title">
                Ride requests
              </h2>
              <span className={`live-badge${online ? ' is-live' : ''}`}>
                <span className="live-dot" aria-hidden="true" />
                {online ? (socketHealthy ? 'Live' : 'Polling') : 'Offline'}
              </span>
            </div>
            <p className="section-subtitle">
              {online
                ? 'New requests appear automatically while you are online.'
                : 'Go online to start receiving ride requests.'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn--secondary btn--md"
            onClick={handleRefresh}
            disabled={loadingRides}
          >
            <RefreshCw size={16} className={loadingRides ? 'spin' : undefined} aria-hidden="true" />
            <span>{loadingRides ? 'Refreshing…' : 'Refresh'}</span>
          </button>
        </div>

        {activeRide && (
          <div className="notice notice--info" role="status">
            <Info size={17} aria-hidden="true" />
            <span>Complete your active trip to accept another ride.</span>
          </div>
        )}

        {acceptError && (
          <div className="alert alert--danger" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{acceptError}</span>
          </div>
        )}

        {!online ? (
          <div className="empty-state">
            <span className="empty-state__icon" aria-hidden="true">
              <WifiOff size={26} />
            </span>
            <h3 className="empty-state__title">You're offline</h3>
            <p className="empty-state__text">You're offline. Go online to start receiving requests.</p>
            <button type="button" className="btn btn--primary btn--md" onClick={handleToggleOnline}>
              <Power size={16} aria-hidden="true" />
              <span>Go online</span>
            </button>
          </div>
        ) : ridesError ? (
          <div className="empty-state empty-state--error" role="alert">
            <span className="empty-state__icon" aria-hidden="true">
              <AlertCircle size={26} />
            </span>
            <h3 className="empty-state__title">Could not load requests</h3>
            <p className="empty-state__text">{ridesError}</p>
            <button type="button" className="btn btn--primary btn--md" onClick={handleRefresh} disabled={loadingRides}>
              <RefreshCw size={16} className={loadingRides ? 'spin' : undefined} aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        ) : loadingRides && rides.length === 0 ? (
          <div className="requests-list" aria-label="Loading ride requests">
            {[0, 1, 2].map((item) => (
              <div key={item} className="request-card skeleton skeleton--card" aria-hidden="true" />
            ))}
          </div>
        ) : displayRides.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state__icon" aria-hidden="true">
              <Car size={26} />
            </span>
            <h3 className="empty-state__title">No requests right now</h3>
            <p className="empty-state__text">
              No ride requests right now. We'll refresh automatically as new requests arrive.
            </p>
          </div>
        ) : (
          <div className="requests-list">
            {displayRides.map((ride) => (
              <RequestCard
                key={ride.rideId}
                ride={ride}
                disabled={Boolean(activeRide) || Boolean(acceptingId)}
                accepting={acceptingId === ride.rideId}
                onAccept={handleAccept}
              />
            ))}
          </div>
        )}
      </section>

      {toast && (
        <div
          className={`toast toast--${toast.type}`}
          role={toast.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
        >
          {toast.type === 'success' ? (
            <CheckCircle2 size={18} aria-hidden="true" />
          ) : (
            <Info size={18} aria-hidden="true" />
          )}
          <span>{toast.text}</span>
          <button type="button" className="toast__close" onClick={() => setToast(null)} aria-label="Dismiss notification">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}

function SignalIcon({ online, connected }) {
  if (!online) return <WifiOff size={15} aria-hidden="true" />
  if (connected) return <Wifi size={15} aria-hidden="true" />
  return <RefreshCw size={15} className="spin-slow" aria-hidden="true" />
}
