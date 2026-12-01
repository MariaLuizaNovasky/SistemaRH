import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { createDemoFixtures } from '../data/demoFixtures'
import { persistDemoData, readDemoData } from '../services/demoDataService'
import type { DemoData } from '../types/demoData'

interface DemoDataContextValue {
  data: DemoData
  storageError: string
  saveDemoData: (next: DemoData) => boolean
  resetDemoData: () => boolean
}

const DemoDataContext = createContext<DemoDataContextValue | null>(null)

export function DemoDataProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(readDemoData)
  const [data, setData] = useState(initial.data)
  const [storageError, setStorageError] = useState(initial.error)

  const saveDemoData = useCallback((next: DemoData) => {
    try {
      persistDemoData(next)
      setData(next)
      setStorageError('')
      return true
    } catch {
      setStorageError('O navegador não conseguiu salvar as alterações demonstrativas. Verifique o armazenamento local e tente novamente.')
      return false
    }
  }, [])

  const resetDemoData = useCallback(() => {
    try {
      const freshData = createDemoFixtures()
      persistDemoData(freshData)
      setData(freshData)
      setStorageError('')
      return true
    } catch {
      setStorageError('Não foi possível restaurar a base demonstrativa no armazenamento local.')
      return false
    }
  }, [])

  const value = useMemo(
    () => ({ data, storageError, saveDemoData, resetDemoData }),
    [data, storageError, saveDemoData, resetDemoData],
  )

  return <DemoDataContext.Provider value={value}>{children}</DemoDataContext.Provider>
}

export function useDemoData() {
  const context = useContext(DemoDataContext)
  if (!context) throw new Error('useDemoData deve ser usado dentro de DemoDataProvider.')
  return context
}
