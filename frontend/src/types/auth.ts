export type UserProfile = 'ADMIN' | 'OPERACIONAL'
export type AuthPermission =
  | 'manage-payroll'
  | 'edit-time-records'
  | 'view-development-tools'
  | 'manage-employees'
  | 'export-employees'
  | 'view-compensation'
  | 'view-bank-details'

export interface AuthUser {
  id: string
  name: string
  username: string
  profile: UserProfile
}

export interface LoginCredentials {
  username: string
  password: string
}

export type LoginResult =
  | { success: true; user: AuthUser }
  | { success: false; message: string }
