import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getModuleByPath } from '../services/modules'
import type { OpenModule } from '../types/navigation'

export function useModuleTabs() {
  const location = useLocation()
  const navigate = useNavigate()
  const [openModules, setOpenModules] = useState<OpenModule[]>([
    getModuleByPath('/visao-geral'),
  ])
  const currentModule = getModuleByPath(location.pathname)

  useEffect(() => {
    setOpenModules((current) =>
      current.some((module) => module.path === currentModule.path)
        ? current
        : [...current, currentModule],
    )
  }, [currentModule])

  function closeModule(path: string) {
    const remaining = openModules.filter((module) => module.path !== path)
    if (remaining.length === openModules.length) return

    setOpenModules(remaining)
    if (location.pathname === path) {
      navigate(remaining[remaining.length - 1]?.path ?? '/visao-geral')
    }
  }

  return { openModules, currentModule, closeModule }
}
