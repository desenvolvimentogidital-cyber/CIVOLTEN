-- Cadastro de empreiteiros, sem vínculo com folha ou financeiro.
begin;
create table public.cv_subcontractors_v1 (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
 name text not null check(length(btrim(name)) between 1 and 160),
 contact text not null default '' check(length(contact)<=160),
 phone text not null default '' check(length(phone)<=40),
 document text not null default '' check(length(document)<=40),
 specialty text not null check(length(btrim(specialty)) between 1 and 180),
 installers integer not null check(installers between 0 and 1000),
 helpers integer not null check(helpers between 0 and 1000),
 unit text not null check(length(btrim(unit)) between 1 and 20),
 unit_rate numeric(11,2) check(unit_rate>0 and unit_rate<=999999999),
 daily_quantity numeric(9,3) check(daily_quantity>0 and daily_quantity<=100000),
 notes text not null default '' check(length(notes)<=1000),
 active boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(installers+helpers>=1)
);
create index cv_subcontractors_owner_idx on public.cv_subcontractors_v1(user_id,id);
alter table public.cv_subcontractors_v1 enable row level security;
revoke all on table public.cv_subcontractors_v1 from public,anon,authenticated;
grant select,insert,update on table public.cv_subcontractors_v1 to authenticated;
create policy cv_subcontractors_read_own on public.cv_subcontractors_v1 for select to authenticated using ((select auth.uid())=user_id);
create policy cv_subcontractors_insert_own on public.cv_subcontractors_v1 for insert to authenticated with check ((select auth.uid())=user_id);
create policy cv_subcontractors_update_own on public.cv_subcontractors_v1 for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
commit;
