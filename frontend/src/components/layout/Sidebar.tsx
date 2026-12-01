import { NavLink } from 'react-router-dom'
import { modules } from '../../services/modules'

interface SidebarProps {
  collapsed: boolean
  mobileOpen: boolean
  onNavigate: () => void
}

function Sidebar({ collapsed, mobileOpen, onNavigate }: SidebarProps) {
  return (
    <aside
      className={`sidebar${collapsed ? ' is-collapsed' : ''}${mobileOpen ? ' is-mobile-open' : ''}`}
      aria-label="Navegação principal"
    >
      <div className="sidebar-section-label">ESPAÇO DE TRABALHO</div>
      <nav className="sidebar-nav">
        {modules.map((module) => (
          <NavLink
            key={module.id}
            to={module.path}
            title={collapsed ? module.label : undefined}
            aria-label={collapsed ? module.label : undefined}
            onClick={onNavigate}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <i className={`bi ${module.icon}`} aria-hidden="true" />
            <span>{module.label}</span>
            {module.id === 'time' && <span className="nav-indicator" />}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-help-mark" aria-hidden="true">
          <i className="bi bi-life-preserver" />
        </div>
        <div className="sidebar-help-copy">
          <strong>Precisa de ajuda?</strong>
          <span>Acesse a central de suporte</span>
        </div>
        {!collapsed && <i className="bi bi-arrow-up-right sidebar-help-arrow" />}
      </div>
      <div className="sidebar-version">SISTEMARH <span>·</span> V 1.0</div>
    </aside>
  )
}

export default Sidebar
