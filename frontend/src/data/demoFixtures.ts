import { employeeFixtures, employeeDepartments, employeePositions } from './employeeFixtures'
import { calculateDemonstrativePayroll } from '../services/payrollService'
import type { DemoData } from '../types/demoData'

const initialDate = '2026-12-01'

const departmentManagers: Record<string, string> = {
  Pessoas: 'employee-001',
  Operações: 'employee-009',
  Engenharia: 'employee-004',
  Comercial: 'employee-005',
  Corporativo: 'employee-006',
  Produto: 'employee-008',
}

export function createDemoFixtures(): DemoData {
  const peopleDepartmentId = `department-${employeeDepartments.indexOf('Pessoas') + 1}`
  const departments = employeeDepartments.map((name, index) => ({
    id: `department-${index + 1}`,
    name,
    parentId: name === 'Pessoas' ? null : peopleDepartmentId,
    managerId: departmentManagers[name] ?? 'employee-001',
    costCenter: `CC-${String(index + 101)}`,
    status: 'ACTIVE' as const,
    history: [{ date: initialDate, description: 'Unidade incluída na estrutura demonstrativa' }],
  }))

  const positions = employeePositions.map((title, index) => {
    const employee = employeeFixtures.find((candidate) => candidate.position === title)
    const department = departments.find((candidate) => candidate.name === employee?.department) ?? departments[0]
    const salary = employee?.baseSalary ?? 6000
    return {
      id: `position-${index + 1}`,
      title,
      departmentId: department.id,
      managerId: department.managerId,
      salaryMin: Math.max(2500, Math.round(salary * 0.8 / 100) * 100),
      salaryMax: Math.round(salary * 1.25 / 100) * 100,
      status: 'ACTIVE' as const,
    }
  })

  const planDefinitions: Array<[string, string, string, number, number]> = [
    ['Vale-transporte', 'Vale-transporte', 'Mobilidade Exemplo', 420, 120],
    ['Vale-alimentação', 'Vale-alimentação', 'Cartão Exemplo', 650, 35],
    ['Vale-refeição', 'Vale-refeição', 'Cartão Exemplo', 780, 40],
    ['Plano de saúde', 'Plano de saúde', 'Saúde Exemplo', 890, 210],
    ['Plano odontológico', 'Plano odontológico', 'Sorriso Exemplo', 85, 18],
    ['Seguro de vida', 'Seguro de vida', 'Proteção Exemplo', 48, 0],
    ['Auxílio educação', 'Personalizado', 'SistemaRH', 300, 0],
  ]
  const plans = planDefinitions.map(([name, category, provider, monthlyValue, employeeDiscount], index) => ({
    id: `benefit-${index + 1}`,
    name,
    category,
    provider,
    monthlyValue: Number(monthlyValue),
    employeeDiscount: Number(employeeDiscount),
    status: 'ACTIVE' as const,
  }))

  const benefitEnrollments = employeeFixtures.flatMap((employee) => employee.benefits.map((benefitName, index) => {
    const plan = plans.find((candidate) => candidate.name === benefitName)
    return plan ? {
      id: `enrollment-${employee.id}-${index + 1}`,
      employeeId: employee.id,
      planId: plan.id,
      startDate: employee.hireDate,
      status: 'ACTIVE' as const,
      history: [{ date: employee.hireDate, description: `Adesão a ${plan.name}` }],
    } : []
  })).flat()

  const payroll = employeeFixtures.map((employee) => {
    const record = {
      id: `payroll-2026-12-${employee.id}`,
      employeeId: employee.id,
      competence: '2026-12',
      baseSalary: employee.baseSalary,
      overtimeHours: employee.id === 'employee-002' ? 4 : 0,
      otherEarnings: employee.id === 'employee-004' ? 250 : 0,
      benefits: employee.benefits.length * 120,
      deductions: employee.benefits.length * 35,
      inss: Math.round(employee.baseSalary * 0.08),
      irrf: Math.round(Math.max(0, employee.baseSalary - 2500) * 0.05),
      fgts: Math.round(employee.baseSalary * 0.08),
      status: 'DRAFT' as const,
      history: [{ date: initialDate, description: 'Prévia demonstrativa gerada' }],
    }
    const amounts = calculateDemonstrativePayroll(employee, record)
    return {
      ...record,
      demonstrativeAmounts: {
        overtime: amounts.overtime,
        gross: amounts.gross,
        totalDeductions: amounts.gross - amounts.net,
        net: amounts.net,
      },
    }
  })

  const timePunches = employeeFixtures.slice(0, 7).map((employee, index) => ({
    id: `punch-${employee.id}-2026-12-01`,
    employeeId: employee.id,
    date: initialDate,
    scheduleId: 'schedule-standard',
    punches: [
      { kind: 'ENTRY' as const, time: index === 1 ? '09:12' : '09:00', source: 'DEMO' as const },
      { kind: 'BREAK_START' as const, time: '12:00', source: 'DEMO' as const },
      { kind: 'BREAK_END' as const, time: '13:00', source: 'DEMO' as const },
      { kind: 'EXIT' as const, time: '18:00', source: 'DEMO' as const },
    ],
    status: index === 1 ? 'LATE' as const : 'REGULAR' as const,
    history: [{ date: initialDate, description: 'Marcações fictícias de demonstração' }],
  }))

  return {
    version: 1,
    employees: employeeFixtures,
    departments,
    positions,
    payroll,
    timePunches,
    timeAdjustments: [
      {
        id: 'adjustment-001',
        employeeId: 'employee-002',
        date: initialDate,
        requestedTime: '09:00',
        reason: 'Registro de entrada não capturado',
        status: 'IN_REVIEW',
        history: [{ date: initialDate, description: 'Solicitação enviada pelo colaborador' }],
      },
    ],
    closedTimePeriods: [],
    schedules: [
      { id: 'schedule-standard', name: 'Administrativo · 09h–18h', start: '09:00', end: '18:00', breakMinutes: 60, weeklyHours: 40, status: 'ACTIVE' },
      { id: 'schedule-operations', name: 'Operações · 08h–17h', start: '08:00', end: '17:00', breakMinutes: 60, weeklyHours: 40, status: 'ACTIVE' },
    ],
    leaveRequests: [
      {
        id: 'leave-001',
        employeeId: 'employee-002',
        type: 'Férias',
        startDate: '2027-01-11',
        endDate: '2027-01-22',
        days: 10,
        status: 'IN_REVIEW',
        accrualPeriod: '15/02/2025 – 14/02/2026',
        concessionPeriod: '15/02/2026 – 14/02/2027',
        medicalDocument: false,
        reason: 'Programação anual',
        history: [{ date: initialDate, description: 'Solicitação enviada para aprovação' }],
      },
      {
        id: 'leave-002',
        employeeId: 'employee-005',
        type: 'Licença médica',
        startDate: '2026-12-03',
        endDate: '2026-12-04',
        days: 2,
        status: 'APPROVED',
        accrualPeriod: 'N/A',
        concessionPeriod: 'N/A',
        medicalDocument: true,
        reason: 'Afastamento demonstrativo',
        history: [{ date: initialDate, description: 'Documento demonstrativo anexado' }],
      },
    ],
    benefitPlans: plans,
    benefitEnrollments,
    settings: {
      company: {
        legalName: 'SistemaRH Demonstração Ltda.',
        tradeName: 'SistemaRH',
        taxId: '00.000.000/0001-00',
        email: 'rh@example.test',
        phone: '(11) 4000-0000',
        address: 'Av. Corporativa, 100 · São Paulo/SP',
        branches: ['Matriz · São Paulo', 'Unidade · Campinas'],
        brand: 'SistemaRH',
      },
      security: {
        sessionMinutes: 30,
        mfaRequired: false,
        auditEnabled: true,
        demoUsers: [
          { id: 'user-001', employeeId: 'employee-001', profile: 'ADMIN', status: 'ACTIVE' },
          { id: 'user-002', employeeId: 'employee-002', profile: 'OPERACIONAL', status: 'ACTIVE' },
        ],
      },
      hr: {
        payrollClosingDay: 25,
        standardWeeklyHours: 40,
        overtimeMultiplier: 1.5,
        holidays: ['2026-12-25', '2027-01-01'],
        benefitTypes: plans.map((plan) => plan.category),
        absenceTypes: ['Férias', 'Licença médica', 'Licença pessoal', 'Afastamento'],
      },
      system: {
        notifications: true,
        language: 'pt-BR',
        dateFormat: 'dd/MM/yyyy',
        integrations: [
          { name: 'API Java (futura)', enabled: false },
          { name: 'Notificações por e-mail (futura)', enabled: false },
        ],
      },
    },
  }
}
