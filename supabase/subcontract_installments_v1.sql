begin;
create unique index cv_suborder_owner_budget_unique_idx on public.cv_subcontract_orders_v1(user_id,budget_id);
create table public.cv_subparcel_plans_v1 (
 budget_id uuid primary key,
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 installment_count integer not null check(installment_count between 2 and 24),
 first_due date not null,
 total_cents bigint not null check(total_cents>0 and total_cents<=99999999999999),
 created_at timestamptz not null default now(),
 foreign key(user_id,budget_id) references public.cv_subcontract_orders_v1(user_id,budget_id) on delete restrict
);
create index cv_subparcel_owner_idx on public.cv_subparcel_plans_v1(user_id,budget_id);
alter table public.cv_subparcel_plans_v1 enable row level security;
revoke all on public.cv_subparcel_plans_v1 from public,anon,authenticated;
grant select,insert on public.cv_subparcel_plans_v1 to authenticated;
create policy cv_subparcel_read on public.cv_subparcel_plans_v1 for select to authenticated using ((select auth.uid())=user_id);
create policy cv_subparcel_insert on public.cv_subparcel_plans_v1 for insert to authenticated with check ((select auth.uid())=user_id);
create unique index cv_subparcel_ref_idx on public.cv_financial_entries_v1(user_id,reference) where reference like 'SUBPAR:%';
create function public.cv_subparcel_prepare_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare o public.cv_subcontract_orders_v1%rowtype; i jsonb; q numeric; rate numeric; extra numeric; tax numeric; margin numeric; cost numeric; unit_sale numeric; total numeric:=0;
begin
 if new.user_id is distinct from auth.uid() then raise exception 'Conta inválida';end if;
 select * into o from public.cv_subcontract_orders_v1 where budget_id=new.budget_id and user_id=new.user_id for update;
 if not found or o.status not in ('issued','in_progress','completed') or new.first_due<o.accepted_on then raise exception 'Ordem ou vencimento inválido';end if;
 if exists(select 1 from public.cv_financial_entries_v1 where user_id=new.user_id and reference='SUBREC:'||new.budget_id::text) or exists(select 1 from public.cv_project_cash_links_v1 l join public.cv_financial_entries_v1 e on e.id=l.ledger_id where l.budget_id=new.budget_id and e.kind='income') then raise exception 'Receita já registrada';end if;
 tax:=(o.snapshot->'pricing'->>'taxPct')::numeric; margin:=(o.snapshot->'pricing'->>'marginPct')::numeric;
 if tax is null or margin is null or tax<0 or margin<0 or tax>80 or margin>80 or tax+margin>=100 or tax<>round(tax,2) or margin<>round(margin,2) then raise exception 'Preço inválido';end if;
 for i in select value from jsonb_array_elements(o.snapshot->'items') loop
  q:=(i->>'quantity')::numeric;rate:=(i->>'contractorRate')::numeric;extra:=coalesce((i->>'contractorExtra')::numeric,0);
  if q is null or rate is null or q<=0 or q>100000 or rate<=0 or extra<0 or q<>round(q,3) or rate<>round(rate,2) or extra<>round(extra,2) then raise exception 'Item inválido';end if;
  cost:=ceil(q*rate*100)+extra*100;unit_sale:=ceil(ceil(cost*100/(100-tax-margin))/q);total:=total+round(unit_sale*q);
 end loop;
 if total<new.installment_count or total>99999999999999 then raise exception 'Valor inválido';end if;
 new.total_cents:=total::bigint;new.created_at:=now();return new;
end $$;
revoke all on function public.cv_subparcel_prepare_v1() from public,anon,authenticated;
create trigger cv_subparcel_prepare before insert on public.cv_subparcel_plans_v1 for each row execute function public.cv_subparcel_prepare_v1();
create function public.cv_subparcel_bill_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare o public.cv_subcontract_orders_v1%rowtype; n integer; cents bigint;
begin
 select * into o from public.cv_subcontract_orders_v1 where budget_id=new.budget_id and user_id=new.user_id;
 for n in 1..new.installment_count loop
  cents:=new.total_cents/new.installment_count+case when n<=new.total_cents%new.installment_count then 1 else 0 end;
  insert into public.cv_financial_entries_v1(user_id,kind,title,party,project,category,amount,due_date,reference,notes)
  values(new.user_id,'income','Parcela '||n||'/'||new.installment_count,o.snapshot->>'customer',coalesce(nullif(o.snapshot->>'project',''),o.snapshot->>'title'),'Obra terceirizada',cents/100.0,(new.first_due+make_interval(months=>n-1))::date,'SUBPAR:'||new.budget_id::text||':'||n,'Programação mensal da proposta aceita.');
 end loop;return new;
end $$;
revoke all on function public.cv_subparcel_bill_v1() from public,anon,authenticated;
create trigger cv_subparcel_bill after insert on public.cv_subparcel_plans_v1 for each row execute function public.cv_subparcel_bill_v1();
create function public.cv_subparcel_ledger_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare p public.cv_subparcel_plans_v1%rowtype; o public.cv_subcontract_orders_v1%rowtype; n integer; cents bigint; today date:=(now() at time zone 'America/Sao_Paulo')::date;
begin
 if tg_op='DELETE' then if old.reference like 'SUBPAR:%' then raise exception 'Parcela protegida';end if;return old;end if;
 if tg_op='UPDATE' then
  if old.reference like 'SUBPAR:%' or new.reference like 'SUBPAR:%' then
   if old.reference not like 'SUBPAR:%' or (to_jsonb(new)-'paid_date'-'updated_at'-'last_reversal_id') is distinct from (to_jsonb(old)-'paid_date'-'updated_at'-'last_reversal_id') or (old.paid_date is not null and new.paid_date is distinct from old.paid_date and new.paid_date is not null) then raise exception 'Parcela protegida';end if;
   if new.last_reversal_id is distinct from old.last_reversal_id then
    if old.paid_date is null or new.paid_date is not null or not exists(select 1 from public.cv_subsettlement_reversals_v1 r where r.id=new.last_reversal_id and r.user_id=old.user_id and r.ledger_id=old.id and r.prior_paid_date=old.paid_date and r.previous_reversal_id is not distinct from old.last_reversal_id) then raise exception 'Correção inválida';end if;return new;
   end if;
   select * into o from public.cv_subcontract_orders_v1 where budget_id=split_part(old.reference,':',2)::uuid and user_id=old.user_id;
   if not found or new.paid_date is null or new.paid_date<o.accepted_on or new.paid_date>today then raise exception 'Data de recebimento inválida';end if;
  end if;return new;
 end if;
 if new.reference not like 'SUBPAR:%' then return new;end if;
 if new.user_id is distinct from auth.uid() then raise exception 'Conta inválida';end if;
 select * into p from public.cv_subparcel_plans_v1 where budget_id=split_part(new.reference,':',2)::uuid and user_id=new.user_id;
 if not found then raise exception 'Programação inexistente';end if;
 n:=split_part(new.reference,':',3)::integer;
 if n<1 or n>p.installment_count or new.reference<>'SUBPAR:'||p.budget_id::text||':'||n then raise exception 'Parcela inválida';end if;
 cents:=p.total_cents/p.installment_count+case when n<=p.total_cents%p.installment_count then 1 else 0 end;
 if new.kind<>'income' or new.amount<>cents/100.0 or new.paid_date is not null or new.due_date<>(p.first_due+make_interval(months=>n-1))::date then raise exception 'Parcela não corresponde à programação';end if;
 return new;
end $$;
revoke all on function public.cv_subparcel_ledger_guard_v1() from public,anon,authenticated;
create trigger cv_subparcel_ledger_guard before insert or update or delete on public.cv_financial_entries_v1 for each row execute function public.cv_subparcel_ledger_guard_v1();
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
 if exists(select 1 from public.cv_subparcel_plans_v1 where budget_id=o.budget_id) then raise exception 'Parcelamento já programado';end if;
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
create or replace function public.cv_subreceipt_link_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare l public.cv_financial_entries_v1%rowtype; o public.cv_subcontract_orders_v1%rowtype;
begin
 select * into l from public.cv_financial_entries_v1 where id=new.ledger_id and user_id=new.user_id;
 if l.reference like 'SUBREC:%' or l.reference like 'SUBPAR:%' then raise exception 'Vínculo automático';end if;
 select * into o from public.cv_subcontract_orders_v1 where budget_id=new.budget_id and user_id=new.user_id for update;
 if found and (o.status='cancelled' or (l.kind='income' and (exists(select 1 from public.cv_financial_entries_v1 where user_id=new.user_id and reference='SUBREC:'||new.budget_id::text) or exists(select 1 from public.cv_subparcel_plans_v1 where budget_id=new.budget_id)))) then raise exception 'Ordem cancelada ou receita programada';end if;
 return new;
end $$;
create or replace function public.cv_subreceipt_cancel_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.status='cancelled' and (exists(select 1 from public.cv_financial_entries_v1 where user_id=new.user_id and reference='SUBREC:'||new.budget_id::text) or exists(select 1 from public.cv_subparcel_plans_v1 where budget_id=new.budget_id)) then raise exception 'Ordem possui conta a receber; revisão necessária';end if;return new;
end $$;
create or replace function public.cv_subsettlement_reversal_prepare_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare l public.cv_financial_entries_v1%rowtype;
begin
 if new.user_id is distinct from auth.uid() then raise exception 'Conta inválida';end if;
 select * into l from public.cv_financial_entries_v1 where id=new.ledger_id and user_id=new.user_id for update;
 if not found or l.paid_date is null or l.paid_date is distinct from new.prior_paid_date or (l.reference not like 'SUBMED:%' and l.reference not like 'SUBREC:%' and l.reference not like 'SUBPAR:%') then raise exception 'Baixa indisponível ou alterada';end if;
 new.previous_reversal_id:=l.last_reversal_id;new.created_at:=now();return new;
end $$;
create or replace function public.cv_subsettlement_reversal_id_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='INSERT' then
  if new.last_reversal_id is not null then raise exception 'Histórico inválido';end if;
 elsif new.last_reversal_id is distinct from old.last_reversal_id and old.reference not like 'SUBMED:%' and old.reference not like 'SUBREC:%' and old.reference not like 'SUBPAR:%' then raise exception 'Histórico inválido';end if;
 return new;
end $$;
create function public.cv_subparcel_create_v1(p_budget_id uuid,p_count integer,p_first_due date) returns integer language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Sessão inválida';end if;
 insert into public.cv_subparcel_plans_v1(budget_id,user_id,installment_count,first_due,total_cents) values(p_budget_id,auth.uid(),p_count,p_first_due,1);
 return p_count;
end $$;
revoke all on function public.cv_subparcel_create_v1(uuid,integer,date) from public,anon,authenticated;
grant execute on function public.cv_subparcel_create_v1(uuid,integer,date) to authenticated;
commit;