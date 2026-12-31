import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  completeDriverProfile,
  getCurrentDriverProfile,
  signInDriver,
  signOutDriver,
  signUpDriver,
  subscribeToAuth,
  updateDriverProfile,
} from '@/services/auth-service'
import { AuthContext } from '@/context/auth-context'

function errorMessage(error, fallback) {
  if (error && typeof error.message === 'string' && error.message.trim()) {
    return error.message
  }
  return fallback
}

export default function AuthProvider({ children }) {
  const [status, setStatus] = useState('loading')
  const [profile, setProfile] = useState(null)
  const [token, setToken] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    let unsubscribe = () => {}

    const applySession = (session) => {
      if (!active) return
      if (session && session.profile) {
        setProfile(session.profile)
        setToken(session.token || null)
        setStatus('authenticated')
      } else {
        setProfile(null)
        setToken(null)
        setStatus('signed_out')
      }
    }

    Promise.resolve()
      .then(() => subscribeToAuth(applySession))
      .then((maybeUnsubscribe) => {
        if (typeof maybeUnsubscribe !== 'function') return
        if (active) {
          unsubscribe = maybeUnsubscribe
        } else {
          maybeUnsubscribe()
        }
      })
      .catch((err) => {
        if (!active) return
        setError(errorMessage(err, 'Could not check your sign-in session.'))
        setProfile(null)
        setToken(null)
        setStatus('signed_out')
      })

    return () => {
      active = false
      try {
        unsubscribe()
      } catch {
        // Ignore cleanup errors from the auth watcher.
      }
    }
  }, [])

  const signIn = useCallback(async (credentials) => {
    setError('')
    try {
      const session = await signInDriver(credentials)
      const sessionProfile = session?.profile || null
      setProfile(sessionProfile)
      setToken(session?.token || null)
      setStatus('authenticated')
      return sessionProfile
    } catch (err) {
      const message = errorMessage(err, 'Could not sign you in. Please try again.')
      setError(message)
      throw new Error(message, { cause: err })
    }
  }, [])

  const signUp = useCallback(async (details) => {
    setError('')
    try {
      const session = await signUpDriver(details)
      const sessionProfile = session?.profile || null
      setProfile(sessionProfile)
      setToken(session?.token || null)
      setStatus('authenticated')
      return sessionProfile
    } catch (err) {
      const message = errorMessage(err, 'Could not create your driver account. Please try again.')
      setError(message)
      throw new Error(message, { cause: err })
    }
  }, [])

  const signOut = useCallback(async () => {
    setError('')
    try {
      await signOutDriver()
    } catch (err) {
      setError(errorMessage(err, 'Could not sign out cleanly. You have been signed out on this device.'))
    } finally {
      setProfile(null)
      setToken(null)
      setStatus('signed_out')
    }
  }, [])

  const completeProfile = useCallback(async (input) => {
    setError('')
    try {
      const updated = await completeDriverProfile(input)
      setProfile(updated)
      return updated
    } catch (err) {
      const message = errorMessage(err, 'Could not save your profile. Please try again.')
      setError(message)
      throw new Error(message, { cause: err })
    }
  }, [])

  const updateProfile = useCallback(async (patch) => {
    setError('')
    try {
      const updated = await updateDriverProfile(patch)
      setProfile(updated)
      return updated
    } catch (err) {
      const message = errorMessage(err, 'Could not update your profile. Please try again.')
      setError(message)
      throw new Error(message, { cause: err })
    }
  }, [])

  const refreshProfile = useCallback(async () => {
    try {
      const fresh = await getCurrentDriverProfile()
      setProfile((current) => (current ? fresh : current))
      return fresh
    } catch (err) {
      throw new Error(errorMessage(err, 'Could not refresh your profile.'), { cause: err })
    }
  }, [])

  const value = useMemo(
    () => ({
      status,
      profile,
      token,
      error,
      signIn,
      signUp,
      signOut,
      completeProfile,
      updateProfile,
      refreshProfile,
    }),
    [status, profile, token, error, signIn, signUp, signOut, completeProfile, updateProfile, refreshProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
