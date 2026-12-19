begin;
alter table public.cv_subcontracts_v1 add column cancelled_at timestamptz, add column cancellation_reason text check(length(cancellation_reason)<=500);
alter table public.cv_subcontract_orders_v1 add column cancelled_at timestamptz, add column cancellation_reason text check(length(cancellation_reason)<=500);
alter table public.cv_subcontract_orders_v1 drop constraint cv_subcontract_orders_v1_status_check;
alter table public.cv_subcontract_orders_v1 add constraint cv_subcontract_orders_v1_status_check check(status in ('issued','in_progress','completed','cancelled'));
grant update(cancellation_reason) on public.cv_subcontracts_v1 to authenticated;
grant update(cancellation_reason) on public.cv_subcontract_orders_v1 to authenticated;
create policy cv_subcontracts_cancel_own on public.cv_subcontracts_v1 for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create or replace function public.cv_subcontract_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare b public.cv_budget_drafts_v1%rowtype; t public.cv_subcontractors_v1%rowtype; i jsonb; used numeric;
begin
 if new.user_id is distinct from auth.uid() then raise exception 'Conta inválida'; end if;
 -- Serializa reservas do mesmo orçamento e suas edições.
 select * into b from public.cv_budget_drafts_v1 where id=new.budget_id and user_id=new.user_id for update;
 if not found or b.demo is distinct from false or b.pricing->>'mode' is distinct from 'subcontract' or b.commercial->>'laborOnly' is distinct from 'true' then raise exception 'Orçamento de empreitada inválido'; end if;
 select value into i from jsonb_array_elements(b.items) where value->>'id'=new.item_id;
 if not found or i->>'source'='demo' or coalesce((i->>'contractorRate')::numeric,0)<=0 or coalesce((i->>'directCost')::numeric,0)<>0 then raise exception 'Serviço inválido'; end if;
 select * into t from public.cv_subcontractors_v1 where id=new.contractor_id and user_id=new.user_id and active for share;
 if not found or t.unit is distinct from i->>'unit' then raise exception 'Equipe inativa ou unidade incompatível'; end if;
 select coalesce(sum(quantity),0) into used from public.cv_subcontracts_v1 where budget_id=new.budget_id and item_id=new.item_id and cancelled_at is null;
 if used+new.quantity>(i->>'quantity')::numeric then raise exception 'Quantidade supera saldo do serviço'; end if;
 new.project:=coalesce(nullif(b.project,''),b.title);
 new.service_description:=i->>'description';new.contractor_name:=t.name;new.unit:=i->>'unit';
 new.created_at:=now();new.cancelled_at:=null;new.cancellation_reason:=null;
 return new;
end $$;
create or replace function public.cv_suborder_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare b public.cv_budget_drafts_v1%rowtype; i jsonb; assigned numeric; approved numeric; c record;
begin
 if new.user_id is distinct from auth.uid() then raise exception 'Conta inválida';end if;
 if tg_op='INSERT' then
  select * into b from public.cv_budget_drafts_v1 where id=new.budget_id and user_id=new.user_id for update;
  if not found or b.demo is distinct from false or b.pricing->>'mode' is distinct from 'subcontract' or b.commercial->>'laborOnly' is distinct from 'true' or jsonb_typeof(b.items) is distinct from 'array' then raise exception 'Orçamento inválido';end if;
  if jsonb_array_length(b.items)=0 or exists(select 1 from jsonb_array_elements(b.items) x where coalesce((x->>'quantity')::numeric,0)<=0 or coalesce((x->>'contractorRate')::numeric,0)<=0 or coalesce((x->>'directCost')::numeric,0)<>0 or coalesce(x->>'id','')='' or x->>'source'='demo') then raise exception 'Itens inválidos';end if;
  if (select count(distinct x->>'id') from jsonb_array_elements(b.items) x)<>jsonb_array_length(b.items) then raise exception 'Itens duplicados';end if;
  if new.accepted_on>(now() at time zone 'America/Sao_Paulo')::date or new.status<>'issued' then raise exception 'Aceite ou situação inválida';end if;
  new.snapshot:=jsonb_build_object('title',b.title,'customer',b.customer,'project',b.project,'location',b.location,'items',b.items,'pricing',b.pricing,'commercial',b.commercial);
  new.cancelled_at:=null;new.cancellation_reason:=null;new.started_at:=null;new.completed_at:=null;new.created_at:=now();
 else
  if (to_jsonb(new)-'status'-'cancellation_reason') is distinct from (to_jsonb(old)-'status'-'cancellation_reason') then raise exception 'Ordem congelada';end if;
  if old.status in ('issued','in_progress') and new.status='cancelled' then
   if coalesce(length(btrim(new.cancellation_reason)),0)=0 then raise exception 'Informe motivo';end if;
   if exists(select 1 from public.cv_subcontracts_v1 where budget_id=old.budget_id and cancelled_at is null) then raise exception 'Cancele os contratos ativos primeiro';end if;
   if exists(select 1 from public.cv_project_cash_links_v1 where budget_id=old.budget_id) then raise exception 'Ordem possui lançamentos financeiros; revisão necessária';end if;
   new.cancelled_at:=now();
  elsif new.cancellation_reason is distinct from old.cancellation_reason then raise exception 'Motivo permitido somente no cancelamento';
  elsif old.status='issued' and new.status='in_progress' then new.started_at:=now();
  elsif old.status='in_progress' and new.status='completed' then
   for i in select value from jsonb_array_elements(old.snapshot->'items') loop
    select coalesce(sum(quantity),0) into assigned from public.cv_subcontracts_v1 where budget_id=old.budget_id and item_id=i->>'id' and cancelled_at is null;
    if assigned<>(i->>'quantity')::numeric then raise exception 'Distribuição incompleta';end if;
    for c in select id,quantity from public.cv_subcontracts_v1 where budget_id=old.budget_id and item_id=i->>'id' and cancelled_at is null loop
     select coalesce(sum(quantity),0) into approved from public.cv_subcontract_measurements_v1 where contract_id=c.id and status='approved';
     if approved<>c.quantity or exists(select 1 from public.cv_subcontract_measurements_v1 where contract_id=c.id and status='draft') then raise exception 'Produção incompleta ou pendente';end if;
    end loop;
   end loop;
   new.completed_at:=now();
  else raise exception 'Transição inválida';end if;
 end if;
 return new;
end $$;
create or replace function public.cv_suborder_measure_gate_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare s text;
begin
 select o.status into s from public.cv_subcontract_orders_v1 o join public.cv_subcontracts_v1 c on c.budget_id=o.budget_id and c.user_id=o.user_id where c.id=new.contract_id and c.user_id=new.user_id and c.cancelled_at is null for share of o,c;
 if not found or s<>'in_progress' then raise exception 'Inicie a ordem de serviço antes da medição';end if;
 return new;
end $$;
create function public.cv_subcontract_cancel_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare s text;
begin
 if old.user_id is distinct from auth.uid() or old.cancelled_at is not null then raise exception 'Contrato indisponível';end if;
 if coalesce(length(btrim(new.cancellation_reason)),0)=0 then raise exception 'Informe motivo';end if;
 select status into s from public.cv_subcontract_orders_v1 where budget_id=old.budget_id and user_id=old.user_id for share;
 if not found or s not in ('issued','in_progress') then raise exception 'Ordem indisponível';end if;
 if exists(select 1 from public.cv_subcontract_measurements_v1 where contract_id=old.id and status in ('draft','approved')) then raise exception 'Contrato possui produção pendente ou aprovada; revisão necessária';end if;
 new.cancelled_at:=now();
 return new;
end $$;
revoke all on function public.cv_subcontract_cancel_guard_v1() from public,anon,authenticated;
create trigger cv_subcontract_cancel_guard before update on public.cv_subcontracts_v1 for each row execute function public.cv_subcontract_cancel_guard_v1();
commit;