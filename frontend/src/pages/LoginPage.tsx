import { useEffect, useState } from 'react'
import type { FormEvent, MouseEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button'
import { clearRememberedUsername, useAuth, getRememberedUsername } from '../context/AuthContext'
import { useTheme } from '../hooks/useTheme'

interface LoginLocationState {
  from?: {
    pathname?: string
    search?: string
    hash?: string
  }
  signedOut?: boolean
}

function LoginPage() {
  const { isAuthenticated, isLoading, login, logoutMessage } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as LoginLocationState | null
  const [username, setUsername] = useState(getRememberedUsername)
  const [password, setPassword] = useState('')
  const [rememberUsername, setRememberUsername] = useState(Boolean(getRememberedUsername()))
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [credentialsInvalid, setCredentialsInvalid] = useState(false)
  const [info, setInfo] = useState(state?.signedOut ? 'Você saiu da sessão demonstrativa.' : logoutMessage)

  const requestedDestination = state?.from?.pathname
    ? `${state.from.pathname}${state.from.search ?? ''}${state.from.hash ?? ''}`
    : '/visao-geral'
  const destination = requestedDestination.startsWith('/') && requestedDestination !== '/login'
    ? requestedDestination
    : '/visao-geral'

  useEffect(() => {
    if (logoutMessage) setInfo(logoutMessage)
  }, [logoutMessage])

  if (isAuthenticated) return <Navigate to={destination} replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setInfo('')
    setCredentialsInvalid(false)

    const normalizedUsername = username.trim()
    if (!normalizedUsername) {
      setError('Informe seu usuário ou matrícula.')
      return
    }
    if (!password) {
      setError('Informe sua senha.')
      return
    }

    const result = await login(normalizedUsername, password, rememberUsername)
    if (!result.success) {
      setCredentialsInvalid(true)
      setError(result.message ?? 'Não foi possível iniciar a sessão demonstrativa.')
      return
    }

    navigate(destination, { replace: true })
  }

  function showRecoveryInfo(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault()
    setInfo('A recuperação de senha não está habilitada no ambiente demonstrativo.')
    setError('')
  }

  return (
    <main className="auth-page">
      <section className="auth-brand-panel" aria-label="Sobre o SistemaRH">
        <div className="auth-brand-content">
          <Link className="auth-brand-lockup" to="/login" aria-label="SistemaRH">
            <span className="auth-brand-mark" aria-hidden="true"><i className="bi bi-intersect" /></span>
            <span className="auth-brand-name">Sistema<span>RH</span></span>
          </Link>

          <div className="auth-intro">
            <span className="auth-kicker">PLATAFORMA DE GESTÃO DE PESSOAS</span>
            <h1>Um espaço claro para cuidar de quem faz a empresa.</h1>
            <p>
              Informações e rotinas de pessoas organizadas em uma experiência
              segura, consistente e simples de acompanhar.
            </p>
          </div>

          <div className="auth-visual" aria-hidden="true">
            <div className="auth-visual-frame">
              <span className="auth-visual-caption">PESSOAS · PROCESSOS · CULTURA</span>
              <div className="auth-visual-grid">
                <span className="auth-visual-block block-one" />
                <span className="auth-visual-block block-two" />
                <span className="auth-visual-block block-three" />
                <span className="auth-visual-block block-four" />
                <span className="auth-visual-line line-one" />
                <span className="auth-visual-line line-two" />
                <span className="auth-visual-node node-one" />
                <span className="auth-visual-node node-two" />
                <span className="auth-visual-node node-three" />
              </div>
            </div>
          </div>

          <div className="auth-brand-footer">
            <span>GESTÃO DE PESSOAS, EM UM SÓ LUGAR</span>
            <span>© {new Date().getFullYear()} SistemaRH</span>
          </div>
        </div>
      </section>

      <section className="auth-form-panel" aria-labelledby="login-title">
        <div className="auth-form-topbar">
          <span className="auth-demo-indicator">
            <span />
            Ambiente demonstrativo
          </span>
          <button
            type="button"
            className="auth-theme-button"
            aria-label={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
            onClick={toggleTheme}
          >
            <i className={`bi ${isDark ? 'bi-sun' : 'bi-moon'}`} aria-hidden="true" />
            <span>{isDark ? 'Tema claro' : 'Tema escuro'}</span>
          </button>
        </div>

        <div className="auth-form-wrap">
          <span className="auth-form-eyebrow">ACESSO CORPORATIVO</span>
          <h2 id="login-title">Boas-vindas</h2>
          <p className="auth-form-subtitle">Entre com suas credenciais para continuar.</p>

          <div className="auth-demo-notice" role="note">
            <i className="bi bi-info-circle" aria-hidden="true" />
            <span>
              Login simulado, sem autenticação real. Para testar: <strong>admin</strong> ou{' '}
              <strong>operacional</strong>, senha <strong>demo123</strong>.
            </span>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="auth-field">
              <label htmlFor="auth-username">Usuário ou matrícula</label>
              <div               className={`auth-input-wrap${error && (!username.trim() || credentialsInvalid) ? ' has-error' : ''}`}>
                <i className="bi bi-person" aria-hidden="true" />
                <input
                  id="auth-username"
                  name="username"
                  type="text"
                  disabled={isLoading}
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Digite seu usuário ou matrícula"
                  value={username}
                  onChange={(event) => {
                    setUsername(event.target.value)
                    setError('')
                    setCredentialsInvalid(false)
                  }}
                  aria-invalid={Boolean(error && (!username.trim() || credentialsInvalid))}
                  aria-describedby={error && (!username.trim() || credentialsInvalid) ? 'auth-error' : undefined}
                  required
                />
              </div>
            </div>

            <div className="auth-field">
              <div className="auth-password-label">
                <label htmlFor="auth-password">Senha</label>
                <a href="#recuperacao" onClick={showRecoveryInfo}>Esqueceu a senha?</a>
              </div>
              <div className={`auth-input-wrap${error && ((username.trim() && !password) || credentialsInvalid) ? ' has-error' : ''}`}>
                <i className="bi bi-lock" aria-hidden="true" />
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  disabled={isLoading}
                  autoComplete="current-password"
                  placeholder="Digite sua senha"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setError('')
                    setCredentialsInvalid(false)
                  }}
                  aria-invalid={Boolean(error && ((username.trim() && !password) || credentialsInvalid))}
                  aria-describedby={error && ((username.trim() && !password) || credentialsInvalid) ? 'auth-error' : undefined}
                  required
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  disabled={isLoading}
                  aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true" />
                </button>
              </div>
            </div>

            <label className="auth-remember-option">
              <input
                type="checkbox"
                disabled={isLoading}
                checked={rememberUsername}
                onChange={(event) => {
                  setRememberUsername(event.target.checked)
                  if (!event.target.checked) clearRememberedUsername()
                }}
              />
              <span className="auth-checkbox" aria-hidden="true"><i className="bi bi-check" /></span>
              <span>Lembrar meu usuário neste dispositivo</span>
            </label>

            {error && (
              <div className="auth-message auth-message-error" id="auth-error" role="alert">
                <i className="bi bi-exclamation-circle" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
            {info && (
              <div className="auth-message auth-message-info" role="status" aria-live="polite">
                <i className="bi bi-info-circle" aria-hidden="true" />
                <span>{info}</span>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              className="auth-submit-button"
              busy={isLoading}
              icon={isLoading ? undefined : 'bi-arrow-right'}
            >
              {isLoading ? 'Verificando acesso...' : 'Entrar'}
            </Button>

            <p className="auth-simulation-footnote">
              <i className="bi bi-shield-exclamation" aria-hidden="true" />
              A sessão é mantida apenas em memória e não representa segurança real.
            </p>
          </form>
        </div>

        <footer className="auth-form-footer">
          <span>Precisa de ajuda?</span>
          <a href="mailto:suporte@sistemarh.example">Fale com o suporte</a>
          <span className="auth-footer-divider" />
          <a href="mailto:privacidade@sistemarh.example">Privacidade</a>
        </footer>
      </section>
    </main>
  )
}

export default LoginPage
