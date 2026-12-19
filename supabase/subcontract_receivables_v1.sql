begin;
create unique index cv_subreceipt_ref_idx on public.cv_financial_entries_v1(user_id,reference) where reference like 'SUBREC:%';
create function public.cv_subreceipt_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare o public.cv_subcontract_orders_v1%rowtype; i jsonb; q numeric; rate numeric; extra numeric; tax numeric; margin numeric; cost numeric; unit_sale numeric; total numeric:=0;
begin
 if tg_op='DELETE' then
  if old.reference like 'SUBREC:%' then raise exception 'Conta da obra protegida';end if;return old;
 elsif tg_op='UPDATE' then
  if old.reference like 'SUBREC:%' or new.reference like 'SUBREC:%' then
   if old.reference not like 'SUBREC:%' or (to_jsonb(new)-'paid_date'-'updated_at') is distinct from (to_jsonb(old)-'paid_date'-'updated_at') or (old.paid_date is not null and new.paid_date is distinct from old.paid_date) then raise exception 'Conta da obra protegida';end if;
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
revoke all on function public.cv_subreceipt_guard_v1() from public,anon,authenticated;
create trigger cv_subreceipt_guard before insert or update or delete on public.cv_financial_entries_v1 for each row execute function public.cv_subreceipt_guard_v1();
create function public.cv_subreceipt_link_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
declare l public.cv_financial_entries_v1%rowtype; o public.cv_subcontract_orders_v1%rowtype;
begin
 select * into l from public.cv_financial_entries_v1 where id=new.ledger_id and user_id=new.user_id;
 if l.reference like 'SUBREC:%' then raise exception 'Vínculo automático';end if;
 select * into o from public.cv_subcontract_orders_v1 where budget_id=new.budget_id and user_id=new.user_id for update;
 if found and (o.status='cancelled' or (l.kind='income' and exists(select 1 from public.cv_financial_entries_v1 where user_id=new.user_id and reference='SUBREC:'||new.budget_id::text))) then raise exception 'Ordem cancelada ou receita integral existente';end if;
 return new;
end $$;
revoke all on function public.cv_subreceipt_link_guard_v1() from public,anon,authenticated;
create trigger cv_subreceipt_link_guard before insert on public.cv_project_cash_links_v1 for each row execute function public.cv_subreceipt_link_guard_v1();
create function public.cv_subreceipt_cancel_guard_v1() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.status='cancelled' and exists(select 1 from public.cv_financial_entries_v1 where user_id=new.user_id and reference='SUBREC:'||new.budget_id::text) then raise exception 'Ordem possui conta a receber; revisão necessária';end if;return new;
end $$;
revoke all on function public.cv_subreceipt_cancel_guard_v1() from public,anon,authenticated;
create trigger cv_subreceipt_cancel_guard before update on public.cv_subcontract_orders_v1 for each row execute function public.cv_subreceipt_cancel_guard_v1();
commit;