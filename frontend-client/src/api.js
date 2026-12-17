const apiBase = import.meta.env.VITE_API_URL || ''

export async function api(path, token, options = {}) {
  const headers = new Headers(options.headers || {})
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (options.body !== undefined) headers.set('Content-Type', 'application/json')
  const response = await fetch(`${apiBase}/api${path}`, {
    ...options,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })

  if (response.status === 204) return null
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error || `Request failed (${response.status}).`)
  return payload
}

export async function apiBlob(path, token) {
  const response = await fetch(`${apiBase}/api${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    throw new Error(payload.error || `Image request failed (${response.status}).`)
  }
  return response.blob()
}

export function connectSocket(token) {
  return import('socket.io-client').then(({ io }) => io(apiBase || window.location.origin, {
    auth: { token },
    transports: ['websocket', 'polling'],
    autoConnect: false,
  }))
}
