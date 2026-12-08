-- AtlasLens v0.5.0. Apply to a NEW dedicated Supabase project as postgres.
begin;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default 'Photographer' check (char_length(btrim(display_name)) between 1 and 60),
 bio text not null default '' check (char_length(bio)<=500),
 created_at timestamptz not null default now()
);
create table public.account_progress (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 photo_count integer not null default 0 check(photo_count>=0),
 competition_xp integer not null default 0 check(competition_xp>=0),
 wins integer not null default 0 check(wins>=0),
 xp integer generated always as (photo_count*20+competition_xp) stored
);
create table public.lenscoin_ledger (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 source_key text not null,
 label text not null,
 amount integer not null check(amount<>0),
 created_at timestamptz not null default now(),
 unique(user_id,source_key)
);
create index lenscoin_ledger_user_time on public.lenscoin_ledger(user_id,created_at desc);
create table public.photos (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 storage_path text not null unique,
 title text not null check(char_length(btrim(title)) between 1 and 100),
 description text not null default '' check(char_length(description)<=1500),
 genre text not null check(genre in ('Animals','Nature','Portraits','Action','Street','Architecture','Macro','Travel','Other')),
 device text not null check(device in ('Phone','DSLR','Mirrorless','Other')),
 edit text not null check(edit in ('Unedited','Light editing','Creative editing')),
 ratio double precision not null check(ratio>0 and ratio<=100),
 created_at timestamptz not null default now()
);
create index photos_recent on public.photos(created_at desc);
create index photos_owner_recent on public.photos(user_id,created_at desc);
create table public.photo_likes (
 user_id uuid not null references public.profiles(id) on delete cascade,
 photo_id uuid not null references public.photos(id) on delete cascade,
 primary key(user_id,photo_id)
);
create table public.photo_saves (
 user_id uuid not null references public.profiles(id) on delete cascade,
 photo_id uuid not null references public.photos(id) on delete cascade,
 primary key(user_id,photo_id)
);
alter table public.profiles enable row level security;
alter table public.account_progress enable row level security;
alter table public.lenscoin_ledger enable row level security;
alter table public.photos enable row level security;
alter table public.photo_likes enable row level security;
alter table public.photo_saves enable row level security;
-- Explicit grants: no direct client writes to progress, wallet, or published photos.
revoke all on public.profiles,public.account_progress,public.lenscoin_ledger,public.photos,public.photo_likes,public.photo_saves from public,anon,authenticated;
grant select on public.profiles,public.photos,public.account_progress,public.lenscoin_ledger,public.photo_likes,public.photo_saves to authenticated;
grant update(display_name,bio) on public.profiles to authenticated;
grant insert,delete on public.photo_likes,public.photo_saves to authenticated;
create policy profiles_read on public.profiles for select to authenticated using(true);
create policy profiles_edit on public.profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy progress_read on public.account_progress for select to authenticated using(user_id=(select auth.uid()));
create policy ledger_read on public.lenscoin_ledger for select to authenticated using(user_id=(select auth.uid()));
create policy photos_read on public.photos for select to authenticated using(true);
create policy likes_read on public.photo_likes for select to authenticated using(user_id=(select auth.uid()));
create policy likes_insert on public.photo_likes for insert to authenticated with check(user_id=(select auth.uid()));
create policy likes_delete on public.photo_likes for delete to authenticated using(user_id=(select auth.uid()));
create policy saves_read on public.photo_saves for select to authenticated using(user_id=(select auth.uid()));
create policy saves_insert on public.photo_saves for insert to authenticated with check(user_id=(select auth.uid()));
create policy saves_delete on public.photo_saves for delete to authenticated using(user_id=(select auth.uid()));
-- Private media: signed URLs are available only to signed-in users for published photos.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('photographs','photographs',false,15728640,array['image/jpeg'])
on conflict(id) do nothing;
create policy atlas_photo_upload on storage.objects for insert to authenticated
 with check(bucket_id='photographs' and (storage.foldername(name))[1]=(select auth.uid())::text
 and array_length(storage.foldername(name),1)=1 and lower(storage.extension(name))='jpg');
create policy atlas_photo_read on storage.objects for select to authenticated
 using(bucket_id='photographs' and ((storage.foldername(name))[1]=(select auth.uid())::text
 or exists(select 1 from public.photos p where p.storage_path=name)));
create policy atlas_photo_orphan_delete on storage.objects for delete to authenticated
 using(bucket_id='photographs' and (storage.foldername(name))[1]=(select auth.uid())::text
 and not exists(select 1 from public.photos p where p.storage_path=name));
-- A server-owned ledger, one unique credit per rank and user.
create function public.atlas_grant_ranks(p_user uuid,p_xp integer) returns void
 language sql security definer set search_path='' as $$
 insert into public.lenscoin_ledger(user_id,source_key,label,amount)
 select p_user,'rank:'||r.rank,
 case when r.rank=0 then 'Welcome reward' else r.name||' rank reward' end,r.coins
 from (values (0,'Explorer',0,100),(1,'Observer',200,50),(2,'Creator',500,100),
 (3,'Artisan',1200,200),(4,'Visionary',2500,350),(5,'Virtuoso',5000,500),
 (6,'Master',10000,750),(7,'Luminary',20000,1000),(8,'Icon',40000,2000),(9,'Legend',75000,5000))
 as r(rank,name,xp,coins) where p_xp>=r.xp
 on conflict(user_id,source_key) do nothing;
 $$;
revoke all on function public.atlas_grant_ranks(uuid,integer) from public,anon,authenticated;
create function public.atlas_new_user() returns trigger
 language plpgsql security definer set search_path='' as $$
 begin
 insert into public.profiles(id) values(new.id) on conflict do nothing;
 insert into public.account_progress(user_id) values(new.id) on conflict do nothing;
 perform public.atlas_grant_ranks(new.id,0);
 return new;
 end;
 $$;
revoke all on function public.atlas_new_user() from public,anon,authenticated;
create trigger atlas_auth_signup after insert on auth.users for each row execute function public.atlas_new_user();
-- Backfill if project has test accounts created before migration.
insert into public.profiles(id) select id from auth.users on conflict do nothing;
insert into public.account_progress(user_id) select id from public.profiles on conflict do nothing;
select public.atlas_grant_ranks(user_id,xp) from public.account_progress;
-- Publish atomically: verify the caller owns the object path, prevent duplicate path credit,
-- lock progress to serialise awards and impose an initial 20-publications/day limit.
create function public.atlas_publish_photo(p_path text,p_title text,p_description text,p_genre text,p_device text,p_edit text,p_ratio double precision)
 returns uuid language plpgsql security definer set search_path='' as $$
 declare u uuid:=auth.uid(); new_id uuid; current_xp integer;
 begin
 if u is null then raise exception 'Sign in required'; end if;
 if p_path is null or split_part(p_path,'/',1)<>u::text or array_length(string_to_array(p_path,'/'),1)<>2 then raise exception 'Invalid photo path'; end if;
 perform 1 from public.account_progress where user_id=u for update;
 if not found then raise exception 'Account not initialized'; end if;
 select id into new_id from public.photos where storage_path=p_path and user_id=u;
 if new_id is not null then return new_id; end if;
 if not exists(select 1 from storage.objects where bucket_id='photographs' and name=p_path) then raise exception 'Photo upload missing'; end if;
 if (select count(*) from public.photos where user_id=u and created_at>=now()-interval '24 hours')>=20 then raise exception 'Daily photo limit reached'; end if;
 insert into public.photos(user_id,storage_path,title,description,genre,device,edit,ratio)
 values(u,p_path,btrim(p_title),coalesce(p_description,''),p_genre,p_device,p_edit,p_ratio)
 returning id into new_id;
 update public.account_progress set photo_count=photo_count+1 where user_id=u returning xp into current_xp;
 perform public.atlas_grant_ranks(u,current_xp);
 return new_id;
 end;
 $$;
revoke all on function public.atlas_publish_photo(text,text,text,text,text,text,double precision) from public,anon,authenticated;
grant execute on function public.atlas_publish_photo(text,text,text,text,text,text,double precision) to authenticated;
-- Safe public-facing feed metadata without exposing other users' private progress or like rows.
create function public.atlas_feed(p_limit integer default 100,p_offset integer default 0)
 returns table(id uuid,user_id uuid,storage_path text,title text,description text,genre text,device text,edit text,ratio double precision,author text,author_xp integer,likes bigint,created_at timestamptz)
 language sql stable security definer set search_path='' as $$
 select p.id,p.user_id,p.storage_path,p.title,p.description,p.genre,p.device,p.edit,p.ratio,
 pr.display_name,ap.xp,(select count(*) from public.photo_likes l where l.photo_id=p.id),p.created_at
 from public.photos p join public.profiles pr on pr.id=p.user_id join public.account_progress ap on ap.user_id=p.user_id
 where auth.uid() is not null
 order by p.created_at desc,p.id desc limit greatest(1,least(coalesce(p_limit,100),100)) offset greatest(0,coalesce(p_offset,0));
 $$;
revoke all on function public.atlas_feed(integer,integer) from public,anon,authenticated;
grant execute on function public.atlas_feed(integer,integer) to authenticated;
commit;
