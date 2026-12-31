/* Contract stubs for worker-1: replace with full implementation + tests. */

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiRequest() {
  throw new ApiError('apiRequest not implemented')
}
