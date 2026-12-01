# SistemaRH — frontend

Interface web demonstrativa do SistemaRH, desenvolvida de forma independente do backend Java.

## Requisitos

- Node.js 20.19+ ou 22.12+
- npm

## Desenvolvimento

```bash
npm install
npm run dev
```

## Build de produção

```bash
npm run build
npm run preview
```

Os módulos web estão implementados como demonstração funcional com dados fictícios. Não há integração com API, banco de dados ou backend Java.

## Design System

A biblioteca interna de componentes pode ser acessada em `/desenvolvimento/design-system`. A rota é destinada a desenvolvimento e não aparece no menu principal.

## Login demonstrativo

A tela de acesso fica em `/login`. Use `admin` ou `operacional` com a senha `demo123` para testar os dois perfis. A sessão existe somente em memória; “lembrar usuário” salva apenas o identificador no navegador. Esta simulação não fornece autenticação nem segurança real.

## Colaboradores

Acesse `/colaboradores` após entrar. O diretório demonstrativo oferece pesquisa por nome, CPF e matrícula, filtros, ordenação, paginação, cadastro, edição, consulta por abas e registro de desligamento sem excluir o histórico. Exportação e acesso a remuneração/dados bancários são apresentados apenas ao perfil `ADMIN`; o perfil `OPERACIONAL` não pode cadastrar, editar, exportar ou consultar esses dados sensíveis.

## Módulos demonstrativos

- **Cargos e departamentos:** cadastro, edição e inativação de áreas e cargos, organograma, gestores, centros de custo, faixas salariais e movimentações.
- **Folha de pagamento:** competência, lançamentos por colaborador, consulta individual, histórico e fluxo de conferência, aprovação e fechamento. INSS, IRRF, FGTS, horas extras e líquido são cálculos simplificados e não validados para uso trabalhista.
- **Gestão de ponto:** marcações fictícias, espelho, calendário, solicitações de ajuste, escalas e jornadas, histórico e fechamento.
- **Férias e ausências:** solicitações, aprovação/rejeição, calendário, saldos e histórico; períodos e alertas são demonstrativos.
- **Benefícios:** catálogo e fornecedores, concessões por colaborador, valores e descontos fictícios, suspensão, reativação e cancelamento.
- **Relatórios:** categorias de RH, filtros por período e departamento, prévia, distribuição por departamento e exportação CSV, Excel demonstrativo e impressão/PDF.
- **Configurações:** dados empresariais fictícios, usuários e perfis simulados, parâmetros de RH, aparência, regionalização, notificações e integrações não conectadas.

## Dados de demonstração e limites

Os módulos compartilham cadastros fictícios de colaboradores, departamentos, cargos, folha, ponto, ausências, benefícios e configurações. Alterações são salvas somente no `localStorage` deste navegador usando a chave `sistemarh-demo-data-v1`; nenhuma credencial ou senha é gravada nessa chave. Recarregar a página mantém os dados de demonstração.

Para restaurar os dados iniciais, remova a chave `sistemarh-demo-data-v1` nos dados de armazenamento do site pelo DevTools do navegador e recarregue a aplicação.

O login, perfis, políticas de acesso, integrações e cálculos são simulados no frontend e não fornecem segurança, conformidade trabalhista nem persistência compartilhada. Exportações em PDF abrem a impressão do navegador; a planilha Excel é uma exportação demonstrativa. Nenhum dado deve ser tratado como registro real de RH.
