create extension if not exists pgcrypto with schema extensions;

create table public.customers (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (length(trim(name))>0),
  email text not null unique,
  phone text not null check (length(trim(phone))>0),
  account_status text not null default 'Active' check (account_status in ('Active','Deactivated')),
  registration_date timestamptz not null default now()
);
create table public.admins (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  role text not null check (role in ('SuperAdmin','InventoryAdmin','OrderAdmin')),
  status text not null default 'Active' check (status in ('Active','Deactivated')),
  created_at timestamptz not null default now()
);
create table public.categories (
  id bigint generated always as identity primary key,
  name text not null check (length(trim(name))>0)
);
create unique index categories_name_ci on public.categories (lower(name));
create table public.books (
  id bigint generated always as identity primary key,
  title text not null,
  author text not null,
  description text,
  cover_image text,
  category_id bigint not null references public.categories(id),
  price numeric(10,2) not null check (price>0),
  stock_quantity integer not null check (stock_quantity>=0),
  isbn text,
  publication_date date,
  is_archived boolean not null default false,
  in_stock boolean generated always as (stock_quantity>0) stored,
  created_at timestamptz not null default now()
);
create unique index books_isbn_unique on public.books (isbn) where isbn is not null;
create index books_cat on public.books(category_id);
create table public.carts (
  id bigint generated always as identity primary key,
  customer_id uuid not null unique references public.customers(id) on delete cascade
);
create table public.cart_items (
  id bigint generated always as identity primary key,
  cart_id bigint not null references public.carts(id) on delete cascade,
  book_id bigint not null references public.books(id),
  quantity integer not null check (quantity>=0),
  unique (cart_id, book_id)
);
create table public.wishlists (
  id bigint generated always as identity primary key,
  customer_id uuid not null unique references public.customers(id) on delete cascade
);
create table public.wishlist_items (
  id bigint generated always as identity primary key,
  wishlist_id bigint not null references public.wishlists(id) on delete cascade,
  book_id bigint not null references public.books(id),
  added_at timestamptz not null default now(),
  unique (wishlist_id, book_id)
);
create table public.addresses (
  id bigint generated always as identity primary key,
  customer_id uuid not null references public.customers(id) on delete cascade,
  recipient_name text not null,
  phone text not null,
  address_line text not null,
  city text not null
);
create table public.orders (
  id bigint generated always as identity primary key,
  customer_id uuid not null references public.customers(id),
  status text not null default 'Pending' check (status in ('Pending','Confirmed','Shipped','Delivered','Cancelled')),
  subtotal numeric(12,2) not null,
  ship_recipient_name text not null,
  ship_phone text not null,
  ship_address_line text not null,
  ship_city text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders(id) on delete cascade,
  book_id bigint not null references public.books(id),
  book_title_snapshot text not null,
  unit_price_snapshot numeric(10,2) not null,
  quantity integer not null check (quantity>0),
  unique (order_id, book_id)
);
create table public.payments (
  id bigint generated always as identity primary key,
  customer_id uuid not null references public.customers(id),
  order_id bigint unique references public.orders(id),
  method text not null check (method in ('COD','SimulatedOnline')),
  status text not null check (status in ('Pending','Paid','Failed','RefundPending','Refunded','Voided')),
  amount numeric(12,2) not null,
  idempotency_key text not null unique,
  transaction_reference text,
  is_simulated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.reviews (
  id bigint generated always as identity primary key,
  customer_id uuid not null references public.customers(id),
  book_id bigint not null references public.books(id),
  rating integer not null check (rating between 1 and 5),
  comment text,
  is_hidden boolean not null default false,
  hidden_by_admin_id uuid references public.admins(id),
  hidden_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (customer_id, book_id)
);
create table public.notifications (
  id bigint generated always as identity primary key,
  customer_id uuid references public.customers(id) on delete cascade,
  admin_id uuid references public.admins(id) on delete cascade,
  type text not null,
  message text not null,
  is_read boolean not null default false,
  related_order_id bigint references public.orders(id),
  related_book_id bigint references public.books(id),
  created_at timestamptz not null default now(),
  check ((customer_id is null) <> (admin_id is null))
);
create index notif_cust on public.notifications(customer_id, is_read);
create index notif_admin on public.notifications(admin_id, is_read);
create table public.password_reset_tokens (
  id bigint generated always as identity primary key,
  customer_id uuid not null references public.customers(id) on delete cascade,
  token_hash text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);
create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders(id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by_admin_id uuid references public.admins(id),
  changed_at timestamptz not null default now()
);

-- lock down everything, then open only what is needed
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated, public;

alter table public.customers enable row level security;
alter table public.admins enable row level security;
alter table public.categories enable row level security;
alter table public.books enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlists enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.password_reset_tokens enable row level security;
alter table public.order_status_history enable row level security;

-- helpers
create function public._role() returns text language sql stable security definer set search_path=public as
$$ select role from admins where id=auth.uid() and status='Active' $$;
create function public._is_active_customer() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from customers where id=auth.uid() and account_status='Active') $$;

-- read policies
create policy cat_read on public.categories for select to anon, authenticated using (true);
create policy cust_self on public.customers for select to authenticated using (id=auth.uid());
create policy adm_self on public.admins for select to authenticated using (id=auth.uid());
create policy addr_own on public.addresses for select to authenticated using (customer_id=auth.uid() and public._is_active_customer());
create policy ord_read on public.orders for select to authenticated using ((customer_id=auth.uid() and public._is_active_customer()) or public._role() in ('SuperAdmin','OrderAdmin'));
create policy oi_read on public.order_items for select to authenticated using (exists(select 1 from orders o where o.id=order_id and ((o.customer_id=auth.uid() and public._is_active_customer()) or public._role() in ('SuperAdmin','OrderAdmin'))));
create policy pay_read on public.payments for select to authenticated using ((customer_id=auth.uid() and public._is_active_customer()) or public._role() in ('SuperAdmin','OrderAdmin'));
create policy hist_read on public.order_status_history for select to authenticated using (exists(select 1 from orders o where o.id=order_id and ((o.customer_id=auth.uid() and public._is_active_customer()) or public._role() in ('SuperAdmin','OrderAdmin'))));
create policy notif_read on public.notifications for select to authenticated using ((customer_id=auth.uid() and public._is_active_customer()) or (admin_id=auth.uid() and public._role() is not null));

grant select on public.categories to anon, authenticated;
grant select on public.customers, public.admins, public.addresses, public.orders, public.order_items, public.payments, public.order_status_history, public.notifications to authenticated;

-- public views (run as owner; expose no stock quantity, no archived books, no hidden reviews)
create view public.book_ratings as
  select book_id, round(avg(rating)::numeric,2) as avg_rating, count(*)::int as review_count
  from public.reviews where not is_hidden group by book_id;
create view public.catalog_books as
  select b.id, b.title, b.author, b.description, b.cover_image, b.category_id, c.name as category_name,
         b.price, b.isbn, b.publication_date, b.in_stock, b.created_at,
         coalesce(r.avg_rating,0) as avg_rating, coalesce(r.review_count,0) as review_count
  from public.books b join public.categories c on c.id=b.category_id
  left join public.book_ratings r on r.book_id=b.id
  where not b.is_archived;
create view public.public_reviews as
  select r.id, r.book_id, r.customer_id, r.rating, r.comment, r.created_at, r.updated_at, c.name as reviewer_name
  from public.reviews r join public.customers c on c.id=r.customer_id
  where not r.is_hidden and exists(select 1 from public.books b where b.id=r.book_id and not b.is_archived);
grant select on public.book_ratings, public.catalog_books, public.public_reviews to anon, authenticated;

-- stock may change only through the inventory functions
create function public._guard_stock() returns trigger language plpgsql as $$
begin
  if new.stock_quantity is distinct from old.stock_quantity and coalesce(current_setting('app.stock_op', true),'')<>'on' then
    raise exception 'STOCK_LOCKED';
  end if;
  return new;
end $$;
create trigger books_guard_stock before update on public.books for each row execute function public._guard_stock();
create function public._no_delete() returns trigger language plpgsql as $$ begin raise exception 'NO_HARD_DELETE'; end $$;
create trigger books_no_delete before delete on public.books for each row execute function public._no_delete();

-- registration: create the customer profile from auth metadata
create function public._on_auth_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if coalesce(new.raw_user_meta_data->>'kind','')='customer' then
    insert into customers(id,name,email,phone) values (new.id, trim(new.raw_user_meta_data->>'name'), lower(new.email), trim(new.raw_user_meta_data->>'phone'));
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public._on_auth_user();
