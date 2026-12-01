export function formatMoney(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

export function formatDate(value: string) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(new Date(`${value}T12:00:00`))
}

export function formatCompetence(value: string) {
  const [year, month] = value.split('-')
  if (!year || !month) return value
  return new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })
    .format(new Date(Number(year), Number(month) - 1, 1))
}

export function todayISO() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function createDemoId(prefix: string) {
  return `${prefix}-${window.crypto.randomUUID()}`
}

function escapeCsv(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`
}

export function downloadCsv(filename: string, headings: string[], rows: Array<Array<string | number>>) {
  const content = [headings, ...rows]
    .map((row) => row.map(escapeCsv).join(';'))
    .join('\r\n')
  downloadBlob(filename, `\uFEFF${content}`, 'text/csv;charset=utf-8')
}

export function downloadExcel(filename: string, headings: string[], rows: Array<Array<string | number>>) {
  const cell = (value: string | number) => `<td>${String(value).replace(/[&<>"]/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
  })[character] ?? character)}</td>`
  const html = `<html><head><meta charset="utf-8"></head><body><table><thead><tr>${headings.map(cell).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map(cell).join('')}</tr>`).join('')}</tbody></table></body></html>`
  downloadBlob(filename, `\uFEFF${html}`, 'application/vnd.ms-excel;charset=utf-8')
}

function downloadBlob(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function printPdf(title: string, content: string) {
  const printWindow = window.open('', '_blank')
  if (!printWindow) return false
  printWindow.opener = null
  printWindow.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${title}</title><style>body{font:12px Arial,sans-serif;color:#1d2b39;margin:28px}h1{font-size:20px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:7px;border:1px solid #d3dbe2}th{background:#f3f5f7}@media print{body{margin:12mm}}</style></head><body><h1>${title}</h1>${content}</body></html>`)
  printWindow.document.close()
  printWindow.focus()
  printWindow.print()
  return true
}
