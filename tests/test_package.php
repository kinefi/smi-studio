<?php
require __DIR__ . '/wp_stubs.php';

$root = dirname( __DIR__ );
$main = file_get_contents( $root . '/smi-studio.php' );

check( (bool) preg_match( '/^\d+\.\d+\.\d+$/', SMI_VERSION ), 'version is X.Y.Z' );
check( str_contains( file_get_contents( $root . '/CHANGELOG.md' ), '## [' . SMI_VERSION . ']' ), 'changelog entry for the current version' );
check( str_contains( $main, 'Requires at least: 7.0' ) && str_contains( $main, 'Tested up to:      7.2' ) && str_contains( $main, 'Requires PHP:      8.3' ), 'WordPress and PHP requirements' );
check( str_contains( $main, 'GPL-3.0-or-later' ) && str_contains( file_get_contents( $root . '/LICENSE' ), 'GNU GENERAL PUBLIC LICENSE' ), 'GPL-3.0-or-later with the licence text' );
check( str_contains( $main, 'Text Domain:       smi-studio' ) && str_contains( $main, 'Domain Path:       /languages' ), 'text domain' );
check( str_contains( file_get_contents( $root . '/README.md' ), 'WordPress:** 7.0' ) && str_contains( file_get_contents( $root . '/README.tr.md' ), 'WordPress 7.0' ), 'READMEs state the requirements' );
check( str_starts_with( file_get_contents( $root . '/languages/smi-studio-en_US.mo' ), pack( 'V', 0x950412de ) ), 'English .mo' );

$release = file_get_contents( $root . '/.github/workflows/release.yml' );
foreach ( array( 'includes', 'assets', 'languages', 'uninstall.php', 'LICENSE' ) as $shipped ) {
	check( str_contains( $release, $shipped ), "release zip ships $shipped" );
}

// Every PHP file starts with the ABSPATH guard (uninstall.php has its own).
foreach ( array_merge( array( $root . '/smi-studio.php' ), glob( $root . '/includes/*.php' ) ) as $file ) {
	check( str_contains( file_get_contents( $file ), "defined( 'ABSPATH' )" ) && str_contains( file_get_contents( $file ), 'declare(strict_types=1);' ), basename( $file ) . ' has the guard and strict types' );
}
check( str_contains( file_get_contents( $root . '/uninstall.php' ), 'WP_UNINSTALL_PLUGIN' ), 'uninstall guard' );

// Nothing is written to the server: no file or upload APIs.
foreach ( glob( $root . '/includes/*.php' ) as $file ) {
	check( ! preg_match( '/\b(file_put_contents|fopen|wp_handle_upload|wp_insert_attachment|media_handle_upload)\s*\(/', file_get_contents( $file ) ), basename( $file ) . ' does not write files' );
}
