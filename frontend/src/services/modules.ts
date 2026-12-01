import type { ModuleDefinition } from '../types/navigation'

export const modules: ModuleDefinition[] = [
  {
    id: 'overview',
    label: 'Visão geral',
    path: '/visao-geral',
    icon: 'bi-grid-1x2',
    description: 'Indicadores e atividade recente da área de pessoas.',
  },
  {
    id: 'employees',
    label: 'Colaboradores',
    path: '/colaboradores',
    icon: 'bi-people',
    description: 'Consulte e acompanhe os dados do quadro de colaboradores.',
  },
  {
    id: 'organization',
    label: 'Cargos e departamentos',
    path: '/cargos-departamentos',
    icon: 'bi-diagram-3',
    description: 'Estrutura organizacional, cargos e departamentos.',
  },
  {
    id: 'payroll',
    label: 'Folha de pagamento',
    path: '/folha-de-pagamento',
    icon: 'bi-receipt',
    description: 'Acompanhe os ciclos e documentos de folha de pagamento.',
  },
  {
    id: 'time',
    label: 'Gestão de ponto',
    path: '/gestao-de-ponto',
    icon: 'bi-clock-history',
    description: 'Consulte jornadas, registros e ocorrências de ponto.',
  },
  {
    id: 'time-off',
    label: 'Férias e ausências',
    path: '/ferias-e-ausencias',
    icon: 'bi-calendar2-week',
    description: 'Planejamento de férias e acompanhamento de ausências.',
  },
  {
    id: 'benefits',
    label: 'Benefícios',
    path: '/beneficios',
    icon: 'bi-heart',
    description: 'Visão de benefícios e adesões dos colaboradores.',
  },
  {
    id: 'reports',
    label: 'Relatórios',
    path: '/relatorios',
    icon: 'bi-bar-chart',
    description: 'Relatórios gerenciais e indicadores de recursos humanos.',
  },
  {
    id: 'settings',
    label: 'Configurações',
    path: '/configuracoes',
    icon: 'bi-sliders',
    description: 'Preferências e parâmetros da plataforma.',
  },
]

export const developmentModule: ModuleDefinition = {
  id: 'design-system',
  label: 'Design System',
  path: '/desenvolvimento/design-system',
  icon: 'bi-palette2',
  description: 'Catálogo interno de componentes e padrões visuais.',
}

export function getModuleByPath(path: string) {
  return [developmentModule, ...modules].find((module) => module.path === path) ?? modules[0]
}
