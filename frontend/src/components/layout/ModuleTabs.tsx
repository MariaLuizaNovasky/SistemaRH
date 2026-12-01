import { NavLink } from 'react-router-dom'
import type { OpenModule } from '../../types/navigation'

interface ModuleTabsProps {
  modules: OpenModule[]
  currentPath: string
  onClose: (path: string) => void
}

function ModuleTabs({ modules, currentPath, onClose }: ModuleTabsProps) {
  return (
    <div className="module-tabs" role="tablist" aria-label="Módulos abertos">
      {modules.map((module) => {
        const isActive = currentPath === module.path
        return (
          <div
            className={`module-tab${isActive ? ' active' : ''}`}
            key={module.path}
          >
            <NavLink
              to={module.path}
              role="tab"
              aria-selected={isActive}
              className="module-tab-link"
            >
              <i className={`bi ${module.icon}`} aria-hidden="true" />
              <span>{module.label}</span>
            </NavLink>
            {modules.length > 1 && (
              <button
                type="button"
                className="tab-close"
                aria-label={`Fechar aba ${module.label}`}
                onClick={() => onClose(module.path)}
              >
                <i className="bi bi-x" aria-hidden="true" />
              </button>
            )}
          </div>
        )
      })}
      <span className="tabs-spacer" />
      <span className="workspace-state">
        <i className="bi bi-circle-fill" aria-hidden="true" />
        Ambiente de demonstração
      </span>
    </div>
  )
}

export default ModuleTabs
