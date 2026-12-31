import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'

const env = import.meta.env || {}

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: env.VITE_FIREBASE_APP_ID || '',
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID || '',
}

const requiredKeys = ['apiKey', 'authDomain', 'projectId', 'appId']

const envNames = {
  apiKey: 'VITE_FIREBASE_API_KEY',
  authDomain: 'VITE_FIREBASE_AUTH_DOMAIN',
  projectId: 'VITE_FIREBASE_PROJECT_ID',
  storageBucket: 'VITE_FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'VITE_FIREBASE_MESSAGING_SENDER_ID',
  appId: 'VITE_FIREBASE_APP_ID',
  measurementId: 'VITE_FIREBASE_MEASUREMENT_ID',
}

export const missingFirebaseConfig = requiredKeys.filter((key) => !firebaseConfig[key])
export const firebaseConfigured = missingFirebaseConfig.length === 0

function getFirebaseApp() {
  if (!firebaseConfigured) {
    const names = missingFirebaseConfig.map((key) => envNames[key] || key)
    throw new Error(
      `Driver portal Firebase config is missing required environment variables: ${names.join(', ')}.`,
    )
  }
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)
}

/**
 * Return the Firebase Auth instance, or throw a clear error when required
 * environment variables are missing. Only variable names are included.
 */
export function getFirebaseAuth() {
  if (!firebaseConfigured) {
    const names = missingFirebaseConfig.map((key) => envNames[key] || key)
    throw new Error(
      `Firebase is not configured. Missing required environment variables: ${names.join(', ')}.`,
    )
  }
  return getAuth(getFirebaseApp())
}

/** Firebase Auth instance, or null when the build has no Firebase web config. */
export const firebaseAuth = firebaseConfigured ? getFirebaseAuth() : null
