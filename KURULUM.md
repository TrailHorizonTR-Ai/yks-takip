# YKS Takip — Kurulum

Uygulama iki ücretsiz hizmetle çalışır:

- **Supabase:** hesaplar ve veriler (görevler, çalışma kayıtları, denemeler)
- **GitHub Pages:** sitenin yayınlandığı adres (örnek: `https://kullaniciadin.github.io/yks-takip/`)

Kurulum yaklaşık 15 dakika sürer.

---

## 1. Supabase projesini hazırla

1. https://supabase.com/dashboard adresine gir, **New project** de.
   - İsim: `yks-takip`
   - Veritabanı şifresi: güçlü bir şifre seç ve bir yere kaydet.
   - Region (bölge): **Central EU (Frankfurt)** Türkiye'ye en yakın seçenek.
2. Proje açılınca sol menüden **SQL Editor** → **New query** yolunu izle.
3. `schema.sql` dosyasının tamamını kopyalayıp buraya yapıştır ve **Run** de. "Success" yazısı görmelisin.
4. Sol menüden **Project Settings → API** sayfasına git (bazı sürümlerde üstteki **Connect** düğmesi). Buradaki iki bilgiyi kopyala:
   - **Project URL**: `https://xxxx.supabase.co`
   - **anon public** anahtarı: uzun bir metin
5. `config.js` dosyasını aç ve bu iki bilgiyi yapıştır:

   ```js
   export const SUPABASE_URL = 'https://xxxx.supabase.co';
   export const SUPABASE_ANON_KEY = 'eyJhbGciOi...';
   ```

   > Sayfada **service_role** adında başka bir anahtar da var. O anahtarı asla kullanma. anon anahtarının sitede görünmesinde sakınca yok; verileri `schema.sql` içindeki erişim kuralları korur.

## 2. GitHub Pages'te yayınla

1. GitHub'da **New repository** de.
   - İsim: `yks-takip`
   - **Public** seç. Ücretsiz hesapta GitHub Pages yalnızca açık depolarda çalışır. Kodun herkese açık olması sorun değil, çünkü veriler Supabase'te ve şifreyle korunuyor.
2. Depo sayfasında **Add file → Upload files** de. Bu klasördeki her şeyi sürükleyip bırak (`icons` klasörü dahil), sonra **Commit changes** de.
3. **Settings → Pages** sayfasına git. **Source** olarak "Deploy from a branch" seç. **Branch** olarak `main` ve `/ (root)` seç, **Save** de.
4. 1–2 dakika sonra sayfanın üstünde site adresi görünür: `https://kullaniciadin.github.io/yks-takip/`

## 3. Site adresini Supabase'e tanıt

E-posta onay ve şifre sıfırlama bağlantılarının doğru adrese gitmesi için bu adım gerekli.

1. Supabase'te **Authentication → URL Configuration** sayfasına git.
2. **Site URL** alanına site adresini yaz: `https://kullaniciadin.github.io/yks-takip/`
3. **Redirect URLs** listesine aynı adresi ekle ve kaydet.

**İsteğe bağlı:** Supabase'in yerleşik e-posta gönderimi saatte yalnızca birkaç e-postayla sınırlı. Üç kişilik bir kullanım için bu yeterli. Yine de e-posta onayıyla uğraşmak istemezsen **Authentication → Sign In / Providers → Email** altındaki **Confirm email** ayarını kapatabilirsin. O zaman kayıt olan kişi onay beklemeden doğrudan giriş yapar.

## 4. Hesapları oluştur

**Sen (koç):**
1. Siteyi aç, **Hesap oluştur** de ve rol olarak **Koç / Öğretmen** seç.
2. E-postandaki bağlantıyla hesabını onayla, sonra giriş yap.
3. **Yeni öğrenci** bölümünde öğrencinin adını yaz. Uygulama 6 haneli bir **aile kodu** verir.
4. Öğrenciye gir, **Görevler** sekmesini aç ve **Hazır YKS planını yükle** de. 26 haftalık mezun planının bütün görevleri eklenir. Görevleri bu ekrandan düzenleyebilir, silebilir veya yenisini ekleyebilirsin.

**Öğrenci ve veli (iPhone / iPad):**
1. Site adresini **Safari**'de açar.
2. **Hesap oluştur** der ve rolünü seçer (Öğrenci veya Veli).
3. E-postasını onaylayıp giriş yapar ve aile kodunu girer.
4. Safari'de **Paylaş** düğmesine, sonra **Ana Ekrana Ekle**'ye dokunur. Uygulama, simgesi ana ekranda olan normal bir uygulama gibi tam ekran açılır.

Bir ailede yalnızca bir öğrenci hesabı olabilir. Veli sayısı sınırsız.

---

## Kim neyi görür?

| | Öğrenci | Veli | Koç |
|---|---|---|---|
| Bu haftanın görevleri | Görür, işaretler | Özet olarak görür | Görür, düzenler |
| Gelecek haftalar | Görür | Hafta hafta geçebilir | Görür, düzenler |
| Çalışma kaydı (saat, ders, soru) | Girer, siler | Gün gün görür | Gün gün görür |
| Deneme sonuçları | Girer, siler | Görür | Görür |
| Aile kodu | — | — | Görür, paylaşır |

Her kişi yalnızca kendi ailesinin verisini görebilir. Bu kural veritabanı düzeyinde uygulanır.

## Sık sorulanlar

**Ücretli mi?** Supabase ve GitHub Pages'in ücretsiz planları bu kullanım için yeterli. Supabase, ücretsiz projeleri bir süre hiç kullanılmazsa duraklatabiliyor. Öğrenci her gün giriş yapacağı için bu sorun olmaz. Proje duraklatılırsa Supabase panelinden tek tıkla yeniden açılır.

**Kodu değiştirdim, ne yapmalıyım?** Değişen dosyayı GitHub'a yeniden yükle. Site 1–2 dakika içinde güncellenir.

**Yeni bir öğrenci eklemek istiyorum.** Koç ekranında **Yeni öğrenci** de. Her öğrencinin ayrı aile kodu olur.

**Şifremi unuttum.** Giriş ekranında **Şifremi unuttum** de. Sıfırlama bağlantısı e-postana gelir.

## Dosyalar

| Dosya | Ne işe yarar |
|---|---|
| `index.html`, `app.js`, `styles.css` | Uygulamanın kendisi |
| `config.js` | Supabase adresi ve anon anahtarı |
| `plan.js` | Hazır 26 haftalık plan; düzenlenebilir |
| `schema.sql` | Veritabanı tabloları ve erişim kuralları (Supabase'te bir kez çalıştırılır) |
| `manifest.json`, `icons/` | Ana ekran simgesi ve tam ekran görünüm |
