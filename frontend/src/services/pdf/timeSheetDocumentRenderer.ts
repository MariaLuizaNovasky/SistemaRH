import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { formatDate } from '../moduleUtils'
import { drawContinuationHeader, drawDocumentHeader, drawField, drawSectionTitle, pdfTableStyles } from './documentLayout'
import type { TimeSheetDocumentModel } from './timeSheetDocumentModel'
import { formatMinutesAsHours } from './timeSheetDocumentModel'

const margin = 10

function formatDuration(minutes: number | null) {
  if (minutes === null) return '—'
  const hours = Math.floor(minutes / 60)
  const remainder = Math.abs(minutes % 60)
  return `${hours}:${String(remainder).padStart(2, '0')}`
}

function formatSignedDuration(minutes: number | null) {
  return minutes === null ? '—' : formatMinutesAsHours(minutes)
}

export function writeTimeSheet(pdf: jsPDF, model: TimeSheetDocumentModel) {
  const reference = `${formatDate(model.from)} – ${formatDate(model.to)}`
  const { company, branch, employee, weeklyHours } = model
  let y = drawDocumentHeader(pdf, company, branch, 'Espelho mensal de ponto', reference)
  const pageWidth = pdf.internal.pageSize.getWidth()
  const contentWidth = pageWidth - margin * 2
  y += 5
  drawSectionTitle(pdf, 'Identificação e jornada', margin, y, contentWidth)
  const colWidth = contentWidth / 4
  drawField(pdf, 'Colaborador', employee.name, margin, y + 7, colWidth - 3)
  drawField(pdf, 'Matrícula', employee.registration, margin + colWidth, y + 7, colWidth - 3)
  drawField(pdf, 'Cargo', employee.position, margin + colWidth * 2, y + 7, colWidth - 3)
  drawField(pdf, 'Departamento', employee.department, margin + colWidth * 3, y + 7, colWidth - 3)
  drawField(pdf, 'Admissão', formatDate(employee.hireDate), margin, y + 21, colWidth - 3)
  drawField(pdf, 'Jornada contratual', employee.workSchedule || 'Não informada', margin + colWidth, y + 21, colWidth - 3)
  drawField(pdf, 'Carga horária semanal', weeklyHours === null ? 'Não disponível nos registros do período' : `${weeklyHours} h`, margin + colWidth * 2, y + 21, colWidth - 3)
  drawField(pdf, 'Competência', reference, margin + colWidth * 3, y + 21, colWidth - 3)

  const tableStart = y + 37
  const body = model.days.map((day) => [
    formatDate(day.date),
    day.weekday,
    day.punches.ENTRY,
    day.punches.BREAK_START,
    day.punches.BREAK_END,
    day.punches.EXIT,
    formatDuration(day.expectedMinutes),
    formatDuration(day.workedMinutes),
    formatDuration(day.balanceMinutes === null ? null : Math.max(0, day.balanceMinutes)),
    formatDuration(day.balanceMinutes === null ? null : Math.max(0, -day.balanceMinutes)),
    formatSignedDuration(day.balanceMinutes),
    `${day.status}${day.observations === '—' ? '' : ` · ${day.observations}`}`,
  ])
  autoTable(pdf, {
    ...pdfTableStyles,
    styles: { ...pdfTableStyles.styles, fontSize: 5.5, cellPadding: 1.3 },
    startY: tableStart,
    margin: { top: 42, bottom: 20, left: margin, right: margin },
    head: [['Data', 'Dia', 'Entrada(s)', 'Saída intervalo(s)', 'Retorno(s)', 'Saída(s)', 'Previstas', 'Trabalhadas', 'Extras', 'Déficit', 'Saldo diário', 'Observações']],
    body,
    columnStyles: {
      0: { cellWidth: 19 },
      1: { cellWidth: 12 },
      2: { cellWidth: 20 },
      3: { cellWidth: 21 },
      4: { cellWidth: 18 },
      5: { cellWidth: 18 },
      6: { cellWidth: 17, halign: 'right' },
      7: { cellWidth: 18, halign: 'right' },
      8: { cellWidth: 15, halign: 'right' },
      9: { cellWidth: 15, halign: 'right' },
      10: { cellWidth: 17, halign: 'right' },
      11: { cellWidth: 'auto' },
    },
    headStyles: { ...pdfTableStyles.headStyles, halign: 'center', fontSize: 5.4 },
    rowPageBreak: 'avoid',
    willDrawPage: ({ pageNumber }) => {
      if (pageNumber > 1) drawContinuationHeader(pdf, company, branch, 'Espelho mensal de ponto', reference)
    },
  })

  let summaryY = (pdf as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? tableStart
  if (summaryY + 57 > pdf.internal.pageSize.getHeight() - 18) {
    pdf.addPage()
    drawContinuationHeader(pdf, company, branch, 'Espelho mensal de ponto', reference)
    summaryY = 48
  }
  summaryY += 7
  drawSectionTitle(pdf, 'Resumo do período · demonstrativo', margin, summaryY, contentWidth)
  summaryY += 8
  const summaryWidth = contentWidth / 4
  drawField(pdf, 'Horas previstas conhecidas', model.totals.expectedMinutes === null ? 'Não disponível' : formatDuration(model.totals.expectedMinutes), margin, summaryY, summaryWidth - 3)
  drawField(pdf, 'Horas trabalhadas registradas', model.totals.workedMinutes === null ? 'Não disponível' : formatDuration(model.totals.workedMinutes), margin + summaryWidth, summaryY, summaryWidth - 3)
  drawField(pdf, 'Horas extras registradas', formatDuration(model.totals.overtimeMinutes), margin + summaryWidth * 2, summaryY, summaryWidth - 3)
  drawField(pdf, 'Déficit registrado', formatDuration(model.totals.deficitMinutes), margin + summaryWidth * 3, summaryY, summaryWidth - 3)
  summaryY += 14
  drawField(pdf, 'Atrasos registrados', String(model.totals.lateCount), margin, summaryY, summaryWidth - 3)
  drawField(pdf, 'Faltas registradas', String(model.totals.absenceCount), margin + summaryWidth, summaryY, summaryWidth - 3)
  drawField(pdf, 'Saldo anterior do banco', 'Não disponível nos dados', margin + summaryWidth * 2, summaryY, summaryWidth - 3)
  drawField(pdf, 'Movimentação do período', model.totals.bankMovementMinutes === null ? 'Não disponível' : formatMinutesAsHours(model.totals.bankMovementMinutes), margin + summaryWidth * 3, summaryY, summaryWidth - 3)
  summaryY += 14
  drawField(pdf, 'Saldo atualizado do banco', 'Não disponível sem saldo anterior', margin, summaryY, summaryWidth - 3)
  drawField(pdf, 'Feriados e ausências', 'Conforme dados locais cadastrados', margin + summaryWidth, summaryY, summaryWidth * 2 - 3)
  summaryY += 18
  const signatureWidth = (contentWidth - 24) / 2
  pdf.setDrawColor(91, 105, 118)
  pdf.setLineWidth(0.25)
  pdf.line(margin + 4, summaryY + 8, margin + 4 + signatureWidth, summaryY + 8)
  pdf.line(margin + 20 + signatureWidth, summaryY + 8, margin + 20 + signatureWidth * 2, summaryY + 8)
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(7)
  pdf.setTextColor(91, 105, 118)
  pdf.text('Assinatura do colaborador', margin + 4 + signatureWidth / 2, summaryY + 13, { align: 'center' })
  pdf.text('Assinatura do responsável pelo RH', margin + 20 + signatureWidth * 1.5, summaryY + 13, { align: 'center' })
  pdf.setFont('helvetica', 'italic')
  pdf.setFontSize(6.5)
  pdf.text('Assinaturas manuscritas · sem assinatura digital', margin, summaryY + 19)
}
