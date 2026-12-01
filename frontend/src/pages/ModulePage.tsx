import type { ModuleDefinition } from '../types/navigation'

function ModulePage({ module }: { module: ModuleDefinition }) {
  return (
    <section className="module-placeholder">
      <span className="module-placeholder-icon">
        <i className={`bi ${module.icon}`} aria-hidden="true" />
      </span>
      <div className="eyebrow">MÓDULO</div>
      <h1>{module.label}</h1>
      <p>{module.description}</p>
      <span className="module-coming-soon">
        <i className="bi bi-cone-striped" aria-hidden="true" />
        Área preparada para implementação
      </span>
    </section>
  )
}

export default ModulePage
