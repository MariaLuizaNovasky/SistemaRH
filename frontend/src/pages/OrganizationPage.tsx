import { useMemo, useState } from 'react'
import Button from '../components/ui/Button'
import DataTable from '../components/ui/DataTable'
import type { DataTableColumn } from '../components/ui/DataTable'
import Dialog, { ConfirmationDialog, DetailDrawer } from '../components/ui/Dialog'
import { SelectField, TextField } from '../components/ui/FormControls'
import PageHeader from '../components/ui/PageHeader'
import StatusBadge from '../components/ui/StatusBadge'
import { useDemoData } from '../context/DemoDataContext'
import { createDemoId, formatDate, formatMoney, todayISO } from '../services/moduleUtils'
import type { OrgDepartment, OrgPosition } from '../types/demoData'

type OrgTab = 'departments' | 'positions' | 'chart' | 'history'
type EditTarget = { type: 'department'; value: OrgDepartment } | { type: 'position'; value: OrgPosition } | null

function OrganizationPage() {
  const { data, saveDemoData } = useDemoData()
  const [tab, setTab] = useState<OrgTab>('departments')
  const [editTarget, setEditTarget] = useState<EditTarget>(null)
  const [formType, setFormType] = useState<'department' | 'position'>('department')
  const [formOpen, setFormOpen] = useState(false)
  const [selectedDepartmentId, setSelectedDepartmentId] = useState('')
  const [inactivation, setInactivation] = useState<EditTarget>(null)
  const [notice, setNotice] = useState('')

  const employeeName = (id: string) => data.employees.find((employee) => employee.id === id)?.name ?? 'Não atribuído'
  const departmentName = (id: string | null) => data.departments.find((department) => department.id === id)?.name ?? 'Sem unidade superior'
  const activeDepartments = data.departments.filter((department) => department.status === 'ACTIVE')
  const activePositions = data.positions.filter((position) => position.status === 'ACTIVE')

  const departmentColumns: DataTableColumn<OrgDepartment>[] = [
    { key: 'name', header: 'DEPARTAMENTO', sortable: true, searchValue: (department) => `${department.name} ${department.costCenter}` },
    { key: 'parentId', header: 'HIERARQUIA', sortable: true, render: (department) => departmentName(department.parentId) },
    { key: 'managerId', header: 'GESTOR RESPONSÁVEL', sortable: true, searchValue: (department) => employeeName(department.managerId), render: (department) => employeeName(department.managerId) },
    { key: 'costCenter', header: 'CENTRO DE CUSTO', sortable: true },
    { key: 'status', header: 'SITUAÇÃO', sortable: true, render: (department) => <StatusBadge tone={department.status === 'ACTIVE' ? 'success' : 'neutral'}>{department.status === 'ACTIVE' ? 'Ativo' : 'Inativo'}</StatusBadge> },
    {
      key: 'id',
      header: 'AÇÕES',
      render: (department) => (
        <div className="module-inline-actions">
          <Button size="sm" variant="quiet" icon="bi-eye" aria-label={`Detalhes ${department.name}`} onClick={() => setSelectedDepartmentId(department.id)} />
          <Button size="sm" variant="quiet" icon="bi-pencil" aria-label={`Editar ${department.name}`} onClick={() => openEdit({ type: 'department', value: department })} />
          {department.status === 'ACTIVE' && <Button size="sm" variant="quiet" icon="bi-slash-circle" aria-label={`Inativar ${department.name}`} onClick={() => setInactivation({ type: 'department', value: department })} />}
        </div>
      ),
    },
  ]

  const positionColumns: DataTableColumn<OrgPosition>[] = [
    { key: 'title', header: 'CARGO', sortable: true },
    { key: 'departmentId', header: 'DEPARTAMENTO', sortable: true, searchValue: (position) => departmentName(position.departmentId), render: (position) => departmentName(position.departmentId) },
    { key: 'managerId', header: 'GESTOR', sortable: true, searchValue: (position) => employeeName(position.managerId), render: (position) => employeeName(position.managerId) },
    { key: 'salaryMin', header: 'FAIXA SALARIAL', sortable: true, render: (position) => `${formatMoney(position.salaryMin)} – ${formatMoney(position.salaryMax)}` },
    { key: 'status', header: 'SITUAÇÃO', sortable: true, render: (position) => <StatusBadge tone={position.status === 'ACTIVE' ? 'success' : 'neutral'}>{position.status === 'ACTIVE' ? 'Ativo' : 'Inativo'}</StatusBadge> },
    {
      key: 'id',
      header: 'AÇÕES',
      render: (position) => (
        <div className="module-inline-actions">
          <Button size="sm" variant="quiet" icon="bi-pencil" aria-label={`Editar cargo ${position.title}`} onClick={() => openEdit({ type: 'position', value: position })} />
          {position.status === 'ACTIVE' && <Button size="sm" variant="quiet" icon="bi-slash-circle" aria-label={`Inativar cargo ${position.title}`} onClick={() => setInactivation({ type: 'position', value: position })} />}
        </div>
      ),
    },
  ]

  const departmentFilters = useMemo(() => [{
    id: 'status',
    label: 'Situação',
    options: [{ value: 'ACTIVE', label: 'Ativos' }, { value: 'INACTIVE', label: 'Inativos' }],
  }], [])
  const positionFilters = useMemo(() => [
    { id: 'departmentId', label: 'Departamento', options: activeDepartments.map((department) => ({ value: department.id, label: department.name })) },
    { id: 'status', label: 'Situação', options: [{ value: 'ACTIVE', label: 'Ativos' }, { value: 'INACTIVE', label: 'Inativos' }] },
  ], [activeDepartments])

  function openCreate(type: 'department' | 'position') {
    setFormType(type)
    setEditTarget(null)
    setFormOpen(true)
  }

  function openEdit(target: NonNullable<EditTarget>) {
    setEditTarget(target)
    setFormType(target.type)
    setFormOpen(true)
  }

  function saveDepartment(form: HTMLFormElement) {
    const values = new FormData(form)
    const name = String(values.get('name') ?? '').trim()
    const costCenter = String(values.get('costCenter') ?? '').trim()
    const parentId = String(values.get('parentId') ?? '') || null
    const managerId = String(values.get('managerId') ?? '')
    if (!name || !costCenter || !managerId) return
    if (data.departments.some((department) => department.name.toLocaleLowerCase() === name.toLocaleLowerCase() && department.id !== (editTarget?.type === 'department' ? editTarget.value.id : ''))) {
      setNotice('Já existe um departamento com esse nome.')
      return
    }

    const edited = editTarget?.type === 'department' ? editTarget.value : null
    let ancestorId = parentId
    const ancestors = new Set<string>()
    while (ancestorId && !ancestors.has(ancestorId)) {
      if (ancestorId === edited?.id) {
        setNotice('A hierarquia não pode criar um ciclo entre departamentos.')
        return
      }
      ancestors.add(ancestorId)
      ancestorId = data.departments.find((department) => department.id === ancestorId)?.parentId ?? null
    }
    const department: OrgDepartment = {
      id: edited?.id ?? createDemoId('department'),
      name,
      costCenter,
      parentId: parentId === edited?.id ? null : parentId,
      managerId,
      status: edited?.status ?? 'ACTIVE',
      history: [
        { date: todayISO(), description: edited ? 'Estrutura do departamento atualizada' : 'Departamento cadastrado' },
        ...(edited?.history ?? []),
      ],
    }
    const departments = edited
      ? data.departments.map((item) => item.id === edited.id ? department : item)
      : [...data.departments, department]
    const employees = edited
      ? data.employees.map((employee) => employee.department === edited.name ? { ...employee, department: name } : employee)
      : data.employees
    if (!saveDemoData({ ...data, departments, employees })) {
      setNotice('Não foi possível salvar. Verifique o aviso de armazenamento.')
      return
    }
    setNotice(`${name} ${edited ? 'atualizado' : 'cadastrado'} com sucesso.`)
    setFormOpen(false)
  }

  function savePosition(form: HTMLFormElement) {
    const values = new FormData(form)
    const title = String(values.get('title') ?? '').trim()
    const departmentId = String(values.get('departmentId') ?? '')
    const managerId = String(values.get('managerId') ?? '')
    const salaryMin = Number(values.get('salaryMin'))
    const salaryMax = Number(values.get('salaryMax'))
    if (!title || !departmentId || !managerId || salaryMin <= 0 || salaryMax < salaryMin) {
      setNotice('Confira o cargo, departamento, gestor e a faixa salarial.')
      return
    }
    const edited = editTarget?.type === 'position' ? editTarget.value : null
    const position: OrgPosition = {
      id: edited?.id ?? createDemoId('position'),
      title,
      departmentId,
      managerId,
      salaryMin,
      salaryMax,
      status: edited?.status ?? 'ACTIVE',
    }
    const positions = edited
      ? data.positions.map((item) => item.id === edited.id ? position : item)
      : [...data.positions, position]
    const oldDepartment = data.departments.find((department) => department.id === edited?.departmentId)
    const newDepartment = data.departments.find((department) => department.id === departmentId)
    const employees = edited
      ? data.employees.map((employee) => employee.position === edited.title && employee.department === oldDepartment?.name
        ? { ...employee, position: title, department: newDepartment?.name ?? employee.department }
        : employee)
      : data.employees
    const departments = oldDepartment && newDepartment && oldDepartment.id !== newDepartment.id
      ? data.departments.map((department) => department.id === newDepartment.id
        ? { ...department, history: [{ date: todayISO(), description: `Movimentação de cargo ${title} para o departamento` }, ...department.history] }
        : department)
      : data.departments
    if (!saveDemoData({ ...data, positions, employees, departments })) {
      setNotice('Não foi possível salvar. Verifique o aviso de armazenamento.')
      return
    }
    setNotice(`Cargo ${title} ${edited ? 'atualizado' : 'cadastrado'} com sucesso.`)
    setFormOpen(false)
  }

  function confirmInactivation() {
    if (!inactivation) return
    const departments = inactivation.type === 'department'
      ? data.departments.map((item) => item.id === inactivation.value.id
        ? { ...item, status: 'INACTIVE' as const, history: [{ date: todayISO(), description: 'Departamento inativado' }, ...item.history] }
        : item)
      : data.departments
    const positions = inactivation.type === 'position'
      ? data.positions.map((item) => item.id === inactivation.value.id ? { ...item, status: 'INACTIVE' as const } : item)
      : data.positions
    if (!saveDemoData({ ...data, departments, positions })) {
      setNotice('Não foi possível inativar o registro. Verifique o aviso de armazenamento.')
      return
    }
    setNotice(`${inactivation.type === 'department' ? 'Departamento' : 'Cargo'} inativado. Os vínculos históricos foram mantidos.`)
    setInactivation(null)
  }

  const selectedDepartment = data.departments.find((department) => department.id === selectedDepartmentId) ?? null
  const selectedEmployees = selectedDepartment
    ? data.employees.filter((employee) => employee.department === selectedDepartment.name)
    : []
  const selectedPositions = selectedDepartment
    ? data.positions.filter((position) => position.departmentId === selectedDepartment.id)
    : []

  return (
    <div className="module-page">
      <PageHeader
        eyebrow="ESTRUTURA ORGANIZACIONAL"
        title="Cargos e departamentos"
        description="Mantenha a hierarquia, os centros de custo e as posições da organização."
        actions={(
          <>
            <Button variant="secondary" icon="bi-person-badge" onClick={() => openCreate('position')}>Novo cargo</Button>
            <Button variant="primary" icon="bi-plus-lg" onClick={() => openCreate('department')}>Novo departamento</Button>
          </>
        )}
      />
      <div className="module-demo-note" role="note"><i className="bi bi-info-circle" aria-hidden="true" />Estrutura demonstrativa. Alterações são salvas somente neste navegador.</div>
      <div className="module-metrics" aria-label="Resumo da estrutura">
        <div className="module-metric"><span>Departamentos ativos</span><strong>{activeDepartments.length}</strong></div>
        <div className="module-metric"><span>Cargos ativos</span><strong>{activePositions.length}</strong></div>
        <div className="module-metric"><span>Colaboradores vinculados</span><strong>{data.employees.filter((employee) => employee.status === 'ATIVO').length}</strong></div>
        <div className="module-metric"><span>Centros de custo</span><strong>{new Set(data.departments.map((department) => department.costCenter)).size}</strong></div>
      </div>
      {notice && <div className="module-notice" role="status"><span><i className="bi bi-check-circle" aria-hidden="true" /> {notice}</span><Button variant="quiet" size="sm" icon="bi-x" aria-label="Dispensar mensagem" onClick={() => setNotice('')} /></div>}

      <nav className="module-settings-nav" aria-label="Visões da estrutura">
        {([
          ['departments', 'Departamentos'],
          ['positions', 'Cargos'],
          ['chart', 'Organograma'],
          ['history', 'Movimentações'],
        ] as Array<[OrgTab, string]>).map(([id, label]) => (
          <button key={id} type="button" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>
        ))}
      </nav>

      {tab === 'departments' && (
        <section className="module-section">
          <div className="module-section-header"><div><h2>Departamentos</h2><p>Gestores, hierarquia e centros de custo.</p></div></div>
          <DataTable rows={data.departments} columns={departmentColumns} rowKey={(row) => row.id} caption="Departamentos" searchLabel="Pesquisar departamentos" filters={departmentFilters} pageSize={8} />
        </section>
      )}
      {tab === 'positions' && (
        <section className="module-section">
          <div className="module-section-header"><div><h2>Cargos e faixas salariais</h2><p>Posições vinculadas a departamentos e gestores.</p></div></div>
          <DataTable rows={data.positions} columns={positionColumns} rowKey={(row) => row.id} caption="Cargos e faixas salariais" searchLabel="Pesquisar cargos" filters={positionFilters} pageSize={8} />
        </section>
      )}
      {tab === 'chart' && (
        <section className="module-section">
          <div className="module-section-header"><div><h2>Organograma</h2><p>Selecione uma unidade para consultar a equipe vinculada.</p></div></div>
          <div className="org-chart" role="tree" aria-label="Hierarquia organizacional">
            <ul className="org-chart-list">
              {activeDepartments.filter((department) => !department.parentId || !activeDepartments.some((parent) => parent.id === department.parentId)).map((root) => (
                <li key={root.id} role="treeitem" aria-expanded="true">
                  <button type="button" className="org-chart-node" onClick={() => setSelectedDepartmentId(root.id)}>
                    <strong>{root.name}</strong><span>Gestor: {employeeName(root.managerId)}</span><span>{data.employees.filter((employee) => employee.department === root.name).length} colaboradores</span>
                  </button>
                  <ul role="group">
                    {activeDepartments.filter((department) => department.parentId === root.id).map((child) => (
                      <li key={child.id} role="treeitem">
                        <button type="button" className="org-chart-node" onClick={() => setSelectedDepartmentId(child.id)}>
                          <strong>{child.name}</strong><span>Gestor: {employeeName(child.managerId)}</span><span>{data.employees.filter((employee) => employee.department === child.name).length} colaboradores</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      {tab === 'history' && (
        <section className="module-section">
          <div className="module-section-header"><div><h2>Movimentações internas</h2><p>Histórico demonstrativo de alterações na estrutura.</p></div></div>
          <div className="module-section-content">
            <ol className="module-history-list">
              {data.departments.flatMap((department) => department.history.map((item, index) => ({ ...item, department: department.name, id: `${department.id}-${index}` })))
                .sort((left, right) => right.date.localeCompare(left.date))
                .map((item) => <li key={item.id}><time>{formatDate(item.date)}</time><strong>{item.description}</strong><span>{item.department}</span></li>)}
            </ol>
          </div>
        </section>
      )}

      <Dialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={`${editTarget ? 'Editar' : 'Novo'} ${formType === 'department' ? 'departamento' : 'cargo'}`}
        description="Dados fictícios; os vínculos são refletidos nos demais módulos."
        className="module-form-dialog"
        footer={<><Button variant="secondary" onClick={() => setFormOpen(false)}>Cancelar</Button><Button variant="primary" onClick={() => {
          const form = document.getElementById('org-record-form')
          if (form instanceof HTMLFormElement) form.requestSubmit()
        }}>Salvar</Button></>}
      >
        <form id="org-record-form" className="module-form-grid" onSubmit={(event) => {
          event.preventDefault()
          formType === 'department' ? saveDepartment(event.currentTarget) : savePosition(event.currentTarget)
        }}>
          {formType === 'department' ? (
            <>
              <TextField name="name" label="Nome do departamento" required defaultValue={editTarget?.type === 'department' ? editTarget.value.name : ''} />
              <TextField name="costCenter" label="Centro de custo" required defaultValue={editTarget?.type === 'department' ? editTarget.value.costCenter : ''} />
              <SelectField name="parentId" label="Unidade superior" options={[{ value: '', label: 'Unidade principal' }, ...activeDepartments.filter((item) => item.id !== (editTarget?.type === 'department' ? editTarget.value.id : '')).map((item) => ({ value: item.id, label: item.name }))]} defaultValue={editTarget?.type === 'department' ? editTarget.value.parentId ?? '' : ''} />
              <SelectField name="managerId" label="Gestor responsável" required options={data.employees.filter((employee) => employee.status === 'ATIVO').map((employee) => ({ value: employee.id, label: employee.name }))} defaultValue={editTarget?.type === 'department' ? editTarget.value.managerId : 'employee-001'} />
            </>
          ) : (
            <>
              <TextField name="title" label="Nome do cargo" required defaultValue={editTarget?.type === 'position' ? editTarget.value.title : ''} />
              <SelectField name="departmentId" label="Departamento" required options={activeDepartments.map((department) => ({ value: department.id, label: department.name }))} defaultValue={editTarget?.type === 'position' ? editTarget.value.departmentId : activeDepartments[0]?.id} />
              <SelectField name="managerId" label="Gestor responsável" required options={data.employees.filter((employee) => employee.status === 'ATIVO').map((employee) => ({ value: employee.id, label: employee.name }))} defaultValue={editTarget?.type === 'position' ? editTarget.value.managerId : 'employee-001'} />
              <TextField name="salaryMin" label="Faixa salarial mínima (R$)" type="number" min="1" required defaultValue={editTarget?.type === 'position' ? editTarget.value.salaryMin : 4000} />
              <TextField name="salaryMax" label="Faixa salarial máxima (R$)" type="number" min="1" required defaultValue={editTarget?.type === 'position' ? editTarget.value.salaryMax : 8000} />
            </>
          )}
        </form>
      </Dialog>

      <DetailDrawer open={Boolean(selectedDepartment)} onClose={() => setSelectedDepartmentId('')} title={selectedDepartment?.name ?? 'Departamento'} description={selectedDepartment ? `Centro de custo ${selectedDepartment.costCenter} · Gestor ${employeeName(selectedDepartment.managerId)}` : undefined}>
        {selectedDepartment && (
          <div className="module-detail-content">
            <StatusBadge tone={selectedDepartment.status === 'ACTIVE' ? 'success' : 'neutral'}>{selectedDepartment.status === 'ACTIVE' ? 'Ativo' : 'Inativo'}</StatusBadge>
            <h3>Cargos vinculados</h3>
            <ul>{selectedPositions.map((position) => <li key={position.id}>{position.title} · {formatMoney(position.salaryMin)}–{formatMoney(position.salaryMax)}</li>)}</ul>
            <h3>Colaboradores ({selectedEmployees.length})</h3>
            <ul>{selectedEmployees.map((employee) => <li key={employee.id}>{employee.name} · {employee.position}</li>)}</ul>
            <h3>Histórico</h3>
            <ul>{selectedDepartment.history.map((item, index) => <li key={`${item.date}-${index}`}><time>{formatDate(item.date)}</time> · {item.description}</li>)}</ul>
          </div>
        )}
      </DetailDrawer>
      <ConfirmationDialog open={Boolean(inactivation)} onClose={() => setInactivation(null)} onConfirm={confirmInactivation} title="Inativar registro" message={`Inativar ${inactivation?.type === 'department' ? inactivation.value.name : inactivation?.type === 'position' ? inactivation.value.title : 'registro'}? Os vínculos existentes serão preservados.`} confirmLabel="Confirmar inativação" />
    </div>
  )
}

export default OrganizationPage
