// Destek ekranındaki sık sorulan sorular (müşteri ve kurye): kategori → soru → cevap
const oran=(k,v)=>'%'+(S.ayar?.[k]??v);
const SORULAR={
musteri:()=>[
['Gönderi oluşturma',[
['Nasıl gönderi oluştururum?','Alış ve teslim adresini gir, türü ve aracı seç, ne gönderdiğini yaz, fiyatı gör ve onayla.'],
['Birden fazla adrese gönderebilir miyim?','Evet. Adres ekleyip rotayı düzenleyebilirsin.'],
['Paketi siz mi hazırlıyorsunuz?','Hayır. Kurye geldiğinde paket hazır olmalı.']]],
['Ücret ve ödeme',[
['Ücret nasıl hesaplanır?','Açılış ücreti ve mesafeye göre belirlenir. Teslimat türü, araç, ek adres, saat ve ilçe tutarı değiştirebilir.'],
['Ücreti ne zaman görürüm?','Gönderiyi oluşturmadan önce toplam tutar ekranda gösterilir.'],
['Ödemeyi nasıl yaparım?','Ücret kuryeye nakit ödenir. Uygulamada kartla ödeme bulunmamaktadır.'],
['İndirim kodu nasıl kullanılır?','Gönderi oluştururken indirim kodu alanına yazılır; indirimli tutar onaydan önce görünür.']]],
['Teslimat',[
['Teslimat ne kadar sürer?','Normal gönderi, kurye işi aldıktan sonra 3 saat içinde; acil gönderi 60 dakika içinde teslim edilir. Süreler tahminidir, trafik ve havaya göre değişebilir.'],
['Kurye kapıda ne kadar bekler?','Her adreste 15 dakika ücretsiz. Sonrası dakikası 5₺, adres başına en çok 75₺.'],
['Kuryeyi nasıl tanırım?','Adı gönderi ekranında görünür; kapıda adını sor.'],
['Aynı gün seçeneği nedir?','Saat 13:00’e kadar verilen gönderiler 18:00’e kadar, indirimli olarak teslim edilir.'],
['İleri tarihli gönderi verebilir miyim?','Evet. Gün ve saat seçerek gönderi oluşturabilirsiniz.'],
['Hangi araçla ne taşınır?','Motor: en çok 20 kg ve 40×40×40 cm. Araba: en çok 200 kg. Acil gönderi yalnız motorla yapılır.'],
['Teslimatı kimin aldığını nasıl görürüm?','Teslim alan kişinin adı soyadı ve teslimat fotoğrafı Gönderiler ekranında yer alır.'],
['Alıcıya ulaşılamazsa ne olur?','Gönderi ücreti tahsil edilir. Paket ertesi gün ek ücret alınmadan size iade edilir.']]],
['İptal ve değişiklik',[
['Gönderimi iptal edebilir miyim?','Paket kuryeye teslim edilene kadar uygulamadan ücretsiz iptal edebilirsiniz.'],
['Paket alındıktan sonra iptal olur mu?','Hayır. Paket alındıktan sonra gönderi iptal edilemez; sorun için destekle yazışınız.'],
['Adresi sonradan değiştirebilir miyim?','Destekten yazınız. Değişiklik ücreti etkileyebilir.'],
['Kurye işi bırakırsa ne olur?','Gönderiniz yeniden açık işlere düşer ve başka bir kurye alabilir.'],
['Aynı gönderiyi tekrar verebilir miyim?','Evet. “Yeni” ekranının en üstündeki “Son gönderi” satırına ya da “Diğerleri”ne dokunun.']]],
['İşletme hesabı',[
['İşletme hesabı nasıl açılır?','Profil sayfasında “İşletme hesabı”na gir; unvan, vergi numarası ve vergi dairesiyle başvur. Onaylanınca açılır.'],
['Her gönderide nakit ödenir mi?','Hayır. Onaylı işletmede ücretler hesaba yazılır ve haftalık toplu ödenir.'],
['Borcumu nereden görürüm?','“İşletme hesabı” ekranında “Ödenecek tutar” yazar.'],
['Tek gönderide kaç adres olabilir?','50 teslimat adresine kadar.'],
['Her gün aynı gönderiyi verebilir miyim?','Evet. Teslim edilen gönderide “Her gün tekrarla”yı seç, saatini belirle. En çok 10 tekrar olabilir.'],
['İşletmelere fatura kesilir mi?','Evet. Haftada tek fatura düzenlenir ve ücrete %20 KDV eklenir. Bireysel gönderide ödeme kuryeye nakit yapılır.']]],
['Güvenlik ve hesap',[
['Paketim kaybolur veya hasar görürse?','Gönderiyi oluştururken yazılan ürün değeri kadar, en çok 20.000₺ karşılanır. Güvence bedeli değerin %1,6’sıdır; değer yazılmadıysa güvence yoktur. Değer belgeyle gösterilmeli ve teslimattan sonra 24 saat içinde bildirilmelidir. Para, mücevher ve yasaklı ürünler kapsam dışıdır.'],
['Ne gönderilemez?','“Gönderilemeyecek ürünler” listesindeki hiçbir ürün gönderilemez.'],
['Telefon numaramı kim görür?','Süren işte kurye görür; iş tamamlanınca numara gizlenir.'],
['Kurye ne zaman atanır?','Gönderiniz açık işlere düşer; bir kurye aldığında adı ekranda görünür.'],
['Kuryeyi değerlendirebilir miyim?','Evet. Teslimattan sonra yıldız ve yorum verebilirsiniz.'],
['Hesabımı nasıl silerim?','Profil ekranından hesabınızı silebilir veya destekten talep edebilirsiniz.']]]],
kurye:()=>[
['Başlarken',[
['Nasıl kurye olurum?','Kayıt ol, belgelerini yükle, onay bekle.'],
['Hangi belgeler gerekli?','Kimlik, adli sicil, vergi levhası, sürücü belgesi, ruhsat.'],
['İşi nasıl alırım?','Çevrimiçi ol, listeden işi seç, al.']]],
['Ücret, komisyon ve bakiye',[
['Bir işten ne kazanırım?','İş listesinde ücretin altında “Sana kalan” tutarı gösterilir.'],
['Bakiyeme nasıl yükleme yaparım?','Bakiyene nakit yükle, komisyon ondan düşer. Kazanç sayfasında “Bakiye yükle”ye dokun, destekten yaz ve nakdi ver.'],
['Komisyon ne zaman kesilir?','İşi aldığınızda bakiyenizden düşer; iş iptal edilirse iade edilir.'],
['Komisyon oranı nedir?',`Güncel oranlar: normal işte ${oran('komisyon',15)}, acil işte ${oran('acil_komisyon',5)}, işletme işinde ${oran('isletme_komisyon',10)}.`],
['Bakiyem en fazla ne kadar eksiye düşer?','En fazla eksi 100₺. Yükleme için destekle yazışınız.'],
['İşletme işlerinde ödemem ne zaman yapılır?','Ücreti Peyk tahsil eder; payınız teslimattan sonra bakiyenize yansır ve haftanın son günü (Pazar) size ödenir.']]],
['Çalışma şekli',[
['Aynı anda kaç iş alabilirim?','En fazla 1 acil, 2 tane 3 saatlik ve 5 aynı gün (toplam 8). İleri tarihli işler ayrıca en fazla 9.'],
['Acil işi ne zaman alabilirim?','Motokuryeyseniz ve elinizde en fazla 2 iş varsa. Acil iş bitene kadar yalnız gün içi ve ileri tarihli iş alabilirsiniz.'],
['Teslim süresi ne zaman başlar?','İşi aldığınız anda: 3 saatlik işte 3 saat, acil işte 60 dakika. Aynı gün işler 18:00’e kadar teslim edilir.'],
['“Adresten çok uzaktasınız” yazıyorsa?','“Adrese geldim”, teslim alma ve teslimat yalnız adrese yaklaşınca çalışır. Adresteysen ve konum yanlışsa desteğe yaz.'],
['Gönderici hazır değilse?','“Adrese geldim” de. 15 dakika ücretsiz beklenir; sonra dakikası 5₺, en çok 75₺. Ulaşamıyorsan “Ulaşamıyorum” düğmesine bas.'],
['Paket yazılandan büyük ya da kötü paketlenmişse?','Alma, fotoğrafını destekten gönder.'],
['Gecikeceksem?','Destekten hemen bildir.'],
['Ücreti alamazsam?','Aynı gün destekten bildir.'],
['Paket hasarlıysa?','Teslim etmeden fotoğrafla ve bildir.'],
['Teslimatı nasıl tamamlarım?','Alımda teslim edenin, teslimatta teslim alanın adı soyadı ve bir fotoğraf gerekir.'],
['Çalışma kuralları nelerdir?','Trafik kurallarına uyunuz, yasaklı ürün taşımayınız, paketi açmayınız, müşteri bilgisini yalnız teslimat için kullanınız.']]],
['İptal ve sorunlar',[
['Aldığım işi bırakabilir miyim?','Paketi almadan önce “İşi bırak” ile bırakabilirsiniz.'],
['İş bırakmanın cezası var mı?',(S.ayar?.birakma_ceza??100)?`Evet. Her bırakmada bakiyenizden ${S.ayar?.birakma_ceza??100}₺ düşer. Arıza ya da kazada fotoğrafla bildirirsen ve onaylanırsa kesilmez.`:'Şu an bırakma cezası uygulanmıyor.'],
['Kaza ya da arıza olursa?','Önce kendini güvene al. “İşi bırak” ekranında nedeni seçip fotoğraf ekle; onaylanırsa ceza alınmaz.'],
['Paketi aldıktan sonra bırakabilir miyim?','Hayır. Paket teslim edilmelidir; sorun varsa destekle yazışınız.'],
['Alıcıya ulaşamazsam ne yapmalıyım?','“Ulaşamıyorum” düğmesine bas; destek ekranı açılır. Paketi ertesi gün gönderene iade edersiniz; duruma göre komisyon indirimi veya telafi uygulanabilir.'],
['Müşteri gönderiyi iptal ederse?','Kesilen komisyon bakiyenize iade edilir.'],
['Teslimatı tamamlayamıyorum, ne yapmalıyım?','Tarayıcının kamera iznini kontrol ediniz; sorun sürerse destekle yazışınız.']]],
['Hesap, belgeler ve konum',[
['Hesabım ne zaman açılır?','Beş belge tamamlanıp yönetici onayladıktan sonra.'],
['Faturayı kim keser?','Bağımsız çalıştığınız için faturayı kendi şirketinizden düzenlersiniz; ayrıntı için muhasebecinize danışınız.'],
['Konumum ne zaman paylaşılır?','Uygulama açıkken: çevrimiçiyken operasyon görür; aktif işte ilgili müşteri de görür. Telefon ayarlarından tarayıcıya konum izni veriniz.'],
['Belgelerimi kim görür?','Yalnız siz ve yönetici.'],
['Müşterinin telefonu neden gizlendi?','İş tamamlandığında numaralar gizlenir.']]]]};
const acikSoru=new Set();
document.addEventListener('toggle',e=>{const k=e.target.dataset?.sss;if(k)acikSoru[e.target.open?'add':'delete'](k)},true);
const ackapa=(k,baslik,ic,sinif)=>`<details class="${sinif}" data-sss="${k}"${acikSoru.has(k)?' open':''}><summary>${baslik}</summary>${ic}</details>`;
const NASIL={
musteri:['Alış ve teslim adresini gir.','Teslimat türünü ve aracı seç, ne gönderdiğini yaz.','Fiyatı gör, gönderiyi oluştur.','Kurye işi alınca adı ve yeri ekranda görünür.','Paketi hazır tut; ücreti nakit öde.','Teslim alanın adı ve fotoğraf Gönderiler ekranında.'],
kurye:['Belgelerini yükle, onay bekle.','Bakiyene nakit yükle, komisyon ondan düşer. Kazanç sayfasında “Bakiye yükle”.','Çevrimiçi ol, listeden işi seç ve al.','Alım adresine git, “Adrese geldim” de.','Teslim edenin adını yaz, fotoğraf çek.','Teslimat adresine git, aynı şekilde tamamla.','Ulaşamazsan “Ulaşamıyorum”, arıza ya da kazada “İşi bırak”.']};
const nasilKart=()=>ackapa('nasil','<b>Nasıl kullanılır?</b>',`<ol class="nasil">${NASIL[APP.ad].map(x=>`<li>${x}</li>`).join('')}</ol>`,'card');
const DESTEK_SAATI='<span class="mut">Destek saatleri: 08.00 – 20.00</span>';
const sssListe=()=>nasilKart()+SORULAR[APP.ad]().map(([kat,l],i)=>ackapa(i,`<b>${kat}</b>`,l.map(([s,c],j)=>ackapa(i+'.'+j,s,`<p class="mut">${c}</p>`,'soru')).join(''),'card')).join('');
