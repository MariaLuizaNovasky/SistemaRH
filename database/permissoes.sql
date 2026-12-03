-- Execute uma vez como administrador, após a migração.
-- Configure a senha do papel fora do Git, por exemplo com \\password sistemarh_app no psql.
begin;
create role sistemarh_app login;
grant usage on schema rh to sistemarh_app;
grant select, insert on rh.funcionario, rh.folhapagamento, rh.folhabeneficio, rh.folhadesconto to sistemarh_app;
grant select, insert, update on rh.ponto, rh.folhaponto to sistemarh_app;
grant usage on all sequences in schema rh to sistemarh_app;
-- As tabelas continuam inacessíveis à Data API. RLS é uma segunda camada de proteção.
create policy app_funcionario on rh.funcionario to sistemarh_app using (true) with check (true);
create policy app_ponto on rh.ponto to sistemarh_app using (true) with check (true);
create policy app_folhaponto on rh.folhaponto to sistemarh_app using (true) with check (true);
create policy app_folhapagamento on rh.folhapagamento to sistemarh_app using (true) with check (true);
create policy app_folhabeneficio on rh.folhabeneficio to sistemarh_app using (true) with check (true);
create policy app_folhadesconto on rh.folhadesconto to sistemarh_app using (true) with check (true);

commit;
