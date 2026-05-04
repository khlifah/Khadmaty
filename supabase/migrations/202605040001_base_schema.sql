create extension if not exists "pgcrypto";

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text,
  role text not null check (role in ('admin', 'customer', 'provider')),
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.admins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  admin_level text not null default 'admin' check (admin_level in ('super_admin', 'admin', 'moderator')),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  address text,
  location_lat double precision,
  location_lng double precision,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.providers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  profession text not null,
  bio text,
  phone text,
  address text,
  experience_years integer check (experience_years is null or experience_years >= 0),
  verification_status text not null default 'pending' check (verification_status in ('pending', 'approved', 'rejected')),
  rating_avg numeric(3,2) not null default 0 check (rating_avg >= 0 and rating_avg <= 5),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  title text not null,
  description text,
  price numeric(10,2) not null check (price >= 0),
  category text not null,
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  provider_id uuid not null references public.providers(id) on delete restrict,
  service_id uuid not null references public.services(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'completed', 'cancelled')),
  requested_date timestamptz,
  address text,
  notes text,
  total_price numeric(10,2) check (total_price is null or total_price >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  provider_id uuid not null references public.providers(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.provider_verifications (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  admin_id uuid references public.admins(id) on delete set null,
  status text not null check (status in ('pending', 'approved', 'rejected')),
  notes text,
  document_url text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_user_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open', 'resolved')),
  admin_id uuid references public.admins(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  resolved_at timestamptz
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.admins(id) on delete set null,
  action_type text not null,
  target_table text not null,
  target_id uuid,
  description text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    join public.admins a
      on a.user_id = p.id
    where p.id = auth.uid()
      and p.role = 'admin'
      and p.is_active = true
  );
$$;

grant execute on function public.is_admin() to authenticated;

create index if not exists profiles_role_idx on public.profiles(role);
create index if not exists providers_user_id_idx on public.providers(user_id);
create index if not exists providers_verification_status_idx on public.providers(verification_status);
create index if not exists services_provider_id_idx on public.services(provider_id);
create index if not exists services_category_idx on public.services(category);
create index if not exists services_is_active_idx on public.services(is_active);
create index if not exists orders_customer_id_idx on public.orders(customer_id);
create index if not exists orders_provider_id_idx on public.orders(provider_id);
create index if not exists orders_service_id_idx on public.orders(service_id);
create index if not exists orders_status_idx on public.orders(status);
create index if not exists reports_status_idx on public.reports(status);
create index if not exists provider_verifications_provider_id_idx on public.provider_verifications(provider_id);

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
before update on public.profiles
for each row
execute function public.touch_updated_at();

drop trigger if exists customers_touch_updated_at on public.customers;
create trigger customers_touch_updated_at
before update on public.customers
for each row
execute function public.touch_updated_at();

drop trigger if exists providers_touch_updated_at on public.providers;
create trigger providers_touch_updated_at
before update on public.providers
for each row
execute function public.touch_updated_at();

drop trigger if exists services_touch_updated_at on public.services;
create trigger services_touch_updated_at
before update on public.services
for each row
execute function public.touch_updated_at();

drop trigger if exists orders_touch_updated_at on public.orders;
create trigger orders_touch_updated_at
before update on public.orders
for each row
execute function public.touch_updated_at();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  normalized_role text;
  derived_full_name text;
  derived_profession text;
begin
  requested_role := lower(coalesce(new.raw_user_meta_data ->> 'role', 'customer'));
  normalized_role := case
    when requested_role in ('customer', 'provider') then requested_role
    else 'customer'
  end;

  derived_full_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if derived_full_name is null then
    derived_full_name := split_part(coalesce(new.email, 'user'), '@', 1);
  end if;

  insert into public.profiles (
    id,
    full_name,
    email,
    phone,
    role,
    avatar_url,
    is_active
  )
  values (
    new.id,
    derived_full_name,
    coalesce(new.email, ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), ''),
    normalized_role,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'avatar_url', '')), ''),
    true
  )
  on conflict (id) do nothing;

  if normalized_role = 'customer' then
    insert into public.customers (user_id)
    values (new.id)
    on conflict (user_id) do nothing;
  elsif normalized_role = 'provider' then
    derived_profession := nullif(trim(coalesce(new.raw_user_meta_data ->> 'profession', '')), '');
    insert into public.providers (
      user_id,
      profession,
      phone,
      verification_status
    )
    values (
      new.id,
      coalesce(derived_profession, 'General'),
      nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), ''),
      'pending'
    )
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

create or replace function public.sync_auth_user_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set email = coalesce(new.email, email)
  where id = new.id;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_auth_user();

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
after update of email on auth.users
for each row
execute function public.sync_auth_user_email();

create or replace function public.sync_order_service_data()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  service_provider_id uuid;
  service_price numeric(10,2);
begin
  select s.provider_id, s.price
    into service_provider_id, service_price
  from public.services s
  where s.id = new.service_id;

  if service_provider_id is null then
    raise exception 'Selected service does not exist.';
  end if;

  if new.provider_id is distinct from service_provider_id then
    raise exception 'Order provider_id must match the selected service provider.';
  end if;

  if new.total_price is null then
    new.total_price := service_price;
  end if;

  return new;
end;
$$;

drop trigger if exists orders_sync_service_data on public.orders;
create trigger orders_sync_service_data
before insert or update on public.orders
for each row
execute function public.sync_order_service_data();
