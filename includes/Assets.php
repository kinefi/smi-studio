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
		if ( '' === AdminMenu::$studio_hook || AdminMenu::$studio_hook !== $hook ) {
			return;
		}

		wp_enqueue_style( 'smi-studio-fonts', SMI_PLUGIN_URL . 'assets/fonts/fonts.css', [], SMI_VERSION );
		wp_enqueue_style( 'smi-studio', SMI_PLUGIN_URL . 'assets/css/studio.css', [ 'smi-studio-fonts' ], SMI_VERSION );
		wp_enqueue_script( 'smi-studio', SMI_PLUGIN_URL . 'assets/js/studio.js', [], SMI_VERSION, true );
		wp_enqueue_script( 'smi-studio-renderer', SMI_PLUGIN_URL . 'assets/js/renderer.js', [ 'smi-studio' ], SMI_VERSION, true );
		wp_enqueue_script( 'smi-studio-app', SMI_PLUGIN_URL . 'assets/js/app.js', [ 'smi-studio', 'smi-studio-renderer' ], SMI_VERSION, true );
		wp_add_inline_script( 'smi-studio', 'window.smiStudioConfig = ' . wp_json_encode( self::config() ) . ';', 'before' );
	}

	/**
	 * What the studio script needs: settings, category templates and the icon drawing data.
	 *
	 * @return array<string, mixed>
	 */
	public static function config(): array {
		$settings = Settings::get();

		return [
			'brand'      => (string) $settings['brand_name'],
			'byline'     => (string) $settings['byline_fallback'],
			'categories' => Categories::all(),
			'icons'      => Categories::ICONS,
			'rest'       => [
				'root'  => esc_url_raw( rest_url( 'wp/v2/' ) ),
				'nonce' => wp_create_nonce( 'wp_rest' ),
			],
			'urls'       => [ 'mask' => SMI_PLUGIN_URL . 'assets/img/frame-mask.png' ],
			'initialPost' => isset( $_GET['post'] ) ? absint( wp_unslash( $_GET['post'] ) ) : 0, // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only; the post is loaded through the REST API, which checks permissions.
			'i18n'       => self::strings(),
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
			'logo' => __( 'Logo (isteğe bağlı)', 'smi-studio' ),
			'logoHint' => __( 'Kapağın sağ üst köşesine eklenir. Yalnızca bu oturumda kullanılır.', 'smi-studio' ),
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
			'downloadThis' => __( 'Bu görseli indir (PNG)', 'smi-studio' ),
			'downloadAll' => __( 'Hepsini indir', 'smi-studio' ),
		];
	}
}
