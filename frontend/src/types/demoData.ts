import type { EmployeeRecord } from './employee'

export type RecordStatus = 'ACTIVE' | 'INACTIVE'
export type ApprovalStatus = 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'CLOSED'

export interface OrgDepartment {
  id: string
  name: string
  parentId: string | null
  managerId: string
  costCenter: string
  status: RecordStatus
  history: Array<{ date: string; description: string }>
}

export interface OrgPosition {
  id: string
  title: string
  departmentId: string
  managerId: string
  salaryMin: number
  salaryMax: number
  status: RecordStatus
}

export interface PayrollRecord {
  id: string
  employeeId: string
  competence: string
  baseSalary: number
  overtimeHours: number
  otherEarnings: number
  benefits: number
  deductions: number
  inss: number
  irrf: number
  fgts: number
  demonstrativeAmounts?: {
    overtime: number
    gross: number
    totalDeductions: number
    net: number
  }
  status: ApprovalStatus
  history: Array<{ date: string; description: string }>
}

export type TimePunchKind = 'ENTRY' | 'BREAK_START' | 'BREAK_END' | 'EXIT'

export interface TimePunch {
  id: string
  employeeId: string
  date: string
  scheduleId: string
  punches: Array<{ kind: TimePunchKind; time: string; source: 'WEB' | 'DEMO' }>
  status: 'REGULAR' | 'LATE' | 'ABSENT' | 'ADJUSTMENT'
  history: Array<{ date: string; description: string }>
}

export interface TimeAdjustment {
  id: string
  employeeId: string
  date: string
  requestedTime: string
  reason: string
  status: ApprovalStatus
  history: Array<{ date: string; description: string }>
}

export interface WorkSchedule {
  id: string
  name: string
  start: string
  end: string
  breakMinutes: number
  weeklyHours: number
  status: RecordStatus
}

export interface LeaveRequest {
  id: string
  employeeId: string
  type: string
  startDate: string
  endDate: string
  days: number
  status: ApprovalStatus
  accrualPeriod: string
  concessionPeriod: string
  medicalDocument: boolean
  reason: string
  history: Array<{ date: string; description: string }>
}

export interface BenefitPlan {
  id: string
  name: string
  category: string
  provider: string
  monthlyValue: number
  employeeDiscount: number
  status: RecordStatus
}

export interface BenefitEnrollment {
  id: string
  employeeId: string
  planId: string
  startDate: string
  status: 'ACTIVE' | 'SUSPENDED' | 'CANCELLED'
  history: Array<{ date: string; description: string }>
}

export interface DemoSettings {
  company: {
    legalName: string
    tradeName: string
    taxId: string
    email: string
    phone: string
    address: string
    branches: string[]
    brand: string
    logoDataUrl?: string | null
  }
  security: {
    sessionMinutes: number
    mfaRequired: boolean
    auditEnabled: boolean
    demoUsers: Array<{ id: string; employeeId: string; profile: 'ADMIN' | 'OPERACIONAL'; status: RecordStatus }>
  }
  hr: {
    payrollClosingDay: number
    standardWeeklyHours: number
    overtimeMultiplier: number
    holidays: string[]
    benefitTypes: string[]
    absenceTypes: string[]
  }
  system: {
    notifications: boolean
    language: string
    dateFormat: string
    integrations: Array<{ name: string; enabled: boolean }>
  }
}

export interface DemoData {
  version: 1
  employees: EmployeeRecord[]
  departments: OrgDepartment[]
  positions: OrgPosition[]
  payroll: PayrollRecord[]
  timePunches: TimePunch[]
  timeAdjustments: TimeAdjustment[]
  closedTimePeriods: string[]
  schedules: WorkSchedule[]
  leaveRequests: LeaveRequest[]
  benefitPlans: BenefitPlan[]
  benefitEnrollments: BenefitEnrollment[]
  settings: DemoSettings
}
