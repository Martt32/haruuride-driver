import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
}

const requiredKeys = ['apiKey', 'authDomain', 'projectId', 'appId']

export const missingFirebaseConfig = requiredKeys.filter((key) => !firebaseConfig[key])
export const firebaseConfigured = missingFirebaseConfig.length === 0

function getFirebaseApp() {
  if (!firebaseConfigured) {
    throw new Error(
      `Driver portal Firebase config is missing: ${missingFirebaseConfig.join(', ')}.`,
    )
  }
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)
}

/** Firebase Auth instance, or null when the build has no Firebase web config. */
export const firebaseAuth = firebaseConfigured ? getAuth(getFirebaseApp()) : null
