// Destek ve bilgi yazıları
const YAZI=[
['fatura','Nasıl fatura keserim?','Teslimat hizmetinin faturasını kendi şahıs şirketinden kesersin. Hangi belgeyi, kime ve ne zaman düzenleyeceğini muhasebecine sor.'],
['komisyon','Bakiye ve komisyon','Komisyon, işi aldığında bakiyenden düşer; iş iptal olursa geri döner. Bakiyen en fazla eksi 100 liraya inebilir. Yükleme için ödemeyi operasyonla anlaştığın yoldan yap; operasyon bakiyene ekler. Bakiyeni Profil ekranında görürsün.'],
['iptal','Gönderi iptalleri','Paketi almadan önce Aktif ekranındaki “İşi bırak” ile bırakabilirsin; her bırakmada bakiyenden 100 ₺ ceza düşer ve istatistiklerine işlenir. Paketi aldıysan iş bırakılamaz; alıcıya ulaşamazsan destekten yaz. Müşteri, paketi sana teslim edene kadar gönderiyi iptal edebilir.'],
['kapanmiyor','Gönderiyi sonlandıramıyorum','Alımda teslim edenin, teslimatta teslim alanın adı soyadı ve bir fotoğraf gerekir. Kamera açılmıyorsa tarayıcının kamera iznini kontrol et; olmazsa destekten yaz.'],
['konum','Konum ayarları','Telefon ayarlarından tarayıcı için konum iznini aç. Üzerinde aktif iş varken, uygulama açıkken konumun sunucuya gönderilir; yalnız o işin müşterisi ve operasyon görebilir. Uygulama kapalıyken gönderilmez.'],
['kural','Çalışma kuralları','Aynı anda en fazla 1 acil, 2 normal ve 5 gün içi iş alabilirsin (toplam 8). İleri tarihli işler ayrıdır: en fazla 9. Acil işi elinde en fazla 2 iş varken alırsın; acil bitene kadar yalnız gün içi ve ileri tarihli iş alabilirsin. Trafik kurallarına uy. Yasaklı ürün taşıma, şüphede destekten yaz. Paketi açma. Müşteri bilgisini yalnızca teslimat için kullan.']];
const yaziListe=()=>`<div class="liste">${YAZI.map(([k,t])=>`<button data-a="alt" data-id="y:${k}">${t}<span>›</span></button>`).join('')}</div>`;
const destekEkran=()=>ust('Destek')+`<main class="is"><h1>Merhaba! Nasıl yardımcı olabiliriz?</h1>${btn('alt','Mesajlar',1,'mesajlar')}<b>Yardım yazıları</b>${yaziListe()}</main>`;
const bilgiEkran=()=>geri('Bilgi ve kurallar')+`<main>${yaziListe()}${btn('alt','Hata bildir',0,'mesajlar')}<span class="mut">Peyk Kurye · deneme sürümü. Gerçek kişi bilgisi girme.</span></main>`;
const yaziEkran=k=>{const y=YAZI.find(x=>x[0]===k);return geri(y[1])+`<main><div class="card">${y[2]}</div>${btn('alt','Destekle yazış',1,'mesajlar')}</main>`};
