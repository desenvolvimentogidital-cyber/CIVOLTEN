begin;
alter table public.cv_material_movements_v1 add column if not exists work_order_kind text;
alter table public.cv_material_movements_v1 add column if not exists work_cost_total numeric(24,8);
alter table public.cv_material_movements_v1 add constraint cv_mov_order_kind_check check(work_order_kind is null or (work_order_kind in ('standard','subcontract') and work_order_id is not null and movement_type in ('exit','return')));
create index if not exists cv_mov_order_lookup_idx on public.cv_material_movements_v1(user_id,work_order_kind,work_order_id,material_id);
create function public.cv_material_work_create_v2(p_request_id uuid,p_material_id uuid,p_type text,p_quantity numeric,p_unit_cost numeric,p_supplier_id uuid,p_work_order_id uuid,p_work_order_kind text,p_reference text,p_notes text)
returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); m public.cv_materials_v1%rowtype; prev public.cv_material_movements_v1%rowtype; delta numeric(14,4); next_stock numeric(14,4); next_avg numeric(14,4); cost numeric(14,4); cost_total numeric(24,8); outstanding numeric; outstanding_cost numeric; order_status text;
begin
 if uid is null or p_request_id is null or p_work_order_id is null or p_work_order_kind is null or p_work_order_kind not in ('standard','subcontract') or p_type is null or p_type not in ('exit','return') or p_supplier_id is not null then raise exception 'Solicitação inválida';end if;
 if p_quantity is null or p_quantity<=0 or p_quantity>9999999999.9999 or p_quantity<>round(p_quantity,4) then raise exception 'Quantidade inválida';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text||':'||p_request_id::text,0));
 select * into prev from public.cv_material_movements_v1 where id=p_request_id and user_id=uid;
 if found then
  if prev.material_id is distinct from p_material_id or prev.movement_type is distinct from p_type or prev.work_order_id is distinct from p_work_order_id or prev.work_order_kind is distinct from p_work_order_kind or abs(prev.quantity) is distinct from p_quantity or prev.reference is distinct from left(coalesce(p_reference,''),100) or prev.notes is distinct from left(coalesce(p_notes,''),1000) then raise exception 'Solicitação já utilizada';end if;
  return prev.id;
 end if;
 if p_work_order_kind='standard' then
  select status into order_status from public.cv_work_orders_v1 where id=p_work_order_id and user_id=uid for update;
 else
  select status into order_status from public.cv_subcontract_orders_v1 where budget_id=p_work_order_id and user_id=uid for update;
 end if;
 if order_status is distinct from 'in_progress' then raise exception 'Obra não está em execução ou não pertence à conta';end if;
 select * into m from public.cv_materials_v1 where id=p_material_id and user_id=uid and active=true for update;
 if not found then raise exception 'Material não encontrado ou inativo';end if;
 delta:=case when p_type='exit' then -p_quantity else p_quantity end;
 next_stock:=m.stock+delta;
 if next_stock<0 then raise exception 'Estoque insuficiente';end if;
 cost:=m.average_cost;next_avg:=m.average_cost;cost_total:=p_quantity*cost;
 if p_type='return' then
  select coalesce(-sum(quantity),0),coalesce(sum(coalesce(work_cost_total,-quantity*unit_cost)),0) into outstanding,outstanding_cost
  from public.cv_material_movements_v1 where user_id=uid and work_order_id=p_work_order_id and work_order_kind=p_work_order_kind and material_id=m.id;
  if outstanding<p_quantity or outstanding<=0 or outstanding_cost<0 then raise exception 'Devolução superior ao consumo da obra';end if;
  cost:=round(outstanding_cost/outstanding,4);
  cost_total:=-case when p_quantity=outstanding then outstanding_cost else round(outstanding_cost*p_quantity/outstanding,8) end;
  next_avg:=round(((m.stock*m.average_cost)-cost_total)/next_stock,4);
 end if;
 update public.cv_materials_v1 set stock=next_stock,average_cost=next_avg,updated_at=now() where id=m.id and user_id=uid;
 insert into public.cv_material_movements_v1(id,user_id,material_id,movement_type,quantity,unit_cost,work_order_id,work_order_kind,work_cost_total,reference,notes)
 values(p_request_id,uid,m.id,p_type,delta,cost,p_work_order_id,p_work_order_kind,cost_total,left(coalesce(p_reference,''),100),left(coalesce(p_notes,''),1000));
 return p_request_id;
end $$;
revoke all on function public.cv_material_work_create_v2(uuid,uuid,text,numeric,numeric,uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.cv_material_work_create_v2(uuid,uuid,text,numeric,numeric,uuid,uuid,text,text,text) to authenticated;
create function public.cv_material_order_link_guard_v2() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.work_order_id is not null and new.work_order_kind is null then raise exception 'Atualize o aplicativo para vincular materiais à obra';end if;
 return new;
end $$;
revoke all on function public.cv_material_order_link_guard_v2() from public,anon,authenticated;
create trigger cv_material_order_link_guard_v2 before insert on public.cv_material_movements_v1 for each row execute function public.cv_material_order_link_guard_v2();
commit;
