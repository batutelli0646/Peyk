-- Sahibinin isteğiyle (02.01.2027): kurye panelini denemek için 200 adet "DENEME" iş.
-- Silmek için: gonderen='DENEME' olan siparişler silinir.
begin;
do $$
declare
  ilceler text[]; sahip uuid; n int; i int; a text; t text; u int; s bigint; onayli int;
begin
  select count(*) into onayli from public.profil where rol='kurye' and onay and silindi is null;
  if onayli>1 then raise exception '% onaylı kurye var; deneme işi eklenmedi', onayli; end if;
  if exists(select 1 from public.siparis where gonderen='DENEME') then raise notice 'Deneme işleri zaten var'; return; end if;
  select id into sahip from public.profil where rol='yonetici' order by olusturma limit 1;
  select array_agg(ad order by ad) into ilceler from public.ilce;
  n := array_length(ilceler,1);
  perform set_config('peyk.geri','1',true); -- bildirim gitmesin
  for i in 1..200 loop
    a := ilceler[1+(i % n)];
    t := ilceler[1+((i*5+3) % n)];
    u := 150+(i % 13)*25;
    insert into public.siparis(musteri,gonderen,alim,teslim,alim_adres,teslim_adres,icerik,notu,ucret,komisyon)
      values(sahip,'DENEME',a,t,'DENEME adres, gitmeyin','DENEME adres, gitmeyin','DENEME','DENEME işi, gerçek değil',u,round(u*0.15))
      returning id into s;
    insert into public.durak(siparis_id,sira,ilce,adres,ad,tel,talimat) values
      (s,0,a,'DENEME adres, gitmeyin','DENEME','05000000000','DENEME'),
      (s,1,t,'DENEME adres, gitmeyin','DENEME','05000000000','DENEME');
    insert into public.uyari(anahtar) values('gecikme:'||s) on conflict do nothing; -- gecikme uyarısı gitmesin
  end loop;
  raise notice 'deneme_is=%, onayli_kurye=%', (select count(*) from public.siparis where gonderen='DENEME'), onayli;
end $$;
commit;
