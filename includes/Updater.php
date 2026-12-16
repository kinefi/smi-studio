<?php

declare(strict_types=1);

namespace SmiStudio;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Update notices from GitHub releases.
 *
 * Once a day the plugin asks GitHub for the latest release of REPO. When it is newer than the installed version,
 * WordPress shows the usual "update available" notice on the Plugins screen. Nothing is installed automatically:
 * the administrator clicks "Update now". The plugin header carries "Update URI", which makes WordPress route the
 * check to the "update_plugins_github.com" filter instead of wordpress.org.
 */
final readonly class Updater {
	public const REPO   = 'kinefi/smi-studio';
	public const SLUG   = 'smi-studio';
	public const CACHE  = 'smi_update_release';
	public const ACTION = 'smi_check_update';

	public function register(): void {
		add_filter( 'update_plugins_github.com', [ $this, 'offer_update' ], 10, 3 );
		add_filter( 'plugins_api', [ $this, 'plugin_information' ], 10, 3 );
		add_action( 'load-update-core.php', [ $this, 'maybe_clear_cache' ] );
		add_action( 'admin_post_' . self::ACTION, [ $this, 'handle_check_now' ] );
	}

	/**
	 * The latest release as [ version, package, url, notes ], or null when there is none or GitHub cannot be
	 * reached. Cached for a day (a failure for an hour).
	 */
	public static function latest( bool $force = false ): ?array {
		if ( ! $force ) {
			$cached = get_transient( self::CACHE );
			if ( is_array( $cached ) ) {
				return isset( $cached['version'] ) ? $cached : null;
			}
		}

		$response = wp_remote_get(
			'https://api.github.com/repos/' . self::REPO . '/releases/latest',
			[
				'timeout'    => 8,
				'user-agent' => 'smi-studio/' . SMI_VERSION . '; ' . home_url(),
				'headers'    => [ 'Accept' => 'application/vnd.github+json' ],
			]
		);

		$release = null;
		if ( ! is_wp_error( $response ) && 200 === (int) wp_remote_retrieve_response_code( $response ) ) {
			$release = self::parse( json_decode( (string) wp_remote_retrieve_body( $response ), true ) );
		}

		set_transient( self::CACHE, $release ?? [ 'none' => 1 ], null === $release ? HOUR_IN_SECONDS : DAY_IN_SECONDS );
		return $release;
	}

	/** The download must be the "smi-studio-X.Y.Z.zip" asset of this repository, served from github.com. */
	public static function parse( mixed $data ): ?array {
		if ( ! is_array( $data ) || ! empty( $data['draft'] ) || ! empty( $data['prerelease'] ) || empty( $data['tag_name'] ) ) {
			return null;
		}
		$version = ltrim( (string) $data['tag_name'], 'vV' );
		if ( ! preg_match( '/^\d+\.\d+\.\d+$/', $version ) ) {
			return null;
		}

		$package = '';
		foreach ( is_array( $data['assets'] ?? null ) ? $data['assets'] : [] as $asset ) {
			$url = (string) ( $asset['browser_download_url'] ?? '' );
			if ( ( $asset['name'] ?? '' ) === self::SLUG . '-' . $version . '.zip'
				&& str_starts_with( $url, 'https://github.com/' . self::REPO . '/releases/download/' ) ) {
				$package = $url;
				break;
			}
		}
		if ( '' === $package ) {
			return null;
		}

		return [
			'version' => $version,
			'package' => $package,
			'url'     => 'https://github.com/' . self::REPO . '/releases/tag/' . rawurlencode( (string) $data['tag_name'] ),
			'notes'   => substr( (string) ( $data['body'] ?? '' ), 0, 5000 ),
		];
	}

	/** Filter "update_plugins_github.com". Returning an array offers the update; the unchanged value offers none. */
	public function offer_update( mixed $update, array $plugin_data, string $plugin_file ): mixed {
		if ( plugin_basename( SMI_PLUGIN_FILE ) !== $plugin_file ) {
			return $update;
		}
		$release = self::latest();
		if ( null === $release || ! version_compare( $release['version'], SMI_VERSION, '>' ) ) {
			return $update;
		}
		return [
			'id'           => 'https://github.com/' . self::REPO,
			'slug'         => self::SLUG,
			'version'      => $release['version'],
			'url'          => $release['url'],
			'package'      => $release['package'],
			'tested'       => '',
			'requires_php' => '8.4',
		];
	}

	/** Fills the "View details" pop-up on the Plugins screen with the release notes. */
	public function plugin_information( mixed $result, string $action, object $args ): mixed {
		if ( 'plugin_information' !== $action || self::SLUG !== ( $args->slug ?? '' ) ) {
			return $result;
		}
		$release = self::latest();
		if ( null === $release ) {
			return $result;
		}
		return (object) [
			'name'          => 'SMI Studio',
			'slug'          => self::SLUG,
			'version'       => $release['version'],
			'author'        => '<a href="https://github.com/kinefi">kinefi</a>',
			'homepage'      => 'https://github.com/' . self::REPO,
			'requires_php'  => '8.4',
			'download_link' => $release['package'],
			'sections'      => [
				'changelog' => '<pre style="white-space: pre-wrap;">' . esc_html( $release['notes'] ) . '</pre>',
			],
		];
	}

	/** "Check again" on the Updates screen must not wait for the daily cache. */
	public function maybe_clear_cache(): void {
		if ( isset( $_GET['force-check'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Only clears a cache; no data is changed.
			delete_transient( self::CACHE );
		}
	}

	/** Asks GitHub right away. Returns [ 'status' => 'available' | 'current' | 'error', 'version' => string ]. */
	public static function check_now(): array {
		delete_transient( self::CACHE );
		$release = self::latest( true );
		delete_site_transient( 'update_plugins' );

		if ( null === $release ) {
			return [ 'status' => 'error', 'version' => '' ];
		}
		return [
			'status'  => version_compare( $release['version'], SMI_VERSION, '>' ) ? 'available' : 'current',
			'version' => $release['version'],
		];
	}

	public function handle_check_now(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Bu işlem için yetkiniz yok.', 'smi-studio' ), '', [ 'response' => 403 ] );
		}
		check_admin_referer( self::ACTION );
		$result = self::check_now();
		wp_safe_redirect( add_query_arg( 'smi_update', $result['status'] . ':' . $result['version'], admin_url( 'admin.php?page=' . AdminMenu::SETTINGS_SLUG ) ) );
		exit;
	}

	/** Status line and button for the settings page. */
	public static function render_box(): void {
		$cached = self::latest();
		$newer  = null !== $cached && version_compare( $cached['version'], SMI_VERSION, '>' );
		$state  = isset( $_GET['smi_update'] ) ? sanitize_text_field( wp_unslash( (string) $_GET['smi_update'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Only selects a message.
		[ $status ] = explode( ':', $state . ':' );
		?>
		<div class="notice notice-info inline" style="margin: 12px 0;">
			<p>
				<?php
				if ( $newer ) {
					/* translators: 1: installed version, 2: new version */
					echo esc_html( sprintf( __( 'Yeni sürüm var: %2$s (kurulu: %1$s). Eklentiler sayfasından güncelleyebilirsiniz.', 'smi-studio' ), SMI_VERSION, $cached['version'] ) );
				} elseif ( 'error' === $status ) {
					esc_html_e( 'GitHub\'a ulaşılamadı. Biraz sonra tekrar deneyin.', 'smi-studio' );
				} else {
					/* translators: %s: installed version */
					echo esc_html( sprintf( __( 'Kurulu sürüm %s güncel.', 'smi-studio' ), SMI_VERSION ) );
				}
				?>
				<a class="button" href="<?php echo esc_url( wp_nonce_url( admin_url( 'admin-post.php?action=' . self::ACTION ), self::ACTION ) ); ?>"><?php esc_html_e( 'Güncellemeyi şimdi denetle', 'smi-studio' ); ?></a>
			</p>
		</div>
		<?php
	}
}
