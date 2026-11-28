create table if not exists public.recursos (
  id uuid primary key,
  name text not null,
  size integer not null check (size between 0 and 25000000),
  details jsonb not null check (jsonb_typeof(details) = 'object'),
  object_path text not null unique,
  uploaded_at timestamptz,
  created_at timestamptz not null default now(),
  constraint recursos_object_path_scope check (object_path like id::text || '/%')
);

create index if not exists recursos_uploaded_at_idx on public.recursos (uploaded_at desc, id)
  where uploaded_at is not null;

alter table public.recursos enable row level security;
revoke all on table public.recursos from public, anon, authenticated;
grant select, insert, update, delete on table public.recursos to service_role;
