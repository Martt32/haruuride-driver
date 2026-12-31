import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import AuthProvider from '@/context/AuthProvider'
import { useAuth } from '@/context/auth-context'
import AppShell from '@/components/AppShell'
import BrandMark from '@/components/BrandMark'
import AuthPage from '@/pages/AuthPage'
import CompleteProfilePage from '@/pages/CompleteProfilePage'
import DrivePage from '@/pages/DrivePage'
import TripsPage from '@/pages/TripsPage'
import ProfilePage from '@/pages/ProfilePage'

function LoadingSplash() {
  return (
    <div className="splash" role="status" aria-live="polite">
      <BrandMark size={52} subtitle="Driver portal" />
      <p className="splash__text">
        <Loader2 size={18} className="spin" aria-hidden="true" />
        <span>Loading your driver portal…</span>
      </p>
    </div>
  )
}

function SignedInPortal() {
  const [activeTab, setActiveTab] = useState('drive')

  return (
    <AppShell activeTab={activeTab} onTabChange={setActiveTab}>
      {activeTab === 'drive' && <DrivePage />}
      {activeTab === 'trips' && <TripsPage onNavigateDrive={() => setActiveTab('drive')} />}
      {activeTab === 'profile' && <ProfilePage />}
    </AppShell>
  )
}

function DriverPortal() {
  const { status, profile } = useAuth()

  if (status === 'loading') {
    return <LoadingSplash />
  }

  if (status !== 'authenticated' || !profile) {
    return <AuthPage />
  }

  if (!profile.isProfileComplete) {
    return <CompleteProfilePage />
  }

  // Remount the shell per driver so a fresh sign-in always starts on Drive.
  return <SignedInPortal key={profile.uid || 'driver'} />
}

export default function App() {
  return (
    <AuthProvider>
      <DriverPortal />
    </AuthProvider>
  )
}
