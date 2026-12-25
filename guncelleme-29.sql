-- Peyk güncelleme 29: acil teslimat %170, acil komisyonu %10.
begin;
update public.ayar set oncelik_carpan=170, acil_komisyon=10 where id=1;
do $$ begin raise notice 'ayar: %', (select to_jsonb(a) from public.ayar a where id=1); end $$;
commit;
