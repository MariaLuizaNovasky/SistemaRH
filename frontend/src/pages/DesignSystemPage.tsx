import { useState } from 'react'
import Button from '../components/ui/Button'
import DataTable from '../components/ui/DataTable'
import type { DataTableColumn } from '../components/ui/DataTable'
import { ConfirmationDialog, DetailDrawer } from '../components/ui/Dialog'
import { DateField, FormSection, SelectField, TextField } from '../components/ui/FormControls'
import { EmptyState, ErrorState, LoadingState, Toast } from '../components/ui/Feedback'
import PageHeader from '../components/ui/PageHeader'
import StatusBadge from '../components/ui/StatusBadge'
import Tabs from '../components/ui/Tabs'

interface DirectoryExample {
  id: string
  name: string
  role: string
  department: string
  status: string
}

const directoryExamples: DirectoryExample[] = [
  { id: 'rh-01', name: 'Beatriz Almeida', role: 'Analista de pessoas', department: 'Pessoas', status: 'Ativo' },
  { id: 'rh-02', name: 'Caio Oliveira', role: 'Engenheiro de software', department: 'Engenharia', status: 'Ativo' },
  { id: 'rh-03', name: 'Daniela Costa', role: 'Coordenadora comercial', department: 'Comercial', status: 'Em férias' },
  { id: 'rh-04', name: 'Eduardo Ribeiro', role: 'Analista financeiro', department: 'Corporativo', status: 'Ativo' },
  { id: 'rh-05', name: 'Fernanda Martins', role: 'Especialista de operações', department: 'Operações', status: 'Afastado' },
  { id: 'rh-06', name: 'Gustavo Mendes', role: 'Designer de produto', department: 'Produto', status: 'Ativo' },
  { id: 'rh-07', name: 'Helena Souza', role: 'Gerente de pessoas', department: 'Pessoas', status: 'Ativo' },
  { id: 'rh-08', name: 'Igor Carvalho', role: 'Analista de dados', department: 'Engenharia', status: 'Em férias' },
]

const directoryColumns: DataTableColumn<DirectoryExample>[] = [
  { key: 'name', header: 'Colaborador', sortable: true },
  { key: 'role', header: 'Cargo', sortable: true },
  { key: 'department', header: 'Departamento', sortable: true },
  {
    key: 'status',
    header: 'Status',
    sortable: true,
    render: ({ status }) => (
      <StatusBadge tone={status === 'Ativo' ? 'success' : status === 'Afastado' ? 'warning' : 'info'}>
        {status}
      </StatusBadge>
    ),
  },
]

const directoryFilters = [
  {
    id: 'department',
    label: 'Departamento',
    options: ['Comercial', 'Corporativo', 'Engenharia', 'Operações', 'Pessoas', 'Produto']
      .map((value) => ({ value, label: value })),
  },
  {
    id: 'status',
    label: 'Status',
    options: ['Ativo', 'Em férias', 'Afastado'].map((value) => ({ value, label: value })),
  },
]

const tabExamples = [
  {
    id: 'overview',
    label: 'Resumo',
    content: <p className="ui-demo-copy">Abas mantêm conteúdo relacionado em uma mesma área de trabalho.</p>,
  },
  {
    id: 'history',
    label: 'Histórico',
    content: <p className="ui-demo-copy">A navegação por setas, Home e End é suportada pelo teclado.</p>,
  },
  {
    id: 'settings',
    label: 'Preferências',
    content: <p className="ui-demo-copy">A aba selecionada é anunciada com os atributos ARIA apropriados.</p>,
  },
]

function DesignSystemPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState('')

  function showMessage(message: string) {
    setToastMessage(message)
  }

  return (
    <div className="ui-design-page">
      <PageHeader
        eyebrow="BIBLIOTECA INTERNA · V 1.0"
        title="Design System"
        description="Componentes e padrões de interface do SistemaRH."
      />

      <section className="ui-showcase-section" aria-labelledby="ds-actions-title">
        <div className="ui-section-heading">
          <div>
            <h2 id="ds-actions-title">Ações</h2>
            <p>Botões com hierarquia e estados de interação consistentes.</p>
          </div>
          <span className="ui-component-tag">Button</span>
        </div>
        <div className="ui-showcase-card ui-button-examples">
          <Button variant="primary" icon="bi-plus-lg" onClick={() => setDialogOpen(true)}>
            Ação primária
          </Button>
          <Button variant="secondary" icon="bi-download">
            Ação secundária
          </Button>
          <Button variant="quiet" icon="bi-three-dots" aria-label="Mais ações" />
          <Button variant="danger" icon="bi-trash">
            Ação destrutiva
          </Button>
          <Button variant="secondary" busy>
            Processando
          </Button>
          <Button variant="secondary" disabled>
            Indisponível
          </Button>
          <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
            Abrir painel lateral
          </Button>
        </div>
      </section>

      <section className="ui-showcase-section" aria-labelledby="ds-form-title">
        <div className="ui-section-heading">
          <div>
            <h2 id="ds-form-title">Campos e formulários</h2>
            <p>Controles de texto, seleção e data com rótulos, ajuda e validação acessíveis.</p>
          </div>
          <span className="ui-component-tag">Form controls</span>
        </div>
        <form
          className="ui-showcase-card"
          onSubmit={(event) => {
            event.preventDefault()
            showMessage('Os componentes do formulário estão respondendo corretamente.')
          }}
        >
          <FormSection
            title="Dados de referência"
            description="Exemplo de campos organizados por assunto."
            className="ui-demo-form-section"
          >
            <TextField
              label="Nome completo"
              name="name"
              placeholder="Ex.: Mariana Lopes"
              hint="Utilize o nome de identificação corporativa."
              required
            />
            <SelectField
              label="Departamento"
              name="department"
              defaultValue=""
              options={[
                { value: '', label: 'Selecione um departamento' },
                { value: 'people', label: 'Pessoas' },
                { value: 'engineering', label: 'Engenharia' },
                { value: 'operations', label: 'Operações' },
              ]}
              required
            />
            <DateField label="Data de referência" name="referenceDate" />
            <TextField
              label="Código de matrícula"
              name="employeeCode"
              placeholder="Ex.: RH-1042"
              error="Este campo é exibido para demonstrar o estado de validação."
              aria-invalid="true"
            />
          </FormSection>
          <div className="ui-form-actions">
            <Button type="reset" variant="secondary">Limpar</Button>
            <Button type="submit" variant="primary">Salvar exemplo</Button>
          </div>
        </form>
      </section>

      <section className="ui-showcase-section" aria-labelledby="ds-tabs-title">
        <div className="ui-section-heading">
          <div>
            <h2 id="ds-tabs-title">Abas internas</h2>
            <p>Conteúdo relacionado com navegação por teclado e sem sair do contexto atual.</p>
          </div>
          <span className="ui-component-tag">Tabs</span>
        </div>
        <div className="ui-showcase-card">
          <Tabs items={tabExamples} />
        </div>
      </section>

      <section className="ui-showcase-section" aria-labelledby="ds-status-title">
        <div className="ui-section-heading">
          <div>
            <h2 id="ds-status-title">Status e feedback</h2>
            <p>Estados semânticos para confirmação, informação e atenção.</p>
          </div>
          <span className="ui-component-tag">Status · feedback</span>
        </div>
        <div className="ui-showcase-card ui-feedback-examples">
          <div className="ui-status-examples">
            <StatusBadge tone="success">Ativo</StatusBadge>
            <StatusBadge tone="info">Em análise</StatusBadge>
            <StatusBadge tone="warning">Pendente</StatusBadge>
            <StatusBadge tone="danger">Inconsistente</StatusBadge>
            <StatusBadge tone="neutral">Arquivado</StatusBadge>
          </div>
          <div className="ui-feedback-actions">
            <Button variant="secondary" onClick={() => showMessage('A alteração foi registrada com sucesso.')}>
              Exibir notificação
            </Button>
          </div>
          {toastMessage && (
            <Toast
              title="Ação demonstrativa"
              message={toastMessage}
              onClose={() => setToastMessage('')}
            />
          )}
        </div>
      </section>

      <section className="ui-showcase-section" aria-labelledby="ds-table-title">
        <div className="ui-section-heading">
          <div>
            <h2 id="ds-table-title">Tabela e barra de ferramentas</h2>
            <p>Pesquisa, filtros combinados, ordenação e paginação client-side.</p>
          </div>
          <span className="ui-component-tag">DataTable · TableToolbar</span>
        </div>
        <div className="ui-showcase-card ui-table-card">
          <DataTable
            caption="Diretório demonstrativo de colaboradores"
            rows={directoryExamples}
            columns={directoryColumns}
            rowKey={(row) => row.id}
            filters={directoryFilters}
            pageSize={4}
            searchPlaceholder="Nome, cargo ou área..."
            searchLabel="Pesquisar colaboradores de demonstração"
            actions={(
              <Button variant="primary" size="sm" icon="bi-plus-lg">
                Novo registro
              </Button>
            )}
          />
        </div>
      </section>

      <section className="ui-showcase-section" aria-labelledby="ds-states-title">
        <div className="ui-section-heading">
          <div>
            <h2 id="ds-states-title">Carregamento, erro e ausência de dados</h2>
            <p>Mensagens explícitas para os principais estados de conteúdo.</p>
          </div>
          <span className="ui-component-tag">States</span>
        </div>
        <div className="ui-state-grid">
          <div className="ui-showcase-card"><LoadingState label="Carregando colaboradores..." /></div>
          <div className="ui-showcase-card">
            <ErrorState
              title="Falha ao carregar"
              description="O conteúdo não está disponível. Tente novamente."
              action={<Button size="sm" variant="secondary">Tentar novamente</Button>}
            />
          </div>
          <div className="ui-showcase-card">
            <EmptyState
              title="Nenhuma solicitação"
              description="As novas solicitações aparecerão aqui."
              action={<Button size="sm" variant="secondary">Criar solicitação</Button>}
            />
          </div>
        </div>
      </section>

      <section className="ui-showcase-section" aria-labelledby="ds-overlays-title">
        <div className="ui-section-heading">
          <div>
            <h2 id="ds-overlays-title">Confirmação e detalhes</h2>
            <p>Diálogo nativo acessível e painel lateral com foco contido pelo navegador.</p>
          </div>
          <span className="ui-component-tag">Dialog · Drawer</span>
        </div>
        <div className="ui-showcase-card ui-button-examples">
          <Button variant="danger" icon="bi-trash" onClick={() => setDialogOpen(true)}>
            Abrir confirmação
          </Button>
          <Button variant="secondary" icon="bi-layout-sidebar-inset" onClick={() => setDrawerOpen(true)}>
            Abrir painel de detalhes
          </Button>
        </div>
      </section>

      <ConfirmationDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onConfirm={() => {
          setDialogOpen(false)
          showMessage('Confirmação demonstrativa concluída.')
        }}
        title="Confirmar ação"
        message="Esta ação é apenas demonstrativa. Nenhum dado será alterado."
        confirmLabel="Confirmar"
      />
      <DetailDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Detalhes do registro"
        description="Painel lateral reutilizável para informações contextuais."
        footer={(
          <>
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>Fechar</Button>
            <Button variant="primary" onClick={() => setDrawerOpen(false)}>Concluir</Button>
          </>
        )}
      >
        <div className="ui-drawer-detail">
          <span>COLABORADOR</span>
          <strong>Beatriz Almeida</strong>
        </div>
        <div className="ui-drawer-detail">
          <span>ÁREA</span>
          <strong>Gestão de pessoas</strong>
        </div>
        <div className="ui-drawer-detail">
          <span>STATUS</span>
          <StatusBadge tone="success">Ativo</StatusBadge>
        </div>
      </DetailDrawer>
    </div>
  )
}

export default DesignSystemPage
