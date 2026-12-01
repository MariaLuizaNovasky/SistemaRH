import { useMemo, useState } from 'react'
import Button from '../components/ui/Button'
import DataTable from '../components/ui/DataTable'
import type { DataTableColumn } from '../components/ui/DataTable'
import Dialog, { ConfirmationDialog } from '../components/ui/Dialog'
import { SelectField, TextField } from '../components/ui/FormControls'
import PageHeader from '../components/ui/PageHeader'
import StatusBadge from '../components/ui/StatusBadge'
import { useDemoData } from '../context/DemoDataContext'
import { createDemoId, formatDate, formatMoney, todayISO } from '../services/moduleUtils'
import type { BenefitEnrollment, BenefitPlan } from '../types/demoData'

type BenefitsTab = 'enrollments' | 'catalog' | 'history'

function BenefitsPage() {
  const { data, saveDemoData } = useDemoData()
  const [tab, setTab] = useState<BenefitsTab>('enrollments')
  const [planOpen, setPlanOpen] = useState(false)
  const [editingPlan, setEditingPlan] = useState<BenefitPlan | null>(null)
  const [assignmentOpen, setAssignmentOpen] = useState(false)
  const [confirmTarget, setConfirmTarget] = useState<{ type: 'enrollment' | 'plan'; id: string; action: 'suspend' | 'cancel' | 'activate' | 'inactivate' } | null>(null)
  const [notice, setNotice] = useState('')

  const planColumns: DataTableColumn<BenefitPlan>[] = [
    { key: 'name', header: 'BENEFÍCIO', sortable: true },
    { key: 'category', header: 'CATEGORIA', sortable: true },
    { key: 'provider', header: 'FORNECEDOR', sortable: true },
    { key: 'monthlyValue', header: 'VALOR MENSAL', sortable: true, render: (plan) => formatMoney(plan.monthlyValue) },
    { key: 'employeeDiscount', header: 'DESCONTO', sortable: true, render: (plan) => formatMoney(plan.employeeDiscount) },
    { key: 'status', header: 'SITUAÇÃO', sortable: true, render: (plan) => <StatusBadge tone={plan.status === 'ACTIVE' ? 'success' : 'neutral'}>{plan.status === 'ACTIVE' ? 'Ativo' : 'Inativo'}</StatusBadge> },
    { key: 'id', header: 'AÇÕES', render: (plan) => <div className="module-inline-actions"><Button size="sm" variant="quiet" icon="bi-pencil" aria-label={`Editar ${plan.name}`} onClick={() => { setEditingPlan(plan); setPlanOpen(true) }} />{plan.status === 'ACTIVE' && <Button size="sm" variant="quiet" icon="bi-slash-circle" aria-label={`Inativar ${plan.name}`} onClick={() => setConfirmTarget({ type: 'plan', id: plan.id, action: 'inactivate' })} />}</div> },
  ]

  const enrollmentRows = data.benefitEnrollments.map((enrollment) => {
    const employee = data.employees.find((item) => item.id === enrollment.employeeId)
    const plan = data.benefitPlans.find((item) => item.id === enrollment.planId)
    return {
      ...enrollment,
      employeeName: employee?.name ?? 'Colaborador',
      department: employee?.department ?? '',
      benefitName: plan?.name ?? 'Benefício removido',
      category: plan?.category ?? '—',
      provider: plan?.provider ?? '—',
      value: plan?.monthlyValue ?? 0,
      discount: plan?.employeeDiscount ?? 0,
    }
  })

  const enrollmentColumns: DataTableColumn<typeof enrollmentRows[number]>[] = [
    { key: 'employeeName', header: 'COLABORADOR', sortable: true },
    { key: 'department', header: 'DEPARTAMENTO', sortable: true },
    { key: 'benefitName', header: 'BENEFÍCIO', sortable: true },
    { key: 'category', header: 'CATEGORIA', sortable: true },
    { key: 'provider', header: 'FORNECEDOR', sortable: true },
    { key: 'value', header: 'VALOR', sortable: true, render: (row) => formatMoney(row.value) },
    { key: 'discount', header: 'DESCONTO', sortable: true, render: (row) => formatMoney(row.discount) },
    { key: 'status', header: 'SITUAÇÃO', sortable: true, render: (row) => <StatusBadge tone={row.status === 'ACTIVE' ? 'success' : row.status === 'SUSPENDED' ? 'warning' : 'neutral'}>{row.status === 'ACTIVE' ? 'Ativo' : row.status === 'SUSPENDED' ? 'Suspenso' : 'Cancelado'}</StatusBadge> },
    { key: 'id', header: 'AÇÕES', render: (row) => row.status !== 'CANCELLED' ? <div className="module-inline-actions">{row.status === 'ACTIVE' ? <Button size="sm" variant="quiet" onClick={() => setConfirmTarget({ type: 'enrollment', id: row.id, action: 'suspend' })}>Suspender</Button> : <Button size="sm" variant="quiet" onClick={() => setConfirmTarget({ type: 'enrollment', id: row.id, action: 'activate' })}>Reativar</Button>}<Button size="sm" variant="quiet" onClick={() => setConfirmTarget({ type: 'enrollment', id: row.id, action: 'cancel' })}>Cancelar</Button></div> : null },
  ]

  const planFilters = useMemo(() => [
    { id: 'category', label: 'Categoria', options: [...new Set(data.benefitPlans.map((plan) => plan.category))].map((value) => ({ value, label: value })) },
    { id: 'status', label: 'Situação', options: [{ value: 'ACTIVE', label: 'Ativos' }, { value: 'INACTIVE', label: 'Inativos' }] },
  ], [data.benefitPlans])
  const enrollmentFilters = useMemo(() => [
    { id: 'department', label: 'Departamento', options: [...new Set(data.employees.map((employee) => employee.department))].map((value) => ({ value, label: value })) },
    { id: 'status', label: 'Situação', options: [{ value: 'ACTIVE', label: 'Ativos' }, { value: 'SUSPENDED', label: 'Suspensos' }, { value: 'CANCELLED', label: 'Cancelados' }] },
  ], [data.employees])

  const activeEnrollments = data.benefitEnrollments.filter((item) => item.status === 'ACTIVE')
  const monthlyValue = activeEnrollments.reduce((sum, enrollment) => sum + (data.benefitPlans.find((plan) => plan.id === enrollment.planId)?.monthlyValue ?? 0), 0)
  const totalDiscount = activeEnrollments.reduce((sum, enrollment) => sum + (data.benefitPlans.find((plan) => plan.id === enrollment.planId)?.employeeDiscount ?? 0), 0)

  function submitPlan(form: HTMLFormElement) {
    const values = new FormData(form)
    const name = String(values.get('name') ?? '').trim()
    const category = String(values.get('category') ?? '').trim()
    const provider = String(values.get('provider') ?? '').trim()
    const monthlyValue = Number(values.get('monthlyValue'))
    const employeeDiscount = Number(values.get('employeeDiscount'))
    if (!name || !category || !provider || monthlyValue < 0 || employeeDiscount < 0 || employeeDiscount > monthlyValue) {
      setNotice('Confira o nome, fornecedor e valores. O desconto não pode superar o benefício.')
      return
    }
    const plan: BenefitPlan = {
      id: editingPlan?.id ?? createDemoId('benefit'),
      name, category, provider, monthlyValue, employeeDiscount,
      status: editingPlan?.status ?? 'ACTIVE',
    }
    const benefitPlans = editingPlan
      ? data.benefitPlans.map((item) => item.id === plan.id ? plan : item)
      : [...data.benefitPlans, plan]
    const employees = editingPlan && editingPlan.name !== name
      ? data.employees.map((employee) => employee.benefits.includes(editingPlan.name)
        ? { ...employee, benefits: employee.benefits.map((benefit) => benefit === editingPlan.name ? name : benefit) }
        : employee)
      : data.employees
    if (!saveDemoData({ ...data, benefitPlans, employees })) {
      setNotice('Não foi possível salvar o benefício. Verifique o aviso de armazenamento.')
      return
    }
    setPlanOpen(false)
    setEditingPlan(null)
    setNotice(`Benefício ${name} salvo.`)
  }

  function submitAssignment(form: HTMLFormElement) {
    const values = new FormData(form)
    const employeeId = String(values.get('employeeId') ?? '')
    const planId = String(values.get('planId') ?? '')
    const startDate = String(values.get('startDate') ?? '')
    const plan = data.benefitPlans.find((item) => item.id === planId)
    const employee = data.employees.find((item) => item.id === employeeId)
    if (!employee || !plan || !startDate) {
      setNotice('Selecione colaborador, benefício e início da concessão.')
      return
    }
    if (data.benefitEnrollments.some((item) => item.employeeId === employeeId && item.planId === planId && item.status !== 'CANCELLED')) {
      setNotice('Este colaborador já possui uma vinculação ativa ou suspensa a esse benefício.')
      return
    }
    const enrollment: BenefitEnrollment = {
      id: createDemoId('enrollment'),
      employeeId,
      planId,
      startDate,
      status: 'ACTIVE',
      history: [{ date: todayISO(), description: `Concessão de ${plan.name} registrada` }],
    }
    const employees = data.employees.map((item) => item.id === employeeId && !item.benefits.includes(plan.name)
      ? { ...item, benefits: [...item.benefits, plan.name] }
      : item)
    if (!saveDemoData({ ...data, benefitEnrollments: [...data.benefitEnrollments, enrollment], employees })) {
      setNotice('Não foi possível vincular o benefício. Verifique o aviso de armazenamento.')
      return
    }
    setAssignmentOpen(false)
    setNotice(`${plan.name} vinculado a ${employee.name}.`)
  }

  function confirmChange() {
    if (!confirmTarget) return
    if (confirmTarget.type === 'plan') {
      const benefitPlans = data.benefitPlans.map((plan) => plan.id === confirmTarget.id ? { ...plan, status: 'INACTIVE' as const } : plan)
      if (!saveDemoData({ ...data, benefitPlans })) {
        setNotice('Não foi possível inativar o benefício.')
        return
      }
      setNotice('Benefício inativado. Vínculos históricos preservados.')
    } else {
      const current = data.benefitEnrollments.find((enrollment) => enrollment.id === confirmTarget.id)
      if (!current) return
      const status: BenefitEnrollment['status'] = confirmTarget.action === 'cancel' ? 'CANCELLED' : confirmTarget.action === 'suspend' ? 'SUSPENDED' : 'ACTIVE'
      const plan = data.benefitPlans.find((item) => item.id === current.planId)
      const benefitEnrollments = data.benefitEnrollments.map((item) => item.id === current.id
        ? { ...item, status, history: [{ date: todayISO(), description: status === 'ACTIVE' ? 'Benefício reativado' : status === 'SUSPENDED' ? 'Benefício suspenso' : 'Benefício cancelado' }, ...item.history] }
        : item)
      const otherActive = data.benefitEnrollments.some((item) => item.id !== current.id && item.employeeId === current.employeeId && item.planId === current.planId && item.status === 'ACTIVE')
      const employees = status === 'ACTIVE'
        ? data.employees.map((employee) => employee.id === current.employeeId && plan && !employee.benefits.includes(plan.name) ? { ...employee, benefits: [...employee.benefits, plan.name] } : employee)
        : data.employees.map((employee) => employee.id === current.employeeId && plan && !otherActive ? { ...employee, benefits: employee.benefits.filter((name) => name !== plan.name) } : employee)
      if (!saveDemoData({ ...data, benefitEnrollments, employees })) {
        setNotice('Não foi possível atualizar a concessão.')
        return
      }
      setNotice(`Concessão ${status === 'ACTIVE' ? 'reativada' : status === 'SUSPENDED' ? 'suspensa' : 'cancelada'}; histórico mantido.`)
    }
    setConfirmTarget(null)
  }

  const history = data.benefitEnrollments.flatMap((enrollment) => {
    const employee = data.employees.find((item) => item.id === enrollment.employeeId)
    const plan = data.benefitPlans.find((item) => item.id === enrollment.planId)
    return enrollment.history.map((item, index) => ({ ...item, employeeName: employee?.name ?? 'Colaborador', benefit: plan?.name ?? 'Benefício', id: `${enrollment.id}-${index}` }))
  }).sort((left, right) => right.date.localeCompare(left.date))

  return (
    <div className="module-page">
      <PageHeader eyebrow="REMUNERAÇÃO INDIRETA" title="Benefícios" description="Catálogo, fornecedores e concessões vinculadas aos colaboradores." actions={<><Button variant="secondary" icon="bi-plus-lg" onClick={() => setAssignmentOpen(true)}>Vincular colaborador</Button><Button variant="primary" icon="bi-card-list" onClick={() => { setEditingPlan(null); setPlanOpen(true) }}>Novo benefício</Button></>} />
      <div className="module-demo-note" role="note"><i className="bi bi-info-circle" aria-hidden="true" />Valores e descontos são fictícios. Alterações são salvas somente neste navegador.</div>
      <div className="module-metrics">
        <div className="module-metric"><span>Benefícios no catálogo</span><strong>{data.benefitPlans.filter((plan) => plan.status === 'ACTIVE').length}</strong></div>
        <div className="module-metric"><span>Concessões ativas</span><strong>{activeEnrollments.length}</strong></div>
        <div className="module-metric"><span>Custo mensal demonstrativo</span><strong>{formatMoney(monthlyValue)}</strong></div>
        <div className="module-metric"><span>Descontos demonstrativos</span><strong>{formatMoney(totalDiscount)}</strong></div>
      </div>
      {notice && <div className="module-notice" role="status"><span><i className="bi bi-check-circle" aria-hidden="true" /> {notice}</span><Button variant="quiet" size="sm" icon="bi-x" aria-label="Dispensar mensagem" onClick={() => setNotice('')} /></div>}
      <nav className="module-settings-nav" aria-label="Visões de benefícios">
        {([['enrollments', 'Concessões'], ['catalog', 'Catálogo e fornecedores'], ['history', 'Histórico']] as Array<[BenefitsTab, string]>).map(([id, label]) => <button key={id} type="button" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}
      </nav>
      {tab === 'enrollments' && <section className="module-section"><div className="module-section-header"><div><h2>Benefícios por colaborador</h2><p>Concessões, valores e situação de cada vínculo.</p></div></div><DataTable rows={enrollmentRows} columns={enrollmentColumns} rowKey={(row) => row.id} caption="Concessões de benefícios" searchLabel="Pesquisar concessões" filters={enrollmentFilters} pageSize={8} emptyTitle="Nenhuma concessão encontrada" /></section>}
      {tab === 'catalog' && <section className="module-section"><div className="module-section-header"><div><h2>Catálogo de benefícios</h2><p>Vale-transporte, alimentação, saúde e benefícios personalizados.</p></div></div><DataTable rows={data.benefitPlans} columns={planColumns} rowKey={(row) => row.id} caption="Catálogo de benefícios" searchLabel="Pesquisar benefícios e fornecedores" filters={planFilters} pageSize={8} /></section>}
      {tab === 'history' && <section className="module-section"><div className="module-section-header"><div><h2>Histórico de concessões</h2><p>Adesões, suspensões, reativações e cancelamentos.</p></div></div><div className="module-section-content"><ol className="module-history-list">{history.map((item) => <li key={item.id}><time>{formatDate(item.date)}</time><strong>{item.description}</strong><span>{item.employeeName} · {item.benefit}</span></li>)}</ol></div></section>}

      <Dialog open={planOpen} onClose={() => { setPlanOpen(false); setEditingPlan(null) }} title={`${editingPlan ? 'Editar' : 'Cadastrar'} benefício`} description="Inclua um fornecedor e valores mensais fictícios." className="module-form-dialog" footer={<><Button variant="secondary" onClick={() => setPlanOpen(false)}>Cancelar</Button><Button variant="primary" onClick={() => { const form = document.getElementById('benefit-plan-form'); if (form instanceof HTMLFormElement) form.requestSubmit() }}>Salvar benefício</Button></>}>
        <form id="benefit-plan-form" className="module-form-grid" onSubmit={(event) => { event.preventDefault(); submitPlan(event.currentTarget) }}>
          <TextField name="name" label="Nome" required defaultValue={editingPlan?.name ?? ''} />
          <SelectField name="category" label="Categoria" required options={['Vale-transporte', 'Vale-alimentação', 'Vale-refeição', 'Plano de saúde', 'Plano odontológico', 'Seguro de vida', 'Personalizado'].map((value) => ({ value, label: value }))} defaultValue={editingPlan?.category ?? 'Vale-alimentação'} />
          <TextField name="provider" label="Fornecedor" required defaultValue={editingPlan?.provider ?? ''} />
          <TextField name="monthlyValue" label="Valor mensal demonstrativo (R$)" type="number" min="0" step="0.01" required defaultValue={editingPlan?.monthlyValue ?? 0} />
          <TextField name="employeeDiscount" label="Desconto demonstrativo (R$)" type="number" min="0" step="0.01" required defaultValue={editingPlan?.employeeDiscount ?? 0} />
        </form>
      </Dialog>
      <Dialog open={assignmentOpen} onClose={() => setAssignmentOpen(false)} title="Vincular benefício" description="A concessão atualiza também a lista demonstrativa do colaborador." className="module-form-dialog" footer={<><Button variant="secondary" onClick={() => setAssignmentOpen(false)}>Cancelar</Button><Button variant="primary" onClick={() => { const form = document.getElementById('benefit-assignment-form'); if (form instanceof HTMLFormElement) form.requestSubmit() }}>Vincular</Button></>}>
        <form id="benefit-assignment-form" className="module-form-grid" onSubmit={(event) => { event.preventDefault(); submitAssignment(event.currentTarget) }}>
          <SelectField name="employeeId" label="Colaborador" required options={data.employees.filter((employee) => employee.status === 'ATIVO').map((employee) => ({ value: employee.id, label: employee.name }))} />
          <SelectField name="planId" label="Benefício" required options={data.benefitPlans.filter((plan) => plan.status === 'ACTIVE').map((plan) => ({ value: plan.id, label: `${plan.name} · ${plan.provider}` }))} />
          <TextField name="startDate" label="Início da concessão" type="date" required defaultValue={todayISO()} />
        </form>
      </Dialog>
      <ConfirmationDialog open={confirmTarget !== null} onClose={() => setConfirmTarget(null)} onConfirm={confirmChange} title={confirmTarget?.type === 'plan' ? 'Inativar benefício' : confirmTarget?.action === 'cancel' ? 'Cancelar concessão' : confirmTarget?.action === 'suspend' ? 'Suspender concessão' : confirmTarget?.action === 'activate' ? 'Reativar concessão' : 'Confirmar alteração'} message="Confirme a operação. O vínculo e o histórico não serão excluídos dos dados demonstrativos." confirmLabel="Confirmar" tone={confirmTarget?.action === 'cancel' || confirmTarget?.action === 'inactivate' ? 'danger' : 'primary'} />
    </div>
  )
}

export default BenefitsPage
