<?php
require __DIR__ . '/wp_stubs.php';

use SmiStudio\Settings;
use SmiStudio\Assets;

$roles = array( 'administrator' => 'Yönetici', 'editor' => 'Editör', 'author' => 'Yazar', 'subscriber' => 'Abone' );

$defaults = Settings::get();
check( 'Test Sitesi' === $defaults['brand_name'] && array( 'editor', 'author' ) === $defaults['allowed_roles'] && 0 === $defaults['delete_on_uninstall'], 'defaults' );

$clean = Settings::sanitize( array( 'brand_name' => ' <b>Marka</b> ', 'byline_fallback' => '', 'allowed_roles' => array( 'editor', 'administrator', 'yok', 'subscriber', 'editor' ), 'delete_on_uninstall' => '1' ), $roles );
check( 'Marka' === $clean['brand_name'], 'tags stripped from the brand text' );
check( 'Test Sitesi' === $clean['byline_fallback'], 'empty byline falls back' );
check( array( 'editor', 'subscriber' ) === $clean['allowed_roles'], 'only known non-admin roles, no duplicates' );
check( 1 === $clean['delete_on_uninstall'], 'delete flag' );

$empty = Settings::sanitize( array(), $roles );
check( '' === $empty['brand_name'] && array() === $empty['allowed_roles'] && 0 === $empty['delete_on_uninstall'], 'an empty form clears the optional values' );
check( 40 === mb_strlen( Settings::sanitize( array( 'brand_name' => str_repeat( 'Ş', 80 ) ), $roles )['brand_name'] ), 'brand text capped at 40 characters' );
check( Settings::sanitize( 'x', $roles )['byline_fallback'] === 'Test Sitesi', 'non-array input' );

update_option( Settings::OPTION_KEY, array( 'brand_name' => 'Başka' ) );
check( 'Başka' === Settings::get()['brand_name'] && 'Test Sitesi' === Settings::get()['byline_fallback'], 'saved values merge with the defaults' );

$config = Assets::config();
check( 'Başka' === $config['brand'] && 1 === count( $config['categories'] ) && isset( $config['icons']['pen'] ), 'script config' );
check( false !== json_encode( $config ), 'script config is JSON-safe' );

$app = file_get_contents( dirname( __DIR__ ) . '/assets/js/app.js' );
preg_match_all( "/\\bt\\( '([A-Za-z]+)'/", $app, $used );
$missing = array_diff( array_unique( $used[1] ), array_keys( $config['i18n'] ) );
check( count( $used[1] ) > 30 && array() === $missing, 'every text key used by app.js exists in the PHP strings' . ( $missing ? ': ' . implode( ', ', $missing ) : '' ) );
$unused = array_filter( array_keys( $config['i18n'] ), static fn( $k ) => ! str_contains( $app, "'$k'" ) && ! str_starts_with( $k, 'status_' ) );
check( array() === $unused, 'no unused text keys' . ( $unused ? ': ' . implode( ', ', $unused ) : '' ) );
check( ! preg_match( '/innerHTML|insertAdjacentHTML|document\\.write/', $app ), 'app.js never writes HTML strings' );

// Default cover format.
check( 'portrait' === Settings::defaults()['default_format'], 'default cover format is portrait' );
check( 'story' === Settings::sanitize( array( 'default_format' => 'story' ), array() )['default_format'] && 'portrait' === Settings::sanitize( array( 'default_format' => 'huge' ), array() )['default_format'], 'cover format is validated' );
