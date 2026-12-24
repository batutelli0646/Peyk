-- Bekleme ücreti kaldırıldı.
alter table public.ayar alter column bekleme_dk set default 0;
update public.ayar set bekleme_dk = 0 where true;
