begin;
create unique index cv_budget_owner_id_cash_idx on public.cv_budget_drafts_v1(user_id,id);
create unique index cv_financial_owner_id_cash_idx on public.cv_financial_entries_v1(user_id,id);
create table public.cv_project_cash_links_v1 (
 ledger_id uuid primary key,
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 budget_id uuid not null,
 created_at timestamptz not null default now(),
 foreign key(user_id,budget_id) references public.cv_budget_drafts_v1(user_id,id) on delete cascade,
 foreign key(user_id,ledger_id) references public.cv_financial_entries_v1(user_id,id) on delete cascade
);
create index cv_project_cash_owner_budget_idx on public.cv_project_cash_links_v1(user_id,budget_id);
alter table public.cv_project_cash_links_v1 enable row level security;
revoke all on public.cv_project_cash_links_v1 from public,anon,authenticated;
grant select,insert,delete on public.cv_project_cash_links_v1 to authenticated;
create policy cv_project_cash_read on public.cv_project_cash_links_v1 for select to authenticated using ((select auth.uid())=user_id);
create policy cv_project_cash_insert on public.cv_project_cash_links_v1 for insert to authenticated with check ((select auth.uid())=user_id and exists(select 1 from public.cv_budget_drafts_v1 b where b.id=budget_id and b.user_id=auth.uid() and b.demo=false and b.pricing->>'mode'='subcontract') and exists(select 1 from public.cv_financial_entries_v1 l where l.id=ledger_id and l.user_id=auth.uid() and l.reference not like 'SUBMED:%' and l.reference not like 'MED:%'));
create policy cv_project_cash_delete on public.cv_project_cash_links_v1 for delete to authenticated using ((select auth.uid())=user_id);
commit;