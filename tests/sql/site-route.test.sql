\set ON_ERROR_STOP on
-- Executado após material-work.test.sql, apenas no PostgreSQL descartável.
create table public.cv_company_settings_v1(user_id uuid primary key references auth.users(id),updated_at timestamptz default now());
create table public.cv_site_leads_v1(id uuid primary key default gen_random_uuid(),owner_user_id uuid not null references auth.users(id),name text,phone text,city text,service text,description text,email text,upload_token uuid default gen_random_uuid(),created_at timestamptz default now());
create table public.cv_proposal_invites_v1(id uuid primary key default gen_random_uuid(),token text unique,status text,valid_until date,respondent_name text,respondent_email text,decline_reason text,responded_at timestamptz,updated_at timestamptz);
insert into public.cv_company_settings_v1(user_id) values('00000000-0000-4000-8000-000000000001');
\ir ../../supabase/site_route_security_v1.sql
insert into public.cv_company_settings_v1(user_id,updated_at) values('00000000-0000-4000-8000-000000000002',now()+interval '1 day');
insert into public.cv_proposal_invites_v1(token,status,valid_until) values(repeat('a',64),'pending',current_date+1);
set role anon;
select public.cv_submit_site_lead_v1('Cliente teste','11999990001','São Paulo','Reformas','Descrição de teste isolado','','');
do $$begin
 begin perform public.cv_submit_site_lead_v1('Cliente teste','11999990001','São Paulo','Reformas','Descrição de teste isolado','','');raise exception 'ERRO_TESTE';exception when others then if sqlerrm not like 'Aguarde antes%' then raise;end if;end;
 begin perform public.cv_proposal_respond_v1(repeat('a',64),null,'Cliente teste','teste@example.invalid','',true);raise exception 'ERRO_TESTE';exception when others then if sqlerrm not like 'Escolha aceitar%' then raise;end if;end;
end $$;
select public.cv_proposal_respond_v1(repeat('a',64),'accepted','Cliente teste','teste@example.invalid','',true);
reset role;
do $$begin
 if (select count(*) from public.cv_site_leads_v1)<>1 or not exists(select 1 from public.cv_site_leads_v1 where owner_user_id='00000000-0000-4000-8000-000000000001') then raise exception 'Roteamento incorreto';end if;
 if not exists(select 1 from public.cv_proposal_invites_v1 where status='accepted') then raise exception 'Aceite não registrado';end if;
 if has_schema_privilege('anon','cv_private','USAGE') or has_schema_privilege('authenticated','cv_private','USAGE') then raise exception 'Roteamento privado exposto';end if;
 if has_function_privilege('authenticated','public.cv_submit_site_lead_v1(text,text,text,text,text,text,text)','EXECUTE') then raise exception 'Permissão ampliada';end if;
end $$;
select 'SEGURANÇA DE SOLICITAÇÕES APROVADA' as resultado;
