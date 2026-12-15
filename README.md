# 💼 SistemaRH

Plataforma de gestão de pessoas que reúne colaboradores, cargos, departamentos, folha de pagamento, ponto, férias e benefícios em uma interface web.

Projeto pessoal desenvolvido para aprimorar conhecimentos em tecnologia e organização de processos de Recursos Humanos, com foco em navegação clara e padronização visual.

🔗 **[Acessar o sistema](https://sistema-rh-lime.vercel.app/)**

> Ambiente demonstrativo com dados fictícios, login simulado e armazenamento no navegador. Os cálculos e documentos apresentados são exemplos para demonstração.

## 🔧 Principais funcionalidades

- **Visão geral:** indicadores de colaboradores, presença, ausências, pendências e atividades recentes.
- **Colaboradores:** cadastro, edição, consulta e desligamento, com pesquisa, filtros e exportação CSV.
- **Cargos e departamentos:** organização de áreas, cargos, gestores, centros de custo e faixas salariais.
- **Folha de pagamento:** consulta por competência, lançamentos, histórico e fluxo demonstrativo de conferência, aprovação e fechamento.
- **Documentos da folha:** visualização, impressão e exportação de demonstrativos de pagamento.
- **Gestão de ponto:** marcações demonstrativas, espelho de ponto, escalas, jornadas e solicitações de ajuste.
- **Férias e ausências:** solicitações, aprovação, rejeição, calendário, saldos e histórico.
- **Benefícios:** catálogo, fornecedores e gestão de concessões por colaborador.
- **Relatórios:** filtros por categoria, período e departamento, com prévia e opções de exportação.
- **Configurações:** preferências de aparência e simulação de dados empresariais, usuários e perfis.

## 🎨 Interface

- Temas claro e escuro.
- Menu lateral e navegação por abas.
- Pesquisa de módulos.
- Listagens com filtros e ordenação.
- Componentes e padrões visuais consistentes.
- Perfis demonstrativos administrativo e operacional.

## 💻 Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Frontend web | React, TypeScript e Vite |
| Estilização | Bootstrap e Bootstrap Icons |
| Navegação | React Router |
| Documentos e arquivos | jsPDF, AutoTable, PDF.js e JSZip |
| Armazenamento demonstrativo | localStorage |
| Aplicação desktop | Java, Swing, JDBC e Maven |
| Banco da aplicação Java | PostgreSQL |
| Cliente de dados preparado no frontend | Supabase JS |
| Hospedagem web | Vercel |

A interface web funciona de forma independente da aplicação Java. Os módulos demonstrativos ainda não consultam nem gravam informações no banco de dados.

## 🌐 Como testar

Acesse **[SistemaRH](https://sistema-rh-lime.vercel.app/)** e utilize uma das contas demonstrativas:

| Perfil | Usuário | Senha |
| --- | --- | --- |
| Administrativo | `admin` | `demo123` |
| Operacional | `operacional` | `demo123` |

O login e as permissões são simulados para apresentar os diferentes fluxos da interface.

## 📷 Telas do projeto

### Visão geral

Painel com indicadores, atividades recentes e distribuição dos colaboradores por área.

![Painel de visão geral do SistemaRH](Vis%C3%A3o%20Geral.png)

### Colaboradores

Diretório com pesquisa, filtros e ações de consulta e edição dos registros.

![Gestão de colaboradores](colaboradores.png)

### Relatórios

Central com filtros, prévia dos resultados e opções de exportação.

![Central de relatórios](Relatorios.png)

### Demonstrativo de pagamento

Exemplo de documento gerado com vencimentos, descontos e resumo financeiro fictícios.

<img src="Imprimir.png" alt="Demonstrativo de pagamento com dados fictícios" width="650">

<details>
<summary>Ver tela de acesso e opções de exportação</summary>

### Acesso ao sistema

![Tela de acesso demonstrativo](Login.png)

### Exportação de documentos

![Opções de exportação de documentos da folha](Exportar.png)

</details>

## 🚧 Status do projeto

Em desenvolvimento, com demonstração web disponível.

Os dados são fictícios e as alterações ficam armazenadas no navegador. Os cálculos de folha são simplificados e os documentos gerados não possuem validade trabalhista. A integração da interface com uma API e autenticação real está prevista como evolução do projeto.

## 👩‍💻 Autora

**Maria Luiza Novasky**

[GitHub](https://github.com/MariaLuizaNovasky) · [LinkedIn](https://www.linkedin.com/in/marialuizanovasky/)
