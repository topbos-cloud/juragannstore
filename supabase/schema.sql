-- 1. Buat tabel transactions untuk menyimpan pesanan Top Up & Bongkar Chip
create table if not exists public.transactions (
  id uuid default gen_random_uuid() primary key,
  invoice text unique not null,
  type text not null check (type in ('topup', 'bongkar')),
  game text not null,
  source_route text,
  player_id text not null,
  phone text,
  package_name text not null,
  price text,
  admin_fee text,
  total_price text,
  payment_method text,
  payout_method text,
  payout_number text,
  payout_holder text,
  chip_b numeric,
  status text not null default 'Menunggu Pembayaran',
  status_class text not null default 'is-warning',
  proof_name text default '',
  proof_url text default '',
  expires_at bigint,
  created_at_label text,
  created_at timestamptz default now()
);

-- 2. Aktifkan Row Level Security (RLS)
alter table public.transactions enable row level security;

-- Policy untuk website (anon): bisa buat pesanan, baca transaksi, dan update bukti transfer oleh pembeli
create policy "Allow public insert transactions"
  on public.transactions for insert
  to anon
  with check (true);

create policy "Allow public select transactions"
  on public.transactions for select
  to anon
  using (true);

create policy "Allow public update proof and claim"
  on public.transactions for update
  to anon
  using (true)
  with check (true);

-- 3. Aktifkan Realtime untuk tabel transactions
alter publication supabase_realtime add table public.transactions;

-- 4. Buat Storage Bucket untuk menyimpan gambar bukti transaksi
insert into storage.buckets (id, name, public)
values ('payment-proofs', 'payment-proofs', true)
on conflict (id) do nothing;

-- Policy Storage: izinkan upload dan lihat bukti transfer
create policy "Allow public upload payment proofs"
  on storage.objects for insert
  to anon
  with check (bucket_id = 'payment-proofs');

create policy "Allow public read payment proofs"
  on storage.objects for select
  to anon
  using (bucket_id = 'payment-proofs');
