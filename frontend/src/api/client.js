import axios from 'axios'

const api = axios.create({ baseURL: '/' })

// Attach JWT on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('rtv_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Auto-logout on 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('rtv_token')
      localStorage.removeItem('rtv_user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// ─── Auth ────────────────────────────────────────────────────
export const register = (data) => api.post('/auth/register', data)
export const login    = (data) => api.post('/auth/login', data)

// ─── Upload ──────────────────────────────────────────────────
export const uploadCSV = (file) => {
  const form = new FormData()
  form.append('file', file)
  return api.post('/upload/csv', form, { headers: { 'Content-Type': 'multipart/form-data' } })
}

// ─── Dashboard ───────────────────────────────────────────────
const qs = (params) => {
  const p = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.append(k, v) })
  return p.toString() ? `?${p.toString()}` : ''
}

export const fetchApps     = ()       => api.get('/dashboard/apps')
export const fetchSummary  = (params) => api.get(`/dashboard/summary${qs(params)}`)
export const fetchChart    = (params) => api.get(`/dashboard/chart${qs(params)}`)
export const fetchTable    = (params) => api.get(`/dashboard/table${qs(params)}`)

export default api
