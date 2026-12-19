# SMI Studio (WordPress Eklentisi)

[English](README.md) | **Türkçe**

Bir yazıdan paylaşıma hazır sosyal medya görselleri üreten WordPress eklentisi: yazı başına bir kapak ve en fazla üç alıntı kartı (1080×1350, 2× = 2160×2700 PNG). Görseller editörün tarayıcısında çizilir, sunucuya ek yazılım gerekmez; PNG olarak veya tek ZIP olarak indirilir, sunucuda saklanmaz.

> **Durum:** stüdyo çalışıyor: yazı seçin (ya da formu doldurun), kapak ve alıntı kartlarını önizleyin, PNG olarak indirin. Kapak dikey (4:5), kare ve story boyutlarında üretilebilir. Kendi SVG ikonlarınızı yükleyebilir, tüm yazıları birlikte yeniden boyutlandırabilir ve stüdyodaki yerleşimi şablona kaydedebilirsiniz. Her kategori şablonu kendi yerleşimini, yazı boyutlarını ve kapak görünümünü (karartma, renk tonu, parlaklık, kontrast, doygunluk) taşır. Yazı boyutu ayarlanır, başlık ve öğeler sürüklenerek taşınır, ikonlar Lucide kütüphanesinden seçilir, spot önerileri sıralanır. Kapak fotoğrafı otomatik yerleştirilir, yakınlaştırılır ve sürüklenerek kaydırılır; şablonlar **Ayarlar**'dan düzenlenir, dışa/içe aktarılır, tümü ZIP olarak indirilir; ayrıntı için [CHANGELOG](CHANGELOG.md).

## Özellikler

- **Stüdyo:** Bir yazı arayın; başlığı, yazarı, kategorisi, öne çıkan görseli ve alıntı önerileri otomatik dolar. Dilediğinizi değiştirin, en fazla üç spot seçin, önizleyin ve 2160×2700 JPEG (varsayılan, küçük) veya PNG olarak indirin. Her şey tarayıcınızda çizilir; sunucuya hiçbir şey yüklenmez veya kaydedilmez.
- **Spot önerileri:** Yazıdan birebir alınan 250–500 karakterlik pasajlar; eklenti metni asla yeniden yazmaz.
- **Kategori şablonları:** Her yazı kategorisi için ayrı renk, kapak tonu, şerit etiketi ve ikon. Eklentiyle altı hazır kategori gelir (Yazmalar, Haber Yorum, Tercümeler, Forum, Söylemeler, Derlemeler); şablon düzenleyici yol haritasında.
- **Ayarlar:** Marka metni, yazarsız yazılarda gösterilecek ad ve görsel üretebilen roller.
- **İzinler:** Tek bir `smi_studio` yetkisi. Yöneticilerde her zaman vardır; diğer roller yalnızca ayarlarda işaretlenirse alır. Hiçbir rol değiştirilmez.
- **Güncelleme bildirimi:** WordPress, GitHub'daki yeni sürümleri **Eklentiler** ekranında sunar ([Güncellemeler](#güncellemeler)).
- **Türkçe ve İngilizce** arayüz.

## Gereksinimler

- WordPress 7.0 veya üzeri
- PHP 8.3 veya üzeri

## Kurulum

1. [Son sürümden](https://github.com/kinefi/smi-studio/releases/latest) (**Assets** bölümü) `smi-studio-X.Y.Z.zip` dosyasını indirin ve **Eklentiler → Yeni Ekle → Eklenti Yükle** ile yükleyin.
2. **SMI Studio** eklentisini etkinleştirin.
3. **SMI Studio → Ayarlar** bölümünde marka metnini girin ve görsel üretebilecek rolleri seçin.
4. Görselleri **SMI Studio** menüsünden ya da yazı listesindeki **Sosyal medya görselleri** bağlantısından üretin.

## Bilinmesi gerekenler

- Eklentiyi silmek, ayarlardan açıkça istemedikçe ayarlarınızı silmez. Görseller sunucuda saklanmadığı için silinecek başka veri yoktur.
- Spot (alıntı) önerileri her zaman yazıdan birebir alınır; eklenti metni asla yeniden yazmaz.
- Kapak fotoğrafı kendi sitenizden gelmeli (ya da stüdyoda yüklenmeli): başka bir adresten sunulan fotoğrafı tarayıcı çizim için okuyamaz.
- Büyük bir fotoğrafla kapak çizmek ilk seferde bir iki saniye sürer.

## Güncellemeler

Eklenti günde bir kez GitHub'dan `kinefi/smi-studio` deposunun son sürümünü sorar. Kurulu sürümden yeniyse WordPress **Eklentiler** ekranında olağan güncelleme bildirimini gösterir ve tek tıkla güncellersiniz; hiçbir şey kendiliğinden kurulmaz. Yalnızca bu depodaki sürümün `smi-studio-X.Y.Z.zip` dosyası kabul edilir. İstek, User-Agent başlığında eklenti sürümünü ve site adresini gönderir, başka bir şey göndermez. **SMI Studio → Ayarlar** sayfasındaki düğme hemen denetler. Güncelleme yayınlamak için: sürümü artırın, CHANGELOG girişi ekleyin, sonra `git tag vX.Y.Z && git push origin vX.Y.Z` (sürüm akışı ZIP'i oluşturur).

## Geliştirme

```sh
sh tests/run.sh                  # sözdizimi ve testler, WordPress gerekmez
php tools/extract-strings.php    # languages/smi-studio.pot dosyasını yeniler
python3 tools/build-catalog.py   # tools/en_US.py'den İngilizce dosyaları üretir
```

Sürüm yayımlamak için sürüm numarasını ve CHANGELOG'u güncelleyip `vX.Y.Z` biçiminde etiket gönderin.

## Lisans

[GNU General Public License v3.0](LICENSE)
