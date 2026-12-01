import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { authService } from '../services/authService'
import type { AuthPermission, AuthUser, UserProfile } from '../types/auth'

interface AuthContextValue {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  logoutMessage: string
  login: (username: string, password: string, rememberUsername: boolean) => Promise<{ success: boolean; message?: string }>
  logout: () => void
  clearLogoutMessage: () => void
  can: (permission: AuthPermission) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)
export const rememberedUsernameKey = 'sistemarh-remembered-user'

const profilePermissions: Record<UserProfile, AuthPermission[]> = {
  ADMIN: [
    'manage-payroll',
    'edit-time-records',
    'view-development-tools',
    'manage-employees',
    'export-employees',
    'view-compensation',
    'view-bank-details',
  ],
  OPERACIONAL: [],
}

export function getRememberedUsername() {
  return window.localStorage.getItem(rememberedUsernameKey) ?? ''
}

export function clearRememberedUsername() {
  window.localStorage.removeItem(rememberedUsernameKey)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [logoutMessage, setLogoutMessage] = useState('')

  const login = useCallback(async (username: string, password: string, rememberUsername: boolean) => {
    setIsLoading(true)
    try {
      const result = await authService.login({ username, password })
      if (!result.success) return { success: false, message: result.message }

      setUser(result.user)
      setLogoutMessage('')
      if (rememberUsername) {
        window.localStorage.setItem(rememberedUsernameKey, result.user.username)
      } else {
        window.localStorage.removeItem(rememberedUsernameKey)
      }
      return { success: true }
    } finally {
      setIsLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    setLogoutMessage('Você saiu da sessão demonstrativa.')
  }, [])
  const clearLogoutMessage = useCallback(() => setLogoutMessage(''), [])

  const can = useCallback((permission: AuthPermission) => (
    user ? profilePermissions[user.profile].includes(permission) : false
  ), [user])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      logoutMessage,
      login,
      logout,
      clearLogoutMessage,
      can,
    }),
    [user, isLoading, logoutMessage, login, logout, clearLogoutMessage, can],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider.')
  return context
}
