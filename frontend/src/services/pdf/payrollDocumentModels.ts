import type { DemoData, PayrollRecord } from '../../types/demoData'
import type { EmployeeRecord } from '../../types/employee'
import { getPdfCompany } from './documentLayout'
import type { PdfCompany } from './documentLayout'

export interface PayrollDocumentLine {
  code: string
  description: string
  reference: string
  earnings: number | null
  deductions: number | null
}

export interface PayslipDocumentModel {
  company: PdfCompany
  branch: string
  employee: EmployeeRecord
  record: PayrollRecord
  lines: PayrollDocumentLine[]
  totals: {
    salaryBase: number
    earnings: number | null
    deductions: number | null
    net: number | null
    inss: number
    irrf: number
    fgts: number
  }
}

export interface ConsolidatedPayrollRow {
  employee: EmployeeRecord
  record: PayrollRecord
  salaryBase: number
  earnings: number | null
  deductions: number | null
  net: number | null
  employerCharges: number | null
}

export interface ConsolidatedPayrollModel {
  company: PdfCompany
  branch: string
  competence: string
  rows: ConsolidatedPayrollRow[]
  totals: {
    salaryBase: number
    earnings: number | null
    deductions: number | null
    net: number | null
    employerCharges: number | null
  }
}

export function buildPayslipModel(data: DemoData, employeeId: string, competence: string, branch: string): PayslipDocumentModel {
  const record = data.payroll.find((item) => item.employeeId === employeeId && item.competence === competence)
  const employee = data.employees.find((item) => item.id === employeeId)
  if (!record || !employee) throw new Error('Não há dados de folha para o colaborador e competência selecionados.')

  const lines: PayrollDocumentLine[] = [
    { code: '—', description: 'Salário base', reference: 'Competência', earnings: record.baseSalary, deductions: 0 },
  ]
  if (record.overtimeHours > 0) {
    lines.push({ code: '—', description: 'Horas extras demonstrativas', reference: `${record.overtimeHours} h`, earnings: record.demonstrativeAmounts?.overtime ?? null, deductions: 0 })
  }
  if (record.otherEarnings > 0) {
    lines.push({ code: '—', description: 'Outros proventos', reference: '—', earnings: record.otherEarnings, deductions: 0 })
  }
  if (record.benefits > 0) {
    lines.push({ code: '—', description: 'Benefícios demonstrativos', reference: '—', earnings: record.benefits, deductions: 0 })
  }
  if (record.inss > 0) {
    lines.push({ code: '—', description: 'INSS demonstrativo', reference: '—', earnings: 0, deductions: record.inss })
  }
  if (record.irrf > 0) {
    lines.push({ code: '—', description: 'IRRF demonstrativo', reference: '—', earnings: 0, deductions: record.irrf })
  }
  if (record.deductions > 0) {
    lines.push({ code: '—', description: 'Outros descontos', reference: '—', earnings: 0, deductions: record.deductions })
  }

  return {
    company: getPdfCompany(data),
    branch,
    employee,
    record,
    lines,
    totals: {
      salaryBase: record.baseSalary,
      earnings: record.demonstrativeAmounts?.gross ?? null,
      deductions: record.demonstrativeAmounts?.totalDeductions ?? null,
      net: record.demonstrativeAmounts?.net ?? null,
      inss: record.inss,
      irrf: record.irrf,
      fgts: record.fgts,
    },
  }
}

export function buildConsolidatedPayrollModel(
  data: DemoData,
  competence: string,
  employeeIds: string[],
  department: string,
  branch: string,
): ConsolidatedPayrollModel {
  const allowedIds = new Set(employeeIds)
  const rows = data.payroll
    .filter((record) => record.competence === competence && (!allowedIds.size || allowedIds.has(record.employeeId)))
    .flatMap((record) => {
      const employee = data.employees.find((item) => item.id === record.employeeId)
      if (!employee || (department && employee.department !== department)) return []
      return [{
        employee,
        record,
        salaryBase: record.baseSalary,
        earnings: record.demonstrativeAmounts?.gross ?? null,
        deductions: record.demonstrativeAmounts?.totalDeductions ?? null,
        net: record.demonstrativeAmounts?.net ?? null,
        employerCharges: Number.isFinite(record.fgts) ? record.fgts : null,
      }]
    })
  if (!rows.length) throw new Error('Não há lançamentos para compor a folha consolidada com os filtros selecionados.')
  const sumAvailable = (values: Array<number | null>) => values.every((value) => value !== null)
    ? values.reduce<number>((sum, value) => sum + (value ?? 0), 0)
    : null
  const totals = {
    salaryBase: rows.reduce((sum, row) => sum + row.salaryBase, 0),
    earnings: sumAvailable(rows.map((row) => row.earnings)),
    deductions: sumAvailable(rows.map((row) => row.deductions)),
    net: sumAvailable(rows.map((row) => row.net)),
    employerCharges: sumAvailable(rows.map((row) => row.employerCharges)),
  }

  return {
    company: getPdfCompany(data),
    branch,
    competence,
    rows,
    totals,
  }
}
