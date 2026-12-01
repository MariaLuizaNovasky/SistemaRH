import { useMemo, useState } from 'react'
import Button from '../components/ui/Button'
import DataTable from '../components/ui/DataTable'
import type { DataTableColumn } from '../components/ui/DataTable'
import Dialog, { ConfirmationDialog } from '../components/ui/Dialog'
import { DateField, SelectField, TextField } from '../components/ui/FormControls'
import PageHeader from '../components/ui/PageHeader'
import StatusBadge from '../components/ui/StatusBadge'
import { useDemoData } from '../context/DemoDataContext'
import { createDemoId, downloadCsv, formatDate, todayISO } from '../services/moduleUtils'
import type { ApprovalStatus, LeaveRequest } from '../types/demoData'

type LeaveTab = 'requests' | 'calendar' | 'balances' | 'history'

function requestTone(status: ApprovalStatus) {
  if (status === 'APPROVED') return 'success' as const
  if (status === 'IN_REVIEW') return 'warning' as const
  if (status === 'REJECTED') return 'danger' as const
  return 'neutral' as const
}

function requestLabel(status: ApprovalStatus) {
  return ({ DRAFT: 'Rascunho', IN_REVIEW: 'Pendente', APPROVED: 'Aprovada', REJECTED: 'Rejeitada', CLOSED: 'Encerrada' })[status]
}

function differenceInDays(start: string, end: string) {
  const first = new Date(`${start}T00:00:00Z`).getTime()
  const last = new Date(`${end}T00:00:00Z`).getTime()
  return Math.max(1, Math.floor((last - first) / 86400000) + 1)
}

function LeavePage() {
  const { data, saveDemoData } = useDemoData()
  const [tab, setTab] = useState<LeaveTab>('requests')
  const [competence, setCompetence] = useState('2027-01')
  const [formOpen, setFormOpen] = useState(false)
  const [decision, setDecision] = useState<{ id: string; status: 'APPROVED' | 'REJECTED' } | null>(null)
  const [notice, setNotice] = useState('')
  const today = todayISO()
  const activeEmployees = data.employees.filter((employee) => employee.status === 'ATIVO')

  const rows = data.leaveRequests.map((request) => {
    const employee = data.employees.find((item) => item.id === request.employeeId)
    return {
      ...request,
      employeeName: employee?.name ?? 'Colaborador',
      department: employee?.department ?? '',
    }
  })

  const columns: DataTableColumn<typeof rows[number]>[] = [
    { key: 'employeeName', header: 'COLABORADOR', sortable: true },
    { key: 'department', header: 'DEPARTAMENTO', sortable: true },
    { key: 'type', header: 'TIPO', sortable: true },
    { key: 'startDate', header: 'INÍCIO', sortable: true, render: (row) => formatDate(row.startDate) },
    { key: 'endDate', header: 'TÉRMINO', sortable: true, render: (row) => formatDate(row.endDate) },
    { key: 'days', header: 'DIAS', sortable: true },
    { key: 'medicalDocument', header: 'ATESTADO', sortable: true, render: (row) => row.medicalDocument ? <StatusBadge tone="info">Anexado</StatusBadge> : '—' },
    { key: 'status', header: 'SITUAÇÃO', sortable: true, render: (row) => <StatusBadge tone={requestTone(row.status)}>{requestLabel(row.status)}</StatusBadge> },
    { key: 'id', header: 'AÇÕES', render: (row) => row.status === 'IN_REVIEW' ? <div className="module-inline-actions"><Button size="sm" variant="secondary" onClick={() => setDecision({ id: row.id, status: 'APPROVED' })}>Aprovar</Button><Button size="sm" variant="quiet" onClick={() => setDecision({ id: row.id, status: 'REJECTED' })}>Rejeitar</Button></div> : null },
  ]

  const filters = useMemo(() => [
    { id: 'department', label: 'Departamento', options: [...new Set(data.employees.map((employee) => employee.department))].map((value) => ({ value, label: value })) },
    { id: 'status', label: 'Situação', options: [{ value: 'IN_REVIEW', label: 'Pendentes' }, { value: 'APPROVED', label: 'Aprovadas' }, { value: 'REJECTED', label: 'Rejeitadas' }] },
    { id: 'type', label: 'Tipo', options: [...new Set(data.leaveRequests.map((request) => request.type))].map((value) => ({ value, label: value })) },
  ], [data.employees, data.leaveRequests])

  const [year, month] = competence.split('-').map(Number)
  const daysInMonth = new Date(year, month, 0).getDate()
  const firstWeekday = new Date(year, month - 1, 1).getDay()
  const calendarDays: Array<number | null> = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)]
  const upcomingRequests = data.leaveRequests.filter((request) => request.startDate >= today && request.status !== 'REJECTED').length
  const pendingRequests = data.leaveRequests.filter((request) => request.status === 'IN_REVIEW').length
  const lowBalances = activeEmployees.filter((employee) => employee.vacationBalance <= 5)

  function submitRequest(form: HTMLFormElement) {
    const values = new FormData(form)
    const employeeId = String(values.get('employeeId') ?? '')
    const type = String(values.get('type') ?? '')
    const startDate = String(values.get('startDate') ?? '')
    const endDate = String(values.get('endDate') ?? '')
    const reason = String(values.get('reason') ?? '').trim()
    const medicalDocument = values.get('medicalDocument') === 'on'
    const employee = data.employees.find((item) => item.id === employeeId)
    if (!employee || !type || !startDate || !endDate || endDate < startDate || !reason) {
      setNotice('Confira colaborador, período e justificativa da solicitação.')
      return
    }
    const years = Number(startDate.slice(0, 4))
    const hireYear = Number(employee.hireDate.slice(0, 4))
    const accrualPeriod = type === 'Férias'
      ? `${employee.hireDate.slice(8, 10)}/${employee.hireDate.slice(5, 7)}/${Math.max(hireYear, years - 1)} – ${employee.hireDate.slice(8, 10)}/${employee.hireDate.slice(5, 7)}/${years}`
      : 'N/A'
    const request: LeaveRequest = {
      id: createDemoId('leave'),
      employeeId,
      type,
      startDate,
      endDate,
      days: differenceInDays(startDate, endDate),
      status: 'IN_REVIEW',
      accrualPeriod,
      concessionPeriod: type === 'Férias' ? `${accrualPeriod.split(' – ')[0]} – ${accrualPeriod.split(' – ')[1]}` : 'N/A',
      medicalDocument,
      reason,
      history: [{ date: today, description: 'Solicitação enviada para aprovação' }],
    }
    if (!saveDemoData({ ...data, leaveRequests: [...data.leaveRequests, request] })) {
      setNotice('Não foi possível salvar a solicitação. Verifique o aviso de armazenamento.')
      return
    }
    setFormOpen(false)
    setNotice(`${type} solicitadas para ${employee.name}.`)
  }

  function decideRequest() {
    if (!decision) return
    const request = data.leaveRequests.find((item) => item.id === decision.id)
    if (!request) return
    const leaveRequests = data.leaveRequests.map((item) => item.id === request.id
      ? { ...item, status: decision.status, history: [{ date: today, description: decision.status === 'APPROVED' ? 'Solicitação aprovada' : 'Solicitação rejeitada' }, ...item.history] }
      : item)
    const employees = decision.status === 'APPROVED' && request.type === 'Férias'
      ? data.employees.map((employee) => employee.id === request.employeeId
        ? { ...employee, vacationBalance: Math.max(0, employee.vacationBalance - request.days), history: [{ date: today, description: `Férias programadas: ${request.days} dias`, author: 'SistemaRH' }, ...employee.history] }
        : employee)
      : data.employees
    if (!saveDemoData({ ...data, leaveRequests, employees })) {
      setNotice('Não foi possível atualizar a solicitação. Verifique o aviso de armazenamento.')
      return
    }
    setNotice(`Solicitação ${decision.status === 'APPROVED' ? 'aprovada' : 'rejeitada'}; histórico atualizado.`)
    setDecision(null)
  }

  const calendarItems = data.leaveRequests.filter((request) => request.startDate.startsWith(competence) && request.status !== 'REJECTED')
  const history = data.leaveRequests.flatMap((request) => {
    const employee = data.employees.find((item) => item.id === request.employeeId)
    return request.history.map((item, index) => ({ ...item, employeeName: employee?.name ?? 'Colaborador', type: request.type, id: `${request.id}-${index}` }))
  }).sort((left, right) => right.date.localeCompare(left.date))

  return (
    <div className="module-page">
      <PageHeader eyebrow="AUSÊNCIAS E LICENÇAS" title="Férias e ausências" description="Planeje períodos de descanso e acompanhe solicitações e afastamentos." actions={<><Button variant="secondary" icon="bi-download" onClick={() => {
        downloadCsv('ferias-e-ausencias.csv', ['Colaborador', 'Departamento', 'Tipo', 'Início', 'Término', 'Dias', 'Situação'], rows.map((row) => [row.employeeName, row.department, row.type, row.startDate, row.endDate, row.days, requestLabel(row.status)]))
        setNotice('Relatório demonstrativo de ausências exportado.')
      }}>Exportar lista</Button><Button variant="primary" icon="bi-plus-lg" onClick={() => setFormOpen(true)}>Nova solicitação</Button></>} />
      <div className="module-demo-note" role="note"><i className="bi bi-info-circle" aria-hidden="true" />Saldo e períodos são demonstrativos; valide regras de férias, afastamentos e documentação antes de uso real.</div>
      <div className="module-metrics">
        <div className="module-metric"><span>Solicitações pendentes</span><strong>{pendingRequests}</strong></div>
        <div className="module-metric"><span>Períodos futuros</span><strong>{upcomingRequests}</strong></div>
        <div className="module-metric"><span>Baixo saldo demonstrativo</span><strong>{lowBalances.length}</strong></div>
        <div className="module-metric"><span>Férias no calendário</span><strong>{calendarItems.filter((request) => request.type === 'Férias').length}</strong></div>
      </div>
      {lowBalances.length > 0 && <div className="module-demo-note"><i className="bi bi-exclamation-circle" aria-hidden="true" />Atenção demonstrativa: {lowBalances.map((employee) => `${employee.name} (${employee.vacationBalance} dias)`).join(', ')} com saldo baixo.</div>}
      {notice && <div className="module-notice" role="status"><span><i className="bi bi-check-circle" aria-hidden="true" /> {notice}</span><Button variant="quiet" size="sm" icon="bi-x" aria-label="Dispensar mensagem" onClick={() => setNotice('')} /></div>}
      <div className="module-toolbar"><TextField label="Mês do calendário" type="month" value={competence} onChange={(event) => setCompetence(event.target.value)} /><nav className="module-settings-nav" aria-label="Visualizações de férias e ausências">{([['requests', 'Solicitações'], ['calendar', 'Calendário'], ['balances', 'Saldos'], ['history', 'Histórico']] as Array<[LeaveTab, string]>).map(([id, label]) => <button key={id} type="button" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}</nav></div>
      {tab === 'requests' && <section className="module-section"><div className="module-section-header"><div><h2>Solicitações e afastamentos</h2><p>Férias, licenças e ausências registradas.</p></div></div><DataTable rows={rows} columns={columns} rowKey={(row) => row.id} caption="Solicitações de férias e ausências" searchLabel="Pesquisar solicitações" filters={filters} pageSize={8} emptyTitle="Nenhuma solicitação encontrada" /></section>}
      {tab === 'calendar' && <section className="module-section"><div className="module-section-header"><div><h2>Calendário de ausências</h2><p>Programações e afastamentos por data.</p></div></div><div className="module-section-content module-table-wrap"><div className="module-calendar" role="grid" aria-label={`Calendário de ausências ${competence}`}>{['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => <strong className="module-calendar-day" key={day} role="columnheader">{day}</strong>)}{calendarDays.map((day, index) => {const date = day ? `${competence}-${String(day).padStart(2, '0')}` : ''; const events = calendarItems.filter((request) => request.startDate === date); return <div key={`${day ?? 'blank'}-${index}`} className="module-calendar-day" role="gridcell">{day && <strong>{day}</strong>}{events.map((request) => <span className="module-calendar-event" key={request.id} title={`${request.type} · até ${formatDate(request.endDate)}`}>{data.employees.find((employee) => employee.id === request.employeeId)?.name.split(' ')[0]} · {request.type}</span>)}</div>})}</div></div></section>}
      {tab === 'balances' && <section className="module-section"><div className="module-section-header"><div><h2>Saldos e períodos</h2><p>Informações fictícias de períodos aquisitivos e concessivos.</p></div></div><DataTable rows={activeEmployees.map((employee) => ({ id: employee.id, name: employee.name, department: employee.department, balance: employee.vacationBalance, accrual: `${employee.hireDate.slice(8, 10)}/${employee.hireDate.slice(5, 7)} – ${employee.hireDate.slice(8, 10)}/${employee.hireDate.slice(5, 7)}`, concession: employee.vacationBalance <= 5 ? 'Alerta: saldo baixo' : 'Em acompanhamento' }))} columns={[{ key: 'name', header: 'COLABORADOR', sortable: true }, { key: 'department', header: 'DEPARTAMENTO', sortable: true }, { key: 'balance', header: 'SALDO DEMONSTRATIVO', sortable: true, render: (row) => `${row.balance} dias` }, { key: 'accrual', header: 'PERÍODO AQUISITIVO' }, { key: 'concession', header: 'PERÍODO CONCESSIVO', render: (row) => <StatusBadge tone={row.concession.startsWith('Alerta') ? 'warning' : 'info'}>{row.concession}</StatusBadge> }]} rowKey={(row) => row.id} caption="Saldos demonstrativos de férias" searchLabel="Pesquisar saldos" filters={filters.slice(0, 1)} pageSize={8} /></section>}
      {tab === 'history' && <section className="module-section"><div className="module-section-header"><div><h2>Histórico de ausências</h2><p>Solicitações e decisões registradas.</p></div></div><div className="module-section-content"><ol className="module-history-list">{history.map((item) => <li key={item.id}><time>{formatDate(item.date)}</time><strong>{item.description}</strong><span>{item.employeeName} · {item.type}</span></li>)}</ol></div></section>}

      <Dialog open={formOpen} onClose={() => setFormOpen(false)} title="Nova solicitação de ausência" description="A solicitação será registrada como pendente." className="module-form-dialog" footer={<><Button variant="secondary" onClick={() => setFormOpen(false)}>Cancelar</Button><Button variant="primary" onClick={() => { const form = document.getElementById('leave-request-form'); if (form instanceof HTMLFormElement) form.requestSubmit() }}>Enviar solicitação</Button></>}>
        <form id="leave-request-form" className="module-form-grid" onSubmit={(event) => { event.preventDefault(); submitRequest(event.currentTarget) }}>
          <SelectField name="employeeId" label="Colaborador" required options={activeEmployees.map((employee) => ({ value: employee.id, label: employee.name }))} />
          <SelectField name="type" label="Tipo de ausência" required options={data.settings.hr.absenceTypes.map((type) => ({ value: type, label: type }))} />
          <DateField name="startDate" label="Data de início" required />
          <DateField name="endDate" label="Data de término" required />
          <TextField name="reason" label="Justificativa" required className="span-two" />
          <label className="module-toggle span-two"><input name="medicalDocument" type="checkbox" /><span>Atestado médico anexado (apenas sinalização demonstrativa)</span></label>
        </form>
      </Dialog>
      <ConfirmationDialog open={decision !== null} onClose={() => setDecision(null)} onConfirm={decideRequest} title={decision?.status === 'APPROVED' ? 'Aprovar solicitação' : 'Rejeitar solicitação'} message="Confirme a decisão. A aprovação de férias atualiza o saldo demonstrativo e preserva o histórico." confirmLabel="Confirmar decisão" tone={decision?.status === 'REJECTED' ? 'danger' : 'primary'} />
    </div>
  )
}

export default LeavePage
