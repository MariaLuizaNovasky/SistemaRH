import type { jsPDF } from 'jspdf'
import type { DemoData } from '../../types/demoData'

const ink: [number, number, number] = [31, 45, 59]
const muted: [number, number, number] = [91, 105, 118]
const navy: [number, number, number] = [24, 45, 66]
const line: [number, number, number] = [189, 198, 207]

export interface PdfCompany {
  brand: string
  legalName: string
  taxId: string
  address: string
  phone: string
  email: string
  logoDataUrl?: string | null
}

export function getPdfCompany(data: DemoData): PdfCompany {
  return {
    ...data.settings.company,
    logoDataUrl: data.settings.company.logoDataUrl ?? null,
  }
}

export function drawDocumentHeader(
  pdf: jsPDF,
  company: PdfCompany,
  branch: string,
  title: string,
  reference: string,
  compact = false,
) {
  const width = pdf.internal.pageSize.getWidth()
  const height = pdf.internal.pageSize.getHeight()
  pdf.setFillColor(255, 255, 255)
  pdf.rect(0, 0, width, height, 'F')
  pdf.setTextColor(...navy)
  pdf.setDrawColor(...line)
  pdf.setLineWidth(0.25)

  const markX = 12
  const markY = 10
  const companyX = company.logoDataUrl ? 36 : 12
  if (company.logoDataUrl) {
    const format = company.logoDataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG'
    const image = pdf.getImageProperties(company.logoDataUrl)
    const scale = Math.min(20 / image.width, 12 / image.height)
    const imageWidth = image.width * scale
    const imageHeight = image.height * scale
    pdf.addImage(company.logoDataUrl, format, markX, markY + (12 - imageHeight) / 2, imageWidth, imageHeight, undefined, 'FAST')
  } else {
    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(11)
    pdf.text(company.brand || 'SistemaRH', markX, 12)
  }

  pdf.setFont('helvetica', 'bold')
  let companyNameFontSize = compact ? 8 : 9
  const companyName = company.legalName || company.brand || 'Empresa'
  pdf.setFontSize(companyNameFontSize)
  const companyNameWidth = width - companyX - 14
  while (pdf.getTextWidth(companyName) > companyNameWidth && companyNameFontSize > 6) {
    companyNameFontSize -= 0.5
    pdf.setFontSize(companyNameFontSize)
  }
  pdf.text(companyName, companyX, company.logoDataUrl ? 12 : 17)
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(7)
  pdf.setTextColor(...muted)
  const companyLine = [
    company.taxId ? `CNPJ ${company.taxId}` : '',
    company.address,
    branch ? `Unidade: ${branch}` : '',
  ].filter(Boolean).join(' · ')
  pdf.text(pdf.splitTextToSize(companyLine, width - companyX - 14).slice(0, 2), companyX, company.logoDataUrl ? 17 : 21)

  const titleY = compact ? 31 : 34
  pdf.setDrawColor(...line)
  pdf.line(12, 27, width - 12, 27)
  pdf.setTextColor(...navy)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(compact ? 9 : 12)
  pdf.text(title, 12, titleY)
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(8)
  pdf.setTextColor(...muted)
  pdf.text(reference, 12, titleY + 5)
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(7)
  pdf.text('DEMONSTRATIVO · DADOS SIMULADOS', width - 12, titleY, { align: 'right' })
  return compact ? 40 : 44
}

export function drawSectionTitle(pdf: jsPDF, label: string, x: number, y: number, width: number) {
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(8)
  pdf.setTextColor(...navy)
  pdf.text(label.toLocaleUpperCase('pt-BR'), x, y)
  pdf.setDrawColor(...line)
  pdf.setLineWidth(0.2)
  pdf.line(x, y + 1.5, x + width, y + 1.5)
}

export function drawField(pdf: jsPDF, label: string, value: string, x: number, y: number, maxWidth: number) {
  pdf.setFont('helvetica', 'normal')
  pdf.setFontSize(6.5)
  pdf.setTextColor(...muted)
  pdf.text(label.toLocaleUpperCase('pt-BR'), x, y)
  pdf.setFont('helvetica', 'bold')
  pdf.setTextColor(...ink)
  let fontSize = 8
  pdf.setFontSize(fontSize)
  let lines = pdf.splitTextToSize(value || '—', maxWidth)
  while (lines.length > 3 && fontSize > 6) {
    fontSize -= 0.5
    pdf.setFontSize(fontSize)
    lines = pdf.splitTextToSize(value || '—', maxWidth)
  }
  pdf.text(lines, x, y + 4)
}

export function drawDocumentFooter(pdf: jsPDF, issuedAt: Date) {
  const totalPages = pdf.getNumberOfPages()
  const issueText = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(issuedAt)
  for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
    pdf.setPage(pageNumber)
    const width = pdf.internal.pageSize.getWidth()
    const height = pdf.internal.pageSize.getHeight()
    pdf.setDrawColor(...line)
    pdf.setLineWidth(0.2)
    pdf.line(12, height - 14, width - 12, height - 14)
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(7)
    pdf.setTextColor(...muted)
    pdf.text(`Emitido em ${issueText} · Documento demonstrativo`, 12, height - 9)
    pdf.text(`Página ${pageNumber} de ${totalPages}`, width - 12, height - 9, { align: 'right' })
  }
}

export function drawContinuationHeader(pdf: jsPDF, company: PdfCompany, branch: string, title: string, reference: string) {
  return drawDocumentHeader(pdf, company, branch, title, reference, true)
}

export const pdfTableStyles = {
  theme: 'grid' as const,
  styles: {
    font: 'helvetica',
    fontSize: 7,
    textColor: ink,
    cellPadding: 2,
    lineColor: line,
    lineWidth: 0.15,
    overflow: 'linebreak' as const,
    valign: 'middle' as const,
  },
  headStyles: {
    fillColor: [235, 239, 243] as [number, number, number],
    textColor: navy,
    fontStyle: 'bold' as const,
  },
  alternateRowStyles: {
    fillColor: [249, 250, 251] as [number, number, number],
  },
}
