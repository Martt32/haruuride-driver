import { getAuthToken } from '../lib/token-store.js'

const env = import.meta.env || {}

const rawBase = typeof env.VITE_API_BASE_URL === 'string' ? env.VITE_API_BASE_URL.trim() : ''

export const API_BASE = rawBase.replace(/\/+$/, '')

const NETWORK_ERROR_MESSAGE =
  'Could not reach Haruu Ride. Check your connection and try again.'

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = Number.isFinite(status) ? status : 0
  }
}

function resolveUrl(path) {
  const value = typeof path === 'string' ? path.trim() : ''
  if (!value) throw new ApiError('Request path is required.', 0)
  if (/^https?:\/\//i.test(value)) return value
  const normalized = value.startsWith('/') ? value : `/${value}`
  return `${API_BASE}${normalized}`
}

export async function apiRequest(path, { method = 'GET', body, auth = true } = {}) {
  const url = resolveUrl(path)
  const headers = { Accept: 'application/json' }

  if (auth) {
    const token = getAuthToken()
    if (!token) throw new ApiError('Please sign in again.', 401)
    headers.Authorization = `Bearer ${token}`
  }

  let requestBody
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    requestBody = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(url, {
      method: String(method || 'GET').toUpperCase(),
      headers,
      body: requestBody,
    })
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError(NETWORK_ERROR_MESSAGE, 0)
  }

  let text = ''
  try {
    text = typeof response.text === 'function' ? await response.text() : ''
  } catch {
    throw new ApiError(NETWORK_ERROR_MESSAGE, 0)
  }

  let parsed = null
  let hasJson = false
  const trimmed = typeof text === 'string' ? text.trim() : ''
  if (trimmed) {
    try {
      parsed = JSON.parse(trimmed)
      hasJson = true
    } catch {
      hasJson = false
    }
  }

  if (!response.ok) {
    const status = Number.isFinite(response.status) ? response.status : 0
    const serverMessage =
      parsed && typeof parsed === 'object' && typeof parsed.error === 'string'
        ? parsed.error.trim()
        : ''
    const message = serverMessage || trimmed || 'Request failed'
    throw new ApiError(message, status)
  }

  if (response.status === 204 || !trimmed) return null
  return hasJson ? parsed : text
}

export const api = {
  get(path, options = {}) {
    return apiRequest(path, { ...options, method: 'GET' })
  },
  post(path, body, options = {}) {
    return apiRequest(path, { ...options, method: 'POST', body })
  },
  patch(path, body, options = {}) {
    return apiRequest(path, { ...options, method: 'PATCH', body })
  },
  put(path, body, options = {}) {
    return apiRequest(path, { ...options, method: 'PUT', body })
  },
}
