-- Deneme için örnek işler (26 adet). Notu 'DENEME ÖRNEK' olanlar; silinmeleri bu işarete göre yapılır.
-- Bildirim gitmesin diye yeni iş tetikleyicisi bu işlem boyunca kapatılır.
do $$
declare r record; m uuid; sid bigint; did bigint; a public.ilce; t public.ilce; alat numeric; alon numeric; tlat numeric; tlon numeric; km numeric; u int;
begin
  if exists(select 1 from public.siparis where notu='DENEME ÖRNEK') then return; end if;
  select id into m from public.profil where rol='yonetici' and silindi is null order by id limit 1;
  if m is null then raise exception 'Yönetici hesabı bulunamadı'; end if;
  alter table public.siparis disable trigger siparis_bildir;
  for r in select * from (values
  (1,'Beylikdüzü','Fatih','motor','standart'),
  (2,'Esenyurt','Bakırköy','motor','standart'),
  (3,'Avcılar','Zeytinburnu','motor','aynigun'),
  (4,'Küçükçekmece','Fatih','motor','standart'),
  (5,'Küçükçekmece','Şişli','motor','standart'),
  (6,'Bahçelievler','Bayrampaşa','araba','standart'),
  (7,'Bakırköy','Fatih','motor','standart'),
  (8,'Zeytinburnu','Beyoğlu','motor','standart'),
  (9,'Bayrampaşa','Şişli','motor','aynigun'),
  (10,'Güngören','Fatih','motor','standart'),
  (11,'Bağcılar','Eyüpsultan','motor','standart'),
  (12,'Başakşehir','Bahçelievler','araba','standart'),
  (13,'Esenler','Beşiktaş','motor','standart'),
  (14,'Fatih','Şişli','motor','standart'),
  (15,'Şişli','Sarıyer','motor','aynigun'),
  (16,'Beşiktaş','Kağıthane','motor','standart'),
  (17,'Gaziosmanpaşa','Sultangazi','motor','standart'),
  (18,'Büyükçekmece','Beylikdüzü','araba','standart'),
  (19,'Beyoğlu','Kadıköy','motor','standart'),
  (20,'Kadıköy','Ümraniye','motor','standart'),
  (21,'Üsküdar','Ataşehir','motor','aynigun'),
  (22,'Maltepe','Kartal','araba','standart'),
  (23,'Pendik','Kadıköy','motor','standart'),
  (24,'Şişli','Küçükçekmece','motor','standart'),
  (25,'Fatih','Avcılar','motor','aynigun'),
  (26,'Bakırköy','Beylikdüzü','motor','standart')
  ) as x(n,alim,teslim,arac,tur) loop
    select * into strict a from public.ilce where ad=r.alim;
    select * into strict t from public.ilce where ad=r.teslim;
    alat:=a.lat+((r.n%5)-2)*0.0025; alon:=a.lon+((r.n%3)-1)*0.004;
    tlat:=t.lat+((r.n%3)-1)*0.0025; tlon:=t.lon+((r.n%5)-2)*0.003;
    km:=sqrt((alat-tlat)^2+((alon-tlon)*0.755)^2)*111*1.35;
    u:=round(((100+17*km+case when r.arac='motor' then 20 else 0 end)*case when r.arac='araba' then 1.55 else 1 end*case when r.tur='aynigun' then case when r.arac='araba' then .48 else .55 end else 1 end)/5)*5;
    insert into public.siparis(musteri,gonderen,alim,teslim,alim_adres,teslim_adres,alici_tel,notu,ucret,komisyon,tur,arac)
      values(m,'Deneme Gönderici '||r.n,r.alim,r.teslim,'Deneme Sokak '||r.n,'Deneme Cadde '||r.n,'05000000000','DENEME ÖRNEK',u,round(u*0.15),r.tur,r.arac) returning id into sid;
    insert into public.durak(siparis_id,sira,adres,ilce,lat,lon,ad,tel) values(sid,0,'Deneme Sokak '||r.n,r.alim,alat,alon,'Deneme Gönderici','05000000000');
    insert into public.durak(siparis_id,sira,adres,ilce,lat,lon,ad,tel) values(sid,1,'Deneme Cadde '||r.n,r.teslim,tlat,tlon,'Deneme Alıcı','05000000000') returning id into did;
    insert into public.durak_kod(durak_id,kod) values(did,'1234') on conflict do nothing;
  end loop;
  alter table public.siparis enable trigger siparis_bildir;
end $$;
