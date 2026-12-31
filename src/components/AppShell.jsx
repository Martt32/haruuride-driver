import { useState } from 'react'
import { Car, History, LogOut, User } from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { initialsFromName } from '@/lib/format'
import BrandMark from '@/components/BrandMark'

const NAV_ITEMS = [
  { id: 'drive', label: 'Drive', icon: Car },
  { id: 'trips', label: 'Trips', icon: History },
  { id: 'profile', label: 'Profile', icon: User },
]

function DriverAvatar({ profile, size = 36 }) {
  const [broken, setBroken] = useState(false)
  const image = profile?.profileImage
  if (image && !broken) {
    return (
      <img
        className="avatar"
        style={{ width: size, height: size }}
        src={image}
        alt=""
        onError={() => setBroken(true)}
      />
    )
  }
  return (
    <span className="avatar avatar--initials" style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}>
      {initialsFromName(profile?.name || profile?.email || 'Driver')}
    </span>
  )
}

export default function AppShell({ activeTab, onTabChange, children }) {
  const { profile, signOut } = useAuth()
  const [signingOut, setSigningOut] = useState(false)

  const handleSignOut = async () => {
    if (signingOut) return
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar__inner">
          <div className="topbar__brand">
            <BrandMark size={36} />
            <span className="pill pill--brand">Driver</span>
          </div>
          <div className="topbar__account">
            <div className="topbar__identity">
              <DriverAvatar profile={profile} size={34} />
              <span className="topbar__name">{profile?.name || 'Driver'}</span>
            </div>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={handleSignOut}
              disabled={signingOut}
              aria-label={signingOut ? 'Signing out' : 'Sign out'}
            >
              <LogOut size={16} aria-hidden="true" />
              <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="shell-layout">
        <aside className="sidebar" aria-label="Driver portal navigation">
          <nav className="sidebar__nav">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const active = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`sidebar__link${active ? ' is-active' : ''}`}
                  onClick={() => onTabChange(item.id)}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon size={19} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>
          <div className="sidebar__note">
            <p className="sidebar__note-title">Haruu Ride Driver</p>
            <p className="sidebar__note-text">
              Manage requests, active trips, and your driver profile from one place.
            </p>
          </div>
        </aside>

        <main className="shell-main" id="main-content">
          {children}
        </main>
      </div>

      <nav className="mobile-tabs" aria-label="Driver portal navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = activeTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-tabs__link${active ? ' is-active' : ''}`}
              onClick={() => onTabChange(item.id)}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={21} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
