export type EmployeeProfile = 'ADMIN' | 'OPERACIONAL'
export type EmployeeStatus = 'ATIVO' | 'DESLIGADO'
export type EmployeeSex = 'MASCULINO' | 'FEMININO' | 'OUTRO'
export type MaritalStatus = 'SOLTEIRO' | 'CASADO' | 'DIVORCIADO' | 'VIUVO'

export interface EmployeeRecord {
  id: string
  registration: string
  name: string
  cpf: string
  sex: EmployeeSex
  maritalStatus: MaritalStatus
  birthDate: string
  hireDate: string
  terminationDate: string | null
  position: string
  department: string
  profile: EmployeeProfile
  baseSalary: number
  status: EmployeeStatus
  email: string
  phone: string
  bankName: string
  bankBranch: string
  bankAccount: string
  benefits: string[]
  workSchedule: string
  vacationBalance: number
  documents: string[]
  history: Array<{ date: string; description: string; author: string }>
}

export type EmployeeFormValues = Pick<
  EmployeeRecord,
  'registration' | 'name' | 'cpf' | 'sex' | 'maritalStatus' | 'birthDate' | 'hireDate' |
  'position' | 'department' | 'profile' | 'baseSalary' | 'email' | 'phone'
>
