import { useMemo, useState } from 'react'
import Button from '../components/ui/Button'
import DataTable from '../components/ui/DataTable'
import type { DataTableColumn } from '../components/ui/DataTable'
import { ConfirmationDialog } from '../components/ui/Dialog'
import PageHeader from '../components/ui/PageHeader'
import StatusBadge from '../components/ui/StatusBadge'
import EmployeeDetailsDrawer from '../components/employees/EmployeeDetailsDrawer'
import EmployeeFormDialog from '../components/employees/EmployeeFormDialog'
import { useDemoData } from '../context/DemoDataContext'
import { useAuth } from '../context/AuthContext'
import type { EmployeeFormValues, EmployeeRecord } from '../types/employee'

function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' })
    .format(new Date(`${value}T12:00:00`))
}

function escapeCsv(value: string) {
  return `"${value.replace(/"/g, '""')}"`
}

function EmployeesPage() {
  const { data, saveDemoData } = useDemoData()
  const employees = data.employees
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeRecord | null>(null)
  const [editingEmployee, setEditingEmployee] = useState<EmployeeRecord | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [terminationTarget, setTerminationTarget] = useState<EmployeeRecord | null>(null)
  const [notice, setNotice] = useState('')
  const { user, can } = useAuth()
  const canEdit = can('manage-employees')
  const canExport = can('export-employees')
  const canViewCompensation = can('view-compensation')
  const canViewBankDetails = can('view-bank-details')

  const activeCount = employees.filter((employee) => employee.status === 'ATIVO').length
  const inactiveCount = employees.length - activeCount

  const filters = useMemo(() => [
    {
      id: 'department',
      label: 'Departamento',
      options: data.departments.map((department) => ({ value: department.name, label: department.name })),
    },
    {
      id: 'position',
      label: 'Cargo',
      options: data.positions.map((position) => ({ value: position.title, label: position.title })),
    },
    {
      id: 'status',
      label: 'Situação',
      options: [
        { value: 'ATIVO', label: 'Ativo' },
        { value: 'DESLIGADO', label: 'Desligado' },
      ],
    },
  ], [data.departments, data.positions])

  const columns: DataTableColumn<EmployeeRecord>[] = [
    {
      key: 'name',
      header: 'COLABORADOR',
      sortable: true,
      searchValue: (employee) => [
        employee.name,
        employee.cpf,
        employee.cpf.replace(/\D/g, ''),
        employee.registration,
      ].join(' '),
      render: (employee) => (
        <button
          type="button"
          className="employee-name-button"
          onClick={() => setSelectedEmployee(employee)}
        >
          <span className="employee-name-avatar" aria-hidden="true">
            {employee.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
          </span>
          <span>
            <strong>{employee.name}</strong>
            <small>{employee.registration} · {employee.cpf}</small>
          </span>
        </button>
      ),
    },
    { key: 'position', header: 'CARGO', sortable: true },
    { key: 'department', header: 'DEPARTAMENTO', sortable: true },
    {
      key: 'hireDate',
      header: 'ADMISSÃO',
      sortable: true,
      sortValue: (employee) => employee.hireDate,
      render: (employee) => formatDate(employee.hireDate),
    },
    {
      key: 'status',
      header: 'SITUAÇÃO',
      sortable: true,
      render: (employee) => (
        <StatusBadge tone={employee.status === 'ATIVO' ? 'success' : 'neutral'}>
          {employee.status === 'ATIVO' ? 'Ativo' : 'Desligado'}
        </StatusBadge>
      ),
    },
    {
      key: 'id',
      header: 'AÇÕES',
      render: (employee) => (
        <div className="employee-row-actions">
          <Button
            variant="quiet"
            size="sm"
            icon="bi-eye"
            aria-label={`Consultar ${employee.name}`}
            onClick={() => setSelectedEmployee(employee)}
          />
          {canEdit && (
            <Button
              variant="quiet"
              size="sm"
              icon="bi-pencil"
              aria-label={`Editar ${employee.name}`}
              onClick={() => openEdit(employee)}
            />
          )}
        </div>
      ),
    },
  ]

  function openEdit(employee: EmployeeRecord) {
    setSelectedEmployee(null)
    setEditingEmployee(employee)
    setFormOpen(true)
  }

  function openCreate() {
    setEditingEmployee(null)
    setFormOpen(true)
  }

  function saveEmployee(values: EmployeeFormValues) {
    if (editingEmployee) {
      const updatedEmployees = employees.map((employee) => (
        employee.id === editingEmployee.id
          ? {
              ...employee,
              ...values,
              history: [
                { date: new Date().toISOString().slice(0, 10), description: 'Cadastro atualizado', author: user?.name ?? 'Demonstração' },
                ...employee.history,
              ],
            }
          : employee
      ))
      if (!saveDemoData({ ...data, employees: updatedEmployees })) {
        setNotice('Não foi possível salvar o cadastro. Confira o aviso de armazenamento.')
        return
      }
      setNotice(`Cadastro de ${values.name} atualizado.`)
    } else {
      const nextNumber = employees.length + 101
      const newEmployee: EmployeeRecord = {
        ...values,
        id: window.crypto.randomUUID(),
        registration: `RH-${String(nextNumber).padStart(4, '0')}`,
        terminationDate: null,
        status: 'ATIVO',
        bankName: 'Não informado',
        bankBranch: '',
        bankAccount: '',
        benefits: [],
        workSchedule: 'Não informado',
        vacationBalance: 0,
        documents: [],
        history: [
          { date: values.hireDate, description: 'Admissão registrada', author: user?.name ?? 'Demonstração' },
        ],
      }
      if (!saveDemoData({ ...data, employees: [...employees, newEmployee] })) {
        setNotice('Não foi possível salvar o cadastro. Confira o aviso de armazenamento.')
        return
      }
      setNotice(`Colaborador ${values.name} cadastrado com matrícula ${newEmployee.registration}.`)
    }

    setFormOpen(false)
    setEditingEmployee(null)
  }

  function terminateEmployee() {
    if (!terminationTarget) return
    const terminationDate = new Date().toISOString().slice(0, 10)

    const updatedEmployees = employees.map((employee) => (
      employee.id === terminationTarget.id
        ? {
            ...employee,
            status: 'DESLIGADO' as const,
            terminationDate,
            history: [
              { date: terminationDate, description: 'Desligamento registrado na demonstração', author: user?.name ?? 'Demonstração' },
              ...employee.history,
            ],
          }
        : employee
    ))
    if (!saveDemoData({ ...data, employees: updatedEmployees })) {
      setNotice('Não foi possível registrar o desligamento. Confira o aviso de armazenamento.')
      return
    }
    setSelectedEmployee(null)
    setNotice(`${terminationTarget.name} foi marcado como desligado nesta sessão demonstrativa.`)
    setTerminationTarget(null)
  }

  function exportEmployees() {
    const headings = ['Matrícula', 'Nome', 'CPF', 'Cargo', 'Departamento', 'Admissão', 'Situação']
    const rows = employees.map((employee) => [
      employee.registration,
      employee.name,
      employee.cpf,
      employee.position,
      employee.department,
      formatDate(employee.hireDate),
      employee.status === 'ATIVO' ? 'Ativo' : 'Desligado',
    ])
    const csv = [headings, ...rows]
      .map((row) => row.map((value) => escapeCsv(value)).join(';'))
      .join('\r\n')
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' })
    const downloadUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = 'colaboradores-demonstracao.csv'
    link.click()
    URL.revokeObjectURL(downloadUrl)
    setNotice('Exportação CSV demonstrativa iniciada.')
  }

  return (
    <div className="employees-page">
      <PageHeader
        eyebrow="GESTÃO DE PESSOAS"
        title="Colaboradores"
        description="Consulte e mantenha os registros do quadro de pessoas."
        actions={(
          <>
            {canExport && (
              <Button variant="secondary" icon="bi-download" onClick={exportEmployees}>
                Exportar CSV
              </Button>
            )}
            {canEdit && (
              <Button variant="primary" icon="bi-plus-lg" onClick={openCreate}>
                Novo colaborador
              </Button>
            )}
          </>
        )}
      />

      <div className="employee-demo-banner" role="note">
        <i className="bi bi-info-circle" aria-hidden="true" />
        <span>
          Dados inteiramente fictícios. Alterações existem somente nesta sessão e não são gravadas no backend.
        </span>
      </div>

      <section className="employee-summary-strip" aria-label="Resumo do quadro de colaboradores">
        <div><span>Total de registros</span><strong>{employees.length}</strong></div>
        <div><span>Ativos</span><strong>{activeCount}</strong></div>
        <div><span>Desligados</span><strong>{inactiveCount}</strong></div>
        <span className="employee-summary-role">Acesso: {user?.profile}</span>
      </section>

      {notice && (
        <div className="employee-inline-notice" role="status" aria-live="polite">
          <i className="bi bi-check-circle" aria-hidden="true" />
          <span>{notice}</span>
          <Button
            variant="quiet"
            size="sm"
            icon="bi-x"
            aria-label="Dispensar mensagem"
            onClick={() => setNotice('')}
          />
        </div>
      )}

      <section className="employee-directory-panel" aria-label="Diretório de colaboradores">
        <div className="employee-directory-heading">
          <div>
            <h2>Diretório</h2>
            <p>Pesquise por nome, CPF ou matrícula. Filtre, ordene e consulte os registros.</p>
          </div>
          <span className="employee-data-source">
            <i className="bi bi-circle-fill" aria-hidden="true" />
            Base demonstrativa
          </span>
        </div>
        <DataTable
          rows={employees}
          columns={columns}
          rowKey={(employee) => employee.id}
          caption="Diretório de colaboradores demonstrativos"
          searchLabel="Pesquisar por nome, CPF ou matrícula"
          searchPlaceholder="Nome, CPF ou matrícula..."
          filters={filters}
          pageSize={8}
          emptyTitle="Nenhum colaborador encontrado"
          emptyDescription="Altere a pesquisa ou remova filtros para ver outros registros."
        />
      </section>

      <EmployeeDetailsDrawer
        employee={selectedEmployee}
        canEdit={canEdit}
        canViewCompensation={canViewCompensation}
        canViewBankDetails={canViewBankDetails}
        onClose={() => setSelectedEmployee(null)}
        onEdit={openEdit}
        onTerminate={(employee) => {
          setSelectedEmployee(null)
          setTerminationTarget(employee)
        }}
      />

      <EmployeeFormDialog
        open={formOpen}
        employee={editingEmployee}
        onClose={() => {
          setFormOpen(false)
          setEditingEmployee(null)
        }}
        onSave={saveEmployee}
      />

      <ConfirmationDialog
        open={terminationTarget !== null}
        onClose={() => setTerminationTarget(null)}
        onConfirm={terminateEmployee}
        title="Registrar desligamento"
        message={`Marcar ${terminationTarget?.name ?? 'este colaborador'} como desligado? O registro será mantido no diretório e no histórico. Esta ação altera apenas os dados fictícios da sessão.`}
        confirmLabel="Confirmar desligamento"
      />
    </div>
  )
}

export default EmployeesPage
