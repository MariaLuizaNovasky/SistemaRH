import type { EmployeeRecord } from '../types/employee'
import type { PayrollRecord } from '../types/demoData'

export function calculateDemonstrativePayroll(employee: EmployeeRecord, record?: PayrollRecord) {
  const baseSalary = record?.baseSalary ?? employee.baseSalary
  const overtimeHours = record?.overtimeHours ?? 0
  const hourlyRate = baseSalary / 220
  const overtime = Math.round(hourlyRate * 1.5 * overtimeHours * 100) / 100
  const otherEarnings = record?.otherEarnings ?? 0
  const benefits = record?.benefits ?? employee.benefits.length * 120
  const deductions = record?.deductions ?? employee.benefits.length * 35
  const inss = Math.round(baseSalary * 0.08 * 100) / 100
  const irrf = Math.round(Math.max(0, baseSalary - 2500) * 0.05 * 100) / 100
  const fgts = Math.round(baseSalary * 0.08 * 100) / 100
  const gross = baseSalary + overtime + otherEarnings + benefits
  const net = gross - inss - irrf - deductions
  return { baseSalary, overtimeHours, overtime, otherEarnings, benefits, deductions, inss, irrf, fgts, gross, net }
}
