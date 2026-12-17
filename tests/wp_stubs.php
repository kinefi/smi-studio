<?php
// Minimal in-memory WordPress, enough to exercise the plugin's logic without a WordPress install.
error_reporting( E_ALL );
set_error_handler( static function ( int $no, string $msg, string $file, int $line ): bool {
	fwrite( STDERR, "PHP warning: $msg at $file:$line\n" );
	exit( 1 );
} );

define( 'ABSPATH', '/tmp/' );
define( 'HOUR_IN_SECONDS', 3600 );
define( 'DAY_IN_SECONDS', 86400 );

$GLOBALS['wp'] = array( 'options' => array(), 'transients' => array(), 'ttl' => array(), 'site_deleted' => array(), 'can' => array() );

function plugin_dir_path( $f ) { return rtrim( dirname( $f ), '/' ) . '/'; }
function plugin_dir_url( $f ) { return 'https://example.org/wp-content/plugins/smi-studio/'; }
function plugin_basename( $f ) { return 'smi-studio/' . basename( $f ); }
function add_action() {}
function add_filter() {}
function __( $t ) { return $t; }
function esc_html__( $t ) { return esc_html( $t ); }
function esc_html_e( $t ) { echo esc_html( $t ); }
function esc_html( $s ) { return htmlspecialchars( (string) $s, ENT_QUOTES ); }
function esc_attr( $s ) { return esc_html( $s ); }
function esc_url( $u ) { return esc_html( $u ); }
function esc_url_raw( $u ) { return (string) $u; }
function rest_url( $p = '' ) { return 'https://example.org/wp-json/' . $p; }
function wp_create_nonce( $a = '' ) { return 'nonce123'; }
function absint( $v ) { return abs( (int) $v ); }
function sanitize_text_field( $s ) { return trim( preg_replace( '/\s+/', ' ', strip_tags( (string) $s ) ) ); }
function sanitize_key( $k ) { return preg_replace( '/[^a-z0-9_\-]/', '', strtolower( (string) $k ) ); }
function sanitize_hex_color( $c ) { return preg_match( '/^#([A-Fa-f0-9]{3}){1,2}$/', (string) $c ) ? $c : null; }
function wp_unslash( $v ) { return is_string( $v ) ? stripslashes( $v ) : $v; }
function wp_parse_args( $a, $d ) { return array_merge( $d, (array) $a ); }
function wp_json_encode( $v ) { return json_encode( $v ); }
function get_option( $k, $d = false ) { return $GLOBALS['wp']['options'][ $k ] ?? $d; }
function update_option( $k, $v ) { $GLOBALS['wp']['options'][ $k ] = $v; return true; }
function delete_option( $k ) { unset( $GLOBALS['wp']['options'][ $k ] ); return true; }
function get_transient( $k ) { return $GLOBALS['wp']['transients'][ $k ] ?? false; }
function set_transient( $k, $v, $ttl = 0 ) { $GLOBALS['wp']['transients'][ $k ] = $v; $GLOBALS['wp']['ttl'][ $k ] = $ttl; return true; }
function delete_transient( $k ) { unset( $GLOBALS['wp']['transients'][ $k ] ); return true; }
function delete_site_transient( $k ) { $GLOBALS['wp']['site_deleted'][] = $k; return true; }
function home_url() { return 'https://example.org'; }
function admin_url( $p = '' ) { return 'https://example.org/wp-admin/' . $p; }
function current_user_can( $cap ) { return in_array( $cap, $GLOBALS['wp']['can'], true ); }

require dirname( __DIR__ ) . '/smi-studio.php';

function check( bool $ok, string $label ): void {
	if ( ! $ok ) {
		fwrite( STDERR, "FAIL: $label\n" );
		exit( 1 );
	}
	echo "  ok  $label\n";
}

if ( ! function_exists( 'get_terms' ) ) {
	function get_terms( $args = array() ) { return $GLOBALS['wp']['terms'] ?? array(); }
}

if ( ! function_exists( 'get_bloginfo' ) ) {
	function get_bloginfo( $show = '' ) { return 'name' === $show ? 'Test Sitesi' : ''; }
}
