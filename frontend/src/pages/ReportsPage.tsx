import { useMemo, useState } from 'react'
import Button from '../components/ui/Button'
import DataTable from '../components/ui/DataTable'
import type { DataTableColumn } from '../components/ui/DataTable'
import { SelectField, TextField } from '../components/ui/FormControls'
import PageHeader from '../components/ui/PageHeader'
import { useDemoData } from '../context/DemoDataContext'
import { buildReportRows, reportCategories } from '../services/reportService'
import type { ReportCategory, ReportRow } from '../services/reportService'
import { downloadCsv, downloadExcel, formatDate, formatMoney, printPdf } from '../services/moduleUtils'

function escapeHtml(value: string) {
  return value.replace(/[&<>"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character] ?? character)
}

function ReportsPage() {
  const { data } = useDemoData()
  const [category, setCategory] = useState<ReportCategory>('employees')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [department, setDepartment] = useState('')
  const [notice, setNotice] = useState('')
  const definition = reportCategories.find((item) => item.value === category) ?? reportCategories[0]
  const rows = useMemo(() => buildReportRows(data, category, from, to, department), [data, category, department, from, to])
  const counts = rows.reduce<Record<string, number>>((accumulator, row) => {
    const key = row.department || 'Sem departamento'
    accumulator[key] = (accumulator[key] ?? 0) + 1
    return accumulator
  }, {})
  const chartRows = Object.entries(counts).sort((left, right) => right[1] - left[1]).slice(0, 7)
  const chartMaximum = Math.max(1, ...chartRows.map(([, value]) => value))

  const columns: DataTableColumn<ReportRow>[] = [
    { key: 'subject', header: 'REGISTRO', sortable: true },
    { key: 'department', header: 'DEPARTAMENTO', sortable: true },
    { key: 'date', header: 'DATA / COMPETÊNCIA', sortable: true, render: (row) => row.date ? formatDate(row.date) : '—' },
    { key: 'detail', header: 'DETALHE', sortable: true },
    { key: 'value', header: 'INDICADOR', sortable: true, render: (row) => ['payroll', 'employees', 'benefits'].includes(category) ? formatMoney(row.value) : row.value },
    { key: 'status', header: 'SITUAÇÃO', sortable: true },
  ]

  const departments = [...new Set(data.employees.map((employee) => employee.department))]

  function exportRows() {
    return rows.map((row) => [row.subject, row.department, row.date, row.detail, row.value, row.status])
  }

  const headings = ['Registro', 'Departamento', 'Data/competência', 'Detalhe', 'Indicador demonstrativo', 'Situação']

  function exportPdf() {
    const table = `<table><thead><tr>${headings.map((item) => `<th>${escapeHtml(item)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr><td>${escapeHtml(row.subject)}</td><td>${escapeHtml(row.department)}</td><td>${escapeHtml(row.date ? formatDate(row.date) : '—')}</td><td>${escapeHtml(row.detail)}</td><td>${escapeHtml(String(row.value))}</td><td>${escapeHtml(row.status)}</td></tr>`).join('')}</tbody></table>`
    if (!printPdf(`SistemaRH · ${definition.label}`, table)) {
      setNotice('O navegador bloqueou a janela de impressão. Permita pop-ups para gerar o PDF.')
      return
    }
    setNotice('Visualização para impressão/PDF aberta.')
  }

  return (
    <div className="module-page">
      <PageHeader eyebrow="ANÁLISE DE PESSOAS" title="Central de relatórios" description="Configure filtros, revise a prévia e exporte os dados demonstrativos." actions={<><Button variant="secondary" icon="bi-filetype-csv" onClick={() => { downloadCsv(`relatorio-${category}.csv`, headings, exportRows()); setNotice('Arquivo CSV demonstrativo gerado.') }}>CSV</Button><Button variant="secondary" icon="bi-file-earmark-excel" onClick={() => { downloadExcel(`relatorio-${category}.xls`, headings, exportRows()); setNotice('Planilha demonstrativa gerada.') }}>Excel</Button><Button variant="primary" icon="bi-file-earmark-pdf" onClick={exportPdf}>PDF / Imprimir</Button></>} />
      <div className="module-demo-note" role="note"><i className="bi bi-info-circle" aria-hidden="true" />Relatórios usam dados fictícios armazenados neste navegador. Indicadores não são oficiais.</div>
      <section className="module-section">
        <div className="module-section-header"><div><h2>Parâmetros do relatório</h2><p>Os filtros atualizam a prévia em tempo real.</p></div></div>
        <div className="module-section-content module-toolbar">
          <SelectField label="Categoria" value={category} onChange={(event) => setCategory(event.target.value as ReportCategory)} options={reportCategories} />
          <TextField label="Data inicial" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
          <TextField label="Data final" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
          <SelectField label="Departamento" value={department} onChange={(event) => setDepartment(event.target.value)} options={[{ value: '', label: 'Todos os departamentos' }, ...departments.map((item) => ({ value: item, label: item }))]} />
          <div className="module-toolbar-actions"><Button variant="secondary" icon="bi-arrow-counterclockwise" onClick={() => { setFrom(''); setTo(''); setDepartment(''); setNotice('Filtros removidos.') }}>Limpar filtros</Button></div>
        </div>
      </section>
      <div className="module-metrics">
        <div className="module-metric"><span>Categoria</span><strong>{definition.label}</strong></div>
        <div className="module-metric"><span>Registros na prévia</span><strong>{rows.length}</strong></div>
        <div className="module-metric"><span>Departamentos</span><strong>{chartRows.length}</strong></div>
        <div className="module-metric"><span>Filtro de período</span><strong>{from && to ? `${formatDate(from)} – ${formatDate(to)}` : 'Sem limite'}</strong></div>
      </div>
      {notice && <div className="module-notice" role="status"><span><i className="bi bi-check-circle" aria-hidden="true" /> {notice}</span><Button variant="quiet" size="sm" icon="bi-x" aria-label="Dispensar mensagem" onClick={() => setNotice('')} /></div>}
      {chartRows.length > 0 && <section className="module-section"><div className="module-section-header"><div><h2>Distribuição por departamento</h2><p>Contagem de registros na prévia atual.</p></div></div><div className="module-section-content module-chart-list" role="img" aria-label="Gráfico de registros por departamento">{chartRows.map(([name, value]) => <div className="module-chart-row" key={name}><span>{name}</span><div className="module-chart-track"><div className="module-chart-bar" style={{ width: `${value / chartMaximum * 100}%` }} /></div><strong className="module-chart-value">{value}</strong></div>)}</div></section>}
      <section className="module-section">
        <div className="module-section-header"><div><h2>Prévia · {definition.label}</h2><p>Todos os valores financeiros são apresentados somente para demonstração.</p></div></div>
        <DataTable rows={rows} columns={columns} rowKey={(row) => row.id} caption={`Prévia de relatório ${definition.label}`} searchLabel="Pesquisar na prévia" searchPlaceholder="Filtrar resultados..." filters={[{ id: 'status', label: 'Situação', options: [...new Set(rows.map((row) => row.status))].map((value) => ({ value, label: value })) }]} pageSize={10} emptyTitle="Nenhum resultado para os filtros" emptyDescription="Altere o período ou remova filtros para gerar a prévia." />
      </section>
    </div>
  )
}

export default ReportsPage
