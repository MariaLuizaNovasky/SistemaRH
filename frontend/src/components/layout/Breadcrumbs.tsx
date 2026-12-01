import type { ModuleDefinition } from '../../types/navigation'

function Breadcrumbs({ module }: { module: ModuleDefinition }) {
  return (
    <nav aria-label="Breadcrumb" className="breadcrumbs">
      <span>Início</span>
      <i className="bi bi-chevron-right" aria-hidden="true" />
      <span className="breadcrumb-current" aria-current="page">{module.label}</span>
    </nav>
  )
}

export default Breadcrumbs
