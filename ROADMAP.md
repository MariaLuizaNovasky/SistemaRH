# Roadmap de modernização do SistemaRH

Este roteiro acompanha a evolução incremental do sistema desktop Java Swing para uma aplicação web corporativa. Cada etapa deve preservar o legado até que a migração correspondente seja validada; nenhuma alteração aos arquivos Java faz parte das etapas de frontend demonstrativo concluídas.

## Concluído

### 1. Fundação do frontend

- Aplicação independente em `frontend/` com React, TypeScript, Vite, Bootstrap 5, Bootstrap Icons e React Router.
- Layout corporativo responsivo, navegação modular e visão geral com dados fictícios.

### 2. Design System

- Componentes compartilhados para formulários, tabelas, abas, status, diálogos, drawers e estados de feedback.
- Rota de desenvolvimento `/desenvolvimento/design-system`, fora da navegação de produção.
- Variáveis CSS para identidade visual e suporte aos temas claro e escuro.

### 3. Autenticação demonstrativa

- Tela de login, contexto de sessão em memória, rotas protegidas e perfis `ADMIN` e `OPERACIONAL`.
- Serviço simulado; não há autenticação real. A opção de lembrar usuário guarda somente o identificador.
- Redirecionamento pós-login preserva a rota protegida solicitada.

### 4. Gestão de colaboradores — frontend demonstrativo

- Diretório com pesquisa, filtros, ordenação e paginação; formulário de cadastro/edição; drawer de detalhes e registro de desligamento com histórico.
- Restrições de interface por perfil para operações administrativas, remuneração e dados bancários.
- Dados e alterações são fictícios, armazenados localmente no navegador e não são enviados a um backend.

### 5. Módulos de RH — frontend demonstrativo

- Cargos e departamentos: manutenção de cargos e áreas, hierarquia, gestores, centros de custo, faixas salariais e movimentações.
- Folha: competência, lançamentos individuais, holerite demonstrativo, conferência, aprovação, fechamento e exportação; cálculos não validados legalmente.
- Ponto: marcações, espelho, calendário, banco de horas demonstrativo, ajustes, escalas, histórico e fechamento mensal.
- Férias e ausências: solicitações, decisões, calendário, saldos e histórico.
- Benefícios: catálogo, fornecedores, concessões por colaborador, valores fictícios e histórico.
- Relatórios: filtros, prévia tabular, distribuição por departamento e exportação CSV, Excel demonstrativo e impressão/PDF.
- Configurações: dados empresariais, perfis demonstrativos, parâmetros de RH, aparência, regionalização e conectores simulados.
- Dados fictícios compartilhados entre os módulos, com persistência local não sensível no navegador; sem API ou integração Java.

### 6. Documentos PDF demonstrativos

- Holerite individual, folha consolidada em paisagem e espelho de ponto por período em A4, com tabelas vetoriais, cabeçalho, rodapé, data de emissão e paginação.
- Pré-visualização PDF com navegação entre páginas e zoom; ações de download, impressão, exportação em PDF único e ZIP individual, com seleção por colaborador, departamento, competência/período e unidade informativa.
- Logotipo empresarial PNG/JPEG opcional nas configurações, limitado a 1 MB e salvo somente na base demonstrativa local.
- Dados ausentes são identificados como indisponíveis. O PDF consome os valores demonstrativos já registrados; não recalcula regras de folha. O FGTS patronal é informativo e não aparece como desconto.
- Serviços de documento isolados e ações condicionadas às permissões demonstrativas do perfil. Isso não substitui autorização e proteção no backend.

## Próximas etapas

### 7. Arquitetura de backend e persistência

- Levantar regras existentes no Java/JDBC e decidir, com validação funcional, a arquitetura de API Java (incluindo a viabilidade de Spring Boot).
- Definir contratos, validação, tratamento de erros, estratégia de persistência e migrações.
- Implementar autenticação/autorização reais no backend antes de conectar dados ou operações privilegiadas.

### 8. Validação de regras de RH

- Validar com especialistas regras de folha, ponto, férias, ausências e benefícios; os valores exibidos atualmente são apenas demonstrativos.
- Compatibilizar o modelo organizacional e os relacionamentos com colaboradores com as estruturas legadas antes de planejar migrações.

### 9. Implementação dos serviços reais

- Implementar e testar regras e operações no backend antes de expô-las na interface.
- Definir trilhas de auditoria e permissões efetivas no servidor para operações privilegiadas.

### 10. Integração e migração

- Conectar os módulos web a APIs documentadas, substituir dados demonstrativos gradualmente e planejar migração/importação com reconciliação.
- Migrar ou desativar as telas Swing somente após equivalência funcional, validação de dados, permissões e plano de reversão.

### 11. Qualidade e entrega

- Criar testes unitários, de integração e de ponta a ponta para fluxos e permissões.
- Validar acessibilidade, responsividade, segurança, desempenho, observabilidade e processo de implantação.
- Atualizar documentação operacional e de desenvolvimento a cada etapa.

## Situação do legado e limites conhecidos

- O repositório atual contém aplicação Java Swing com acesso JDBC; não foi localizada configuração de Spring Boot nem wrapper ou manifesto Maven/Gradle.
- `Perfil.java` declara `ADMIN` e `OPERACIONAL`. Telas legadas podem mencionar outros perfis, portanto as permissões devem ser confirmadas antes de qualquer migração.
- O modelo Java existente de colaborador não representa todos os dados adicionais exibidos no drawer demonstrativo e não inclui um modelo de departamento. Esses campos não devem ser tratados como persistidos.
- O módulo web atual é apenas uma demonstração de interface. Seu controle de acesso é client-side e não oferece segurança para dados reais.

## Princípios de execução

1. Fazer levantamento do legado e validar decisões funcionais antes de alterar regras ou dados.
2. Preservar os arquivos Java existentes durante as etapas exclusivamente de frontend.
3. Implementar cada módulo com tipos, documentação e testes focados, mantendo dados de demonstração claramente identificados.
4. Não expor dados reais ou operações sensíveis até que autenticação e autorização sejam aplicadas e verificadas no servidor.
