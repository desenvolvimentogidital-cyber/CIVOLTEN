-- CIVOLTEN: destinatário fixo do site, sem UUID pessoal no repositório.
begin;
create schema if not exists cv_private;
revoke all on schema cv_private from public,anon,authenticated;
create table if not exists cv_private.site_lead_route_v1 (
 singleton boolean primary key default true check(singleton),
 owner_user_id uuid not null references auth.users(id) on delete restrict
);
alter table cv_private.site_lead_route_v1 enable row level security;
revoke all on table cv_private.site_lead_route_v1 from public,anon,authenticated;
do $$
declare candidate uuid;
begin
 if not exists(select 1 from cv_private.site_lead_route_v1 where singleton=true) then
  if (select count(distinct user_id) from public.cv_company_settings_v1)<>1 then
   raise exception 'Não é possível determinar com segurança o destinatário único do site';
  end if;
  select user_id into candidate from public.cv_company_settings_v1 limit 1;
  if exists(select 1 from public.cv_site_leads_v1 where owner_user_id is distinct from candidate) then
   raise exception 'Histórico de destinatários divergente: conferir antes de configurar';
  end if;
  insert into cv_private.site_lead_route_v1(singleton,owner_user_id) values(true,candidate);
 end if;
end $$;
CREATE OR REPLACE FUNCTION public.cv_submit_site_lead_v1(p_name text, p_phone text, p_city text, p_service text, p_description text, p_email text DEFAULT ''::text, p_website text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_owner uuid; v_phone text; v_id uuid; v_token uuid;
  v_name text; v_city text; v_description text; v_email text; v_service text;
begin
  if trim(coalesce(p_website,'')) <> '' then
    raise exception 'Solicitação inválida.' using errcode='22023';
  end if;
  v_phone := pg_catalog.regexp_replace(coalesce(p_phone,''),'[^0-9]','','g');
  v_name := pg_catalog.btrim(coalesce(p_name,''));
  v_city := pg_catalog.btrim(coalesce(p_city,''));
  v_service := pg_catalog.btrim(coalesce(p_service,''));
  v_description := pg_catalog.btrim(coalesce(p_description,''));
  v_email := pg_catalog.btrim(coalesce(p_email,''));
  if pg_catalog.char_length(v_name) not between 2 and 100
     or pg_catalog.char_length(v_phone) not between 10 and 13
     or pg_catalog.char_length(v_city) not between 4 and 160
     or pg_catalog.char_length(v_description) not between 10 and 3000
     or v_service not in ('Reformas','Instalações elétricas','Construção civil','Pisos e revestimentos','Manutenção','Outros serviços')
     or pg_catalog.char_length(v_email)>200
     or (v_email <> '' and v_email !~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$') then
    raise exception 'Confira os dados obrigatórios.' using errcode='22023';
  end if;
  select owner_user_id into v_owner from cv_private.site_lead_route_v1 where singleton=true;
  if v_owner is null then raise exception 'Canal indisponível.' using errcode='22023'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('cv-site:'||v_phone,0));
  if exists(select 1 from public.cv_site_leads_v1
            where phone=v_phone and created_at>now()-interval '3 minutes') then
    raise exception 'Aguarde antes de enviar outra solicitação.' using errcode='22023';
  end if;
  insert into public.cv_site_leads_v1(owner_user_id,name,phone,city,service,description,email)
    values(v_owner,v_name,v_phone,v_city,v_service,v_description,nullif(v_email,''))
    returning id,upload_token into v_id,v_token;
  return pg_catalog.jsonb_build_object('id',v_id,'upload_token',v_token);
end;
$function$;
revoke all on function public.cv_submit_site_lead_v1(text,text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.cv_submit_site_lead_v1(text,text,text,text,text,text,text) to anon;
CREATE OR REPLACE FUNCTION public.cv_proposal_respond_v1(p_token text, p_decision text, p_name text, p_email text, p_reason text, p_confirmed boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i public.cv_proposal_invites_v1%rowtype;
declare clean_name text;clean_email text;clean_reason text;
begin
 if p_token is null or length(p_token)<>64 or p_token !~ '^[0-9a-f]{64}$' then
  raise exception 'Link inválido';
 end if;
 if p_decision is null or p_decision not in ('accepted','declined') or p_confirmed is distinct from true then
  raise exception 'Escolha aceitar ou recusar e confirme sua decisão';
 end if;
 clean_name=trim(coalesce(p_name,''));
 clean_email=lower(trim(coalesce(p_email,'')));
 clean_reason=trim(coalesce(p_reason,''));
 if length(clean_name) not between 3 and 150 or
    length(clean_email) not between 5 and 200 or
    clean_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' or
    length(clean_reason)>800 then
  raise exception 'Informe nome e e-mail válidos e mensagem com até 800 caracteres';
 end if;
 select * into i from public.cv_proposal_invites_v1 where token=p_token for update;
 if i.id is null or i.status='revoked' then raise exception 'Link indisponível';end if;
 if i.status in ('accepted','declined') then
  raise exception 'Esta proposta já possui uma resposta definitiva';
 end if;
 if i.valid_until<current_date then raise exception 'O prazo de resposta expirou';end if;
 -- Não permitir atualização direta via RLS; esta função é o único caminho público.
 -- O gatilho ignora UPDATE somente nesta transação quando o contexto foi
 -- configurado pela própria função, não por alegação do navegador.
 perform set_config('civolten.proposal_response','confirmed',true);
 update public.cv_proposal_invites_v1
 set status=p_decision,respondent_name=clean_name,respondent_email=clean_email,
  decline_reason=case when p_decision='declined' then clean_reason else null end,
  responded_at=now(),updated_at=now()
 where id=i.id and status='pending';
 perform set_config('civolten.proposal_response','',true);
 return jsonb_build_object('ok',true,'status',p_decision);
end $function$;
revoke all on function public.cv_proposal_respond_v1(text,text,text,text,text,boolean) from public,anon,authenticated;
grant execute on function public.cv_proposal_respond_v1(text,text,text,text,text,boolean) to anon,authenticated;
commit;
