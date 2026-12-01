import { useMemo, useState } from 'react'
import Button from '../components/ui/Button'
import DataTable from '../components/ui/DataTable'
import type { DataTableColumn } from '../components/ui/DataTable'
import Dialog, { ConfirmationDialog } from '../components/ui/Dialog'
import { SelectField, TextField } from '../components/ui/FormControls'
import PageHeader from '../components/ui/PageHeader'
import StatusBadge from '../components/ui/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useDemoData } from '../context/DemoDataContext'
import { useTheme } from '../hooks/useTheme'
import { createDemoId, formatDate } from '../services/moduleUtils'
import type { DemoSettings } from '../types/demoData'

type SettingsSection = 'company' | 'access' | 'hr' | 'system'

function SettingsPage() {
  const { data, saveDemoData } = useDemoData()
  const { user } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const [section, setSection] = useState<SettingsSection>('company')
  const [userDialogOpen, setUserDialogOpen] = useState(false)
  const [pendingAction, setPendingAction] = useState<{ type: 'user'; id: string } | null>(null)
  const [notice, setNotice] = useState('')
  const settings = data.settings

  const demoUsers = settings.security.demoUsers.map((demoUser) => ({
    ...demoUser,
    name: data.employees.find((employee) => employee.id === demoUser.employeeId)?.name ?? 'Colaborador',
    department: data.employees.find((employee) => employee.id === demoUser.employeeId)?.department ?? '',
  }))
  const userColumns: DataTableColumn<typeof demoUsers[number]>[] = [
    { key: 'name', header: 'USUÁRIO', sortable: true },
    { key: 'department', header: 'DEPARTAMENTO', sortable: true },
    { key: 'profile', header: 'PERFIL', sortable: true, render: (row) => <select className="ui-control ui-select module-inline-select" aria-label={`Perfil de ${row.name}`} value={row.profile} onChange={(event) => updateUser(row.id, { profile: event.target.value as 'ADMIN' | 'OPERACIONAL' })}><option value="ADMIN">ADMIN</option><option value="OPERACIONAL">OPERACIONAL</option></select> },
    { key: 'status', header: 'SITUAÇÃO', sortable: true, render: (row) => <StatusBadge tone={row.status === 'ACTIVE' ? 'success' : 'neutral'}>{row.status === 'ACTIVE' ? 'Ativo' : 'Inativo'}</StatusBadge> },
    { key: 'id', header: 'AÇÕES', render: (row) => <Button size="sm" variant="quiet" onClick={() => setPendingAction({ type: 'user', id: row.id })}>{row.status === 'ACTIVE' ? 'Inativar' : 'Reativar'}</Button> },
  ]

  const auditRows = useMemo(() => [
    ...data.employees.flatMap((employee) => employee.history.map((item, index) => ({ id: `employee-${employee.id}-${index}`, date: item.date, actor: item.author, action: item.description, area: 'Colaboradores' }))),
    ...data.departments.flatMap((department) => department.history.map((item, index) => ({ id: `department-${department.id}-${index}`, date: item.date, actor: 'SistemaRH', action: item.description, area: 'Estrutura organizacional' }))),
    ...data.payroll.flatMap((record) => record.history.map((item, index) => ({ id: `payroll-${record.id}-${index}`, date: item.date, actor: 'SistemaRH', action: item.description, area: 'Folha demonstrativa' }))),
    ...data.leaveRequests.flatMap((request) => request.history.map((item, index) => ({ id: `leave-${request.id}-${index}`, date: item.date, actor: 'SistemaRH', action: item.description, area: 'Férias e ausências' }))),
    ...data.timeAdjustments.flatMap((request) => request.history.map((item, index) => ({ id: `time-${request.id}-${index}`, date: item.date, actor: 'SistemaRH', action: item.description, area: 'Gestão de ponto' }))),
    ...data.benefitEnrollments.flatMap((enrollment) => enrollment.history.map((item, index) => ({ id: `benefit-${enrollment.id}-${index}`, date: item.date, actor: 'SistemaRH', action: item.description, area: 'Benefícios' }))),
  ].sort((left, right) => right.date.localeCompare(left.date)), [data])

  const auditColumns: DataTableColumn<typeof auditRows[number]>[] = [
    { key: 'date', header: 'DATA', sortable: true, render: (row) => formatDate(row.date) },
    { key: 'area', header: 'MÓDULO', sortable: true },
    { key: 'action', header: 'AÇÃO', sortable: true },
    { key: 'actor', header: 'RESPONSÁVEL', sortable: true },
  ]

  function saveSettings(nextSettings: DemoSettings, successMessage: string) {
    if (!saveDemoData({ ...data, settings: nextSettings })) {
      setNotice('Não foi possível salvar as configurações. Verifique o aviso de armazenamento.')
      return false
    }
    setNotice(successMessage)
    return true
  }

  function saveCompany(form: HTMLFormElement) {
    const values = new FormData(form)
    const company = {
      legalName: String(values.get('legalName') ?? '').trim(),
      tradeName: String(values.get('tradeName') ?? '').trim(),
      taxId: String(values.get('taxId') ?? '').trim(),
      email: String(values.get('email') ?? '').trim(),
      phone: String(values.get('phone') ?? '').trim(),
      address: String(values.get('address') ?? '').trim(),
      branches: String(values.get('branches') ?? '').split(/\r?\n/).map((branch) => branch.trim()).filter(Boolean),
      brand: String(values.get('brand') ?? '').trim(),
      logoDataUrl: settings.company.logoDataUrl ?? null,
    }
    if (!company.legalName || !company.tradeName || !company.email) {
      setNotice('Razão social, nome de exibição e e-mail são obrigatórios.')
      return
    }
    saveSettings({ ...settings, company }, 'Dados empresariais demonstrativos atualizados.')
  }

  function uploadCompanyLogo(file?: File) {
    if (!file) return
    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      setNotice('O logotipo deve estar no formato PNG ou JPEG.')
      return
    }
    if (file.size > 1024 * 1024) {
      setNotice('O arquivo do logotipo deve ter no máximo 1 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string' || !reader.result.startsWith(`data:${file.type};base64,`)) {
        setNotice('Não foi possível ler o arquivo de logotipo selecionado.')
        return
      }
      const logoDataUrl = reader.result
      const image = new Image()
      image.onload = () => {
        if (image.width > 4000 || image.height > 4000) {
          setNotice('As dimensões do logotipo devem ser de até 4000 × 4000 pixels.')
          return
        }
        saveSettings({ ...settings, company: { ...settings.company, logoDataUrl } }, 'Logotipo demonstrativo salvo.')
      }
      image.onerror = () => setNotice('O arquivo selecionado não contém uma imagem PNG ou JPEG válida.')
      image.src = logoDataUrl
    }
    reader.onerror = () => setNotice('Falha ao carregar o arquivo de logotipo.')
    reader.readAsDataURL(file)
  }

  function removeCompanyLogo() {
    saveSettings({ ...settings, company: { ...settings.company, logoDataUrl: null } }, 'Logotipo removido das configurações demonstrativas.')
  }

  function saveHr(form: HTMLFormElement) {
    const values = new FormData(form)
    const payrollClosingDay = Number(values.get('payrollClosingDay'))
    const standardWeeklyHours = Number(values.get('standardWeeklyHours'))
    const overtimeMultiplier = Number(values.get('overtimeMultiplier'))
    if (payrollClosingDay < 1 || payrollClosingDay > 31 || standardWeeklyHours < 1 || standardWeeklyHours > 60 || overtimeMultiplier < 1) {
      setNotice('Confira dia de fechamento, carga semanal e multiplicador demonstrativo.')
      return
    }
    const splitLines = (name: string) => String(values.get(name) ?? '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    const hr: DemoSettings['hr'] = {
      ...settings.hr,
      payrollClosingDay,
      standardWeeklyHours,
      overtimeMultiplier,
      holidays: splitLines('holidays'),
      benefitTypes: splitLines('benefitTypes'),
      absenceTypes: splitLines('absenceTypes'),
    }
    saveSettings({ ...settings, hr }, 'Parâmetros de departamento pessoal atualizados.')
  }

  function saveSystem(form: HTMLFormElement) {
    const values = new FormData(form)
    const system: DemoSettings['system'] = {
      notifications: values.get('notifications') === 'on',
      language: String(values.get('language') ?? 'pt-BR'),
      dateFormat: String(values.get('dateFormat') ?? 'dd/MM/yyyy'),
      integrations: settings.system.integrations.map((integration, index) => ({
        ...integration,
        enabled: values.get(`integration-${index}`) === 'on',
      })),
    }
    saveSettings({ ...settings, system }, 'Preferências do sistema salvas.')
  }

  function saveIntegrations(form: HTMLFormElement) {
    const values = new FormData(form)
    const system = {
      ...settings.system,
      integrations: settings.system.integrations.map((integration, index) => ({
        ...integration,
        enabled: values.get(`integration-${index}`) === 'on',
      })),
    }
    saveSettings({ ...settings, system }, 'Preferências de conectores demonstrativos salvas.')
  }

  function updateUser(id: string, changes: Partial<DemoSettings['security']['demoUsers'][number]>) {
    const demoUsers = settings.security.demoUsers.map((demoUser) => demoUser.id === id ? { ...demoUser, ...changes } : demoUser)
    saveSettings({ ...settings, security: { ...settings.security, demoUsers } }, 'Usuário demonstrativo atualizado.')
  }

  function addUser(form: HTMLFormElement) {
    const values = new FormData(form)
    const employeeId = String(values.get('employeeId') ?? '')
    const profile = String(values.get('profile') ?? '')
    if (!employeeId || !['ADMIN', 'OPERACIONAL'].includes(profile)) {
      setNotice('Selecione colaborador e perfil.')
      return
    }
    if (settings.security.demoUsers.some((demoUser) => demoUser.employeeId === employeeId)) {
      setNotice('Este colaborador já possui um usuário demonstrativo.')
      return
    }
    const demoUsers = [...settings.security.demoUsers, {
      id: createDemoId('demo-user'),
      employeeId,
      profile: profile as 'ADMIN' | 'OPERACIONAL',
      status: 'ACTIVE' as const,
    }]
    if (saveSettings({ ...settings, security: { ...settings.security, demoUsers } }, 'Usuário demonstrativo adicionado; isso não cria credenciais de login.')) setUserDialogOpen(false)
  }

  function confirmUserAction() {
    if (!pendingAction) return
    const demoUser = settings.security.demoUsers.find((item) => item.id === pendingAction.id)
    if (!demoUser) return
    updateUser(demoUser.id, { status: demoUser.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' })
    setPendingAction(null)
  }

  function saveSecurity(form: HTMLFormElement) {
    const values = new FormData(form)
    const sessionMinutes = Number(values.get('sessionMinutes'))
    if (sessionMinutes < 5 || sessionMinutes > 480) {
      setNotice('A duração da sessão demonstrativa deve ficar entre 5 e 480 minutos.')
      return
    }
    const security = {
      ...settings.security,
      sessionMinutes,
      mfaRequired: values.get('mfaRequired') === 'on',
      auditEnabled: values.get('auditEnabled') === 'on',
    }
    saveSettings({ ...settings, security }, 'Parâmetros demonstrativos de acesso atualizados.')
  }

  const sectionOptions: Array<[SettingsSection, string]> = [
    ['company', 'Empresa'],
    ['access', 'Acesso e segurança'],
    ['hr', 'Departamento pessoal'],
    ['system', 'Sistema'],
  ]

  return (
    <div className="module-page">
      <PageHeader eyebrow="ADMINISTRAÇÃO" title="Configurações" description="Parâmetros demonstrativos da organização e da experiência SistemaRH." />
      <div className="module-demo-note" role="note"><i className="bi bi-info-circle" aria-hidden="true" />Configurações e usuários são fictícios e locais. Não criam contas, políticas de segurança ou integrações reais.</div>
      {notice && <div className="module-notice" role="status"><span><i className="bi bi-check-circle" aria-hidden="true" /> {notice}</span><Button variant="quiet" size="sm" icon="bi-x" aria-label="Dispensar mensagem" onClick={() => setNotice('')} /></div>}
      <nav className="module-settings-nav" aria-label="Seções de configurações">
        {sectionOptions.map(([id, label]) => <button key={id} type="button" aria-selected={section === id} onClick={() => setSection(id)}>{label}</button>)}
      </nav>

      {section === 'company' && <section className="module-section"><div className="module-section-header"><div><h2>Empresa</h2><p>Dados empresariais, unidades e identidade visual demonstrativa.</p></div></div><div className="module-section-content"><form className="module-form-grid" onSubmit={(event) => { event.preventDefault(); saveCompany(event.currentTarget) }}>
        <TextField name="legalName" label="Razão social" required defaultValue={settings.company.legalName} />
        <TextField name="tradeName" label="Nome de exibição" required defaultValue={settings.company.tradeName} />
        <TextField name="taxId" label="CNPJ fictício" defaultValue={settings.company.taxId} />
        <TextField name="email" label="E-mail corporativo demonstrativo" type="email" required defaultValue={settings.company.email} />
        <TextField name="phone" label="Telefone" defaultValue={settings.company.phone} />
        <TextField name="address" label="Endereço" defaultValue={settings.company.address} />
        <TextField name="brand" label="Identidade visual / marca" defaultValue={settings.company.brand} />
        <label className="ui-form-field"><span className="ui-form-label">Logotipo para documentos PDF</span><input className="ui-control" type="file" accept="image/png,image/jpeg" aria-describedby="company-logo-hint" onChange={(event) => uploadCompanyLogo(event.target.files?.[0])} /><span className="ui-field-hint" id="company-logo-hint">PNG ou JPEG, até 1 MB. Armazenado somente nos dados demonstrativos locais.</span>{settings.company.logoDataUrl && <div className="company-logo-preview"><img src={settings.company.logoDataUrl} alt="Prévia do logotipo da empresa" /><Button variant="quiet" size="sm" onClick={removeCompanyLogo}>Remover logotipo</Button></div>}</label>
        <label className="ui-form-field span-two"><span className="ui-form-label">Filiais e unidades (uma por linha)</span><textarea className="ui-control module-textarea" name="branches" defaultValue={settings.company.branches.join('\n')} /></label>
        <div className="module-form-actions span-two"><Button variant="primary" type="submit">Salvar dados empresariais</Button></div>
      </form></div></section>}

      {section === 'access' && <div className="module-page">
        <section className="module-section"><div className="module-section-header"><div><h2>Usuários demonstrativos</h2><p>Associados a colaboradores e perfis existentes; sem criação de credenciais.</p></div><Button variant="primary" icon="bi-person-plus" onClick={() => setUserDialogOpen(true)}>Adicionar usuário</Button></div><DataTable rows={demoUsers} columns={userColumns} rowKey={(row) => row.id} caption="Usuários demonstrativos" searchLabel="Pesquisar usuários" filters={[{ id: 'profile', label: 'Perfil', options: [{ value: 'ADMIN', label: 'ADMIN' }, { value: 'OPERACIONAL', label: 'OPERACIONAL' }] }, { id: 'status', label: 'Situação', options: [{ value: 'ACTIVE', label: 'Ativos' }, { value: 'INACTIVE', label: 'Inativos' }] }]} pageSize={8} /></section>
        <div className="module-form-grid">
          <section className="module-section"><div className="module-section-header"><div><h2>Política demonstrativa</h2><p>Preferências de sessão, MFA e auditoria.</p></div></div><div className="module-section-content"><form className="module-form-grid" onSubmit={(event) => { event.preventDefault(); saveSecurity(event.currentTarget) }}>
            <TextField name="sessionMinutes" label="Duração de sessão (minutos)" type="number" min="5" max="480" defaultValue={settings.security.sessionMinutes} />
            <label className="module-toggle"><input type="checkbox" name="mfaRequired" defaultChecked={settings.security.mfaRequired} /><span>Exigir MFA (simulado)</span></label>
            <label className="module-toggle"><input type="checkbox" name="auditEnabled" defaultChecked={settings.security.auditEnabled} /><span>Registrar auditoria demonstrativa</span></label>
            <div className="module-form-actions span-two"><Button variant="primary" type="submit">Salvar política</Button></div>
          </form><div className="module-demo-note"><i className="bi bi-shield-exclamation" aria-hidden="true" />A autorização efetiva permanece simulada no frontend.</div></div></section>
          <section className="module-section"><div className="module-section-header"><div><h2>Sessão atual</h2><p>Informação local do acesso demonstrativo.</p></div></div><div className="module-section-content"><dl className="module-settings-summary"><div><dt>Usuário atual</dt><dd>{user?.name ?? 'Sessão encerrada'}</dd></div><div><dt>Perfil</dt><dd>{user?.profile ?? '—'}</dd></div><div><dt>Armazenamento de senha</dt><dd>Não utilizado</dd></div><div><dt>Sessões reais ativas</dt><dd>Não disponíveis nesta demonstração</dd></div></dl></div></section>
        </div>
        <section className="module-section"><div className="module-section-header"><div><h2>Matriz de acesso simulada</h2><p>Exemplo visual; não substitui autorização no servidor.</p></div></div><div className="module-table-wrap"><table className="ui-table"><thead><tr><th>ÁREA</th><th>ADMIN</th><th>OPERACIONAL</th></tr></thead><tbody>{[['Cadastro e edição de colaboradores', 'Permitido', 'Consulta'], ['Folha, remuneração e dados bancários', 'Permitido', 'Restrito'], ['Ferramentas de desenvolvimento', 'Permitido', 'Restrito'], ['Demais módulos demonstrativos', 'Permitido', 'Consulta']].map(([area, admin, operational]) => <tr key={area}><td>{area}</td><td>{admin}</td><td>{operational}</td></tr>)}</tbody></table></div></section>
        <section className="module-section"><div className="module-section-header"><div><h2>Auditoria demonstrativa</h2><p>Histórico agregado dos módulos com registros locais.</p></div></div><DataTable rows={auditRows} columns={auditColumns} rowKey={(row) => row.id} caption="Auditoria demonstrativa" searchLabel="Pesquisar auditoria" pageSize={8} emptyTitle="Nenhum evento registrado" /></section>
      </div>}

      {section === 'hr' && <section className="module-section"><div className="module-section-header"><div><h2>Departamento pessoal</h2><p>Parâmetros de folha, jornada, feriados, benefícios e ausências.</p></div></div><div className="module-section-content"><form className="module-form-grid" onSubmit={(event) => { event.preventDefault(); saveHr(event.currentTarget) }}>
        <TextField name="payrollClosingDay" label="Dia demonstrativo de fechamento da folha" type="number" min="1" max="31" defaultValue={settings.hr.payrollClosingDay} />
        <TextField name="standardWeeklyHours" label="Jornada semanal padrão (horas)" type="number" min="1" max="60" defaultValue={settings.hr.standardWeeklyHours} />
        <TextField name="overtimeMultiplier" label="Multiplicador demonstrativo de hora extra" type="number" min="1" step="0.1" defaultValue={settings.hr.overtimeMultiplier} />
        <label className="ui-form-field"><span className="ui-form-label">Jornadas cadastradas</span><span className="ui-control module-static-control">{data.schedules.length} escalas · gerencie em Gestão de ponto</span></label>
        <label className="ui-form-field"><span className="ui-form-label">Feriados (um por linha, AAAA-MM-DD)</span><textarea className="ui-control module-textarea" name="holidays" defaultValue={settings.hr.holidays.join('\n')} /></label>
        <label className="ui-form-field"><span className="ui-form-label">Tipos de benefício (um por linha)</span><textarea className="ui-control module-textarea" name="benefitTypes" defaultValue={settings.hr.benefitTypes.join('\n')} /></label>
        <label className="ui-form-field"><span className="ui-form-label">Tipos de afastamento (um por linha)</span><textarea className="ui-control module-textarea" name="absenceTypes" defaultValue={settings.hr.absenceTypes.join('\n')} /></label>
        <div className="module-form-actions span-two"><Button variant="primary" type="submit">Salvar parâmetros</Button></div>
      </form></div></section>}

      {section === 'system' && <div className="module-form-grid">
        <section className="module-section"><div className="module-section-header"><div><h2>Aparência e regionalização</h2><p>Tema, idioma e formato de data.</p></div></div><div className="module-section-content"><form className="module-form-grid" onSubmit={(event) => { event.preventDefault(); saveSystem(event.currentTarget) }}>
          <label className="module-toggle"><input type="checkbox" name="notifications" defaultChecked={settings.system.notifications} /><span>Notificações da interface</span></label>
          <SelectField name="language" label="Idioma" options={[{ value: 'pt-BR', label: 'Português (Brasil)' }, { value: 'en-US', label: 'English (US)' }, { value: 'es', label: 'Español' }]} defaultValue={settings.system.language} />
          <SelectField name="dateFormat" label="Formato de data" options={[{ value: 'dd/MM/yyyy', label: 'DD/MM/AAAA' }, { value: 'yyyy-MM-dd', label: 'AAAA-MM-DD' }, { value: 'MM/dd/yyyy', label: 'MM/DD/AAAA' }]} defaultValue={settings.system.dateFormat} />
          <div className="module-form-actions span-two"><Button variant="primary" type="submit">Salvar preferências</Button></div>
        </form><div className="module-setting-row"><span>Tema atual: {isDark ? 'Escuro' : 'Claro'}</span><Button variant="secondary" onClick={toggleTheme}>Alternar tema</Button></div></div></section>
        <section className="module-section"><div className="module-section-header"><div><h2>Integrações</h2><p>Conectores preparados; nenhum serviço externo é chamado.</p></div></div><div className="module-section-content"><form onSubmit={(event) => { event.preventDefault(); saveIntegrations(event.currentTarget) }}>
          {settings.system.integrations.map((integration, index) => <label className="module-setting-row" key={integration.name}><span>{integration.name}<small>Disponibilidade futura · sem conexão ativa</small></span><input type="checkbox" name={`integration-${index}`} defaultChecked={integration.enabled} /></label>)}
          <div className="module-form-actions"><Button variant="primary" type="submit">Salvar integrações</Button></div>
        </form></div></section>
      </div>}

      <Dialog open={userDialogOpen} onClose={() => setUserDialogOpen(false)} title="Adicionar usuário demonstrativo" description="Não será criada senha nem conta de autenticação." className="module-form-dialog" footer={<><Button variant="secondary" onClick={() => setUserDialogOpen(false)}>Cancelar</Button><Button variant="primary" onClick={() => { const form = document.getElementById('demo-user-form'); if (form instanceof HTMLFormElement) form.requestSubmit() }}>Adicionar</Button></>}>
        <form id="demo-user-form" className="module-form-grid" onSubmit={(event) => { event.preventDefault(); addUser(event.currentTarget) }}>
          <SelectField name="employeeId" label="Colaborador" required options={data.employees.filter((employee) => employee.status === 'ATIVO' && !settings.security.demoUsers.some((demoUser) => demoUser.employeeId === employee.id)).map((employee) => ({ value: employee.id, label: employee.name }))} />
          <SelectField name="profile" label="Perfil" required options={[{ value: 'OPERACIONAL', label: 'OPERACIONAL' }, { value: 'ADMIN', label: 'ADMIN' }]} />
        </form>
      </Dialog>
      <ConfirmationDialog open={pendingAction !== null} onClose={() => setPendingAction(null)} onConfirm={confirmUserAction} title="Alterar usuário" message="Confirmar alteração do status demonstrativo? Isso não encerra sessões reais nem altera credenciais." confirmLabel="Confirmar alteração" tone="primary" />
    </div>
  )
}

export default SettingsPage
