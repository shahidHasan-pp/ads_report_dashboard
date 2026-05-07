import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { register } from '../api/client'

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ role: 'publisher', username: '', email: '', full_name: '', password: '', confirm: '' })
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirm) { setError('Passwords do not match'); return }
    if (form.password.length < 6)       { setError('Password must be at least 6 characters'); return }

    const payload = { role: form.role, password: form.password, full_name: form.full_name || undefined }
    if (form.role === 'publisher') payload.username = form.username
    else payload.email = form.email

    setLoading(true)
    try {
      await register(payload)
      setSuccess(`${form.role === 'publisher' ? 'Publisher' : 'Admin'} account created!`)
      setForm({ role: 'publisher', username: '', email: '', full_name: '', password: '', confirm: '' })
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon">📊</div>
          <div className="auth-logo-text">RTV<span>Dash</span></div>
        </div>
        <h1 className="auth-title">Create User</h1>
        <p className="auth-sub">Admin panel — create a new account</p>

        {error   && <div className="error-msg">{error}</div>}
        {success && <div className="success-msg">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Role</label>
            <select name="role" className="filter-select" style={{ width: '100%' }}
              value={form.role} onChange={handleChange}>
              <option value="publisher">Publisher</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          {form.role === 'publisher' ? (
            <div className="form-group">
              <label className="form-label" htmlFor="username">Username</label>
              <input id="username" name="username" type="text"
                className="form-input" placeholder="e.g. rtv_bangladesh"
                value={form.username} onChange={handleChange} required />
            </div>
          ) : (
            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">Email address</label>
              <input id="reg-email" name="email" type="email"
                className="form-input" placeholder="admin@example.com"
                value={form.email} onChange={handleChange} required />
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="full_name">Full name (optional)</label>
            <input id="full_name" name="full_name" type="text"
              className="form-input" placeholder="John Doe"
              value={form.full_name} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">Password</label>
            <input id="reg-password" name="password" type="password"
              className="form-input" placeholder="Min. 6 characters"
              value={form.password} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="confirm">Confirm password</label>
            <input id="confirm" name="confirm" type="password"
              className="form-input" placeholder="Repeat password"
              value={form.confirm} onChange={handleChange} required />
          </div>
          <button id="register-btn" type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? 'Creating…' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  )
}
