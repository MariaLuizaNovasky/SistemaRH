import type { ReactNode } from 'react'

export type StatusTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral'

function StatusBadge({ children, tone = 'neutral' }: { children: ReactNode; tone?: StatusTone }) {
  return (
    <span className={`status-badge status-${tone}`} role="status">
      <span aria-hidden="true" />
      {children}
    </span>
  )
}

export default StatusBadge
