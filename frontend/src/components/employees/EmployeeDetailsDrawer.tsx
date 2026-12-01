import Button from '../ui/Button'
import { DetailDrawer } from '../ui/Dialog'
import EmptyState from '../ui/Feedback'
import StatusBadge from '../ui/StatusBadge'
import Tabs from '../ui/Tabs'
import type { EmployeeRecord } from '../../types/employee'

interface EmployeeDetailsDrawerProps {
  employee: EmployeeRecord | null
  canEdit: boolean
  canViewCompensation: boolean
  canViewBankDetails: boolean
  onClose: () => void
  onEdit: (employee: EmployeeRecord) => void
  onTerminate: (employee: EmployeeRecord) => void
}

function formatDate(value: string | null) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(new Date(`${value}T12:00:00`))
}

function DetailValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="employee-detail-value">
      <span>{label}</span>
      <strong>{value || '—'}</strong>
    </div>
  )
}

function EmployeeDetailsDrawer({
  employee,
  canEdit,
  canViewCompensation,
  canViewBankDetails,
  onClose,
  onEdit,
  onTerminate,
}: EmployeeDetailsDrawerProps) {
  if (!employee) return null

  const statusLabel = employee.status === 'ATIVO' ? 'Ativo' : 'Desligado'
  const salary = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
    .format(employee.baseSalary)

  const tabs = [
    {
      id: 'overview',
      label: 'Visão geral',
      content: (
        <div className="employee-detail-grid">
          <DetailValue label="Matrícula" value={employee.registration} />
          <DetailValue label="CPF" value={employee.cpf} />
          <DetailValue label="Cargo" value={employee.position} />
          <DetailValue label="Departamento" value={employee.department} />
          <DetailValue label="Data de admissão" value={formatDate(employee.hireDate)} />
          <DetailValue label="Perfil de acesso" value={employee.profile} />
          <DetailValue label="E-mail corporativo" value={employee.email} />
          <DetailValue label="Telefone" value={employee.phone} />
        </div>
      ),
    },
    {
      id: 'personal',
      label: 'Dados pessoais',
      content: (
        <div className="employee-detail-grid">
          <DetailValue label="Nome completo" value={employee.name} />
          <DetailValue label="CPF" value={employee.cpf} />
          <DetailValue label="Sexo" value={employee.sex} />
          <DetailValue label="Estado civil" value={employee.maritalStatus} />
          <DetailValue label="Data de nascimento" value={formatDate(employee.birthDate)} />
          <DetailValue label="Telefone" value={employee.phone} />
        </div>
      ),
    },
    {
      id: 'contract',
      label: 'Dados contratuais',
      content: (
        <div className="employee-detail-grid">
          <DetailValue label="Matrícula" value={employee.registration} />
          <DetailValue label="Cargo" value={employee.position} />
          <DetailValue label="Departamento" value={employee.department} />
          <DetailValue label="Data de admissão" value={formatDate(employee.hireDate)} />
          <DetailValue label="Data de desligamento" value={formatDate(employee.terminationDate)} />
          <DetailValue label="Situação" value={statusLabel} />
        </div>
      ),
    },
    {
      id: 'bank',
      label: 'Dados bancários',
      content: canViewBankDetails ? (
        <div className="employee-detail-grid">
          <DetailValue label="Instituição" value={employee.bankName} />
          <DetailValue label="Agência" value={employee.bankBranch} />
          <DetailValue label="Conta" value={employee.bankAccount} />
        </div>
      ) : (
        <EmptyState
          title="Acesso restrito"
          description="Dados bancários ficam disponíveis somente para perfis autorizados."
        />
      ),
    },
    {
      id: 'compensation',
      label: 'Remuneração',
      content: canViewCompensation ? (
        <div className="employee-detail-grid">
          <DetailValue label="Salário base demonstrativo" value={salary} />
          <p className="employee-demo-disclaimer">
            Valor fictício para demonstração; não representa cálculo ou regra trabalhista.
          </p>
        </div>
      ) : (
        <EmptyState
          title="Acesso restrito"
          description="Informações de remuneração ficam disponíveis somente para perfis autorizados."
        />
      ),
    },
    {
      id: 'benefits',
      label: 'Benefícios',
      content: employee.benefits.length ? (
        <ul className="employee-detail-list">
          {employee.benefits.map((benefit) => (
            <li key={benefit}><i className="bi bi-check2" aria-hidden="true" />{benefit}</li>
          ))}
        </ul>
      ) : <EmptyState title="Nenhum benefício cadastrado" />,
    },
    {
      id: 'schedule',
      label: 'Jornada',
      content: <DetailValue label="Jornada demonstrativa" value={employee.workSchedule} />,
    },
    {
      id: 'time-off',
      label: 'Férias e ausências',
      content: (
        <div className="employee-detail-grid">
          <DetailValue label="Saldo demonstrativo de férias" value={`${employee.vacationBalance} dias`} />
          <p className="employee-demo-disclaimer">
            Saldos e períodos são fictícios e não constituem apuração legal.
          </p>
        </div>
      ),
    },
    {
      id: 'documents',
      label: 'Documentos',
      content: employee.documents.length ? (
        <ul className="employee-detail-list">
          {employee.documents.map((documentName) => (
            <li key={documentName}>
              <i className="bi bi-file-earmark-text" aria-hidden="true" />
              {documentName}
              <span className="employee-document-demo">Demonstração</span>
            </li>
          ))}
        </ul>
      ) : <EmptyState title="Nenhum documento disponível" />,
    },
    {
      id: 'history',
      label: 'Histórico',
      content: employee.history.length ? (
        <ol className="employee-history-list">
          {employee.history.map((entry, index) => (
            <li key={`${entry.date}-${index}`}>
              <time dateTime={entry.date}>{formatDate(entry.date)}</time>
              <strong>{entry.description}</strong>
              <span>Responsável: {entry.author}</span>
            </li>
          ))}
        </ol>
      ) : <EmptyState title="Nenhuma movimentação registrada" />,
    },
  ]

  return (
    <DetailDrawer
      open={Boolean(employee)}
      onClose={onClose}
      title={employee.name}
      description={`Matrícula ${employee.registration} · ${employee.position}`}
      footer={(
        <>
          {canEdit && employee.status === 'ATIVO' && (
            <Button
              variant="danger"
              icon="bi-person-dash"
              onClick={() => onTerminate(employee)}
            >
              Desligar
            </Button>
          )}
          <span className="employee-drawer-footer-spacer" />
          <Button variant="secondary" onClick={onClose}>Fechar</Button>
          {canEdit && (
            <Button
              variant="primary"
              icon="bi-pencil"
              onClick={() => onEdit(employee)}
            >
              Editar
            </Button>
          )}
        </>
      )}
    >
      <div className="employee-drawer-summary">
        <span className="employee-drawer-avatar" aria-hidden="true">
          {employee.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
        </span>
        <div>
          <strong>{employee.name}</strong>
          <span>{employee.department} · {employee.profile}</span>
        </div>
        <StatusBadge tone={employee.status === 'ATIVO' ? 'success' : 'neutral'}>
          {statusLabel}
        </StatusBadge>
      </div>
      <Tabs key={employee.id} items={tabs} />
    </DetailDrawer>
  )
}

export default EmployeeDetailsDrawer
