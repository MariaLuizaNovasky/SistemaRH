import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import './styles/theme.css'
import './styles/global.css'
import './styles/layout.css'
import './styles/dashboard.css'
import './styles/design-system.css'
import './styles/auth.css'
import './styles/employees.css'
import './styles/modules.css'
import { AuthProvider } from './context/AuthContext'
import { DemoDataProvider } from './context/DemoDataContext'
import App from './App'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <DemoDataProvider>
          <App />
        </DemoDataProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
