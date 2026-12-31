/**
 * In-memory holder for the current Firebase ID token.
 * Auth service sets it; the API client reads it.
 */
let currentToken = null

export function setAuthToken(token) {
  currentToken = typeof token === 'string' && token.trim() ? token : null
}

export function getAuthToken() {
  return currentToken
}

export function clearAuthToken() {
  currentToken = null
}

export default {
  setAuthToken,
  getAuthToken,
  clearAuthToken,
}
