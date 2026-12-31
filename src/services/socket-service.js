import { io } from 'socket.io-client'
import { API_BASE } from './api-client.js'

const SOCKET_EVENTS = [
  'new_ride',
  'new_pool_ride',
  'ride_accepted',
  'ride_status_updated',
  'ride_completed',
  'ride_cancelled',
]

export function connectDriverSocket(token, { onEvent, onStatus } = {}) {
  const authToken = typeof token === 'string' ? token.trim() : ''
  if (!authToken) return { disconnect() {} }

  let socket
  try {
    socket = io(API_BASE || undefined, {
      auth: { token: authToken },
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
    })
  } catch (error) {
    onStatus?.('error', error?.message || 'Connection error')
    return { disconnect() {} }
  }

  socket.on('connect', () => {
    onStatus?.('connected')
  })

  socket.on('disconnect', (reason) => {
    onStatus?.('disconnected', reason)
  })

  socket.on('connect_error', (error) => {
    onStatus?.('error', error?.message || 'Connection error')
  })

  for (const eventName of SOCKET_EVENTS) {
    socket.on(eventName, (payload) => {
      onEvent?.(eventName, payload)
    })
  }

  let disconnected = false
  return {
    disconnect() {
      if (disconnected) return
      disconnected = true
      try {
        socket.removeAllListeners()
        socket.disconnect()
      } catch {
        // Ignore socket cleanup errors.
      }
    },
  }
}
