-- Emojili, çoğaltılmış hazır şablonlar (uygulama boşsa iki tarafta da görünür).
begin;
alter table public.sablon add column if not exists uygulama text check(uygulama in ('musteri','kurye'));
-- emojisiz ilk hazır metinler yenileriyle değişir; yöneticinin kendi yazdıkları kalır
delete from public.sablon where metin in ('Hava koşulları nedeniyle bugün motorlu kurye hizmeti veremiyoruz.','Resmi tatil nedeniyle bugün hizmet vermiyoruz.',
  'Bu hafta gönderilerde indirim var.','Bugün hava yağışlı, yolda dikkatli ol.','Bu saatlerde kazancın daha yüksek, çevrimiçi ol.');
insert into public.sablon(uygulama,baslik,metin) select * from (values
  ('musteri','🌧️ Yağışlı hava','🌧️ Yağışlı hava: teslimatlarda küçük gecikmeler olabilir.'),
  ('musteri','⛈️ Motor hizmeti yok','⛈️ Hava koşulları nedeniyle bugün motorlu kurye veremiyoruz.'),
  ('musteri','❄️ Kar ve buz','❄️ Kar ve buz var, teslimat süreleri uzayabilir.'),
  ('musteri','🚦 Yoğun trafik','🚦 Trafik yoğun, gönderini erkenden ver.'),
  ('musteri','🔥 Yoğunluk','🔥 Şu an yoğunuz, kurye bulmak biraz uzun sürebilir.'),
  ('musteri','⚡ Acil gönderi','⚡ Acelen mi var? Acil gönderin 60 dakikada teslim edilsin.'),
  ('musteri','🎉 İndirim','🎉 Bu hafta gönderilerde indirim var!'),
  ('musteri','🎁 İlk gönderi','🎁 İlk gönderine özel indirim seni bekliyor.'),
  ('musteri','🏖️ Resmi tatil','🏖️ Resmi tatil nedeniyle bugün hizmet vermiyoruz.'),
  ('musteri','🌙 Bayram','🌙 Bayramın kutlu olsun!'),
  ('musteri','🎄 Yılbaşı','🎄 Yeni yılın kutlu olsun!'),
  (null,'🛠️ Bakım çalışması','🛠️ Kısa bir bakım çalışması yapıyoruz.'),
  (null,'📲 Güncelleme','📲 Yenilikler için uygulamayı kapatıp yeniden aç.'),
  ('kurye','💰 Kazanç artışı','💰 Bu saatlerde kazanç daha yüksek, çevrimiçi ol!'),
  ('kurye','📦 Bekleyen iş çok','📦 Bekleyen iş çok, çevrimiçi ol!'),
  ('kurye','🌧️ Yağış uyarısı','🌧️ Yağış var, yolda dikkatli ol.'),
  ('kurye','❄️ Buzlanma','❄️ Buzlanma var, acele etme. Güvenliğin önce gelir.'),
  ('kurye','⛑️ Güvenli sürüş','⛑️ Kaskını tak, güvenli sür.'),
  ('kurye','🚦 Yoğun trafik','🚦 Trafik yoğun, rotanı buna göre planla.'),
  ('kurye','📸 Teslim kanıtı','📸 Teslimatta ad ve fotoğraf almayı unutma.'),
  ('kurye','👏 Teşekkür','👏 Bugün harika iş çıkardınız, teşekkürler!')) v(u,b,m)
  where not exists(select 1 from public.sablon s where s.metin=v.m);
commit;
