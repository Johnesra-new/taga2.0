-- Migration file from Firebase to Supabase for Taniga 2.0

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Create USERS Table
create table public.users (
  id uuid references auth.users(id) on delete cascade primary key,
  name text not null,
  email text not null,
  role text not null check (role in ('buyer', 'supplier', 'developer', 'admin', 'dev')),
  city text,
  address jsonb,
  store_name text,
  pic_name text,
  phone text,
  profile_image text,
  wallet_balance numeric default 0,
  bank_details jsonb,
  followers_count integer default 0,
  favorites_count integer default 0,
  auth_provider text not null default 'supabase',
  created_at timestamptz default now()
);

-- 1b. Create FAVORITES Table
create table public.favorites (
  user_id uuid references public.users(id) on delete cascade not null,
  supplier_id uuid references public.users(id) on delete cascade not null,
  added_at timestamptz default now(),
  primary key (user_id, supplier_id)
);

-- 1c. Create WITHDRAWALS Table
create table public.withdrawals (
  id uuid default gen_random_uuid() primary key,
  supplier_id uuid references public.users(id) on delete cascade not null,
  amount numeric not null check (amount > 0),
  status text not null check (status in ('PENDING', 'COMPLETED', 'REJECTED')) default 'PENDING',
  bank_details jsonb not null,
  created_at timestamptz default now()
);

alter table public.withdrawals enable row level security;
create policy "Allow suppliers to manage their own withdrawals" on public.withdrawals
  for all using (auth.uid() = supplier_id);

alter table public.favorites enable row level security;
create policy "Allow users to manage their own favorites" on public.favorites
  for all using (auth.uid() = user_id);
create policy "Allow read access to favorites" on public.favorites
  for select using (true);

-- Enable RLS for users
alter table public.users enable row level security;

-- Policies for users
create policy "Allow public read access to users profiles" on public.users
  for select using (true);

create policy "Allow individual user to update their own profile" on public.users
  for update using (auth.uid() = id);

-- 2. Create KYC_DOCUMENTS Table
create table public.kyc_documents (
  id uuid references public.users(id) on delete cascade primary key,
  business_name text not null,
  id_card_url text not null,
  npwp_url text,
  status text not null check (status in ('PENDING', 'APPROVED', 'REJECTED')) default 'PENDING',
  submitted_at timestamptz default now()
);

-- Enable RLS for kyc_documents
alter table public.kyc_documents enable row level security;

create policy "Users can view their own KYC document" on public.kyc_documents
  for select using (auth.uid() = id);

create policy "Users can submit their own KYC document" on public.kyc_documents
  for insert with check (auth.uid() = id);

create policy "Developers and admins can view all KYC documents" on public.kyc_documents
  for select using (
    exists (
      select 1 from public.users 
      where users.id = auth.uid() and users.role in ('developer', 'admin', 'dev')
    )
  );

create policy "Developers and admins can update KYC documents" on public.kyc_documents
  for update using (
    exists (
      select 1 from public.users 
      where users.id = auth.uid() and users.role in ('developer', 'admin', 'dev')
    )
  );

-- 3. Create PRODUCTS Table
create table public.products (
  id uuid default gen_random_uuid() primary key,
  supplier_id uuid references public.users(id) on delete cascade not null,
  name text not null,
  description text,
  price numeric not null check (price >= 0),
  stock integer not null check (stock >= 0),
  image_url text,
  images text[],
  category text,
  weight text,
  created_at timestamptz default now()
);

-- Enable RLS for products
alter table public.products enable row level security;

create policy "Allow public read access to products" on public.products
  for select using (true);

create policy "Allow suppliers to manage their own products" on public.products
  for all using (
    auth.uid() = supplier_id and exists (
      select 1 from public.users
      where users.id = auth.uid() and users.role = 'supplier'
    )
  );

-- 4. Create ORDERS Table
create table public.orders (
  id text primary key,
  buyer_id uuid references public.users(id) not null,
  supplier_id uuid references public.users(id) not null,
  total_price numeric not null check (total_price >= 0),
  status text not null check (status in ('UNPAID', 'TO_SHIP', 'SHIPPED', 'COMPLETED')) default 'UNPAID',
  shipping_address text not null,
  iot_device_id text,
  payment_method text,
  payment_url text,
  items jsonb not null, -- Array of items: [{id, name, price, qty, image_url}]
  created_at timestamptz default now()
);

-- Enable RLS for orders
alter table public.orders enable row level security;

create policy "Buyers can view their own orders" on public.orders
  for select using (auth.uid() = buyer_id);

create policy "Suppliers can view their store orders" on public.orders
  for select using (auth.uid() = supplier_id);

create policy "Developers and admins can view all orders" on public.orders
  for select using (
    exists (
      select 1 from public.users 
      where users.id = auth.uid() and users.role in ('developer', 'admin', 'dev')
    )
  );

create policy "Buyers can insert orders" on public.orders
  for insert with check (auth.uid() = buyer_id);

create policy "Suppliers and developers can update orders" on public.orders
  for update using (
    auth.uid() = supplier_id or auth.uid() = buyer_id or exists (
      select 1 from public.users 
      where users.id = auth.uid() and users.role in ('developer', 'admin', 'dev')
    )
  );

-- 5. Create CART_ITEMS Table
create table public.cart_items (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  product_id uuid references public.products(id) on delete cascade not null,
  qty integer not null check (qty > 0) default 1,
  added_at timestamptz default now(),
  unique (user_id, product_id)
);

-- Enable RLS for cart_items
alter table public.cart_items enable row level security;

create policy "Users can manage their own cart" on public.cart_items
  for all using (auth.uid() = user_id);

-- 6. Create TELEMETRY Table (Replaces Firebase RTDB telemetry node)
create table public.telemetry (
  id bigint generated always as identity primary key,
  device_id text not null,
  lat numeric not null,
  lng numeric not null,
  temp numeric not null,
  timestamp timestamptz default now()
);

-- Enable RLS for telemetry
alter table public.telemetry enable row level security;

create policy "Allow read access to telemetry for anyone logged in" on public.telemetry
  for select using (auth.uid() is not null);

create policy "Allow inserts to telemetry (from device / client)" on public.telemetry
  for insert with check (true);

-- 7. Create CHAT_ROOMS Table
create table public.chat_rooms (
  id text primary key, -- Compiles 'userId_supplierId'
  participants uuid[] not null,
  buyer_id uuid references public.users(id) not null,
  supplier_id uuid references public.users(id) not null,
  buyer_name text not null,
  supplier_name text not null,
  last_message text,
  updated_at timestamptz default now(),
  created_at timestamptz default now()
);

-- Enable RLS for chat_rooms
alter table public.chat_rooms enable row level security;

create policy "Participants can view their chat rooms" on public.chat_rooms
  for select using (auth.uid() = any(participants));

create policy "Participants can manage their chat rooms" on public.chat_rooms
  for all using (auth.uid() = any(participants));

-- 8. Create MESSAGES Table
create table public.messages (
  id uuid default gen_random_uuid() primary key,
  chat_id text references public.chat_rooms(id) on delete cascade not null,
  sender_id uuid references public.users(id) not null,
  content text not null,
  created_at timestamptz default now()
);

-- Enable RLS for messages
alter table public.messages enable row level security;

create policy "Room participants can view messages" on public.messages
  for select using (
    exists (
      select 1 from public.chat_rooms
      where chat_rooms.id = messages.chat_id and auth.uid() = any(chat_rooms.participants)
    )
  );

create policy "Room participants can insert messages" on public.messages
  for insert with check (
    sender_id = auth.uid() and exists (
      select 1 from public.chat_rooms
      where chat_rooms.id = messages.chat_id and auth.uid() = any(chat_rooms.participants)
    )
  );

-- Trigger to automatically create a profile in public.users on auth.users sign up
create or replace function public.handle_new_user()
returns trigger as $$
declare
  user_count integer;
  assigned_role text;
begin
  select count(*) into user_count from public.users;
  if user_count = 0 then
    assigned_role := 'developer';
  else
    assigned_role := 'buyer';
  end if;

  insert into public.users (id, name, email, role, city, auth_provider)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name', 'Pengguna Taniga'),
    new.email,
    assigned_role,
    coalesce(new.raw_user_meta_data->>'city', 'Malang'),
    'supabase'
  );
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Enable Realtime for relevant tables
alter publication supabase_realtime add table public.telemetry;
alter publication supabase_realtime add table public.chat_rooms;
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.cart_items;
alter publication supabase_realtime add table public.orders;
alter publication supabase_realtime add table public.users;

-- 9. Create ESP_DEVICES Table
create table public.esp_devices (
  id uuid default gen_random_uuid() primary key,
  device_name text not null,
  device_id text unique not null,
  location text,
  lat numeric not null default -7.9778,
  lng numeric not null default 112.6349,
  status text not null check (status in ('online', 'offline', 'maintenance')) default 'offline',
  created_at timestamptz default now()
);

alter table public.esp_devices enable row level security;
create policy "Allow read access to esp_devices for developers" on public.esp_devices
  for select using (true);
create policy "Allow write access to esp_devices for developers" on public.esp_devices
  for all using (
    exists (
      select 1 from public.users 
      where users.id = auth.uid() and users.role in ('developer', 'admin', 'dev')
    )
  );

alter publication supabase_realtime add table public.esp_devices;
