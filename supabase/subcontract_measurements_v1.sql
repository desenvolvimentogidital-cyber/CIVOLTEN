begin;
create table public.cv_subcontract_measurements_v1 (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
 contract_id uuid not null references public.cv_subcontracts_v1(id) on delete restrict,
 quantity numeric not null check(quantity>0 and quantity<=100000 and scale(quantity)<=3),
 work_date date not null,
 evidence text not null check(length(btrim(evidence)) between 1 and 1000),
 status text not null default 'draft' check(status in ('draft','approved','rejected')),
 amount_cents bigint check(amount_cents>=0 and amount_cents<=99999999999999),
 due_date date,
 rejection_reason text check(length(rejection_reason)<=500),
 decided_at timestamptz,
 created_at timestamptz not null default now()
);
create index cv_submeasurement_owner_idx on public.cv_subcontract_measurements_v1(user_id,id);
create index cv_submeasurement_contract_idx on public.cv_subcontract_measurements_v1(contract_id,status);
alter table public.cv_subcontract_measurements_v1 enable row level security;
revoke all on public.cv_subcontract_measurements_v1 from public,anon,authenticated;
grant select,insert on public.cv_subcontract_measurements_v1 to authenticated;
grant update(status,due_date,rejection_reason) on public.cv_subcontract_measurements_v1 to authenticated;
create policy cv_submeasurement_read on public.cv_subcontract_measurements_v1 for select to authenticated using ((select auth.uid())=user_id);
create policy cv_submeasurement_insert on public.cv_subcontract_measurements_v1 for insert to authenticated with check ((select auth.uid())=user_id);
create policy cv_submeasurement_update on public.cv_subcontract_measurements_v1 for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

create function public.cv_submeasurement_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare c public.cv_subcontracts_v1%rowtype; used numeric; prior_qty numeric; prior_amount bigint; today date:=(now() at time zone 'America/Sao_Paulo')::date;
begin
 if new.user_id is distinct from auth.uid() then raise exception 'Conta inválida'; end if;
 perform pg_advisory_xact_lock(hashtextextended(new.contract_id::text,839150));
 select * into c from public.cv_subcontracts_v1 where id=new.contract_id and user_id=new.user_id;
 if not found then raise exception 'Contrato inválido'; end if;
 if tg_op='INSERT' then
  if new.status<>'draft' or new.work_date>today then raise exception 'Medição deve iniciar a conferir, com data real'; end if;
  select coalesce(sum(quantity),0) into used from public.cv_subcontract_measurements_v1 where contract_id=c.id and status<>'rejected';
  if used+new.quantity>c.quantity then raise exception 'Quantidade supera saldo contratado'; end if;
  new.amount_cents:=null;new.due_date:=null;new.rejection_reason:=null;new.decided_at:=null;new.created_at:=now();
 else
  if old.status<>'draft' or new.status not in ('approved','rejected') or
    (new.id,new.user_id,new.contract_id,new.quantity,new.work_date,new.evidence,new.created_at) is distinct from
    (old.id,old.user_id,old.contract_id,old.quantity,old.work_date,old.evidence,old.created_at) then raise exception 'Medição decidida ou alteração inválida'; end if;
  new.decided_at:=now();
  if new.status='approved' then
   if new.due_date is null or new.due_date<new.work_date then raise exception 'Vencimento inválido'; end if;
   select coalesce(sum(quantity),0),coalesce(sum(amount_cents),0) into prior_qty,prior_amount from public.cv_subcontract_measurements_v1 where contract_id=c.id and status='approved';
   if prior_qty+new.quantity>c.quantity then raise exception 'Quantidade supera saldo contratado'; end if;
   new.amount_cents:=round((prior_qty+new.quantity)*c.unit_rate*100)::bigint-prior_amount;
   new.rejection_reason:=null;
  else
   if coalesce(length(btrim(new.rejection_reason)),0)=0 then raise exception 'Informe motivo'; end if;
   new.amount_cents:=null;new.due_date:=null;
  end if;
 end if;
 return new;
end $$;
revoke all on function public.cv_submeasurement_guard_v1() from public,anon,authenticated;
create trigger cv_submeasurement_guard before insert or update on public.cv_subcontract_measurements_v1 for each row execute function public.cv_submeasurement_guard_v1();

create unique index cv_submeasurement_financial_ref_idx on public.cv_financial_entries_v1(user_id,reference) where reference like 'SUBMED:%';
create function public.cv_submeasurement_ledger_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare m public.cv_subcontract_measurements_v1%rowtype; today date:=(now() at time zone 'America/Sao_Paulo')::date;
begin
 if tg_op='DELETE' then
  if old.reference like 'SUBMED:%' then raise exception 'Conta de subempreitada não pode ser apagada';end if;
  return old;
 end if;
 if tg_op='UPDATE' then
  if old.reference like 'SUBMED:%' or new.reference like 'SUBMED:%' then
   if old.reference not like 'SUBMED:%' or (to_jsonb(new)-'paid_date'-'updated_at') is distinct from (to_jsonb(old)-'paid_date'-'updated_at') or (old.paid_date is not null and new.paid_date is distinct from old.paid_date) then raise exception 'Conta de subempreitada congelada'; end if;
   select * into m from public.cv_subcontract_measurements_v1 where id=old.id and user_id=old.user_id;
   if new.paid_date is null or new.paid_date<m.work_date or new.paid_date>today then raise exception 'Data de pagamento inválida';end if;
  end if;
 elsif new.reference like 'SUBMED:%' then
  select * into m from public.cv_subcontract_measurements_v1 where id=new.id and user_id=new.user_id and status='approved';
  if not found or new.reference<>('SUBMED:'||m.id::text) or new.kind<>'expense' or new.amount<>m.amount_cents/100.0 or new.amount<=0 or new.due_date<>m.due_date or new.paid_date is not null then raise exception 'Despesa exige medição aprovada';end if;
 end if;
 return new;
end $$;
revoke all on function public.cv_submeasurement_ledger_guard_v1() from public,anon,authenticated;
create trigger cv_submeasurement_ledger_guard before insert or update or delete on public.cv_financial_entries_v1 for each row execute function public.cv_submeasurement_ledger_guard_v1();

create function public.cv_submeasurement_bill_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare c public.cv_subcontracts_v1%rowtype;
begin
 if new.status='approved' and old.status='draft' and new.amount_cents>0 then
  select * into c from public.cv_subcontracts_v1 where id=new.contract_id and user_id=new.user_id;
  insert into public.cv_financial_entries_v1(id,user_id,kind,title,party,project,category,amount,due_date,reference,notes)
  values(new.id,new.user_id,'expense',left('Medição terceirizada: '||c.service_description,180),c.contractor_name,c.project,'Subempreitada',new.amount_cents/100.0,new.due_date,'SUBMED:'||new.id::text,'Gerado pela aprovação da produção.');
 end if;
 return new;
end $$;
revoke all on function public.cv_submeasurement_bill_v1() from public,anon,authenticated;
create trigger cv_submeasurement_bill after update on public.cv_subcontract_measurements_v1 for each row execute function public.cv_submeasurement_bill_v1();
commit;