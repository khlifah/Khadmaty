alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.customers enable row level security;
alter table public.providers enable row level security;
alter table public.services enable row level security;
alter table public.orders enable row level security;
alter table public.reviews enable row level security;
alter table public.provider_verifications enable row level security;
alter table public.reports enable row level security;
alter table public.audit_logs enable row level security;

create or replace function public.guard_profile_write()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if public.is_admin() then
    return new;
  end if;

  if old.id <> auth.uid() then
    raise exception 'You can only update your own profile.';
  end if;

  if new.id is distinct from old.id
     or new.email is distinct from old.email
     or new.role is distinct from old.role
     or new.is_active is distinct from old.is_active then
    raise exception 'Restricted profile fields cannot be changed from the client.';
  end if;

  return new;
end;
$$;

create or replace function public.guard_customer_write()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if old.user_id <> auth.uid() then
    raise exception 'You can only update your own customer profile.';
  end if;

  if new.id is distinct from old.id or new.user_id is distinct from old.user_id then
    raise exception 'Restricted customer fields cannot be changed from the client.';
  end if;

  return new;
end;
$$;

create or replace function public.guard_provider_write()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if old.user_id <> auth.uid() then
    raise exception 'You can only update your own provider profile.';
  end if;

  if new.id is distinct from old.id
     or new.user_id is distinct from old.user_id
     or new.verification_status is distinct from old.verification_status
     or new.rating_avg is distinct from old.rating_avg then
    raise exception 'Restricted provider fields cannot be changed from the client.';
  end if;

  return new;
end;
$$;

create or replace function public.guard_service_write()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  owner_provider_id uuid;
  owner_status text;
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  select p.id, p.verification_status
    into owner_provider_id, owner_status
  from public.providers p
  where p.user_id = auth.uid();

  if owner_provider_id is null then
    raise exception 'Only providers can manage services.';
  end if;

  if owner_status <> 'approved' then
    raise exception 'Your provider account must be approved before managing services.';
  end if;

  if tg_op = 'INSERT' and new.provider_id <> owner_provider_id then
    raise exception 'You can only create services under your own provider profile.';
  end if;

  if tg_op = 'UPDATE' then
    if old.provider_id <> owner_provider_id then
      raise exception 'You can only update your own services.';
    end if;

    if new.provider_id is distinct from old.provider_id then
      raise exception 'provider_id cannot be changed.';
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.guard_order_write()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  owner_provider_id uuid;
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  select p.id
    into owner_provider_id
  from public.providers p
  where p.user_id = auth.uid();

  if owner_provider_id is null or old.provider_id <> owner_provider_id then
    raise exception 'Only the assigned provider can update this order.';
  end if;

  if new.customer_id is distinct from old.customer_id
     or new.provider_id is distinct from old.provider_id
     or new.service_id is distinct from old.service_id
     or new.address is distinct from old.address
     or new.notes is distinct from old.notes
     or new.total_price is distinct from old.total_price
     or new.requested_date is distinct from old.requested_date then
    raise exception 'Providers can only update the order status.';
  end if;

  if new.status not in ('accepted', 'completed', 'cancelled') then
    raise exception 'Invalid status transition.';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_guard_write on public.profiles;
create trigger profiles_guard_write
before update on public.profiles
for each row
execute function public.guard_profile_write();

drop trigger if exists customers_guard_write on public.customers;
create trigger customers_guard_write
before update on public.customers
for each row
execute function public.guard_customer_write();

drop trigger if exists providers_guard_write on public.providers;
create trigger providers_guard_write
before update on public.providers
for each row
execute function public.guard_provider_write();

drop trigger if exists services_guard_write on public.services;
create trigger services_guard_write
before insert or update on public.services
for each row
execute function public.guard_service_write();

drop trigger if exists orders_guard_write on public.orders;
create trigger orders_guard_write
before update on public.orders
for each row
execute function public.guard_order_write();

drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select"
on public.profiles
for select
to authenticated
using (
  public.is_admin() or auth.uid() = id
);

drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update"
on public.profiles
for update
to authenticated
using (
  public.is_admin() or auth.uid() = id
)
with check (
  public.is_admin() or auth.uid() = id
);

drop policy if exists "admins_select" on public.admins;
create policy "admins_select"
on public.admins
for select
to authenticated
using (
  public.is_admin() or user_id = auth.uid()
);

drop policy if exists "customers_select" on public.customers;
create policy "customers_select"
on public.customers
for select
to authenticated
using (
  public.is_admin() or user_id = auth.uid()
);

drop policy if exists "customers_update" on public.customers;
create policy "customers_update"
on public.customers
for update
to authenticated
using (
  public.is_admin() or user_id = auth.uid()
)
with check (
  public.is_admin() or user_id = auth.uid()
);

drop policy if exists "providers_select" on public.providers;
create policy "providers_select"
on public.providers
for select
to authenticated
using (
  public.is_admin()
  or user_id = auth.uid()
  or verification_status = 'approved'
);

drop policy if exists "providers_update" on public.providers;
create policy "providers_update"
on public.providers
for update
to authenticated
using (
  public.is_admin() or user_id = auth.uid()
)
with check (
  public.is_admin() or user_id = auth.uid()
);

drop policy if exists "services_select" on public.services;
create policy "services_select"
on public.services
for select
to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.providers own_provider
    where own_provider.id = services.provider_id
      and own_provider.user_id = auth.uid()
  )
  or (
    services.is_active = true
    and exists (
      select 1
      from public.providers p
      join public.profiles pr
        on pr.id = p.user_id
      where p.id = services.provider_id
        and p.verification_status = 'approved'
        and pr.is_active = true
    )
  )
);

drop policy if exists "services_insert" on public.services;
create policy "services_insert"
on public.services
for insert
to authenticated
with check (
  public.is_admin()
  or exists (
    select 1
    from public.providers p
    where p.id = services.provider_id
      and p.user_id = auth.uid()
      and p.verification_status = 'approved'
  )
);

drop policy if exists "services_update" on public.services;
create policy "services_update"
on public.services
for update
to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.providers p
    where p.id = services.provider_id
      and p.user_id = auth.uid()
      and p.verification_status = 'approved'
  )
)
with check (
  public.is_admin()
  or exists (
    select 1
    from public.providers p
    where p.id = services.provider_id
      and p.user_id = auth.uid()
      and p.verification_status = 'approved'
  )
);

drop policy if exists "services_delete" on public.services;
create policy "services_delete"
on public.services
for delete
to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.providers p
    where p.id = services.provider_id
      and p.user_id = auth.uid()
      and p.verification_status = 'approved'
  )
);

drop policy if exists "orders_select" on public.orders;
create policy "orders_select"
on public.orders
for select
to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.customers c
    where c.id = orders.customer_id
      and c.user_id = auth.uid()
  )
  or exists (
    select 1
    from public.providers p
    where p.id = orders.provider_id
      and p.user_id = auth.uid()
  )
);

drop policy if exists "orders_insert" on public.orders;
create policy "orders_insert"
on public.orders
for insert
to authenticated
with check (
  exists (
    select 1
    from public.customers c
    where c.id = orders.customer_id
      and c.user_id = auth.uid()
  )
  and exists (
    select 1
    from public.services s
    join public.providers p
      on p.id = s.provider_id
    join public.profiles pr
      on pr.id = p.user_id
    where s.id = orders.service_id
      and s.provider_id = orders.provider_id
      and s.is_active = true
      and p.verification_status = 'approved'
      and pr.is_active = true
  )
);

drop policy if exists "orders_update" on public.orders;
create policy "orders_update"
on public.orders
for update
to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.providers p
    where p.id = orders.provider_id
      and p.user_id = auth.uid()
  )
)
with check (
  public.is_admin()
  or exists (
    select 1
    from public.providers p
    where p.id = orders.provider_id
      and p.user_id = auth.uid()
  )
);

drop policy if exists "reviews_select" on public.reviews;
create policy "reviews_select"
on public.reviews
for select
to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.customers c
    where c.id = reviews.customer_id
      and c.user_id = auth.uid()
  )
  or exists (
    select 1
    from public.providers p
    where p.id = reviews.provider_id
      and p.user_id = auth.uid()
  )
);

drop policy if exists "reviews_insert" on public.reviews;
create policy "reviews_insert"
on public.reviews
for insert
to authenticated
with check (
  exists (
    select 1
    from public.customers c
    join public.orders o
      on o.customer_id = c.id
    where c.id = reviews.customer_id
      and c.user_id = auth.uid()
      and o.id = reviews.order_id
      and o.provider_id = reviews.provider_id
      and o.status = 'completed'
  )
);

drop policy if exists "provider_verifications_select" on public.provider_verifications;
create policy "provider_verifications_select"
on public.provider_verifications
for select
to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.providers p
    where p.id = provider_verifications.provider_id
      and p.user_id = auth.uid()
  )
);

drop policy if exists "provider_verifications_insert" on public.provider_verifications;
create policy "provider_verifications_insert"
on public.provider_verifications
for insert
to authenticated
with check (
  public.is_admin()
);

drop policy if exists "reports_select" on public.reports;
create policy "reports_select"
on public.reports
for select
to authenticated
using (
  public.is_admin() or reporter_id = auth.uid()
);

drop policy if exists "reports_insert" on public.reports;
create policy "reports_insert"
on public.reports
for insert
to authenticated
with check (
  reporter_id = auth.uid()
);

drop policy if exists "reports_update" on public.reports;
create policy "reports_update"
on public.reports
for update
to authenticated
using (
  public.is_admin()
)
with check (
  public.is_admin()
);

drop policy if exists "audit_logs_select" on public.audit_logs;
create policy "audit_logs_select"
on public.audit_logs
for select
to authenticated
using (
  public.is_admin()
);

drop policy if exists "audit_logs_insert" on public.audit_logs;
create policy "audit_logs_insert"
on public.audit_logs
for insert
to authenticated
with check (
  public.is_admin()
);
