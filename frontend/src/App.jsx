import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Upload from './pages/Upload'
import Layout from './components/Layout'

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('rtv_token')
  return token ? children : <Navigate to="/login" replace />
}

const AdminRoute = ({ children }) => {
  const token = localStorage.getItem('rtv_token')
  if (!token) return <Navigate to="/login" replace />
  const user = JSON.parse(localStorage.getItem('rtv_user') || '{}')
  return user.role === 'admin' ? children : <Navigate to="/dashboard" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index            element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="upload"    element={<AdminRoute><Upload /></AdminRoute>} />
          <Route path="register"  element={<AdminRoute><Register /></AdminRoute>} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
