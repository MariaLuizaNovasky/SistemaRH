import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Button from '../ui/Button'
import Dialog from '../ui/Dialog'
import { DateField, FormSection, SelectField, TextField } from '../ui/FormControls'
import { useDemoData } from '../../context/DemoDataContext'
import type { EmployeeFormValues, EmployeeRecord } from '../../types/employee'

interface EmployeeFormDraft {
  registration: string
  name: string
  cpf: string
  sex: EmployeeFormValues['sex']
  maritalStatus: EmployeeFormValues['maritalStatus']
  birthDate: string
  hireDate: string
  position: string
  department: string
  profile: EmployeeFormValues['profile']
  baseSalary: string
  email: string
  phone: string
}

type EmployeeFormErrors = Partial<Record<keyof EmployeeFormDraft, string>>

function nextRegistration(employees: EmployeeRecord[]) {
  const registrations = new Set(
    employees.map((item) => item.registration?.trim().toLocaleUpperCase('pt-BR')).filter(Boolean),
  )
  let number = employees.length + 101
  let registration = `RH-${String(number).padStart(4, '0')}`

  while (registrations.has(registration.toLocaleUpperCase('pt-BR'))) {
    number += 1
    registration = `RH-${String(number).padStart(4, '0')}`
  }

  return registration
}

function createDraft(employee: EmployeeRecord | null, employees: EmployeeRecord[]): EmployeeFormDraft {
  const registration = employee?.registration?.trim()
    || nextRegistration(employees.filter((item) => item.id !== employee?.id))

  if (!employee) {
    return {
      registration,
      name: '',
      cpf: '',
      sex: 'OUTRO',
      maritalStatus: 'SOLTEIRO',
      birthDate: '',
      hireDate: '',
      position: '',
      department: '',
      profile: 'OPERACIONAL',
      baseSalary: '',
      email: '',
      phone: '',
    }
  }

  return {
    registration,
    name: employee.name,
    cpf: employee.cpf,
    sex: employee.sex,
    maritalStatus: employee.maritalStatus,
    birthDate: employee.birthDate,
    hireDate: employee.hireDate,
    position: employee.position,
    department: employee.department,
    profile: employee.profile,
    baseSalary: String(employee.baseSalary),
    email: employee.email,
    phone: employee.phone,
  }
}

function formatCpf(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  return digits
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2')
}

interface EmployeeFormDialogProps {
  open: boolean
  employee: EmployeeRecord | null
  onClose: () => void
  onSave: (values: EmployeeFormValues) => void
}

function EmployeeFormDialog({ open, employee, onClose, onSave }: EmployeeFormDialogProps) {
  const { data } = useDemoData()
  const [draft, setDraft] = useState<EmployeeFormDraft>(() => createDraft(employee, data.employees))
  const [errors, setErrors] = useState<EmployeeFormErrors>({})
  const activeDepartments = data.departments.filter((department) => department.status === 'ACTIVE')
  const activePositions = data.positions.filter((position) => position.status === 'ACTIVE')

  useEffect(() => {
    if (open) {
      setDraft(createDraft(employee, data.employees))
      setErrors({})
    }
  }, [data.employees, employee, open])

  function updateField<K extends keyof EmployeeFormDraft>(field: K, value: EmployeeFormDraft[K]) {
    setDraft((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors: EmployeeFormErrors = {}
    const registration = draft.registration.trim()
    const cpfDigits = draft.cpf.replace(/\D/g, '')
    const salaryValue = Number(draft.baseSalary.replace(',', '.'))

    if (!registration) nextErrors.registration = 'Informe a matrícula.'
    else if (data.employees.some((item) => (
      item.id !== employee?.id
      && item.registration?.trim().toLocaleUpperCase('pt-BR') === registration.toLocaleUpperCase('pt-BR')
    ))) {
      nextErrors.registration = 'Já existe um colaborador com esta matrícula.'
    }
    if (!draft.name.trim()) nextErrors.name = 'Informe o nome completo.'
    if (cpfDigits.length !== 11) nextErrors.cpf = 'O CPF demonstrativo deve conter 11 dígitos.'
    if (!draft.birthDate) nextErrors.birthDate = 'Informe a data de nascimento.'
    if (!draft.hireDate) nextErrors.hireDate = 'Informe a data de admissão.'
    if (!draft.position.trim()) nextErrors.position = 'Informe o cargo.'
    if (!draft.department) nextErrors.department = 'Selecione um departamento.'
    if (!draft.baseSalary || !Number.isFinite(salaryValue) || salaryValue < 0) {
      nextErrors.baseSalary = 'Informe um salário base válido.'
    }
    if (draft.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)) {
      nextErrors.email = 'Informe um e-mail válido.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    onSave({
      ...draft,
      registration,
      name: draft.name.trim(),
      cpf: formatCpf(draft.cpf),
      position: draft.position.trim(),
      baseSalary: salaryValue,
      email: draft.email.trim(),
      phone: draft.phone.trim(),
    })
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={employee ? 'Editar colaborador' : 'Novo colaborador'}
      description="Cadastro demonstrativo. Os dados permanecem somente nesta sessão."
      className="employee-form-dialog"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" icon="bi-check2" type="submit" form="employee-form">
            Salvar colaborador
          </Button>
        </>
      )}
    >
      <form id="employee-form" className="employee-form" noValidate onSubmit={handleSubmit}>
        <FormSection
          title="Identificação"
          description="Dados pessoais usados para identificar o cadastro."
        >
          <TextField
            label="Matrícula"
            name="registration"
            value={draft.registration}
            onChange={(event) => updateField('registration', event.target.value)}
            error={errors.registration}
            hint="Gerada automaticamente; pode ser ajustada."
            required
          />
          <TextField
            label="Nome completo"
            name="name"
            value={draft.name}
            onChange={(event) => updateField('name', event.target.value)}
            error={errors.name}
            required
            autoComplete="name"
          />
          <TextField
            label="CPF"
            name="cpf"
            value={draft.cpf}
            onChange={(event) => updateField('cpf', formatCpf(event.target.value))}
            error={errors.cpf}
            hint="Dado fictício; informe 11 dígitos para validar o formulário."
            required
            inputMode="numeric"
            maxLength={14}
            autoComplete="off"
          />
          <SelectField
            label="Sexo"
            name="sex"
            value={draft.sex}
            onChange={(event) => updateField('sex', event.target.value as EmployeeFormDraft['sex'])}
            options={[
              { value: 'FEMININO', label: 'Feminino' },
              { value: 'MASCULINO', label: 'Masculino' },
              { value: 'OUTRO', label: 'Outro' },
            ]}
            required
          />
          <SelectField
            label="Estado civil"
            name="maritalStatus"
            value={draft.maritalStatus}
            onChange={(event) => updateField('maritalStatus', event.target.value as EmployeeFormDraft['maritalStatus'])}
            options={[
              { value: 'SOLTEIRO', label: 'Solteiro(a)' },
              { value: 'CASADO', label: 'Casado(a)' },
              { value: 'DIVORCIADO', label: 'Divorciado(a)' },
              { value: 'VIUVO', label: 'Viúvo(a)' },
            ]}
            required
          />
          <DateField
            label="Data de nascimento"
            name="birthDate"
            value={draft.birthDate}
            onChange={(event) => updateField('birthDate', event.target.value)}
            error={errors.birthDate}
            required
            autoComplete="bday"
          />
          <TextField
            label="Telefone"
            name="phone"
            value={draft.phone}
            onChange={(event) => updateField('phone', event.target.value)}
            placeholder="(00) 00000-0000"
            autoComplete="tel"
          />
          <TextField
            label="E-mail corporativo"
            name="email"
            type="email"
            value={draft.email}
            onChange={(event) => updateField('email', event.target.value)}
            error={errors.email}
            placeholder="nome@empresa.example"
            autoComplete="email"
          />
        </FormSection>

        <FormSection
          title="Vínculo profissional"
          description="Informações de cargo, departamento, perfil e remuneração demonstrativa."
        >
          <TextField
            label="Cargo"
            name="position"
            list="employee-position-options"
            value={draft.position}
            onChange={(event) => updateField('position', event.target.value)}
            error={errors.position}
            required
          />
          <datalist id="employee-position-options">
            {activePositions.map((position) => <option value={position.title} key={position.id} />)}
          </datalist>
          <SelectField
            label="Departamento"
            name="department"
            value={draft.department}
            onChange={(event) => updateField('department', event.target.value)}
            error={errors.department}
            options={[
              { value: '', label: 'Selecione um departamento' },
              ...activeDepartments.map((department) => ({ value: department.name, label: department.name })),
            ]}
            required
          />
          <DateField
            label="Data de admissão"
            name="hireDate"
            value={draft.hireDate}
            onChange={(event) => updateField('hireDate', event.target.value)}
            error={errors.hireDate}
            required
          />
          <SelectField
            label="Perfil de acesso"
            name="profile"
            value={draft.profile}
            onChange={(event) => updateField('profile', event.target.value as EmployeeFormDraft['profile'])}
            hint="Perfis alinhados ao enum atual do Java."
            options={[
              { value: 'OPERACIONAL', label: 'OPERACIONAL' },
              { value: 'ADMIN', label: 'ADMIN' },
            ]}
            required
          />
          <TextField
            label="Salário base demonstrativo (R$)"
            name="baseSalary"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={draft.baseSalary}
            onChange={(event) => updateField('baseSalary', event.target.value)}
            error={errors.baseSalary}
            hint="Não representa cálculo ou regra trabalhista."
            required
          />
        </FormSection>
      </form>
    </Dialog>
  )
}

export default EmployeeFormDialog
