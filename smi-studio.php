<?php
/**
 * Plugin Name:       SMI Studio
 * Plugin URI:        https://github.com/kinefi/smi-studio
 * Update URI:        https://github.com/kinefi/smi-studio
 * Description:       Generates social media images from posts: a cover and up to three quote cards per post, rendered in the browser with customizable category templates, colours and logo, and downloaded as PNG or ZIP.
 * Version:           1.10.0
 * Requires at least: 7.0
 * Tested up to:      7.2
 * Requires PHP:      8.3
 * Author:            kinefi
 * Author URI:        https://github.com/kinefi
 * License:           GPL-3.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-3.0.html
 * Text Domain:       smi-studio
 * Domain Path:       /languages
 */

declare(strict_types=1);

namespace SmiStudio;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'SMI_VERSION', '1.10.0' );
define( 'SMI_PLUGIN_FILE', __FILE__ );
define( 'SMI_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( 'SMI_PLUGIN_URL', plugin_dir_url( __FILE__ ) );

spl_autoload_register(
	static function ( string $class ): void {
		$prefix = 'SmiStudio\\';
		if ( ! str_starts_with( $class, $prefix ) ) {
			return;
		}

		$relative_class = substr( $class, strlen( $prefix ) );
		$file           = SMI_PLUGIN_DIR . 'includes/' . str_replace( '\\', '/', $relative_class ) . '.php';

		if ( file_exists( $file ) ) {
			require_once $file;
		}
	}
);

final class Plugin {
	private static ?self $instance = null;

	public static function instance(): self {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	private function __construct() {
		( new I18n() )->register();
		( new Permissions() )->register();
		( new AdminMenu() )->register();
		( new RestApi() )->register();
		( new Assets() )->register();
		( new Updater() )->register();
	}
}

Plugin::instance();
