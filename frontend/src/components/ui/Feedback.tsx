import type { ReactNode } from 'react'
import Button from './Button'

export function Toast({
  title,
  message,
  tone = 'success',
  onClose,
}: {
  title: string
  message: string
  tone?: 'success' | 'info' | 'warning' | 'danger'
  onClose: () => void
}) {
  return (
    <div className={`ui-toast ui-toast-${tone}`} role={tone === 'danger' ? 'alert' : 'status'}>
      <i className={`bi ${tone === 'success' ? 'bi-check-circle' : tone === 'danger' ? 'bi-exclamation-triangle' : tone === 'warning' ? 'bi-exclamation-circle' : 'bi-info-circle'}`} aria-hidden="true" />
      <div>
        <strong>{title}</strong>
        <span>{message}</span>
      </div>
      <Button variant="quiet" size="sm" icon="bi-x" aria-label="Dispensar mensagem" onClick={onClose} />
    </div>
  )
}

export function LoadingState({ label = 'Carregando conteúdo' }: { label?: string }) {
  return (
    <div className="ui-state ui-loading-state" role="status" aria-live="polite">
      <span className="ui-loading-indicator" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

export function ErrorState({
  title = 'Não foi possível carregar',
  description,
  action,
}: {
  title?: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="ui-state ui-error-state" role="alert">
      <i className="bi bi-exclamation-triangle" aria-hidden="true" />
      <strong>{title}</strong>
      <p>{description}</p>
      {action}
    </div>
  )
}

export function EmptyState({
  title = 'Nenhum dado disponível',
  description,
  action,
  compact = false,
}: {
  title?: string
  description?: string
  action?: ReactNode
  compact?: boolean
}) {
  return (
    <div className={`ui-state ui-empty-state${compact ? ' compact' : ''}`}>
      <i className="bi bi-inbox" aria-hidden="true" />
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {action}
    </div>
  )
}

export default EmptyState
