import { useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Info,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { validateProfileInput } from '@/lib/driver-helpers'
import { initialsFromName } from '@/lib/format'

function errorText(error, fallback) {
  if (error && typeof error.message === 'string' && error.message.trim()) return error.message
  return fallback
}

function ProfileAvatar({ profile, size = 76 }) {
  const [broken, setBroken] = useState(false)
  const image = profile?.profileImage
  if (image && !broken) {
    return (
      <img
        className="profile-avatar"
        style={{ width: size, height: size }}
        src={image}
        alt={`${profile?.name || 'Driver'} profile photo`}
        onError={() => setBroken(true)}
      />
    )
  }
  return (
    <span className="profile-avatar profile-avatar--initials" style={{ width: size, height: size }} aria-hidden="true">
      {initialsFromName(profile?.name || profile?.email || 'Driver')}
    </span>
  )
}

export default function ProfilePage() {
  const { profile, updateProfile, signOut } = useAuth()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', address: '', bio: '', profileImage: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [savedMessage, setSavedMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const startEditing = () => {
    setForm({
      name: profile?.name || '',
      phone: profile?.phone || '',
      address: profile?.address || '',
      bio: profile?.bio || '',
      profileImage: profile?.profileImage || '',
    })
    setErrors({})
    setFormError('')
    setSavedMessage('')
    setEditing(true)
  }

  const cancelEditing = () => {
    setEditing(false)
    setErrors({})
    setFormError('')
  }

  const updateField = (field) => (event) => {
    const { value } = event.target
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
    if (formError) setFormError('')
    if (savedMessage) setSavedMessage('')
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (saving) return
    setFormError('')
    setSavedMessage('')

    const nextErrors = {}
    const name = form.name.trim()
    const phone = form.phone.trim()
    const address = form.address.trim()
    const bio = form.bio.trim()
    const profileImage = form.profileImage.trim()

    if (!name) nextErrors.name = 'Enter the name you want shown on your driver account.'
    if (!phone) nextErrors.phone = 'Enter your phone number.'
    if (!address) nextErrors.address = 'Enter your service address in Lagos.'

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const validationMessage = validateProfileInput({ phone, address })
    if (validationMessage) {
      if (/phone/i.test(validationMessage)) {
        setErrors({ phone: validationMessage })
        return
      }
      if (/address/i.test(validationMessage)) {
        setErrors({ address: validationMessage })
        return
      }
      setFormError(validationMessage)
      return
    }

    const patch = {}
    if (name !== (profile?.name || '')) patch.name = name
    if (phone !== (profile?.phone || '')) patch.phone = phone
    if (address !== (profile?.address || '')) patch.address = address
    if (bio !== (profile?.bio || '')) patch.bio = bio
    if (profileImage !== (profile?.profileImage || '')) patch.profileImage = profileImage

    if (Object.keys(patch).length === 0) {
      setSavedMessage('No changes to save.')
      setEditing(false)
      return
    }

    setSaving(true)
    try {
      await updateProfile(patch)
      setEditing(false)
      setSavedMessage('Profile updated successfully.')
    } catch (err) {
      setFormError(errorText(err, 'Could not update your profile. Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  const handleSignOut = async () => {
    if (signingOut) return
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
    }
  }

  const complete = Boolean(profile?.isProfileComplete)

  return (
    <div className="page profile-page">
      <section className="page-head">
        <div>
          <p className="page-eyebrow">Account</p>
          <h1 className="page-title">Profile</h1>
          <p className="page-subtitle">Keep your driver contact details and service area up to date.</p>
        </div>
      </section>

      <section className="profile-header card">
        <div className="profile-header__identity">
          <ProfileAvatar profile={profile} />
          <div className="profile-header__text">
            <div className="profile-header__name-row">
              <h2 className="profile-header__name">{profile?.name || 'Driver'}</h2>
              <span className="pill pill--brand">Driver</span>
              <span className={`badge${complete ? ' badge--success' : ' badge--warning'}`}>
                {complete ? (
                  <>
                    <CheckCircle2 size={13} aria-hidden="true" /> Profile complete
                  </>
                ) : (
                  'Profile incomplete'
                )}
              </span>
            </div>
            <p className="profile-header__email">
              <Mail size={15} aria-hidden="true" /> {profile?.email || 'No email on file'}
            </p>
          </div>
        </div>
        <div className="profile-header__actions">
          {!editing && (
            <button type="button" className="btn btn--primary btn--md" onClick={startEditing}>
              <User size={16} aria-hidden="true" />
              <span>Edit profile</span>
            </button>
          )}
        </div>
      </section>

      {savedMessage && (
        <div className="alert alert--success" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{savedMessage}</span>
        </div>
      )}

      {editing ? (
        <section className="card profile-section" aria-labelledby="edit-profile-heading">
          <div className="card__header">
            <h2 id="edit-profile-heading" className="card__title">
              Edit profile
            </h2>
            <p className="card__subtitle">Phone number and service address are required. Bio and photo are optional.</p>
          </div>

          {formError && (
            <div className="alert alert--danger" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSave} noValidate>
            <div className="form-grid">
              <div className="field">
                <label className="field__label" htmlFor="edit-name">
                  Full name
                </label>
                <input
                  id="edit-name"
                  className={`field__input${errors.name ? ' has-error' : ''}`}
                  type="text"
                  name="name"
                  autoComplete="name"
                  value={form.name}
                  onChange={updateField('name')}
                  aria-invalid={errors.name ? 'true' : undefined}
                  aria-describedby={errors.name ? 'edit-name-error' : undefined}
                  disabled={saving}
                />
                {errors.name && (
                  <p className="field__error" id="edit-name-error">
                    {errors.name}
                  </p>
                )}
              </div>

              <div className="field">
                <label className="field__label" htmlFor="edit-email">
                  Email address <span className="field__optional">Read only</span>
                </label>
                <input
                  id="edit-email"
                  className="field__input"
                  type="email"
                  value={profile?.email || ''}
                  readOnly
                  disabled
                />
              </div>

              <div className="field">
                <label className="field__label" htmlFor="edit-phone">
                  Phone number
                </label>
                <input
                  id="edit-phone"
                  className={`field__input${errors.phone ? ' has-error' : ''}`}
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  inputMode="tel"
                  placeholder="0803 123 4567"
                  value={form.phone}
                  onChange={updateField('phone')}
                  aria-invalid={errors.phone ? 'true' : undefined}
                  aria-describedby={errors.phone ? 'edit-phone-error' : undefined}
                  disabled={saving}
                />
                {errors.phone && (
                  <p className="field__error" id="edit-phone-error">
                    {errors.phone}
                  </p>
                )}
              </div>

              <div className="field">
                <label className="field__label" htmlFor="edit-address">
                  Service address in Lagos
                </label>
                <input
                  id="edit-address"
                  className={`field__input${errors.address ? ' has-error' : ''}`}
                  type="text"
                  name="address"
                  autoComplete="street-address"
                  placeholder="Street, area, Lagos"
                  value={form.address}
                  onChange={updateField('address')}
                  aria-invalid={errors.address ? 'true' : undefined}
                  aria-describedby={errors.address ? 'edit-address-error' : undefined}
                  disabled={saving}
                />
                {errors.address && (
                  <p className="field__error" id="edit-address-error">
                    {errors.address}
                  </p>
                )}
              </div>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="edit-bio">
                Short bio <span className="field__optional">Optional</span>
              </label>
              <textarea
                id="edit-bio"
                className="field__input field__textarea"
                name="bio"
                rows={3}
                placeholder="Tell riders a little about your driving experience or preferred areas."
                value={form.bio}
                onChange={updateField('bio')}
                disabled={saving}
              />
            </div>

            <div className="field">
              <label className="field__label" htmlFor="edit-photo">
                Profile photo URL <span className="field__optional">Optional</span>
              </label>
              <input
                id="edit-photo"
                className="field__input"
                type="url"
                name="profileImage"
                autoComplete="photo"
                placeholder="https://example.com/your-photo.jpg"
                value={form.profileImage}
                onChange={updateField('profileImage')}
                disabled={saving}
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn--primary btn--md" disabled={saving}>
                {saving ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
                <span>{saving ? 'Saving…' : 'Save changes'}</span>
              </button>
              <button type="button" className="btn btn--secondary btn--md" onClick={cancelEditing} disabled={saving}>
                <X size={16} aria-hidden="true" />
                <span>Cancel</span>
              </button>
            </div>
          </form>
        </section>
      ) : (
        <section className="card profile-section" aria-labelledby="contact-details-heading">
          <div className="card__header">
            <h2 id="contact-details-heading" className="card__title">
              Driver details
            </h2>
            <p className="card__subtitle">Your contact and service-area information for Haruu Ride operations.</p>
          </div>
          <dl className="detail-list">
            <div className="detail-row">
              <dt className="detail-row__term">
                <Phone size={16} aria-hidden="true" /> Phone number
              </dt>
              <dd className="detail-row__value">{profile?.phone || 'Not added yet'}</dd>
            </div>
            <div className="detail-row">
              <dt className="detail-row__term">
                <MapPin size={16} aria-hidden="true" /> Service address
              </dt>
              <dd className="detail-row__value">{profile?.address || 'Not added yet'}</dd>
            </div>
            <div className="detail-row">
              <dt className="detail-row__term">
                <Info size={16} aria-hidden="true" /> Bio
              </dt>
              <dd className="detail-row__value">{profile?.bio || 'No bio added yet.'}</dd>
            </div>
            <div className="detail-row">
              <dt className="detail-row__term">
                <Mail size={16} aria-hidden="true" /> Account email
              </dt>
              <dd className="detail-row__value">{profile?.email || 'No email on file'}</dd>
            </div>
          </dl>
        </section>
      )}

      <div className="profile-grid">
        <section className="card profile-help" aria-labelledby="help-heading">
          <div className="card__header">
            <h2 id="help-heading" className="card__title">
              Help and Haruu Ride links
            </h2>
            <p className="card__subtitle">Reach the team or explore more from Haruu Ride.</p>
          </div>
          <ul className="help-list">
            <li>
              <span className="help-list__icon" aria-hidden="true">
                <Mail size={17} />
              </span>
              <div>
                <span className="help-list__label">Support email</span>
                <a className="help-list__link" href="mailto:support@haruuride.ng">
                  support@haruuride.ng
                </a>
              </div>
            </li>
            <li>
              <span className="help-list__icon" aria-hidden="true">
                <Phone size={17} />
              </span>
              <div>
                <span className="help-list__label">Support phone</span>
                <a className="help-list__link" href="tel:+2347004278843">
                  0700 427 8843
                </a>
              </div>
            </li>
            <li>
              <span className="help-list__icon" aria-hidden="true">
                <ShieldCheck size={17} />
              </span>
              <div>
                <span className="help-list__label">Haruu Ride</span>
                <a className="help-list__link" href="https://haruuride.com" target="_blank" rel="noreferrer">
                  haruuride.com <ArrowRight size={13} aria-hidden="true" />
                </a>
              </div>
            </li>
            <li>
              <span className="help-list__icon" aria-hidden="true">
                <User size={17} />
              </span>
              <div>
                <span className="help-list__label">Affiliate programme</span>
                <a className="help-list__link" href="https://affiliate.haruuride.com" target="_blank" rel="noreferrer">
                  affiliate.haruuride.com <ArrowRight size={13} aria-hidden="true" />
                </a>
              </div>
            </li>
          </ul>
        </section>

        <section className="card profile-account" aria-labelledby="account-heading">
          <div className="card__header">
            <h2 id="account-heading" className="card__title">
              Account
            </h2>
            <p className="card__subtitle">Signed in as {profile?.email || 'your driver account'}.</p>
          </div>
          <p className="profile-account__note">
            Use sign out when you finish driving on a shared device. You will need your email and password to sign
            back in.
          </p>
          <button type="button" className="btn btn--danger-ghost btn--md" onClick={handleSignOut} disabled={signingOut}>
            {signingOut ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <LogOut size={16} aria-hidden="true" />}
            <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
          </button>
        </section>
      </div>
    </div>
  )
}
