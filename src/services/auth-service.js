import {
  onIdTokenChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import { firebaseAuth, getFirebaseAuth } from '../lib/firebase.js'
import {
  clearAuthToken,
  setAuthToken,
} from '../lib/token-store.js'
import { apiRequest } from './api-client.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function resolveAuth() {
  return firebaseAuth || getFirebaseAuth()
}

async function safeSignOut() {
  if (!firebaseAuth) return
  try {
    await signOut(firebaseAuth)
  } catch {
    // Ignore sign-out failures; local auth state is still cleared by callers.
  }
}

function mapFirebaseAuthError(error) {
  const code = error && typeof error.code === 'string' ? error.code : ''
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password.'
    case 'auth/invalid-email':
      return 'Enter a valid email address.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.'
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.'
    case 'auth/user-disabled':
      return 'This account has been disabled.'
    default:
      return (error && error.message) || 'Could not sign in. Please try again.'
  }
}

export function subscribeToAuth(onChange) {
  const notify = typeof onChange === 'function' ? onChange : () => {}

  if (!firebaseAuth) {
    let active = true
    queueMicrotask(() => {
      if (active) notify(null)
    })
    return () => {
      active = false
    }
  }

  let active = true
  let sequence = 0

  const unsubscribe = onIdTokenChanged(firebaseAuth, async (user) => {
    const current = ++sequence
    if (!active) return

    if (!user) {
      clearAuthToken()
      if (active && current === sequence) notify(null)
      return
    }

    try {
      const token = await user.getIdToken()
      if (!active || current !== sequence) return
      setAuthToken(token)

      const data = await apiRequest('/api/users/me', { auth: true })
      if (!active || current !== sequence) return

      const profile = data?.user
      if (!profile || profile.role !== 'driver') {
        await safeSignOut()
        if (!active || current !== sequence) return
        clearAuthToken()
        notify(null)
        return
      }

      notify({ profile, token })
    } catch {
      if (!active || current !== sequence) return
      await safeSignOut()
      if (!active || current !== sequence) return
      clearAuthToken()
      notify(null)
    }
  })

  return () => {
    active = false
    sequence += 1
    if (typeof unsubscribe === 'function') unsubscribe()
  }
}

export async function signInDriver({ email, password } = {}) {
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
  const rawPassword = typeof password === 'string' ? password : ''

  if (!cleanEmail) throw new Error('Enter your email address.')
  if (!rawPassword) throw new Error('Enter your password.')

  const auth = resolveAuth()
  let credential
  try {
    credential = await signInWithEmailAndPassword(auth, cleanEmail, rawPassword)
  } catch (error) {
    throw new Error(mapFirebaseAuthError(error), { cause: error })
  }

  let token
  try {
    token = await credential.user.getIdToken()
  } catch (error) {
    await safeSignOut()
    clearAuthToken()
    throw new Error(mapFirebaseAuthError(error), { cause: error })
  }

  setAuthToken(token)

  let data
  try {
    data = await apiRequest('/api/users/me', { auth: true })
  } catch (error) {
    await safeSignOut()
    clearAuthToken()
    throw error
  }

  const profile = data?.user
  if (!profile || profile.role !== 'driver') {
    await safeSignOut()
    clearAuthToken()
    throw new Error(
      'This account is not a driver account. Please use the rider app instead.',
    )
  }

  return { profile, token }
}

export async function signUpDriver({ name, email, password } = {}) {
  const cleanName = typeof name === 'string' ? name.trim() : ''
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
  const rawPassword = typeof password === 'string' ? password : ''

  if (!cleanName) throw new Error('Enter your full name.')
  if (!cleanEmail) throw new Error('Enter your email address.')
  if (!EMAIL_PATTERN.test(cleanEmail)) throw new Error('Enter a valid email address.')
  if (!rawPassword) throw new Error('Enter a password.')
  if (rawPassword.length < 6) {
    throw new Error('Password must be at least 6 characters.')
  }

  await apiRequest('/api/users/signup', {
    method: 'POST',
    auth: false,
    body: {
      name: cleanName,
      email: cleanEmail,
      password: rawPassword,
      role: 'driver',
    },
  })

  return signInDriver({ email: cleanEmail, password: rawPassword })
}

export async function signOutDriver() {
  try {
    if (firebaseAuth) await signOut(firebaseAuth)
  } catch {
    // Ignore Firebase sign-out errors; the local token must still be cleared.
  } finally {
    clearAuthToken()
  }
}

export async function getCurrentDriverProfile() {
  const data = await apiRequest('/api/users/me', { auth: true })
  return data?.user
}

export async function completeDriverProfile(input = {}) {
  const phone = typeof input.phone === 'string' ? input.phone.trim() : ''
  const address = typeof input.address === 'string' ? input.address.trim() : ''
  const body = { phone, address }

  if (typeof input.bio === 'string') body.bio = input.bio.trim()
  if (typeof input.profileImage === 'string') {
    body.profileImage = input.profileImage.trim()
  }

  const data = await apiRequest('/api/users/complete-profile', {
    method: 'PUT',
    body,
  })
  return data?.user
}

export async function updateDriverProfile(patch = {}) {
  const allowedKeys = ['name', 'phone', 'address', 'profileImage', 'bio']
  const body = {}
  const source = patch && typeof patch === 'object' ? patch : {}

  for (const key of allowedKeys) {
    const value = source[key]
    if (value === undefined || value === null) continue
    if (typeof value !== 'string') continue
    body[key] = value.trim()
  }

  if (Object.keys(body).length === 0) {
    throw new Error('No profile changes to save.')
  }

  const data = await apiRequest('/api/users/profile', {
    method: 'PATCH',
    body,
  })
  return data?.user
}
