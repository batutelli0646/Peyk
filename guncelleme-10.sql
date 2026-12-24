-- Paketi teslim alınan gönderi iptal edilemez (yönetici dahil).
begin;
create or replace function public.iptal_et(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  update siparis set durum='iptal' where id=p_id and
    ((musteri=auth.uid() and durum in ('bekliyor','teklif')) or (yonetici_mi() and durum in ('bekliyor','teklif','kabul')));
  if not found then raise exception 'Paket teslim alındıktan sonra iptal edilemez'; end if;
end $$;
revoke execute on function public.iptal_et(bigint) from public, anon;
grant execute on function public.iptal_et(bigint) to authenticated;
commit;
