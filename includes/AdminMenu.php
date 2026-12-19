<?php

declare(strict_types=1);

namespace SmiStudio;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class AdminMenu {
	public const MENU_SLUG     = 'smi-studio';
	public const SETTINGS_SLUG = 'smi-settings';
	public const SETTINGS_GROUP = 'smi_settings_group';

	/** Hook suffix of the studio page, used to load its assets only there. */
	public static string $studio_hook = '';

	/** Hook suffix of the settings page. */
	public static string $settings_hook = '';

	public function register(): void {
		add_action( 'admin_menu', [ $this, 'register_menus' ] );
		add_action( 'admin_init', [ $this, 'register_settings' ] );
		add_filter( 'post_row_actions', [ $this, 'row_action' ], 10, 2 );
	}

	/**
	 * Adds a "Social media images" link to posts in the list.
	 *
	 * @param array<string, string> $actions Row actions.
	 * @param object                $post    The post.
	 * @return array<string, string>
	 */
	public function row_action( array $actions, object $post ): array {
		if ( 'post' === ( $post->post_type ?? '' ) && current_user_can( Permissions::CAP ) ) {
			$url                = add_query_arg( [ 'page' => self::MENU_SLUG, 'post' => (int) $post->ID ], admin_url( 'admin.php' ) );
			$actions['smi_studio'] = '<a href="' . esc_url( $url ) . '">' . esc_html__( 'Sosyal medya görselleri', 'smi-studio' ) . '</a>';
		}
		return $actions;
	}

	public function register_menus(): void {
		self::$studio_hook = (string) add_menu_page(
			__( 'SMI Studio', 'smi-studio' ),
			__( 'SMI Studio', 'smi-studio' ),
			Permissions::CAP,
			self::MENU_SLUG,
			[ $this, 'render_studio_page' ],
			'dashicons-format-image',
			21
		);

		self::$settings_hook = (string) add_submenu_page(
			self::MENU_SLUG,
			__( 'SMI Studio Ayarları', 'smi-studio' ),
			__( 'Ayarlar', 'smi-studio' ),
			'manage_options',
			self::SETTINGS_SLUG,
			[ $this, 'render_settings_page' ]
		);
	}

	public function register_settings(): void {
		register_setting(
			self::SETTINGS_GROUP,
			Settings::OPTION_KEY,
			[
				'type'              => 'array',
				'sanitize_callback' => [ Settings::class, 'sanitize' ],
			]
		);
		register_setting(
			self::SETTINGS_GROUP,
			Categories::CUSTOM_ICONS_KEY,
			[
				'type'              => 'array',
				'sanitize_callback' => [ Categories::class, 'sanitize_custom_icons' ],
			]
		);
		register_setting(
			self::SETTINGS_GROUP,
			Categories::COMMON_KEY,
			[
				'type'              => 'array',
				'sanitize_callback' => [ Categories::class, 'sanitize_layout' ],
			]
		);
		register_setting(
			self::SETTINGS_GROUP,
			Categories::OPTION_KEY,
			[
				'type'              => 'array',
				'sanitize_callback' => [ $this, 'sanitize_categories' ],
			]
		);
	}

	/**
	 * @param mixed $input Submitted rows.
	 * @return array<int, array<string, string>>
	 */
	public function sanitize_categories( mixed $input ): array {
		$clean = Categories::sanitize( $input );
		if ( is_array( $input ) && count( $input ) > count( $clean ) && function_exists( 'add_settings_error' ) ) {
			add_settings_error(
				Categories::OPTION_KEY,
				'smi_rows_skipped',
				__( 'Adı, rengi ya da kısa adı geçersiz (ya da tekrar eden) kategori satırları atlandı.', 'smi-studio' ),
				'warning'
			);
		}
		return $clean;
	}

	public function render_studio_page(): void {
		if ( ! current_user_can( Permissions::CAP ) ) {
			wp_die( esc_html__( 'Bu sayfaya erişim izniniz yok.', 'smi-studio' ), '', [ 'response' => 403 ] );
		}
		?>
		<div class="wrap smi-studio">
			<h1><?php esc_html_e( 'SMI Studio', 'smi-studio' ); ?></h1>
			<div id="smi-studio-root">
				<noscript><p><?php esc_html_e( 'Görsel stüdyosu için JavaScript gerekir.', 'smi-studio' ); ?></p></noscript>
			</div>
		</div>
		<?php
	}

	public function render_settings_page(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Bu sayfaya erişim izniniz yok.', 'smi-studio' ), '', [ 'response' => 403 ] );
		}

		$settings = Settings::get();
		$roles    = Settings::assignable_roles();
		unset( $roles['administrator'] );
		$key      = Settings::OPTION_KEY;
		$logo_id  = (int) $settings['logo_id'];
		$logo_url = $logo_id ? (string) wp_get_attachment_image_url( $logo_id, 'medium' ) : '';
		?>
		<div class="wrap smi-studio smi-settings">
			<h1><?php esc_html_e( 'SMI Studio Ayarları', 'smi-studio' ); ?></h1>

			<?php Updater::render_box(); ?>

			<form method="post" action="options.php" id="smi-settings-form">
				<?php settings_fields( self::SETTINGS_GROUP ); ?>
				<h2><?php esc_html_e( 'Genel', 'smi-studio' ); ?></h2>
				<table class="form-table" role="presentation">
					<tr>
						<th scope="row"><label for="smi-brand"><?php esc_html_e( 'Marka metni', 'smi-studio' ); ?></label></th>
						<td>
							<input type="text" id="smi-brand" class="regular-text" maxlength="40" name="<?php echo esc_attr( $key ); ?>[brand_name]" value="<?php echo esc_attr( (string) $settings['brand_name'] ); ?>">
							<p class="description"><?php esc_html_e( 'Kapağın sağ üst köşesinde görünür. Varsayılan olarak sitenin adı kullanılır. Boş bırakırsanız hiçbir şey yazılmaz.', 'smi-studio' ); ?></p>
						</td>
					</tr>
					<tr>
						<th scope="row"><?php esc_html_e( 'Logo', 'smi-studio' ); ?></th>
						<td>
							<input type="hidden" id="smi-logo-id" name="<?php echo esc_attr( $key ); ?>[logo_id]" value="<?php echo esc_attr( (string) $logo_id ); ?>">
							<div id="smi-logo-preview"><?php if ( $logo_url ) : ?><img src="<?php echo esc_url( $logo_url ); ?>" alt="" style="max-height:52px;width:auto;"><?php endif; ?></div>
							<button type="button" class="button" id="smi-logo-pick"><?php esc_html_e( 'Logo seç', 'smi-studio' ); ?></button>
							<button type="button" class="button-link" id="smi-logo-clear"<?php echo $logo_id ? '' : ' hidden'; ?>><?php esc_html_e( 'Logoyu kaldır', 'smi-studio' ); ?></button>
							<p class="description"><?php esc_html_e( 'Kapağın sağ üst köşesine eklenir. Sitenizin kendi ortam kütüphanesinden seçin.', 'smi-studio' ); ?></p>
						</td>
					</tr>
					<tr>
						<th scope="row"><label for="smi-byline"><?php esc_html_e( 'Yazarsız yazılarda gösterilecek ad', 'smi-studio' ); ?></label></th>
						<td>
							<input type="text" id="smi-byline" class="regular-text" maxlength="40" name="<?php echo esc_attr( $key ); ?>[byline_fallback]" value="<?php echo esc_attr( (string) $settings['byline_fallback'] ); ?>">
						</td>
					</tr>
					<tr>
						<th scope="row"><label for="smi-format"><?php esc_html_e( 'Varsayılan kapak boyutu', 'smi-studio' ); ?></label></th>
						<td>
							<select id="smi-format" name="<?php echo esc_attr( $key ); ?>[default_format]">
								<?php foreach ( Assets::format_labels() as $slug => $label ) : ?>
									<option value="<?php echo esc_attr( $slug ); ?>" <?php selected( (string) $settings['default_format'], $slug ); ?>><?php echo esc_html( $label ); ?></option>
								<?php endforeach; ?>
							</select>
							<p class="description"><?php esc_html_e( 'Stüdyoda her yazı için ayrıca değiştirilebilir. Alıntı kartları her zaman 1080×1350 (4:5) olur.', 'smi-studio' ); ?></p>
						</td>
					</tr>
					<tr>
						<th scope="row"><?php esc_html_e( 'Görsel üretebilen roller', 'smi-studio' ); ?></th>
						<td>
							<?php foreach ( $roles as $slug => $name ) : ?>
								<label style="display:block;margin-bottom:4px;">
									<input type="checkbox" name="<?php echo esc_attr( $key ); ?>[allowed_roles][]" value="<?php echo esc_attr( $slug ); ?>" <?php checked( in_array( $slug, (array) $settings['allowed_roles'], true ) ); ?>>
									<?php echo esc_html( $name ); ?>
								</label>
							<?php endforeach; ?>
							<p class="description"><?php esc_html_e( 'Yöneticiler her zaman görsel üretebilir.', 'smi-studio' ); ?></p>
						</td>
					</tr>
					<tr>
						<th scope="row"><?php esc_html_e( 'Eklenti silinirken', 'smi-studio' ); ?></th>
						<td>
							<label>
								<input type="checkbox" name="<?php echo esc_attr( $key ); ?>[delete_on_uninstall]" value="1" <?php checked( ! empty( $settings['delete_on_uninstall'] ) ); ?>>
								<?php esc_html_e( 'Ayarları ve şablonları da sil', 'smi-studio' ); ?>
							</label>
							<p class="description"><?php esc_html_e( 'İşaretlemezseniz eklentiyi silseniz de ayarlarınız korunur. Görseller sunucuda saklanmadığı için silinecek başka veri yoktur.', 'smi-studio' ); ?></p>
						</td>
					</tr>
				</table>

				<h2><?php esc_html_e( 'Ortak yerleşim', 'smi-studio' ); ?></h2>
				<p class="description"><?php esc_html_e( 'Bütün kategori şablonları için geçerli başlangıç yerleşimi: konumlar, yazı boyutları, etiket ve yazı ölçüleri, fotoğraf görünümü. Bir kategori kendi yerleşiminde başka bir değer vermişse o kategoride kendi değeri geçerli olur. Kategoriyi ortak yerleşime döndürmek için satırındaki düğmeyi kullanın.', 'smi-studio' ); ?></p>
				<?php $common = Categories::common_layout(); ?>
				<input type="hidden" id="smi-common-layout" name="<?php echo esc_attr( Categories::COMMON_KEY ); ?>" value="<?php echo esc_attr( empty( $common ) ? '' : (string) wp_json_encode( $common ) ); ?>">
				<p class="smi-cat-tools">
					<button type="button" class="button" id="smi-common-btn"><?php esc_html_e( 'Ortak yerleşimi düzenle', 'smi-studio' ); ?></button>
					<span class="description" id="smi-common-state"></span>
				</p>

				<h2><?php esc_html_e( 'Kategori şablonları', 'smi-studio' ); ?></h2>
				<p class="description"><?php esc_html_e( 'Her şablon, adı aynı olan yazı kategorisi için kullanılır. Eşleşme yoksa ilk şablon kullanılır. Rengi, ikonu ve yerleşimi (başlık, rozet, marka ve yazar satırının yeri, yazı boyutu) değiştirebilir, sıralamayı belirleyebilirsiniz.', 'smi-studio' ); ?></p>
				<table class="widefat striped smi-cat-table">
					<thead>
						<tr>
							<th><?php esc_html_e( 'Ad', 'smi-studio' ); ?></th>
							<th><?php esc_html_e( 'Renk', 'smi-studio' ); ?></th>
							<th><?php esc_html_e( 'Vurgu', 'smi-studio' ); ?></th>
							<th><?php esc_html_e( 'İkon', 'smi-studio' ); ?></th>
							<th><?php esc_html_e( 'Yerleşim', 'smi-studio' ); ?></th>
							<th><span class="screen-reader-text"><?php esc_html_e( 'İşlemler', 'smi-studio' ); ?></span></th>
						</tr>
					</thead>
					<tbody id="smi-cat-rows">
						<?php foreach ( Categories::all() as $i => $category ) : ?>
							<?php $this->render_category_row( (string) $i, $category ); ?>
						<?php endforeach; ?>
					</tbody>
				</table>
				<template id="smi-row-template">
					<?php $this->render_category_row( '__I__', [ 'slug' => '', 'name' => '', 'color' => '#2C3E52', 'accent' => '#82ACD4', 'tint' => '', 'icon' => 'pen', 'layout' => [] ] ); ?>
				</template>
				<p class="smi-cat-tools">
					<button type="button" class="button" id="smi-add-row"><?php esc_html_e( 'Kategori ekle', 'smi-studio' ); ?></button>
					<button type="button" class="button" id="smi-from-site"><?php esc_html_e( 'Sitemin kategorilerinden oluştur', 'smi-studio' ); ?></button>
					<button type="button" class="button" id="smi-export"><?php esc_html_e( 'Şablonları dışa aktar', 'smi-studio' ); ?></button>
					<label class="button" for="smi-import"><?php esc_html_e( 'İçe aktar', 'smi-studio' ); ?></label>
					<input type="file" id="smi-import" accept="application/json,.json" hidden>
				</p>
				<p class="description" id="smi-cat-msg" role="status"></p>

				<h2><?php esc_html_e( 'Kendi ikonlarınız', 'smi-studio' ); ?></h2>
				<p class="description"><?php esc_html_e( 'Bir SVG dosyası yükleyin; yalnızca basit şekiller (yol, daire, dikdörtgen, çizgi, çokgen) okunur, dönüştürme (transform) içeren dosyalar kabul edilmez. Yüklenen ikon yukarıdaki ikon seçicide görünür. Kaydetmeyi unutmayın.', 'smi-studio' ); ?></p>
				<input type="hidden" id="smi-custom-icons" name="<?php echo esc_attr( Categories::CUSTOM_ICONS_KEY ); ?>" value="<?php echo esc_attr( [] === Categories::custom_icons() ? '' : (string) wp_json_encode( Categories::custom_icons() ) ); ?>">
				<p class="smi-cat-tools">
					<label class="button" for="smi-svg-file"><?php esc_html_e( 'SVG yükle', 'smi-studio' ); ?></label>
					<input type="file" id="smi-svg-file" accept=".svg,image/svg+xml" hidden>
					<select id="smi-svg-mode" aria-label="<?php esc_attr_e( 'Çizim biçimi', 'smi-studio' ); ?>">
						<option value="auto"><?php esc_html_e( 'Biçim: otomatik', 'smi-studio' ); ?></option>
						<option value="stroke"><?php esc_html_e( 'Biçim: çizgi', 'smi-studio' ); ?></option>
						<option value="fill"><?php esc_html_e( 'Biçim: dolgu', 'smi-studio' ); ?></option>
					</select>
				</p>
				<ul id="smi-custom-list" class="smi-custom-list"></ul>
				<?php submit_button(); ?>
			</form>
		</div>
		<?php
	}

	/**
	 * One editable category row (also the template for new rows when $index is "__I__").
	 *
	 * @param string                $index    Row number.
	 * @param array<string, string> $category Row values.
	 */
	private function render_category_row( string $index, array $category ): void {
		$name = Categories::OPTION_KEY . '[' . $index . ']';
		?>
		<tr class="smi-cat-row">
			<td>
				<input type="text" class="regular-text" maxlength="40" name="<?php echo esc_attr( $name ); ?>[name]" value="<?php echo esc_attr( $category['name'] ); ?>" aria-label="<?php esc_attr_e( 'Ad', 'smi-studio' ); ?>">
				<input type="hidden" name="<?php echo esc_attr( $name ); ?>[slug]" value="<?php echo esc_attr( $category['slug'] ); ?>">
				<input type="hidden" name="<?php echo esc_attr( $name ); ?>[tint]" value="<?php echo esc_attr( $category['tint'] ); ?>">
			</td>
			<td><input type="color" name="<?php echo esc_attr( $name ); ?>[color]" value="<?php echo esc_attr( $category['color'] ); ?>" aria-label="<?php esc_attr_e( 'Renk', 'smi-studio' ); ?>"></td>
			<td><input type="color" name="<?php echo esc_attr( $name ); ?>[accent]" value="<?php echo esc_attr( $category['accent'] ); ?>" aria-label="<?php esc_attr_e( 'Vurgu', 'smi-studio' ); ?>"></td>
			<td>
				<input type="hidden" name="<?php echo esc_attr( $name ); ?>[icon]" value="<?php echo esc_attr( $category['icon'] ); ?>">
				<button type="button" class="button smi-icon-btn" aria-haspopup="dialog" aria-label="<?php esc_attr_e( 'İkon seç', 'smi-studio' ); ?>">
				<span class="smi-icon-preview" aria-hidden="true"></span>
				</button>
			</td>
			<td>
				<input type="hidden" name="<?php echo esc_attr( $name ); ?>[layout]" value="<?php echo esc_attr( empty( $category['layout'] ) ? '' : (string) wp_json_encode( $category['layout'] ) ); ?>">
				<button type="button" class="button smi-layout-btn"><?php esc_html_e( 'Yerleşimi düzenle', 'smi-studio' ); ?></button>
				<span class="smi-layout-state description"></span>
				<button type="button" class="button-link smi-layout-back" hidden><?php esc_html_e( 'Ortak yerleşime dön', 'smi-studio' ); ?></button>
			</td>
			<td class="smi-row-actions">
				<button type="button" class="button-link smi-up" title="<?php esc_attr_e( 'Yukarı taşı', 'smi-studio' ); ?>">↑</button>
				<button type="button" class="button-link smi-down" title="<?php esc_attr_e( 'Aşağı taşı', 'smi-studio' ); ?>">↓</button>
				<button type="button" class="button-link smi-remove"><?php esc_html_e( 'Sil', 'smi-studio' ); ?></button>
			</td>
		</tr>
		<?php
	}
}
