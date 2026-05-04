alter table public.providers
add column if not exists phone text;

alter table public.providers
add column if not exists address text;

update public.providers p
set phone = pr.phone
from public.profiles pr
where pr.id = p.user_id
  and p.phone is null
  and pr.phone is not null;
