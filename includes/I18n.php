<?php

declare(strict_types=1);

namespace SmiStudio;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Source strings are Turkish; an English (en_US) catalogue ships in /languages and is used for every
 * non-Turkish locale that has no catalogue of its own.
 */
final readonly class I18n {
	public const DOMAIN = 'smi-studio';

	public function register(): void {
		add_action( 'init', [ $this, 'load_textdomain' ], 1 );
		add_filter( 'load_textdomain_mofile', [ $this, 'fallback_mofile' ], 10, 2 );
		add_filter( 'load_script_translation_file', [ $this, 'fallback_script_file' ], 10, 3 );
	}

	public function load_textdomain(): void {
		load_plugin_textdomain( self::DOMAIN, false, dirname( plugin_basename( SMI_PLUGIN_FILE ) ) . '/languages' );
	}

	public function fallback_mofile( string $mofile, string $domain ): string {
		return self::DOMAIN === $domain ? $this->fallback( $mofile ) : $mofile;
	}

	public function fallback_script_file( string|false $file, string $handle, string $domain ): string|false {
		return self::DOMAIN === $domain && is_string( $file ) ? $this->fallback( $file ) : $file;
	}

	private function fallback( string $file ): string {
		if ( file_exists( $file ) || str_contains( $file, 'smi-studio-tr_TR' ) ) {
			return $file;
		}
		$english = preg_replace( '/smi-studio-[a-z]{2,3}(_[A-Za-z0-9_]+?)?(?=(-[a-z0-9-]+)?\.(mo|json)$)/', 'smi-studio-en_US', $file );
		return is_string( $english ) && file_exists( $english ) ? $english : $file;
	}
}
