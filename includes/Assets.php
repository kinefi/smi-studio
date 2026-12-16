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

		wp_enqueue_style( 'smi-studio', SMI_PLUGIN_URL . 'assets/css/studio.css', [], SMI_VERSION );
		wp_enqueue_script( 'smi-studio', SMI_PLUGIN_URL . 'assets/js/studio.js', [], SMI_VERSION, true );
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
		];
	}
}
