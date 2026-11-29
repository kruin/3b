-- De Waaier: personal JSON documents. Independent of Kruin's source database.
-- Run once in the project's SQL Editor. No email addresses or secret API keys here.
begin;

create table if not exists public.waaier_tables (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  revision bigint not null check (revision > 0),
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  check (octet_length(payload::text) <= 5242880)
);
create index if not exists waaier_tables_owner on public.waaier_tables(owner_id);

create table if not exists public.waaier_table_versions (
  table_id uuid not null references public.waaier_tables(id) on delete cascade,
  revision bigint not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  payload jsonb not null,
  saved_at timestamptz not null default now(),
  primary key (table_id, revision)
);
create index if not exists waaier_versions_owner on public.waaier_table_versions(owner_id);

alter table public.waaier_tables enable row level security;
alter table public.waaier_table_versions enable row level security;
revoke all on public.waaier_tables, public.waaier_table_versions from public, anon, authenticated;
grant usage on schema public to authenticated;
grant select on public.waaier_tables, public.waaier_table_versions to authenticated;
drop policy if exists waaier_read_own on public.waaier_tables;
create policy waaier_read_own on public.waaier_tables for select to authenticated
  using (owner_id = (select auth.uid()));
drop policy if exists waaier_read_own_versions on public.waaier_table_versions;
create policy waaier_read_own_versions on public.waaier_table_versions for select to authenticated
  using (owner_id = (select auth.uid()));

-- Only this atomic operation may write. RLS alone would not enforce revision matching.
create or replace function public.save_waaier_table(
  p_id uuid, p_expected_revision bigint, p_payload jsonb
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  who uuid := auth.uid();
  doc public.waaier_tables%rowtype;
  label text;
begin
  if who is null then raise exception 'Aanmelden vereist' using errcode='42501'; end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object'
     or p_payload->>'format' is distinct from '3B-tafel'
     or p_payload->>'version' is distinct from '1'
     or jsonb_typeof(p_payload->'state') is distinct from 'object'
     or jsonb_typeof(p_payload->'basis') is distinct from 'object'
     or p_payload#>>'{integrity,algorithm}' is distinct from 'SHA-256'
     or coalesce(p_payload#>>'{integrity,payloadHash}', '') !~ '^[0-9a-f]{64}$'
     or octet_length(p_payload::text) > 5242880 then
    raise exception 'Ongeldig tafelbestand' using errcode='22023';
  end if;
  label := trim(coalesce(p_payload->>'tableName',''));
  if char_length(label) not between 1 and 120 then
    raise exception 'Geef de tafel een naam (maximaal 120 tekens)' using errcode='22023';
  end if;
  if p_id is null then
    if p_expected_revision is distinct from 0 then
      raise exception 'Nieuwe tafel vereist revisie 0' using errcode='22023';
    end if;
    insert into public.waaier_tables(owner_id,name,revision,payload)
      values(who,label,1,p_payload) returning * into doc;
  else
    select * into doc from public.waaier_tables
      where id=p_id and owner_id=who for update;
    if not found then raise exception 'Tafel niet beschikbaar' using errcode='42501'; end if;
    if doc.revision is distinct from p_expected_revision then
      raise exception 'Nieuwere online versie; niets overschreven' using errcode='40001';
    end if;
    update public.waaier_tables set name=label,revision=doc.revision+1,
      payload=p_payload,updated_at=now() where id=doc.id and owner_id=who
      returning * into doc;
  end if;
  insert into public.waaier_table_versions(table_id,revision,owner_id,name,payload)
    values(doc.id,doc.revision,who,doc.name,doc.payload);
  return jsonb_build_object('id',doc.id,'revision',doc.revision,'name',doc.name,'updated_at',doc.updated_at);
end;
$$;
revoke all on function public.save_waaier_table(uuid,bigint,jsonb) from public, anon;
grant execute on function public.save_waaier_table(uuid,bigint,jsonb) to authenticated;
comment on table public.waaier_tables is 'De Waaier personal JSON v1; owner-only; writes via save_waaier_table with expected revision.';
commit;
