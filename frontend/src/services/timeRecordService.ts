import type { TimePunch, WorkSchedule } from '../types/demoData'

function toMinutes(value: string) {
  const [hours, minutes] = value.split(':').map(Number)
  return (hours ?? 0) * 60 + (minutes ?? 0)
}

export function getWorkedMinutes(record: TimePunch) {
  let workStart: number | null = null
  let total = 0

  for (const punch of record.punches) {
    const time = toMinutes(punch.time)
    if (punch.kind === 'ENTRY' || punch.kind === 'BREAK_END') {
      workStart = time
    } else if ((punch.kind === 'BREAK_START' || punch.kind === 'EXIT') && workStart !== null) {
      total += Math.max(0, time - workStart)
      workStart = null
    }
  }

  return total
}

export function getDailyTargetMinutes(schedule: WorkSchedule) {
  return Math.round(schedule.weeklyHours / 5 * 60)
}

export function formatMinutesAsHours(minutes: number) {
  const absolute = Math.abs(minutes)
  const hours = Math.floor(absolute / 60)
  const remainder = absolute % 60
  const sign = minutes < 0 ? '−' : minutes > 0 ? '+' : ''
  return `${sign}${hours}h ${String(remainder).padStart(2, '0')}m`
}
