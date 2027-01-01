-- =====================================================================
-- JURAGAN STORE — HARDENED SUPABASE RLS & ANTI-TAMPER TRIGGER
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor -> Run
-- Aman dijalankan ulang (idempotent). Tidak menghapus data yang ada.
-- =====================================================================

-- 1. Pastikan RLS aktif
alter table public.transactions enable row level security;

-- 2. Pastikan pengunjung publik (anon) TIDAK punya izin DELETE atau TRUNCATE
revoke delete, truncate on public.transactions from anon;
revoke delete, truncate on public.transactions from authenticated;

-- 3. Trigger pengaman: mencegah pengunjung (role anon / Inspect Element)
--    memanipulasi harga, invoice, player_id, phone, atau mengubah status jadi Selesai/Ditolak!
create or replace function public.protect_transaction_fields()
returns trigger
language plpgsql
security definer
as $$
begin
  -- Biarkan service_role (api/admin.js & api/telegram-webhook.js) mengubah apa pun
  if coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;

  -- Untuk role publik (anon): kunci kolom sensitif agar tidak bisa diedit lewat Console/DevTools
  if new.invoice is distinct from old.invoice
     or new.type is distinct from old.type
     or new.game is distinct from old.game
     or new.player_id is distinct from old.player_id
     or new.phone is distinct from old.phone
     or new.package_name is distinct from old.package_name
     or new.price is distinct from old.price
     or new.admin_fee is distinct from old.admin_fee
     or new.total_price is distinct from old.total_price
     or new.payment_method is distinct from old.payment_method
     or new.payout_method is distinct from old.payout_method
     or new.payout_number is distinct from old.payout_number
     or new.payout_holder is distinct from old.payout_holder
     or new.chip_b is distinct from old.chip_b then
    raise exception 'Tidak diizinkan mengubah data inti transaksi.';
  end if;

  -- Pengunjung hanya boleh mengubah status ke tahap menunggu verifikasi/konfirmasi admin
  -- (tidak boleh mengubah menjadi Selesai / Terkirim / Cair / Ditolak / Batal)
  if new.status is distinct from old.status then
    if lower(old.status) like '%selesai%'
       or lower(old.status) like '%berhasil%'
       or lower(old.status) like '%terkirim%'
       or lower(old.status) like '%cair%'
       or lower(old.status) like '%tolak%'
       or lower(old.status) like '%batal%' then
      raise exception 'Transaksi yang sudah selesai/ditolak tidak dapat diubah.';
    end if;

    if lower(new.status) not in (
      'menunggu pembayaran',
      'menunggu verifikasi admin',
      'menunggu konfirmasi admin'
    ) then
      raise exception 'Status yang diminta tidak diizinkan untuk publik.';
    end if;
  end if;

  -- Pastikan status_class tidak dipalsukan menjadi is-success / is-danger oleh publik
  if new.status_class is distinct from old.status_class then
    if new.status_class not in ('is-warning', 'is-info') then
      raise exception 'status_class tidak diizinkan untuk publik.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_transaction_fields on public.transactions;
create trigger trg_protect_transaction_fields
  before update on public.transactions
  for each row
  execute function public.protect_transaction_fields();

-- 4. Policy INSERT: hanya izinkan status awal 'Menunggu Pembayaran' (atau tahap awal bongkar)
drop policy if exists "Allow public insert transactions" on public.transactions;
create policy "Allow public insert transactions"
  on public.transactions for insert
  to anon
  with check (
    type in ('topup', 'bongkar')
    and length(trim(invoice)) between 4 and 64
    and length(trim(player_id)) between 1 and 32
    and status_class in ('is-warning', 'is-info')
    and lower(status) not like '%selesai%'
    and lower(status) not like '%berhasil%'
    and lower(status) not like '%terkirim%'
    and lower(status) not like '%cair%'
  );

-- 5. Policy UPDATE: tetap izinkan update bukti transfer & klaim bayar
--    (kolom sensitif & status akhir dijaga oleh trigger di atas)
drop policy if exists "Allow public update proof and claim" on public.transactions;
create policy "Allow public update proof and claim"
  on public.transactions for update
  to anon
  using (true)
  with check (true);

-- 6. Batasi Storage Bucket 'payment-proofs' hanya untuk gambar maks 5 MB
update storage.buckets
set file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
where id = 'payment-proofs';
