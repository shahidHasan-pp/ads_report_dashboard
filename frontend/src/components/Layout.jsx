import { Outlet, NavLink, useNavigate } from 'react-router-dom'

export default function Layout() {
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('rtv_user') || '{}')
  const isAdmin = user.role === 'admin'

  const handleLogout = () => {
    localStorage.removeItem('rtv_token')
    localStorage.removeItem('rtv_user')
    navigate('/login')
  }

  const initials = (user.full_name || user.username || user.email || 'U')
    .split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">📊</div>
          <div className="sidebar-logo-text">RTV<span>Dash</span></div>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">🏠</span> Dashboard
          </NavLink>
          {isAdmin && (
            <>
              <NavLink to="/upload" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <span className="nav-icon">📤</span> Upload CSV
              </NavLink>
              <NavLink to="/register" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <span className="nav-icon">👤</span> Create User
              </NavLink>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-avatar">{initials}</div>
            <div className="user-info">
              <div className="user-name">{user.full_name || user.username || 'User'}</div>
              <div className="user-email">{user.email || user.username}</div>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            🚪 Log Out
          </button>
        </div>
      </aside>

      <div className="main-content">
        <Outlet />
      </div>
    </div>
  )
}
