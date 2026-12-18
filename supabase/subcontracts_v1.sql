begin;
create table public.cv_subcontracts_v1 (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
 budget_id uuid not null references public.cv_budget_drafts_v1(id) on delete restrict,
 item_id text not null check(length(item_id) between 1 and 100),
 contractor_id uuid not null references public.cv_subcontractors_v1(id) on delete restrict,
 project text not null default '',
 service_description text not null default '',
 contractor_name text not null default '',
 unit text not null default '',
 quantity numeric not null check(quantity>0 and quantity<=100000 and scale(quantity)<=3),
 unit_rate numeric not null check(unit_rate>0 and unit_rate<=999999999 and scale(unit_rate)<=2),
 total_cents bigint generated always as (round(quantity*unit_rate*100)::bigint) stored check(total_cents>0 and total_cents<=99999999999999),
 start_on date not null,
 end_on date not null check(end_on>=start_on),
 acceptance_ref text not null check(length(btrim(acceptance_ref)) between 1 and 240),
 scope text not null check(length(btrim(scope)) between 1 and 1000),
 created_at timestamptz not null default now()
);
create index cv_subcontracts_owner_idx on public.cv_subcontracts_v1(user_id,id);
create index cv_subcontracts_budget_item_idx on public.cv_subcontracts_v1(budget_id,item_id);
alter table public.cv_subcontracts_v1 enable row level security;
revoke all on public.cv_subcontracts_v1 from public,anon,authenticated;
grant select,insert on public.cv_subcontracts_v1 to authenticated;
create policy cv_subcontracts_read_own on public.cv_subcontracts_v1 for select to authenticated using ((select auth.uid())=user_id);
create policy cv_subcontracts_insert_own on public.cv_subcontracts_v1 for insert to authenticated with check ((select auth.uid())=user_id);

create function public.cv_subcontract_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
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
 select coalesce(sum(quantity),0) into used from public.cv_subcontracts_v1 where budget_id=new.budget_id and item_id=new.item_id;
 if used+new.quantity>(i->>'quantity')::numeric then raise exception 'Quantidade supera saldo do serviço'; end if;
 new.project:=coalesce(nullif(b.project,''),b.title);
 new.service_description:=i->>'description';new.contractor_name:=t.name;new.unit:=i->>'unit';
 new.created_at:=now();
 return new;
end $$;
revoke all on function public.cv_subcontract_guard_v1() from public,anon,authenticated;
create trigger cv_subcontract_guard before insert on public.cv_subcontracts_v1 for each row execute function public.cv_subcontract_guard_v1();

create function public.cv_subcontract_budget_freeze_v1() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if exists(select 1 from public.cv_subcontracts_v1 where budget_id=old.id) and
 (new.items is distinct from old.items or new.pricing is distinct from old.pricing or new.commercial is distinct from old.commercial or new.title is distinct from old.title or new.project is distinct from old.project or new.customer is distinct from old.customer or new.location is distinct from old.location or new.demo is distinct from old.demo or new.user_id is distinct from old.user_id) then
 raise exception 'Orçamento vinculado a subempreitada: duplique para alterar';
 end if;
 return new;
end $$;
revoke all on function public.cv_subcontract_budget_freeze_v1() from public,anon,authenticated;
create trigger cv_subcontract_budget_freeze before update on public.cv_budget_drafts_v1 for each row execute function public.cv_subcontract_budget_freeze_v1();
commit;