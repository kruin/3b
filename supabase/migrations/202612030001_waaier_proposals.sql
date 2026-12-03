-- U offers a selected copy; reviewers get no access to the user's other tables.
-- Reviewer membership is assigned by the project administrator, never by the app.
begin;
create table if not exists public.waaier_proposal_reviewers (
 user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.waaier_proposals (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 client_id uuid not null,
 sender_label text not null check(char_length(sender_label) between 1 and 120),
 topic text not null check(topic in ('patroon','vrij-spel','bochtjes','overig')),
 title text not null check(char_length(title) between 1 and 160),
 description text not null check(char_length(description) between 1 and 6000),
 snapshot jsonb not null check(jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<=1048576),
 app_version text not null check(char_length(app_version)<=40),
 created_at timestamptz not null default now(),
 unique(owner_id,client_id)
);
create table if not exists public.waaier_proposal_reviews (
 proposal_id uuid primary key references public.waaier_proposals(id) on delete cascade,
 revision bigint not null check(revision>0),
 status text not null check(status in ('bezien','bespreken','afgesloten')),
 note text not null check(char_length(note)<=2000),
 reviewer_id uuid not null references auth.users(id),
 updated_at timestamptz not null default now()
);
create table if not exists public.waaier_proposal_review_history (
 proposal_id uuid not null references public.waaier_proposals(id) on delete cascade,
 revision bigint not null,
 status text not null,
 note text not null,
 reviewer_id uuid not null,
 updated_at timestamptz not null,
 archived_at timestamptz not null default now(),
 primary key(proposal_id,revision)
);
create index if not exists waaier_proposals_owner on public.waaier_proposals(owner_id,created_at desc);
alter table public.waaier_proposal_reviewers enable row level security;
alter table public.waaier_proposals enable row level security;
alter table public.waaier_proposal_reviews enable row level security;
alter table public.waaier_proposal_review_history enable row level security;
revoke all on public.waaier_proposal_reviewers,public.waaier_proposals,public.waaier_proposal_reviews,public.waaier_proposal_review_history from public,anon,authenticated;
create or replace function public.is_waaier_proposal_reviewer() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.waaier_proposal_reviewers where user_id=(select auth.uid()))
$$;
revoke all on function public.is_waaier_proposal_reviewer() from public,anon;
grant execute on function public.is_waaier_proposal_reviewer() to authenticated;
grant select on public.waaier_proposals,public.waaier_proposal_reviews,public.waaier_proposal_review_history to authenticated;
drop policy if exists proposal_read on public.waaier_proposals;
create policy proposal_read on public.waaier_proposals for select to authenticated
 using(owner_id=(select auth.uid()) or (select public.is_waaier_proposal_reviewer()));
drop policy if exists proposal_review_read on public.waaier_proposal_reviews;
create policy proposal_review_read on public.waaier_proposal_reviews for select to authenticated
 using((select public.is_waaier_proposal_reviewer()));
drop policy if exists proposal_history_read on public.waaier_proposal_review_history;
create policy proposal_history_read on public.waaier_proposal_review_history for select to authenticated
 using((select public.is_waaier_proposal_reviewer()));
create or replace function public.submit_waaier_proposal(p_client_id uuid,p_sender_label text,p_topic text,p_title text,p_description text,p_snapshot jsonb,p_app_version text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); doc public.waaier_proposals%rowtype;
begin
 if who is null then raise exception 'Aanmelden vereist' using errcode='42501'; end if;
 if p_client_id is null or p_sender_label is null or char_length(trim(p_sender_label)) not between 1 and 120
 or p_topic is null or p_topic not in ('patroon','vrij-spel','bochtjes','overig')
 or p_title is null or char_length(trim(p_title)) not between 1 and 160
 or p_description is null or char_length(trim(p_description)) not between 1 and 6000
 or p_app_version is null or char_length(p_app_version)>40
 or p_snapshot is null or jsonb_typeof(p_snapshot) is distinct from 'object'
 or p_snapshot->>'format' is distinct from '3B-voorstel-tafel' or p_snapshot->>'version' is distinct from '1'
 or p_snapshot->>'tableSize' is null or p_snapshot->>'tableSize' not in ('klein','groot')
 or jsonb_typeof(p_snapshot->'route') is distinct from 'object'
 or jsonb_typeof(p_snapshot->'geometry') is distinct from 'object'
 or octet_length(p_snapshot::text)>1048576 then
 raise exception 'Ongeldig voorstel; niets aangeboden' using errcode='22023'; end if;
 insert into public.waaier_proposals(owner_id,client_id,sender_label,topic,title,description,snapshot,app_version)
 values(who,p_client_id,trim(p_sender_label),p_topic,trim(p_title),trim(p_description),p_snapshot,p_app_version)
 on conflict(owner_id,client_id) do nothing returning * into doc;
 if doc.id is null then
  select * into doc from public.waaier_proposals where owner_id=who and client_id=p_client_id;
  if doc.sender_label is distinct from trim(p_sender_label) or doc.topic is distinct from p_topic or doc.title is distinct from trim(p_title)
  or doc.description is distinct from trim(p_description) or doc.snapshot is distinct from p_snapshot or doc.app_version is distinct from p_app_version then
   raise exception 'Dit inzendnummer hoort al bij een ander voorstel; bestaand voorstel behouden' using errcode='40001';
  end if;
 end if;
 return jsonb_build_object('id',doc.id,'created_at',doc.created_at);
end; $$;
create or replace function public.waaier_proposal_inbox() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if not public.is_waaier_proposal_reviewer() then raise exception 'Geen toegang tot U+' using errcode='42501'; end if;
 return coalesce((select jsonb_agg(x order by x.created_at desc) from (
  select p.id,p.owner_id,p.sender_label,p.topic,p.title,p.created_at,p.snapshot->>'tableName' as table_name,p.snapshot->>'tableSize' as table_size,p.snapshot->>'track' as track,
   coalesce(r.status,'nieuw') as status,coalesce(r.revision,0) as revision
  from public.waaier_proposals p left join public.waaier_proposal_reviews r on r.proposal_id=p.id
 ) x),'[]'::jsonb);
end; $$;
create or replace function public.read_waaier_proposal(p_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if not public.is_waaier_proposal_reviewer() then raise exception 'Geen toegang tot U+' using errcode='42501'; end if;
 select to_jsonb(p)||jsonb_build_object('status',coalesce(r.status,'nieuw'),'revision',coalesce(r.revision,0),'review_note',coalesce(r.note,'')) into result
 from public.waaier_proposals p left join public.waaier_proposal_reviews r on r.proposal_id=p.id where p.id=p_id;
 if result is null then raise exception 'Voorstel niet beschikbaar' using errcode='22023'; end if;
 return result;
end; $$;
create or replace function public.review_waaier_proposal(p_id uuid,p_expected_revision bigint,p_status text,p_note text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare prior public.waaier_proposal_reviews%rowtype; next_revision bigint;
begin
 if not public.is_waaier_proposal_reviewer() then raise exception 'Geen toegang tot U+' using errcode='42501'; end if;
 if p_status is null or p_status not in ('bezien','bespreken','afgesloten') or p_note is null or char_length(p_note)>2000 or p_expected_revision is null then
 raise exception 'Ongeldige beoordeling' using errcode='22023'; end if;
 perform 1 from public.waaier_proposals where id=p_id for update;
 if not found then raise exception 'Voorstel niet beschikbaar' using errcode='22023'; end if;
 select * into prior from public.waaier_proposal_reviews where proposal_id=p_id;
 if coalesce(prior.revision,0)<>p_expected_revision then raise exception 'Nieuwere beoordeling; niets overschreven' using errcode='40001'; end if;
 if prior.revision is not null then
  insert into public.waaier_proposal_review_history(proposal_id,revision,status,note,reviewer_id,updated_at)
  values(prior.proposal_id,prior.revision,prior.status,prior.note,prior.reviewer_id,prior.updated_at);
 end if;
 next_revision:=p_expected_revision+1;
 insert into public.waaier_proposal_reviews(proposal_id,revision,status,note,reviewer_id)
 values(p_id,next_revision,p_status,p_note,auth.uid())
 on conflict(proposal_id) do update set revision=excluded.revision,status=excluded.status,note=excluded.note,reviewer_id=excluded.reviewer_id,updated_at=now();
 return jsonb_build_object('id',p_id,'revision',next_revision,'status',p_status);
end; $$;
revoke all on function public.submit_waaier_proposal(uuid,text,text,text,text,jsonb,text),public.waaier_proposal_inbox(),public.read_waaier_proposal(uuid),public.review_waaier_proposal(uuid,bigint,text,text) from public,anon;
grant execute on function public.submit_waaier_proposal(uuid,text,text,text,text,jsonb,text),public.waaier_proposal_inbox(),public.read_waaier_proposal(uuid),public.review_waaier_proposal(uuid,bigint,text,text) to authenticated;
commit;
