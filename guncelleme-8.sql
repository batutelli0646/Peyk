-- Atama kaldırıldı: işi kurye kendisi alır. Bekleyen teklifler açık işlere döner.
begin;
update public.siparis set durum='bekliyor', kurye=null, kurye_ad=null where durum='teklif';
revoke execute on function public.ata(bigint,uuid), public.cevapla(bigint,boolean) from public, anon, authenticated;
commit;
