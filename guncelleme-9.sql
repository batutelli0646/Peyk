-- İşi bırakan kuryeye 100 ₺ ceza: cari hesabına borç yazılır.
begin;
-- eski bırakmalara ceza işlenmez (önce 0 ile eklenir, sonra varsayılan 100 olur)
alter table public.birakma add column if not exists ceza int not null default 0;
alter table public.birakma add column if not exists ceza_odendi boolean not null default false;
alter table public.birakma alter column ceza set default 100;
create or replace function public.komisyon_tahsil(p_kurye uuid) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  update siparis set komisyon_odendi=true where kurye=p_kurye and durum='teslim';
  update birakma set ceza_odendi=true where kurye=p_kurye;
end $$;
revoke execute on function public.komisyon_tahsil(uuid) from public, anon;
grant execute on function public.komisyon_tahsil(uuid) to authenticated;
commit;
