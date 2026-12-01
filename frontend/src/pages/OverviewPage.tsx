import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button'
import PageHeader from '../components/ui/PageHeader'
import StatusBadge from '../components/ui/StatusBadge'
import { useDemoData } from '../context/DemoDataContext'
import { formatDate, todayISO } from '../services/moduleUtils'

interface ActivityItem {
  id: string
  name: string
  initials: string
  detail: string
  area: string
  date: string
  status: string
}

function OverviewPage() {
  const { data } = useDemoData()
  const navigate = useNavigate()
  const today = todayISO()
  const activeEmployees = data.employees.filter((employee) => employee.status === 'ATIVO')
  const todayPunches = data.timePunches.filter((record) => record.date === today)
  const attendanceCount = todayPunches.filter((record) => record.punches.some((punch) => punch.kind === 'ENTRY')).length
  const pendingActions = data.leaveRequests.filter((request) => request.status === 'IN_REVIEW').length
    + data.timeAdjustments.filter((request) => request.status === 'IN_REVIEW').length
  const upcomingLeaves = data.leaveRequests.filter((request) => request.startDate >= today && request.status !== 'REJECTED')
  const departments = [...new Set(activeEmployees.map((employee) => employee.department))]
    .map((name) => ({
      name,
      count: activeEmployees.filter((employee) => employee.department === name).length,
    }))
    .sort((left, right) => right.count - left.count)
  const departmentMaximum = Math.max(1, ...departments.map((department) => department.count))

  const activity = useMemo<ActivityItem[]>(() => [
    ...data.employees.flatMap((employee) => employee.history.map((item, index) => ({
      id: `employee-${employee.id}-${index}`,
      name: employee.name,
      initials: employee.name.split(' ').map((part) => part[0]).slice(0, 2).join(''),
      detail: item.description,
      area: 'Colaboradores',
      date: item.date,
      status: employee.status === 'ATIVO' ? 'Concluído' : 'Desligado',
    }))),
    ...data.departments.flatMap((department) => department.history.map((item, index) => ({
      id: `department-${department.id}-${index}`,
      name: department.name,
      initials: department.name.slice(0, 2).toLocaleUpperCase('pt-BR'),
      detail: item.description,
      area: 'Estrutura',
      date: item.date,
      status: 'Concluído',
    }))),
    ...data.payroll.flatMap((record) => record.history.map((item, index) => ({
      id: `payroll-${record.id}-${index}`,
      name: data.employees.find((employee) => employee.id === record.employeeId)?.name ?? 'Folha demonstrativa',
      initials: data.employees.find((employee) => employee.id === record.employeeId)?.name.split(' ').map((part) => part[0]).slice(0, 2).join('') ?? 'FP',
      detail: item.description,
      area: 'Folha',
      date: item.date,
      status: record.status === 'DRAFT' ? 'Pendente' : 'Concluído',
    }))),
    ...data.timeAdjustments.flatMap((request) => request.history.map((item, index) => ({
      id: `adjustment-${request.id}-${index}`,
      name: data.employees.find((employee) => employee.id === request.employeeId)?.name ?? 'Colaborador',
      initials: 'GP',
      detail: item.description,
      area: 'Gestão de ponto',
      date: item.date,
      status: request.status === 'IN_REVIEW' ? 'Pendente' : request.status === 'REJECTED' ? 'Rejeitado' : 'Concluído',
    }))),
    ...data.leaveRequests.flatMap((request) => request.history.map((item, index) => ({
      id: `leave-${request.id}-${index}`,
      name: data.employees.find((employee) => employee.id === request.employeeId)?.name ?? 'Colaborador',
      initials: 'FA',
      detail: item.description,
      area: 'Férias e ausências',
      date: item.date,
      status: request.status === 'IN_REVIEW' ? 'Pendente' : request.status === 'REJECTED' ? 'Rejeitado' : 'Concluído',
    }))),
    ...data.benefitEnrollments.flatMap((enrollment) => enrollment.history.map((item, index) => ({
      id: `benefit-${enrollment.id}-${index}`,
      name: data.employees.find((employee) => employee.id === enrollment.employeeId)?.name ?? 'Colaborador',
      initials: 'BE',
      detail: item.description,
      area: 'Benefícios',
      date: item.date,
      status: enrollment.status === 'ACTIVE' ? 'Concluído' : enrollment.status === 'SUSPENDED' ? 'Pendente' : 'Cancelado',
    }))),
  ].sort((left, right) => right.date.localeCompare(left.date)), [data])

  const metrics = [
    { label: 'Colaboradores ativos', value: activeEmployees.length, note: 'Base fictícia compartilhada', icon: 'bi-people', tone: 'blue' },
    { label: 'Presença registrada hoje', value: `${activeEmployees.length ? Math.round(attendanceCount / activeEmployees.length * 100) : 0}%`, note: `${attendanceCount} de ${activeEmployees.length} pessoas`, icon: 'bi-clock', tone: 'green' },
    { label: 'Férias e ausências futuras', value: upcomingLeaves.length, note: 'Programações registradas', icon: 'bi-calendar2-week', tone: 'amber' },
    { label: 'Ações pendentes', value: String(pendingActions).padStart(2, '0'), note: 'Aprovações demonstrativas', icon: 'bi-inbox', tone: 'red' },
  ]

  return (
    <div className="overview-page">
      <PageHeader
        eyebrow={new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).format(new Date())}
        title="Visão geral"
        description="Indicadores atualizados a partir dos dados demonstrativos compartilhados."
        actions={<span className="employee-data-source"><i className="bi bi-circle-fill" aria-hidden="true" /> Ambiente demonstrativo</span>}
      />

      <section className="metrics-grid" aria-label="Indicadores de recursos humanos">
        {metrics.map((metric) => (
          <article className="metric-card" key={metric.label}>
            <div className="metric-card-top">
              <span>{metric.label}</span>
              <span className={`metric-icon ${metric.tone}`}><i className={`bi ${metric.icon}`} aria-hidden="true" /></span>
            </div>
            <strong className="metric-value">{metric.value}</strong>
            <span className={`metric-note ${metric.tone}`}>{metric.note}</span>
          </article>
        ))}
      </section>

      <div className="dashboard-grid">
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div><h2>Atividade recente</h2><p>Movimentações reais desta sessão demonstrativa</p></div>
            <button type="button" className="text-action" onClick={() => navigate('/relatorios')}>Ver relatórios <i className="bi bi-arrow-right" aria-hidden="true" /></button>
          </div>
          <div className="activity-table-wrap">
            <table className="activity-table">
              <thead><tr><th scope="col">COLABORADOR / ÁREA</th><th scope="col">MOVIMENTAÇÃO</th><th scope="col">DATA</th><th scope="col">STATUS</th></tr></thead>
              <tbody>
                {activity.slice(0, 5).map((item) => (
                  <tr key={item.id}>
                    <td><div className="employee-cell"><span className="employee-avatar">{item.initials}</span><div><strong>{item.name}</strong><small>{item.area}</small></div></div></td>
                    <td>{item.detail}</td>
                    <td className="activity-time">{formatDate(item.date)}</td>
                    <td><StatusBadge tone={item.status === 'Concluído' ? 'success' : item.status === 'Pendente' ? 'warning' : 'info'}>{item.status}</StatusBadge></td>
                  </tr>
                ))}
                {activity.length === 0 && <tr><td colSpan={4}>Ainda não há movimentações nesta base demonstrativa.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="panel-footer"><span>Exibindo {Math.min(5, activity.length)} de {activity.length} movimentações</span><button type="button" className="table-next" aria-label="Abrir relatórios" onClick={() => navigate('/relatorios')}><i className="bi bi-arrow-right" aria-hidden="true" /></button></div>
        </section>

        <aside className="panel department-panel">
          <div className="panel-heading"><div><h2>Quadro por área</h2><p>Colaboradores ativos vinculados</p></div></div>
          <div className="department-total"><strong>{activeEmployees.length}</strong><span>pessoas no diretório</span></div>
          <div className="department-list">
            {departments.map((department, index) => (
              <div className="department-row" key={department.name}>
                <div className="department-label"><span className={`department-dot dot-${index % 4}`} /><span>{department.name}</span><strong>{department.count}</strong></div>
                <div className="department-track" role="img" aria-label={`${department.name}: ${department.count} colaboradores`}><span className={`department-fill fill-${index % 4}`} style={{ width: `${department.count / departmentMaximum * 100}%` }} /></div>
              </div>
            ))}
            {departments.length === 0 && <p className="module-empty">Nenhum departamento com colaboradores ativos.</p>}
          </div>
          <button type="button" className="department-link" onClick={() => navigate('/cargos-departamentos')}>Explorar estrutura <i className="bi bi-arrow-up-right" aria-hidden="true" /></button>
        </aside>
      </div>

      <section className="notice-strip">
        <span className="notice-icon"><i className="bi bi-calendar-event" aria-hidden="true" /></span>
        <div><strong>{pendingActions ? `${pendingActions} solicitações aguardam revisão` : 'Visão geral dos módulos demonstrativos'}</strong><span>Os valores exibidos são fictícios e permanecem no armazenamento local deste navegador.</span></div>
        <Button variant="secondary" onClick={() => navigate(pendingActions ? '/ferias-e-ausencias' : '/folha-de-pagamento')}>{pendingActions ? 'Revisar solicitações' : 'Acessar folha'}</Button>
      </section>
    </div>
  )
}

export default OverviewPage
