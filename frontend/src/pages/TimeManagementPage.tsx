import { lazy, Suspense, useMemo, useState } from 'react'
import Button from '../components/ui/Button'
import DataTable from '../components/ui/DataTable'
import type { DataTableColumn } from '../components/ui/DataTable'
import Dialog, { ConfirmationDialog } from '../components/ui/Dialog'
import { DateField, SelectField, TextField } from '../components/ui/FormControls'
import PageHeader from '../components/ui/PageHeader'
import StatusBadge from '../components/ui/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useDemoData } from '../context/DemoDataContext'
import { createDemoId, downloadCsv, formatDate, todayISO } from '../services/moduleUtils'
import type { ApprovalStatus, TimeAdjustment, TimePunch, TimePunchKind, WorkSchedule } from '../types/demoData'

const DocumentExportDialog = lazy(() => import('../components/documents/DocumentExportDialog'))

type TimeTab = 'mirror' | 'calendar' | 'adjustments' | 'schedules' | 'history'
type PunchEntryTab = 'register' | 'search'
interface TimeRow {
  id: string
  employeeName: string
  department: string
  date: string
  entry: string
  exit: string
  workedMinutes: number
  balanceMinutes: number
  status: string
}

function toMinutes(value: string) {
  const [hours, minutes] = value.split(':').map(Number)
  return (hours ?? 0) * 60 + (minutes ?? 0)
}

function workedMinutes(record: TimePunch) {
  const entry = record.punches.find((punch) => punch.kind === 'ENTRY')?.time
  const exit = record.punches.find((punch) => punch.kind === 'EXIT')?.time
  if (!entry || !exit) return 0
  const breakStart = record.punches.find((punch) => punch.kind === 'BREAK_START')?.time
  const breakEnd = record.punches.find((punch) => punch.kind === 'BREAK_END')?.time
  return Math.max(0, toMinutes(exit) - toMinutes(entry) - (breakStart && breakEnd ? toMinutes(breakEnd) - toMinutes(breakStart) : 0))
}

function approvalLabel(status: ApprovalStatus) {
  return ({ DRAFT: 'Rascunho', IN_REVIEW: 'Pendente', APPROVED: 'Aprovada', REJECTED: 'Rejeitada', CLOSED: 'Fechada' })[status]
}

function TimeManagementPage() {
  const { data, saveDemoData } = useDemoData()
  const { can } = useAuth()
  const [documentExportOpen, setDocumentExportOpen] = useState(false)
  const [tab, setTab] = useState<TimeTab>('mirror')
  const [punchEntryTab, setPunchEntryTab] = useState<PunchEntryTab>('register')
  const [employeeSearch, setEmployeeSearch] = useState('')
  const [competence, setCompetence] = useState('2026-12')
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('employee-008')
  const [adjustmentOpen, setAdjustmentOpen] = useState(false)
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [editingSchedule, setEditingSchedule] = useState<WorkSchedule | null>(null)
  const [confirmAction, setConfirmAction] = useState<{ type: 'adjustment' | 'schedule' | 'close'; id: string; action: 'approve' | 'reject' | 'inactivate' | 'close' } | null>(null)
  const [notice, setNotice] = useState('')
  const today = todayISO()
  const activeEmployees = data.employees.filter((employee) => employee.status === 'ATIVO')
  const normalizedEmployeeSearch = employeeSearch.trim().toLocaleLowerCase('pt-BR')
  const employeeSearchResults = normalizedEmployeeSearch
    ? activeEmployees.filter((employee) => (
      `${employee.name} ${employee.registration ?? ''}`
        .toLocaleLowerCase('pt-BR')
        .includes(normalizedEmployeeSearch)
    ))
    : []
  const selectedEmployee = data.employees.find((employee) => employee.id === selectedEmployeeId)
  const todayPunch = data.timePunches.find((record) => record.employeeId === selectedEmployeeId && record.date === today)
  const lastKind = todayPunch?.punches.at(-1)?.kind
  const nextPunch: TimePunchKind | null = !todayPunch?.punches.length ? 'ENTRY'
    : lastKind === 'ENTRY' ? 'BREAK_START'
      : lastKind === 'BREAK_START' ? 'BREAK_END'
        : lastKind === 'BREAK_END' ? 'EXIT' : null
  const isPeriodClosed = data.closedTimePeriods.includes(competence)

  const records = data.timePunches.filter((record) => record.date.startsWith(competence))
  const rows: TimeRow[] = records.flatMap((record) => {
    const employee = data.employees.find((candidate) => candidate.id === record.employeeId)
    if (!employee) return []
    const schedule = data.schedules.find((candidate) => candidate.id === record.scheduleId)
    const minutes = workedMinutes(record)
    const target = (schedule?.weeklyHours ?? 40) / 5 * 60
    return [{
      id: record.id,
      employeeName: employee.name,
      department: employee.department,
      date: record.date,
      entry: record.punches.find((punch) => punch.kind === 'ENTRY')?.time ?? '—',
      exit: record.punches.find((punch) => punch.kind === 'EXIT')?.time ?? '—',
      workedMinutes: minutes,
      balanceMinutes: minutes ? minutes - target : 0,
      status: record.status,
    }]
  })

  const columns: DataTableColumn<TimeRow>[] = [
    { key: 'employeeName', header: 'COLABORADOR', sortable: true },
    { key: 'department', header: 'DEPARTAMENTO', sortable: true },
    { key: 'date', header: 'DATA', sortable: true, render: (row) => formatDate(row.date) },
    { key: 'entry', header: 'ENTRADA', sortable: true },
    { key: 'exit', header: 'SAÍDA', sortable: true },
    { key: 'workedMinutes', header: 'HORAS TRABALHADAS', sortable: true, render: (row) => `${Math.floor(row.workedMinutes / 60)}h ${row.workedMinutes % 60}m` },
    { key: 'balanceMinutes', header: 'BANCO DE HORAS', sortable: true, render: (row) => `${row.balanceMinutes >= 0 ? '+' : ''}${Math.round(row.balanceMinutes / 60 * 10) / 10}h` },
    { key: 'status', header: 'OCORRÊNCIA', sortable: true, render: (row) => <StatusBadge tone={row.status === 'REGULAR' ? 'success' : row.status === 'LATE' ? 'warning' : 'danger'}>{row.status === 'REGULAR' ? 'Regular' : row.status === 'LATE' ? 'Atraso' : row.status === 'ABSENT' ? 'Falta' : 'Ajuste'}</StatusBadge> },
  ]

  const adjustmentRows = data.timeAdjustments.map((adjustment) => ({
    ...adjustment,
    employeeName: data.employees.find((employee) => employee.id === adjustment.employeeId)?.name ?? 'Colaborador',
    department: data.employees.find((employee) => employee.id === adjustment.employeeId)?.department ?? '',
  }))
  const adjustmentColumns: DataTableColumn<typeof adjustmentRows[number]>[] = [
    { key: 'employeeName', header: 'COLABORADOR', sortable: true },
    { key: 'department', header: 'DEPARTAMENTO', sortable: true },
    { key: 'date', header: 'DATA', sortable: true, render: (row) => formatDate(row.date) },
    { key: 'requestedTime', header: 'HORÁRIO SOLICITADO', sortable: true },
    { key: 'reason', header: 'JUSTIFICATIVA', sortable: true },
    { key: 'status', header: 'SITUAÇÃO', sortable: true, render: (row) => <StatusBadge tone={row.status === 'APPROVED' ? 'success' : row.status === 'REJECTED' ? 'danger' : 'warning'}>{approvalLabel(row.status)}</StatusBadge> },
    { key: 'id', header: 'AÇÕES', render: (row) => row.status === 'IN_REVIEW' ? <div className="module-inline-actions"><Button size="sm" variant="secondary" onClick={() => setConfirmAction({ type: 'adjustment', id: row.id, action: 'approve' })}>Aprovar</Button><Button size="sm" variant="quiet" onClick={() => setConfirmAction({ type: 'adjustment', id: row.id, action: 'reject' })}>Rejeitar</Button></div> : null },
  ]
  const scheduleColumns: DataTableColumn<WorkSchedule>[] = [
    { key: 'name', header: 'ESCALA', sortable: true },
    { key: 'start', header: 'ENTRADA', sortable: true },
    { key: 'end', header: 'SAÍDA', sortable: true },
    { key: 'breakMinutes', header: 'INTERVALO', sortable: true, render: (row) => `${row.breakMinutes} min` },
    { key: 'weeklyHours', header: 'CARGA SEMANAL', sortable: true, render: (row) => `${row.weeklyHours}h` },
    { key: 'status', header: 'SITUAÇÃO', sortable: true, render: (row) => <StatusBadge tone={row.status === 'ACTIVE' ? 'success' : 'neutral'}>{row.status === 'ACTIVE' ? 'Ativa' : 'Inativa'}</StatusBadge> },
    { key: 'id', header: 'AÇÕES', render: (row) => <div className="module-inline-actions"><Button size="sm" variant="quiet" icon="bi-pencil" aria-label={`Editar escala ${row.name}`} onClick={() => { setEditingSchedule(row); setScheduleOpen(true) }} />{row.status === 'ACTIVE' && <Button size="sm" variant="quiet" icon="bi-slash-circle" aria-label={`Inativar escala ${row.name}`} onClick={() => setConfirmAction({ type: 'schedule', id: row.id, action: 'inactivate' })} />}</div> },
  ]
  const historyRows = [
    ...data.timePunches.flatMap((record) => record.history.map((item, index) => ({
      id: `${record.id}-${index}`,
      date: item.date,
      employee: data.employees.find((employee) => employee.id === record.employeeId)?.name ?? 'Colaborador',
      detail: item.description,
      type: 'Marcação',
    }))),
    ...data.timeAdjustments.flatMap((record) => record.history.map((item, index) => ({
      id: `${record.id}-${index}`,
      date: item.date,
      employee: data.employees.find((employee) => employee.id === record.employeeId)?.name ?? 'Colaborador',
      detail: item.description,
      type: 'Ajuste',
    }))),
  ].sort((left, right) => right.date.localeCompare(left.date))
  const historyColumns: DataTableColumn<typeof historyRows[number]>[] = [
    { key: 'date', header: 'DATA', sortable: true, render: (row) => formatDate(row.date) },
    { key: 'employee', header: 'COLABORADOR', sortable: true },
    { key: 'type', header: 'TIPO', sortable: true },
    { key: 'detail', header: 'MOVIMENTAÇÃO', sortable: true },
  ]
  const departmentFilters = useMemo(() => [{ id: 'department', label: 'Departamento', options: [...new Set(data.employees.map((employee) => employee.department))].map((name) => ({ value: name, label: name })) }], [data.employees])

  function recordPunch(kind: TimePunchKind) {
    if (!selectedEmployee || !nextPunch || isPeriodClosed) return
    const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date())
    const schedule = data.schedules.find((item) => item.id === selectedEmployee.workSchedule) ?? data.schedules[0]
    const existing = todayPunch
    const punches = [...(existing?.punches ?? []), { kind, time, source: 'WEB' as const }]
    const status = kind === 'ENTRY' && schedule && time > schedule.start ? 'LATE' as const : existing?.status ?? 'REGULAR'
    const updated: TimePunch = {
      id: existing?.id ?? createDemoId('punch'),
      employeeId: selectedEmployee.id,
      date: today,
      scheduleId: schedule?.id ?? 'schedule-standard',
      punches,
      status,
      history: [{ date: today, description: `${kind.replace('_', ' ').toLocaleLowerCase('pt-BR')} registrado às ${time}` }, ...(existing?.history ?? [])],
    }
    const timePunches = existing
      ? data.timePunches.map((item) => item.id === existing.id ? updated : item)
      : [...data.timePunches, updated]
    if (!saveDemoData({ ...data, timePunches })) {
      setNotice('Não foi possível registrar a marcação. Verifique o aviso de armazenamento.')
      return
    }
    setNotice(`${selectedEmployee.name}: marcação registrada às ${time}.`)
  }

  function submitAdjustment(form: HTMLFormElement) {
    const values = new FormData(form)
    const employeeId = String(values.get('employeeId') ?? '')
    const date = String(values.get('date') ?? '')
    const requestedTime = String(values.get('requestedTime') ?? '')
    const reason = String(values.get('reason') ?? '').trim()
    if (!employeeId || !date || !requestedTime || !reason) {
      setNotice('Preencha todos os dados da solicitação de ajuste.')
      return
    }
    const newRequest: TimeAdjustment = {
      id: createDemoId('adjustment'),
      employeeId,
      date,
      requestedTime,
      reason,
      status: 'IN_REVIEW',
      history: [{ date: today, description: 'Solicitação enviada para aprovação' }],
    }
    if (!saveDemoData({ ...data, timeAdjustments: [...data.timeAdjustments, newRequest] })) {
      setNotice('Não foi possível enviar a solicitação. Verifique o aviso de armazenamento.')
      return
    }
    setAdjustmentOpen(false)
    setNotice('Solicitação de ajuste enviada para aprovação.')
  }

  function submitSchedule(form: HTMLFormElement) {
    const values = new FormData(form)
    const name = String(values.get('name') ?? '').trim()
    const start = String(values.get('start') ?? '')
    const end = String(values.get('end') ?? '')
    const breakMinutes = Number(values.get('breakMinutes'))
    const weeklyHours = Number(values.get('weeklyHours'))
    if (!name || !start || !end || weeklyHours < 1) {
      setNotice('Confira os dados da escala.')
      return
    }
    const schedule: WorkSchedule = {
      id: editingSchedule?.id ?? createDemoId('schedule'),
      name, start, end, breakMinutes, weeklyHours,
      status: editingSchedule?.status ?? 'ACTIVE',
    }
    const schedules = editingSchedule
      ? data.schedules.map((item) => item.id === schedule.id ? schedule : item)
      : [...data.schedules, schedule]
    if (!saveDemoData({ ...data, schedules })) {
      setNotice('Não foi possível salvar a escala. Verifique o aviso de armazenamento.')
      return
    }
    setScheduleOpen(false)
    setEditingSchedule(null)
    setNotice(`Escala ${name} salva.`)
  }

  function confirmActionNow() {
    if (!confirmAction) return
    if (confirmAction.type === 'close') {
      if (!data.closedTimePeriods.includes(competence) && !saveDemoData({ ...data, closedTimePeriods: [...data.closedTimePeriods, competence] })) {
        setNotice('Não foi possível fechar o período. Verifique o aviso de armazenamento.')
        return
      }
      setNotice(`Período ${competence} fechado nesta demonstração.`)
    } else if (confirmAction.type === 'adjustment') {
      const status: ApprovalStatus = confirmAction.action === 'approve' ? 'APPROVED' : 'REJECTED'
      const timeAdjustments = data.timeAdjustments.map((item) => item.id === confirmAction.id
        ? { ...item, status, history: [{ date: today, description: status === 'APPROVED' ? 'Ajuste aprovado' : 'Ajuste rejeitado' }, ...item.history] }
        : item)
      if (!saveDemoData({ ...data, timeAdjustments })) {
        setNotice('Não foi possível atualizar o ajuste. Verifique o aviso de armazenamento.')
        return
      }
      setNotice(`Solicitação ${status === 'APPROVED' ? 'aprovada' : 'rejeitada'}.`)
    } else {
      const schedules = data.schedules.map((item) => item.id === confirmAction.id ? { ...item, status: 'INACTIVE' as const } : item)
      if (!saveDemoData({ ...data, schedules })) {
        setNotice('Não foi possível inativar a escala. Verifique o aviso de armazenamento.')
        return
      }
      setNotice('Escala inativada.')
    }
    setConfirmAction(null)
  }

  const calendarDays = useMemo(() => {
    const [year, month] = competence.split('-').map(Number)
    const daysInMonth = new Date(year, month, 0).getDate()
    const start = new Date(year, month - 1, 1).getDay()
    return [...Array(start).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)]
  }, [competence])

  const statusText = (kind: TimePunchKind) => ({ ENTRY: 'Entrada', BREAK_START: 'Início intervalo', BREAK_END: 'Fim intervalo', EXIT: 'Saída' })[kind]

  return (
    <div className="module-page">
      <PageHeader eyebrow="FREQUÊNCIA E JORNADA" title="Gestão de ponto" description="Registre marcações, acompanhe ocorrências e gerencie ajustes de jornada." actions={<><Button variant="secondary" icon="bi-pencil-square" onClick={() => setAdjustmentOpen(true)}>Solicitar ajuste</Button>{can('edit-time-records') && <Button variant="secondary" icon="bi-file-earmark-pdf" onClick={() => setDocumentExportOpen(true)}>Documentos PDF</Button>}<Button variant="primary" icon="bi-lock" disabled={isPeriodClosed} onClick={() => setConfirmAction({ type: 'close', id: competence, action: 'close' })}>{isPeriodClosed ? 'Período fechado' : 'Fechar mês'}</Button></>} />
      <div className="module-demo-note" role="note"><i className="bi bi-info-circle" aria-hidden="true" />Marcações e saldos são demonstrativos; valide jornada, horas extras e regras aplicáveis antes de uso real.</div>
      <section className="module-section">
        <div className="module-section-header"><div><h2>Registrar ponto</h2><p>{formatDate(today)} · Horários de demonstração</p></div><StatusBadge tone={todayPunch ? 'success' : 'neutral'}>{todayPunch ? `${todayPunch.punches.length} marcações` : 'Sem marcações hoje'}</StatusBadge></div>
        <nav className="module-settings-nav" role="tablist" aria-label="Registrar ou pesquisar colaborador">
          <button type="button" role="tab" aria-selected={punchEntryTab === 'register'} aria-controls="punch-register-panel" onClick={() => setPunchEntryTab('register')}>Registrar marcação</button>
          <button type="button" role="tab" aria-selected={punchEntryTab === 'search'} aria-controls="punch-search-panel" onClick={() => setPunchEntryTab('search')}>Pesquisar colaborador</button>
        </nav>
        <div className="module-section-content module-toolbar" id="punch-register-panel" role="tabpanel" hidden={punchEntryTab !== 'register'}>
          <SelectField label="Colaborador" value={selectedEmployeeId} onChange={(event) => setSelectedEmployeeId(event.target.value)} options={activeEmployees.map((employee) => ({ value: employee.id, label: `${employee.name} · ${employee.registration || 'Sem matrícula'} · ${employee.department}` }))} />
          <div className="module-toolbar-actions">
            {nextPunch && <Button variant="primary" icon="bi-clock" disabled={isPeriodClosed} onClick={() => recordPunch(nextPunch)}>{statusText(nextPunch)}</Button>}
            {todayPunch?.punches.map((punch, index) => <span className="module-status-line" key={`${punch.kind}-${index}`}><i className="bi bi-check2-circle" aria-hidden="true" />{statusText(punch.kind)} {punch.time}</span>)}
          </div>
        </div>
        <div className="module-section-content" id="punch-search-panel" role="tabpanel" hidden={punchEntryTab !== 'search'}>
          <TextField
            label="Pesquisar por nome ou matrícula"
            placeholder="Digite o nome ou a matrícula..."
            value={employeeSearch}
            onChange={(event) => setEmployeeSearch(event.target.value)}
          />
          {normalizedEmployeeSearch ? employeeSearchResults.length > 0 ? (
            <ul className="module-employee-search-results">
              {employeeSearchResults.map((employee) => (
                <li key={employee.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedEmployeeId(employee.id)
                      setPunchEntryTab('register')
                      setEmployeeSearch('')
                    }}
                  >
                    <strong>{employee.name}</strong>
                    <span>{employee.registration || 'Matrícula não cadastrada'} · {employee.department}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="module-employee-search-empty" role="status">Nenhum colaborador ativo encontrado com esse nome ou matrícula.</p>
          ) : (
            <p className="module-employee-search-empty">Digite um nome ou número de matrícula para pesquisar.</p>
          )}
        </div>
      </section>
      {notice && <div className="module-notice" role="status"><span><i className="bi bi-check-circle" aria-hidden="true" /> {notice}</span><Button variant="quiet" size="sm" icon="bi-x" aria-label="Dispensar mensagem" onClick={() => setNotice('')} /></div>}
      <div className="module-toolbar">
        <TextField label="Período" type="month" value={competence} onChange={(event) => setCompetence(event.target.value)} />
        <div className="module-toolbar-actions">{can('edit-time-records') && <Button variant="secondary" icon="bi-file-earmark-pdf" onClick={() => setDocumentExportOpen(true)}>Documentos PDF</Button>}<Button variant="secondary" icon="bi-download" onClick={() => {
          downloadCsv(`espelho-ponto-${competence}.csv`, ['Colaborador', 'Departamento', 'Data', 'Entrada', 'Saída', 'Minutos trabalhados', 'Saldo minutos', 'Ocorrência'], rows.map((row) => [row.employeeName, row.department, row.date, row.entry, row.exit, row.workedMinutes, row.balanceMinutes, row.status]))
          setNotice('Espelho de ponto demonstrativo exportado.')
        }}>Exportar espelho</Button></div>
      </div>
      <nav className="module-settings-nav" aria-label="Visões de gestão de ponto">
        {([['mirror', 'Espelho de ponto'], ['calendar', 'Calendário'], ['adjustments', 'Ajustes'], ['schedules', 'Escalas e jornadas'], ['history', 'Histórico']] as Array<[TimeTab, string]>).map(([id, label]) => <button key={id} type="button" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}
      </nav>
      {tab === 'mirror' && (
        <section className="module-section">
          <div className="module-section-header"><div><h2>Espelho de frequência</h2><p>Filtros por colaborador, departamento e competência.</p></div></div>
          <DataTable rows={rows} columns={columns} rowKey={(row) => row.id} caption="Espelho de ponto demonstrativo" searchLabel="Pesquisar colaborador no espelho" filters={[...departmentFilters, { id: 'status', label: 'Ocorrência', options: [{ value: 'REGULAR', label: 'Regular' }, { value: 'LATE', label: 'Atraso' }, { value: 'ABSENT', label: 'Falta' }, { value: 'ADJUSTMENT', label: 'Ajuste' }] }]} pageSize={8} emptyTitle="Sem registros para o período" emptyDescription="Altere o período ou registre marcações demonstrativas." />
        </section>
      )}
      {tab === 'calendar' && (
        <section className="module-section">
          <div className="module-section-header"><div><h2>Calendário de frequência</h2><p>Marcações por data na competência selecionada.</p></div></div>
          <div className="module-section-content module-table-wrap">
            <div className="module-calendar" role="grid" aria-label={`Calendário ${competence}`}>
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => <strong className="module-calendar-day" key={day} role="columnheader">{day}</strong>)}
              {calendarDays.map((day, index) => {
                const date = day ? `${competence}-${String(day).padStart(2, '0')}` : ''
                const dayRecords = rows.filter((row) => row.date === date)
                return <div key={`${day ?? 'blank'}-${index}`} className="module-calendar-day" role="gridcell" aria-label={day ? `${day} do período` : undefined}>
                  {day && <strong>{day}</strong>}
                  {dayRecords.map((record) => <span key={record.id} className="module-calendar-event" title={`${record.employeeName} · ${record.entry}–${record.exit}`}>{record.employeeName.split(' ')[0]} · {record.entry}</span>)}
                </div>
              })}
            </div>
          </div>
        </section>
      )}
      {tab === 'adjustments' && (
        <section className="module-section">
          <div className="module-section-header"><div><h2>Solicitações de ajuste</h2><p>Revise e decida sobre horários solicitados.</p></div></div>
          <DataTable rows={adjustmentRows} columns={adjustmentColumns} rowKey={(row) => row.id} caption="Solicitações de ajuste de ponto" searchLabel="Pesquisar ajustes" pageSize={8} />
        </section>
      )}
      {tab === 'schedules' && (
        <section className="module-section">
          <div className="module-section-header"><div><h2>Escalas e jornadas</h2><p>Parâmetros demonstrativos de horários por equipe.</p></div><Button variant="primary" icon="bi-plus-lg" onClick={() => { setEditingSchedule(null); setScheduleOpen(true) }}>Nova escala</Button></div>
          <DataTable rows={data.schedules} columns={scheduleColumns} rowKey={(row) => row.id} caption="Escalas e jornadas" searchLabel="Pesquisar escalas" filters={[{ id: 'status', label: 'Situação', options: [{ value: 'ACTIVE', label: 'Ativas' }, { value: 'INACTIVE', label: 'Inativas' }] }]} pageSize={8} />
        </section>
      )}
      {tab === 'history' && <section className="module-section"><div className="module-section-header"><div><h2>Histórico de alterações</h2><p>Marcações e decisões de ajuste registradas localmente.</p></div></div><DataTable rows={historyRows} columns={historyColumns} rowKey={(row) => row.id} caption="Histórico de gestão de ponto" searchLabel="Pesquisar histórico" pageSize={8} emptyTitle="Nenhuma movimentação registrada" /></section>}

      <Dialog open={adjustmentOpen} onClose={() => setAdjustmentOpen(false)} title="Solicitar ajuste de ponto" description="A solicitação será registrada como pendente para revisão." className="module-form-dialog" footer={<><Button variant="secondary" onClick={() => setAdjustmentOpen(false)}>Cancelar</Button><Button variant="primary" onClick={() => {
        const form = document.getElementById('time-adjustment-form')
        if (form instanceof HTMLFormElement) form.requestSubmit()
      }}>Enviar solicitação</Button></>}>
        <form id="time-adjustment-form" className="module-form-grid" onSubmit={(event) => { event.preventDefault(); submitAdjustment(event.currentTarget) }}>
          <SelectField name="employeeId" label="Colaborador" required options={activeEmployees.map((employee) => ({ value: employee.id, label: employee.name }))} defaultValue={selectedEmployeeId} />
          <DateField name="date" label="Data da marcação" required defaultValue={today} />
          <TextField name="requestedTime" label="Horário solicitado" type="time" required />
          <TextField name="reason" label="Justificativa" required className="span-two" />
        </form>
      </Dialog>
      <Dialog open={scheduleOpen} onClose={() => { setScheduleOpen(false); setEditingSchedule(null) }} title={`${editingSchedule ? 'Editar' : 'Nova'} escala`} description="Escalas demonstrativas; a jornada legal deve ser validada." className="module-form-dialog" footer={<><Button variant="secondary" onClick={() => setScheduleOpen(false)}>Cancelar</Button><Button variant="primary" onClick={() => {
        const form = document.getElementById('schedule-form')
        if (form instanceof HTMLFormElement) form.requestSubmit()
      }}>Salvar escala</Button></>}>
        <form id="schedule-form" className="module-form-grid" onSubmit={(event) => { event.preventDefault(); submitSchedule(event.currentTarget) }}>
          <TextField name="name" label="Nome da escala" required defaultValue={editingSchedule?.name ?? ''} className="span-two" />
          <TextField name="start" label="Início" type="time" required defaultValue={editingSchedule?.start ?? '09:00'} />
          <TextField name="end" label="Término" type="time" required defaultValue={editingSchedule?.end ?? '18:00'} />
          <TextField name="breakMinutes" label="Intervalo (minutos)" type="number" min="0" required defaultValue={editingSchedule?.breakMinutes ?? 60} />
          <TextField name="weeklyHours" label="Horas semanais" type="number" min="1" max="60" required defaultValue={editingSchedule?.weeklyHours ?? 40} />
        </form>
      </Dialog>
      <ConfirmationDialog open={confirmAction !== null} onClose={() => setConfirmAction(null)} onConfirm={confirmActionNow} title={confirmAction?.type === 'close' ? 'Fechar período' : confirmAction?.type === 'schedule' ? 'Inativar escala' : confirmAction?.action === 'approve' ? 'Aprovar ajuste' : 'Rejeitar ajuste'} message={confirmAction?.type === 'close' ? `Fechar ${competence}? Marcação e alterações desse período ficarão bloqueadas nesta demonstração.` : 'Confirme a decisão. A alteração será adicionada ao histórico demonstrativo.'} confirmLabel="Confirmar" tone={confirmAction?.action === 'reject' ? 'danger' : 'primary'} />
      {can('edit-time-records') && documentExportOpen && <Suspense fallback={<div className="module-notice" role="status">Carregando ferramentas de documentos…</div>}><DocumentExportDialog open area="time" data={data} defaultEmployeeId={selectedEmployeeId} defaultCompetence={competence} onClose={() => setDocumentExportOpen(false)} onNotice={setNotice} /></Suspense>}
    </div>
  )
}

export default TimeManagementPage
