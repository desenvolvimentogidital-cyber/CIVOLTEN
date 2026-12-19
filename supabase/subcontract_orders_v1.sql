begin;
create table public.cv_subcontract_orders_v1 (
 budget_id uuid primary key,
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 accepted_on date not null,
 acceptance_ref text not null check(length(btrim(acceptance_ref)) between 1 and 500),
 planned_start date not null,
 planned_end date not null,
 status text not null default 'issued' check(status in ('issued','in_progress','completed')),
 snapshot jsonb not null default '{}'::jsonb,
 started_at timestamptz,
 completed_at timestamptz,
 created_at timestamptz not null default now(),
 foreign key(user_id,budget_id) references public.cv_budget_drafts_v1(user_id,id) on delete restrict,
 check(planned_start>=accepted_on and planned_end>=planned_start)
);
create index cv_suborder_owner_idx on public.cv_subcontract_orders_v1(user_id,budget_id);
alter table public.cv_subcontract_orders_v1 enable row level security;
revoke all on public.cv_subcontract_orders_v1 from public,anon,authenticated;
grant select,insert on public.cv_subcontract_orders_v1 to authenticated;
grant update(status) on public.cv_subcontract_orders_v1 to authenticated;
create policy cv_suborder_read on public.cv_subcontract_orders_v1 for select to authenticated using ((select auth.uid())=user_id);
create policy cv_suborder_insert on public.cv_subcontract_orders_v1 for insert to authenticated with check ((select auth.uid())=user_id);
create policy cv_suborder_update on public.cv_subcontract_orders_v1 for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create function public.cv_suborder_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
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
  new.started_at:=null;new.completed_at:=null;new.created_at:=now();
 else
  if (to_jsonb(new)-'status') is distinct from (to_jsonb(old)-'status') then raise exception 'Ordem congelada';end if;
  if old.status='issued' and new.status='in_progress' then new.started_at:=now();
  elsif old.status='in_progress' and new.status='completed' then
   for i in select value from jsonb_array_elements(old.snapshot->'items') loop
    select coalesce(sum(quantity),0) into assigned from public.cv_subcontracts_v1 where budget_id=old.budget_id and item_id=i->>'id';
    if assigned<>(i->>'quantity')::numeric then raise exception 'Distribuição incompleta';end if;
    for c in select id,quantity from public.cv_subcontracts_v1 where budget_id=old.budget_id and item_id=i->>'id' loop
     select coalesce(sum(quantity),0) into approved from public.cv_subcontract_measurements_v1 where contract_id=c.id and status='approved';
     if approved<>c.quantity or exists(select 1 from public.cv_subcontract_measurements_v1 where contract_id=c.id and status='draft') then raise exception 'Produção incompleta ou pendente';end if;
    end loop;
   end loop;
   new.completed_at:=now();
  else raise exception 'Transição inválida';end if;
 end if;
 return new;
end $$;
revoke all on function public.cv_suborder_guard_v1() from public,anon,authenticated;
create trigger cv_suborder_guard before insert or update on public.cv_subcontract_orders_v1 for each row execute function public.cv_suborder_guard_v1();
create function public.cv_suborder_budget_freeze_v1() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if exists(select 1 from public.cv_subcontract_orders_v1 where budget_id=old.id) and
 (to_jsonb(new)-'updated_at') is distinct from (to_jsonb(old)-'updated_at') then raise exception 'Proposta aceita: revisão formal necessária';end if;
 return new;
end $$;
revoke all on function public.cv_suborder_budget_freeze_v1() from public,anon,authenticated;
create trigger cv_suborder_budget_freeze before update on public.cv_budget_drafts_v1 for each row execute function public.cv_suborder_budget_freeze_v1();
create function public.cv_suborder_contract_gate_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare s text;
begin
 select status into s from public.cv_subcontract_orders_v1 where budget_id=new.budget_id and user_id=new.user_id for share;
 if not found or s not in ('issued','in_progress') then raise exception 'Emita a ordem de serviço antes da contratação';end if;
 return new;
end $$;
revoke all on function public.cv_suborder_contract_gate_v1() from public,anon,authenticated;
create trigger cv_suborder_contract_gate before insert on public.cv_subcontracts_v1 for each row execute function public.cv_suborder_contract_gate_v1();
create function public.cv_suborder_measure_gate_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare s text;
begin
 select o.status into s from public.cv_subcontract_orders_v1 o join public.cv_subcontracts_v1 c on c.budget_id=o.budget_id and c.user_id=o.user_id where c.id=new.contract_id and c.user_id=new.user_id for share of o;
 if not found or s<>'in_progress' then raise exception 'Inicie a ordem de serviço antes da medição';end if;
 return new;
end $$;
revoke all on function public.cv_suborder_measure_gate_v1() from public,anon,authenticated;
create trigger cv_suborder_measure_gate before insert or update on public.cv_subcontract_measurements_v1 for each row execute function public.cv_suborder_measure_gate_v1();
commit;