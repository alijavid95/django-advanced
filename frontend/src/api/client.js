/**
 * The one place that talks to Django.
 *
 * Every call falls back to the mock data in src/data/mock.js when the backend
 * is missing or errors, so the site never shows a blank screen while you are
 * still building the API.
 */
import { MOCK_INGREDIENTS, MOCK_DRINKS } from '../data/mock.js'

const BASE = import.meta.env.VITE_API_BASE ?? ''
const FORCE_MOCK = import.meta.env.VITE_USE_MOCK === '1'

/** Django's CSRF cookie, needed for any non-GET request from the browser. */
function csrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : null
}

async function request(path, options = {}) {
  const token = csrfToken()
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'X-CSRFToken': token } : {}),
      ...options.headers,
    },
  })
  if (!res.ok) throw new Error(`${options.method || 'GET'} ${path} -> ${res.status}`)
  return res.status === 204 ? null : res.json()
}

/** DRF pagination returns {results: [...]}, a plain ListAPIView returns [...]. */
const unwrap = (data) => (Array.isArray(data) ? data : (data?.results ?? []))

/** Set by fetchMenu: false once we know Django isn't answering. */
let menuIsLive = false

export async function fetchMenu() {
  if (FORCE_MOCK) return { ingredients: MOCK_INGREDIENTS, drinks: MOCK_DRINKS, live: false }
  try {
    const [ingredients, drinks] = await Promise.all([
      request('/api/menu/ingredients/'),
      request('/api/menu/drinks/'),
    ])
    const list = unwrap(ingredients)
    if (!list.length) throw new Error('empty ingredient list')
    menuIsLive = true
    return { ingredients: list, drinks: unwrap(drinks), live: true }
  } catch (err) {
    console.info('[pulp] falling back to mock menu:', err.message)
    menuIsLive = false
    return { ingredients: MOCK_INGREDIENTS, drinks: MOCK_DRINKS, live: false }
  }
}

/**
 * POST the built drink.
 * Body: { size: 'M', items: [{ ingredient: 1, parts: 4 }, ...] }
 * The server recomputes the price — never trust the number the browser sends.
 */
export async function placeOrder(payload) {
  if (FORCE_MOCK || !menuIsLive) {
    await new Promise((r) => setTimeout(r, 600))
    return { id: Math.floor(Math.random() * 9000) + 1000, status: 'queued', mock: true }
  }
  return request('/api/orders/', { method: 'POST', body: JSON.stringify(payload) })
}
