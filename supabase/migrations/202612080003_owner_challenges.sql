-- AtlasLens owner permissions and persistent challenge drafts.
-- Apply after the accounts and photo metadata migrations.
begin;

create table public.account_roles (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 role text not null check(role in ('owner')),
 granted_at timestamptz not null default now()
);
alter table public.account_roles enable row level security;
revoke all on public.account_roles from public,anon,authenticated;
grant select on public.account_roles to authenticated;
create policy own_role_read on public.account_roles for select to authenticated
 using(user_id=(select auth.uid()));

create table public.challenge_drafts (
 id uuid primary key default gen_random_uuid(),
 host_id uuid not null references public.profiles(id) on delete cascade,
 title text not null check(char_length(btrim(title)) between 1 and 80),
 description text not null check(char_length(btrim(description)) between 1 and 1000),
 visibility text not null check(visibility in ('Private','Public')),
 kind text not null check(kind in ('Standard','Flash')),
 created_at timestamptz not null default now()
);
create index challenge_drafts_host_recent on public.challenge_drafts(host_id,created_at desc);
alter table public.challenge_drafts enable row level security;
revoke all on public.challenge_drafts from public,anon,authenticated;
grant select on public.challenge_drafts to authenticated;
create policy own_challenge_drafts_read on public.challenge_drafts for select to authenticated
 using(host_id=(select auth.uid()));

create function public.atlas_create_challenge_draft(
 p_title text,p_description text,p_visibility text,p_kind text
) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); is_owner boolean; account_xp integer; draft_id uuid;
begin
 if u is null then raise exception 'Sign in required'; end if;
 if not exists(select 1 from auth.users where id=u and email_confirmed_at is not null) then
  raise exception 'Confirm your account email first';
 end if;
 if p_visibility is null or p_visibility not in ('Private','Public') or p_kind is null or p_kind not in ('Standard','Flash') then
  raise exception 'Invalid challenge settings';
 end if;
 select xp into account_xp from public.account_progress where user_id=u;
 if not found then raise exception 'Account not initialized'; end if;
 select exists(select 1 from public.account_roles where user_id=u and role='owner') into is_owner;
 if not is_owner and account_xp < (case when p_visibility='Public' then 2500 else 1200 end) then
  raise exception 'Your account has not unlocked this challenge creation permission';
 end if;
 insert into public.challenge_drafts(host_id,title,description,visibility,kind)
 values(u,btrim(p_title),btrim(p_description),p_visibility,p_kind) returning id into draft_id;
 return draft_id;
end;
$$;
revoke all on function public.atlas_create_challenge_draft(text,text,text,text) from public,anon,authenticated;
grant execute on function public.atlas_create_challenge_draft(text,text,text,text) to authenticated;
-- Assign the owner manually as postgres in SQL Editor after verifying the account.
-- Do not put an owner email or a service-role key in the mobile client.
commit;
