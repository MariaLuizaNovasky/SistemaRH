import { jsPDF } from 'jspdf'
import { drawDocumentFooter } from './pdf/documentLayout'
import { buildConsolidatedPayrollModel, buildPayslipModel } from './pdf/payrollDocumentModels'
import { writeConsolidatedPayroll, writePayslip } from './pdf/payrollDocumentRenderer'
import { buildTimeSheetDocumentModel } from './pdf/timeSheetDocumentModel'
import { writeTimeSheet } from './pdf/timeSheetDocumentRenderer'
import type { DemoData } from '../types/demoData'
import type { EmployeeRecord } from '../types/employee'

export type PayrollPdfKind = 'payslip' | 'consolidated'

function createPdf(orientation: 'portrait' | 'landscape') {
  return new jsPDF({ orientation, unit: 'mm', format: 'a4', compress: true })
}

function toBytes(pdf: jsPDF, issuedAt: Date) {
  drawDocumentFooter(pdf, issuedAt)
  return new Uint8Array(pdf.output('arraybuffer'))
}

export function payrollPdfFilename(employee: EmployeeRecord, competence: string) {
  const registration = employee.registration.replace(/[^\w-]/g, '')
  return `Holerite_${registration}_${competence}.pdf`
}

export function timeSheetPdfFilename(employee: EmployeeRecord, competence: string) {
  const registration = employee.registration.replace(/[^\w-]/g, '')
  return `EspelhoPonto_${registration}_${competence}.pdf`
}

export function generatePayslipPdf(data: DemoData, employeeId: string, competence: string, branch: string, issuedAt = new Date()) {
  const model = buildPayslipModel(data, employeeId, competence, branch)
  const pdf = createPdf('portrait')
  writePayslip(pdf, model)
  return toBytes(pdf, issuedAt)
}

export function generateConsolidatedPayrollPdf(
  data: DemoData,
  competence: string,
  employeeIds: string[],
  department: string,
  branch: string,
  issuedAt = new Date(),
) {
  const model = buildConsolidatedPayrollModel(data, competence, employeeIds, department, branch)
  const pdf = createPdf('landscape')
  writeConsolidatedPayroll(pdf, model)
  return toBytes(pdf, issuedAt)
}

export function generateCombinedPayslipsPdf(
  data: DemoData,
  employeeIds: string[],
  competence: string,
  branch: string,
  issuedAt = new Date(),
) {
  if (!employeeIds.length) throw new Error('Selecione ao menos um colaborador para gerar os holerites.')
  const pdf = createPdf('portrait')
  employeeIds.forEach((employeeId, index) => {
    if (index > 0) pdf.addPage('a4', 'portrait')
    writePayslip(pdf, buildPayslipModel(data, employeeId, competence, branch))
  })
  return toBytes(pdf, issuedAt)
}

export function generateTimeSheetPdf(
  data: DemoData,
  employeeId: string,
  from: string,
  to: string,
  branch: string,
  issuedAt = new Date(),
) {
  const employee = data.employees.find((item) => item.id === employeeId)
  if (!employee) throw new Error('O colaborador selecionado não está disponível.')
  const pdf = createPdf('landscape')
  writeTimeSheet(pdf, buildTimeSheetDocumentModel(data, employee, from, to, branch))
  return toBytes(pdf, issuedAt)
}

export function generateCombinedTimeSheetsPdf(
  data: DemoData,
  employeeIds: string[],
  from: string,
  to: string,
  branch: string,
  issuedAt = new Date(),
) {
  if (!employeeIds.length) throw new Error('Selecione ao menos um colaborador para gerar os espelhos de ponto.')
  const pdf = createPdf('landscape')
  employeeIds.forEach((employeeId, index) => {
    const employee = data.employees.find((item) => item.id === employeeId)
    if (!employee) throw new Error('Um colaborador selecionado não está mais disponível.')
    if (index > 0) pdf.addPage('a4', 'landscape')
    writeTimeSheet(pdf, buildTimeSheetDocumentModel(data, employee, from, to, branch))
  })
  return toBytes(pdf, issuedAt)
}

export function downloadPdf(filename: string, bytes: Uint8Array) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export function printPdfBytes(bytes: Uint8Array) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
  const printWindow = window.open(url, '_blank')
  if (!printWindow) {
    URL.revokeObjectURL(url)
    throw new Error('O navegador bloqueou a janela de impressão. Permita pop-ups para imprimir o documento.')
  }
  printWindow.opener = null
  printWindow.addEventListener('load', () => printWindow.print(), { once: true })
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
