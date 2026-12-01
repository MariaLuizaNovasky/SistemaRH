import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { formatCompetence, formatDate, formatMoney } from '../moduleUtils'
import { drawContinuationHeader, drawDocumentHeader, drawField, drawSectionTitle, pdfTableStyles } from './documentLayout'
import type { ConsolidatedPayrollModel, PayslipDocumentModel } from './payrollDocumentModels'

const margin = 12

function formatAmount(value: number | null) {
  return value === null ? 'Não disponível' : formatMoney(value)
}

function referenceDate(competence: string) {
  return `Competência ${formatCompetence(competence)}`
}

export function writePayslip(pdf: jsPDF, model: PayslipDocumentModel) {
  const { employee, record, company, branch, totals } = model
  const reference = referenceDate(record.competence)
  let y = drawDocumentHeader(pdf, company, branch, 'Demonstrativo de pagamento', reference)
  const pageWidth = pdf.internal.pageSize.getWidth()
  const contentWidth = pageWidth - margin * 2
  y += 6
  drawSectionTitle(pdf, 'Dados do colaborador', margin, y, contentWidth)
  const colWidth = contentWidth / 3
  drawField(pdf, 'Nome completo', employee.name, margin, y + 7, colWidth - 4)
  drawField(pdf, 'Matrícula', employee.registration, margin + colWidth, y + 7, colWidth - 4)
  drawField(pdf, 'Admissão', formatDate(employee.hireDate), margin + colWidth * 2, y + 7, colWidth - 4)
  drawField(pdf, 'Cargo', employee.position, margin, y + 21, colWidth - 4)
  drawField(pdf, 'Departamento', employee.department, margin + colWidth, y + 21, colWidth - 4)
  drawField(pdf, 'Situação da folha', record.status, margin + colWidth * 2, y + 21, colWidth - 4)

  const tableStart = y + 37
  autoTable(pdf, {
    ...pdfTableStyles,
    startY: tableStart,
    margin: { top: 42, bottom: 20, left: margin, right: margin },
    head: [['Cód. rubrica', 'Descrição', 'Referência', 'Vencimentos', 'Descontos']],
    body: model.lines.map((line) => [
      line.code,
      line.description,
      line.reference,
      line.earnings === null ? 'Não disponível' : line.earnings === 0 ? '—' : formatMoney(line.earnings),
      line.deductions === null ? 'Não disponível' : line.deductions === 0 ? '—' : formatMoney(line.deductions),
    ]),
    columnStyles: {
      0: { cellWidth: 22, halign: 'center' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 27, halign: 'center' },
      3: { cellWidth: 38, halign: 'right' },
      4: { cellWidth: 38, halign: 'right' },
    },
    headStyles: { ...pdfTableStyles.headStyles, halign: 'center' },
    willDrawPage: ({ pageNumber }) => {
      if (pageNumber > 1) drawContinuationHeader(pdf, company, branch, 'Demonstrativo de pagamento', reference)
    },
  })

  let summaryY = (pdf as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? tableStart + 20
  const pageHeight = pdf.internal.pageSize.getHeight()
  if (summaryY + 53 > pageHeight - 18) {
    pdf.addPage()
    drawContinuationHeader(pdf, company, branch, 'Demonstrativo de pagamento', reference)
    summaryY = 48
  }
  summaryY += 8
  drawSectionTitle(pdf, 'Resumo financeiro demonstrativo', margin, summaryY, contentWidth)
  summaryY += 8
  drawField(pdf, 'Total de vencimentos', formatAmount(totals.earnings), margin, summaryY, colWidth - 4)
  drawField(pdf, 'Total de descontos', formatAmount(totals.deductions), margin + colWidth, summaryY, colWidth - 4)
  drawField(pdf, 'Salário base', formatMoney(totals.salaryBase), margin + colWidth * 2, summaryY, colWidth - 4)
  summaryY += 15
  pdf.setFillColor(239, 243, 247)
  pdf.setDrawColor(31, 55, 76)
  pdf.setLineWidth(0.35)
  pdf.rect(margin, summaryY - 5, contentWidth, 13, 'FD')
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(10)
  pdf.setTextColor(24, 45, 66)
  pdf.text('LÍQUIDO A RECEBER · DEMONSTRATIVO', margin + 4, summaryY + 3)
  pdf.text(formatAmount(totals.net), pageWidth - margin - 4, summaryY + 3, { align: 'right' })
  summaryY += 19
  drawField(pdf, 'Base de cálculo INSS', 'Não disponível nos dados da folha', margin, summaryY, colWidth - 4)
  drawField(pdf, 'Base de cálculo FGTS', 'Não disponível nos dados da folha', margin + colWidth, summaryY, colWidth - 4)
  drawField(pdf, 'Base de cálculo IRRF', 'Não disponível nos dados da folha', margin + colWidth * 2, summaryY, colWidth - 4)
  summaryY += 14
  drawField(pdf, 'FGTS da competência · encargo patronal informativo', formatMoney(totals.fgts), margin, summaryY, colWidth)
  drawField(pdf, 'Faixa de IRRF', 'Não disponível nos dados da folha', margin + colWidth, summaryY, colWidth)
  pdf.setFont('helvetica', 'italic')
  pdf.setFontSize(6.5)
  pdf.setTextColor(91, 105, 118)
  pdf.text('O FGTS patronal é informativo e não compõe os descontos do colaborador. Códigos e rubricas detalhadas não estão cadastrados para todos os lançamentos.', margin, summaryY + 12, { maxWidth: contentWidth })
}

export function writeConsolidatedPayroll(pdf: jsPDF, model: ConsolidatedPayrollModel) {
  const reference = referenceDate(model.competence)
  const { company, branch, rows, totals } = model
  drawDocumentHeader(pdf, company, branch, 'Folha de pagamento consolidada', reference)
  const pageWidth = pdf.internal.pageSize.getWidth()
  const contentWidth = pageWidth - margin * 2
  const body = rows.map((row) => [
    formatCompetence(row.record.competence),
    row.employee.registration,
    row.employee.name,
    row.employee.department,
    formatMoney(row.salaryBase),
    formatAmount(row.earnings),
    formatAmount(row.deductions),
    formatAmount(row.net),
    row.employerCharges === null ? '—' : formatMoney(row.employerCharges),
  ])
  body.push([
    '',
    '',
    'TOTAL GERAL',
    '',
    formatMoney(totals.salaryBase),
    formatAmount(totals.earnings),
    formatAmount(totals.deductions),
    formatAmount(totals.net),
    formatAmount(totals.employerCharges),
  ])
  autoTable(pdf, {
    ...pdfTableStyles,
    startY: 52,
    margin: { top: 42, bottom: 20, left: margin, right: margin },
    head: [['Competência', 'Matrícula', 'Nome do colaborador', 'Departamento', 'Salário base', 'Proventos', 'Descontos', 'Líquido', 'FGTS patronal*']],
    body,
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 22 },
      2: { cellWidth: 42 },
      3: { cellWidth: 33 },
      4: { cellWidth: 31, halign: 'right' },
      5: { cellWidth: 31, halign: 'right' },
      6: { cellWidth: 31, halign: 'right' },
      7: { cellWidth: 31, halign: 'right' },
      8: { cellWidth: 'auto', halign: 'right' },
    },
    headStyles: { ...pdfTableStyles.headStyles, halign: 'center' },
    didParseCell: (hook) => {
      if (hook.section === 'body' && hook.row.index === body.length - 1) {
        hook.cell.styles.fontStyle = 'bold'
        hook.cell.styles.fillColor = [235, 239, 243]
      }
    },
    willDrawPage: ({ pageNumber }) => {
      if (pageNumber > 1) drawContinuationHeader(pdf, company, branch, 'Folha de pagamento consolidada', reference)
    },
  })
  const noteY = (pdf as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY
  if (noteY && noteY < pdf.internal.pageSize.getHeight() - 22) {
    pdf.setFont('helvetica', 'italic')
    pdf.setFontSize(7)
    pdf.setTextColor(91, 105, 118)
    pdf.text('* FGTS patronal apresentado separadamente e sem compor os descontos; outros encargos não estão disponíveis. Valores demonstrativos.', margin, noteY + 6, { maxWidth: contentWidth })
  }
}
