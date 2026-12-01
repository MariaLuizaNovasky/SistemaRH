import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/layout/AppShell'
import OverviewPage from './pages/OverviewPage'
import DesignSystemPage from './pages/DesignSystemPage'
import LoginPage from './pages/LoginPage'
import EmployeesPage from './pages/EmployeesPage'
import OrganizationPage from './pages/OrganizationPage'
import PayrollPage from './pages/PayrollPage'
import TimeManagementPage from './pages/TimeManagementPage'
import LeavePage from './pages/LeavePage'
import BenefitsPage from './pages/BenefitsPage'
import ReportsPage from './pages/ReportsPage'
import SettingsPage from './pages/SettingsPage'
import ProtectedRoute from './components/auth/ProtectedRoute'
import { developmentModule } from './services/modules'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={(
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        )}
      >
        <Route index element={<Navigate to="/visao-geral" replace />} />
        <Route path="/visao-geral" element={<OverviewPage />} />
        <Route path="/colaboradores" element={<EmployeesPage />} />
        <Route path="/cargos-departamentos" element={<OrganizationPage />} />
        <Route path="/folha-de-pagamento" element={<PayrollPage />} />
        <Route path="/gestao-de-ponto" element={<TimeManagementPage />} />
        <Route path="/ferias-e-ausencias" element={<LeavePage />} />
        <Route path="/beneficios" element={<BenefitsPage />} />
        <Route path="/relatorios" element={<ReportsPage />} />
        <Route path="/configuracoes" element={<SettingsPage />} />
        <Route
          path={developmentModule.path.slice(1)}
          element={(
            <ProtectedRoute allowedProfiles={['ADMIN']}>
              <DesignSystemPage />
            </ProtectedRoute>
          )}
        />
        <Route path="*" element={<Navigate to="/visao-geral" replace />} />
      </Route>
    </Routes>
  )
}

export default App
