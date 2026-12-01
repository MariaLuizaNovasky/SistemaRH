import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../../context/AuthContext'
import type { UserProfile } from '../../types/auth'

function ProtectedRoute({
  children,
  allowedProfiles,
}: {
  children: ReactNode
  allowedProfiles?: UserProfile[]
}) {
  const { isAuthenticated, user } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (allowedProfiles && (!user || !allowedProfiles.includes(user.profile))) {
    return <Navigate to="/visao-geral" replace />
  }

  return children
}

export default ProtectedRoute
