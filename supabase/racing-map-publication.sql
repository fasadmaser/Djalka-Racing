-- Run once in Supabase SQL Editor as postgres.
-- Only new racing tables are affected; businesses and racing_players are untouched.
begin;
create table if not exists public.racing_map_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.racing_map_admins enable row level security;
revoke all on public.racing_map_admins from public, anon, authenticated;
grant select on public.racing_map_admins to authenticated;
drop policy if exists racing_map_admin_self on public.racing_map_admins;
create policy racing_map_admin_self on public.racing_map_admins for select to authenticated
using (user_id = (select auth.uid()));

create table if not exists public.racing_map_publication (
  id integer primary key check (id = 1),
  version bigint not null default 0 check (version >= 0),
  snapshot jsonb,
  published_at timestamptz,
  constraint racing_map_snapshot_shape check (
    snapshot is null or (
      jsonb_typeof(snapshot) = 'object'
      and snapshot ?& array['shops','buildings','reference','positions']
      and jsonb_typeof(snapshot->'shops') = 'array'
      and jsonb_typeof(snapshot->'buildings') = 'array'
      and jsonb_typeof(snapshot->'reference') = 'object'
      and jsonb_typeof(snapshot->'positions') = 'object'
      and jsonb_array_length(snapshot->'buildings') <= 40
      and jsonb_array_length(snapshot->'shops') <= 2000
      and octet_length(snapshot::text) <= 16000000
    )
  )
);
insert into public.racing_map_publication(id) values (1) on conflict do nothing;
alter table public.racing_map_publication enable row level security;
revoke all on public.racing_map_publication from public, anon, authenticated;
grant select on public.racing_map_publication to anon, authenticated;
grant update(snapshot) on public.racing_map_publication to authenticated;
drop policy if exists racing_map_public_read on public.racing_map_publication;
create policy racing_map_public_read on public.racing_map_publication for select to anon, authenticated using (true);
drop policy if exists racing_map_owner_update on public.racing_map_publication;
create policy racing_map_owner_update on public.racing_map_publication for update to authenticated
using (exists(select 1 from public.racing_map_admins a where a.user_id = (select auth.uid()))
       and (select auth.jwt()->>'is_anonymous') = 'false')
with check (snapshot is not null and exists(select 1 from public.racing_map_admins a where a.user_id = (select auth.uid()))
       and (select auth.jwt()->>'is_anonymous') = 'false');

create or replace function public.racing_map_bump_version() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.version := old.version + 1;
  new.published_at := clock_timestamp();
  return new;
end;
$$;
revoke all on function public.racing_map_bump_version() from public, anon, authenticated;
drop trigger if exists racing_map_bump_version on public.racing_map_publication;
create trigger racing_map_bump_version before update on public.racing_map_publication
for each row execute function public.racing_map_bump_version();
commit;

-- OWNER SETUP (separate query after creating or choosing a permanent email/password
-- user in Authentication > Users). Replace OWNER_UUID with the actual user's UUID.
-- insert into public.racing_map_admins(user_id) values ('OWNER_UUID'::uuid) on conflict do nothing;
-- Never add a random player or share the password. Revoke with DELETE from this table.
