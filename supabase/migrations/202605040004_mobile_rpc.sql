create or replace function public.list_public_services(p_category text default null)
returns table (
  id uuid,
  provider_id uuid,
  title text,
  description text,
  price numeric,
  category text,
  image_url text,
  is_active boolean,
  created_at timestamptz,
  provider_name text,
  provider_rating numeric
)
language sql
stable
security definer
set search_path = public
as $$
  select
    s.id,
    s.provider_id,
    s.title,
    s.description,
    s.price,
    s.category,
    s.image_url,
    s.is_active,
    s.created_at,
    pr.full_name as provider_name,
    p.rating_avg as provider_rating
  from public.services s
  join public.providers p
    on p.id = s.provider_id
  join public.profiles pr
    on pr.id = p.user_id
  where s.is_active = true
    and p.verification_status = 'approved'
    and pr.is_active = true
    and (p_category is null or s.category = p_category)
  order by s.created_at desc;
$$;

grant execute on function public.list_public_services(text) to authenticated;

create or replace function public.get_service_detail(p_service_id uuid)
returns table (
  id uuid,
  provider_id uuid,
  title text,
  description text,
  price numeric,
  category text,
  image_url text,
  is_active boolean,
  created_at timestamptz,
  provider_profile_id uuid,
  provider_name text,
  provider_phone text,
  provider_address text,
  provider_profession text,
  provider_experience_years integer,
  provider_rating numeric
)
language sql
stable
security definer
set search_path = public
as $$
  select
    s.id,
    s.provider_id,
    s.title,
    s.description,
    s.price,
    s.category,
    s.image_url,
    s.is_active,
    s.created_at,
    pr.id as provider_profile_id,
    pr.full_name as provider_name,
    p.phone as provider_phone,
    p.address as provider_address,
    p.profession as provider_profession,
    p.experience_years as provider_experience_years,
    p.rating_avg as provider_rating
  from public.services s
  join public.providers p
    on p.id = s.provider_id
  join public.profiles pr
    on pr.id = p.user_id
  where s.id = p_service_id
    and s.is_active = true
    and p.verification_status = 'approved'
    and pr.is_active = true
  limit 1;
$$;

grant execute on function public.get_service_detail(uuid) to authenticated;

create or replace function public.list_scoped_orders(
  p_customer_id uuid default null,
  p_provider_id uuid default null
)
returns table (
  id uuid,
  customer_id uuid,
  provider_id uuid,
  service_id uuid,
  status text,
  requested_date timestamptz,
  address text,
  notes text,
  total_price numeric,
  created_at timestamptz,
  customer_profile_id uuid,
  customer_full_name text,
  customer_phone text,
  provider_profile_id uuid,
  provider_full_name text,
  provider_phone text,
  service_title text,
  service_category text
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    if p_customer_id is not null then
      if not exists (
        select 1
        from public.customers c
        where c.id = p_customer_id
          and c.user_id = auth.uid()
      ) then
        raise exception 'You are not allowed to read these customer orders.';
      end if;
    elsif p_provider_id is not null then
      if not exists (
        select 1
        from public.providers p
        where p.id = p_provider_id
          and p.user_id = auth.uid()
      ) then
        raise exception 'You are not allowed to read these provider orders.';
      end if;
    else
      raise exception 'customer_id or provider_id is required.';
    end if;
  end if;

  return query
  select
    o.id,
    o.customer_id,
    o.provider_id,
    o.service_id,
    o.status,
    o.requested_date,
    o.address,
    o.notes,
    o.total_price,
    o.created_at,
    cp.id as customer_profile_id,
    cp.full_name as customer_full_name,
    cp.phone as customer_phone,
    pp.id as provider_profile_id,
    pp.full_name as provider_full_name,
    p.phone as provider_phone,
    s.title as service_title,
    s.category as service_category
  from public.orders o
  join public.services s
    on s.id = o.service_id
  join public.customers c
    on c.id = o.customer_id
  join public.profiles cp
    on cp.id = c.user_id
  join public.providers p
    on p.id = o.provider_id
  join public.profiles pp
    on pp.id = p.user_id
  where (p_customer_id is null or o.customer_id = p_customer_id)
    and (p_provider_id is null or o.provider_id = p_provider_id)
  order by o.created_at desc;
end;
$$;

grant execute on function public.list_scoped_orders(uuid, uuid) to authenticated;
