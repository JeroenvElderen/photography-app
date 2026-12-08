-- Run after 202612080001_atlaslens_accounts.sql.
begin;
alter table public.photos add column metadata jsonb not null default '{}'::jsonb;
alter table public.photos drop constraint if exists photos_edit_check;
alter table public.photos add constraint photos_edit_check check(edit in ('Unedited','Light editing','Creative editing','Unknown'));
-- The metadata column is read-only to ordinary clients, just like published photos.
create function public.atlas_publish_photo_metadata(
 p_path text,p_title text,p_description text,p_genre text,p_device text,p_edit text,
 p_ratio double precision,p_metadata jsonb
) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); photo_id uuid; safe_metadata jsonb;
begin
 if u is null then raise exception 'Sign in required'; end if;
 if p_metadata is null then p_metadata:='{}'::jsonb; end if;
 if jsonb_typeof(p_metadata)<>'object' or octet_length(p_metadata::text)>8192 then raise exception 'Invalid photo metadata'; end if;
 select coalesce(jsonb_object_agg(k,left(regexp_replace(v #>> '{}','[[:cntrl:]]','','g'),160)),'{}'::jsonb)
 into safe_metadata from jsonb_each(p_metadata) as j(k,v)
 where k in ('cameraMake','cameraModel','lensModel','shutter','aperture','iso','focalLength','focalLength35mm',
 'exposureCompensation','exposureMode','meteringMode','whiteBalance','flash','software','editingSoftware','dimensions','colorSpace')
 and jsonb_typeof(v)='string';
 photo_id:=public.atlas_publish_photo(p_path,p_title,p_description,p_genre,p_device,p_edit,p_ratio);
 update public.photos set metadata=safe_metadata where id=photo_id and user_id=u;
 return photo_id;
end;
$$;
revoke all on function public.atlas_publish_photo_metadata(text,text,text,text,text,text,double precision,jsonb) from public,anon,authenticated;
grant execute on function public.atlas_publish_photo_metadata(text,text,text,text,text,text,double precision,jsonb) to authenticated;
commit;
