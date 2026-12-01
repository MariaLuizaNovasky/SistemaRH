import type { DemoData, TimeAdjustment, TimePunch, WorkSchedule } from '../../types/demoData'
import type { EmployeeRecord } from '../../types/employee'
import { formatDate } from '../moduleUtils'
import { formatMinutesAsHours, getDailyTargetMinutes, getWorkedMinutes } from '../timeRecordService'
import { getPdfCompany } from './documentLayout'
import type { PdfCompany } from './documentLayout'

export interface TimeSheetDay {
  date: string
  weekday: string
  punches: Record<'ENTRY' | 'BREAK_START' | 'BREAK_END' | 'EXIT', string>
  expectedMinutes: number | null
  workedMinutes: number | null
  balanceMinutes: number | null
  observations: string
  status: string
}

export interface TimeSheetDocumentModel {
  company: PdfCompany
  branch: string
  employee: EmployeeRecord
  from: string
  to: string
  weeklyHours: number | null
  days: TimeSheetDay[]
  totals: {
    expectedMinutes: number | null
    workedMinutes: number | null
    overtimeMinutes: number
    deficitMinutes: number
    lateCount: number
    absenceCount: number
    bankMovementMinutes: number | null
  }
  previousBankBalance: null
  updatedBankBalance: null
}

const punchKinds = ['ENTRY', 'BREAK_START', 'BREAK_END', 'EXIT'] as const
const statusNames: Record<TimePunch['status'], string> = {
  REGULAR: 'Regular',
  LATE: 'Atraso registrado',
  ABSENT: 'Falta registrada',
  ADJUSTMENT: 'Com ajuste',
}
const approvalNames: Record<TimeAdjustment['status'], string> = {
  DRAFT: 'Rascunho',
  IN_REVIEW: 'Pendente',
  APPROVED: 'Aprovado',
  REJECTED: 'Rejeitado',
  CLOSED: 'Fechado',
}

function parseIsoDate(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

function isoDate(value: Date) {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}

function scheduleForDay(data: DemoData, record?: TimePunch): WorkSchedule | undefined {
  return record ? data.schedules.find((schedule) => schedule.id === record.scheduleId) : undefined
}

function dayAdjustments(adjustments: TimeAdjustment[], date: string) {
  return adjustments.filter((item) => item.date === date)
}

function dateLeave(data: DemoData, employeeId: string, date: string) {
  return data.leaveRequests.find((request) =>
    request.employeeId === employeeId
    && request.startDate <= date
    && request.endDate >= date
    && request.status !== 'REJECTED',
  )
}

export function buildTimeSheetDocumentModel(
  data: DemoData,
  employee: EmployeeRecord,
  from: string,
  to: string,
  branch: string,
): TimeSheetDocumentModel {
  if (!from || !to || from > to) throw new Error('Informe um período válido para o espelho de ponto.')
  const firstDay = parseIsoDate(from)
  const lastDay = parseIsoDate(to)
  const records = data.timePunches.filter((record) => record.employeeId === employee.id && record.date >= from && record.date <= to)
  const adjustments = data.timeAdjustments.filter((record) => record.employeeId === employee.id && record.date >= from && record.date <= to)
  const days: TimeSheetDay[] = []

  for (const cursor = new Date(firstDay); cursor <= lastDay; cursor.setDate(cursor.getDate() + 1)) {
    const date = isoDate(cursor)
    const record = records.find((item) => item.date === date)
    const schedule = scheduleForDay(data, record)
    const todaysAdjustments = dayAdjustments(adjustments, date)
    const leave = dateLeave(data, employee.id, date)
    const isWeekend = cursor.getDay() === 0 || cursor.getDay() === 6
    const isHoliday = data.settings.hr.holidays.includes(date)
    const groupedPunches = Object.fromEntries(punchKinds.map((kind) => [
      kind,
      (record?.punches.filter((punch) => punch.kind === kind) ?? []).map((punch) => (
        `${punch.time} (${punch.source === 'WEB' ? 'web' : 'demo'})`
      )).join(' / ') || '—',
    ])) as TimeSheetDay['punches']
    const worked = record && record.punches.some((punch) => punch.kind === 'ENTRY')
      && record.punches.some((punch) => punch.kind === 'EXIT')
      ? getWorkedMinutes(record)
      : null
    const expected = schedule ? getDailyTargetMinutes(schedule) : null
    const balance = worked !== null && expected !== null ? worked - expected : null
    const observations = [
      leave ? `${leave.type} (${approvalNames[leave.status]})` : '',
      isHoliday ? 'Feriado cadastrado' : '',
      todaysAdjustments.map((adjustment) => (
        `Ajuste ${approvalNames[adjustment.status]} ${adjustment.requestedTime}: ${adjustment.reason}`
      )).join(' · '),
      record?.status === 'ABSENT' ? 'Falta registrada no sistema' : '',
      record && record.status !== 'REGULAR' && record.status !== 'ABSENT' ? `Ocorrência: ${statusNames[record.status]}` : '',
      todaysAdjustments.flatMap((adjustment) => adjustment.history.map((item) => `${formatDate(item.date)} ${item.description}`)).join(' · '),
      record?.punches.some((punch) => punch.source === 'DEMO') ? 'Marcações demonstrativas' : '',
    ].filter(Boolean).join(' · ')
    const status = record
      ? statusNames[record.status]
      : leave
        ? leave.type
        : isHoliday
          ? 'Feriado'
          : isWeekend
            ? 'Fim de semana'
            : 'Sem marcação · ocorrência não classificada'
    days.push({
      date,
      weekday: new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(cursor),
      punches: groupedPunches,
      expectedMinutes: expected,
      workedMinutes: worked,
      balanceMinutes: balance,
      observations: observations || '—',
      status,
    })
  }

  const schedules = [...new Set(records.map((record) => record.scheduleId))]
    .map((id) => data.schedules.find((schedule) => schedule.id === id))
    .filter((schedule): schedule is WorkSchedule => Boolean(schedule))
  const balances = days.flatMap((day) => day.balanceMinutes === null ? [] : [day.balanceMinutes])
  const expectedDays = days.filter((day) => day.expectedMinutes !== null)
  const workedDays = days.filter((day) => day.workedMinutes !== null)

  return {
    company: getPdfCompany(data),
    branch,
    employee,
    from,
    to,
    weeklyHours: schedules.length === 1 ? schedules[0].weeklyHours : null,
    days,
    totals: {
      expectedMinutes: expectedDays.length ? expectedDays.reduce((sum, day) => sum + (day.expectedMinutes ?? 0), 0) : null,
      workedMinutes: workedDays.length ? workedDays.reduce((sum, day) => sum + (day.workedMinutes ?? 0), 0) : null,
      overtimeMinutes: balances.reduce((sum, value) => sum + Math.max(0, value), 0),
      deficitMinutes: balances.reduce((sum, value) => sum + Math.max(0, -value), 0),
      lateCount: records.filter((record) => record.status === 'LATE').length,
      absenceCount: records.filter((record) => record.status === 'ABSENT').length,
      bankMovementMinutes: balances.length ? balances.reduce((sum, value) => sum + value, 0) : null,
    },
    previousBankBalance: null,
    updatedBankBalance: null,
  }
}

export { formatMinutesAsHours }
