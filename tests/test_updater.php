<?php
// GitHub update check, without network: wp_remote_get is stubbed.
require __DIR__ . '/wp_stubs.php';

use SmiStudio\Updater;

function wp_remote_get( $url, $args = array() ) { $GLOBALS['calls'][] = array( $url, $args ); return $GLOBALS['resp']; }
function is_wp_error( $r ) { return false; }
function wp_remote_retrieve_response_code( $r ) { return $r['code']; }
function wp_remote_retrieve_body( $r ) { return $r['body']; }

$release = static function ( string $tag, array $extra = array() ): array {
	$v = ltrim( $tag, 'v' );
	return array_merge(
		array(
			'tag_name'   => $tag,
			'draft'      => false,
			'prerelease' => false,
			'body'       => "Notes <b>$v</b>",
			'assets'     => array( array( 'name' => "smi-studio-$v.zip", 'browser_download_url' => "https://github.com/kinefi/smi-studio/releases/download/$tag/smi-studio-$v.zip" ) ),
		),
		$extra
	);
};
$respond = static function ( $data, int $code = 200 ): void {
	$GLOBALS['wp']['transients'] = array();
	$GLOBALS['calls']            = array();
	$GLOBALS['resp']             = array( 'code' => $code, 'body' => json_encode( $data ) );
};

$main = file_get_contents( dirname( __DIR__ ) . '/smi-studio.php' );
check( str_contains( $main, 'Update URI:        https://github.com/kinefi/smi-studio' ), 'header has Update URI' );
check( str_contains( $main, 'Version:           ' . SMI_VERSION ), 'header version equals constant' );

$updater = new Updater();
$file    = plugin_basename( SMI_PLUGIN_FILE );

$respond( $release( 'v9.0.0' ) );
$offer = $updater->offer_update( false, array(), $file );
check( is_array( $offer ) && '9.0.0' === $offer['version'] && 'smi-studio' === $offer['slug'], 'newer release offered' );
check( 'https://github.com/kinefi/smi-studio/releases/download/v9.0.0/smi-studio-9.0.0.zip' === $offer['package'], 'package is the release zip' );
check( 1 === count( $GLOBALS['calls'] ) && 'https://api.github.com/repos/kinefi/smi-studio/releases/latest' === $GLOBALS['calls'][0][0], 'asks the releases/latest API' );
check( DAY_IN_SECONDS === $GLOBALS['wp']['ttl'][ Updater::CACHE ], 'cached for a day' );
$updater->offer_update( false, array(), $file );
check( 1 === count( $GLOBALS['calls'] ), 'second check uses the cache' );
check( false === $updater->offer_update( false, array(), 'other/other.php' ), 'other plugins untouched' );

foreach ( array( 'v' . SMI_VERSION, 'v0.9.0' ) as $tag ) {
	$respond( $release( $tag ) );
	check( false === $updater->offer_update( false, array(), $file ), "$tag is not newer" );
}

$respond( $release( 'v9.0.0', array( 'prerelease' => true ) ) );
check( false === $updater->offer_update( false, array(), $file ), 'prerelease ignored' );
$respond( $release( 'v9.0.0', array( 'draft' => true ) ) );
check( false === $updater->offer_update( false, array(), $file ), 'draft ignored' );
$respond( $release( 'nightly' ) );
check( false === $updater->offer_update( false, array(), $file ), 'odd tag ignored' );
$respond( $release( 'v9.0.0', array( 'assets' => array( array( 'name' => 'smi-studio-9.0.0.zip', 'browser_download_url' => 'https://evil.example/smi-studio-9.0.0.zip' ) ) ) ) );
check( false === $updater->offer_update( false, array(), $file ), 'package from another host ignored' );
$respond( $release( 'v9.0.0', array( 'assets' => array( array( 'name' => 'other.zip', 'browser_download_url' => 'https://github.com/kinefi/smi-studio/releases/download/v9.0.0/other.zip' ) ) ) ) );
check( false === $updater->offer_update( false, array(), $file ), 'wrong asset name ignored' );

$respond( array(), 500 );
check( false === $updater->offer_update( false, array(), $file ) && HOUR_IN_SECONDS === $GLOBALS['wp']['ttl'][ Updater::CACHE ], 'failure is cached for an hour' );

$respond( $release( 'v9.0.0' ) );
$info = $updater->plugin_information( false, 'plugin_information', (object) array( 'slug' => 'smi-studio' ) );
check( is_object( $info ) && str_contains( $info->sections['changelog'], '&lt;b&gt;9.0.0&lt;/b&gt;' ), 'notes escaped in the details pop-up' );
check( false === $updater->plugin_information( false, 'plugin_information', (object) array( 'slug' => 'x' ) ), 'other slugs untouched' );

$respond( $release( 'v9.0.0' ) );
check( 'available' === Updater::check_now()['status'] && array( 'update_plugins' ) === $GLOBALS['wp']['site_deleted'], 'check now refreshes the Plugins list' );
$respond( $release( 'v' . SMI_VERSION ) );
check( 'current' === Updater::check_now()['status'], 'check now: current' );
$respond( array(), 404 );
check( 'error' === Updater::check_now()['status'], 'check now: error' );

check( str_contains( file_get_contents( dirname( __DIR__ ) . '/includes/Updater.php' ), 'AdminMenu::SETTINGS_SLUG' ), 'check now returns to the settings page' );
check( 'smi-settings' === \SmiStudio\AdminMenu::SETTINGS_SLUG, 'settings slug unchanged' );
