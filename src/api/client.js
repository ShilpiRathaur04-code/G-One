const defaultApiHost = window.location.hostname === 'localhost' ? 'localhost' : '127.0.0.1'
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || `http://${defaultApiHost}:5000/api`).replace(/\/+$/, '')

export async function apiRequest(path, options = {}) {
  let response
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...options,
      credentials: 'include',
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    })
  } catch (cause) {
    throw new Error(
      `Could not reach the local API at ${apiBaseUrl}. Confirm that the backend is running and this frontend origin is allowed by server/FRONTEND_ORIGINS.`,
      { cause },
    )
  }

  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const fieldErrors = result?.errors ? Object.entries(result.errors).map(([field, message]) => `${field}: ${message}`).join(' ') : ''
    const error = new Error([result?.message || `API request failed (${response.status}).`, fieldErrors].filter(Boolean).join(' '))
    error.status = response.status
    throw error
  }
  return result
}

export async function signUp(credentials) {
  const result = await apiRequest('/auth/signup', { method: 'POST', body: JSON.stringify(credentials) })
  return result.user
}

export async function logIn(credentials) {
  const result = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(credentials) })
  return result.user
}

export async function getCurrentUser() {
  const result = await apiRequest('/auth/me')
  return result.user
}

export function logOut() {
  return apiRequest('/auth/logout', { method: 'POST' })
}

export function listDonors() {
  return apiRequest('/donors')
}

export function createDonor(donor) {
  return apiRequest('/donors', { method: 'POST', body: JSON.stringify(donor) })
}

export function listInventoryBatches() {
  return apiRequest('/inventory')
}

export function createInventoryBatch(batch) {
  return apiRequest('/inventory', { method: 'POST', body: JSON.stringify(batch) })
}

export function listRequests() {
  return apiRequest('/requests')
}

export function getDemandForecast() {
  return apiRequest('/predictions/demand')
}

export function createRequest(request) {
  return apiRequest('/requests', { method: 'POST', body: JSON.stringify(request) })
}
