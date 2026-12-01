import { createDemoFixtures } from '../data/demoFixtures'
import type { DemoData } from '../types/demoData'

export const demoDataStorageKey = 'sistemarh-demo-data-v1'

function isDemoData(value: unknown): value is DemoData {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<DemoData>
  return candidate.version === 1
    && Array.isArray(candidate.employees)
    && Array.isArray(candidate.departments)
    && Array.isArray(candidate.positions)
    && Array.isArray(candidate.payroll)
    && Array.isArray(candidate.timePunches)
    && Array.isArray(candidate.timeAdjustments)
    && Array.isArray(candidate.closedTimePeriods)
    && Array.isArray(candidate.schedules)
    && Array.isArray(candidate.leaveRequests)
    && Array.isArray(candidate.benefitPlans)
    && Array.isArray(candidate.benefitEnrollments)
    && Boolean(candidate.settings)
}

export function readDemoData() {
  try {
    const stored = window.localStorage.getItem(demoDataStorageKey)
    if (!stored) return { data: createDemoFixtures(), error: '' }
    const parsed: unknown = JSON.parse(stored)
    if (!isDemoData(parsed)) {
      return {
        data: createDemoFixtures(),
        error: 'Os dados locais da demonstração não correspondem à versão atual. Restaure a base demonstrativa para continuar.',
      }
    }
    return { data: parsed, error: '' }
  } catch {
    return {
      data: createDemoFixtures(),
      error: 'Não foi possível ler os dados locais da demonstração. Restaure a base demonstrativa para continuar.',
    }
  }
}

export function persistDemoData(data: DemoData) {
  window.localStorage.setItem(demoDataStorageKey, JSON.stringify(data))
}
