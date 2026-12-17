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

		add_submenu_page(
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
		$key = Settings::OPTION_KEY;
		?>
		<div class="wrap smi-studio">
			<h1><?php esc_html_e( 'SMI Studio Ayarları', 'smi-studio' ); ?></h1>

			<?php Updater::render_box(); ?>

			<form method="post" action="options.php">
				<?php settings_fields( self::SETTINGS_GROUP ); ?>
				<table class="form-table" role="presentation">
					<tr>
						<th scope="row"><label for="smi-brand"><?php esc_html_e( 'Marka metni', 'smi-studio' ); ?></label></th>
						<td>
							<input type="text" id="smi-brand" class="regular-text" maxlength="40" name="<?php echo esc_attr( $key ); ?>[brand_name]" value="<?php echo esc_attr( (string) $settings['brand_name'] ); ?>">
							<p class="description"><?php esc_html_e( 'Kapağın sağ üst köşesinde görünür. Boş bırakırsanız hiçbir şey yazılmaz.', 'smi-studio' ); ?></p>
						</td>
					</tr>
					<tr>
						<th scope="row"><label for="smi-byline"><?php esc_html_e( 'Yazarsız yazılarda gösterilecek ad', 'smi-studio' ); ?></label></th>
						<td>
							<input type="text" id="smi-byline" class="regular-text" maxlength="40" name="<?php echo esc_attr( $key ); ?>[byline_fallback]" value="<?php echo esc_attr( (string) $settings['byline_fallback'] ); ?>">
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
				<?php submit_button(); ?>
			</form>
		</div>
		<?php
	}
}
