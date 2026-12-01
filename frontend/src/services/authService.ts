import type { AuthUser, LoginCredentials, LoginResult } from '../types/auth'

const demoAccounts: Record<string, AuthUser & { password: string }> = {
  admin: {
    id: 'demo-admin',
    name: 'Mariana Lopes',
    username: 'admin',
    profile: 'ADMIN',
    password: 'demo123',
  },
  operacional: {
    id: 'demo-operacional',
    name: 'Rafael Mendes',
    username: 'operacional',
    profile: 'OPERACIONAL',
    password: 'demo123',
  },
} as const

export const authService = {
  async login({ username, password }: LoginCredentials): Promise<LoginResult> {
    await new Promise((resolve) => window.setTimeout(resolve, 450))

    const normalizedUsername = username.trim().toLocaleLowerCase('pt-BR')
    const account = demoAccounts[normalizedUsername]

    if (!account || password !== account.password) {
      return {
        success: false,
        message: 'Usuário/matrícula ou senha inválidos. Confira os dados e tente novamente.',
      }
    }

    const { password: _demoPassword, ...user } = account
    return { success: true, user }
  },
}
