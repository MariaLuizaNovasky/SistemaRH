import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { modules } from '../../services/modules'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../hooks/useTheme'

interface TopBarProps {
  onMenuClick: () => void
  onCollapseClick: () => void
  sidebarCollapsed: boolean
}

function TopBar({ onMenuClick, onCollapseClick, sidebarCollapsed }: TopBarProps) {
  const [search, setSearch] = useState('')
  const [noticeOpen, setNoticeOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const { user, logout, can } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const searchResults = search.trim()
    ? modules.filter((module) =>
        module.label.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR')),
      ).slice(0, 5)
    : []

  useEffect(() => {
    function focusGlobalSearch(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
      }
    }

    window.addEventListener('keydown', focusGlobalSearch)
    return () => window.removeEventListener('keydown', focusGlobalSearch)
  }, [])

  return (
    <header className="topbar">
      <div className="topbar-brand">
        <button
          className="icon-button mobile-menu-button"
          type="button"
          aria-label="Abrir menu"
          onClick={onMenuClick}
        >
          <i className="bi bi-list" aria-hidden="true" />
        </button>
        <div className="brand-mark" aria-hidden="true">
          <i className="bi bi-intersect" />
        </div>
        <span className="brand-name">Sistema<span>RH</span></span>
        <span className="brand-divider" />
        <span className="brand-context">Gestão de pessoas</span>
      </div>

      <button
        type="button"
        className="icon-button desktop-menu-button"
        aria-label={sidebarCollapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
        onClick={onCollapseClick}
      >
        <i
          className={`bi ${sidebarCollapsed ? 'bi-layout-sidebar' : 'bi-layout-sidebar-inset'}`}
          aria-hidden="true"
        />
      </button>

      <div className="global-search-container">
        <label className="global-search">
          <i className="bi bi-search" aria-hidden="true" />
          <input
            ref={searchInputRef}
            aria-label="Pesquisar módulos no SistemaRH"
            placeholder="Pesquisar módulos..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <kbd>⌘ K</kbd>
        </label>
        {search.length > 0 && (
          <div className="search-results" role="listbox" aria-label="Módulos encontrados">
            {searchResults.length > 0 ? searchResults.map((module) => (
              <button
                type="button"
                role="option"
                aria-selected="false"
                className="search-result"
                key={module.id}
                onClick={() => {
                  navigate(module.path)
                  setSearch('')
                }}
              >
                <i className={`bi ${module.icon}`} aria-hidden="true" />
                <span>{module.label}</span>
                <i className="bi bi-arrow-up-left" aria-hidden="true" />
              </button>
            )) : (
              <p className="search-empty">Nenhum módulo encontrado.</p>
            )}
          </div>
        )}
      </div>

      <div className="topbar-actions">
        <button
          className="icon-button theme-toggle"
          type="button"
          aria-label={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
          onClick={toggleTheme}
        >
          <i className={`bi ${isDark ? 'bi-sun' : 'bi-moon'}`} aria-hidden="true" />
        </button>
        <div className="action-anchor">
          <button
            className="icon-button notification-button"
            type="button"
            aria-label="Notificações, 3 não lidas"
            aria-expanded={noticeOpen}
            onClick={() => {
              setNoticeOpen((open) => !open)
              setProfileOpen(false)
            }}
          >
            <i className="bi bi-bell" aria-hidden="true" />
            <span className="notification-dot" />
          </button>
          {noticeOpen && (
            <div className="header-popover notification-popover">
              <strong>Notificações</strong>
              <p>Você tem 3 itens que precisam da sua atenção.</p>
              <span className="popover-link">Ver central de notificações</span>
            </div>
          )}
        </div>
        <span className="topbar-separator" />
        <div className="action-anchor">
          <button
            className="profile-button"
            type="button"
            aria-expanded={profileOpen}
            onClick={() => {
              setProfileOpen((open) => !open)
              setNoticeOpen(false)
            }}
          >
            <span className="profile-avatar">{user?.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>
            <span className="profile-copy">
              <strong>{user?.name}</strong>
              <small>Perfil {user?.profile}</small>
            </span>
            <i className="bi bi-chevron-down" aria-hidden="true" />
          </button>
          {profileOpen && (
            <div className="header-popover profile-popover">
              <strong>{user?.name}</strong>
              <p>{user?.profile} · Sessão demonstrativa</p>
              {can('view-development-tools') && (
                <button
                  type="button"
                  className="popover-action"
                  onClick={() => {
                    navigate('/desenvolvimento/design-system')
                    setProfileOpen(false)
                  }}
                >
                  <i className="bi bi-palette2" aria-hidden="true" />
                  Abrir Design System
              </button>
              )}
              <button type="button" className="popover-action" onClick={toggleTheme}>
                <i className={`bi ${isDark ? 'bi-sun' : 'bi-moon'}`} />
                Usar tema {isDark ? 'claro' : 'escuro'}
              </button>
              <button
                type="button"
                className="popover-action"
                onClick={() => {
                  navigate('/login', { replace: true, state: { signedOut: true } })
                  logout()
                }}
              >
                <i className="bi bi-box-arrow-right" aria-hidden="true" />
                Sair da sessão
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default TopBar
