import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Breadcrumbs from './Breadcrumbs'
import ModuleTabs from './ModuleTabs'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import { useModuleTabs } from '../../hooks/useModuleTabs'
import Button from '../ui/Button'
import { useDemoData } from '../../context/DemoDataContext'

function AppShell() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { openModules, currentModule, closeModule } = useModuleTabs()
  const location = useLocation()
  const { storageError, resetDemoData } = useDemoData()

  return (
    <div className={`app-shell${sidebarCollapsed ? ' sidebar-is-collapsed' : ''}`}>
      <TopBar
        onMenuClick={() => setMobileMenuOpen((open) => !open)}
        onCollapseClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
        sidebarCollapsed={sidebarCollapsed}
      />
      <div className="app-frame">
        <Sidebar
          collapsed={sidebarCollapsed}
          mobileOpen={mobileMenuOpen}
          onNavigate={() => setMobileMenuOpen(false)}
        />
        {mobileMenuOpen && (
          <button
            aria-label="Fechar menu"
            className="sidebar-backdrop"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}
        <main className="workspace">
          <ModuleTabs
            modules={openModules}
            currentPath={location.pathname}
            onClose={closeModule}
          />
          <div className="workspace-content">
            {storageError && (
              <div className="demo-storage-error" role="alert">
                <span><i className="bi bi-exclamation-triangle" aria-hidden="true" /> {storageError}</span>
                <Button variant="secondary" size="sm" onClick={resetDemoData}>Restaurar base fictícia</Button>
              </div>
            )}
            <Breadcrumbs module={currentModule} />
            <Outlet />
          </div>
          <footer className="workspace-footer">
            <span>SistemaRH</span>
            <span>Ambiente demonstrativo · Dados fictícios</span>
          </footer>
        </main>
      </div>
    </div>
  )
}

export default AppShell
