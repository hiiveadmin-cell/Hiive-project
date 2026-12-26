-- Login email <-> partner card. Only the API (service role) can read or write it.
create table if not exists public.partner_accounts (
  partner_id   text primary key references public.site_partners(id) on delete cascade,
  email        text not null unique,
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at   timestamptz not null default now()
);
alter table public.partner_accounts enable row level security;

-- Link existing partners
insert into public.partner_accounts (partner_id, email, auth_user_id)
select s.id, lower(u.email), u.id
from auth.users u
join public.site_partners s on s.id = u.raw_user_meta_data->>'user_id'
where u.raw_user_meta_data->>'role' = 'partner'
on conflict do nothing;

-- Logo limits enforced by Storage itself
update storage.buckets
set file_size_limit = 2097152, allowed_mime_types = array['image/png','image/jpeg']
where id = 'partner-logos';

-- Check: every row must be the right email for the right partner
select * from public.partner_accounts;
grant select, insert, update, delete on table public.partner_accounts to service_role;

grant select, insert, update, delete on table public.partner_accounts to service_role;
