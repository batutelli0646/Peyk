-- Fiyat ayarlarında örnek fiyat: taslak değerler denenir, hiçbir şey kaydedilmeden geri alınır.
begin;
create or replace function public.ornek_fiyat(p jsonb) returns jsonb language plpgsql volatile security definer set search_path=public as $$
declare r jsonb; d jsonb := '[{"ilce":"Kadıköy"},{"ilce":"Üsküdar"}]';
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  begin
    perform ayar_kaydet(p);
    select jsonb_build_object(
      'motor',(hesapla(jsonb_build_object('tur','standart','arac','motor','yol_km',10,'duraklar',d))->>'ucret')::int,
      'acil',(hesapla(jsonb_build_object('tur','oncelikli','arac','motor','yol_km',10,'duraklar',d))->>'ucret')::int,
      'aynigun',(hesapla(jsonb_build_object('tur','aynigun','arac','motor','yol_km',10,'duraklar',d))->>'ucret')::int,
      'araba',(hesapla(jsonb_build_object('tur','standart','arac','araba','agirlik',20,'yol_km',10,'duraklar',d))->>'ucret')::int) into r;
    raise exception using errcode='P0099';
  exception when sqlstate 'P0099' then null;
  end;
  return r;
end $$;
revoke execute on function public.ornek_fiyat(jsonb) from public, anon;
grant execute on function public.ornek_fiyat(jsonb) to authenticated;
commit;
