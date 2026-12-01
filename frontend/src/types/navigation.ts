export interface ModuleDefinition {
  id: string
  label: string
  path: string
  icon: string
  description: string
}

export interface OpenModule extends ModuleDefinition {}
