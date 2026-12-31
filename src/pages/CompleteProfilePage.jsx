import { useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  LogOut,
  MapPin,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { validateProfileInput } from '@/lib/driver-helpers'
import BrandMark from '@/components/BrandMark'

export default function CompleteProfilePage() {
  const { profile, completeProfile, signOut, error: contextError } = useAuth()
  const [form, setForm] = useState({
    phone: profile?.phone || '',
    address: profile?.address || '',
    bio: profile?.bio || '',
    profileImage: profile?.profileImage || '',
  })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const updateField = (field) => (event) => {
    const { value } = event.target
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
    if (formError) setFormError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return
    setFormError('')
    const nextErrors = {}
    if (!form.phone.trim()) {
      nextErrors.phone = 'Enter a phone number riders or support can reach you on.'
    }
    if (!form.address.trim()) {
      nextErrors.address = 'Enter your service address in Lagos.'
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }
    const validationMessage = validateProfileInput({ phone: form.phone.trim(), address: form.address.trim() })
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
    setSubmitting(true)
    try {
      await completeProfile({
        phone: form.phone.trim(),
        address: form.address.trim(),
        bio: form.bio.trim(),
        profileImage: form.profileImage.trim(),
      })
    } catch (err) {
      setFormError((err && err.message) || 'Could not save your profile. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="onboarding-page">
      <header className="onboarding-topbar">
        <BrandMark size={36} />
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => signOut()}>
          <LogOut size={16} aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </header>

      <main className="onboarding-main">
        <section className="onboarding-intro">
          <span className="pill pill--brand">
            <ShieldCheck size={14} aria-hidden="true" /> Almost there
          </span>
          <h1 className="onboarding-title">
            Welcome{profile?.name ? `, ${profile.name.split(' ')[0]}` : ''}! Finish setting up your driver profile.
          </h1>
          <p className="onboarding-lead">
            Add your phone number and service address before you go online. Riders and dispatch need a way to
            reach you, and your service area helps us understand where you drive.
          </p>
          <ul className="onboarding-points">
            <li>
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>Phone number and service address are required to go online.</span>
            </li>
            <li>
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>Your bio and photo are optional and can be edited later from your Profile tab.</span>
            </li>
            <li>
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>We never show your personal contact details to riders in the driver portal.</span>
            </li>
          </ul>
        </section>

        <section className="card onboarding-card" aria-labelledby="complete-profile-heading">
          <div className="card__header">
            <h2 id="complete-profile-heading" className="card__title">
              Driver details
            </h2>
            <p className="card__subtitle">Fields marked required must be filled before you can receive requests.</p>
          </div>

          {(formError || contextError) && (
            <div className="alert alert--danger" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{formError || contextError}</span>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label className="field__label" htmlFor="profile-phone">
                Phone number <span className="field__required">Required</span>
              </label>
              <div className="field__with-icon">
                <Phone size={17} aria-hidden="true" />
                <input
                  id="profile-phone"
                  className={`field__input${errors.phone ? ' has-error' : ''}`}
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  inputMode="tel"
                  placeholder="0803 123 4567 or +234 803 123 4567"
                  value={form.phone}
                  onChange={updateField('phone')}
                  aria-invalid={errors.phone ? 'true' : undefined}
                  aria-describedby={errors.phone ? 'profile-phone-error' : undefined}
                  disabled={submitting}
                />
              </div>
              {errors.phone && (
                <p className="field__error" id="profile-phone-error">
                  {errors.phone}
                </p>
              )}
            </div>

            <div className="field">
              <label className="field__label" htmlFor="profile-address">
                Service address in Lagos <span className="field__required">Required</span>
              </label>
              <div className="field__with-icon">
                <MapPin size={17} aria-hidden="true" />
                <input
                  id="profile-address"
                  className={`field__input${errors.address ? ' has-error' : ''}`}
                  type="text"
                  name="address"
                  autoComplete="street-address"
                  placeholder="e.g. 14 Adeola Odeku Street, Victoria Island, Lagos"
                  value={form.address}
                  onChange={updateField('address')}
                  aria-invalid={errors.address ? 'true' : undefined}
                  aria-describedby={errors.address ? 'profile-address-error' : undefined}
                  disabled={submitting}
                />
              </div>
              {errors.address && (
                <p className="field__error" id="profile-address-error">
                  {errors.address}
                </p>
              )}
              <p className="field__hint">Use the area where you usually start and end your driving day.</p>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="profile-bio">
                Short bio <span className="field__optional">Optional</span>
              </label>
              <textarea
                id="profile-bio"
                className="field__input field__textarea"
                name="bio"
                rows={3}
                placeholder="Tell riders a little about your driving experience or preferred areas."
                value={form.bio}
                onChange={updateField('bio')}
                disabled={submitting}
              />
            </div>

            <div className="field">
              <label className="field__label" htmlFor="profile-image">
                Profile photo URL <span className="field__optional">Optional</span>
              </label>
              <div className="field__with-icon">
                <User size={17} aria-hidden="true" />
                <input
                  id="profile-image"
                  className="field__input"
                  type="url"
                  name="profileImage"
                  autoComplete="photo"
                  placeholder="https://example.com/your-photo.jpg"
                  value={form.profileImage}
                  onChange={updateField('profileImage')}
                  disabled={submitting}
                />
              </div>
              <p className="field__hint">Paste a public link to a clear photo of yourself.</p>
            </div>

            <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={18} className="spin" aria-hidden="true" />
                  <span>Saving profile…</span>
                </>
              ) : (
                <>
                  <span>Save and continue to dashboard</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <p className="onboarding-card__note">You can update these details any time from the Profile tab.</p>
        </section>
      </main>
    </div>
  )
}
