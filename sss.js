// Destek ekranındaki sık sorulan sorular (müşteri ve kurye): kategori → soru → cevap
const oran=(k,v)=>'%'+(S.ayar?.[k]??v);
const SORULAR={
musteri:()=>[
['Ücret ve ödeme',[
['Ücret nasıl hesaplanır?','Açılış ücreti ve mesafeye göre belirlenir. Teslimat türü, araç, ek adres, saat ve ilçe tutarı değiştirebilir.'],
['Ücreti ne zaman görürüm?','Gönderiyi oluşturmadan önce toplam tutar ekranda gösterilir.'],
['Ödemeyi nasıl yaparım?','Ücret kuryeye nakit ödenir. Uygulamada kartla ödeme bulunmamaktadır.'],
['İşletme hesabının farkı nedir?','Onaylı işletmeler gönderi ücretlerini haftalık toplu olarak öder.'],
['İndirim kodu nasıl kullanılır?','Gönderi oluştururken indirim kodu alanına yazılır; indirimli tutar onaydan önce görünür.'],
['İşletmelere fatura kesilir mi?','Evet. Haftalık tek fatura düzenlenir ve ücrete %20 KDV eklenir.']]],
['Teslimat',[
['Teslimat ne kadar sürer?','Normal gönderi, kurye işi aldıktan sonra 3 saat içinde; acil gönderi 60 dakika içinde teslim edilir.'],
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
['Aynı gönderiyi tekrar verebilir miyim?','Evet. Tamamlanan gönderide “Aynısını tekrar gönder” seçeneğini kullanabilirsiniz.']]],
['Güvenlik ve hesap',[
['Paketim kaybolur veya hasar görürse?','Gönderiyi oluştururken yazılan ürün değeri kadar, en çok 20.000₺ karşılanır. Güvence bedeli değerin %1,6’sıdır; değer yazılmadıysa güvence yoktur. Değer belgeyle gösterilmeli ve teslimattan sonra 24 saat içinde bildirilmelidir. Para, mücevher ve yasaklı ürünler kapsam dışıdır.'],
['Ne gönderilemez?','“Gönderilemeyecek ürünler” listesindeki hiçbir ürün gönderilemez.'],
['Telefon numaramı kim görür?','Süren işte kurye görür; iş tamamlanınca numara gizlenir.'],
['Kurye ne zaman atanır?','Gönderiniz açık işlere düşer; bir kurye aldığında adı ekranda görünür.'],
['Kuryeyi değerlendirebilir miyim?','Evet. Teslimattan sonra yıldız ve yorum verebilirsiniz.'],
['Hesabımı nasıl silerim?','Profil ekranından hesabınızı silebilir veya destekten talep edebilirsiniz.']]]],
kurye:()=>[
['Ücret, komisyon ve bakiye',[
['Bir işten ne kazanırım?','İş listesinde ücretin altında “Sana kalan” tutarı gösterilir.'],
['Komisyon ne zaman kesilir?','İşi aldığınızda bakiyenizden düşer; iş iptal edilirse iade edilir.'],
['Komisyon oranı nedir?',`Güncel oranlar: normal işte ${oran('komisyon',15)}, acil işte ${oran('acil_komisyon',5)}, işletme işinde ${oran('isletme_komisyon',10)}.`],
['Bakiyem en fazla ne kadar eksiye düşer?','En fazla eksi 100₺. Yükleme için destekle yazışınız.'],
['İşletme işlerinde ödemem ne zaman yapılır?','Ücreti Peyk tahsil eder; payınız teslimattan sonra bakiyenize yansır ve haftanın son günü (Pazar) size ödenir.']]],
['Çalışma şekli',[
['Aynı anda kaç iş alabilirim?','En fazla 1 acil, 2 tane 3 saatlik ve 5 aynı gün (toplam 8). İleri tarihli işler ayrıca en fazla 9.'],
['Acil işi ne zaman alabilirim?','Motokuryeyseniz ve elinizde en fazla 2 iş varsa. Acil iş bitene kadar yalnız gün içi ve ileri tarihli iş alabilirsiniz.'],
['Teslim süresi ne zaman başlar?','İşi aldığınız anda: 3 saatlik işte 3 saat, acil işte 60 dakika. Aynı gün işler 18:00’e kadar teslim edilir.'],
['Teslimatı nasıl tamamlarım?','Alımda teslim edenin, teslimatta teslim alanın adı soyadı ve bir fotoğraf gerekir.'],
['Çalışma kuralları nelerdir?','Trafik kurallarına uyunuz, yasaklı ürün taşımayınız, paketi açmayınız, müşteri bilgisini yalnız teslimat için kullanınız.']]],
['İptal ve sorunlar',[
['Aldığım işi bırakabilir miyim?','Paketi almadan önce “İşi bırak” ile bırakabilirsiniz.'],
['İş bırakmanın cezası var mı?',(S.ayar?.birakma_ceza??100)?`Evet. Her bırakmada bakiyenizden ${S.ayar?.birakma_ceza??100}₺ düşer.`:'Şu an bırakma cezası uygulanmıyor.'],
['Paketi aldıktan sonra bırakabilir miyim?','Hayır. Paket teslim edilmelidir; sorun varsa destekle yazışınız.'],
['Alıcıya ulaşamazsam ne yapmalıyım?','Destekten yazınız. Paketi ertesi gün gönderene iade edersiniz; duruma göre komisyon indirimi veya telafi uygulanabilir.'],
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
const sssListe=()=>SORULAR[APP.ad]().map(([kat,l],i)=>ackapa(i,`<b>${kat}</b>`,l.map(([s,c],j)=>ackapa(i+'.'+j,s,`<p class="mut">${c}</p>`,'soru')).join(''),'card')).join('');
