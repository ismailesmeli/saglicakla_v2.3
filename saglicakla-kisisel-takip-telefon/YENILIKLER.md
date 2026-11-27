# SağlıcakLA — yeni sürümde neler değişti

Bu sürüm aynı kayıtları (aynı `localStorage` anahtarı: `saglicakla-modern-v1`) kullanır,
yani mevcut öğün/su/alışkanlık geçmişin kaybolmaz.

## Tasarım
- **Yeni tasarım dili:** yumuşak kırık beyaz zemin, katmanlı kartlar, ince kenarlıklar,
  yumuşak gölgeler, yuvarlatılmış köşeler ve hafif ambiyans ışıması.
- **Okunabilir tipografi:** eski sürümde arayüzün büyük kısmı 9–11 px'ti; artık gövde
  14,5 px, etiketler 10–12 px, başlıklar Manrope ile 19–34 px.
- **Tek ikon dili:** unicode simgeler (◫ ◉ ↗ ✓ ▥ ☼ ⚙ ⌕) yerine 24 px çizgi ikon seti;
  tümü tek bir SVG sprite içinde, tema rengini takip eder.
- **İki tema:** açık ve koyu görünüm baştan sona yeniden dengelendi (kontrast, gölge,
  su bardağı ve grafik renkleri). İlk açılışta sistem tercihi okunur.
- **Hareket:** kalori halkası ve çubuklar yumuşak animasyonla dolar, sayılar sayarak
  güncellenir, kartlar hover'da hafifçe yükselir, diyaloglar yay efektiyle açılır.
  `prefers-reduced-motion` açıksa tüm animasyonlar kapanır.

## Yeni / geliştirilmiş özellikler
- **Spor hareket ayarları:** her katalog hareketinden açılan kayıtta set/tekrar/ağırlık yanında dinlenme süresi, tempo ve RIR seçilebilir; ayarlar antrenman geçmişinde görünür.
- **Hareket verimliliği ayrıntısı:** puan, bölge sıralaması, ekipman, seviye ve uygun form ipucu hareket detayında açıklanır.
- **Yemek adından AI tahmini:** Gemini veya Grok yemek adını kalori ve makrolara çevirip öğün formunu doldurur; değerleri kontrol edip kaydedebilirsin.
- **Gemini/Grok ayarları:** sağlayıcı seçimi ve iki ayrı anahtar ayarlardan yönetilir; anahtarlar JSON yedeğine alınmaz.
- **Geçmiş gün gezinmesi:** üst barda ‹ › okları, tarih seçici ve “Bugüne dön” düğmesi.
- **“Bugünün ilerlemesi” çubuğu:** kalori + su + adım + alışkanlık ortalaması tek bakışta.
- **Su takibi:** bardak görseli, tıklanabilir bardak noktaları, azaltma düğmesi,
  hedefe ulaşınca kutlama bildirimi.
- **Silme yerine geri alma:** öğün veya alışkanlık silindiğinde bildirimde “Geri al”
  düğmesi çıkar (eski sürümdeki `confirm` penceresi kaldırıldı).
- **Hafta özeti:** hareket panelinde “gün hareket / dakika / günlük ortalama”.
- **Akıllı öğün simgeleri:** öğün adına göre otomatik emoji (yumurta → 🍳, salata → 🥗…).
- **Klavye kısayolları:** 1–5 bölüm, N yeni öğün, W su, T tema, ←/→ gün.
- **Mobil alt menü:** telefonda menü artık erişilebilir (eski sürümde kenar çubuğu
  tamamen gizleniyor ve gezinme imkânsız kalıyordu).
- **Boş durum tasarımları:** öğün listesi, arama sonucu ve alışkanlıklar için anlaşılır
  yönlendirici ekranlar.

## Düzeltilen hatalar
- **Sayfa açılışında betik hatası:** eski `app.js`, HTML'de bulunmayan `#shortDate`
  öğesine yazmaya çalışıp hata fırlatıyordu. Bu yüzden ilk açılışta `render()` hiç
  çalışmıyor, ekran sabit/boş kalıyordu. Artık öğe var ve render akışı sağlam.
- Makro hedefleri `nth-of-type` sırasına bağlıydı (DOM değişince bozulurdu); artık
  doğrudan kimliklerle güncelleniyor.
- Tarih seçicide bugünden ileri gitme engeli, geçersiz tarih girişi ve 30 bardak üstü
  su gibi sınırlar eklendi.
- Silinen öğün/alışkanlık dizin hatası (silme sonrası yanlış kaydın bozulması) giderildi.
- `crypto.randomUUID` bulunmayan ortamlar için kimlik üretimine yedek eklendi.
- JSON geri yüklemede eski `apiKey` korunuyor, eksik öğün kimlikleri tamamlanıyor.
- Yedek indirmede güncel gün verisinin dosyaya yazılması garanti edildi.

## Gemini fotoğraf tahmini
- `interactions` uç noktası yerine belgelenmiş `models/{model}:generateContent` akışı
  kullanılıyor (`response_mime_type: application/json`).
- Yanıt JSON'u kod bloğu içinde gelse bile ayrıştırılır; hata mesajları Türkçeleştirildi.
- Model adı `app.js` içindeki `GEMINI_MODEL` sabitinden değiştirilebilir.

## Dosyalar
- `style.css` tamamen yeniden yazıldı, bölüm başlıklarıyla yorumlandı.
- `enhancements.css` kaldırıldı; tüm stiller tek dosyada.
- `app.js` sıfırdan, okunur biçimde yazıldı (bölüm bölüm yorumlu).
- `index.html` erişilebilirlik etiketleri (aria) ve anlamlı başlık yapısıyla güncellendi.
