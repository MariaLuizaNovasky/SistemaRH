import { lazy, Suspense, useMemo, useState } from 'react'
import Button from '../components/ui/Button'
import DataTable from '../components/ui/DataTable'
import type { DataTableColumn } from '../components/ui/DataTable'
import { ConfirmationDialog, DetailDrawer } from '../components/ui/Dialog'
import { TextField } from '../components/ui/FormControls'
import PageHeader from '../components/ui/PageHeader'
import StatusBadge from '../components/ui/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useDemoData } from '../context/DemoDataContext'
import { calculateDemonstrativePayroll } from '../services/payrollService'
import { createDemoId, downloadCsv, downloadExcel, formatCompetence, formatMoney, todayISO } from '../services/moduleUtils'
import type { ApprovalStatus, PayrollRecord } from '../types/demoData'
import type { EmployeeRecord } from '../types/employee'

const DocumentExportDialog = lazy(() => import('../components/documents/DocumentExportDialog'))

interface PayrollRow {
  id: string
  employeeId: string
  employeeName: string
  registration: string
  baseSalary: number
  overtime: number
  benefits: number
  inss: number
  irrf: number
  fgts: number
  net: number
  status: ApprovalStatus
}

function statusLabel(status: ApprovalStatus) {
  return ({ DRAFT: 'Rascunho', IN_REVIEW: 'Em conferência', APPROVED: 'Aprovada', REJECTED: 'Rejeitada', CLOSED: 'Fechada' })[status]
}

function statusTone(status: ApprovalStatus) {
  if (status === 'APPROVED' || status === 'CLOSED') return 'success' as const
  if (status === 'IN_REVIEW') return 'warning' as const
  if (status === 'REJECTED') return 'danger' as const
  return 'neutral' as const
}

function makeRecord(employee: EmployeeRecord, competence: string): PayrollRecord {
  const record: PayrollRecord = {
    id: createDemoId('payroll'),
    employeeId: employee.id,
    competence,
    baseSalary: employee.baseSalary,
    overtimeHours: 0,
    otherEarnings: 0,
    benefits: employee.benefits.length * 120,
    deductions: employee.benefits.length * 35,
    inss: 0,
    irrf: 0,
    fgts: 0,
    status: 'DRAFT',
    history: [{ date: todayISO(), description: 'Prévia demonstrativa gerada' }],
  }
  const calculated = calculateDemonstrativePayroll(employee, record)
  return {
    ...record,
    inss: calculated.inss,
    irrf: calculated.irrf,
    fgts: calculated.fgts,
    demonstrativeAmounts: {
      overtime: calculated.overtime,
      gross: calculated.gross,
      totalDeductions: calculated.gross - calculated.net,
      net: calculated.net,
    },
  }
}

function PayrollPage() {
  const { data, saveDemoData } = useDemoData()
  const { can } = useAuth()
  const [documentExportOpen, setDocumentExportOpen] = useState(false)
  const [competence, setCompetence] = useState('2026-12')
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('')
  const [flowAction, setFlowAction] = useState<'review' | 'approve' | 'close' | null>(null)
  const [notice, setNotice] = useState('')
  const records = data.payroll.filter((record) => record.competence === competence)
  const employees = data.employees.filter((employee) => employee.status === 'ATIVO')

  const rows = useMemo(() => records.flatMap((record) => {
    const employee = data.employees.find((candidate) => candidate.id === record.employeeId)
    if (!employee) return []
    const calculated = calculateDemonstrativePayroll(employee, record)
    return [{
      id: record.id,
      employeeId: employee.id,
      employeeName: employee.name,
      registration: employee.registration,
      baseSalary: calculated.baseSalary,
      overtime: calculated.overtime,
      benefits: calculated.benefits,
      inss: calculated.inss,
      irrf: calculated.irrf,
      fgts: calculated.fgts,
      net: calculated.net,
      status: record.status,
    }]
  }), [data.employees, records])

  const totals = rows.reduce((sum, row) => ({
    base: sum.base + row.baseSalary,
    net: sum.net + row.net,
    fgts: sum.fgts + row.fgts,
  }), { base: 0, net: 0, fgts: 0 })
  const allStatus = records.length ? records.every((record) => record.status === records[0].status) ? records[0].status : 'IN_REVIEW' : 'DRAFT'
  const selectedRecord = records.find((record) => record.employeeId === selectedEmployeeId)
  const selectedEmployee = data.employees.find((employee) => employee.id === selectedEmployeeId)
  const selectedCalc = selectedRecord && selectedEmployee ? calculateDemonstrativePayroll(selectedEmployee, selectedRecord) : null

  const columns: DataTableColumn<PayrollRow>[] = [
    { key: 'employeeName', header: 'COLABORADOR', sortable: true, searchValue: (row) => `${row.employeeName} ${row.registration}` },
    { key: 'baseSalary', header: 'SALÁRIO BASE', sortable: true, render: (row) => formatMoney(row.baseSalary) },
    { key: 'overtime', header: 'HORAS EXTRAS', sortable: true, render: (row) => `${formatMoney(row.overtime)} (${records.find((record) => record.employeeId === row.employeeId)?.overtimeHours ?? 0}h)` },
    { key: 'benefits', header: 'BENEFÍCIOS', sortable: true, render: (row) => formatMoney(row.benefits) },
    { key: 'inss', header: 'INSS*', sortable: true, render: (row) => formatMoney(row.inss) },
    { key: 'irrf', header: 'IRRF*', sortable: true, render: (row) => formatMoney(row.irrf) },
    { key: 'fgts', header: 'FGTS*', sortable: true, render: (row) => formatMoney(row.fgts) },
    { key: 'net', header: 'LÍQUIDO DEMO.', sortable: true, render: (row) => <strong>{formatMoney(row.net)}</strong> },
    { key: 'status', header: 'SITUAÇÃO', sortable: true, render: (row) => <StatusBadge tone={statusTone(row.status)}>{statusLabel(row.status)}</StatusBadge> },
    { key: 'id', header: 'AÇÕES', render: (row) => <Button size="sm" variant="quiet" icon="bi-eye" aria-label={`Consultar folha de ${row.employeeName}`} onClick={() => setSelectedEmployeeId(row.employeeId)} /> },
  ]

  function ensureCompetence(value: string) {
    if (!/^\d{4}-\d{2}$/.test(value)) return
    const current = data.payroll.filter((record) => record.competence === value)
    if (current.length) {
      setCompetence(value)
      return
    }
    const newRecords = employees.map((employee) => makeRecord(employee, value))
    if (!saveDemoData({ ...data, payroll: [...data.payroll, ...newRecords] })) {
      setNotice('Não foi possível criar a prévia da competência. Verifique o aviso de armazenamento.')
      return
    }
    setCompetence(value)
    setNotice(`Prévia demonstrativa de ${formatCompetence(value)} criada.`)
  }

  function saveEntry(values: FormData) {
    if (!selectedRecord || !selectedEmployee) return
    if (selectedRecord.status === 'CLOSED') {
      setNotice('A folha fechada não permite alterações nesta demonstração.')
      return
    }
    const baseSalary = Number(values.get('baseSalary'))
    const overtimeHours = Number(values.get('overtimeHours'))
    const otherEarnings = Number(values.get('otherEarnings'))
    const benefits = Number(values.get('benefits'))
    const deductions = Number(values.get('deductions'))
    if (baseSalary <= 0 || overtimeHours < 0 || otherEarnings < 0 || benefits < 0 || deductions < 0) {
      setNotice('Informe valores iguais ou maiores que zero.')
      return
    }
    const updated: PayrollRecord = {
      ...selectedRecord,
      baseSalary,
      overtimeHours,
      otherEarnings,
      benefits,
      deductions,
      history: [{ date: todayISO(), description: 'Lançamentos demonstrativos atualizados' }, ...selectedRecord.history],
    }
    const calculated = calculateDemonstrativePayroll(selectedEmployee, updated)
    const payroll = data.payroll.map((record) => record.id === updated.id
      ? {
        ...updated,
        inss: calculated.inss,
        irrf: calculated.irrf,
        fgts: calculated.fgts,
        demonstrativeAmounts: {
          overtime: calculated.overtime,
          gross: calculated.gross,
          totalDeductions: calculated.gross - calculated.net,
          net: calculated.net,
        },
      }
      : record)
    if (!saveDemoData({ ...data, payroll })) {
      setNotice('Não foi possível salvar os lançamentos. Verifique o aviso de armazenamento.')
      return
    }
    setNotice(`Lançamentos de ${selectedEmployee.name} atualizados.`)
  }

  function transitionFlow() {
    if (!flowAction || !records.length) return
    const nextStatus: ApprovalStatus = flowAction === 'review' ? 'IN_REVIEW' : flowAction === 'approve' ? 'APPROVED' : 'CLOSED'
    const description = flowAction === 'review' ? 'Folha enviada para conferência' : flowAction === 'approve' ? 'Folha aprovada' : 'Folha fechada'
    const payroll = data.payroll.map((record) => record.competence === competence
      ? { ...record, status: nextStatus, history: [{ date: todayISO(), description }, ...record.history] }
      : record)
    if (!saveDemoData({ ...data, payroll })) {
      setNotice('Não foi possível atualizar o fluxo da folha. Verifique o aviso de armazenamento.')
      return
    }
    setNotice(`${description} para ${formatCompetence(competence)}.`)
    setFlowAction(null)
  }

  function exportRows() {
    return rows.map((row) => [row.registration, row.employeeName, row.baseSalary, row.overtime, row.benefits, row.inss, row.irrf, row.fgts, row.net, statusLabel(row.status)])
  }

  function exportCsv() {
    downloadCsv(`folha-${competence}.csv`, ['Matrícula', 'Colaborador', 'Salário base', 'Horas extras', 'Benefícios', 'INSS demonstrativo', 'IRRF demonstrativo', 'FGTS demonstrativo', 'Líquido demonstrativo', 'Situação'], exportRows())
    setNotice('Arquivo CSV demonstrativo gerado.')
  }

  function exportExcel() {
    downloadExcel(`folha-${competence}.xls`, ['Matrícula', 'Colaborador', 'Salário base', 'Horas extras', 'Benefícios', 'INSS demonstrativo', 'IRRF demonstrativo', 'FGTS demonstrativo', 'Líquido demonstrativo', 'Situação'], exportRows())
    setNotice('Planilha demonstrativa gerada.')
  }

  return (
    <div className="module-page">
      <PageHeader eyebrow="ADMINISTRAÇÃO DE PESSOAL" title="Folha de pagamento" description="Conferência e histórico de pagamentos em ambiente demonstrativo." actions={<><Button variant="secondary" icon="bi-file-earmark-spreadsheet" onClick={exportCsv}>Exportar CSV</Button><Button variant="secondary" icon="bi-file-earmark-excel" onClick={exportExcel}>Excel</Button>{can('manage-payroll') && <Button variant="primary" icon="bi-file-earmark-pdf" onClick={() => setDocumentExportOpen(true)}>Documentos PDF</Button>}</>} />
      <div className="module-demo-note" role="note"><i className="bi bi-exclamation-triangle" aria-hidden="true" /><strong>Valores e encargos são demonstrativos, não representam cálculo de folha nem validação trabalhista.</strong></div>
      <div className="module-toolbar">
        <TextField label="Competência" type="month" value={competence} onChange={(event) => ensureCompetence(event.target.value)} />
        <div className="module-toolbar-actions">
          {allStatus === 'DRAFT' && <Button variant="primary" icon="bi-play" onClick={() => setFlowAction('review')}>Iniciar conferência</Button>}
          {allStatus === 'IN_REVIEW' && <Button variant="primary" icon="bi-check2" onClick={() => setFlowAction('approve')}>Aprovar folha</Button>}
          {allStatus === 'APPROVED' && <Button variant="primary" icon="bi-lock" onClick={() => setFlowAction('close')}>Fechar competência</Button>}
          {can('manage-payroll') && <Button variant="quiet" icon="bi-printer" onClick={() => setDocumentExportOpen(true)}>Documentos PDF</Button>}
        </div>
      </div>
      <div className="module-metrics">
        <div className="module-metric"><span>Competência</span><strong>{formatCompetence(competence)}</strong></div>
        <div className="module-metric"><span>Colaboradores</span><strong>{rows.length}</strong></div>
        <div className="module-metric"><span>Total base</span><strong>{formatMoney(totals.base)}</strong></div>
        <div className="module-metric"><span>Líquido demonstrativo</span><strong>{formatMoney(totals.net)}</strong></div>
        <div className="module-metric"><span>FGTS demonstrativo</span><strong>{formatMoney(totals.fgts)}</strong></div>
      </div>
      {notice && <div className="module-notice" role="status"><span><i className="bi bi-check-circle" aria-hidden="true" /> {notice}</span><Button variant="quiet" size="sm" icon="bi-x" aria-label="Dispensar mensagem" onClick={() => setNotice('')} /></div>}

      <section className="module-section">
        <div className="module-section-header"><div><h2>Prévia por colaborador</h2><p>Proventos, descontos e valores líquidos da competência selecionada.</p></div><StatusBadge tone={statusTone(allStatus)}>{statusLabel(allStatus)}</StatusBadge></div>
        <DataTable rows={rows} columns={columns} rowKey={(row) => row.id} caption={`Folha demonstrativa ${competence}`} searchLabel="Pesquisar colaboradores na folha" searchPlaceholder="Nome ou matrícula..." filters={[{ id: 'status', label: 'Situação', options: [{ value: 'DRAFT', label: 'Rascunho' }, { value: 'IN_REVIEW', label: 'Conferência' }, { value: 'APPROVED', label: 'Aprovada' }, { value: 'CLOSED', label: 'Fechada' }] }]} pageSize={8} emptyTitle="Nenhum lançamento nesta competência" emptyDescription="Selecione outro mês ou gere uma prévia demonstrativa." />
      </section>

      <section className="module-section">
        <div className="module-section-header"><div><h2>Histórico de pagamentos</h2><p>Competências geradas nesta demonstração.</p></div></div>
        <div className="module-table-wrap"><table className="ui-table"><thead><tr><th>COMPETÊNCIA</th><th>COLABORADORES</th><th>VALOR LÍQUIDO DEMONSTRATIVO</th><th>STATUS</th></tr></thead><tbody>
          {[...new Set(data.payroll.map((record) => record.competence))].sort().reverse().map((period) => {
            const periodRecords = data.payroll.filter((record) => record.competence === period)
            const net = periodRecords.reduce((sum, record) => {
              const employee = data.employees.find((candidate) => candidate.id === record.employeeId)
              return sum + (employee ? calculateDemonstrativePayroll(employee, record).net : 0)
            }, 0)
            return <tr key={period}><td><button className="module-text-button" type="button" onClick={() => setCompetence(period)}>{formatCompetence(period)}</button></td><td>{periodRecords.length}</td><td>{formatMoney(net)}</td><td><StatusBadge tone={statusTone(periodRecords[0]?.status ?? 'DRAFT')}>{statusLabel(periodRecords[0]?.status ?? 'DRAFT')}</StatusBadge></td></tr>
          })}
        </tbody></table></div>
      </section>

      <DetailDrawer open={Boolean(selectedRecord && selectedEmployee && selectedCalc)} onClose={() => setSelectedEmployeeId('')} title={selectedEmployee?.name ?? 'Folha individual'} description={selectedEmployee ? `${selectedEmployee.registration} · ${formatCompetence(competence)}` : undefined} footer={selectedRecord?.status !== 'CLOSED' ? <Button variant="primary" onClick={() => {
        const form = document.getElementById('payroll-entry-form')
        if (form instanceof HTMLFormElement) saveEntry(new FormData(form))
      }}>Salvar lançamentos</Button> : undefined}>
        {selectedCalc && selectedRecord && (
          <form id="payroll-entry-form" className="module-detail-content">
            <p className="module-demo-note">Todos os valores abaixo são simulados e não possuem validade trabalhista.</p>
            <div className="module-form-grid">
              <TextField name="baseSalary" label="Salário base demonstrativo" type="number" min="1" defaultValue={selectedCalc.baseSalary} disabled={selectedRecord.status === 'CLOSED'} />
              <TextField name="overtimeHours" label="Horas extras" type="number" min="0" step="0.5" defaultValue={selectedCalc.overtimeHours} disabled={selectedRecord.status === 'CLOSED'} />
              <TextField name="otherEarnings" label="Outros proventos" type="number" min="0" defaultValue={selectedCalc.otherEarnings} disabled={selectedRecord.status === 'CLOSED'} />
              <TextField name="benefits" label="Benefícios (provento)" type="number" min="0" defaultValue={selectedCalc.benefits} disabled={selectedRecord.status === 'CLOSED'} />
              <TextField name="deductions" label="Descontos diversos" type="number" min="0" defaultValue={selectedCalc.deductions} disabled={selectedRecord.status === 'CLOSED'} />
              <div><span className="ui-form-label">Horas extras</span><strong>{formatMoney(selectedCalc.overtime)}</strong></div>
            </div>
            <dl className="module-payroll-breakdown">
              <div><dt>Proventos brutos demonstrativos</dt><dd>{formatMoney(selectedCalc.gross)}</dd></div>
              <div><dt>INSS demonstrativo</dt><dd>{formatMoney(selectedCalc.inss)}</dd></div>
              <div><dt>IRRF demonstrativo</dt><dd>{formatMoney(selectedCalc.irrf)}</dd></div>
              <div><dt>FGTS demonstrativo (informativo)</dt><dd>{formatMoney(selectedCalc.fgts)}</dd></div>
              <div><dt>Descontos diversos</dt><dd>{formatMoney(selectedCalc.deductions)}</dd></div>
              <div className="module-payroll-total"><dt>Salário líquido demonstrativo</dt><dd>{formatMoney(selectedCalc.net)}</dd></div>
            </dl>
            <h3>Histórico individual</h3>
            <ul>{selectedRecord.history.map((item, index) => <li key={`${item.date}-${index}`}>{item.date} · {item.description}</li>)}</ul>
          </form>
        )}
      </DetailDrawer>
      <ConfirmationDialog open={flowAction !== null} onClose={() => setFlowAction(null)} onConfirm={transitionFlow} title={flowAction === 'close' ? 'Fechar folha' : flowAction === 'approve' ? 'Aprovar folha' : 'Iniciar conferência'} message={`Confirmar esta etapa da folha de ${formatCompetence(competence)}? Esta operação altera somente os dados demonstrativos locais.`} confirmLabel="Confirmar etapa" tone="primary" />
      {can('manage-payroll') && documentExportOpen && <Suspense fallback={<div className="module-notice" role="status">Carregando ferramentas de documentos…</div>}><DocumentExportDialog open area="payroll" data={data} defaultEmployeeId={selectedEmployeeId} defaultCompetence={competence} onClose={() => setDocumentExportOpen(false)} onNotice={setNotice} /></Suspense>}
    </div>
  )
}

export default PayrollPage
