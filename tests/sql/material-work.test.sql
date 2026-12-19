\set ON_ERROR_STOP on
-- Banco descartável: simula auth.uid e apenas as colunas de ordens exigidas pela RPC.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to authenticated,anon;
create table public.cv_work_orders_v1(id uuid primary key,user_id uuid not null references auth.users(id),status text not null);
create table public.cv_subcontract_orders_v1(budget_id uuid primary key,user_id uuid not null references auth.users(id),status text not null);
\ir ../../supabase/materials_inventory_v1.sql
\ir ../../supabase/material_work_v2.sql
insert into auth.users values('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
insert into public.cv_work_orders_v1 values('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000001','in_progress'),('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000002','in_progress'),('00000000-0000-4000-8000-000000000013','00000000-0000-4000-8000-000000000001','completed');
insert into public.cv_subcontract_orders_v1 values('00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000001','in_progress');
insert into public.cv_materials_v1(id,user_id,name,stock,average_cost) values('00000000-0000-4000-8000-000000000031','00000000-0000-4000-8000-000000000001','Teste isolado',10,2.5555),('00000000-0000-4000-8000-000000000032','00000000-0000-4000-8000-000000000002','Outra conta',10,1);
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
do $$
declare
 m uuid:='00000000-0000-4000-8000-000000000031';o uuid:='00000000-0000-4000-8000-000000000011';req uuid:='00000000-0000-4000-8000-000000000041';r uuid;
begin
 if (select count(*) from public.cv_materials_v1)<>1 then raise exception 'RLS falhou';end if;
 r:=public.cv_material_work_create_v2(req,m,'exit',3,null,null,o,'standard','','');
 if r<>req or (select stock from public.cv_materials_v1 where id=m)<>7 then raise exception 'Saída falhou';end if;
 perform public.cv_material_work_create_v2(req,m,'exit',3,null,null,o,'standard','','');
 if (select stock from public.cv_materials_v1 where id=m)<>7 then raise exception 'Duplicação de movimento';end if;
 perform public.cv_material_work_create_v2(gen_random_uuid(),m,'return',1,null,null,o,'standard','','');
 if (select stock from public.cv_materials_v1 where id=m)<>8 then raise exception 'Devolução falhou';end if;
 begin perform public.cv_material_work_create_v2(gen_random_uuid(),m,'return',3,null,null,o,'standard','','');raise exception 'ERRO_TESTE';exception when others then if sqlerrm not like 'Devolução superior%' then raise;end if;end;
 begin perform public.cv_material_work_create_v2(gen_random_uuid(),m,'exit',99,null,null,o,'standard','','');raise exception 'ERRO_TESTE';exception when others then if sqlerrm not like 'Estoque insuficiente%' then raise;end if;end;
 begin perform public.cv_material_work_create_v2(gen_random_uuid(),m,'exit',1,null,null,'00000000-0000-4000-8000-000000000012','standard','','');raise exception 'ERRO_TESTE';exception when others then if sqlerrm not like 'Obra não está%' then raise;end if;end;
 begin perform public.cv_material_work_create_v2(gen_random_uuid(),m,'exit',1,null,null,'00000000-0000-4000-8000-000000000013','standard','','');raise exception 'ERRO_TESTE';exception when others then if sqlerrm not like 'Obra não está%' then raise;end if;end;
 begin perform public.cv_material_work_create_v2(gen_random_uuid(),'00000000-0000-4000-8000-000000000032','exit',1,null,null,o,'standard','','');raise exception 'ERRO_TESTE';exception when others then if sqlerrm not like 'Material não encontrado%' then raise;end if;end;
 perform public.cv_material_work_create_v2(gen_random_uuid(),m,'return',2,null,null,o,'standard','','');
 if (select stock from public.cv_materials_v1 where id=m)<>10 or (select sum(work_cost_total) from public.cv_material_movements_v1 where work_order_id=o)<>0 then raise exception 'Devolução total incorreta';end if;
 perform public.cv_material_work_create_v2(gen_random_uuid(),m,'exit',2,null,null,'00000000-0000-4000-8000-000000000021','subcontract','','');
 if (select stock from public.cv_materials_v1 where id=m)<>8 then raise exception 'Saída terceirizada falhou';end if;
 begin perform public.cv_material_movement_create_v1(m,'exit',1,null,null,o,'','');raise exception 'ERRO_TESTE';exception when others then if sqlerrm not like 'Atualize o aplicativo%' then raise;end if;end;
 if (select stock from public.cv_materials_v1 where id=m)<>8 then raise exception 'Rollback falhou';end if;
end $$;
reset role;
do $$begin
 if has_function_privilege('anon','public.cv_material_work_create_v2(uuid,uuid,text,numeric,numeric,uuid,uuid,text,text,text)','EXECUTE') then raise exception 'RPC exposta para anon';end if;
 if has_table_privilege('authenticated','public.cv_material_movements_v1','INSERT') then raise exception 'Histórico gravável diretamente';end if;
end $$;
select 'TESTES SQL APROVADOS' as resultado;
