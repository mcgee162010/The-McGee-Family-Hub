-- ============================================================================
-- McGee Family Hub — Supabase schema
-- Run once in Supabase → SQL Editor → New query → paste → Run.
-- One table holds every record (events, meals, chores…) as JSON, scoped to a
-- family. Row-level security means only signed-in family members can read or
-- write their family's rows. Realtime pushes changes to every open device.
-- ============================================================================

create table if not exists public.hub_families (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.hub_members (
  family_id  uuid not null references public.hub_families(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       text not null default 'parent',
  created_at timestamptz not null default now(),
  primary key (family_id, user_id)
);

create table if not exists public.hub_invites (
  code       text primary key,
  family_id  uuid not null references public.hub_families(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  expires_at timestamptz not null default now() + interval '7 days',
  used_by    uuid references auth.users(id)
);

create table if not exists public.hub_records (
  family_id  uuid   not null references public.hub_families(id) on delete cascade,
  id         text   not null,
  kind       text   not null,
  data       jsonb  not null default '{}'::jsonb,
  deleted    boolean not null default false,
  updated_at bigint not null,            -- client ms timestamp; last write wins
  primary key (family_id, id)
);
create index if not exists hub_records_sync on public.hub_records (family_id, updated_at);

alter table public.hub_families enable row level security;
alter table public.hub_members  enable row level security;
alter table public.hub_invites  enable row level security;
alter table public.hub_records  enable row level security;

-- Helper: is the current user in this family?
create or replace function public.hub_is_member(fam uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from hub_members where family_id = fam and user_id = auth.uid());
$$;

drop policy if exists "family reads family" on public.hub_families;
create policy "family reads family" on public.hub_families for select using (public.hub_is_member(id));

drop policy if exists "members read members" on public.hub_members;
create policy "members read members" on public.hub_members for select using (public.hub_is_member(family_id));

drop policy if exists "records select" on public.hub_records;
drop policy if exists "records insert" on public.hub_records;
drop policy if exists "records update" on public.hub_records;
create policy "records select" on public.hub_records for select using (public.hub_is_member(family_id));
create policy "records insert" on public.hub_records for insert with check (public.hub_is_member(family_id));
create policy "records update" on public.hub_records for update using (public.hub_is_member(family_id)) with check (public.hub_is_member(family_id));
-- No delete policy: the app soft-deletes (deleted = true) so other devices learn about it.

-- Last-write-wins guard: ignore an update older than what's stored.
create or replace function public.hub_lww() returns trigger language plpgsql as $$
begin
  if new.updated_at < old.updated_at then return old; end if;
  return new;
end $$;
drop trigger if exists hub_records_lww on public.hub_records;
create trigger hub_records_lww before update on public.hub_records for each row execute function public.hub_lww();

-- RPCs used by the app ---------------------------------------------------------
create or replace function public.hub_my_family() returns uuid
language sql stable security definer set search_path = public as $$
  select family_id from hub_members where user_id = auth.uid() order by created_at limit 1;
$$;

create or replace function public.hub_create_family(fam_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare fid uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select family_id into fid from hub_members where user_id = auth.uid() limit 1;
  if fid is not null then return fid; end if;
  insert into hub_families(name) values (coalesce(nullif(fam_name, ''), 'Our family')) returning id into fid;
  insert into hub_members(family_id, user_id, role) values (fid, auth.uid(), 'owner');
  return fid;
end $$;

create or replace function public.hub_invite_code() returns text
language plpgsql security definer set search_path = public as $$
declare fid uuid; c text;
begin
  select family_id into fid from hub_members where user_id = auth.uid() limit 1;
  if fid is null then raise exception 'Not in a family'; end if;
  c := upper(substr(md5(random()::text), 1, 3) || '-' || substr(md5(random()::text), 1, 3));
  insert into hub_invites(code, family_id, created_by) values (c, fid, auth.uid());
  return c;
end $$;

create or replace function public.hub_join_family(code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv hub_invites;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into inv from hub_invites where hub_invites.code = upper(trim(hub_join_family.code));
  if inv is null then raise exception 'That code doesn''t exist'; end if;
  if inv.used_by is not null then raise exception 'That code was already used'; end if;
  if inv.expires_at < now() then raise exception 'That code expired. Ask for a new one.'; end if;
  insert into hub_members(family_id, user_id) values (inv.family_id, auth.uid()) on conflict do nothing;
  update hub_invites set used_by = auth.uid() where hub_invites.code = inv.code;
  return inv.family_id;
end $$;

grant execute on function public.hub_my_family, public.hub_create_family, public.hub_invite_code, public.hub_join_family to authenticated;

-- Table access for signed-in users (row-level security above still limits them to their own family)
grant usage on schema public to authenticated;
grant select on public.hub_families, public.hub_members to authenticated;
grant select, insert, update on public.hub_records to authenticated;
revoke all on public.hub_families, public.hub_members, public.hub_invites, public.hub_records from anon;

-- Mac admin tools (Share Levi's Calendar) use the secret key, which runs as service_role
grant usage on schema public to service_role;
grant select on public.hub_families to service_role;
grant select, insert, update on public.hub_records to service_role;

-- Realtime: stream record changes to open devices
do $$ begin
  alter publication supabase_realtime add table public.hub_records;
exception when duplicate_object then null; end $$;

-- Family photos: private bucket filled by the Mac photo sync; only signed-in family members can view
insert into storage.buckets (id, name, public) values ('hub-photos', 'hub-photos', false) on conflict (id) do nothing;
drop policy if exists "family views hub photos" on storage.objects;
create policy "family views hub photos" on storage.objects for select to authenticated
  using (bucket_id = 'hub-photos' and public.hub_my_family() is not null);
