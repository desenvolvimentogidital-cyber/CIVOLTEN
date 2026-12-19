begin;
alter table public.cv_financial_entries_v1 add column last_reversal_id uuid;
create table public.cv_subsettlement_reversals_v1 (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 ledger_id uuid not null,
 prior_paid_date date not null,
 previous_reversal_id uuid references public.cv_subsettlement_reversals_v1(id),
 reason text not null check(length(btrim(reason)) between 1 and 500),
 created_at timestamptz not null default now(),
 foreign key(user_id,ledger_id) references public.cv_financial_entries_v1(user_id,id) on delete restrict
);
create index cv_subsettlement_reversal_owner_idx on public.cv_subsettlement_reversals_v1(user_id,ledger_id,created_at);
alter table public.cv_financial_entries_v1 add constraint cv_financial_last_reversal_fk foreign key(last_reversal_id) references public.cv_subsettlement_reversals_v1(id);
alter table public.cv_subsettlement_reversals_v1 enable row level security;
revoke all on public.cv_subsettlement_reversals_v1 from public,anon,authenticated;
grant select,insert on public.cv_subsettlement_reversals_v1 to authenticated;
create policy cv_subsettlement_reversal_read on public.cv_subsettlement_reversals_v1 for select to authenticated using ((select auth.uid())=user_id);
create policy cv_subsettlement_reversal_insert on public.cv_subsettlement_reversals_v1 for insert to authenticated with check ((select auth.uid())=user_id);
create or replace function public.cv_submeasurement_ledger_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare m public.cv_subcontract_measurements_v1%rowtype; today date:=(now() at time zone 'America/Sao_Paulo')::date;
begin
 if tg_op='DELETE' then
  if old.reference like 'SUBMED:%' then raise exception 'Conta de subempreitada não pode ser apagada';end if;
  return old;
 end if;
 if tg_op='UPDATE' then
  if old.reference like 'SUBMED:%' or new.reference like 'SUBMED:%' then
   if old.reference not like 'SUBMED:%' or (to_jsonb(new)-'paid_date'-'updated_at'-'last_reversal_id') is distinct from (to_jsonb(old)-'paid_date'-'updated_at'-'last_reversal_id') or (old.paid_date is not null and new.paid_date is distinct from old.paid_date and new.paid_date is not null) then raise exception 'Conta de subempreitada congelada'; end if;
   if new.last_reversal_id is distinct from old.last_reversal_id then
    if old.paid_date is null or new.paid_date is not null or not exists(select 1 from public.cv_subsettlement_reversals_v1 r where r.id=new.last_reversal_id and r.user_id=old.user_id and r.ledger_id=old.id and r.prior_paid_date=old.paid_date and r.previous_reversal_id is not distinct from old.last_reversal_id) then raise exception 'Correção inválida';end if;
    return new;
   end if;
   select * into m from public.cv_subcontract_measurements_v1 where id=old.id and user_id=old.user_id;
   if new.paid_date is null or new.paid_date<m.work_date or new.paid_date>today then raise exception 'Data de pagamento inválida';end if;
  end if;
 elsif new.reference like 'SUBMED:%' then
  select * into m from public.cv_subcontract_measurements_v1 where id=new.id and user_id=new.user_id and status='approved';
  if not found or new.reference<>('SUBMED:'||m.id::text) or new.kind<>'expense' or new.amount<>m.amount_cents/100.0 or new.amount<=0 or new.due_date<>m.due_date or new.paid_date is not null then raise exception 'Despesa exige medição aprovada';end if;
 end if;
 return new;
end $$;
create or replace function public.cv_subreceipt_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare o public.cv_subcontract_orders_v1%rowtype; i jsonb; q numeric; rate numeric; extra numeric; tax numeric; margin numeric; cost numeric; unit_sale numeric; total numeric:=0;
begin
 if tg_op='DELETE' then
  if old.reference like 'SUBREC:%' then raise exception 'Conta da obra protegida';end if;return old;
 elsif tg_op='UPDATE' then
  if old.reference like 'SUBREC:%' or new.reference like 'SUBREC:%' then
   if old.reference not like 'SUBREC:%' or (to_jsonb(new)-'paid_date'-'updated_at'-'last_reversal_id') is distinct from (to_jsonb(old)-'paid_date'-'updated_at'-'last_reversal_id') or (old.paid_date is not null and new.paid_date is distinct from old.paid_date and new.paid_date is not null) then raise exception 'Conta da obra protegida';end if;
   if new.last_reversal_id is distinct from old.last_reversal_id then
    if old.paid_date is null or new.paid_date is not null or not exists(select 1 from public.cv_subsettlement_reversals_v1 r where r.id=new.last_reversal_id and r.user_id=old.user_id and r.ledger_id=old.id and r.prior_paid_date=old.paid_date and r.previous_reversal_id is not distinct from old.last_reversal_id) then raise exception 'Correção inválida';end if;
    return new;
   end if;
   select * into o from public.cv_subcontract_orders_v1 where budget_id=substring(old.reference from 8)::uuid and user_id=old.user_id;
   if not found or new.paid_date is null or new.paid_date<o.accepted_on or new.paid_date>(now() at time zone 'America/Sao_Paulo')::date then raise exception 'Data de recebimento inválida';end if;
  end if;return new;
 end if;
 if new.reference not like 'SUBREC:%' then return new;end if;
 if new.user_id is distinct from auth.uid() then raise exception 'Conta inválida';end if;
 select * into o from public.cv_subcontract_orders_v1 where budget_id=substring(new.reference from 8)::uuid and user_id=new.user_id for update;
 if not found or o.status not in ('issued','in_progress','completed') or new.reference<>'SUBREC:'||o.budget_id::text then raise exception 'Ordem indisponível';end if;
 if exists(select 1 from public.cv_project_cash_links_v1 l join public.cv_financial_entries_v1 e on e.id=l.ledger_id where l.budget_id=o.budget_id and e.kind='income') then raise exception 'Receita manual já vinculada';end if;
 tax:=(o.snapshot->'pricing'->>'taxPct')::numeric; margin:=(o.snapshot->'pricing'->>'marginPct')::numeric;
 if tax is null or margin is null or tax<0 or margin<0 or tax>80 or margin>80 or tax+margin>=100 or tax<>round(tax,2) or margin<>round(margin,2) then raise exception 'Preço inválido';end if;
 for i in select value from jsonb_array_elements(o.snapshot->'items') loop
  q:=(i->>'quantity')::numeric;rate:=(i->>'contractorRate')::numeric;extra:=coalesce((i->>'contractorExtra')::numeric,0);
  if q is null or rate is null or q<=0 or q>100000 or rate<=0 or extra<0 or q<>round(q,3) or rate<>round(rate,2) or extra<>round(extra,2) then raise exception 'Item inválido';end if;
  cost:=ceil(q*rate*100)+extra*100;
  unit_sale:=ceil(ceil(cost*100/(100-tax-margin))/q);
  total:=total+round(unit_sale*q);
 end loop;
 if total<=0 or total>99999999999999 or new.kind<>'income' or new.amount<>total/100 or new.paid_date is not null or new.due_date<o.accepted_on then raise exception 'Conta não corresponde à proposta aceita';end if;
 new.party:=o.snapshot->>'customer';new.project:=coalesce(nullif(o.snapshot->>'project',''),o.snapshot->>'title');return new;
end $$;
create function public.cv_subsettlement_reversal_prepare_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare l public.cv_financial_entries_v1%rowtype;
begin
 if new.user_id is distinct from auth.uid() then raise exception 'Conta inválida';end if;
 select * into l from public.cv_financial_entries_v1 where id=new.ledger_id and user_id=new.user_id for update;
 if not found or l.paid_date is null or l.paid_date is distinct from new.prior_paid_date or (l.reference not like 'SUBMED:%' and l.reference not like 'SUBREC:%') then raise exception 'Baixa indisponível ou alterada';end if;
 new.previous_reversal_id:=l.last_reversal_id;new.created_at:=now();return new;
end $$;
revoke all on function public.cv_subsettlement_reversal_prepare_v1() from public,anon,authenticated;
create trigger cv_subsettlement_reversal_prepare before insert on public.cv_subsettlement_reversals_v1 for each row execute function public.cv_subsettlement_reversal_prepare_v1();
create function public.cv_subsettlement_reversal_apply_v1() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 update public.cv_financial_entries_v1 set paid_date=null,last_reversal_id=new.id where id=new.ledger_id and user_id=new.user_id and paid_date=new.prior_paid_date and last_reversal_id is not distinct from new.previous_reversal_id;
 if not found then raise exception 'Baixa não confirmada';end if;return new;
end $$;
revoke all on function public.cv_subsettlement_reversal_apply_v1() from public,anon,authenticated;
create trigger cv_subsettlement_reversal_apply after insert on public.cv_subsettlement_reversals_v1 for each row execute function public.cv_subsettlement_reversal_apply_v1();
create function public.cv_subsettlement_reversal_id_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='INSERT' then
  if new.last_reversal_id is not null then raise exception 'Histórico inválido';end if;
 elsif new.last_reversal_id is distinct from old.last_reversal_id and old.reference not like 'SUBMED:%' and old.reference not like 'SUBREC:%' then raise exception 'Histórico inválido';end if;
 return new;
end $$;
revoke all on function public.cv_subsettlement_reversal_id_guard_v1() from public,anon,authenticated;
create trigger cv_subsettlement_reversal_id_guard before insert or update on public.cv_financial_entries_v1 for each row execute function public.cv_subsettlement_reversal_id_guard_v1();
commit;