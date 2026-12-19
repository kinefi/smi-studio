<?php

declare(strict_types=1);

namespace SmiStudio;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final readonly class Assets {
	public function register(): void {
		add_action( 'admin_enqueue_scripts', [ $this, 'enqueue' ] );
	}

	public function enqueue( string $hook ): void {
		if ( '' !== AdminMenu::$settings_hook && AdminMenu::$settings_hook === $hook ) {
			$this->enqueue_settings();
			return;
		}
		if ( '' === AdminMenu::$studio_hook || AdminMenu::$studio_hook !== $hook ) {
			return;
		}

		wp_enqueue_style( 'smi-studio-fonts', SMI_PLUGIN_URL . 'assets/fonts/fonts.css', [], SMI_VERSION );
		wp_enqueue_style( 'smi-studio', SMI_PLUGIN_URL . 'assets/css/studio.css', [ 'smi-studio-fonts' ], SMI_VERSION );
		wp_enqueue_script( 'smi-studio', SMI_PLUGIN_URL . 'assets/js/studio.js', [], SMI_VERSION, true );
		wp_enqueue_script( 'smi-studio-zip', SMI_PLUGIN_URL . 'assets/js/zip.js', [], SMI_VERSION, true );
		wp_enqueue_script( 'smi-studio-renderer', SMI_PLUGIN_URL . 'assets/js/renderer.js', [ 'smi-studio' ], SMI_VERSION, true );
		wp_enqueue_script( 'smi-studio-app', SMI_PLUGIN_URL . 'assets/js/app.js', [ 'smi-studio', 'smi-studio-zip', 'smi-studio-renderer' ], SMI_VERSION, true );
		wp_add_inline_script( 'smi-studio', 'window.smiStudioConfig = ' . wp_json_encode( self::config() ) . ';', 'before' );
	}

	private function enqueue_settings(): void {
		wp_enqueue_media();
		wp_enqueue_style( 'smi-studio-fonts', SMI_PLUGIN_URL . 'assets/fonts/fonts.css', [], SMI_VERSION );
		wp_enqueue_style( 'smi-studio', SMI_PLUGIN_URL . 'assets/css/studio.css', [ 'smi-studio-fonts' ], SMI_VERSION );
		wp_enqueue_script( 'smi-studio', SMI_PLUGIN_URL . 'assets/js/studio.js', [], SMI_VERSION, true );
		wp_enqueue_script( 'smi-studio-renderer', SMI_PLUGIN_URL . 'assets/js/renderer.js', [ 'smi-studio' ], SMI_VERSION, true );
		wp_enqueue_script( 'smi-studio-layout', SMI_PLUGIN_URL . 'assets/js/layout.js', [ 'smi-studio-renderer', 'smi-studio-settings' ], SMI_VERSION, true );
		wp_enqueue_script( 'smi-studio-settings', SMI_PLUGIN_URL . 'assets/js/settings.js', [ 'jquery', 'smi-studio-renderer' ], SMI_VERSION, true );
		$settings = Settings::get();
		wp_add_inline_script(
			'smi-studio-settings',
			'window.smiSettingsConfig = ' . wp_json_encode(
				[
					'icons'    => Categories::icons(),
					'brand'    => (string) $settings['brand_name'],
					'byline'   => (string) $settings['byline_fallback'],
					'logoUrl'  => ! empty( $settings['logo_id'] ) ? (string) wp_get_attachment_image_url( (int) $settings['logo_id'], 'full' ) : '',
					'maskUrl'  => SMI_PLUGIN_URL . 'assets/img/frame-mask.png',
					'max'      => Categories::MAX,
					'maxCustom' => Categories::MAX_CUSTOM_ICONS,
					'siteCats' => Categories::defaults(),
					'commonLayout' => Categories::common_layout(),
					'i18n'     => [
						'lookHeading' => __( 'Görünüm (karartma, renk tonu, fotoğraf)', 'smi-studio' ),
						'lookDim' => __( 'Karartma', 'smi-studio' ),
						'lookTone' => __( 'Renk tonu', 'smi-studio' ),
						'lookBrightness' => __( 'Parlaklık', 'smi-studio' ),
						'lookContrast' => __( 'Kontrast', 'smi-studio' ),
						'lookSaturate' => __( 'Doygunluk', 'smi-studio' ),
						'tabCover'    => __( 'Kapak', 'smi-studio' ),
						'tabSpotCard' => __( 'Alıntı kartı', 'smi-studio' ),
						'focusAuto'   => __( 'Otomatik', 'smi-studio' ),
						'resetBtn'    => __( 'Sıfırla', 'smi-studio' ),
						'textSize'    => __( 'Yazı boyutu', 'smi-studio' ),
						'resetPos'    => __( 'Konumları sıfırla', 'smi-studio' ),
						'saveLayout'  => __( 'Yerleşimi uygula', 'smi-studio' ),
						'cancel'      => __( 'Vazgeç', 'smi-studio' ),
						'editLayout'  => __( 'Yerleşimi düzenle', 'smi-studio' ),
						'layoutCustom' => __( 'Özel yerleşim', 'smi-studio' ),
						'layoutCommon' => __( 'Ortak yerleşim', 'smi-studio' ),
						'layoutBack'  => __( 'Ortak yerleşime dön', 'smi-studio' ),
						'commonName'  => __( 'Ortak yerleşim (tüm şablonlar)', 'smi-studio' ),
						'layoutHint'  => __( 'Başlığı, rozeti, markayı, yazar satırını (kapakta) ve alıntı metnini (kartta) sürükleyin. Yaptığınız yerleşim, bu kategorideki yazıların başlangıç noktası olur; stüdyoda her yazı için ayrıca değiştirilebilir.', 'smi-studio' ),
						'textScale'   => __( 'Tüm yazılar', 'smi-studio' ),
						'labelScale'  => __( 'Etiket yazıları', 'smi-studio' ),
						'removeIcon'  => __( 'Sil', 'smi-studio' ),
						'svgInvalid'  => __( 'Bu dosya geçerli bir SVG değil.', 'smi-studio' ),
						'svgTransform' => __( 'Bu SVG dönüştürme (transform) içeriyor. Dosyayı tasarım programında "dönüşümleri yola uygula" ile dışa aktarıp yeniden deneyin.', 'smi-studio' ),
						'svgEmpty'    => __( 'SVG içinde okunabilir bir şekil bulunamadı.', 'smi-studio' ),
						'svgComplex'  => __( 'SVG çok karmaşık (en fazla 12 şekil ve 200 KB).', 'smi-studio' ),
						'svgAdded'    => __( 'İkon eklendi. Kaydetmeyi unutmayın.', 'smi-studio' ),
						'maxCustomMsg' => __( 'En fazla 40 özel ikon eklenebilir.', 'smi-studio' ),
						'pickIcon'    => __( 'İkon seç', 'smi-studio' ),
						'searchIcons' => __( 'İkon ara (İngilizce ad)…', 'smi-studio' ),
						'close'       => __( 'Kapat', 'smi-studio' ),
						'pickLogo'   => __( 'Logo seç', 'smi-studio' ),
						'useLogo'    => __( 'Bu logoyu kullan', 'smi-studio' ),
						'maxRows'    => __( 'En fazla %d kategori eklenebilir.', 'smi-studio' ),
						'fromSite'   => __( 'Sitenizin kategorilerinden şablonlar oluşturuldu. Kaydetmeyi unutmayın.', 'smi-studio' ),
						'imported'   => __( 'Şablonlar içe aktarıldı. Kaydetmeyi unutmayın.', 'smi-studio' ),
						'importFail' => __( 'Dosya okunamadı. Dışa aktardığınız bir şablon dosyası seçin.', 'smi-studio' ),
					],
				]
			) . ';',
			'before'
		);
	}

	/**
	 * What the studio script needs: settings, category templates and the icon drawing data.
	 *
	 * @return array<string, mixed>
	 */
	public static function config(): array {
		$settings   = Settings::get();
		$categories = Categories::all();

		return [
			'brand'      => (string) $settings['brand_name'],
			'byline'     => (string) $settings['byline_fallback'],
			'categories' => $categories,
			'commonLayout' => Categories::common_layout(),
			'icons'      => Categories::icons_for( $categories ),
			'logoUrl'    => ! empty( $settings['logo_id'] ) ? (string) wp_get_attachment_image_url( (int) $settings['logo_id'], 'full' ) : '',
			'rest'       => [
				'root'  => esc_url_raw( rest_url( 'wp/v2/' ) ),
				'nonce' => wp_create_nonce( 'wp_rest' ),
				'ns'    => esc_url_raw( rest_url( RestApi::NAMESPACE_ . '/' ) ),
			],
			'formats'         => array_map(
				static fn( string $key, int $height, string $label ): array => [ 'key' => $key, 'height' => $height, 'label' => $label ],
				array_keys( Settings::FORMATS ),
				array_values( Settings::FORMATS ),
				array_values( self::format_labels() )
			),
			'defaultFormat'   => (string) $settings['default_format'],
			'canSaveTemplate' => current_user_can( 'manage_options' ),
			'settingsUrl'     => admin_url( 'admin.php?page=smi-settings' ),
			'urls'       => [ 'mask' => SMI_PLUGIN_URL . 'assets/img/frame-mask.png' ],
			'initialPost' => isset( $_GET['post'] ) ? absint( wp_unslash( $_GET['post'] ) ) : 0, // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only; the post is loaded through the REST API, which checks permissions.
			'i18n'       => self::strings(),
		];
	}

	/** @return array<string, string> Format key => label. */
	public static function format_labels(): array {
		return [
			'portrait' => __( 'Dikey 4:5 (1080×1350)', 'smi-studio' ),
			'square'   => __( 'Kare 1:1 (1080×1080)', 'smi-studio' ),
			'story'    => __( 'Story 9:16 (1080×1920)', 'smi-studio' ),
		];
	}

	/** @return array<string, string> Interface texts for the studio script. */
	private static function strings(): array {
		return [
			'searchPlaceholder' => __( 'Yazı başlığında ara…', 'smi-studio' ),
			'searchLabel' => __( 'Yazı ara', 'smi-studio' ),
			'postHeading' => __( '1. Yazı (isteğe bağlı)', 'smi-studio' ),
			'contentHeading' => __( '2. İçerik', 'smi-studio' ),
			'photoHeading' => __( '3. Kapak fotoğrafı', 'smi-studio' ),
			'spotHeading' => __( '4. Alıntı kartları (spot)', 'smi-studio' ),
			'category' => __( 'Kategori', 'smi-studio' ),
			'title' => __( 'Başlık', 'smi-studio' ),
			'author' => __( 'Yazar', 'smi-studio' ),
			'uploadPhoto' => __( 'Fotoğraf yükle', 'smi-studio' ),
			'focus' => __( 'Odak noktası', 'smi-studio' ),
			'focusCenter' => __( 'Orta', 'smi-studio' ),
			'focusTop' => __( 'Üst', 'smi-studio' ),
			'focusBottom' => __( 'Alt', 'smi-studio' ),
			'focusLeft' => __( 'Sol', 'smi-studio' ),
			'focusRight' => __( 'Sağ', 'smi-studio' ),
			'moveElements' => __( 'Öğeleri taşı', 'smi-studio' ),
			'lookHeading' => __( 'Görünüm (karartma, renk tonu, fotoğraf)', 'smi-studio' ),
			'lookDim' => __( 'Karartma', 'smi-studio' ),
			'lookTone' => __( 'Renk tonu', 'smi-studio' ),
			'lookBrightness' => __( 'Parlaklık', 'smi-studio' ),
			'lookContrast' => __( 'Kontrast', 'smi-studio' ),
			'lookSaturate' => __( 'Doygunluk', 'smi-studio' ),
			'lookReset' => __( 'Görünümü şablona döndür', 'smi-studio' ),
			'coverFormat' => __( 'Kapak boyutu', 'smi-studio' ),
			'storyHint' => __( 'Story’de üst ve alt kenarlara yakın öğeler uygulamanın arayüzünün altında kalabilir; bu yüzden öğeler kenarlardan içeri alındı.', 'smi-studio' ),
			'labelScale' => __( 'Etiket yazıları', 'smi-studio' ),
			'textScale' => __( 'Tüm yazılar', 'smi-studio' ),
			'saveTemplate' => __( 'Şablona kaydet', 'smi-studio' ),
			'saveTemplateConfirm' => __( '“%s” şablonunun yerleşimi, yazı boyutları ve görünümü bu ayarlarla değiştirilsin mi? Bu kategorideki sonraki yazılar da bu ayarlarla açılır.', 'smi-studio' ),
			'templateSaved' => __( 'Şablon kaydedildi.', 'smi-studio' ),
			'templateError' => __( 'Şablon kaydedilemedi.', 'smi-studio' ),
			'editTemplates' => __( 'Şablon ayarları', 'smi-studio' ),
			'fromTemplate' => __( 'Şablon', 'smi-studio' ),
			'textSize' => __( 'Yazı boyutu', 'smi-studio' ),
			'resetPos' => __( 'Konumları sıfırla', 'smi-studio' ),
			'focusAuto' => __( 'Otomatik', 'smi-studio' ),
			'resetBtn' => __( 'Sıfırla', 'smi-studio' ),
			'focusFit' => __( 'Sığdır', 'smi-studio' ),
			'zoom' => __( 'Yakınlaştırma', 'smi-studio' ),
			'dragHint' => __( 'Önizlemede fotoğrafı sürükleyerek kaydırın. Başlık, rozet, marka, yazar satırı ve alıntı metnini taşımak için “Öğeleri taşı”yı açın.', 'smi-studio' ),
			'openId' => __( '#%d numaralı yazıyı aç', 'smi-studio' ),
			'status_draft' => __( 'Taslak', 'smi-studio' ),
			'status_pending' => __( 'İncelemede', 'smi-studio' ),
			'status_future' => __( 'Zamanlanmış', 'smi-studio' ),
			'status_private' => __( 'Özel', 'smi-studio' ),
			'zipping' => __( 'ZIP hazırlanıyor…', 'smi-studio' ),
			'zipError' => __( 'ZIP oluşturulamadı.', 'smi-studio' ),
			'logo' => __( 'Logo (isteğe bağlı)', 'smi-studio' ),
			'logoHint' => __( 'Kapağın sağ üst köşesine eklenir. Boş bırakırsanız ayarlardaki logo kullanılır; buradan seçtiğiniz yalnızca bu oturumda geçerlidir.', 'smi-studio' ),
			'spotHint' => __( 'Spotlar yazıdan birebir alınmalıdır. En iyi sonuç için 250–500 karakter. En fazla 3 spot.', 'smi-studio' ),
			'spotPlaceholder' => __( 'Spot %d metni', 'smi-studio' ),
			'spotN' => __( 'Spot %d', 'smi-studio' ),
			'chars' => __( '%d karakter', 'smi-studio' ),
			'noCandidates' => __( 'Yazıda uygun uzunlukta paragraf bulunamadı. Spotu elle yazabilirsiniz.', 'smi-studio' ),
			'useSpot' => __( 'Kullan', 'smi-studio' ),
			'removeSpot' => __( 'Çıkar', 'smi-studio' ),
			'spotsFull' => __( 'Üç spot da dolu. Önce birini çıkarın.', 'smi-studio' ),
			'noResults' => __( 'Sonuç yok.', 'smi-studio' ),
			'searchError' => __( 'Arama yapılamadı.', 'smi-studio' ),
			'loadingPost' => __( 'Yazı yükleniyor…', 'smi-studio' ),
			'postLoaded' => __( 'Yazı yüklendi.', 'smi-studio' ),
			'postPhoto' => __( 'Öne çıkan görsel', 'smi-studio' ),
			'photoCors' => __( 'Öne çıkan görsel okunamadı (başka bir adresten sunuluyor olabilir). Fotoğrafı elle yükleyin.', 'smi-studio' ),
			'noFeatured' => __( 'Yazının öne çıkan görseli yok, fotoğrafı elle yükleyin.', 'smi-studio' ),
			'postError' => __( 'Yazı yüklenemedi.', 'smi-studio' ),
			'preparing' => __( 'Fotoğraf hazırlanıyor…', 'smi-studio' ),
			'lowRes' => __( 'düşük çözünürlük, görsel yumuşak çıkabilir', 'smi-studio' ),
			'photoError' => __( 'Fotoğraf açılamadı.', 'smi-studio' ),
			'untitled' => __( 'Başlıksız', 'smi-studio' ),
			'tabCover' => __( 'Kapak', 'smi-studio' ),
			'tabSpot' => __( 'Spot %d', 'smi-studio' ),
			'overflow' => __( 'Metin kutuya sığmadı, kısaltın.', 'smi-studio' ),
			'noPhoto' => __( 'Kapak için bir fotoğraf seçin.', 'smi-studio' ),
			'saveError' => __( 'Görsel kaydedilemedi.', 'smi-studio' ),
			'downloadThis' => __( 'Bu görseli indir', 'smi-studio' ),
			'exportFormat' => __( 'Dosya biçimi', 'smi-studio' ),
			'fmtJpeg'      => __( 'JPEG (küçük dosya, önerilen)', 'smi-studio' ),
			'fmtPng'       => __( 'PNG (kayıpsız, büyük)', 'smi-studio' ),
			'exportSize'   => __( 'İndirme boyutu', 'smi-studio' ),
			'size2x'       => __( '2× (2160 px geniş)', 'smi-studio' ),
			'size1x'       => __( '1× (1080 px geniş)', 'smi-studio' ),
			'downloadAll' => __( 'Hepsini indir (ZIP)', 'smi-studio' ),
		];
	}
}
