import type { DemoData } from '../types/demoData'
import type { EmployeeRecord } from '../types/employee'

export type ReportCategory = 'employees' | 'organization' | 'payroll' | 'attendance' | 'hours' | 'leave' | 'benefits' | 'admissions' | 'turnover' | 'absenteeism'

export interface ReportRow {
  id: string
  subject: string
  department: string
  date: string
  detail: string
  status: string
  value: number
}

export const reportCategories: Array<{ value: ReportCategory; label: string }> = [
  { value: 'employees', label: 'Colaboradores' },
  { value: 'organization', label: 'Estrutura organizacional' },
  { value: 'payroll', label: 'Folha de pagamento' },
  { value: 'attendance', label: 'Frequência e jornada' },
  { value: 'hours', label: 'Banco de horas' },
  { value: 'leave', label: 'Férias e ausências' },
  { value: 'benefits', label: 'Benefícios' },
  { value: 'admissions', label: 'Admissões e desligamentos' },
  { value: 'turnover', label: 'Turnover' },
  { value: 'absenteeism', label: 'Absenteísmo' },
]

function inRange(date: string, from: string, to: string) {
  return !date || ((!from || date >= from) && (!to || date <= to))
}

function employeeDetails(data: DemoData, employeeId: string): EmployeeRecord | undefined {
  return data.employees.find((employee) => employee.id === employeeId)
}

function approvalLabel(status: 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'CLOSED') {
  const labels = {
    DRAFT: 'Rascunho',
    IN_REVIEW: 'Em conferência',
    APPROVED: 'Aprovada',
    REJECTED: 'Rejeitada',
    CLOSED: 'Fechada',
  }
  return labels[status]
}

export function buildReportRows(data: DemoData, category: ReportCategory, from: string, to: string, department: string): ReportRow[] {
  let rows: ReportRow[] = []
  if (category === 'employees' || category === 'admissions' || category === 'turnover') {
    rows = data.employees.map((employee) => ({
      id: employee.id,
      subject: employee.name,
      department: employee.department,
      date: category === 'turnover' ? employee.terminationDate ?? employee.hireDate : employee.hireDate,
      detail: category === 'turnover' ? (employee.status === 'ATIVO' ? 'Ativo' : 'Desligamento') : `${employee.registration} · ${employee.position}`,
      status: employee.status === 'ATIVO' ? 'Ativo' : 'Desligado',
      value: employee.baseSalary,
    }))
    if (category === 'admissions') rows = rows.filter((row) => row.detail.includes('RH-') && data.employees.find((employee) => employee.id === row.id)?.status === 'ATIVO')
    if (category === 'turnover') rows = rows.filter((row) => data.employees.find((employee) => employee.id === row.id)?.terminationDate || inRange(row.date, from, to))
  } else if (category === 'organization') {
    rows = data.departments.map((item) => ({
      id: item.id,
      subject: item.name,
      department: item.name,
      date: '',
      detail: `Centro de custo ${item.costCenter} · Gestor ${employeeDetails(data, item.managerId)?.name ?? 'Não atribuído'}`,
      status: item.status === 'ACTIVE' ? 'Ativo' : 'Inativo',
      value: data.employees.filter((employee) => employee.department === item.name).length,
    }))
  } else if (category === 'payroll') {
    rows = data.payroll.map((record) => {
      const employee = employeeDetails(data, record.employeeId)
      return {
        id: record.id,
        subject: employee?.name ?? 'Colaborador',
        department: employee?.department ?? '',
        date: `${record.competence}-01`,
        detail: `${record.competence} · base demonstrativa`,
        status: approvalLabel(record.status),
        value: record.baseSalary + record.otherEarnings + record.benefits,
      }
    })
  } else if (category === 'attendance' || category === 'hours' || category === 'absenteeism') {
    rows = data.timePunches.map((record) => {
      const employee = employeeDetails(data, record.employeeId)
      const entry = record.punches.find((punch) => punch.kind === 'ENTRY')?.time ?? '—'
      const exit = record.punches.find((punch) => punch.kind === 'EXIT')?.time ?? '—'
      const breakStart = record.punches.find((punch) => punch.kind === 'BREAK_START')?.time
      const breakEnd = record.punches.find((punch) => punch.kind === 'BREAK_END')?.time
      const workedMinutes = entry !== '—' && exit !== '—'
        ? Number(exit.slice(0, 2)) * 60 + Number(exit.slice(3, 5))
          - Number(entry.slice(0, 2)) * 60 - Number(entry.slice(3, 5))
          - (breakStart && breakEnd
            ? Number(breakEnd.slice(0, 2)) * 60 + Number(breakEnd.slice(3, 5))
              - Number(breakStart.slice(0, 2)) * 60 - Number(breakStart.slice(3, 5))
            : 0)
        : 0
      const schedule = data.schedules.find((item) => item.id === record.scheduleId)
      const balance = workedMinutes - (schedule?.weeklyHours ?? 40) / 5 * 60
      const status = record.status === 'REGULAR' ? 'Regular' : record.status === 'LATE' ? 'Atraso' : record.status === 'ABSENT' ? 'Falta' : 'Ajuste'
      return {
        id: record.id,
        subject: employee?.name ?? 'Colaborador',
        department: employee?.department ?? '',
        date: record.date,
        detail: category === 'hours'
          ? `Saldo demonstrativo ${balance >= 0 ? '+' : ''}${Math.round(balance / 60 * 100) / 100}h`
          : `${entry}–${exit} · ${record.punches.length} marcações`,
        status,
        value: category === 'hours' ? balance : record.status === 'LATE' ? 1 : record.status === 'ABSENT' ? 8 : 0,
      }
    })
    if (category === 'absenteeism') rows = rows.filter((row) => ['Falta', 'Atraso'].includes(row.status))
    if (category === 'hours') rows = rows.map((row) => ({ ...row, detail: `Saldo calculado a partir das marcações: ${row.detail}` }))
  } else if (category === 'leave') {
    rows = data.leaveRequests.map((request) => {
      const employee = employeeDetails(data, request.employeeId)
      return {
        id: request.id,
        subject: employee?.name ?? 'Colaborador',
        department: employee?.department ?? '',
        date: request.startDate,
        detail: `${request.type} · ${request.days} dias · até ${request.endDate}`,
        status: approvalLabel(request.status),
        value: request.days,
      }
    })
  } else {
    rows = data.benefitEnrollments.map((enrollment) => {
      const employee = employeeDetails(data, enrollment.employeeId)
      const plan = data.benefitPlans.find((candidate) => candidate.id === enrollment.planId)
      return {
        id: enrollment.id,
        subject: employee?.name ?? 'Colaborador',
        department: employee?.department ?? '',
        date: enrollment.startDate,
        detail: `${plan?.name ?? 'Benefício'} · ${plan?.provider ?? ''}`,
        status: enrollment.status === 'ACTIVE' ? 'Ativo' : enrollment.status === 'SUSPENDED' ? 'Suspenso' : 'Cancelado',
        value: plan?.monthlyValue ?? 0,
      }
    })
  }

  const usesDateRange = category !== 'employees' && category !== 'organization'
  return rows.filter((row) => (!usesDateRange || inRange(row.date, from, to)) && (!department || row.department === department))
}
