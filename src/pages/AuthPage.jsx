import { useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import BrandMark from '@/components/BrandMark'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const HERO_POINTS = [
  {
    icon: Clock,
    title: 'Go online when you want',
    text: 'You choose when to receive ride requests. No shift pressure, no penalties for going offline.',
  },
  {
    icon: MapPin,
    title: 'See nearby ride requests',
    text: 'Available pickups and drop-offs show up as they are posted, with clear fares and trip details.',
  },
  {
    icon: Users,
    title: 'Pool and standard rides',
    text: 'Accept single rides or pool requests and see the seat summary before you commit.',
  },
  {
    icon: ShieldCheck,
    title: 'Built for Lagos drivers',
    text: 'Clear trip stages, one-tap navigation, and a mobile-first dashboard made for the road.',
  },
]

export default function AuthPage() {
  const { signIn, signUp, error: contextError } = useAuth()
  const [mode, setMode] = useState('signin')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const isSignUp = mode === 'signup'

  const switchMode = (nextMode) => {
    if (submitting || nextMode === mode) return
    setMode(nextMode)
    setErrors({})
    setServerError('')
  }

  const updateField = (field) => (event) => {
    const { value } = event.target
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
    if (serverError) setServerError('')
  }

  const validate = () => {
    const nextErrors = {}
    if (isSignUp && !form.name.trim()) {
      nextErrors.name = 'Enter your full name as it should appear on your driver account.'
    }
    if (!form.email.trim()) {
      nextErrors.email = 'Enter your email address.'
    } else if (!EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address, like name@example.com.'
    }
    if (!form.password) {
      nextErrors.password = 'Enter your password.'
    } else if (isSignUp && form.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters long.'
    }
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return
    setServerError('')
    if (!validate()) return
    setSubmitting(true)
    try {
      const email = form.email.trim()
      if (isSignUp) {
        await signUp({ name: form.name.trim(), email, password: form.password })
      } else {
        await signIn({ email, password: form.password })
      }
    } catch (err) {
      setServerError((err && err.message) || 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-hero" aria-label="About driving with Haruu Ride">
        <div className="auth-hero__glow" aria-hidden="true" />
        <div className="auth-hero__top">
          <BrandMark size={42} tone="light" subtitle="Driver portal" />
        </div>
        <div className="auth-hero__body">
          <span className="auth-hero__eyebrow">driver.haruuride.com</span>
          <h1 className="auth-hero__title">Drive with Haruu Ride</h1>
          <p className="auth-hero__lead">
            Your driver dashboard for ride requests, active trips, and earnings visibility across Lagos.
          </p>
          <ul className="auth-hero__points">
            {HERO_POINTS.map((point) => {
              const Icon = point.icon
              return (
                <li key={point.title} className="auth-hero__point">
                  <span className="auth-hero__point-icon" aria-hidden="true">
                    <Icon size={19} />
                  </span>
                  <span>
                    <strong>{point.title}</strong>
                    <span className="auth-hero__point-text">{point.text}</span>
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
        <div className="auth-hero__footer">
          <div className="auth-hero__links">
            <a href="https://haruuride.com" target="_blank" rel="noreferrer">
              haruuride.com
            </a>
            <a href="https://affiliate.haruuride.com" target="_blank" rel="noreferrer">
              Affiliate programme
            </a>
          </div>
          <p className="auth-hero__note">Support: support@haruuride.ng · 0700 427 8843</p>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-panel__mobile-brand">
          <BrandMark size={36} />
          <span className="pill pill--brand">Driver</span>
        </div>

        <div className="auth-card">
          <div className="auth-card__header">
            <h2 className="auth-card__title">{isSignUp ? 'Create your driver account' : 'Welcome back'}</h2>
            <p className="auth-card__subtitle">
              {isSignUp
                ? 'Set up your driver login. You will add your phone number and service address next.'
                : 'Sign in to see ride requests and manage your trips.'}
            </p>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Account access">
            <button
              type="button"
              role="tab"
              aria-selected={!isSignUp}
              className={`auth-tabs__tab${!isSignUp ? ' is-active' : ''}`}
              onClick={() => switchMode('signin')}
              disabled={submitting}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isSignUp}
              className={`auth-tabs__tab${isSignUp ? ' is-active' : ''}`}
              onClick={() => switchMode('signup')}
              disabled={submitting}
            >
              Create driver account
            </button>
          </div>

          {(serverError || contextError) && (
            <div className="alert alert--danger" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{serverError || contextError}</span>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            {isSignUp && (
              <div className="field">
                <label className="field__label" htmlFor="auth-name">
                  Full name
                </label>
                <input
                  id="auth-name"
                  className={`field__input${errors.name ? ' has-error' : ''}`}
                  type="text"
                  name="name"
                  autoComplete="name"
                  placeholder="e.g. Adewale Johnson"
                  value={form.name}
                  onChange={updateField('name')}
                  aria-invalid={errors.name ? 'true' : undefined}
                  aria-describedby={errors.name ? 'auth-name-error' : undefined}
                  disabled={submitting}
                />
                {errors.name && (
                  <p className="field__error" id="auth-name-error">
                    {errors.name}
                  </p>
                )}
              </div>
            )}

            <div className="field">
              <label className="field__label" htmlFor="auth-email">
                Email address
              </label>
              <input
                id="auth-email"
                className={`field__input${errors.email ? ' has-error' : ''}`}
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={updateField('email')}
                aria-invalid={errors.email ? 'true' : undefined}
                aria-describedby={errors.email ? 'auth-email-error' : undefined}
                disabled={submitting}
              />
              {errors.email && (
                <p className="field__error" id="auth-email-error">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="field">
              <label className="field__label" htmlFor="auth-password">
                Password
              </label>
              <div className="field__password">
                <input
                  id="auth-password"
                  className={`field__input${errors.password ? ' has-error' : ''}`}
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  placeholder={isSignUp ? 'At least 6 characters' : 'Enter your password'}
                  value={form.password}
                  onChange={updateField('password')}
                  aria-invalid={errors.password ? 'true' : undefined}
                  aria-describedby={errors.password ? 'auth-password-error' : undefined}
                  disabled={submitting}
                />
                <button
                  type="button"
                  className="field__password-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  disabled={submitting}
                >
                  {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
              {errors.password && (
                <p className="field__error" id="auth-password-error">
                  {errors.password}
                </p>
              )}
              {isSignUp && !errors.password && (
                <p className="field__hint">
                  <Check size={14} aria-hidden="true" /> Use at least 6 characters.
                </p>
              )}
            </div>

            <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={18} className="spin" aria-hidden="true" />
                  <span>{isSignUp ? 'Creating account…' : 'Signing in…'}</span>
                </>
              ) : (
                <>
                  <span>{isSignUp ? 'Create driver account' : 'Sign in'}</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <p className="auth-card__switch">
            {isSignUp ? 'Already have a driver account?' : 'New to Haruu Ride driving?'}{' '}
            <button
              type="button"
              className="link-button"
              onClick={() => switchMode(isSignUp ? 'signin' : 'signup')}
              disabled={submitting}
            >
              {isSignUp ? 'Sign in instead' : 'Create driver account'}
            </button>
          </p>

          <p className="auth-card__footnote">
            Driver accounts only. Rider accounts use the Haruu Ride app.
          </p>
          <p className="auth-card__legal">
            By continuing you agree to the{' '}
            <a href="https://haruuride.com" target="_blank" rel="noreferrer">
              Haruu Ride terms
            </a>{' '}
            and{' '}
            <a href="https://haruuride.com" target="_blank" rel="noreferrer">
              privacy policy
            </a>
            .
          </p>
        </div>
      </section>
    </div>
  )
}
