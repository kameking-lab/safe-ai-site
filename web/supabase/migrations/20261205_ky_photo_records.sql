begin;
create table public.ky_photo_records (
  id uuid primary key,
  owner text not null,
  area_id text not null,
  area_label text not null,
  work_date date not null,
  work text not null,
  weather jsonb not null,
  items jsonb not null check (jsonb_array_length(items) between 1 and 3),
  participants jsonb not null,
  leader text not null default '',
  goal text not null default '',
  skipped jsonb not null default '[]'::jsonb check (jsonb_array_length(skipped) <= 7),
  photo_path text not null,
  pdf_pages jsonb not null,
  state text not null check (state in ('pending','ready','deleting')),
  inserted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '3 years')
);
create index ky_photo_owner_date on public.ky_photo_records(owner, created_at desc);
create index ky_photo_expiry on public.ky_photo_records(expires_at);
create table public.ky_photo_areas (
  owner text not null, area_id text not null, primary key(owner,area_id)
);
alter table public.ky_photo_records enable row level security;
alter table public.ky_photo_areas enable row level security;
revoke all on public.ky_photo_records, public.ky_photo_areas from public, anon, authenticated;
grant select,insert,update,delete on public.ky_photo_records, public.ky_photo_areas to service_role;
insert into storage.buckets(id,name,public,allowed_mime_types,file_size_limit)
values ('ky-photo','ky-photo',false,array['image/jpeg'],1500000);
create policy ky_photo_service_only on storage.objects as restrictive
  for all to anon, authenticated using (bucket_id <> 'ky-photo')
  with check (bucket_id <> 'ky-photo');
commit;
