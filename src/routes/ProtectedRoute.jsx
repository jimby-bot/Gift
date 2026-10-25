import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const HOME_BY_ROLE = {
  teacher: '/teacher/home',
  admin: '/admin/dashboard',
}

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) {
    const loginPath =
      allowedRoles?.length === 1 && allowedRoles[0] === 'admin'
        ? '/admin/login'
        : '/login'
    return <Navigate to={loginPath} state={{ from: location }} replace />
  }

  if (!allowedRoles?.includes(user.role)) {
    return <Navigate to={HOME_BY_ROLE[user.role] ?? '/login'} replace />
  }

  return children
}
