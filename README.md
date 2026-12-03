💼 Sistema de RH (Recursos Humanos)
Sistema de RH completo para gestão de colaboradores, vagas, processos seletivos, folha de pagamento e muito mais. Desenvolvido para otimizar e automatizar os processos do departamento de Recursos Humanos de pequenas, médias ou grandes empresas.

🔧 Funcionalidades principais
📋 Cadastro de colaboradores: Gerencie dados pessoais, contratuais e históricos profissionais.
🧾 Folha de pagamento: Geração automatizada de holerites, descontos, benefícios e encargos.
📅 Gestão de ponto: Controle de jornada, banco de horas e relatórios de frequência.
🏖️ Controle de férias e licenças: Planejamento e registro de ausências conforme legislação.
🔐 Controle de acesso por perfil: Garantia de segurança e confidencialidade de dados.

## Java (Swing) + PostgreSQL

O Java usa JDBC. O frontend React em `frontend/` tem o cliente do Supabase configurado (veja `frontend/README.md`), mas continua em modo demonstrativo e não acessa o esquema `rh`. A migração SQL cria o esquema privado `rh` e as tabelas `funcionario`, `ponto`, `folhaponto`, `folhapagamento`, `folhabeneficio` e `folhadesconto`. Não importa dados do MySQL.

1. Em um banco PostgreSQL **dedicado a testes**, aplique o SQL em `supabase/migrations/` como administrador. Se usar o Supabase, não adicione o esquema `rh` aos esquemas expostos na Data API.
2. Execute `database/permissoes.sql` para criar o papel restrito `sistemarh_app`. Defina uma senha forte para esse papel por um canal seguro, por exemplo, no cliente `psql` conectado como administrador: `\password sistemarh_app`. Não use o papel administrador para executar o Java.
3. Configure as variáveis de ambiente na sessão que executa o Java. Exemplo no PowerShell:

```powershell
$env:RH_DB_URL = "jdbc:postgresql://HOST:5432/NOME_DO_BANCO"
$env:RH_DB_USER = "sistemarh_app"
$env:RH_DB_PASSWORD = Read-Host "Senha do papel do banco" -MaskInput
# Se o provedor exigir uma CA específica, use o certificado oficial do provedor:
# $env:RH_DB_SSL_ROOT_CERT = "C:\certificados\ca-postgres.crt"
```

Para o [Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres), consulte **Connect**. Use conexão direta (IPv6) ou **Session pooler** se estiver em IPv4; no pooler, o formato de usuário é `sistemarh_app.REFERENCIA_DO_PROJETO`. Use o host e a porta apresentados no painel. Em outro serviço PostgreSQL, como o Neon, use o endpoint direto e os dados do próprio provedor. O Java valida TLS e o hostname (`verify-full`). A URL não leva senha ou parâmetros.

Com JDK 17+ e Maven, rode na raiz:

```powershell
mvn compile exec:java "-Dexec.mainClass=RH.Bd"
mvn compile exec:java "-Dexec.mainClass=RH.TelaLogin"
```

Para criar um usuário fictício inicial, rode `mvn compile` e execute em um terminal interativo `java -cp "target/classes;CAMINHO_DO_DRIVER_JDBC.jar" RH.Main` (no Linux/macOS, use `:` em vez de `;`). Informe o perfil `ADMIN` para testar o menu administrativo. O terminal pede a senha sem exibi-la; use a matrícula retornada para acessar o Swing. Sem senha, o registro não pode autenticar. O teste de integração em `tests/SmokePostgres.java` insere dados fictícios e deve ser executado apenas em banco descartável.

**Não coloque CPFs, senhas ou folhas reais nesta versão.** O Swing ainda usa uma credencial JDBC compartilhada e não tem autorização no servidor por usuário. Antes de disponibilizar dados reais, coloque o banco atrás de uma API Java com autenticação, permissões por perfil, auditoria e política de backups. Os cálculos existentes da folha são demonstrativos.
