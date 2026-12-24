-- Peyk güncelleme 25: acil (60 dk) iş açıldığında çevrim içi motorlu kurye yoksa yöneticiye haber ver.
begin;
create or replace function public.acil_uyar() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_op='UPDATE' and new.durum is not distinct from old.durum then return null; end if;
  if new.durum<>'bekliyor' or new.tur<>'oncelikli' then return null; end if;
  if exists(select 1 from profil where rol='kurye' and onay and musait and arac='motor' and silindi is null and id<>new.musteri) then return null; end if;
  perform bildir(id,'Acil işi alacak motorlu kurye yok (No. '||new.id||')') from profil where rol='yonetici';
  perform gonder_durt();
  return null;
exception when others then return null; -- uyarı hatası siparişi asla durdurmaz
end $$;
drop trigger if exists acil_uyar on public.siparis;
create trigger acil_uyar after insert or update of durum on public.siparis for each row execute function public.acil_uyar();
revoke execute on function public.acil_uyar() from public, anon, authenticated;
commit;
select 'Güncelleme 25 tamam' as sonuc;
